import "server-only";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { getDb } from "@/modules/database/client";
import {
  caseCitations,
  citations,
  conversations,
  departments,
  documentChunks,
  messages
} from "@/modules/database/schema";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { getAuthorizedDocument } from "@/modules/documents/application/document-repository";
import { auditService } from "@/modules/audit/application/audit-service";
import { getAuthorizedCase } from "@/modules/cases/application/service";

export class SourceNotFound extends Error {}

async function deny(user: AuthenticatedUser, resourceId: string): Promise<never> {
  await auditService.record({
    actorId: user.id,
    action: "SOURCE_ACCESS_DENIED",
    resourceType: "source",
    resourceId,
    outcome: "DENIED"
  });
  throw new SourceNotFound("NOT_FOUND");
}

async function canUseCitation(user: AuthenticatedUser, citationId: string) {
  const owned = await getDb()
    .select({ id: citations.id })
    .from(citations)
    .innerJoin(messages, eq(citations.messageId, messages.id))
    .innerJoin(conversations, eq(messages.conversationId, conversations.id))
    .where(and(eq(citations.id, citationId), eq(conversations.userId, user.id)))
    .limit(1);
  if (owned.length) return true;
  const linked = await getDb()
    .select({ caseId: caseCitations.caseId })
    .from(caseCitations)
    .where(eq(caseCitations.citationId, citationId));
  for (const row of linked) {
    try {
      await getAuthorizedCase(user, row.caseId);
      return true;
    } catch {
      // Continue without disclosing inaccessible case links.
    }
  }
  return false;
}

export async function getCitationSource(user: AuthenticatedUser, citationId: string) {
  if (!(await canUseCitation(user, citationId))) return deny(user, citationId);
  const [citation] = await getDb().select().from(citations).where(eq(citations.id, citationId));
  if (!citation?.chunkId || !citation.documentId) return deny(user, citationId);
  const context = await getChunkSource(user, citation.chunkId, citation.documentVersionId, false);
  const metadata = citation.metadata as Record<string, unknown>;
  if (
    context.document.id !== citation.documentId ||
    context.version.id !== citation.documentVersionId ||
    context.chunk.id !== citation.chunkId ||
    metadata.title !== context.document.title ||
    metadata.version !== context.version.version ||
    metadata.classification !== context.document.classification ||
    metadata.documentType !== context.document.type ||
    metadata.pageNumber !== context.chunk.pageNumber ||
    metadata.sheetName !== context.chunk.sheetName ||
    metadata.section !== context.chunk.section ||
    metadata.heading !== context.chunk.heading ||
    (citation.excerpt !== null && !context.chunk.content.startsWith(citation.excerpt))
  )
    return deny(user, citationId);
  await auditService.record({
    actorId: user.id,
    action: "SOURCE_VIEWED",
    resourceType: "citation",
    resourceId: citationId,
    outcome: "SUCCESS"
  });
  return { ...context, citation: { id: citation.id, label: citation.label } };
}

export async function getChunkSource(
  user: AuthenticatedUser,
  chunkId: string,
  expectedVersionId?: string,
  audit = true
) {
  const [chunk] = await getDb().select().from(documentChunks).where(eq(documentChunks.id, chunkId));
  if (!chunk || (expectedVersionId && chunk.documentVersionId !== expectedVersionId))
    return deny(user, chunkId);
  const resource = await getAuthorizedDocument(user, chunk.documentId);
  const version = resource?.versions.find((item) => item.id === chunk.documentVersionId);
  if (!resource || !version || version.documentId !== resource.document.id)
    return deny(user, chunkId);
  const now = Date.now();
  const current =
    resource.document.status === "ACTIVE" &&
    version.status === "ACTIVE" &&
    version.processingStatus === "INDEX_READY" &&
    (!resource.document.effectiveAt || resource.document.effectiveAt.getTime() <= now) &&
    (!resource.document.expiresAt || resource.document.expiresAt.getTime() > now);
  const historical =
    (version.status === "SUPERSEDED" || version.status === "EXPIRED") &&
    version.processingStatus === "INDEX_READY" &&
    user.roles.some((role) => role === "MANAGER" || role === "ADMIN");
  if (!current && !historical) return deny(user, chunkId);
  const surrounding = await getDb()
    .select({
      id: documentChunks.id,
      ordinal: documentChunks.ordinal,
      content: documentChunks.content,
      pageNumber: documentChunks.pageNumber,
      sheetName: documentChunks.sheetName,
      section: documentChunks.section,
      heading: documentChunks.heading
    })
    .from(documentChunks)
    .where(
      and(
        eq(documentChunks.documentVersionId, version.id),
        gte(documentChunks.ordinal, Math.max(0, chunk.ordinal - 1)),
        lte(documentChunks.ordinal, chunk.ordinal + 1)
      )
    )
    .orderBy(asc(documentChunks.ordinal));
  const department = resource.document.ownerDepartmentId
    ? ((
        await getDb()
          .select({ name: departments.name })
          .from(departments)
          .where(eq(departments.id, resource.document.ownerDepartmentId))
      )[0]?.name ?? null)
    : null;
  if (audit)
    await auditService.record({
      actorId: user.id,
      action: "SOURCE_VIEWED",
      resourceType: "document_chunk",
      resourceId: chunk.id,
      outcome: "SUCCESS"
    });
  return {
    document: {
      id: resource.document.id,
      title: resource.document.title,
      type: resource.document.type,
      classification: resource.document.classification,
      effectiveAt: resource.document.effectiveAt,
      expiresAt: resource.document.expiresAt,
      departmentId: resource.document.ownerDepartmentId,
      department
    },
    version: {
      id: version.id,
      version: version.version,
      status: version.status,
      mimeType: version.mimeType,
      fileName: version.sourceFileName
    },
    chunk: {
      id: chunk.id,
      ordinal: chunk.ordinal,
      content: chunk.content,
      pageNumber: chunk.pageNumber,
      sheetName: chunk.sheetName,
      section: chunk.section,
      heading: chunk.heading
    },
    surrounding,
    historical,
    downloadUrl: `/api/documents/${resource.document.id}/versions/${version.id}/download`
  };
}
