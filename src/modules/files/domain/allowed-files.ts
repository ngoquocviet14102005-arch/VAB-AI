import { z } from "zod";

export const FILE_AREAS = ["quarantine", "approved/originals", "processed", "temporary"] as const;
export type FileArea = (typeof FILE_AREAS)[number];

export const ALLOWED_FILES = {
  pdf: ["application/pdf"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  txt: ["text/plain"],
  png: ["image/png"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  webp: ["image/webp"]
} as const;

export type AllowedExtension = keyof typeof ALLOWED_FILES;
export const DEFAULT_MAX_FILE_SIZE = 25 * 1024 * 1024;

export const uploadMetadataSchema = z
  .object({
    title: z.string().trim().min(2).max(240),
    description: z.string().trim().max(2_000).optional().default(""),
    documentId: z.string().uuid().optional(),
    documentType: z.enum([
      "REGULATION",
      "INTERNAL_POLICY",
      "SOP",
      "MANUAL",
      "CHECKLIST",
      "TRAINING_MATERIAL",
      "FAQ",
      "APPROVED_HISTORICAL_CASE",
      "OTHER"
    ]),
    departmentId: z.string().uuid().optional(),
    classification: z.enum(["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"]),
    effectiveAt: z.string().date().optional().or(z.literal("")),
    expiresAt: z.string().date().optional().or(z.literal("")),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
    aiProcessingAllowed: z.boolean().default(true),
    externalAiProcessingAllowed: z.boolean().default(false),
    changeNote: z.string().trim().max(500).optional().default("")
  })
  .superRefine((value, context) => {
    if (value.externalAiProcessingAllowed && !value.aiProcessingAllowed) {
      context.addIssue({
        code: "custom",
        path: ["externalAiProcessingAllowed"],
        message: "External AI processing requires AI processing to be enabled."
      });
    }
    if (value.effectiveAt && value.expiresAt && value.expiresAt <= value.effectiveAt) {
      context.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "Expiry date must follow the effective date."
      });
    }
  });

export function maxFileSize(): number {
  const configured = Number(process.env.MAX_DOCUMENT_BYTES ?? DEFAULT_MAX_FILE_SIZE);
  return Number.isSafeInteger(configured) && configured > 0 ? configured : DEFAULT_MAX_FILE_SIZE;
}

export function sanitizeFileName(input: string): string {
  const normalized = input.normalize("NFKC").replaceAll("\\", "/").split("/").pop() ?? "document";
  const cleaned = normalized
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[^\p{L}\p{N}._ -]/gu, "-")
    .replace(/\.{2,}/g, ".")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "");
  return (cleaned || "document").slice(0, 180);
}

export function extensionOf(fileName: string): string {
  return fileName.toLowerCase().split(".").pop() ?? "";
}
