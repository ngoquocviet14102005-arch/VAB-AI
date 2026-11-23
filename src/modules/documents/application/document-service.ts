import "server-only";
import { and, desc, eq, ne } from "drizzle-orm";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { auditService } from "@/modules/audit/application/audit-service";
import { getDb } from "@/modules/database/client";
import {
  documentChunks,
  documentPermissions,
  documentProcessingJobs,
  documentVersions,
  documents
} from "@/modules/database/schema";
import { assertGovernanceTransition, planVersionActivation } from "../domain/governance";
import type { z } from "zod";
import type { metadataUpdateSchema, permissionUpdateSchema } from "./schemas";
import { getAuthorizedDocument } from "./document-repository";
import { canManageDocumentsOf, DocumentManagementDeniedError } from "../domain/access-policy";

function assertCanManage(user: AuthenticatedUser, ownerDepartmentId: string | null | undefined) {
  if (!canManageDocumentsOf(user, ownerDepartmentId)) throw new DocumentManagementDeniedError();
}

export async function updateDocumentMetadata(
  user: AuthenticatedUser,
  documentId: string,
  input: z.infer<typeof metadataUpdateSchema>
) {
  const existing = await getAuthorizedDocument(user, documentId);
  if (!existing) throw new Error("Document not found");
  // Both the current and the new owner department must be ones this user manages (no handing documents away).
  assertCanManage(user, existing.document.ownerDepartmentId);
  if (input.ownerDepartmentId !== undefined) assertCanManage(user, input.ownerDepartmentId);
  await getDb()
    .update(documents)
    .set({
      title: input.title,
      description: input.description,
      type: input.type,
      ownerId: input.ownerId,
      ownerDepartmentId: input.ownerDepartmentId,
      effectiveAt: input.effectiveAt ? new Date(`${input.effectiveAt}T00:00:00Z`) : null,
      expiresAt: input.expiresAt ? new Date(`${input.expiresAt}T00:00:00Z`) : null,
      classification: input.classification,
      tags: input.tags,
      aiProcessingAllowed: input.aiProcessingAllowed,
      externalAiProcessingAllowed: input.externalAiProcessingAllowed,
      reviewAt: input.reviewAt ? new Date(`${input.reviewAt}T00:00:00Z`) : null,
      updatedAt: new Date()
    })
    .where(eq(documents.id, documentId));
  await auditService.record({
    actorId: user.id,
    action: "DOCUMENT_METADATA_UPDATE",
    resourceType: "document",
    resourceId: documentId,
    outcome: "SUCCESS"
  });
}

export async function replaceDocumentPermissions(
  user: AuthenticatedUser,
  documentId: string,
  input: z.infer<typeof permissionUpdateSchema>
) {
  const existing = await getAuthorizedDocument(user, documentId);
  if (!existing) throw new Error("Document not found");
  assertCanManage(user, existing.document.ownerDepartmentId);
  await getDb().transaction(async (tx) => {
    await tx.delete(documentPermissions).where(eq(documentPermissions.documentId, documentId));
    if (input.permissions.length) {
      await tx.insert(documentPermissions).values(
        input.permissions.map((permission) => ({
          documentId,
          effect: permission.effect,
          roleId: permission.roleId,
          departmentId: permission.departmentId,
          userId: permission.userId,
          createdById: user.id
        }))
      );
    }
  });
  await auditService.record({
    actorId: user.id,
    action: "DOCUMENT_PERMISSION_UPDATE",
    resourceType: "document",
    resourceId: documentId,
    outcome: "SUCCESS",
    metadata: { ruleCount: input.permissions.length }
  });
}

export async function activateDocumentVersion(user: AuthenticatedUser, versionId: string) {
  const db = getDb();
  const [version] = await db
    .select()
    .from(documentVersions)
    .where(eq(documentVersions.id, versionId))
    .limit(1);
  if (!version) throw new Error("Document version not found");
  const access = await getAuthorizedDocument(user, version.documentId);
  if (!access) throw new Error("Document not found");
  assertCanManage(user, access.document.ownerDepartmentId);
  planVersionActivation(access.versions, versionId);
  if (access.document.expiresAt && access.document.expiresAt <= new Date()) {
    throw new Error("An expired document cannot be activated");
  }

  const supersededIds = await db.transaction(async (tx) => {
    const prior = await tx
      .select({ id: documentVersions.id })
      .from(documentVersions)
      .where(
        and(
          eq(documentVersions.documentId, version.documentId),
          eq(documentVersions.status, "ACTIVE"),
          ne(documentVersions.id, versionId)
        )
      );
    if (prior.length) {
      for (const item of prior) {
        await tx
          .update(documentVersions)
          .set({ status: "SUPERSEDED", updatedAt: new Date() })
          .where(eq(documentVersions.id, item.id));
        await tx
          .update(documentChunks)
          .set({ documentStatus: "SUPERSEDED" })
          .where(eq(documentChunks.documentVersionId, item.id));
      }
    }
    await tx
      .update(documentVersions)
      .set({ status: "ACTIVE", updatedAt: new Date() })
      .where(eq(documentVersions.id, versionId));
    await tx
      .update(documentChunks)
      .set({ documentStatus: "ACTIVE" })
      .where(eq(documentChunks.documentVersionId, versionId));
    await tx
      .update(documents)
      .set({ status: "ACTIVE", updatedAt: new Date() })
      .where(eq(documents.id, version.documentId));
    return prior.map((item) => item.id);
  });

  for (const supersededId of supersededIds) {
    await auditService.record({
      actorId: user.id,
      action: "DOCUMENT_SUPERSEDED",
      resourceType: "document_version",
      resourceId: supersededId,
      outcome: "SUCCESS",
      metadata: { replacementVersionId: versionId }
    });
  }
  await auditService.record({
    actorId: user.id,
    action: "DOCUMENT_ACTIVATED",
    resourceType: "document_version",
    resourceId: versionId,
    outcome: "SUCCESS"
  });
}

