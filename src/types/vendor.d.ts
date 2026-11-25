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
  type ImageConverter = { readonly __mammothImageConverter: unique symbol };
  export function convertToMarkdown(
    input: { buffer: Buffer },
    options?: { convertImage?: ImageConverter }
  ): Promise<{
    value: string;
    messages: Array<{ type: string; message: string }>;
  }>;
  export const images: {
    imgElement(
      handler: (image: { contentType: string }) => Promise<{ src: string; alt?: string }>
    ): ImageConverter;
  };
  const mammoth: { convertToMarkdown: typeof convertToMarkdown; images: typeof images };
  export default mammoth;
}
