export type StructuredBlockKind = "heading" | "paragraph" | "table" | "ocr";

export interface StructuredTextBlock {
  kind: StructuredBlockKind;
  text: string;
  order: number;
  page?: number;
  sheet?: string;
  heading?: string;
  section?: string;
  metadata?: Record<string, unknown>;
}

export interface ParsedDocument {
  blocks: StructuredTextBlock[];
  plainText: string;
  parser: string;
  ocr: {
    used: boolean;
    provider?: string;
    confidence?: number;
    requiresReview: boolean;
  };
}
