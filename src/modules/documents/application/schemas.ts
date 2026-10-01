import { z } from "zod";
import { DOCUMENT_STATUSES, DOCUMENT_TYPES, SECURITY_CLASSIFICATIONS } from "../domain/governance";

const optionalDate = z.string().date().or(z.literal("")).optional();

export const metadataUpdateSchema = z
  .object({
    title: z.string().trim().min(2).max(240),
    description: z.string().trim().max(2_000).optional(),
    type: z.enum(DOCUMENT_TYPES),
    ownerId: z.string().uuid(),
    ownerDepartmentId: z.string().uuid().nullable().optional(),
    effectiveAt: optionalDate,
    expiresAt: optionalDate,
    classification: z.enum(SECURITY_CLASSIFICATIONS),
    tags: z.array(z.string().trim().min(1).max(40)).max(20),
    aiProcessingAllowed: z.boolean(),
    externalAiProcessingAllowed: z.boolean(),
    reviewAt: optionalDate
  })
  .superRefine((value, context) => {
    if (value.externalAiProcessingAllowed && !value.aiProcessingAllowed) {
      context.addIssue({
        code: "custom",
        path: ["externalAiProcessingAllowed"],
        message: "Invalid AI policy."
      });
    }
    if (value.effectiveAt && value.expiresAt && value.expiresAt <= value.effectiveAt) {
      context.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "Expiry must follow effective date."
      });
    }
  });

export const permissionUpdateSchema = z.object({
  permissions: z
    .array(
      z
        .object({
          effect: z.enum(["ALLOW", "DENY"]),
          roleId: z.string().uuid().nullable().optional(),
          departmentId: z.string().uuid().nullable().optional(),
          userId: z.string().uuid().nullable().optional()
        })
        .refine(
          (item) => [item.roleId, item.departmentId, item.userId].filter(Boolean).length === 1,
          "Choose exactly one role, department, or user."
        )
    )
    .max(100)
});

export const lifecycleActionSchema = z.object({
  action: z.enum(["ACTIVATE", "ARCHIVE", "REPROCESS"])
});

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(200).default(""),
  status: z.enum(DOCUMENT_STATUSES).optional(),
  classification: z.enum(SECURITY_CLASSIFICATIONS).optional(),
  type: z.enum(DOCUMENT_TYPES).optional(),
  processingStatus: z
    .enum([
      "UPLOADED",
      "QUARANTINED",
      "SCANNING",
      "PROCESSING",
      "PARSED",
      "CHUNKED",
      "INDEX_READY",
      "FAILED",
      "ARCHIVED"
    ])
    .optional()
});
