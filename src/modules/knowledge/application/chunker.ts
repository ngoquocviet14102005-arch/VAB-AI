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

// Inline images that slipped through as base64 (data URIs or bare runs) carry no searchable meaning.
const DATA_URI = /data:[a-z]+\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]*/gi;
const BASE64_RUN = /[A-Za-z0-9+/]{100,}={0,2}/g;

/** Removes embedded image payloads and the empty Markdown image/link shells they leave behind. */
export function sanitizeBlockText(text: string): string {
  return text
    .replace(DATA_URI, "")
    .replace(BASE64_RUN, "")
    .replace(/!?\[[^\]]{0,200}\]\(\s*\)/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizedLine(line: string) {
  return line.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Page headers/footers of scanned or exported documents ("VIETABANK ĐỒNG HÀNH CÙNG KHÁT VỌNG", the head office
 * address, phone numbers) repeat on every page and crowd out real content in search. A line that recurs in many
 * blocks across several pages is treated as boilerplate and dropped. Table rows and short labels are kept.
 */
export function stripBoilerplate(blocks: readonly StructuredTextBlock[]): StructuredTextBlock[] {
  const seen = new Map<string, { blocks: number; pages: Set<number | undefined> }>();
  for (const block of blocks) {
    for (const line of new Set(block.text.split("\n").map(normalizedLine))) {
      if (line.length < 12 || line.length > 200 || line.startsWith("|")) continue;
      const entry = seen.get(line) ?? { blocks: 0, pages: new Set() };
      entry.blocks++;
      entry.pages.add(block.page);
      seen.set(line, entry);
    }
  }
  const repeated = new Set(
    [...seen]
      .filter(([, entry]) => entry.blocks >= 4 && (entry.pages.size >= 3 || entry.blocks >= 6))
      .map(([line]) => line)
  );
  if (!repeated.size) return [...blocks];
  return blocks
    .map((block) => ({
      ...block,
      text: block.text
        .split("\n")
        .filter((line) => !repeated.has(normalizedLine(line)))
        .join("\n")
        .trim()
    }))
    .filter((block) => block.text);
}

/**
 * Groups related blocks while never merging across page or sheet provenance. Heading/section changes start a
 * new chunk, except that a chunk still shorter than minimumCharacters absorbs the following block: one-line
 * fragments (a lone date, a table cell, a caption) are useless on their own for search and citations.
 */
export function createChunks(
  blocks: readonly StructuredTextBlock[],
  options = chunkingOptions()
): PreparedChunk[] {
  const minimumCharacters = Math.min(400, Math.floor(options.maximumCharacters / 3));
  const chunks: Omit<PreparedChunk, "ordinal">[] = [];
  let current: Omit<PreparedChunk, "ordinal"> | undefined;

  const flush = () => {
    if (current?.content.trim()) chunks.push(current);
    current = undefined;
  };

  const cleaned = stripBoilerplate(
    blocks
      .map((block) => ({ ...block, text: sanitizeBlockText(block.text) }))
      .filter((block) => block.text)
  );

  for (const block of cleaned) {
    const parts = splitLargeText(block.text, options.maximumCharacters, options.overlapCharacters);
    for (const part of parts) {
      const samePlace = current && current.page === block.page && current.sheet === block.sheet;
      const sameContext =
        samePlace && current!.heading === block.heading && current!.section === block.section;
      const tooSmallToStand = samePlace && current!.content.length < minimumCharacters;
      if (
        !(sameContext || tooSmallToStand) ||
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
        current!.heading ??= block.heading;
        current!.section ??= block.section;
        const kinds = current!.metadata.blockKinds as string[];
        if (!kinds.includes(block.kind)) kinds.push(block.kind);
      }
    }
  }
  flush();
  return chunks.map((chunk, ordinal) => ({ ...chunk, ordinal }));
}
