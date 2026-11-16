import type { StructuredTextBlock } from "../domain/structured-text";

export interface PreparedChunk {
  ordinal: number;
  content: string;
  page?: number;
  sheet?: string;
  heading?: string;
  section?: string;
  metadata: Record<string, unknown>;
}

export interface ChunkingOptions {
  maximumCharacters: number;
  overlapCharacters: number;
}

export function chunkingOptions(): ChunkingOptions {
  const maximumCharacters = Number(process.env.DOCUMENT_CHUNK_SIZE ?? 1_800);
  const overlapCharacters = Number(process.env.DOCUMENT_CHUNK_OVERLAP ?? 180);
  return {
    maximumCharacters: Math.max(400, maximumCharacters),
    overlapCharacters: Math.max(0, Math.min(overlapCharacters, maximumCharacters / 3))
  };
}

function splitLargeText(text: string, max: number, overlap: number): string[] {
  if (text.length <= max) return [text];
  const pieces: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + max, text.length);
    if (end < text.length) {
      const natural = Math.max(text.lastIndexOf("\n", end), text.lastIndexOf(". ", end));
      if (natural > start + max * 0.55) end = natural + 1;
    }
    pieces.push(text.slice(start, end).trim());
    if (end >= text.length) break;
    start = Math.max(start + 1, end - overlap);
  }
  return pieces.filter(Boolean);
}

/** Groups related blocks while never merging across page, sheet, heading, or section provenance. */
export function createChunks(
  blocks: readonly StructuredTextBlock[],
  options = chunkingOptions()
): PreparedChunk[] {
  const chunks: Omit<PreparedChunk, "ordinal">[] = [];
  let current: Omit<PreparedChunk, "ordinal"> | undefined;

  const flush = () => {
    if (current?.content.trim()) chunks.push(current);
    current = undefined;
  };

  for (const block of blocks) {
    const parts = splitLargeText(block.text, options.maximumCharacters, options.overlapCharacters);
    for (const part of parts) {
      const sameContext =
        current &&
        current.page === block.page &&
        current.sheet === block.sheet &&
        current.heading === block.heading &&
        current.section === block.section;
      if (
        !sameContext ||
        (current?.content.length ?? 0) + part.length + 2 > options.maximumCharacters
      ) {
        flush();
        current = {
          content: part,
          page: block.page,
          sheet: block.sheet,
          heading: block.heading,
          section: block.section,
          metadata: { blockKinds: [block.kind], ...(block.metadata ?? {}) }
        };
      } else {
        current!.content += `\n\n${part}`;
        const kinds = current!.metadata.blockKinds as string[];
        if (!kinds.includes(block.kind)) kinds.push(block.kind);
      }
    }
  }
  flush();
  return chunks.map((chunk, ordinal) => ({ ...chunk, ordinal }));
}
