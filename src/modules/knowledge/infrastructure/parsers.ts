import pdfParse from "pdf-parse/lib/pdf-parse.js";
import mammoth from "mammoth";
import ExcelJS from "exceljs";
import { ParserRegistry, normalizeBlocks, type DocumentParser } from "../application/parser";
import type { StructuredTextBlock } from "../domain/structured-text";
import { DoclingParser } from "./docling-parser";

/**
 * A line is a heading when it is a Markdown heading, a numbered/structural label ("Điều 5.", "Chương II",
 * "PHỤ LỤC 01", "3.2. Phạm vi") or a short all-caps title. Ordinary short sentences are not headings: treating
 * every capitalised short line as one used to split documents into thousands of one-line fragments.
 */
export function isHeadingLine(value: string): boolean {
  if (/^#{1,6}\s+/.test(value)) return true;
  if (value.length > 120 || value.includes("\n") || /[.;,:]$/.test(value)) return false;
  const structural =
    /^(chương|điều|mục|phần|phụ lục|bước)\s+[\dIVXLC]+\b/i.test(value) ||
    /^([IVXLC]+|\d+(\.\d+)*)[.)]\s+\S/.test(value);
  const letters = value.replace(/[^\p{L}]/gu, "");
  const allCaps = letters.length >= 4 && letters === letters.toLocaleUpperCase("vi");
  return structural || allCaps;
}

