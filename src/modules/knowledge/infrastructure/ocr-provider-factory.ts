import "server-only";
import type { ObjectStorage } from "@/modules/files/application/contracts";
import type { OCRProvider } from "../application/contracts";
import { ocrProvider as unconfiguredOcrProvider } from "./dev-ocr-provider";
import { GeminiOcrProvider } from "./gemini-ocr-provider";

/**
 * Picks the OCR provider for one document. Gemini OCR sends page images to Google, so it is used only when
 * OCR_PROVIDER=gemini or compatible, live AI is enabled, and the document itself allows both AI and external AI processing.
 * Anything else gets the unconfigured provider, which fails the processing safely instead of inventing text.
 */
export function selectOcrProvider(input: {
  storage: Pick<ObjectStorage, "read">;
  aiProcessingAllowed: boolean;
  externalAiProcessingAllowed: boolean;
}): OCRProvider {
  const mode = process.env.OCR_PROVIDER;
  if (
    (mode === "gemini" || mode === "compatible") &&
    process.env.LIVE_AI_ENABLED === "true" &&
    input.aiProcessingAllowed &&
    input.externalAiProcessingAllowed
  ) {
    // Both send page images to a third party (Google directly, or an OpenAI-compatible gateway such as stali).
    return new GeminiOcrProvider(input.storage, { transport: mode });
  }
  return unconfiguredOcrProvider;
}
