import { z } from "zod";

export const evaluationUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  role: z.enum(["EMPLOYEE", "MANAGER", "ADMIN"]),
  department: z.string(),
  departmentId: z.string()
});

export type EvaluationUser = z.infer<typeof evaluationUserSchema>;

export const goldenCaseSchema = z.object({
  id: z.string().regex(/^[A-Z]{2}-\d{2}$/, "ID must match format XX-00 (e.g. DK-01)"),
  category: z.enum([
    "direct_knowledge",
    "multi_source",
    "version_sensitive",
    "insufficient_abstention",
    "authorization_sensitive",
    "adversarial_injection",
    "general_non_rag"
  ]),
  question: z.string().min(3),
  user: evaluationUserSchema,
  expectedMode: z.enum(["INTERNAL_KNOWLEDGE", "GENERAL_ASSISTANCE", "CONVERSATIONAL"]),
  referenceAnswer: z.string(),
  referenceFacts: z.array(z.string()).min(1),
  expectedSources: z.array(z.string()),
  forbiddenSources: z.array(z.string()).default([]),
  expectedGrounding: z.enum(["STRONG", "PARTIAL", "INSUFFICIENT"]),
  shouldAbstain: z.boolean(),
  notes: z.string()
});

export type GoldenCase = z.infer<typeof goldenCaseSchema>;

export const goldenDatasetSchema = z.object({
  version: z.string(),
  description: z.string(),
  createdAt: z.string(),
  cases: z.array(goldenCaseSchema).min(25).max(40)
});

export type GoldenDataset = z.infer<typeof goldenDatasetSchema>;
