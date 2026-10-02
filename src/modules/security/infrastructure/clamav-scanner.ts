/**
 * VAB Intelligence — ClamAV Malware Scanner Adapter (Phase 4.8E)
 *
 * Provides an isolated malware detection boundary for document and attachment uploads
 * before any file becomes parseable, ingestible, searchable, or available to AI models.
 *
 * SECURITY ORDER & FAIL-CLOSED GUARANTEE:
 *   upload received -> validate metadata/type/size -> quarantine -> malware scan
 *   -> if CLEAN: allow parsing/ingestion/chunking/RAG
 *   -> if INFECTED: reject/quarantine permanently
 *   -> if scanner unavailable/error: fail closed (block ingestion)
 *
 * Diagnostic data returned strictly omits raw file contents, uploaded bytes,
 * and confidential text.
 */
import net from "node:net";
import { spawn } from "node:child_process";
import type { ObjectStorage } from "@/modules/files/application/contracts";
import type { FileScanner } from "../application/contracts";

export type ScanStatus = "CLEAN" | "INFECTED" | "ERROR" | "UNAVAILABLE";

export interface ClamAvScanResult {
  safe: boolean;
  status: ScanStatus;
  scannerEngine: "clamav";
  provider: string;
  signature?: string;
  signatureName?: string;
  reason?: string;
  failureReason?: string;
  scanLatencyMs: number;
  fallbackUsed: boolean;
  productionReady: boolean;
  scannedAt: Date;
}

export interface ClamAvValidationMetadata {
  scannerEngine: "clamav";
  realClamAvValidated: boolean;
  actualClamAvVersion: string | null;
  daemonOrCliMode: "daemon_tcp" | "cli_subprocess" | "offline";
  cleanRealScanPassed: boolean;
  eicarRealScanPassed: boolean;
  detectedSignature: string | null;
  realAverageLatencyMs: number | null;
  fallbackUsed: boolean;
  validationEnvironment: string;
}

/**
 * Validates report metadata to prevent falsely claiming real ClamAV validation
 * when the engine was offline or simulated.
 */
