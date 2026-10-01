import { createHash } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";
import {
  ALLOWED_FILES,
  extensionOf,
  maxFileSize,
  sanitizeFileName,
  type AllowedExtension
} from "../domain/allowed-files";

export type ValidatedFile = {
  bytes: Uint8Array;
  fileName: string;
  extension: AllowedExtension;
  mimeType: string;
  checksumSha256: string;
};

export class FileValidationError extends Error {
  constructor(
    readonly code:
      | "EMPTY_FILE"
      | "FILE_TOO_LARGE"
      | "UNSUPPORTED_EXTENSION"
      | "MIME_MISMATCH"
      | "UNSUPPORTED_FILE",
    message: string
  ) {
    super(message);
  }
}

function isPlainText(bytes: Uint8Array): boolean {
  if (bytes.includes(0)) return false;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return true;
  } catch {
    return false;
  }
}

export async function validateUploadedFile(input: {
  bytes: Uint8Array;
  fileName: string;
  claimedMimeType?: string;
  maximumBytes?: number;
}): Promise<ValidatedFile> {
  const { bytes } = input;
  if (bytes.byteLength === 0) throw new FileValidationError("EMPTY_FILE", "The file is empty.");
  if (bytes.byteLength > (input.maximumBytes ?? maxFileSize())) {
    throw new FileValidationError("FILE_TOO_LARGE", "The file exceeds the configured size limit.");
  }

  const fileName = sanitizeFileName(input.fileName);
  const extension = extensionOf(fileName);
  if (!(extension in ALLOWED_FILES)) {
    throw new FileValidationError("UNSUPPORTED_EXTENSION", "This file extension is not supported.");
  }

  const allowedExtension = extension as AllowedExtension;
  const detected = await fileTypeFromBuffer(bytes);
  const detectedMime =
    detected?.mime ?? (allowedExtension === "txt" && isPlainText(bytes) ? "text/plain" : undefined);
  const allowedMimes = ALLOWED_FILES[allowedExtension] as readonly string[];
  if (!detectedMime || !allowedMimes.includes(detectedMime)) {
    throw new FileValidationError(
      detectedMime ? "MIME_MISMATCH" : "UNSUPPORTED_FILE",
      "The file contents do not match an allowed format."
    );
  }
  if (input.claimedMimeType && !allowedMimes.includes(input.claimedMimeType.toLowerCase())) {
    throw new FileValidationError(
      "MIME_MISMATCH",
      "The browser MIME type does not match the file."
    );
  }

  return {
    bytes,
    fileName,
    extension: allowedExtension,
    mimeType: detectedMime,
    checksumSha256: createHash("sha256").update(bytes).digest("hex")
  };
}
