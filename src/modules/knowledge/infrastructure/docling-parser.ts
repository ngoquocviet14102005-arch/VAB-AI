import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { normalizeBlocks, type DocumentParser } from "../application/parser";
import type { ParsedDocument, StructuredTextBlock } from "../domain/structured-text";
import { PdfParser, DocxParser } from "./parsers";

const execFileAsync = promisify(execFile);

export interface DoclingBlock {
  kind: "heading" | "paragraph" | "table" | "ocr";
  text: string;
  order: number;
  page?: number;
  heading?: string;
  section?: string;
  metadata?: Record<string, unknown>;
}

export interface DoclingOutput {
  success: boolean;
  parser?: string;
  version?: string;
  plainText?: string;
  blocks?: DoclingBlock[];
  error?: string;
}

export interface DoclingParserOptions {
  pythonExecutable?: string;
  adapterScriptPath?: string;
  timeoutMs?: number;
  customRunner?: (inputPath: string, mimeType: string) => Promise<DoclingOutput | null>;
}

/**
 * Checks whether the Docling Python environment is installed and functional.
 */
export async function isDoclingAvailable(
  pythonExec = process.env.DOCLING_PYTHON_PATH || "python",
  scriptPath?: string
): Promise<{ available: boolean; version?: string; reason?: string }> {
  const resolvedScript =
    scriptPath ?? path.resolve(process.cwd(), "scripts/docling/parse_document.py");
  try {
    const { stdout } = await execFileAsync(pythonExec, [resolvedScript, "--check"], {
      timeout: 5000
    });
    const parsed = JSON.parse(stdout);
    return {
      available: Boolean(parsed.available),
      version: parsed.version,
      reason: parsed.reason
    };
  } catch (err) {
    return {
      available: false,
      reason: err instanceof Error ? err.message : String(err)
    };
  }
}

/**
 * Docling document parser adapter with automatic, graceful fallback to legacy parsers.
 */
export class DoclingParser implements DocumentParser {
  readonly name = "docling";

  private readonly fallbackPdf = new PdfParser();
  private readonly fallbackDocx = new DocxParser();
  private readonly pythonExec: string;
  private readonly scriptPath: string;
  private readonly timeoutMs: number;
  private readonly customRunner?: (
    inputPath: string,
    mimeType: string
  ) => Promise<DoclingOutput | null>;

  constructor(options: DoclingParserOptions = {}) {
    this.pythonExec = options.pythonExecutable ?? process.env.DOCLING_PYTHON_PATH ?? "python";
    this.scriptPath =
      options.adapterScriptPath ?? path.resolve(process.cwd(), "scripts/docling/parse_document.py");
    this.timeoutMs = options.timeoutMs ?? 30000;
    this.customRunner = options.customRunner;
  }

  supports(mimeType: string): boolean {
    return (
      mimeType === "application/pdf" ||
      mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
  }

  async parse(
    bytes: Uint8Array,
    mimeType = "application/pdf"
  ): Promise<Omit<ParsedDocument, "ocr">> {
    // 1. Check custom test runner first if injected
    if (this.customRunner) {
      try {
        const customRes = await this.customRunner("memory", mimeType);
        if (customRes && customRes.success && customRes.blocks) {
          const structuredBlocks: StructuredTextBlock[] = customRes.blocks.map((b, order) => ({
            kind: b.kind,
            text: b.text,
            order: b.order ?? order,
            page: b.page,
            heading: b.heading,
            section: b.section,
            metadata: {
              parser: "docling",
              version: customRes.version,
              ...(b.metadata ?? {})
            }
          }));
          const blocks = normalizeBlocks(structuredBlocks);
          return {
            blocks,
            plainText: customRes.plainText ?? blocks.map((b) => b.text).join("\n\n"),
            parser: this.name
          };
        }
        return this.fallbackParse(
          bytes,
          mimeType,
          customRes?.error ?? "Empty output from custom Docling runner"
        );
      } catch (err) {
        return this.fallbackParse(
          bytes,
          mimeType,
          `Custom runner error: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }

    // 2. Check if external Docling is available
    const availability = await isDoclingAvailable(this.pythonExec, this.scriptPath);
    if (!availability.available) {
      // Safe fallback to legacy parser
      return this.fallbackParse(
        bytes,
        mimeType,
        `Docling unavailable: ${availability.reason ?? "not installed"}`
      );
    }

    // 3. Execute Docling via isolated process boundary with temporary file
    const ext = mimeType === "application/pdf" ? ".pdf" : ".docx";
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "vab-docling-"));
    const tempInput = path.join(tempDir, `input${ext}`);
    const tempOutput = path.join(tempDir, "output.json");

    try {
      await fs.writeFile(tempInput, Buffer.from(bytes));

      await execFileAsync(this.pythonExec, [this.scriptPath, tempInput, "--output", tempOutput], {
        timeout: this.timeoutMs
      });

      const rawJson = await fs.readFile(tempOutput, "utf-8");
      const output: DoclingOutput = JSON.parse(rawJson);

      if (!output.success || !output.blocks || output.blocks.length === 0) {
        return this.fallbackParse(bytes, mimeType, output.error ?? "Empty output from Docling");
      }

      const structuredBlocks: StructuredTextBlock[] = output.blocks.map((b, order) => ({
        kind: b.kind,
        text: b.text,
        order: b.order ?? order,
        page: b.page,
        heading: b.heading,
        section: b.section,
        metadata: {
          parser: "docling",
          version: output.version,
          ...(b.metadata ?? {})
        }
      }));

      const blocks = normalizeBlocks(structuredBlocks);
      const plainText = output.plainText ?? blocks.map((b) => b.text).join("\n\n");

      return {
        blocks,
        plainText,
        parser: this.name
      };
    } catch (execError) {
      return this.fallbackParse(
        bytes,
        mimeType,
        execError instanceof Error ? execError.message : String(execError)
      );
    } finally {
      // Clean up temporary files safely
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
  }

  private async fallbackParse(
    bytes: Uint8Array,
    mimeType: string,
    reason: string
  ): Promise<Omit<ParsedDocument, "ocr">> {
    if (mimeType === "application/pdf") {
      const res = await this.fallbackPdf.parse(bytes);
      return {
        ...res,
        parser: `${this.fallbackPdf.name}-fallback`,
        blocks: res.blocks.map((b) => ({
          ...b,
          metadata: { ...b.metadata, fallbackReason: reason }
        }))
      };
    }

    const res = await this.fallbackDocx.parse(bytes);
    return {
      ...res,
      parser: `${this.fallbackDocx.name}-fallback`,
      blocks: res.blocks.map((b) => ({
        ...b,
        metadata: { ...b.metadata, fallbackReason: reason }
      }))
    };
  }
}
