import "server-only";
import { and, desc, eq, ilike, inArray } from "drizzle-orm";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { getDb } from "@/modules/database/client";
import {
  departments,
  documentChunks,
  documentPermissions,
  documentProcessingJobs,
  documentVersions,
  documents,
  roles,
  users
} from "@/modules/database/schema";
import { canUserViewDocument, type DocumentAcl } from "../domain/access-policy";

export type DocumentListItem = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  status: string;
  classification: string;
  department: string | null;
  owner: string;
  effectiveAt: Date | null;
  expiresAt: Date | null;
  updatedAt: Date;
  latestVersion: null | {
    id: string;
    version: number;
    status: string;
    processingStatus: string;
    fileName: string;
    mimeType: string;
    byteSize: number;
    checksum: string;
  };
};

async function permissionsFor(documentIds: string[]): Promise<Map<string, DocumentAcl[]>> {
  if (documentIds.length === 0) return new Map();
  const rows = await getDb()
    .select({
      documentId: documentPermissions.documentId,
      effect: documentPermissions.effect,
      roleCode: roles.code,
      departmentId: documentPermissions.departmentId,
      userId: documentPermissions.userId
    })
    .from(documentPermissions)
    .leftJoin(roles, eq(documentPermissions.roleId, roles.id))
    .where(inArray(documentPermissions.documentId, documentIds));
  const result = new Map<string, DocumentAcl[]>();
  for (const row of rows) {
    const list = result.get(row.documentId) ?? [];
    list.push(row);
    result.set(row.documentId, list);
  }
  return result;
}

export async function listAuthorizedDocuments(
  user: AuthenticatedUser,
  filters: {
    page: number;
    pageSize: number;
    search?: string;
    status?: string;
    classification?: string;
    type?: string;
    processingStatus?: string;
  }
): Promise<{ items: DocumentListItem[]; total: number }> {
  const conditions = [];
  if (filters.search) conditions.push(ilike(documents.title, `%${filters.search}%`));
  if (filters.status)
    conditions.push(
      eq(documents.status, filters.status as (typeof documents.status.enumValues)[number])
    );
  if (filters.classification)
    conditions.push(
      eq(
        documents.classification,
        filters.classification as (typeof documents.classification.enumValues)[number]
      )
    );
  if (filters.type)
    conditions.push(eq(documents.type, filters.type as (typeof documents.type.enumValues)[number]));

  const documentRows = await getDb()
    .select({
      id: documents.id,
      title: documents.title,
      description: documents.description,
      type: documents.type,
      status: documents.status,
      classification: documents.classification,
      ownerId: documents.ownerId,
      ownerDepartmentId: documents.ownerDepartmentId,
      department: departments.name,
      ownerFirstName: users.firstName,
      ownerLastName: users.lastName,
      effectiveAt: documents.effectiveAt,
      expiresAt: documents.expiresAt,
      updatedAt: documents.updatedAt
    })
    .from(documents)
    .innerJoin(users, eq(documents.ownerId, users.id))
    .leftJoin(departments, eq(documents.ownerDepartmentId, departments.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(documents.updatedAt));

  const aclMap = await permissionsFor(documentRows.map((row) => row.id));
  const allowed = documentRows.filter((row) =>
    canUserViewDocument(user, {
      classification: row.classification,
      ownerId: row.ownerId,
      ownerDepartmentId: row.ownerDepartmentId,
      permissions: aclMap.get(row.id) ?? []
    })
  );
  const versions = allowed.length
    ? await getDb()
        .select()
        .from(documentVersions)
        .where(
          inArray(
            documentVersions.documentId,
            allowed.map((row) => row.id)
          )
        )
        .orderBy(desc(documentVersions.version))
    : [];
  const latest = new Map<string, (typeof versions)[number]>();
  for (const version of versions)
    if (!latest.has(version.documentId)) latest.set(version.documentId, version);

  const withProcessingFilter = filters.processingStatus
    ? allowed.filter((row) => latest.get(row.id)?.processingStatus === filters.processingStatus)
    : allowed;
  const start = (filters.page - 1) * filters.pageSize;
  return {
    total: withProcessingFilter.length,
    items: withProcessingFilter.slice(start, start + filters.pageSize).map((row) => {
      const version = latest.get(row.id);
      return {
        id: row.id,
        title: row.title,
        description: row.description,
        type: row.type,
        status: row.status,
        classification: row.classification,
        department: row.department,
        owner: `${row.ownerFirstName} ${row.ownerLastName}`.trim(),
        effectiveAt: row.effectiveAt,
        expiresAt: row.expiresAt,
        updatedAt: row.updatedAt,
        latestVersion: version
          ? {
              id: version.id,
              version: version.version,
              status: version.status,
              processingStatus: version.processingStatus,
              fileName: version.sourceFileName,
              mimeType: version.mimeType,
              byteSize: version.byteSize,
              checksum: version.checksumSha256
            }
          : null
      };
    })
  };
}

export async function getAuthorizedDocument(user: AuthenticatedUser, documentId: string) {
  const [document] = await getDb()
    .select()
    .from(documents)
    .where(eq(documents.id, documentId))
    .limit(1);
  if (!document) return null;
  const aclMap = await permissionsFor([documentId]);
  if (
    !canUserViewDocument(user, {
      classification: document.classification,
      ownerId: document.ownerId,
      ownerDepartmentId: document.ownerDepartmentId,
      permissions: aclMap.get(documentId) ?? []
    })
  )
    return null;
  const versions = await getDb()
    .select()
    .from(documentVersions)
    .where(eq(documentVersions.documentId, documentId))
    .orderBy(desc(documentVersions.version));
  const permissions = await getDb()
    .select()
    .from(documentPermissions)
    .where(eq(documentPermissions.documentId, documentId));
  const jobs = versions.length
    ? await getDb()
        .select()
        .from(documentProcessingJobs)
        .where(
          inArray(
            documentProcessingJobs.documentVersionId,
            versions.map((version) => version.id)
          )
        )
        .orderBy(desc(documentProcessingJobs.createdAt))
    : [];
  const chunkCounts = versions.length
    ? await getDb()
        .select({ id: documentChunks.id, documentVersionId: documentChunks.documentVersionId })
        .from(documentChunks)
        .where(
          inArray(
            documentChunks.documentVersionId,
            versions.map((version) => version.id)
          )
        )
    : [];
  return {
    document,
    versions: versions.map((version) => ({
      ...version,
      chunkCount: chunkCounts.filter((chunk) => chunk.documentVersionId === version.id).length,
      jobs: jobs.filter((job) => job.documentVersionId === version.id)
    })),
    permissions
  };
}

export async function findAuthorizedDuplicate(user: AuthenticatedUser, checksum: string) {
  const matches = await getDb()
    .select({
      documentId: documentVersions.documentId,
      versionId: documentVersions.id,
      version: documentVersions.version
    })
    .from(documentVersions)
    .where(eq(documentVersions.checksumSha256, checksum));
  for (const match of matches) {
    const document = await getAuthorizedDocument(user, match.documentId);
    if (document) return { ...match, title: document.document.title };
  }
  return null;
}
