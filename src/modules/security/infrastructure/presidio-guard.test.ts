import type { ChildProcess } from "node:child_process";
import { EventEmitter } from "node:events";
import { afterEach, describe, expect, it, vi } from "vitest";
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

  describe("PII-DIAG-01: Zero-Leak Diagnostics, Fail-Closed Error Path & Finite Retry Boundary", () => {
    interface MockChildProcess extends EventEmitter {
      stdout: EventEmitter;
      stderr: EventEmitter;
      stdin: {
        on: ReturnType<typeof vi.fn>;
        write: ReturnType<typeof vi.fn>;
        end: ReturnType<typeof vi.fn>;
      };
      kill: ReturnType<typeof vi.fn>;
    }

    function createMockChild(
      behavior: (child: MockChildProcess, stdinChunks: string[]) => void
    ): ChildProcess {
      const child = new EventEmitter() as unknown as MockChildProcess;
      child.stdout = new EventEmitter();
      child.stderr = new EventEmitter();
      const stdinChunks: string[] = [];
      child.stdin = {
        on: vi.fn(),
        write: vi.fn((data: string, _enc: unknown, cb?: () => void) => {
          stdinChunks.push(data);
          cb?.();
        }),
        end: vi.fn(() => {
          queueMicrotask(() => {
            behavior(child, stdinChunks);
          });
        })
      };
      child.kill = vi.fn();
      return child as unknown as ChildProcess;
    }

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("positive control: adapter executes normally and returns masked text without error", async () => {
      const spawnProcess = () =>
        createMockChild((child) => {
          child.stdout.emit(
            "data",
            Buffer.from(
              JSON.stringify({
                maskedText: "Khách hàng SĐT <PII_PHONE>",
                detectedEntities: [{ entityType: "VN_PHONE", start: 15, end: 25, score: 0.95 }],
                guardEngine: "presidio",
                fallbackUsed: false,
                processingLatencyMs: 10
              })
            )
          );
          child.emit("close", 0);
        });

      const adapter = new PresidioPiiGuardAdapter({ timeoutMs: 5000, spawnProcess });
      const result = await adapter.mask("Khách hàng SĐT 0912345678");
      expect(result.maskedText).toBe("Khách hàng SĐT <PII_PHONE>");
      expect(result.detectedEntities).toHaveLength(1);
      expect(result.fallbackUsed).toBe(false);
    });

    it("worker stderr echo sentinel (single mask): message, details and serialized error contain ZERO sentinel", async () => {
      const sentinel = "SYNTHETIC_PII_0912345678";
      const spawnProcess = () =>
        createMockChild((child) => {
          child.stderr.emit("data", Buffer.from(`Worker crashed unexpectedly on input: ${sentinel}`));
          child.emit("close", 1);
        });

      const adapter = new PresidioPiiGuardAdapter({ timeoutMs: 5000, spawnProcess });
      let thrownError: PiiGuardError | undefined;
      try {
        await adapter.mask(`User note: ${sentinel}`);
      } catch (err) {
        thrownError = err as PiiGuardError;
      }

      expect(thrownError).toBeInstanceOf(PiiGuardError);
      expect(thrownError?.code).toBe("PREVENTED_PII_LEAK_ON_GUARD_FAILURE");
      expect(thrownError?.message).not.toContain(sentinel);
      expect(thrownError?.details).not.toContain(sentinel);
      expect(JSON.stringify(thrownError)).not.toContain(sentinel);
    });

    it("worker stderr echo sentinel (batch maskBatch): message, details and serialized error contain ZERO sentinel", async () => {
      const sentinel = "SYNTHETIC_BATCH_CCCD_001099012345";
      const spawnProcess = () =>
        createMockChild((child) => {
          child.stderr.emit("data", Buffer.from(`Batch worker fatal error with: ${sentinel}`));
          child.emit("close", 1);
        });

      const adapter = new PresidioPiiGuardAdapter({ timeoutMs: 5000, spawnProcess });
      let thrownError: PiiGuardError | undefined;
      try {
        await adapter.maskBatch([`Doc A with ${sentinel}`, "Doc B without PII"]);
      } catch (err) {
        thrownError = err as PiiGuardError;
      }

      expect(thrownError).toBeInstanceOf(PiiGuardError);
      expect(thrownError?.code).toBe("PREVENTED_PII_LEAK_ON_GUARD_FAILURE");
      expect(thrownError?.message).not.toContain(sentinel);
      expect(thrownError?.details).not.toContain(sentinel);
      expect(JSON.stringify(thrownError)).not.toContain(sentinel);
    });

    it("worker stdout JSON error with sentinel: arbitrary errorType maps to generic PROCESS_ERROR; message and details contain ZERO sentinel", async () => {
      const sentinel = "SYNTHETIC_STK_1029384756";
      let spawnCount = 0;
      const spawnProcess = () => {
        spawnCount++;
        return createMockChild((child) => {
          child.stdout.emit(
            "data",
            Buffer.from(
              JSON.stringify({
                error: `Validation failed on ${sentinel}`,
                errorType: `CustomWorkerValidationError_${sentinel}`,
                isMemoryError: false
              })
            )
          );
          child.emit("close", 1);
        });
      };

      const adapter = new PresidioPiiGuardAdapter({ timeoutMs: 5000, spawnProcess });
      let thrownError: PiiGuardError | undefined;
      try {
        await adapter.mask(`Account: ${sentinel}`);
      } catch (err) {
        thrownError = err as PiiGuardError;
      }

      expect(spawnCount).toBe(1); // Non-memory error does not retry
      expect(thrownError).toBeInstanceOf(PiiGuardError);
      expect(thrownError?.code).toBe("PREVENTED_PII_LEAK_ON_GUARD_FAILURE");
      expect(thrownError?.message).not.toContain(sentinel);
      expect(thrownError?.message).not.toContain("CustomWorkerValidationError");
      expect(thrownError?.details).not.toContain(sentinel);
      expect(thrownError?.details).not.toContain("CustomWorkerValidationError");
      expect(thrownError?.details).toContain("PROCESS_ERROR");
    });

    it("worker stdout JSON with known allowlisted errorType: preserves known taxonomy identifier and executes exactly 1 spawn", async () => {
      let spawnCount = 0;
      const spawnProcess = () => {
        spawnCount++;
        return createMockChild((child) => {
          child.stdout.emit(
            "data",
            Buffer.from(
              JSON.stringify({
                error: "Guard execution failed",
                errorType: "ValueError",
                isMemoryError: false
              })
            )
          );
          child.emit("close", 1);
        });
      };

      const adapter = new PresidioPiiGuardAdapter({ timeoutMs: 5000, spawnProcess });
      let thrownError: PiiGuardError | undefined;
      try {
        await adapter.mask("Valid input testing ValueError handling");
      } catch (err) {
        thrownError = err as PiiGuardError;
      }

      expect(spawnCount).toBe(1); // isMemoryError: false must never retry
      expect(thrownError).toBeInstanceOf(PiiGuardError);
      expect(thrownError?.code).toBe("PREVENTED_PII_LEAK_ON_GUARD_FAILURE");
      expect(thrownError?.details).toContain('"reason":"ValueError"');
      expect(thrownError?.details).toContain('"attempts":1');
    });

    it("spawn error with sentinel code maps to SPAWN_ERROR; message and details contain ZERO sentinel", async () => {
      const sentinel = "SYNTHETIC_SPAWN_CODE_987654321";
      let spawnCount = 0;
      const spawnProcess = () => {
        spawnCount++;
        return createMockChild((child) => {
          child.emit("error", Object.assign(new Error("Synthetic spawn failure"), { code: sentinel }));
        });
      };

      const adapter = new PresidioPiiGuardAdapter({ timeoutMs: 5000, spawnProcess });
      let thrownError: PiiGuardError | undefined;
      try {
        await adapter.mask(`User text with ${sentinel}`);
      } catch (err) {
        thrownError = err as PiiGuardError;
      }

      expect(spawnCount).toBe(1);
      expect(thrownError).toBeInstanceOf(PiiGuardError);
      expect(thrownError?.code).toBe("PREVENTED_PII_LEAK_ON_GUARD_FAILURE");
      expect(thrownError?.message).not.toContain(sentinel);
      expect(thrownError?.details).not.toContain(sentinel);
      expect(thrownError?.details).toContain("SPAWN_ERROR");
    });

    it("spawn error with known code (ENOENT) preserves allowlisted code", async () => {
      let spawnCount = 0;
      const spawnProcess = () => {
        spawnCount++;
        return createMockChild((child) => {
          child.emit("error", Object.assign(new Error("File not found"), { code: "ENOENT" }));
        });
      };

      const adapter = new PresidioPiiGuardAdapter({ timeoutMs: 5000, spawnProcess });
      let thrownError: PiiGuardError | undefined;
      try {
        await adapter.mask("Testing ENOENT spawn code preservation");
      } catch (err) {
        thrownError = err as PiiGuardError;
      }

      expect(spawnCount).toBe(1);
      expect(thrownError).toBeInstanceOf(PiiGuardError);
      expect(thrownError?.code).toBe("PREVENTED_PII_LEAK_ON_GUARD_FAILURE");
      expect(thrownError?.details).toContain('"reason":"ENOENT"');
    });

    it("isPresidioAvailable sanitizes error reasons against allowlist and never leaks sentinels", async () => {
      const sentinel = "SYNTHETIC_AVAIL_SENTINEL_12345";
      const result = await isPresidioAvailable("non_existent_python_binary_path_" + sentinel);
      expect(result.available).toBe(false);
      expect(result.reason).toBeDefined();
      expect(result.reason).not.toContain(sentinel);
    });

    it("finite retry on synthetic memory error then success: retries once, records backoff, succeeds without leak", async () => {
      let spawnCount = 0;
      const spawnProcess = () => {
        spawnCount++;
        const currentAttempt = spawnCount;
        return createMockChild((child) => {
          if (currentAttempt === 1) {
            child.stderr.emit("data", Buffer.from("MemoryError: unable to allocate array"));
            child.emit("close", 1);
          } else {
            child.stdout.emit(
              "data",
              Buffer.from(
                JSON.stringify({
                  maskedText: "Khách hàng SĐT <PII_PHONE>",
                  detectedEntities: [],
                  guardEngine: "presidio",
                  fallbackUsed: false,
                  processingLatencyMs: 5
                })
              )
            );
            child.emit("close", 0);
          }
        });
      };

      const adapter = new PresidioPiiGuardAdapter({ timeoutMs: 5000, spawnProcess });
      const result = await adapter.mask("Khách hàng SĐT 0912345678");
      expect(spawnCount).toBe(2);
      expect(result.maskedText).toBe("Khách hàng SĐT <PII_PHONE>");
    });

    it("finite retry exhausted on persistent memory error: exhausts 3 attempts, fails closed without fallback to Noop", async () => {
      let spawnCount = 0;
      const spawnProcess = () => {
        spawnCount++;
        return createMockChild((child) => {
          child.stderr.emit("data", Buffer.from("MemoryError: unable to allocate 400MB block"));
          child.emit("close", 1);
        });
      };

      const adapter = new PresidioPiiGuardAdapter({ timeoutMs: 5000, spawnProcess });
      let thrownError: PiiGuardError | undefined;
      try {
        await adapter.mask("Sensitive text never to be returned raw");
      } catch (err) {
        thrownError = err as PiiGuardError;
      }

      expect(spawnCount).toBe(3);
      expect(thrownError).toBeInstanceOf(PiiGuardError);
      expect(thrownError?.code).toBe("PREVENTED_PII_LEAK_ON_GUARD_FAILURE");
      expect(thrownError?.details).toContain("MemoryAllocationFailure");
      expect(thrownError?.details).toContain('"attempts":3');
    });

    it("timeout fails closed immediately without retry: spawn count is 1, code is PII_GUARD_TIMEOUT", async () => {
      let spawnCount = 0;
      const spawnProcess = () => {
        spawnCount++;
        return createMockChild(() => {
          // Never emit close or stdout - force timeout
        });
      };

      const adapter = new PresidioPiiGuardAdapter({ timeoutMs: 50, spawnProcess });
      let thrownError: PiiGuardError | undefined;
      try {
        await adapter.mask("Text with timeout");
      } catch (err) {
        thrownError = err as PiiGuardError;
      }

      expect(spawnCount).toBe(1); // Exactly 1 attempt - NO retry on timeout
      expect(thrownError).toBeInstanceOf(PiiGuardError);
      expect(thrownError?.code).toBe("PII_GUARD_TIMEOUT");
    });

    it("verifies NoopPiiGuardAdapter is never used as fallback for failure and never returns unmasked text on error", async () => {
      const spawnProcess = () =>
        createMockChild((child) => {
          child.emit("error", new Error("Spawn failure"));
        });

      const presidioAdapter = new PresidioPiiGuardAdapter({ timeoutMs: 1000, spawnProcess });
      const rawSecret = "Confidential Banking String 123456";

      // Must reject with PiiGuardError fail-closed, NEVER return raw text or switch to Noop
      await expect(presidioAdapter.mask(rawSecret)).rejects.toThrow(PiiGuardError);
      try {
        await presidioAdapter.mask(rawSecret);
      } catch (err) {
        expect((err as PiiGuardError).message).not.toContain(rawSecret);
      }
    });
  });
});
