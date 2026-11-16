import { describe, expect, it, vi } from "vitest";
import {
  ClamAvFileScanner,
  ScannerSecurityError,
  isClamAvAvailable,
  validateClamAvReportMetadata,
  type ClamAvValidationMetadata
} from "./clamav-scanner";
import { getFileScanner } from "./file-scanner-factory";
import { DevelopmentFileScanner } from "./dev-file-scanner";
import type { ObjectStorage, StoredObject } from "@/modules/files/application/contracts";

class MemoryObjectStorage implements ObjectStorage {
  private readonly store = new Map<string, { bytes: Uint8Array; contentType: string }>();

  async put(key: string, content: Uint8Array, contentType: string): Promise<StoredObject> {
    this.store.set(key, { bytes: content, contentType });
    return {
      key,
      size: content.byteLength,
      contentType,
      checksum: "dummy"
    };
  }

  async read(key: string): Promise<Uint8Array> {
    const file = this.store.get(key);
    if (!file) throw new Error(`Not found: ${key}`);
    return file.bytes;
  }

  async move(sourceKey: string, destinationKey: string): Promise<StoredObject> {
    const file = this.store.get(sourceKey);
    if (!file) throw new Error(`Not found: ${sourceKey}`);
    this.store.set(destinationKey, file);
    this.store.delete(sourceKey);
    return {
      key: destinationKey,
      size: file.bytes.byteLength,
      contentType: file.contentType,
      checksum: "dummy"
    };
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  async exists(key: string): Promise<boolean> {
    return this.store.has(key);
  }

  async getSignedReadUrl(key: string): Promise<string> {
    return `memory://${key}`;
  }
}

describe("ClamAV Malware Scanner Adapter", () => {
  const EICAR_TEST = "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*";

  describe("Scanner Factory & Engine Resolution", () => {
    const storage = new MemoryObjectStorage();

    it("defaults to DevelopmentFileScanner when mode is dev or unset", () => {
      const dev = getFileScanner(storage, "dev");
      expect(dev).toBeInstanceOf(DevelopmentFileScanner);

      const defaultScanner = getFileScanner(storage, undefined);
      expect(defaultScanner).toBeInstanceOf(DevelopmentFileScanner);
    });

    it("returns ClamAvFileScanner when mode is clamav", () => {
      const clamav = getFileScanner(storage, "clamav");
      expect(clamav).toBeInstanceOf(ClamAvFileScanner);
    });

    it("throws when mode is invalid", () => {
      expect(() => getFileScanner(storage, "invalid" as unknown as "dev")).toThrow("Invalid scanner configuration");
    });

    it("throws when NODE_ENV is production and dev scanner is requested", () => {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("FILE_SCANNER", "dev");
      expect(() => getFileScanner(storage, "dev")).toThrow("DevelopmentFileScanner cannot be used in production");
      expect(() => getFileScanner(storage)).toThrow("DevelopmentFileScanner cannot be used in production");
      vi.unstubAllEnvs();
    });

    it("rejects DevelopmentFileScanner in production even if FILE_SCANNER is dev", async () => {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("FILE_SCANNER", "dev");
      expect(() => new DevelopmentFileScanner(storage)).toThrow("A production malware scanner is required");
      vi.unstubAllEnvs();
    });

    it("correctly reports offline state when daemon is not running", async () => {
      const status = await isClamAvAvailable({ host: "127.0.0.1", port: 59999 });
      expect(status.available).toBe(false);
      expect(status.engine).toBe("clamav");
      expect(status.reason).toBeDefined();
    });
  });

  describe("ClamAV Scanning Logic with Custom Scanner", () => {
    const storage = new MemoryObjectStorage();

    const scanner = new ClamAvFileScanner(storage, {
      customScanner: async (bytes) => {
        const content = Buffer.from(bytes).toString("latin1");
        if (content.includes("EICAR")) {
          return { status: "INFECTED", signature: "Win.Test.EICAR_HDB-1_FOUND" };
        }
        if (content.includes("FORCE_TIMEOUT")) {
          throw new ScannerSecurityError("Socket timed out", "SCANNER_TIMEOUT");
        }
        if (content.includes("FORCE_ERROR")) {
          return { status: "ERROR", reason: "Internal daemon scan error" };
        }
        if (content.includes("FORCE_UNAVAILABLE")) {
          return { status: "UNAVAILABLE", reason: "Connection refused" };
        }
        return { status: "CLEAN" };
      }
    });

    it("identifies clean files correctly with diagnostic metadata", async () => {
      const cleanKey = "quarantine/test/clean.txt";
      await storage.put(
        cleanKey,
        new TextEncoder().encode("Safe internal banking procedure"),
        "text/plain"
      );

      const result = await scanner.scan({
        storageKey: cleanKey,
        mimeType: "text/plain",
        fileName: "clean.txt"
      });

      expect(result.safe).toBe(true);
      expect(result.status).toBe("CLEAN");
      expect(result.scannerEngine).toBe("clamav");
      expect(result.signature).toBeUndefined();
      expect(result.fallbackUsed).toBe(false);
      expect(result.productionReady).toBe(true);
    });

    it("detects and blocks EICAR malware test string", async () => {
      const eicarKey = "quarantine/test/eicar.txt";
      await storage.put(eicarKey, new TextEncoder().encode(EICAR_TEST), "text/plain");

      const result = await scanner.scan({
        storageKey: eicarKey,
        mimeType: "text/plain",
        fileName: "eicar.txt"
      });

      expect(result.safe).toBe(false);
      expect(result.status).toBe("INFECTED");
      expect(result.signature).toBe("Win.Test.EICAR_HDB-1_FOUND");
      expect(result.signatureName).toBe("Win.Test.EICAR_HDB-1_FOUND");
      expect(result.reason).toContain("Malware detected by ClamAV");
    });

    it("fails closed on scanner timeout and throws ScannerSecurityError", async () => {
      const timeoutKey = "quarantine/test/timeout.txt";
      await storage.put(timeoutKey, new TextEncoder().encode("FORCE_TIMEOUT"), "text/plain");

      await expect(
        scanner.scan({
          storageKey: timeoutKey,
          mimeType: "text/plain",
          fileName: "timeout.txt"
        })
      ).rejects.toThrow(ScannerSecurityError);

      try {
        await scanner.scan({
          storageKey: timeoutKey,
          mimeType: "text/plain",
          fileName: "timeout.txt"
        });
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(ScannerSecurityError);
        expect((err as ScannerSecurityError).code).toBe("SCANNER_TIMEOUT");
      }
    });

    it("fails closed on daemon error and throws ScannerSecurityError", async () => {
      const errKey = "quarantine/test/error.txt";
      await storage.put(errKey, new TextEncoder().encode("FORCE_ERROR"), "text/plain");

      await expect(
        scanner.scan({
          storageKey: errKey,
          mimeType: "text/plain",
          fileName: "error.txt"
        })
      ).rejects.toThrow(ScannerSecurityError);
    });

    it("fails closed on daemon unavailable and throws ScannerSecurityError", async () => {
      const unavailKey = "quarantine/test/unavail.txt";
      await storage.put(unavailKey, new TextEncoder().encode("FORCE_UNAVAILABLE"), "text/plain");

      await expect(
        scanner.scan({
          storageKey: unavailKey,
          mimeType: "text/plain",
          fileName: "unavail.txt"
        })
      ).rejects.toThrow(ScannerSecurityError);
    });

    it("blocks files exceeding maximum allowed scan size", async () => {
      const smallLimitScanner = new ClamAvFileScanner(storage, {
        maxFileSize: 100 // 100 bytes limit
      });

      const largeKey = "quarantine/test/large.txt";
      await storage.put(largeKey, new Uint8Array(200), "text/plain");

      const result = await smallLimitScanner.scan({
        storageKey: largeKey,
        mimeType: "text/plain",
        fileName: "large.txt"
      });

      expect(result.safe).toBe(false);
      expect(result.status).toBe("ERROR");
      expect(result.failureReason).toBe("FILE_TOO_LARGE_FOR_SCANNER");
    });

    it("never logs raw file contents or uploaded bytes in errors or diagnostics", async () => {
      const sensitiveSecret = "CONFIDENTIAL_BANKING_TEXT_DO_NOT_LOG";
      const key = "quarantine/test/secret.txt";
      await storage.put(
        key,
        new TextEncoder().encode(`${sensitiveSecret} ${EICAR_TEST}`),
        "text/plain"
      );

      const result = await scanner.scan({
        storageKey: key,
        mimeType: "text/plain",
        fileName: "secret.txt"
      });

      const serialized = JSON.stringify(result);
      expect(serialized).not.toContain(sensitiveSecret);
    });
  });

  describe("ClamAV Validation Report Integrity Guard", () => {
    it("rejects claiming realClamAvValidated=true when actual engine version is missing or offline", () => {
      const invalidMeta: ClamAvValidationMetadata = {
        scannerEngine: "clamav",
        realClamAvValidated: true,
        actualClamAvVersion: null,
        daemonOrCliMode: "daemon_tcp",
        cleanRealScanPassed: true,
        eicarRealScanPassed: true,
        detectedSignature: "Win.Test.EICAR_HDB-1_FOUND",
        realAverageLatencyMs: 15.2,
        fallbackUsed: false,
        validationEnvironment: "Test"
      };

      const check = validateClamAvReportMetadata(invalidMeta);
      expect(check.valid).toBe(false);
      expect(check.errors.some((e) => e.includes("actualClamAvVersion"))).toBe(true);
    });

    it("rejects claiming realClamAvValidated=true if clean scan or eicar scan failed", () => {
      const invalidClean: ClamAvValidationMetadata = {
        scannerEngine: "clamav",
        realClamAvValidated: true,
        actualClamAvVersion: "ClamAV 1.4.1",
        daemonOrCliMode: "daemon_tcp",
        cleanRealScanPassed: false,
        eicarRealScanPassed: true,
        detectedSignature: "Win.Test.EICAR_HDB-1_FOUND",
        realAverageLatencyMs: 12.0,
        fallbackUsed: false,
        validationEnvironment: "Test"
      };

      const checkClean = validateClamAvReportMetadata(invalidClean);
      expect(checkClean.valid).toBe(false);
      expect(checkClean.errors.some((e) => e.includes("cleanRealScanPassed"))).toBe(true);

      const invalidEicar: ClamAvValidationMetadata = {
        ...invalidClean,
        cleanRealScanPassed: true,
        eicarRealScanPassed: false
      };
      const checkEicar = validateClamAvReportMetadata(invalidEicar);
      expect(checkEicar.valid).toBe(false);
      expect(checkEicar.errors.some((e) => e.includes("eicarRealScanPassed"))).toBe(true);
    });

    it("rejects reporting realAverageLatencyMs when real engine was offline", () => {
      const invalidLatency: ClamAvValidationMetadata = {
        scannerEngine: "clamav",
        realClamAvValidated: false,
        actualClamAvVersion: null,
        daemonOrCliMode: "offline",
        cleanRealScanPassed: false,
        eicarRealScanPassed: false,
        detectedSignature: null,
        realAverageLatencyMs: 0.1, // simulation latency illegally masquerading as real latency
        fallbackUsed: false,
        validationEnvironment: "Deterministic simulation"
      };

      const check = validateClamAvReportMetadata(invalidLatency);
      expect(check.valid).toBe(false);
      expect(check.errors.some((e) => e.includes("realAverageLatencyMs=null"))).toBe(true);
    });

    it("accepts honest offline validation report metadata", () => {
      const validOffline: ClamAvValidationMetadata = {
        scannerEngine: "clamav",
        realClamAvValidated: false,
        actualClamAvVersion: null,
        daemonOrCliMode: "offline",
        cleanRealScanPassed: false,
        eicarRealScanPassed: false,
        detectedSignature: null,
        realAverageLatencyMs: null,
        fallbackUsed: false,
        validationEnvironment: "Deterministic harness"
      };

      const check = validateClamAvReportMetadata(validOffline);
      expect(check.valid).toBe(true);
      expect(check.errors).toHaveLength(0);
    });

    it("accepts genuine live engine validation report metadata", () => {
      const validOnline: ClamAvValidationMetadata = {
        scannerEngine: "clamav",
        realClamAvValidated: true,
        actualClamAvVersion: "ClamAV 1.4.1/27400",
        daemonOrCliMode: "daemon_tcp",
        cleanRealScanPassed: true,
        eicarRealScanPassed: true,
        detectedSignature: "Win.Test.EICAR_HDB-1_FOUND",
        realAverageLatencyMs: 14.8,
        fallbackUsed: false,
        validationEnvironment: "Local daemon"
      };

      const check = validateClamAvReportMetadata(validOnline);
      expect(check.valid).toBe(true);
      expect(check.errors).toHaveLength(0);
    });
  });
});
