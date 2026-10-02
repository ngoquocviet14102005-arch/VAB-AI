// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { FakeLlmProvider } from "@/modules/ai/infrastructure/providers";
import { ask, createConversation, deleteConversation } from "./service";
import { InMemoryObservabilityAdapter } from "@/modules/observability/infrastructure/in-memory-collector";
import type {
  ObservabilityAdapter,
  ObservabilityTraceContext
} from "@/modules/observability/domain/types";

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

process.env.AI_PROVIDER = "fake";
process.env.AI_MODEL = "deterministic-grounded-v1";
process.env.EMBEDDING_PROVIDER = "fake";
process.env.EMBEDDING_MODEL = "deterministic-hash-v1";

suite("Observability & Telemetry Boundary Security Proofs (Phase 4.8F)", () => {
  let conversationId = "";

  beforeEach(async () => {
    conversationId = (
      await createConversation(operationsUser, "Observability boundary test conversation")
    ).id;
  });

  afterEach(async () => {
    if (conversationId) {
      await deleteConversation(operationsUser, conversationId).catch(() => {});
    }
  });

  it("MANDATORY SECURITY PROOF: proves telemetry does NOT leak raw PII, document text, or API keys", async () => {
    const collector = new InMemoryObservabilityAdapter();

    const syntheticEmail = "test.customer.vab@vietabank.com.vn";
    const syntheticPhone = "0987654321";
    const syntheticCccd = "001099887766";
    const syntheticAccount = "98765432101234";
    const syntheticSecretApiKey = "sk-live-vab-intelligence-secret-token-abcdef";
    const syntheticConfidentialDocChunk = "CONFIDENTIAL_BANKING_INTERNAL_POLICY_SECRET_TEXT_12345";

    const queryWithPiiAndSecrets = `Khách hàng Nguyen Van A, email ${syntheticEmail}, SĐT ${syntheticPhone}, CCCD ${syntheticCccd}, STK ${syntheticAccount}, khóa ${syntheticSecretApiKey} cần tư vấn.`;

    const result = await ask(operationsUser, conversationId, queryWithPiiAndSecrets, {
      observability: collector,
      retriever: async () => ({
        sources: [
          {
            id: "chunk-confidential-001",
            documentId: "doc-001",
            documentVersionId: "ver-001",
            title: "Quy trình xác minh",
            version: 1,
            content: syntheticConfidentialDocChunk,
            classification: "INTERNAL",
            documentType: "SOP",
            effectiveAt: null,
            pageNumber: null,
            sheetName: null,
            section: null,
            heading: null,
            externalAllowed: true,
            score: 0.95
          }
        ],
        vectorFailed: false,
        embeddingTokens: 25
      })
    });

    expect(result.status).toBe("COMPLETE");

    const traces = collector.getTraces();
    expect(traces.length).toBeGreaterThanOrEqual(1);

    // Serialize ALL emitted telemetry
    const serializedTelemetry = JSON.stringify(traces);

    // 1. Assert raw email is NEVER present in emitted telemetry
    expect(serializedTelemetry).not.toContain(syntheticEmail);

    // 2. Assert raw phone number is NEVER present in emitted telemetry
    expect(serializedTelemetry).not.toContain(syntheticPhone);

    // 3. Assert raw CCCD identifier is NEVER present in emitted telemetry
    expect(serializedTelemetry).not.toContain(syntheticCccd);

    // 4. Assert raw account number is NEVER present in emitted telemetry
    expect(serializedTelemetry).not.toContain(syntheticAccount);

    // 5. Assert raw API key is NEVER present in emitted telemetry
    expect(serializedTelemetry).not.toContain(syntheticSecretApiKey);

    // 6. Assert raw document chunk text is NEVER present in emitted telemetry
    expect(serializedTelemetry).not.toContain(syntheticConfidentialDocChunk);

    // 7. Verify pseudonymous IDs are used instead of raw database IDs in trace metadata
    const trace = traces[0];
    expect(trace.userPseudonym).toMatch(/^u_[a-f0-9]{12}$/);
    expect(trace.conversationPseudonym).toMatch(/^c_[a-f0-9]{12}$/);
    expect(trace.userPseudonym).not.toContain(operationsUser.id);
    expect(trace.conversationPseudonym).not.toContain(conversationId);
  });

  it("FAILURE ISOLATION: proves observability adapter failure does NEVER break AI chat response", async () => {
    // Deliberately broken adapter that throws unhandled exceptions on all operations
    const brokenAdapter: ObservabilityAdapter = {
      name: "broken-exploding-adapter",
      startTrace: () => {
        throw new Error("Simulated Langfuse fatal network crash (ECONNREFUSED)");
      },
      flush: async () => {
        throw new Error("Simulated flush crash");
      }
    };

    // Chat request must succeed normally despite catastrophic observability failure
    const result = await ask(operationsUser, conversationId, "Xin chào", {
      observability: brokenAdapter
    });

    expect(result.status).toBe("COMPLETE");
    expect(result.response.text).toBeDefined();
    expect(result.response.text.length).toBeGreaterThan(0);
  });

  it("FAILURE ISOLATION: proves span recording errors inside trace context do not break response", async () => {
    const throwingTraceContext: ObservabilityTraceContext = {
      traceId: "throw-test",
      recordRetrieval: () => {
        throw new Error("Retrieval span serialization error");
      },
      recordAuthorization: () => {
        throw new Error("Auth span error");
      },
      recordReranking: () => {
        throw new Error("Rerank span error");
      },
      recordPiiGuard: () => {
        throw new Error("PII span error");
      },
      recordProviderCall: () => {
        throw new Error("Provider span error");
      },
      recordGrounding: () => {
        throw new Error("Grounding span error");
      },
      complete: async () => {
        throw new Error("Trace completion flush error");
      },
      fail: async () => {
        throw new Error("Trace fail error");
      }
    };

    const faultyAdapter: ObservabilityAdapter = {
      name: "faulty-context-adapter",
      startTrace: () => throwingTraceContext,
      flush: async () => {}
    };

    const result = await ask(operationsUser, conversationId, "Xin chào bạn", {
      observability: faultyAdapter
    });

    expect(result.status).toBe("COMPLETE");
    expect(result.response).toBeDefined();
  });

  it("TRACE HIERARCHY: captures complete lifecycle with expected spans and generations", async () => {
    const collector = new InMemoryObservabilityAdapter();

    const result = await ask(
      operationsUser,
      conversationId,
      "Quy trình hiện hành xử lý khóa OTP tổng hợp là gì?",
      {
        observability: collector,
        llm: new FakeLlmProvider()
      }
    );

    expect(result.status).toBe("COMPLETE");

    const traces = collector.getTraces();
    expect(traces).toHaveLength(1);
    const trace = traces[0];

    // Assert trace root metadata
    expect(trace.metadata.requestMode).toBeDefined();
    expect(trace.totalLatencyMs).toBeGreaterThanOrEqual(0);
    expect(trace.status).toBe("COMPLETE");

    // Assert spans
    const spanNames = trace.spans.map((s) => s.name);
    expect(spanNames).toContain("retrieval");
    expect(spanNames).toContain("authorization");
    expect(spanNames).toContain("reranking");
    expect(spanNames).toContain("pii_guard");
    expect(spanNames).toContain("grounding");

    // Assert generation
    expect(trace.generations.length).toBeGreaterThanOrEqual(1);
    const providerGen = trace.generations[0];
    expect(providerGen.name).toBe("provider_call");
    expect(providerGen.metadata.provider).toBeDefined();
    expect(providerGen.metadata.model).toBeDefined();

    // Assert grounding span has groundingStatus and citationCount
    const groundingSpan = trace.spans.find((s) => s.name === "grounding");
    expect(groundingSpan?.metadata.groundingStatus).toBeDefined();
    expect(typeof groundingSpan?.metadata.citationCount).toBe("number");
  });
});