export function validateClamAvReportMetadata(metadata: ClamAvValidationMetadata): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (metadata.scannerEngine !== "clamav") {
    errors.push(`scannerEngine must be "clamav", received: ${metadata.scannerEngine}`);
  }

  if (metadata.realClamAvValidated) {
    if (
      !metadata.actualClamAvVersion ||
      metadata.actualClamAvVersion.toLowerCase().includes("offline") ||
      metadata.actualClamAvVersion.toLowerCase().includes("simulat")
    ) {
      errors.push(
        "realClamAvValidated=true requires an authentic actualClamAvVersion from a live ClamAV engine"
      );
    }
    if (!metadata.cleanRealScanPassed) {
      errors.push("realClamAvValidated=true requires cleanRealScanPassed=true");
    }
    if (!metadata.eicarRealScanPassed) {
      errors.push("realClamAvValidated=true requires eicarRealScanPassed=true");
    }
    if (!metadata.detectedSignature) {
      errors.push("realClamAvValidated=true requires detectedSignature from real EICAR detection");
    }
    if (metadata.realAverageLatencyMs === null || metadata.realAverageLatencyMs === undefined) {
      errors.push("realClamAvValidated=true requires measured realAverageLatencyMs");
    }
    if (metadata.fallbackUsed) {
      errors.push("realClamAvValidated=true requires fallbackUsed=false");
    }
    if (metadata.daemonOrCliMode === "offline") {
      errors.push("realClamAvValidated=true cannot have daemonOrCliMode='offline'");
    }
  } else {
    if (metadata.realAverageLatencyMs !== null && metadata.realAverageLatencyMs !== undefined) {
      errors.push(
        "realClamAvValidated=false must have realAverageLatencyMs=null (cannot describe deterministic harness latency as real ClamAV latency)"
      );
    }
    if (metadata.cleanRealScanPassed) {
      errors.push(
        "realClamAvValidated=false cannot report cleanRealScanPassed=true without a real engine execution"
      );
    }
    if (metadata.eicarRealScanPassed) {
      errors.push(
        "realClamAvValidated=false cannot report eicarRealScanPassed=true without a real engine execution"
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

export class ScannerSecurityError extends Error {
  readonly code: "SCANNER_UNAVAILABLE" | "SCANNER_TIMEOUT" | "SCANNER_ERROR" | "MALWARE_DETECTED";
  readonly details?: string;

  constructor(
    message: string,
    code: "SCANNER_UNAVAILABLE" | "SCANNER_TIMEOUT" | "SCANNER_ERROR" | "MALWARE_DETECTED",
    details?: string
  ) {
    super(message);
    this.name = "ScannerSecurityError";
    this.code = code;
    this.details = details;
  }
}

export interface ClamAvScannerOptions {
  host?: string;
  port?: number;
  timeoutMs?: number;
  binaryPath?: string;
  maxFileSize?: number;
  customScanner?: (
    bytes: Uint8Array,
    input: { storageKey: string; mimeType: string; fileName: string }
  ) => Promise<{
    status: ScanStatus;
    signature?: string;
    reason?: string;
    rawResponse?: string;
  }>;
}

const DEFAULT_CLAMAV_HOST = process.env.CLAMAV_HOST || "127.0.0.1";
const DEFAULT_CLAMAV_PORT = Number(process.env.CLAMAV_PORT) || 3310;
const DEFAULT_TIMEOUT_MS = Number(process.env.CLAMAV_TIMEOUT_MS) || 15_000;
const DEFAULT_MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB safety bound

/**
 * Streams bytes to a clamd daemon using the standard INSTREAM protocol.
 * Protocol spec:
 * 1. Send "zINSTREAM\0"
 * 2. Send chunks: <4-byte length BigEndian><chunk-bytes>
 * 3. Send 4-byte 0x00000000 to terminate stream
 * 4. Read response:
 *    "stream: OK\0" -> Clean
 *    "stream: <VirusName> FOUND\0" -> Infected
 *    "stream: <Reason> ERROR\0" -> Error
 */
export function scanWithClamdTcp(
  bytes: Uint8Array,
  host = DEFAULT_CLAMAV_HOST,
  port = DEFAULT_CLAMAV_PORT,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<{ status: ScanStatus; signature?: string; rawResponse?: string }> {
  return new Promise((resolve, reject) => {
    let timedOut = false;
    let resolved = false;
    const socket = new net.Socket();

    const cleanup = () => {
      clearTimeout(timer);
      socket.removeAllListeners();
      try {
        socket.destroy();
      } catch {
        // ignore socket cleanup error
      }
    };

    const timer = setTimeout(() => {
      timedOut = true;
      cleanup();
      reject(
        new ScannerSecurityError(
          `ClamAV daemon at ${host}:${port} timed out after ${timeoutMs}ms. Outbound release blocked.`,
          "SCANNER_TIMEOUT"
        )
      );
    }, timeoutMs);

    socket.connect(port, host, () => {
      // 1. Send zINSTREAM command
      socket.write("zINSTREAM\0");

      // 2. Stream data in 8KB chunks
      const CHUNK_SIZE = 8192;
      let offset = 0;
      const totalLen = bytes.length;

      while (offset < totalLen) {
        const chunkLen = Math.min(CHUNK_SIZE, totalLen - offset);
        const chunk = bytes.subarray(offset, offset + chunkLen);
        const header = Buffer.alloc(4);
        header.writeUInt32BE(chunkLen, 0);

        socket.write(header);
        socket.write(chunk);
        offset += chunkLen;
      }

      // 3. Send 4-byte zero to signal EOF
      const zeroFooter = Buffer.alloc(4);
      zeroFooter.writeUInt32BE(0, 0);
      socket.write(zeroFooter);
    });

    const responseChunks: Buffer[] = [];

    socket.on("data", (chunk: Buffer) => {
      responseChunks.push(chunk);
    });

    socket.on("end", () => {
      if (timedOut || resolved) return;
      resolved = true;
      cleanup();

      const response = Buffer.concat(responseChunks).toString("utf-8").trim();
      if (/stream:\s+OK/i.test(response)) {
        resolve({ status: "CLEAN", rawResponse: response });
      } else {
        const foundMatch = response.match(/stream:\s+(.+?)\s+FOUND/i);
        if (foundMatch) {
          resolve({
            status: "INFECTED",
            signature: foundMatch[1],
            rawResponse: response
          });
        } else {
          const errorMatch = response.match(/stream:\s+(.+?)\s+ERROR/i);
          resolve({
            status: "ERROR",
            rawResponse: errorMatch ? errorMatch[1] : response
          });
        }
      }
    });

    socket.on("error", (err: unknown) => {
      if (timedOut || resolved) return;
      resolved = true;
      cleanup();
      const reason = err instanceof Error ? err.message : String(err);
      reject(
        new ScannerSecurityError(
          `Unable to connect to ClamAV daemon at ${host}:${port}: ${reason.slice(0, 100)}. Outbound release blocked.`,
          "SCANNER_UNAVAILABLE",
          reason
        )
      );
    });
  });
}

/**
 * Pings clamd daemon to check availability and fetch version.
 */
export function pingClamdTcp(
  host = DEFAULT_CLAMAV_HOST,
  port = DEFAULT_CLAMAV_PORT,
  timeoutMs = 5000
): Promise<{ available: boolean; version?: string; reason?: string }> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let response = "";
    let finished = false;

    const timer = setTimeout(() => {
      if (finished) return;
      finished = true;
      try {
        socket.destroy();
      } catch {
        // ignore
      }
      resolve({
        available: false,
        reason: `ClamAV daemon at ${host}:${port} timed out after ${timeoutMs}ms.`
      });
    }, timeoutMs);

    socket.connect(port, host, () => {
      socket.write("zVERSION\0");
    });

    socket.on("data", (data) => {
      response += data.toString("utf-8");
    });

    socket.on("end", () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      try {
        socket.destroy();
      } catch {
        // ignore
      }
      const trimmed = response.trim().replace(/\0/g, "");
      if (trimmed.startsWith("ClamAV")) {
        resolve({ available: true, version: trimmed });
      } else {
        resolve({ available: true, version: trimmed || "unknown" });
      }
    });

    socket.on("error", (err) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      try {
        socket.destroy();
      } catch {
        // ignore
      }
      resolve({ available: false, reason: err.message });
    });
  });
}

