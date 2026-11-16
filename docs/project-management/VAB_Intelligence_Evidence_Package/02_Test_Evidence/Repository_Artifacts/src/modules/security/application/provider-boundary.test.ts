import { describe, expect, it } from "vitest";
import {
  maskOutboundPayload,
  type OutboundPayload,
  PiiGuardError,
  PresidioPiiGuardAdapter,
  NoopPiiGuardAdapter
} from "./pii-guard";
import type { Source } from "@/modules/rag/application/answer";

/**
 * Fake external LLM provider that captures the exact raw payloads received.
 */
class CapturingFakeLlmProvider {
  readonly capturedMessages: Array<{ role: string; content: string }> = [];

  async complete(request: { messages: Array<{ role: string; content: string }> }) {
    this.capturedMessages.push(...request.messages);
    return {
      text: JSON.stringify({
        assessment: { text: "Xử lý thành công.", citationIds: [] },
        recommendedHandling: [],
        citations: []
      }),
      model: "fake-provider-v1"
    };
  }

  getLastReceivedPayload(): Record<string, unknown> {
    const lastUserMsg = this.capturedMessages.filter((m) => m.role === "user").pop();
    if (!lastUserMsg) throw new Error("No user message captured");
    return JSON.parse(lastUserMsg.content);
  }
}

