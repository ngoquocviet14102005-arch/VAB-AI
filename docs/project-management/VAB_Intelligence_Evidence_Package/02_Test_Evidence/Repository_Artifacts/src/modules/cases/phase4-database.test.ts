// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/modules/database/client";
import {
  caseCitations,
  caseEvents,
  caseFiles,
  cases,
  documentChunks,
  documentPermissions
} from "@/modules/database/schema";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import {
  ask,
  createConversation,
  deleteConversation
} from "@/modules/conversations/application/service";
import { createCase, getCaseDetail, updateCase } from "./application/service";
import { getChunkSource, getCitationSource } from "@/modules/knowledge/application/source-viewer";
import { searchKnowledge } from "@/modules/knowledge/application/search";
import { getCaseFile, removeCaseFile, uploadCaseFile } from "./application/files";
import { objectStorage } from "@/modules/files/infrastructure/local-object-storage";

const employee: AuthenticatedUser = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "employee@demo.local",
  firstName: "An",
  lastName: "Nguyễn",
  roles: ["EMPLOYEE"],
  departmentIds: ["10000000-0000-4000-8000-000000000001"],
  departmentCodes: ["OPERATIONS"]
};
const credit: AuthenticatedUser = {
  ...employee,
  id: "00000000-0000-4000-8000-000000000004",
  departmentIds: ["10000000-0000-4000-8000-000000000002"],
  departmentCodes: ["CREDIT"]
};
const admin: AuthenticatedUser = {
  ...employee,
  id: "00000000-0000-4000-8000-000000000003",
  roles: ["ADMIN"],
  departmentIds: ["10000000-0000-4000-8000-000000000006"],
  departmentCodes: ["IT"]
};
const suite = process.env.DATABASE_URL ? describe : describe.skip;
process.env.AI_PROVIDER = "fake";
process.env.AI_MODEL = "deterministic-grounded-v1";
process.env.EMBEDDING_PROVIDER = "fake";
process.env.EMBEDDING_MODEL = "deterministic-hash-v1";