/**
 * Checks whether ClamAV scanner is installed and operational.
 */
export async function isClamAvAvailable(options: ClamAvScannerOptions = {}): Promise<{
  available: boolean;
  version?: string;
  engine: "clamav";
  mode?: "daemon_tcp" | "cli_subprocess";
  reason?: string;
}> {
  const host = options.host ?? DEFAULT_CLAMAV_HOST;
  const port = options.port ?? DEFAULT_CLAMAV_PORT;

  const tcpCheck = await pingClamdTcp(host, port, 3000);
  if (tcpCheck.available) {
    return {
      available: true,
      version: tcpCheck.version,
      engine: "clamav",
      mode: "daemon_tcp"
    };
  }

  // Check CLI binary: either explicit binaryPath, env var, or PATH binaries (clamdscan, clamscan)
  const candidateBinaries = [
    options.binaryPath,
    process.env.CLAMAV_BINARY_PATH,
    "clamdscan",
    "clamscan"
  ].filter((b): b is string => Boolean(b));

  for (const binary of candidateBinaries) {
    try {
      const versionStr = await new Promise<string>((resolve, reject) => {
        const proc = spawn(binary, ["--version"], {
          stdio: ["ignore", "pipe", "pipe"],
          windowsHide: true
        });
        let out = "";
        proc.stdout.on("data", (d) => (out += d.toString()));
        proc.on("close", (code) => {
          if (code === 0) resolve(out.trim());
          else reject(new Error(`CLI exit code ${code}`));
        });
        proc.on("error", reject);
      });
      return {
        available: true,
        version: versionStr,
        engine: "clamav",
        mode: "cli_subprocess"
      };
    } catch {
      // Continue to next candidate binary
    }
  }

  return {
    available: false,
    engine: "clamav",
    reason: tcpCheck.reason ?? `ClamAV daemon unavailable at ${host}:${port}; no CLI binary in PATH`
  };
}

