import type { OCRProvider } from "./contracts";
import type { ParserRegistry } from "./parser";
import type { ParsedDocument, StructuredTextBlock } from "../domain/structured-text";

const imageMimeTypes = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function extractDocument(input: {
  bytes: Uint8Array;
  storageKey: string;
  mimeType: string;
  parsers: ParserRegistry;
  ocr: OCRProvider;
  minimumNativeTextLength?: number;
}): Promise<ParsedDocument> {
  let native: Omit<ParsedDocument, "ocr"> | undefined;
  if (!imageMimeTypes.has(input.mimeType)) {
    native = await input.parsers.get(input.mimeType).parse(input.bytes);
  }

  if (native && native.plainText.trim().length >= (input.minimumNativeTextLength ?? 30)) {
    return { ...native, ocr: { used: false, requiresReview: false } };
  }

  const result = await input.ocr.extract({
    storageKey: input.storageKey,
    mimeType: input.mimeType,
    languages: ["vi", "en"]
  });
  const blocks: StructuredTextBlock[] = result.pages.map((page, index) => ({
    kind: "ocr",
    text: page.text,
    page: page.page,
    order: index,
    metadata: { confidence: page.confidence, provenance: input.ocr.name }
  }));
  return {
    blocks,
    plainText: result.text,
    parser: native?.parser ?? "ocr",
    ocr: {
      used: true,
      provider: input.ocr.name,
      confidence: result.confidence,
      requiresReview: result.requiresReview
    }
  };
}
