import type { ObjectStorage } from "@/modules/files/application/contracts";
import { objectStorage } from "@/modules/files/infrastructure/local-object-storage";
import type { FileScanner } from "../application/contracts";
import { DevelopmentFileScanner } from "./dev-file-scanner";
import { ClamAvFileScanner, type ClamAvScannerOptions } from "./clamav-scanner";

export type ScannerEngineMode = "dev" | "clamav";

/**
 * Returns the configured FileScanner adapter based on FILE_SCANNER env var.
 *
 * Configuration:
 *   FILE_SCANNER=dev (default for local development)
 *   FILE_SCANNER=clamav (ClamAV daemon scanning via INSTREAM protocol)
 */
export function getFileScanner(
  storage?: ObjectStorage,
  mode?: ScannerEngineMode,
  options?: ClamAvScannerOptions
): FileScanner {
  const resolvedStorage = storage ?? objectStorage;
  const configuredMode = (mode ?? process.env.FILE_SCANNER ?? "dev").trim().toLowerCase();

  if (configuredMode !== "dev" && configuredMode !== "clamav") {
    throw new Error(`Invalid scanner configuration: '${configuredMode}'. Expected 'dev' or 'clamav'.`);
  }

  if (process.env.NODE_ENV === "production" && configuredMode === "dev") {
    throw new Error("DevelopmentFileScanner cannot be used in production environment");
  }

  if (configuredMode === "clamav") {
    return new ClamAvFileScanner(resolvedStorage, options);
  }

  return new DevelopmentFileScanner(resolvedStorage);
}
