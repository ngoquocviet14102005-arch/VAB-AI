// @vitest-environment node
import { createHash, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import postgres from "postgres";
import { eq, inArray } from "drizzle-orm";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { getDb } from "@/modules/database/client";
import {
  auditLogs,
  documentChunks,
  documentPermissions,
  documentProcessingJobs,
  documentVersions,
  documents
} from "@/modules/database/schema";
import {
  findAuthorizedDuplicate,
  getAuthorizedDocument,
  listAuthorizedDocuments
} from "../application/document-repository";
import {
  getAuthorizedKnowledgeScope,
  getRetrievableChunksScope
} from "../application/retrieval-policy";
import { activateDocumentVersion } from "../application/document-service";
import {
  DuplicateDocumentError,
  ingestDocument,
  processDocumentVersion
} from "../application/ingestion-service";
import { objectStorage } from "@/modules/files/infrastructure/local-object-storage";

const databaseUrl = process.env.DATABASE_URL;
const databaseDescribe = databaseUrl ? describe : describe.skip;
const operationsId = "10000000-0000-4000-8000-000000000001";
const creditId = "10000000-0000-4000-8000-000000000002";
const itId = "10000000-0000-4000-8000-000000000006";
const adminId = "00000000-0000-4000-8000-000000000003";
const retrievalFixtureDocumentIds = ["101", "102", "103"].map(
  (suffix) => `70000000-0000-4000-8000-${suffix.padStart(12, "0")}`
);

const employee: AuthenticatedUser = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "employee@demo.local",
  firstName: "An",
  lastName: "Nguyễn",
  roles: ["EMPLOYEE"],
  departmentIds: [operationsId],
  departmentCodes: ["OPERATIONS"]
};
const creditEmployee: AuthenticatedUser = {
  id: "00000000-0000-4000-8000-000000000004",
  email: "credit.employee@demo.local",
  firstName: "Hà",
  lastName: "Lê",
  roles: ["EMPLOYEE"],
  departmentIds: [creditId],
  departmentCodes: ["CREDIT"]
};
const admin: AuthenticatedUser = {
  id: adminId,
  email: "admin@demo.local",
  firstName: "Linh",
  lastName: "Phạm",
  roles: ["ADMIN"],
  departmentIds: [itId],
  departmentCodes: ["IT"]
};

const fixtureDocumentIds: string[] = [];
const fixtureStorageKeys: string[] = [];
let sqlClient: ReturnType<typeof postgres>;

async function createRetrievalFixture(input: {
  suffix: string;
  expiresAt?: Date | null;
  aiProcessingAllowed?: boolean;
  processingStatus?: "INDEX_READY" | "CHUNKED";
}) {
  const documentId = `70000000-0000-4000-8000-${input.suffix.padStart(12, "0")}`;
  const versionId = `71000000-0000-4000-8000-${input.suffix.padStart(12, "0")}`;
  const permissionId = `72000000-0000-4000-8000-${input.suffix.padStart(12, "0")}`;
  const chunkId = `73000000-0000-4000-8000-${input.suffix.padStart(12, "0")}`;
  fixtureDocumentIds.push(documentId);
  await getDb()
    .insert(documents)
    .values({
      id: documentId,
      title: `Synthetic retrieval fixture ${input.suffix}`,
      slug: `synthetic-retrieval-${input.suffix}-${randomUUID().slice(0, 6)}`,
      type: "SOP",
      status: "ACTIVE",
      classification: "INTERNAL",
      ownerId: adminId,
      ownerDepartmentId: operationsId,
      effectiveAt: new Date("2024-01-01T00:00:00Z"),
      expiresAt: input.expiresAt ?? null,
      aiProcessingAllowed: input.aiProcessingAllowed ?? true,
      externalAiProcessingAllowed: false
    });
  await getDb().insert(documentPermissions).values({
    id: permissionId,
    documentId,
    departmentId: operationsId,
    effect: "ALLOW",
    createdById: adminId
  });
  await getDb()
    .insert(documentVersions)
    .values({
      id: versionId,
      documentId,
      version: 1,
      storageKey: `approved/originals/test/${versionId}.txt`,
      sourceFileName: `${versionId}.txt`,
      mimeType: "text/plain",
      byteSize: 24,
      checksumSha256: createHash("sha256").update(versionId).digest("hex"),
      status: "ACTIVE",
      processingStatus: input.processingStatus ?? "INDEX_READY",
      scannerStatus: "CLEAN",
      createdById: adminId
    });
  await getDb()
    .insert(documentChunks)
    .values({
      id: chunkId,
      documentId,
      documentVersionId: versionId,
      ordinal: 0,
      content: "Synthetic retrieval content",
      classification: "INTERNAL",
      departmentId: operationsId,
      documentStatus: "ACTIVE",
      documentType: "SOP",
      version: 1,
      effectiveAt: new Date("2026-01-01T00:00:00Z")
    });
  return { documentId, versionId, chunkId };
}