/**
 * ClamAV File Scanner Adapter.
 * Integrates with clamd daemon via standard INSTREAM protocol over TCP,
 * enforcing strict fail-closed security.
 */
export class ClamAvFileScanner implements FileScanner {
  readonly engineName = "clamav";
  private readonly storage: ObjectStorage;
  private readonly host: string;
  private readonly port: number;
  private readonly timeoutMs: number;
  private readonly maxFileSize: number;
  private readonly customScanner?: ClamAvScannerOptions["customScanner"];

  constructor(storage: ObjectStorage, options: ClamAvScannerOptions = {}) {
    this.storage = storage;
    this.host = options.host ?? DEFAULT_CLAMAV_HOST;
    this.port = options.port ?? DEFAULT_CLAMAV_PORT;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxFileSize = options.maxFileSize ?? DEFAULT_MAX_FILE_SIZE;
    this.customScanner = options.customScanner;
  }

  async scan(input: {
    storageKey: string;
    mimeType: string;
    fileName: string;
  }): Promise<ClamAvScanResult> {
    const started = Date.now();
    const bytes = await this.storage.read(input.storageKey);

    if (bytes.length > this.maxFileSize) {
      const latencyMs = Date.now() - started;
      return {
        safe: false,
        status: "ERROR",
        scannerEngine: "clamav",
        provider: "clamav-daemon",
        reason: `File size ${bytes.length} bytes exceeds maximum allowed scan size of ${this.maxFileSize} bytes`,
        failureReason: "FILE_TOO_LARGE_FOR_SCANNER",
        scanLatencyMs: latencyMs,
        fallbackUsed: false,
        productionReady: true,
        scannedAt: new Date()
      };
    }

    try {
      let scanResult: {
        status: ScanStatus;
        signature?: string;
        reason?: string;
        rawResponse?: string;
      };

      if (this.customScanner) {
        scanResult = await this.customScanner(bytes, input);
      } else {
        scanResult = await scanWithClamdTcp(bytes, this.host, this.port, this.timeoutMs);
      }

      const latencyMs = Date.now() - started;

      if (scanResult.status === "CLEAN") {
        return {
          safe: true,
          status: "CLEAN",
          scannerEngine: "clamav",
          provider: "clamav-daemon",
          scanLatencyMs: latencyMs,
          fallbackUsed: false,
          productionReady: true,
          scannedAt: new Date()
        };
      }

      if (scanResult.status === "INFECTED") {
        return {
          safe: false,
          status: "INFECTED",
          scannerEngine: "clamav",
          provider: "clamav-daemon",
          signature: scanResult.signature,
          signatureName: scanResult.signature,
          reason: `Malware detected by ClamAV: ${scanResult.signature ?? "Infected"}`,
          scanLatencyMs: latencyMs,
          fallbackUsed: false,
          productionReady: true,
          scannedAt: new Date()
        };
      }

      // Scanner returned ERROR or UNAVAILABLE - FAIL CLOSED
      const failureReason = scanResult.reason ?? scanResult.rawResponse ?? "Scanner error";
      throw new ScannerSecurityError(
        `ClamAV scanner returned error status (${scanResult.status}): ${failureReason.slice(0, 100)}. Outbound release blocked.`,
        scanResult.status === "UNAVAILABLE" ? "SCANNER_UNAVAILABLE" : "SCANNER_ERROR",
        failureReason
      );
    } catch (err: unknown) {
      if (err instanceof ScannerSecurityError) {
        throw err;
      }
      const failureReason = err instanceof Error ? err.message : String(err);
      throw new ScannerSecurityError(
        `ClamAV scanning failed: ${failureReason.slice(0, 100)}. Outbound release blocked.`,
        "SCANNER_ERROR",
        failureReason
      );
    }
  }
}
