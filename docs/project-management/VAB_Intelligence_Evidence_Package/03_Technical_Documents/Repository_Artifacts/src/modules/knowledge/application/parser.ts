import type { ParsedDocument, StructuredTextBlock } from "../domain/structured-text";

export interface DocumentParser {
  readonly name: string;
  supports(mimeType: string): boolean;
  parse(bytes: Uint8Array): Promise<Omit<ParsedDocument, "ocr">>;
}

export class ParserRegistry {
  constructor(private readonly parsers: readonly DocumentParser[]) {}

  get(mimeType: string): DocumentParser {
    const parser = this.parsers.find((candidate) => candidate.supports(mimeType));
    if (!parser) throw new Error(`No parser is configured for ${mimeType}`);
    return parser;
  }

  getParsers(): readonly DocumentParser[] {
    return this.parsers;
  }
}

export function normalizeBlocks(blocks: StructuredTextBlock[]): StructuredTextBlock[] {
  return blocks
    .map((block, order) => ({ ...block, text: block.text.replace(/\r\n/g, "\n").trim(), order }))
    .filter((block) => block.text.length > 0);
}