databaseDescribe("Phase 2 PostgreSQL verification", () => {
  beforeAll(async () => {
    sqlClient = postgres(databaseUrl!, { max: 1 });
    await sqlClient`select 1`;
    await getDb().delete(documents).where(inArray(documents.id, retrievalFixtureDocumentIds));
  });

  afterAll(async () => {
    if (fixtureDocumentIds.length) {
      await getDb().delete(documents).where(inArray(documents.id, fixtureDocumentIds));
    }
    for (const key of fixtureStorageKeys) await objectStorage.delete(key);
    await sqlClient.end();
  });

  it("has pgvector, a vector(1536) column, and the one-active-version partial index", async () => {
    const [extension] = await sqlClient<{ installed: boolean }[]>`
      select exists(select 1 from pg_extension where extname = 'vector') as installed
    `;
    const [column] = await sqlClient<{ type: string }[]>`
      select format_type(a.atttypid, a.atttypmod) as type
      from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      where c.relname = 'document_chunks' and a.attname = 'embedding'
    `;
    const [partialIndex] = await sqlClient<{ indexdef: string }[]>`
      select indexdef from pg_indexes
      where schemaname = 'public' and indexname = 'document_versions_one_active_uq'
    `;
    expect(extension.installed).toBe(true);
    expect(column.type).toBe("vector(1536)");
    expect(partialIndex.indexdef).toMatch(/UNIQUE.*WHERE.*status.*ACTIVE/i);
  });

  it("contains the complete idempotent synthetic seed", async () => {
    const [counts] = await sqlClient<
      {
        phase2Users: number;
        phase5Users: number;
        totalDemoUsers: number;
        roles: number;
        departments: number;
        userRoles: number;
        userDepartments: number;
        documents: number;
        permissions: number;
        versions: number;
        chunks: number;
        jobs: number;
      }[]
    >`
      select
        (select count(*)::int from users where id in (
          '00000000-0000-4000-8000-000000000001',
          '00000000-0000-4000-8000-000000000002',
          '00000000-0000-4000-8000-000000000003',
          '00000000-0000-4000-8000-000000000004'
        )) as "phase2Users",
        (select count(*)::int from users where id::text like '60000000-0000-4000-9000-%') as "phase5Users",
        (select count(*)::int from users where email like '%@demo.local') as "totalDemoUsers",
        (select count(*)::int from roles) as roles,
        (select count(*)::int from departments) as departments,
        (select count(*)::int from user_roles ur join users u on u.id = ur.user_id where u.id::text like '00000000-0000-4000-8000-%') as "userRoles",
        (select count(*)::int from user_departments ud join users u on u.id = ud.user_id where u.id::text like '00000000-0000-4000-8000-%') as "userDepartments",
        (select count(*)::int from documents where slug like 'demo-%') as documents,
        (select count(*)::int from document_permissions p join documents d on d.id = p.document_id where d.slug like 'demo-%') as permissions,
        (select count(*)::int from document_versions v join documents d on d.id = v.document_id where d.slug like 'demo-%') as versions,
        (select count(*)::int from document_chunks c join documents d on d.id = c.document_id where d.slug like 'demo-%') as chunks,
        (select count(*)::int from document_processing_jobs j join document_versions v on v.id = j.document_version_id join documents d on d.id = v.document_id where d.slug like 'demo-%' and j.job_type = 'SYNTHETIC_SEED') as jobs
    `;
    const [governance] = await sqlClient<
      { active: number; superseded: number; restricted: number; ready: number }[]
    >`
      select
        count(*) filter (where v.status = 'ACTIVE')::int as active,
        count(*) filter (where v.status = 'SUPERSEDED')::int as superseded,
        count(*) filter (where d.classification = 'RESTRICTED')::int as restricted,
        count(*) filter (where v.processing_status = 'INDEX_READY')::int as ready
      from document_versions v join documents d on d.id = v.document_id
      where d.slug like 'demo-%'
    `;
    const phase2Users = await sqlClient<{ id: string; email: string }[]>`
      select id, email from users where id in (
        '00000000-0000-4000-8000-000000000001',
        '00000000-0000-4000-8000-000000000002',
        '00000000-0000-4000-8000-000000000003',
        '00000000-0000-4000-8000-000000000004'
      ) order by id
    `;
    expect(phase2Users.map((u) => u.email)).toEqual([
      "employee@demo.local",
      "manager@demo.local",
      "admin@demo.local",
      "credit.employee@demo.local"
    ]);
    expect(counts).toEqual({
      phase2Users: 4,
      phase5Users: 8,
      totalDemoUsers: 12,
      roles: 3,
      departments: 7,
      userRoles: 4,
      userDepartments: 4,
      documents: 12,
      permissions: 24,
      versions: 14,
      chunks: 14,
      jobs: 14
    });
    expect(governance).toEqual({ active: 11, superseded: 2, restricted: 2, ready: 14 });
  });

  it("enforces document and duplicate-disclosure authorization with real records", async () => {
    const employeeList = await listAuthorizedDocuments(employee, { page: 1, pageSize: 100 });
    const creditList = await listAuthorizedDocuments(creditEmployee, { page: 1, pageSize: 100 });
    expect(employeeList.items.map((item) => item.id)).toContain(
      "30000000-0000-4000-8000-000000000001"
    );
    expect(employeeList.items.map((item) => item.id)).not.toContain(
      "30000000-0000-4000-8000-000000000004"
    );
    expect(creditList.items.map((item) => item.id)).not.toContain(
      "30000000-0000-4000-8000-000000000001"
    );
    expect(creditList.items.map((item) => item.id)).not.toContain(
      "30000000-0000-4000-8000-000000000004"
    );
    expect(
      await getAuthorizedDocument(employee, "30000000-0000-4000-8000-000000000004")
    ).toBeNull();
    const [restrictedVersion] = await getDb()
      .select({ checksum: documentVersions.checksumSha256 })
      .from(documentVersions)
      .where(eq(documentVersions.id, "40000000-0000-4000-8000-000000000005"));
    expect(await findAuthorizedDuplicate(employee, restrictedVersion.checksum)).toBeNull();
  });

  it("returns only authorized active, current, AI-enabled, index-ready records and chunks", async () => {
    const expired = await createRetrievalFixture({
      suffix: "101",
      expiresAt: new Date("2025-01-01T00:00:00Z")
    });
    const aiDisabled = await createRetrievalFixture({ suffix: "102", aiProcessingAllowed: false });
    const notReady = await createRetrievalFixture({ suffix: "103", processingStatus: "CHUNKED" });
    const records = await getAuthorizedKnowledgeScope(employee, new Date("2026-09-28T00:00:00Z"));
    const chunks = await getRetrievableChunksScope(employee, new Date("2026-09-28T00:00:00Z"));
    const versionIds = records.map((record) => record.versionId);
    const chunkIds = chunks.map((chunk) => chunk.id);
    expect(versionIds).toContain("40000000-0000-4000-8000-000000000002");
    expect(versionIds).not.toContain("40000000-0000-4000-8000-000000000001");
    expect(versionIds).not.toContain(expired.versionId);
    expect(versionIds).not.toContain(aiDisabled.versionId);
    expect(versionIds).not.toContain(notReady.versionId);
    expect(chunkIds).not.toContain(expired.chunkId);
    expect(chunkIds).not.toContain(aiDisabled.chunkId);
    expect(chunkIds).not.toContain(notReady.chunkId);
  });

  it("transactionally supersedes the old active version and preserves the unique invariant", async () => {
    const documentId = `74000000-0000-4000-8000-${randomUUID().replaceAll("-", "").slice(0, 12)}`;
    const firstId = `75000000-0000-4000-8000-${randomUUID().replaceAll("-", "").slice(0, 12)}`;
    const secondId = `76000000-0000-4000-8000-${randomUUID().replaceAll("-", "").slice(0, 12)}`;
    fixtureDocumentIds.push(documentId);
    await getDb()
      .insert(documents)
      .values({
        id: documentId,
        title: "Synthetic activation transaction",
        slug: `synthetic-activation-${randomUUID()}`,
        type: "SOP",
        status: "ACTIVE",
        classification: "INTERNAL",
        ownerId: adminId,
        ownerDepartmentId: itId,
        aiProcessingAllowed: true
      });
    await getDb()
      .insert(documentVersions)
      .values([
        {
          id: firstId,
          documentId,
          version: 1,
          storageKey: `approved/originals/test/${firstId}.txt`,
          sourceFileName: "v1.txt",
          mimeType: "text/plain",
          byteSize: 2,
          checksumSha256: createHash("sha256").update(firstId).digest("hex"),
          status: "ACTIVE",
          processingStatus: "INDEX_READY",
          scannerStatus: "CLEAN",
          createdById: adminId
        },
        {
          id: secondId,
          documentId,
          version: 2,
          storageKey: `approved/originals/test/${secondId}.txt`,
          sourceFileName: "v2.txt",
          mimeType: "text/plain",
          byteSize: 2,
          checksumSha256: createHash("sha256").update(secondId).digest("hex"),
          status: "DRAFT",
          processingStatus: "INDEX_READY",
          scannerStatus: "CLEAN",
          createdById: adminId
        }
      ]);
    await activateDocumentVersion(admin, secondId);
    const versions = await getDb()
      .select({ id: documentVersions.id, status: documentVersions.status })
      .from(documentVersions)
      .where(eq(documentVersions.documentId, documentId));
    expect(versions.find((item) => item.id === firstId)?.status).toBe("SUPERSEDED");
    expect(versions.find((item) => item.id === secondId)?.status).toBe("ACTIVE");
    expect(versions.filter((item) => item.status === "ACTIVE")).toHaveLength(1);
  });

  it("executes validation, quarantine scan, processing, chunking, duplicate checks, and audit", async () => {
    const marker = randomUUID();
    const bytes = new TextEncoder().encode(
      `SYNTHETIC PHASE 2 DATABASE TEST\n\nControlled content ${marker}`
    );
    const result = await ingestDocument(
      admin,
      { bytes, fileName: `phase2-${marker}.txt`, claimedMimeType: "text/plain" },
      {
        title: `Synthetic upload ${marker}`,
        description: "Synthetic database-backed pipeline verification",
        documentType: "SOP",
        departmentId: itId,
        classification: "INTERNAL",
        effectiveAt: "2026-01-01",
        expiresAt: "2027-12-31",
        tags: ["synthetic", "verification"],
        aiProcessingAllowed: true,
        externalAiProcessingAllowed: false,
        changeNote: "Database-backed verification"
      }
    );
    fixtureDocumentIds.push(result.documentId);
    fixtureStorageKeys.push(result.version.storageKey);
    expect(result.version.scannerStatus).toBe("CLEAN");
    expect(result.version.quarantineStorageKey).toBeNull();
    expect(await objectStorage.exists(result.version.storageKey)).toBe(true);
    const processed = await processDocumentVersion(admin, result.version.id);
    expect(processed.chunks).toBeGreaterThan(0);
    const [version] = await getDb()
      .select()
      .from(documentVersions)
      .where(eq(documentVersions.id, result.version.id));
    const chunks = await getDb()
      .select()
      .from(documentChunks)
      .where(eq(documentChunks.documentVersionId, result.version.id));
    const [job] = await getDb()
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.documentVersionId, result.version.id));
    const events = await getDb()
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.resourceId, result.version.id));
    expect(version.processingStatus).toBe("INDEX_READY");
    expect(job.status).toBe("COMPLETED");
    expect(chunks.length).toBeGreaterThan(0);
    expect(events.some((event) => event.action === "DOCUMENT_UPLOAD")).toBe(true);
    await expect(
      ingestDocument(
        admin,
        { bytes, fileName: `duplicate-${marker}.txt`, claimedMimeType: "text/plain" },
        {
          title: `Duplicate ${marker}`,
          description: "Synthetic duplicate check",
          documentType: "SOP",
          departmentId: itId,
          classification: "INTERNAL",
          tags: [],
          aiProcessingAllowed: true,
          externalAiProcessingAllowed: false,
          changeNote: ""
        }
      )
    ).rejects.toBeInstanceOf(DuplicateDocumentError);
  });
});
