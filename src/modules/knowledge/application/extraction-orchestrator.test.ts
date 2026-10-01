import { describe, expect, it, vi } from "vitest";
import { extractDocument } from "./extraction-orchestrator";
import { ParserRegistry } from "./parser";
import { TxtParser } from "../infrastructure/parsers";

describe("OCR fallback orchestration", () => {
  it("uses native extraction when enough text exists", async () => {
    const ocr = { name: "test-ocr", extract: vi.fn() };
    const result = await extractDocument({
      bytes: new TextEncoder().encode(
        "A sufficiently long synthetic policy paragraph for native parsing."
      ),
      storageKey: "approved/originals/test.txt",
      mimeType: "text/plain",
      parsers: new ParserRegistry([new TxtParser()]),
      ocr
    });
    expect(result.ocr.used).toBe(false);
    expect(ocr.extract).not.toHaveBeenCalled();
  });

  it("invokes bilingual OCR for images and preserves page provenance", async () => {
    const ocr = {
      name: "test-ocr",
      extract: vi.fn().mockResolvedValue({
        text: "Synthetic OCR text",
        pages: [{ page: 2, text: "Synthetic OCR text", confidence: 0.72 }],
        confidence: 0.72,
        requiresReview: true
      })
    };
    const result = await extractDocument({
      bytes: new Uint8Array([1, 2, 3]),
      storageKey: "approved/originals/image.png",
      mimeType: "image/png",
      parsers: new ParserRegistry([]),
      ocr
    });
    expect(ocr.extract).toHaveBeenCalledWith(expect.objectContaining({ languages: ["vi", "en"] }));
    expect(result.blocks[0]).toMatchObject({ page: 2, kind: "ocr" });
    expect(result.ocr).toMatchObject({ used: true, requiresReview: true });
  });
});