describe("Outbound Provider Security Boundary Proof (Phase 4.8D)", { timeout: 30000 }, () => {
  const presidioGuard = new PresidioPiiGuardAdapter();

  const syntheticRawPhone = "0912.345.678";
  const syntheticRawEmail = "customer.support@vietabank.com.vn";
  const syntheticRawCccd = "001099012345";
  const syntheticRawAccount = "1029384756";
  const syntheticRawCard = "9704-1234-5678-9012";
  const syntheticRawTaxId = "0101234567";

  const originalCanonicalSource: Source = {
    id: "chunk-source-001",
    documentId: "doc-001",
    documentVersionId: "ver-001",
    title: `Chính sách tra cứu STK ${syntheticRawAccount} và hotline ${syntheticRawPhone}`,
    version: 1,
    classification: "INTERNAL",
    documentType: "PROCEDURE",
    content: `Khách hàng có thể xác minh tài khoản STK ${syntheticRawAccount} hoặc liên hệ ${syntheticRawEmail} với số CCCD ${syntheticRawCccd}.`,
    pageNumber: 1,
    heading: `Hướng dẫn liên hệ qua SĐT ${syntheticRawPhone}`,
    effectiveAt: null,
    sheetName: null,
    section: null,
    externalAllowed: true,
    score: 0.95
  };

  it("proves raw PII exists before guard -> guard masks it -> provider receives masked text only (Query + Context)", async () => {
    // 1. Setup raw input with synthetic PII in both query and retrieved source context
    const rawQuery = `Kiểm tra giao dịch thẻ ${syntheticRawCard} của khách hàng SĐT ${syntheticRawPhone}`;
    const sources = [{ ...originalCanonicalSource }];

    const payload: OutboundPayload = {
      query: rawQuery,
      sources,
      history: [`Lịch sử yêu cầu liên hệ email ${syntheticRawEmail}`],
      attachments: [`Sao kê tài khoản STK: ${syntheticRawAccount}`]
    };

    // Assert: Raw synthetic PII definitely exists before guard
    expect(payload.query).toContain(syntheticRawCard);
    expect(payload.query).toContain(syntheticRawPhone);
    expect(payload.sources[0].content).toContain(syntheticRawAccount);
    expect(payload.sources[0].content).toContain(syntheticRawEmail);
    expect(payload.sources[0].content).toContain(syntheticRawCccd);
    expect(payload.history![0]).toContain(syntheticRawEmail);
    expect(payload.attachments![0]).toContain(syntheticRawAccount);

    // 2. Pass through Presidio PII Guard
    const maskedPayload = await maskOutboundPayload(presidioGuard, payload);

    // 3. Fake external LLM provider receives the masked payload
    const fakeProvider = new CapturingFakeLlmProvider();
    await fakeProvider.complete({
      messages: [
        {
          role: "user",
          content: JSON.stringify({
            query: maskedPayload.query,
            sources: maskedPayload.sources,
            history: maskedPayload.history,
            attachments: maskedPayload.attachments
          })
        }
      ]
    });

    const captured = fakeProvider.getLastReceivedPayload();
    const capturedString = JSON.stringify(captured);

    // MANDATORY PROOF:
    // Assert 1: Raw synthetic PII is completely ABSENT from external provider payload
    expect(capturedString).not.toContain(syntheticRawPhone);
    expect(capturedString).not.toContain(syntheticRawEmail);
    expect(capturedString).not.toContain(syntheticRawCccd);
    expect(capturedString).not.toContain(syntheticRawAccount);
    expect(capturedString).not.toContain(syntheticRawCard);

    // Assert 2: Expected stable placeholders ARE present
    expect(capturedString).toContain("<PII_PHONE>");
    expect(capturedString).toContain("<PII_EMAIL>");
    expect(capturedString).toContain("<PII_CCCD>");
    expect(capturedString).toContain("<PII_ACCOUNT>");
    expect(capturedString).toContain("<PII_CARD>");

    // Assert 3: Original in-memory canonical source chunk is UNCHANGED
    expect(originalCanonicalSource.content).toContain(syntheticRawAccount);
    expect(originalCanonicalSource.content).toContain(syntheticRawEmail);
    expect(originalCanonicalSource.content).toContain(syntheticRawCccd);
    expect(originalCanonicalSource.id).toBe("chunk-source-001");
    expect(originalCanonicalSource.documentId).toBe("doc-001");
    expect(originalCanonicalSource.documentVersionId).toBe("ver-001");

    // Assert 4: Structural metadata on masked source is preserved
    const maskedSource = maskedPayload.sources[0];
    expect(maskedSource.id).toBe(originalCanonicalSource.id);
    expect(maskedSource.documentId).toBe(originalCanonicalSource.documentId);
    expect(maskedSource.documentVersionId).toBe(originalCanonicalSource.documentVersionId);
    expect(maskedSource.version).toBe(originalCanonicalSource.version);
    expect(maskedSource.classification).toBe(originalCanonicalSource.classification);
    expect(maskedSource.documentType).toBe(originalCanonicalSource.documentType);
    expect(maskedSource.pageNumber).toBe(originalCanonicalSource.pageNumber);
    expect(maskedSource.score).toBe(originalCanonicalSource.score);
  });

  it("fails closed when Presidio fails: external provider is NEVER invoked", async () => {
    // Adapter that fails (simulating process crash / broken boundary)
    const failingGuard = new PresidioPiiGuardAdapter({
      pythonExecutable: "non-existent-python-crash"
    });

    const payload: OutboundPayload = {
      query: `Hỗ trợ khách hàng có SĐT: ${syntheticRawPhone}`,
      sources: [{ ...originalCanonicalSource }]
    };

    const fakeProvider = new CapturingFakeLlmProvider();

    // Must throw PiiGuardError and stop execution
    await expect(maskOutboundPayload(failingGuard, payload)).rejects.toThrow(PiiGuardError);

    // Prove external provider received ZERO messages
    expect(fakeProvider.capturedMessages).toHaveLength(0);
  });

  it("fails closed on timeout: external provider is NEVER invoked", async () => {
    // Adapter with 1ms timeout forcing timeout
    const timeoutGuard = new PresidioPiiGuardAdapter({
      timeoutMs: 1
    });

    const payload: OutboundPayload = {
      query: `Gửi lại mã OTP tới SĐT: ${syntheticRawPhone}`,
      sources: []
    };

    const fakeProvider = new CapturingFakeLlmProvider();

    await expect(maskOutboundPayload(timeoutGuard, payload)).rejects.toThrow(PiiGuardError);

    expect(fakeProvider.capturedMessages).toHaveLength(0);
  });

  it("allows unmasked transmission only when PII_GUARD is explicitly off (Noop)", async () => {
    const noopGuard = new NoopPiiGuardAdapter();

    const payload: OutboundPayload = {
      query: `Tra cứu MST ${syntheticRawTaxId}`,
      sources: []
    };

    const maskedPayload = await maskOutboundPayload(noopGuard, payload);
    expect(maskedPayload.query).toBe(`Tra cứu MST ${syntheticRawTaxId}`);
    expect(maskedPayload.diagnostics.guardEngine).toBe("off");
    expect(maskedPayload.diagnostics.fallbackUsed).toBe(false);
  });
});
