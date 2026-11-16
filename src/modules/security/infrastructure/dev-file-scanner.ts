import type { ObjectStorage } from "@/modules/files/application/contracts";
import type { FileScanner } from "../application/contracts";

const EICAR_MARKER = "EICAR-STANDARD-ANTIVIRUS-TEST-FILE";

export function inspectDevelopmentSignatures(bytes: Uint8Array) {
  const searchable = Buffer.from(bytes).toString("latin1");
  const eicar = searchable.includes(EICAR_MARKER);
  const macro = /vbaProject\.bin|macros\//i.test(searchable);
  return {
    safe: !eicar && !macro,
    signature: eicar ? "EICAR" : macro ? "OFFICE_MACRO" : undefined,
    reason: eicar
      ? "Malware test signature detected"
      : macro
        ? "Office macro content is prohibited"
        : undefined
  };
}

/**
 * Development-only scanner. It catches the EICAR test marker and macro-bearing OOXML packages,
 * but is not an antivirus engine. Production refuses to use it unless an explicit scanner is wired.
 */
export class DevelopmentFileScanner implements FileScanner {
  readonly engineName = "dev" as const;

  constructor(private readonly storage: ObjectStorage) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("A production malware scanner is required in production environment");
    }
  }

  async scan(input: { storageKey: string; mimeType: string; fileName: string }) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("A production malware scanner is required in production environment");
    }
    const started = Date.now();
    const bytes = await this.storage.read(input.storageKey);
    const inspected = inspectDevelopmentSignatures(bytes);
    const latencyMs = Date.now() - started;

    return {
      safe: inspected.safe,
      status: (inspected.safe ? "CLEAN" : "INFECTED") as "CLEAN" | "INFECTED",
      scannerEngine: "dev" as const,
      provider: "development-signature-scanner",
      signature: inspected.signature,
      signatureName: inspected.signature,
      reason: inspected.reason,
      failureReason: inspected.reason,
      scanLatencyMs: latencyMs,
      fallbackUsed: false,
      scannedAt: new Date(),
      productionReady: false
    };
  }
}
