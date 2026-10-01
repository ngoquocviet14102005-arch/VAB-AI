import "server-only";
import type { OCRProvider } from "../application/contracts";

/** Explicitly unavailable adapter: development fails safely instead of inventing OCR text. */
export class UnconfiguredOcrProvider implements OCRProvider {
  readonly name = "unconfigured-development-ocr";
  async extract(): Promise<never> {
    throw new Error(
      "OCR is not configured. Configure a production OCRProvider for image/scanned files."
    );
  }
}

export const ocrProvider = new UnconfiguredOcrProvider();