suite("Phase 4 real PostgreSQL integration", () => {
  let conversationId = "";
  let caseId = "";
  let citationId = "";
  beforeAll(async () => {
    await getDb().execute(sql`select conversation_id from cases limit 1`);
    conversationId = (await createConversation(employee, "Synthetic Phase 4 source case")).id;
    const answer = await ask(employee, conversationId, "identity evidence");
    citationId = answer.sources[0]?.citationId ?? "";
    const created = await createCase(employee, {
      title: "Synthetic source review",
      description: "Phase 4 database verification",
      conversationId
    });
    caseId = created.id;
  });
  afterAll(async () => {
    if (caseId) await getDb().delete(cases).where(eq(cases.id, caseId));
    if (conversationId) await deleteConversation(employee, conversationId);
  });

  it("resolves the exact persisted citation and rejects tampered identifiers", async () => {
    expect(citationId).toMatch(/^[0-9a-f-]{36}$/);
    const source = await getCitationSource(employee, citationId);
    expect(source.document.id).toBe("30000000-0000-4000-8000-000000000001");
    expect(source.version.id).toBe("40000000-0000-4000-8000-000000000002");
    expect(source.chunk.content).toContain("identity evidence");
    await expect(getCitationSource(employee, randomUUID())).rejects.toThrow("NOT_FOUND");
    await expect(getCitationSource(credit, citationId)).rejects.toThrow("NOT_FOUND");
  });

  it("blocks an old citation immediately after permission revocation", async () => {
    const permissionId = randomUUID();
    await getDb().insert(documentPermissions).values({
      id: permissionId,
      documentId: "30000000-0000-4000-8000-000000000001",
      userId: employee.id,
      effect: "DENY",
      createdById: admin.id
    });
    try {
      await expect(getCitationSource(employee, citationId)).rejects.toThrow("NOT_FOUND");
    } finally {
      await getDb().delete(documentPermissions).where(eq(documentPermissions.id, permissionId));
    }
    await expect(getCitationSource(employee, citationId)).resolves.toMatchObject({
      version: { version: 2 }
    });
  });

  it("rejects a superseded source as current guidance and labels privileged historical access", async () => {
    const [historicalChunk] = await getDb()
      .select({ id: documentChunks.id })
      .from(documentChunks)
      .where(eq(documentChunks.documentVersionId, "40000000-0000-4000-8000-000000000001"))
      .limit(1);
    expect(historicalChunk?.id).toBeTruthy();
    if (!historicalChunk) throw new Error("Synthetic historical chunk is missing.");
    await expect(
      getChunkSource(employee, historicalChunk.id, "40000000-0000-4000-8000-000000000001")
    ).rejects.toThrow("NOT_FOUND");
    await expect(
      getChunkSource(admin, historicalChunk.id, "40000000-0000-4000-8000-000000000001")
    ).resolves.toMatchObject({ historical: true, version: { status: "SUPERSEDED" } });
  });

  it.each(["lexical", "vector", "hybrid"] as const)(
    "searches only authorized current knowledge using %s",
    async (mode) => {
      const result = await searchKnowledge(employee, "identity evidence", {
        mode,
        page: 1,
        pageSize: 10,
        filters: {}
      });
      expect(
        result.items.some(
          (item) => item.documentVersionId === "40000000-0000-4000-8000-000000000002"
        )
      ).toBe(true);
      expect(
        result.items.some(
          (item) => item.documentVersionId === "40000000-0000-4000-8000-000000000001"
        )
      ).toBe(false);
      const denied = await searchKnowledge(credit, "identity evidence", {
        mode,
        page: 1,
        pageSize: 10,
        filters: {}
      });
      expect(
        denied.items.some(
          (item) => item.documentVersionId === "40000000-0000-4000-8000-000000000002"
        )
      ).toBe(false);
      expect(
        denied.items.every((item) => item.departmentId === "10000000-0000-4000-8000-000000000002")
      ).toBe(true);
    }
  );

  it("labels explicitly requested historical results and restricts that mode", async () => {
    const denied = await searchKnowledge(employee, "legacy verification procedure", {
      mode: "lexical",
      page: 1,
      pageSize: 10,
      filters: { historical: true }
    });
    expect(denied.items).toEqual([]);
    const allowed = await searchKnowledge(admin, "legacy verification procedure", {
      mode: "lexical",
      page: 1,
      pageSize: 10,
      filters: { historical: true }
    });
    expect(
      allowed.items.some(
        (item) =>
          item.historical && item.documentVersionId === "40000000-0000-4000-8000-000000000001"
      )
    ).toBe(true);
  });

  it("links conversation messages and citations without granting cross-department case access", async () => {
    const detail = await getCaseDetail(employee, caseId);
    expect(detail.relatedConversationId).toBe(conversationId);
    expect(detail.messages.length).toBeGreaterThan(0);
    expect(detail.citations.some((citation) => citation.id === citationId)).toBe(true);
    expect(
      await getDb().select().from(caseCitations).where(eq(caseCitations.caseId, caseId))
    ).not.toHaveLength(0);
    await expect(getCaseDetail(credit, caseId)).rejects.toThrow("NOT_FOUND");
    await expect(getCaseDetail(employee, randomUUID())).rejects.toThrow("NOT_FOUND");
  });

  it("persists escalation and resolution events and prevents event rewriting", async () => {
    await updateCase(employee, caseId, {
      status: "ESCALATED",
      escalationReason: "Synthetic review required"
    });
    const resolved = await updateCase(employee, caseId, {
      status: "RESOLVED",
      resolution: "Synthetic resolution verified"
    });
    expect(resolved.status).toBe("RESOLVED");
    expect(resolved.resolution).toBe("Synthetic resolution verified");
    expect(resolved.events.map((event) => event.type)).toEqual(
      expect.arrayContaining(["CASE_ESCALATED", "CASE_RESOLVED", "STATUS_CHANGED"])
    );
    const [event] = await getDb().select().from(caseEvents).where(eq(caseEvents.caseId, caseId));
    await expect(
      getDb().update(caseEvents).set({ type: "TAMPERED" }).where(eq(caseEvents.id, event.id))
    ).rejects.toThrow();
  });

  it("validates, quarantines, scans, stores, authorizes and removes case evidence", async () => {
    const stored = await uploadCaseFile(
      employee,
      caseId,
      new File(["synthetic case evidence"], "case-evidence.txt", { type: "text/plain" })
    );
    const record = await getCaseFile(employee, caseId, stored.id);
    expect(record.scanStatus).toBe("COMPLETED");
    expect(record.checksumSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(record.storageKey).toMatch(/^temporary\/cases\//);
    expect(await objectStorage.exists(record.storageKey)).toBe(true);
    await expect(getCaseFile(credit, caseId, stored.id)).rejects.toThrow("NOT_FOUND");
    await expect(getCaseFile(employee, caseId, randomUUID())).rejects.toThrow("NOT_FOUND");
    await removeCaseFile(employee, caseId, stored.id);
    expect(await objectStorage.exists(record.storageKey)).toBe(false);
    expect(await getDb().select().from(caseFiles).where(eq(caseFiles.id, stored.id))).toEqual([]);
  });
});