export function textBlocks(
  text: string,
  metadata: Partial<StructuredTextBlock> = {}
): StructuredTextBlock[] {
  let heading: string | undefined;
  return text.split(/\n{2,}/).map((part, order) => {
    const value = part.trim();
    const looksLikeHeading = isHeadingLine(value);
    if (looksLikeHeading) heading = value.replace(/^#{1,6}\s+/, "");
    return {
      kind: looksLikeHeading ? "heading" : "paragraph",
      text: value,
      order,
      heading,
      ...metadata
    } satisfies StructuredTextBlock;
  });
}

export class TxtParser implements DocumentParser {
  readonly name = "utf8-text";
  supports(mimeType: string) {
    return mimeType === "text/plain";
  }
  async parse(bytes: Uint8Array) {
    const plainText = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return { blocks: normalizeBlocks(textBlocks(plainText)), plainText, parser: this.name };
  }
}

export class PdfParser implements DocumentParser {
  readonly name = "pdf-parse";
  supports(mimeType: string) {
    return mimeType === "application/pdf";
  }
  async parse(bytes: Uint8Array) {
    const pages: string[] = [];
    const run = async () =>
      pdfParse(Buffer.from(bytes), {
        pagerender: async (rawPage: unknown) => {
          const page = rawPage as {
            getTextContent(): Promise<{ items: Array<{ str?: string; transform?: number[] }> }>;
          };
          const content = await page.getTextContent();
          const text = content.items
            .map((item) => item.str ?? "")
            .join(" ")
            .replace(/\s+/g, " ")
            .trim();
          pages.push(text);
          return text;
        }
      });

    let result;
    try {
      result = await run();
    } catch {
      pages.length = 0;
      result = await run().catch(async () => {
        const fallbackRes = await pdfParse(Buffer.from(bytes));
        pages.push(fallbackRes.text);
        return fallbackRes;
      });
    }

    const blocks = normalizeBlocks(
      pages.flatMap((pageText, index) => textBlocks(pageText, { page: index + 1 }))
    );
    return { blocks, plainText: result.text.trim(), parser: this.name };
  }
}

export class DocxParser implements DocumentParser {
  readonly name = "mammoth-markdown";
  supports(mimeType: string) {
    return mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  async parse(bytes: Uint8Array) {
    // By default mammoth inlines every embedded image as a base64 data URI. Screenshot-heavy manuals then turn
    // into tens of millions of characters of noise that overflow chunking and storage. Keep only the alt text.
    const result = await mammoth.convertToMarkdown(
      { buffer: Buffer.from(bytes) },
      { convertImage: mammoth.images.imgElement(async () => ({ src: "" })) }
    );
    const markdown = result.value.replace(/!\[([^\]]*)\]\(\s*\)/g, (_match, alt: string) =>
      alt.trim() ? `[Hình: ${alt.trim()}]` : ""
    );
    const blocks = normalizeBlocks(textBlocks(cleanMarkdownNoise(markdown)));
    return { blocks, plainText: blocks.map((block) => block.text).join("\n\n"), parser: this.name };
  }
}

/**
 * mammoth's Markdown escapes punctuation (\- \( \.), wraps bold as __text__ and leaves empty bookmark
 * anchors. That noise hurts search, citations and readability, so it is removed. Escaped table-cell
 * pipes (\|) are kept because they delimit Markdown table cells.
 */
export function cleanMarkdownNoise(text: string): string {
  return text
    .replace(/<a id="[^"]*"><\/a>/g, "")
    .replace(/\\([\\`*_{}[\]()#+\-.!>~])/g, "$1")
    .replace(/__([^_\n]+?)__/g, "$1");
}

function markdownTable(rows: unknown[][]): string {
  if (rows.length === 0) return "";
  const width = Math.max(...rows.map((row) => row.length));
  const normalize = (row: unknown[]) =>
    Array.from({ length: width }, (_, index) =>
      String(row[index] ?? "")
        .replaceAll("|", "\\|")
        .trim()
    );
  const [header, ...rest] = rows.map(normalize);
  return [
    `| ${header.join(" | ")} |`,
    `| ${header.map(() => "---").join(" | ")} |`,
    ...rest.map((row) => `| ${row.join(" | ")} |`)
  ].join("\n");
}

export class XlsxParser implements DocumentParser {
  readonly name = "exceljs-structured";
  supports(mimeType: string) {
    return mimeType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  }
  async parse(bytes: Uint8Array) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(Buffer.from(bytes) as unknown as ArrayBuffer);
    const sheets: Array<{ name: string; rows: unknown[][] }> = [];
    workbook.eachSheet((worksheet) => {
      const rows: unknown[][] = [];
      worksheet.eachRow({ includeEmpty: false }, (row) => {
        rows.push(
          (row.values as unknown[]).slice(1).map((value) => {
            if (value instanceof Date) return value.toISOString();
            if (value && typeof value === "object") {
              if ("text" in value) return String(value.text);
              if ("result" in value) return String(value.result ?? "");
              if ("richText" in value && Array.isArray(value.richText))
                return value.richText.map((part: { text?: string }) => part.text ?? "").join("");
            }
            return value ?? "";
          })
        );
      });
      sheets.push({ name: worksheet.name, rows });
    });
    const blocks = normalizeBlocks(
      sheets.flatMap((sheet, index) => {
        return [
          {
            kind: "heading",
            text: sheet.name,
            sheet: sheet.name,
            heading: sheet.name,
            order: index * 2
          },
          {
            kind: "table",
            text: markdownTable(sheet.rows),
            sheet: sheet.name,
            heading: sheet.name,
            order: index * 2 + 1,
            metadata: { rowCount: sheet.rows.length }
          }
        ] as StructuredTextBlock[];
      })
    );
    return { blocks, plainText: blocks.map((block) => block.text).join("\n\n"), parser: this.name };
  }
}

export function createLegacyParsers(): DocumentParser[] {
  return [new TxtParser(), new PdfParser(), new DocxParser(), new XlsxParser()];
}

export function createDoclingParsers(): DocumentParser[] {
  return [
    new TxtParser(),
    new DoclingParser(),
    new PdfParser(),
    new DocxParser(),
    new XlsxParser()
  ];
}

export function getParserRegistry(mode?: "legacy" | "docling"): ParserRegistry {
  const selectedMode = mode ?? (process.env.DOCUMENT_PARSER === "docling" ? "docling" : "legacy");
  if (selectedMode === "docling") {
    return new ParserRegistry(createDoclingParsers());
  }
  return new ParserRegistry(createLegacyParsers());
}

export const parserRegistry = getParserRegistry();