export async function archiveDocumentVersion(user: AuthenticatedUser, versionId: string) {
  const db = getDb();
  const [version] = await db
    .select()
    .from(documentVersions)
    .where(eq(documentVersions.id, versionId))
    .limit(1);
  if (!version) throw new Error("Document version not found");
  const archiveAccess = await getAuthorizedDocument(user, version.documentId);
  if (!archiveAccess) throw new Error("Document not found");
  assertCanManage(user, archiveAccess.document.ownerDepartmentId);
  assertGovernanceTransition(version.status, "ARCHIVED");
  await db.transaction(async (tx) => {
    await tx
      .update(documentVersions)
      .set({ status: "ARCHIVED", processingStatus: "ARCHIVED", updatedAt: new Date() })
      .where(eq(documentVersions.id, versionId));
    await tx
      .update(documentChunks)
      .set({ documentStatus: "ARCHIVED" })
      .where(eq(documentChunks.documentVersionId, versionId));
    if (version.status === "ACTIVE") {
      await tx
        .update(documents)
        .set({ status: "ARCHIVED", updatedAt: new Date() })
        .where(eq(documents.id, version.documentId));
    }
  });
  await auditService.record({
    actorId: user.id,
    action: "DOCUMENT_ARCHIVED",
    resourceType: "document_version",
    resourceId: versionId,
    outcome: "SUCCESS"
  });
}

export async function queueDocumentReprocess(user: AuthenticatedUser, versionId: string) {
  const db = getDb();
  const [version] = await db
    .select()
    .from(documentVersions)
    .where(eq(documentVersions.id, versionId))
    .limit(1);
  const reprocessAccess = version ? await getAuthorizedDocument(user, version.documentId) : null;
  if (!version || !reprocessAccess) throw new Error("Document not found");
  assertCanManage(user, reprocessAccess.document.ownerDepartmentId);
  if (version.processingStatus === "ARCHIVED")
    throw new Error("Archived versions cannot be processed");
  await db.transaction(async (tx) => {
    const [latest] = await tx
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.documentVersionId, versionId))
      .orderBy(desc(documentProcessingJobs.createdAt))
      .limit(1);
    if (latest && latest.attempts < latest.maxAttempts) {
      await tx
        .update(documentProcessingJobs)
        .set({ status: "QUEUED", nextAttemptAt: null, completedAt: null, updatedAt: new Date() })
        .where(eq(documentProcessingJobs.id, latest.id));
    } else {
      await tx.insert(documentProcessingJobs).values({
        documentVersionId: versionId,
        status: "QUEUED",
        jobType: "REPROCESS"
      });
    }
    await tx
      .update(documentVersions)
      .set({ processingStatus: "PROCESSING", processingError: null, updatedAt: new Date() })
      .where(eq(documentVersions.id, versionId));
  });
  await auditService.record({
    actorId: user.id,
    action: "DOCUMENT_REPROCESS",
    resourceType: "document_version",
    resourceId: versionId,
    outcome: "SUCCESS"
  });
}

export function getExpiryIndicators(
  values: readonly { status: string; expiresAt: Date | null; reviewAt?: Date | null }[],
  now = new Date(),
  warningDays = 30
) {
  const warning = new Date(now.getTime() + warningDays * 86_400_000);
  return {
    nearingExpiry: values.filter(
      (item) =>
        item.status === "ACTIVE" &&
        item.expiresAt &&
        item.expiresAt > now &&
        item.expiresAt <= warning
    ),
    expiredActive: values.filter(
      (item) => item.status === "ACTIVE" && item.expiresAt && item.expiresAt <= now
    ),
    needsReview: values.filter((item) => item.reviewAt && item.reviewAt <= now)
  };
}
