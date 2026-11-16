import { describe, expect, it } from "vitest";
import {
  containsSensitiveData,
  pseudonymizeId,
  sanitizeTelemetryMetadata
} from "../infrastructure/sanitizer";
import { NoopObservabilityAdapter } from "../infrastructure/noop-adapter";
import { InMemoryObservabilityAdapter } from "../infrastructure/in-memory-collector";
import { LangfuseObservabilityAdapter } from "../infrastructure/langfuse-adapter";
import { getObservabilityAdapter } from "../infrastructure/factory";

describe("Observability & Tracing Architecture (Phase 4.8F)", () => {
  describe("Sanitizer & Telemetry Metadata Allowlist Guard", () => {
    it("drops unknown and unapproved metadata keys automatically", () => {
      const raw = {
        candidateCount: 5,
        model: "gemini-2.5-flash",
        unapproved_secret_field: "should_be_dropped",
        internal_db_query: "SELECT * FROM users",
        random_hack_key: 12345
      };

      const { sanitized, droppedCount } = sanitizeTelemetryMetadata(raw);
      expect(sanitized.candidateCount).toBe(5);
      expect(sanitized.model).toBe("gemini-2.5-flash");
      expect(sanitized.unapproved_secret_field).toBeUndefined();
      expect(sanitized.internal_db_query).toBeUndefined();
      expect(sanitized.random_hack_key).toBeUndefined();
      expect(droppedCount).toBe(3);
    });

    it("drops raw document chunks or long text excerpts exceeding length bound", () => {
      const longText = "A".repeat(250);
      const raw = {
        model: "gemini-2.5-flash",
        errorClass: longText // string key in allowlist, but value is overly long text chunk
      };

      const { sanitized, droppedCount, sensitiveScrubbedCount } = sanitizeTelemetryMetadata(raw);
      expect(sanitized.model).toBe("gemini-2.5-flash");
      expect(sanitized.errorClass).toBeUndefined();
      expect(droppedCount).toBe(1);
      expect(sensitiveScrubbedCount).toBe(1);
    });

    it("detects and scrubs synthetic emails, phones, CCCDs, and account numbers", () => {
      expect(containsSensitiveData("lienhe@vietabank.com.vn")).toBe(true);
      expect(containsSensitiveData("0912345678")).toBe(true);
      expect(containsSensitiveData("001099012345")).toBe(true);
      expect(containsSensitiveData("98765432109876")).toBe(true);
      expect(containsSensitiveData("sk-ant-api03-secret123456")).toBe(true);
      expect(containsSensitiveData("gemini-2.5-flash")).toBe(false);
      expect(containsSensitiveData("GROUNDED")).toBe(false);

      const raw = {
        errorClass: "Error contacting user@vietabank.com.vn",
        routingReason: "DEFAULT_STANDARD"
      };
      const { sanitized, sensitiveScrubbedCount } = sanitizeTelemetryMetadata(raw);
      expect(sanitized.errorClass).toBe("[SCRUBBED_SENSITIVE]");
      expect(sanitized.routingReason).toBe("DEFAULT_STANDARD");
      expect(sensitiveScrubbedCount).toBe(1);
    });

    it("scrubs API keys and Bearer tokens if present in metadata values", () => {
      const raw = {
        errorClass: "Failed with sk-live-secret-test-token-abcdef",
        status: "FAILED"
      };
      const { sanitized, sensitiveScrubbedCount } = sanitizeTelemetryMetadata(raw);
      expect(sanitized.errorClass).toBe("[SCRUBBED_SENSITIVE]");
      expect(sanitized.status).toBe("FAILED");
      expect(sensitiveScrubbedCount).toBe(1);
    });

    it("safely filters piiEntityTypes to allow only safe entity type enum strings", () => {
      const raw = {
        piiEntityTypes: [
          "EMAIL_ADDRESS",
          "VN_PHONE",
          "MALICIOUS_TAG_<script>",
          "VeryLongInvalidEntityNameExceedingFortyCharactersLimitHere"
        ]
      };
      const { sanitized } = sanitizeTelemetryMetadata(raw);
      expect(sanitized.piiEntityTypes).toEqual(["EMAIL_ADDRESS", "VN_PHONE"]);
    });

    it("deterministically pseudonymizes IDs without revealing original UUIDs", () => {
      const id1 = "c0a80101-0000-0000-0000-000000000001";
      const id2 = "c0a80101-0000-0000-0000-000000000002";
      const pseudo1 = pseudonymizeId(id1, "u");
      const pseudo2 = pseudonymizeId(id2, "u");

      expect(pseudo1).toMatch(/^u_[a-f0-9]{12}$/);
      expect(pseudo2).toMatch(/^u_[a-f0-9]{12}$/);
      expect(pseudo1).not.toBe(pseudo2);
      expect(pseudo1).not.toContain(id1);

      // Deterministic: same ID gives same pseudonym
      expect(pseudonymizeId(id1, "u")).toBe(pseudo1);
    });
  });

  describe("Adapter Factory & Engine Resolution", () => {
    it("defaults to NoopObservabilityAdapter when OBSERVABILITY=off or unset", () => {
      const adapter = getObservabilityAdapter("off");
      expect(adapter).toBeInstanceOf(NoopObservabilityAdapter);
      expect(adapter.name).toBe("off");
    });

    it("returns InMemoryObservabilityAdapter when mode is memory", () => {
      const adapter = getObservabilityAdapter("memory");
      expect(adapter).toBeInstanceOf(InMemoryObservabilityAdapter);
      expect(adapter.name).toBe("memory");
    });

    it("returns LangfuseObservabilityAdapter when mode is langfuse", () => {
      const adapter = getObservabilityAdapter("langfuse");
      expect(adapter).toBeInstanceOf(LangfuseObservabilityAdapter);
      expect(adapter.name).toBe("langfuse");
    });
  });

  describe("In-Memory Telemetry Collector & Trace Hierarchy", () => {
    it("records full trace hierarchy with spans and generations", async () => {
      const collector = new InMemoryObservabilityAdapter();
      const trace = collector.startTrace({
        conversationId: "conv-12345",
        userId: "user-67890",
        messageId: "msg-99999",
        mode: "INTERNAL_KNOWLEDGE",
        orgScope: "IT_DEPT",
        classification: "INTERNAL"
      });

      // 1. Retrieval
      trace.recordRetrieval({
        candidateCount: 10,
        authorizedCount: 8,
        vectorFailed: false,
        latencyMs: 12,
        embeddingTokens: 32
      });

      // 2. Authorization
      trace.recordAuthorization({
        authorizedCount: 8,
        deniedCount: 2
      });

      // 3. Reranking
      trace.recordReranking({
        rerankerEngine: "bge-reranker-v2-m3",
        modelName: "bge-reranker-v2-m3",
        candidateCount: 8,
        finalTopK: 3,
        fallbackUsed: false,
        latencyMs: 15
      });

      // 4. PII Guard
      trace.recordPiiGuard({
        guardEngine: "presidio",
        entityTypes: ["EMAIL_ADDRESS", "VN_PHONE"], // Types only
        entityCount: 2,
        fallbackUsed: false,
        latencyMs: 25
      });

      // 5. Provider Call (Generation)
      trace.recordProviderCall({
        provider: "gemini",
        model: "gemini-2.5-flash",
        inputTokens: 120,
        outputTokens: 85,
        latencyMs: 450,
        success: true,
        thinkingLevel: "medium",
        requestedTier: "DEFAULT",
        actualTier: "DEFAULT",
        routingReason: "DEFAULT_STANDARD",
        fallbackUsed: false
      });

      // 6. Grounding
      trace.recordGrounding({
        groundingStatus: "GROUNDED",
        citationCount: 2,
        conflictDetected: false,
        validationResult: "VALID"
      });

      // 7. Complete
      await trace.complete({
        status: "COMPLETE",
        totalLatencyMs: 505
      });

      const traces = collector.getTraces();
      expect(traces).toHaveLength(1);
      const emitted = traces[0];

      expect(emitted.traceId).toBe("msg-99999");
      expect(emitted.status).toBe("COMPLETE");
      expect(emitted.totalLatencyMs).toBe(505);
      expect(emitted.conversationPseudonym).toMatch(/^c_[a-f0-9]{12}$/);
      expect(emitted.userPseudonym).toMatch(/^u_[a-f0-9]{12}$/);
      expect(emitted.messagePseudonym).toMatch(/^m_[a-f0-9]{12}$/);

      // Verify Spans
      const spanNames = emitted.spans.map((s) => s.name);
      expect(spanNames).toContain("retrieval");
      expect(spanNames).toContain("authorization");
      expect(spanNames).toContain("reranking");
      expect(spanNames).toContain("pii_guard");
      expect(spanNames).toContain("grounding");

      // Verify Generation
      expect(emitted.generations).toHaveLength(1);
      const gen = emitted.generations[0];
      expect(gen.name).toBe("provider_call");
      expect(gen.metadata.provider).toBe("gemini");
      expect(gen.metadata.model).toBe("gemini-2.5-flash");
      expect(gen.metadata.inputTokens).toBe(120);
      expect(gen.metadata.outputTokens).toBe(85);
      expect(gen.metadata.totalTokens).toBe(205);

      // Verify PII guard metadata has types only
      const piiSpan = emitted.spans.find((s) => s.name === "pii_guard");
      expect(piiSpan?.metadata.piiGuardEngine).toBe("presidio");
      expect(piiSpan?.metadata.piiEntityTypes).toEqual(["EMAIL_ADDRESS", "VN_PHONE"]);
      expect(piiSpan?.metadata.piiEntityCount).toBe(2);

      // Verify Reranker metadata
      const rerankSpan = emitted.spans.find((s) => s.name === "reranking");
      expect(rerankSpan?.metadata.rerankerEngine).toBe("bge-reranker-v2-m3");
      expect(rerankSpan?.metadata.rerankerTopK).toBe(3);
    });

    it("records failure trace when request fails", async () => {
      const collector = new InMemoryObservabilityAdapter();
      const trace = collector.startTrace({
        conversationId: "conv-err",
        userId: "user-err",
        messageId: "msg-err",
        mode: "INTERNAL_KNOWLEDGE"
      });

      await trace.fail(new Error("Database connection timeout"), 120);

      const traces = collector.getTraces();
      expect(traces).toHaveLength(1);
      expect(traces[0].status).toBe("FAILED");
      expect(traces[0].metadata.errorClass).toBe("Error");
      expect(traces[0].totalLatencyMs).toBe(120);
    });
  });

  describe("Langfuse Failure Isolation (Non-Security-Critical)", () => {
    it("handles missing credentials gracefully without throwing", async () => {
      // Langfuse adapter initialized with disabled mode or placeholder credentials
      const adapter = new LangfuseObservabilityAdapter({
        enabled: false,
        publicKey: "pk-test",
        secretKey: "sk-test"
      });

      expect(() => {
        const trace = adapter.startTrace({
          conversationId: "c-1",
          userId: "u-1",
          messageId: "m-1",
          mode: "INTERNAL_KNOWLEDGE"
        });
        trace.recordRetrieval({ candidateCount: 3, authorizedCount: 3, latencyMs: 10 });
        trace.recordProviderCall({
          provider: "test",
          model: "test-model",
          latencyMs: 100,
          success: true
        });
      }).not.toThrow();

      await expect(adapter.flush()).resolves.not.toThrow();
      await expect(adapter.shutdown()).resolves.not.toThrow();
    });

    it("safely catches and swallows internal SDK errors during trace operations", async () => {
      const adapter = new LangfuseObservabilityAdapter({
        enabled: false
      });

      const trace = adapter.startTrace({
        conversationId: "c-error",
        userId: "u-error",
        messageId: "m-error",
        mode: "INTERNAL_KNOWLEDGE"
      });

      (trace as unknown as { traceClient: unknown }).traceClient = {
        span: () => {
          throw new Error("Simulated Langfuse SDK error (ECONNREFUSED)");
        },
        generation: () => {
          throw new Error("Simulated Langfuse SDK timeout");
        },
        update: () => {
          throw new Error("Simulated Langfuse update failure");
        }
      };

      expect(() => {
        trace.recordRetrieval({ candidateCount: 2, authorizedCount: 2, latencyMs: 5 });
        trace.recordProviderCall({
          provider: "gemini",
          model: "gemini-2.5-flash",
          latencyMs: 200,
          success: true
        });
      }).not.toThrow();

      await expect(
        trace.complete({
          status: "COMPLETE",
          totalLatencyMs: 250
        })
      ).resolves.not.toThrow();
    });
  });
});
