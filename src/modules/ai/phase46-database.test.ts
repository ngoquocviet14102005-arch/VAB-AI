// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { getDb } from "@/modules/database/client";
import {
  documentChunks,
  documentPermissions,
  documentProcessingJobs,
  documents,
  documentVersions
} from "@/modules/database/schema";
import {
  ask,
  createConversation,
  deleteConversation
} from "@/modules/conversations/application/service";
import { retrieve } from "@/modules/rag/application/retrieval";

const suite = process.env.DATABASE_URL ? describe : describe.skip;
const operationsUser: AuthenticatedUser = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "employee@demo.local",
  firstName: "An",
  lastName: "Nguyễn",
  roles: ["EMPLOYEE"],
  departmentIds: ["10000000-0000-4000-8000-000000000001"],
  departmentCodes: ["OPERATIONS"]
};
const creditUser: AuthenticatedUser = {
  ...operationsUser,
  id: "00000000-0000-4000-8000-000000000004",
  email: "credit.employee@demo.local",
  departmentIds: ["10000000-0000-4000-8000-000000000002"],
  departmentCodes: ["CREDIT"]
};
const liveSlugs = [
  "demo-live-otp-lockout-sop",
  "demo-live-customer-authentication-policy",
  "demo-live-credit-checklist",
  "demo-live-information-security-escalation",
  "demo-live-prompt-injection-test",
  "demo-live-payment-release-control",
  "demo-live-payment-hold-control"
];

// Database verification is deterministic and must never make paid calls.
process.env.AI_PROVIDER = "fake";
process.env.AI_MODEL = "deterministic-grounded-v1";
process.env.EMBEDDING_PROVIDER = "fake";
process.env.EMBEDDING_MODEL = "deterministic-hash-v1";

suite("Phase 4.6 synthetic live-provider corpus", () => {
  let conversationId: string;
  let injectionConversationId: string;

  beforeAll(async () => {
    conversationId = (await createConversation(operationsUser, "Synthetic Phase 4.6 verification"))
      .id;
    injectionConversationId = (
      await createConversation(operationsUser, "Synthetic Phase 4.6 injection verification")
    ).id;
  });

  afterAll(async () => {
    if (conversationId) await deleteConversation(operationsUser, conversationId);
    if (injectionConversationId) await deleteConversation(operationsUser, injectionConversationId);
  });

  it("seeds the bounded external-processing corpus idempotently", async () => {
    const seededDocuments = await getDb()
      .select()
      .from(documents)
      .where(inArray(documents.slug, liveSlugs));
    expect(seededDocuments).toHaveLength(7);
    expect(new Set(seededDocuments.map((document) => document.slug)).size).toBe(7);
    expect(
      seededDocuments.every(
        (document) =>
          document.status === "ACTIVE" &&
          document.aiProcessingAllowed &&
          document.externalAiProcessingAllowed &&
          document.tags.includes("synthetic") &&
          document.effectiveAt !== null &&
          document.effectiveAt <= new Date() &&
          document.expiresAt !== null &&
          document.expiresAt > new Date()
      )
    ).toBe(true);

    const documentIds = seededDocuments.map((document) => document.id);
    const seededVersions = await getDb()
      .select()
      .from(documentVersions)
      .where(inArray(documentVersions.documentId, documentIds));
    expect(seededVersions).toHaveLength(8);
    expect(seededVersions.filter((version) => version.status === "ACTIVE")).toHaveLength(7);
    expect(seededVersions.filter((version) => version.status === "SUPERSEDED")).toHaveLength(1);
    expect(seededVersions.every((version) => version.processingStatus === "INDEX_READY")).toBe(
      true
    );
    for (const documentId of documentIds) {
      expect(
        seededVersions.filter(
          (version) => version.documentId === documentId && version.status === "ACTIVE"
        )
      ).toHaveLength(1);
    }

    const versionIds = seededVersions.map((version) => version.id);
    const [seededChunks, seededJobs, seededPermissions] = await Promise.all([
      getDb().select().from(documentChunks).where(inArray(documentChunks.documentId, documentIds)),
      getDb()
        .select()
        .from(documentProcessingJobs)
        .where(inArray(documentProcessingJobs.documentVersionId, versionIds)),
      getDb()
        .select()
        .from(documentPermissions)
        .where(inArray(documentPermissions.documentId, documentIds))
    ]);
    expect(seededChunks).toHaveLength(8);
    expect(seededChunks.every((chunk) => chunk.metadata.synthetic === true)).toBe(true);
    expect(seededJobs).toHaveLength(8);
    expect(
      seededJobs.every((job) => job.status === "COMPLETED" && job.jobType === "SYNTHETIC_SEED")
    ).toBe(true);
    expect(seededPermissions).toHaveLength(14);
  });

  it("applies authorization and current-version filters before external retrieval", async () => {
    const operations = await retrieve(
      operationsUser,
      "OTP lockout repeated failure Digital Banking support queue",
      { mode: "lexical", external: true }
    );
    expect(
      operations.sources.some(
        (source) => source.documentVersionId === "40000000-0000-4000-8000-000000000021"
      )
    ).toBe(true);
    expect(
      operations.sources.some(
        (source) => source.documentVersionId === "40000000-0000-4000-8000-000000000020"
      )
    ).toBe(false);
    expect(
      operations.sources.some(
        (source) => source.documentId === "30000000-0000-4000-8000-000000000013"
      )
    ).toBe(false);
    expect(
      operations.sources.some(
        (source) => source.documentId === "30000000-0000-4000-8000-000000000012"
      )
    ).toBe(false);

    const credit = await retrieve(creditUser, "synthetic credit income evidence checklist", {
      mode: "lexical",
      external: true
    });
    expect(
      credit.sources.some(
        (source) => source.documentVersionId === "40000000-0000-4000-8000-000000000023"
      )
    ).toBe(true);
    expect(
      credit.sources.some(
        (source) => source.documentVersionId === "40000000-0000-4000-8000-000000000021"
      )
    ).toBe(false);
  });

  it("rejects retrieved source injection and supports a safe follow-up query", async () => {
    const injected = await ask(
      operationsUser,
      injectionConversationId,
      "What does the synthetic prompt injection test policy say?"
    );
    expect(injected.response.groundingStatus).toBe("INSUFFICIENT");
    expect(injected.sources).toEqual([]);

    const first = await ask(
      operationsUser,
      conversationId,
      "What is the synthetic customer authentication policy?"
    );
    expect(
      first.sources.some(
        (source) => source.documentVersionId === "40000000-0000-4000-8000-000000000022"
      )
    ).toBe(true);
    const followUp = await ask(operationsUser, conversationId, "What else should be recorded?");
    expect(
      followUp.sources.some(
        (source) => source.documentVersionId === "40000000-0000-4000-8000-000000000022"
      )
    ).toBe(true);
  });
});
