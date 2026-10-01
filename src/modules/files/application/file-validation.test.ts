import { describe, expect, it } from "vitest";
import { FileValidationError, validateUploadedFile } from "./file-validation";

const png = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01
]);

describe("secure file validation", () => {
  it("uses content signatures and computes a stable checksum", async () => {
    const first = await validateUploadedFile({
      bytes: png,
      fileName: "../safe sample.png",
      claimedMimeType: "image/png"
    });
    const second = await validateUploadedFile({ bytes: png, fileName: "sample.png" });
    expect(first.fileName).toBe("safe sample.png");
    expect(first.mimeType).toBe("image/png");
    expect(first.checksumSha256).toBe(second.checksumSha256);
  });

  it("rejects extension and MIME mismatches", async () => {
    await expect(
      validateUploadedFile({
        bytes: png,
        fileName: "payload.pdf",
        claimedMimeType: "application/pdf"
      })
    ).rejects.toMatchObject({ code: "MIME_MISMATCH" } satisfies Partial<FileValidationError>);
  });

  it("rejects oversized and binary text files", async () => {
    await expect(
      validateUploadedFile({ bytes: new Uint8Array(11), fileName: "large.txt", maximumBytes: 10 })
    ).rejects.toMatchObject({ code: "FILE_TOO_LARGE" });
    await expect(
      validateUploadedFile({ bytes: new Uint8Array([65, 0, 66]), fileName: "binary.txt" })
    ).rejects.toMatchObject({ code: "UNSUPPORTED_FILE" });
  });
});
