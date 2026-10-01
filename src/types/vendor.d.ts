declare module "pdf-parse" {
  type Result = { text: string; numpages: number; info?: Record<string, unknown> };
  export default function pdfParse(
    data: Buffer,
    options?: { pagerender?: (page: unknown) => Promise<string> }
  ): Promise<Result>;
}

declare module "pdf-parse/lib/pdf-parse.js" {
  type Result = { text: string; numpages: number; info?: Record<string, unknown> };
  export default function pdfParse(
    data: Buffer,
    options?: { pagerender?: (page: unknown) => Promise<string> }
  ): Promise<Result>;
}

declare module "mammoth" {
  export function convertToMarkdown(input: { buffer: Buffer }): Promise<{
    value: string;
    messages: Array<{ type: string; message: string }>;
  }>;
  const mammoth: { convertToMarkdown: typeof convertToMarkdown };
  export default mammoth;
}
