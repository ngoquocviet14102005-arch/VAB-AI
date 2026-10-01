import "server-only";
import { sql } from "drizzle-orm";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { getDb } from "@/modules/database/client";
import { authorizedScope } from "@/modules/rag/application/scope";
export interface AuthorizedKnowledgeRecord {
  documentId: string;
  versionId: string;
  title: string;
  classification: string;
  departmentId: string | null;
  version: number;
  effectiveAt: Date | null;
  expiresAt: Date | null;
}
export async function getAuthorizedKnowledgeScope(user: AuthenticatedUser, now = new Date()) {
  return getDb().execute<AuthorizedKnowledgeRecord & Record<string, unknown>>(sql`
    select d.id as "documentId", v.id as "versionId", d.title, d.classification,
      d.owner_department_id as "departmentId", v.version, d.effective_at as "effectiveAt", d.expires_at as "expiresAt"
    from documents d join document_versions v on v.document_id=d.id where ${authorizedScope(user, now)}
  `);
}
export async function getRetrievableChunksScope(user: AuthenticatedUser, now = new Date()) {
  return getDb().execute<{ id: string; content: string; documentVersionId: string }>(sql`
    select c.id,c.content,c.document_version_id as "documentVersionId"
    from documents d join document_versions v on v.document_id=d.id
    join document_chunks c on c.document_version_id=v.id and c.document_id=d.id
    where ${authorizedScope(user, now)} and c.document_status='ACTIVE'
    order by c.document_id,c.ordinal
  `);
}
