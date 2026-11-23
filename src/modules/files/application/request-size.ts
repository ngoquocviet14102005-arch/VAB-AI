import "server-only";
import { NextResponse } from "next/server";
import { maxFileSize } from "../domain/allowed-files";

// Room for multipart boundaries, headers and the small metadata fields sent beside the file.
const MULTIPART_OVERHEAD_BYTES = 1024 * 1024;

/**
 * Rejects an upload whose declared Content-Length is already larger than any file we would accept, before
 * `request.formData()` buffers the whole body in memory. The exact per-file size check still runs later on the
 * parsed bytes; this only stops obviously oversized bodies early.
 */
export function rejectOversizedUpload(request: Request): NextResponse | null {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxFileSize() + MULTIPART_OVERHEAD_BYTES) {
    return NextResponse.json(
      { error: "The file is larger than the allowed size." },
      { status: 413 }
    );
  }
  return null;
}
