// @vitest-environment node
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { DoclingParser, isDoclingAvailable } from "./docling-parser";
import {
  createLegacyParsers,
  createDoclingParsers,
  getParserRegistry,
  PdfParser,
  DocxParser
} from "./parsers";
import { SYNTHETIC_FIXTURE_METADATA } from "../../../../evaluation/fixtures/docling/synthetic-banking-doc";
import { createChunks } from "../application/chunker";

describe("DoclingParser Adapter & Ingestion Registry", () => {
  const originalEnv = process.env.DOCUMENT_PARSER;

  beforeEach(() => {
    delete process.env.DOCUMENT_PARSER;
  });

  afterEach(() => {
    if (originalEnv !== undefined) {
      process.env.DOCUMENT_PARSER = originalEnv;
    } else {
      delete process.env.DOCUMENT_PARSER;
    }
    vi.restoreAllMocks();
  });

  describe("1. Parser Adapter Selection & Registry", () => {
    it("defaults to legacy parser registry when DOCUMENT_PARSER is unset", () => {
      const registry = getParserRegistry();
      const parsers = registry.getParsers();
      const parserNames = parsers.map((p) => p.name);

      expect(parserNames).toEqual([
        "utf8-text",
        "pdf-parse",
        "mammoth-markdown",
        "exceljs-structured"
      ]);
      expect(parserNames).not.toContain("docling");
    });

    it("defaults to legacy parser registry when DOCUMENT_PARSER=legacy explicitly", () => {
      process.env.DOCUMENT_PARSER = "legacy";
      const registry = getParserRegistry();
      const parserNames = registry.getParsers().map((p) => p.name);

      expect(parserNames).toContain("pdf-parse");
      expect(parserNames).not.toContain("docling");
    });

    it("selects Docling parser registry when DOCUMENT_PARSER=docling", () => {
      process.env.DOCUMENT_PARSER = "docling";
      const registry = getParserRegistry();
      const parserNames = registry.getParsers().map((p) => p.name);

      expect(parserNames).toContain("docling");
      expect(registry.get("application/pdf")).toBeInstanceOf(DoclingParser);
      expect(
        registry.get("application/vnd.openxmlformats-officedocument.wordprocessingml.document")
      ).toBeInstanceOf(DoclingParser);
    });

    it("allows explicit mode override in getParserRegistry", () => {
      process.env.DOCUMENT_PARSER = "legacy";
      const doclingReg = getParserRegistry("docling");
      expect(doclingReg.getParsers().map((p) => p.name)).toContain("docling");

      const legacyReg = getParserRegistry("legacy");
      expect(legacyReg.getParsers().map((p) => p.name)).not.toContain("docling");
    });

    it("verifies parser factory functions return proper instances", () => {
      const legacyParsers = createLegacyParsers();
      expect(legacyParsers).toHaveLength(4);
      expect(legacyParsers.some((p) => p instanceof PdfParser)).toBe(true);

      const doclingParsers = createDoclingParsers();
      expect(doclingParsers).toHaveLength(5);
      expect(doclingParsers.some((p) => p instanceof DoclingParser)).toBe(true);
      expect(doclingParsers.some((p) => p instanceof PdfParser)).toBe(true);
    });
  });

  describe("2. Graceful Fallback When Docling Is Unavailable", () => {
    it("reports availability as false when Python or docling is missing", async () => {
      const status = await isDoclingAvailable("non-existent-python-binary-xyz");
      expect(status.available).toBe(false);
      expect(status.reason).toBeDefined();
    });

    it("falls back to legacy PdfParser when external docling is not available", async () => {
      const pdfSpy = vi.spyOn(PdfParser.prototype, "parse").mockResolvedValue({
        parser: "pdf-parse",
        plainText: "Quy định hạn mức giao dịch",
        blocks: [
          {
            kind: "paragraph",
            text: "Quy định hạn mức giao dịch",
            order: 0,
            page: 1
          }
        ]
      });

      const parser = new DoclingParser({
        pythonExecutable: "non-existent-python-binary-xyz"
      });

      const result = await parser.parse(new Uint8Array([1, 2, 3]), "application/pdf");
      expect(pdfSpy).toHaveBeenCalledTimes(1);
      expect(result.parser).toBe("pdf-parse-fallback");
      expect(result.blocks.length).toBeGreaterThan(0);
      expect(result.blocks[0].metadata).toHaveProperty("fallbackReason");
      expect(String(result.blocks[0].metadata?.fallbackReason)).toContain("Docling unavailable");
    });

    it("falls back to legacy DocxParser when external docling is not available", async () => {
      const docxSpy = vi.spyOn(DocxParser.prototype, "parse").mockResolvedValue({
        parser: "mammoth-markdown",
        plainText: "Fallback docx text",
        blocks: [
          {
            kind: "paragraph",
            text: "Fallback docx text",
            order: 0
          }
        ]
      });

      const parser = new DoclingParser({
        pythonExecutable: "non-existent-python-binary-xyz"
      });

      const result = await parser.parse(
        new Uint8Array([1, 2, 3]),
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      );
      expect(docxSpy).toHaveBeenCalledTimes(1);
      expect(result.parser).toBe("mammoth-markdown-fallback");
      expect(result.blocks.length).toBeGreaterThan(0);
      expect(String(result.blocks[0].metadata?.fallbackReason)).toContain("Docling unavailable");
    });

    it("falls back gracefully when custom runner throws an unexpected error", async () => {
      const pdfSpy = vi.spyOn(PdfParser.prototype, "parse").mockResolvedValue({
        parser: "pdf-parse",
        plainText: "Fallback content",
        blocks: [
          {
            kind: "paragraph",
            text: "Fallback content",
            order: 0,
            page: 1
          }
        ]
      });

      const parser = new DoclingParser({
        pythonExecutable: "non-existent-python-binary-xyz",
        customRunner: async () => {
          throw new Error("Docling subprocess crashed with SIGSEGV");
        }
      });

      const result = await parser.parse(new Uint8Array([1, 2, 3]), "application/pdf");
      expect(pdfSpy).toHaveBeenCalledTimes(1);
      expect(result.parser).toBe("pdf-parse-fallback");
      expect(result.blocks.length).toBeGreaterThan(0);
      expect(String(result.blocks[0].metadata?.fallbackReason)).toContain("Custom runner error");
    });
  });

  describe("3. Structured Heading, Table Extraction & Markdown Normalization", () => {
    it("preserves headings and tables as distinct structured blocks", async () => {
      const parser = new DoclingParser({
        customRunner: async () => ({
          success: true,
          parser: "docling",
          version: "2.15.0",
          blocks: [
            {
              kind: "heading",
              text: "Quy định Hạn mức Giao dịch",
              order: 0,
              page: 1,
              heading: "Quy định Hạn mức Giao dịch",
              section: "Quy định Hạn mức Giao dịch"
            },
            {
              kind: "paragraph",
              text: "Áp dụng cho toàn bộ khách hàng cá nhân mở tài khoản thanh toán.",
              order: 1,
              page: 1,
              heading: "Quy định Hạn mức Giao dịch",
              section: "Quy định Hạn mức Giao dịch"
            },
            {
              kind: "table",
              text: "| Phương thức xác thực | Hạn mức/Giao dịch (VND) | Hạn mức/Ngày (VND) |\n| --- | --- | --- |\n| SMS OTP | 20.000.000 | 100.000.000 |\n| VietABank Smart OTP | 500.000.000 | 2.000.000.000 |",
              order: 2,
              page: 1,
              heading: "Quy định Hạn mức Giao dịch",
              section: "Quy định Hạn mức Giao dịch",
              metadata: {
                tableIndex: 0,
                rowCount: 2,
                colCount: 3
              }
            }
          ]
        })
      });

      const result = await parser.parse(new Uint8Array([1, 2, 3]));
      expect(result.parser).toBe("docling");
      expect(result.blocks).toHaveLength(3);

      const [headingBlock, paragraphBlock, tableBlock] = result.blocks;
      expect(headingBlock.kind).toBe("heading");
      expect(headingBlock.text).toBe("Quy định Hạn mức Giao dịch");

      expect(paragraphBlock.kind).toBe("paragraph");
      expect(paragraphBlock.heading).toBe("Quy định Hạn mức Giao dịch");

      expect(tableBlock.kind).toBe("table");
      expect(tableBlock.text).toContain("| Phương thức xác thực |");
      expect(tableBlock.text).toContain("| SMS OTP | 20.000.000 |");
      expect(tableBlock.text).toContain("| --- | --- | --- |");
      expect(tableBlock.metadata).toMatchObject({
        parser: "docling",
        tableIndex: 0,
        rowCount: 2,
        colCount: 3
      });
    });
  });

  describe("4. Page Provenance Preservation & Chunking Compatibility", () => {
    it("preserves exact page numbers across multi-page document blocks", async () => {
      const parser = new DoclingParser({
        customRunner: async () => ({
          success: true,
          parser: "docling",
          version: "2.15.0",
          blocks: [
            {
              kind: "heading",
              text: SYNTHETIC_FIXTURE_METADATA.expectedHeadings[0],
              order: 0,
              page: 1,
              heading: SYNTHETIC_FIXTURE_METADATA.expectedHeadings[0]
            },
            {
              kind: "paragraph",
              text: "Nội dung quy định trang 1 dành cho giao dịch hạn mức.",
              order: 1,
              page: 1,
              heading: SYNTHETIC_FIXTURE_METADATA.expectedHeadings[0]
            },
            {
              kind: "heading",
              text: SYNTHETIC_FIXTURE_METADATA.expectedHeadings[2],
              order: 2,
              page: 2,
              heading: SYNTHETIC_FIXTURE_METADATA.expectedHeadings[2]
            },
            {
              kind: "paragraph",
              text: "Biểu phí duy trì tài khoản áp dụng từ năm 2026 trên trang 2.",
              order: 3,
              page: 2,
              heading: SYNTHETIC_FIXTURE_METADATA.expectedHeadings[2]
            }
          ]
        })
      });

      const result = await parser.parse(new Uint8Array([1, 2, 3]));
      expect(result.blocks.map((b) => b.page)).toEqual([1, 1, 2, 2]);

      const chunks = createChunks(result.blocks);
      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks.every((c) => c.page !== undefined)).toBe(true);
      expect(chunks.some((c) => c.page === 1)).toBe(true);
      expect(chunks.some((c) => c.page === 2)).toBe(true);
    });
  });

  describe("5. Ingestion Security & Authorization Integrity", () => {
    it("ensures Docling parser supports only approved document MIME types", () => {
      const parser = new DoclingParser();
      expect(parser.supports("application/pdf")).toBe(true);
      expect(
        parser.supports("application/vnd.openxmlformats-officedocument.wordprocessingml.document")
      ).toBe(true);
      expect(
        parser.supports("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
      ).toBe(false);
      expect(parser.supports("text/plain")).toBe(false);
      expect(parser.supports("image/png")).toBe(false);
      expect(parser.supports("application/x-executable")).toBe(false);
    });
  });
});
