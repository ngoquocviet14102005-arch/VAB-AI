import { describe, expect, it } from "vitest";
import {
  NoopPiiGuardAdapter,
  PresidioPiiGuardAdapter,
  PiiGuardError,
  getPiiGuardAdapter,
  isPresidioAvailable
} from "./presidio-guard";

describe("Presidio PII Guard Adapter", { timeout: 30000 }, () => {
  describe("NoopPiiGuardAdapter (PII_GUARD=off)", () => {
    it("returns original text untouched with zero latency and empty detected entities", async () => {
      const adapter = new NoopPiiGuardAdapter();
      expect(adapter.engineName).toBe("off");

      const input = "Khách hàng Nguyễn Văn A, SĐT 0912345678, STK 123456789.";
      const result = await adapter.mask(input);

      expect(result.maskedText).toBe(input);
      expect(result.detectedEntities).toEqual([]);
      expect(result.guardEngine).toBe("off");
      expect(result.fallbackUsed).toBe(false);
      expect(result.processingLatencyMs).toBe(0);
    });

    it("masks batch correctly in no-op mode", async () => {
      const adapter = new NoopPiiGuardAdapter();
      const inputs = ["Text 1 with 0912345678", "Text 2 with user@example.com"];
      const results = await adapter.maskBatch(inputs);

      expect(results).toHaveLength(2);
      expect(results[0].maskedText).toBe(inputs[0]);
      expect(results[1].maskedText).toBe(inputs[1]);
    });

    it("factory returns NoopPiiGuardAdapter when mode is off or undefined", () => {
      const offAdapter = getPiiGuardAdapter("off");
      expect(offAdapter.engineName).toBe("off");
      expect(offAdapter).toBeInstanceOf(NoopPiiGuardAdapter);

      const defaultAdapter = getPiiGuardAdapter(undefined);
      expect(defaultAdapter.engineName).toBe("off");
    });
  });

  describe("Presidio Availability & Factory", () => {
    it("detects real Presidio environment as available", async () => {
      const status = await isPresidioAvailable();
      expect(status.available).toBe(true);
      expect(status.analyzerVersion).toBeDefined();
      expect(status.anonymizerVersion).toBeDefined();
    });

    it("factory returns PresidioPiiGuardAdapter when mode is presidio", () => {
      const adapter = getPiiGuardAdapter("presidio");
      expect(adapter.engineName).toBe("presidio");
      expect(adapter).toBeInstanceOf(PresidioPiiGuardAdapter);
    });
  });

  describe("Presidio Execution & Masking", () => {
    const adapter = new PresidioPiiGuardAdapter();

    it("masks email addresses with <PII_EMAIL>", async () => {
      const input = "Liên hệ qua email support.customer@vietabank.com.vn ngay.";
      const result = await adapter.mask(input);

      expect(result.maskedText).toBe("Liên hệ qua email <PII_EMAIL> ngay.");
      expect(result.detectedEntities.some((e) => e.entityType === "EMAIL_ADDRESS")).toBe(true);
      expect(result.guardEngine).toBe("presidio");
      expect(result.fallbackUsed).toBe(false);
    });

    it("masks Vietnamese phone numbers with <PII_PHONE>", async () => {
      const input = "Số điện thoại liên hệ là 0912.345.678 trong giờ hành chính.";
      const result = await adapter.mask(input);

      expect(result.maskedText).toBe("Số điện thoại liên hệ là <PII_PHONE> trong giờ hành chính.");
      expect(result.detectedEntities.some((e) => e.entityType === "VN_PHONE")).toBe(true);
    });

    it("masks Vietnamese 12-digit CCCD with <PII_CCCD>", async () => {
      const input = "Số căn cước công dân của khách hàng là 001099012345.";
      const result = await adapter.mask(input);

      expect(result.maskedText).toBe("Số căn cước công dân của khách hàng là <PII_CCCD>.");
      expect(result.detectedEntities.some((e) => e.entityType === "VN_CCCD")).toBe(true);
    });

    it("masks Vietnamese 9-digit CMND with context", async () => {
      const input = "Bản sao CMND số 123456789 do Công an cấp.";
      const result = await adapter.mask(input);

      expect(result.maskedText).toBe("Bản sao CMND số <PII_CCCD> do Công an cấp.");
      expect(result.detectedEntities.some((e) => e.entityType === "VN_CCCD")).toBe(true);
    });

    it("masks Vietnamese bank accounts with <PII_ACCOUNT>", async () => {
      const input = "Chuyển tiền vào STK: 1029384756 tại Ngân hàng Việt Á.";
      const result = await adapter.mask(input);

      expect(result.maskedText).toBe("Chuyển tiền vào STK: <PII_ACCOUNT> tại Ngân hàng Việt Á.");
      expect(result.detectedEntities.some((e) => e.entityType === "VN_BANK_ACCOUNT")).toBe(true);
    });

    it("masks payment cards with <PII_CARD>", async () => {
      const input = "Giao dịch qua thẻ Napas: 9704-1234-5678-9012 bị lỗi.";
      const result = await adapter.mask(input);

      expect(result.maskedText).toBe("Giao dịch qua thẻ Napas: <PII_CARD> bị lỗi.");
      expect(result.detectedEntities.some((e) => e.entityType === "CREDIT_CARD")).toBe(true);
    });

    it("masks Vietnamese Tax IDs with <PII_TAX_ID>", async () => {
      const input = "Thông tin doanh nghiệp MST: 0101234567 hợp lệ.";
      const result = await adapter.mask(input);

      expect(result.maskedText).toBe("Thông tin doanh nghiệp MST: <PII_TAX_ID> hợp lệ.");
      expect(result.detectedEntities.some((e) => e.entityType === "VN_TAX_ID")).toBe(true);
    });

    it("masks IP addresses with <PII_IP>", async () => {
      const input = "Đăng nhập từ IP: 192.168.1.105 vào hệ thống.";
      const result = await adapter.mask(input);

      expect(result.maskedText).toBe("Đăng nhập từ IP: <PII_IP> vào hệ thống.");
      expect(result.detectedEntities.some((e) => e.entityType === "IP_ADDRESS")).toBe(true);
    });

    it("masks multiple entity types in a single string", async () => {
      const input =
        "Khách hàng CCCD: 001099012345, SĐT: 0912.345.678, email: user@vab.com.vn yêu cầu đổi PIN.";
      const result = await adapter.mask(input);

      expect(result.maskedText).toBe(
        "Khách hàng CCCD: <PII_CCCD>, SĐT: <PII_PHONE>, email: <PII_EMAIL> yêu cầu đổi PIN."
      );
      expect(result.detectedEntities.length).toBe(3);
    });

    it("does not false-positive on currency amounts, dates, and policy codes", async () => {
      const amountText = "Hạn mức thấu chi là 500,000,000 VND và tối thiểu 100000 VND.";
      const amountRes = await adapter.mask(amountText);
      expect(amountRes.maskedText).toBe(amountText);
      expect(amountRes.detectedEntities).toHaveLength(0);

      const dateText = "Quy định có hiệu lực từ ngày 17/04/2023 đến 01/07/2023.";
      const dateRes = await adapter.mask(dateText);
      expect(dateRes.maskedText).toBe(dateText);
      expect(dateRes.detectedEntities).toHaveLength(0);

      const policyText = "Căn cứ Quyết định số QD-1234/NHNN và văn bản 20240930.";
      const policyRes = await adapter.mask(policyText);
      expect(policyRes.maskedText).toBe(policyText);
      expect(policyRes.detectedEntities).toHaveLength(0);
    });

    it("sanitizes diagnostics and NEVER includes raw PII values", async () => {
      const input = "Khách hàng SĐT 0912345678 và email secret@vab.com.vn";
      const result = await adapter.mask(input);

      // Verify detectedEntities structure contains only entityType, start, end, score
      for (const entity of result.detectedEntities) {
        expect(entity).toHaveProperty("entityType");
        expect(entity).toHaveProperty("start");
        expect(entity).toHaveProperty("end");
        expect(entity).toHaveProperty("score");
        // Must NOT have raw value property
        expect((entity as unknown as Record<string, unknown>).value).toBeUndefined();
        expect((entity as unknown as Record<string, unknown>).text).toBeUndefined();
      }

      // Check stringified output does not contain raw phone or email
      const serialized = JSON.stringify(result);
      expect(serialized).not.toContain("0912345678");
      expect(serialized).not.toContain("secret@vab.com.vn");
    });
  });

  describe("Fail-Closed Security Guarantees", () => {
    it("fails closed on Python process error and blocks outbound transmission", async () => {
      const badAdapter = new PresidioPiiGuardAdapter({
        pythonExecutable: "non-existent-python-binary-xyz"
      });

      await expect(badAdapter.mask("Khách hàng SĐT 0912345678")).rejects.toThrow(PiiGuardError);

      try {
        await badAdapter.mask("Khách hàng SĐT 0912345678");
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(PiiGuardError);
        const piiErr = err as PiiGuardError;
        expect(piiErr.code).toBe("PREVENTED_PII_LEAK_ON_GUARD_FAILURE");
        // Must not contain raw sensitive input in the error message
        expect(piiErr.message).not.toContain("0912345678");
      }
    });

    it("fails closed on timeout and blocks outbound transmission", async () => {
      // Create adapter with ultra-short 1ms timeout to force timeout
      const timeoutAdapter = new PresidioPiiGuardAdapter({
        timeoutMs: 1
      });

      await expect(timeoutAdapter.mask("Khách hàng SĐT 0912345678")).rejects.toThrow(PiiGuardError);

      try {
        await timeoutAdapter.mask("Khách hàng SĐT 0912345678");
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(PiiGuardError);
        const piiErr = err as PiiGuardError;
        expect(piiErr.code).toBe("PII_GUARD_TIMEOUT");
        expect(piiErr.message).not.toContain("0912345678");
      }
    });
  });
});
