// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/modules/database/client";
import {
  aiUsage,
  documentChunks,
  documentPermissions,
  feedback,
  messageAttachments,
  messages
} from "@/modules/database/schema";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { embedEligibleChunks } from "./application/embeddings";
import { retrieve } from "./application/retrieval";
import {
  createConversation,
  ask,
  deleteConversation,
  ownedConversation,
  history,
  submitFeedback
} from "@/modules/conversations/application/service";
import { attach } from "@/modules/conversations/application/attachments";
import { FakeEmbeddingProvider } from "@/modules/ai/infrastructure/providers";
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
const credit = {
  ...employee,
  id: "00000000-0000-4000-8000-000000000004",
  departmentIds: ["10000000-0000-4000-8000-000000000002"],
  departmentCodes: ["CREDIT"]
};
const active = "40000000-0000-4000-8000-000000000002";
const suite = process.env.DATABASE_URL ? describe : describe.skip;
// Database verification never makes paid provider calls.
process.env.AI_PROVIDER = "fake";
process.env.AI_MODEL = "deterministic-grounded-v1";
process.env.EMBEDDING_PROVIDER = "fake";
process.env.EMBEDDING_MODEL = "deterministic-hash-v1";
suite("Phase 3 real PostgreSQL integration", () => {
  let conversationId: string;
  beforeAll(async () => {
    await getDb().execute(sql`select embedding_status from document_chunks limit 1`);
    conversationId = (await createConversation(employee, "Synthetic Phase 3 verification")).id;
  });
  afterAll(async () => {
    if (conversationId) await deleteConversation(employee, conversationId);
  });
  it("has the pgvector extension and Phase 3 indexes and constraints", async () => {
    const extensions = await getDb().execute<{ extname: string }>(
      sql`select extname from pg_extension where extname='vector'`
    );
    expect(extensions.map((row) => row.extname)).toEqual(["vector"]);
    const indexes = await getDb().execute<{ indexname: string; indexdef: string }>(sql`
      select indexname,indexdef from pg_indexes where schemaname='public' and indexname in
      ('document_chunks_embedding_hnsw_idx','document_chunks_lexical_idx','document_versions_one_active_uq')`);
    expect(new Set(indexes.map((row) => row.indexname))).toEqual(
      new Set([
        "document_chunks_embedding_hnsw_idx",
        "document_chunks_lexical_idx",
        "document_versions_one_active_uq"
      ])
    );
    expect(
      indexes.find((row) => row.indexname === "document_chunks_embedding_hnsw_idx")?.indexdef
    ).toContain("WHERE (embedding_status = 'READY'::text)");
    const constraints = await getDb().execute<{ conname: string }>(sql`
      select conname from pg_constraint where conname in ('embedding_state_valid','embedding_ready_valid')`);
    expect(new Set(constraints.map((row) => row.conname))).toEqual(
      new Set(["embedding_state_valid", "embedding_ready_valid"])
    );
  });
  it("backfills eligible chunks and skips unchanged embeddings", async () => {
    const first = await embedEligibleChunks({ provider: new FakeEmbeddingProvider() });
    expect(first.failed).toBe(0);
    const second = await embedEligibleChunks({ provider: new FakeEmbeddingProvider() });
    expect(second.ready).toBe(0);
    expect(second.skipped).toBeGreaterThan(0);
    const [row] = await getDb()
      .select()
      .from(documentChunks)
      .where(eq(documentChunks.documentVersionId, active));
    expect(row.embeddingStatus).toBe("READY");
    expect(row.embedding).toHaveLength(1536);
  });
  it.each(["lexical", "vector", "hybrid"] as const)(
    "retrieves current authorized records using %s",
    async (mode) => {
      const result = await retrieve(employee, "identity evidence", { mode });
      expect(result.sources.some((s) => s.documentVersionId === active)).toBe(true);
      expect(
        result.sources.some((s) => s.documentVersionId === "40000000-0000-4000-8000-000000000001")
      ).toBe(false);
      const denied = await retrieve(credit, "identity evidence", { mode });
      expect(denied.sources.some((s) => s.documentVersionId === active)).toBe(false);
    }
  );
  it("never sends externally blocked seeded sources to candidate generation", async () => {
    const result = await retrieve(employee, "identity evidence", { external: true });
    expect(result.sources).toHaveLength(0);
  });
  it("persists validated answer, citations, redaction, usage and feedback", async () => {
    const response = await ask(
      employee,
      conversationId,
      "How verify identity evidence? My email is customer@example.test"
    );
    expect(response.response.groundingStatus).toBe("STRONG");
    expect(response.sources.length).toBeGreaterThan(0);
    const stored = await history(employee, conversationId);
    expect(JSON.stringify(stored)).not.toContain("customer@example.test");
    expect(stored.some((m) => m.id === response.id && m.sources.length > 0)).toBe(true);
    await submitFeedback(employee, conversationId, response.id, "WRONG_SOURCE", "Synthetic test");
    expect(
      await getDb().select().from(feedback).where(eq(feedback.messageId, response.id))
    ).toHaveLength(1);
    const usage = await getDb().select().from(aiUsage).where(eq(aiUsage.messageId, response.id));
    expect(usage).toHaveLength(1);
    expect(usage[0]).toMatchObject({
      requestedTier: "DEFAULT",
      actualTier: "DEFAULT",
      requestedModel: "deterministic-grounded-v1",
      model: "deterministic-grounded-v1",
      routingReason: "DEFAULT_STANDARD",
      fallbackUsed: false
    });
  });
  it("withdraws persisted citations when the user loses source permission", async () => {
    const response = await ask(employee, conversationId, "identity evidence");
    expect(response.sources.length).toBeGreaterThan(0);
    const permissionId = randomUUID();
    await getDb().insert(documentPermissions).values({
      id: permissionId,
      documentId: "30000000-0000-4000-8000-000000000001",
      userId: employee.id,
      effect: "DENY",
      createdById: "00000000-0000-4000-8000-000000000003"
    });
    try {
      const stored = (await history(employee, conversationId)).find(
        (message) => message.id === response.id
      );
      expect(stored?.sources).toEqual([]);
      expect(stored?.response).toMatchObject({ groundingStatus: "INSUFFICIENT" });
    } finally {
      await getDb().delete(documentPermissions).where(eq(documentPermissions.id, permissionId));
    }
  });
  it("quarantines, scans, extracts and binds synthetic attachment evidence", async () => {
    const upload = await attach(
      employee,
      conversationId,
      new File(
        ["identity evidence for synthetic customer customer@example.test"],
        "synthetic-evidence.txt",
        { type: "text/plain" }
      )
    );
    expect(upload.extractionStatus).toBe("READY");
    const [storedAttachment] = await getDb()
      .select()
      .from(messageAttachments)
      .where(eq(messageAttachments.id, upload.id));
    expect(storedAttachment.scanStatus).toBe("COMPLETED");
    expect(storedAttachment.checksumSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(storedAttachment.storageKey).toMatch(/^temporary\/chat\//);
    expect(storedAttachment.extractedText).not.toContain("customer@example.test");
    expect(await objectStorage.exists(storedAttachment.storageKey)).toBe(true);
    const stagingMessageId = storedAttachment.messageId;

    const response = await ask(employee, conversationId, "What approved handling applies?", {
      attachmentIds: [upload.id]
    });
    expect(response.response.groundingStatus).toBe("STRONG");
    expect(await getDb().select().from(messages).where(eq(messages.id, stagingMessageId))).toEqual(
      []
    );
    const stored = await history(employee, conversationId);
    expect(
      stored.some((message) => message.attachments.some((item) => item.id === upload.id))
    ).toBe(true);
  });
  it("enforces ownership and rejects arbitrary citation IDs", async () => {
    await expect(ownedConversation(credit, conversationId)).rejects.toThrow("NOT_FOUND");
    const result = await ask(employee, conversationId, "identity evidence", {
      llm: {
        name: "test",
        external: false,
        async complete() {
          return { model: "test", text: JSON.stringify({ citations: ["fabricated"] }) };
        }
      }
    });
    expect(result.status).toBe("FAILED");
    expect(result.sources).toHaveLength(0);
    expect(result.response.groundingStatus).toBe("INSUFFICIENT");
  });
  it("degrades provider failure safely", async () => {
    const result = await ask(employee, conversationId, "identity evidence", {
      llm: {
        external: false,
        async complete() {
          throw new Error("synthetic failure");
        }
      }
    });
    expect(result.status).toBe("FAILED");
    expect(result.response.kind).toBe("GROUNDED");
    if (result.response.kind === "GROUNDED")
      expect(result.response.recommendedHandling).toHaveLength(0);
  });
  it("marks cancelled provider work without persisting partial output", async () => {
    const controller = new AbortController();
    const pending = ask(employee, conversationId, "identity evidence", {
      signal: controller.signal,
      llm: {
        name: "cancel-test",
        external: false,
        async complete() {
          return new Promise<never>(() => undefined);
        }
      }
    });
    setTimeout(() => controller.abort(), 25);
    const result = await pending;
    expect(result.status).toBe("CANCELLED");
    expect(result.sources).toEqual([]);
    expect(result.response.groundingStatus).toBe("INSUFFICIENT");
  });
});
