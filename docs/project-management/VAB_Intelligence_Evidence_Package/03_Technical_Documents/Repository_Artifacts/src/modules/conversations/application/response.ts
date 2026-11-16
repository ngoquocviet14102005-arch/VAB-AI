import { z } from "zod";
import { answerSchema, type Answer } from "@/modules/rag/application/answer";
import { conversationModes, type ConversationMode } from "./intent-router";

export const chatAssistantResponseSchema = z.object({
  kind: z.literal("CHAT"),
  mode: z.enum(conversationModes),
  text: z.string().trim().min(1).max(8000),
  notice: z.string().max(1000).nullable().default(null),
  groundingStatus: z.null(),
  citations: z.array(z.string()).max(0)
});

export const groundedAssistantResponseSchema = answerSchema.extend({
  kind: z.literal("GROUNDED"),
  mode: z.enum(["INTERNAL_KNOWLEDGE", "CASE_CONTEXT"]),
  presentation: z.enum(["COMPACT", "DETAILED"]),
  text: z.string().trim().min(1).max(8000)
});

export const assistantResponseSchema = z.discriminatedUnion("kind", [
  chatAssistantResponseSchema,
  groundedAssistantResponseSchema
]);

export type AssistantResponse = z.infer<typeof assistantResponseSchema>;

export function chatResponse(mode: ConversationMode, text: string, notice: string | null = null) {
  return chatAssistantResponseSchema.parse({
    kind: "CHAT",
    mode,
    text,
    notice,
    groundingStatus: null,
    citations: []
  });
}

export function groundedResponse(
  mode: "INTERNAL_KNOWLEDGE" | "CASE_CONTEXT",
  answer: Answer,
  sourceCount: number
) {
  const presentation =
    answer.groundingStatus === "INSUFFICIENT"
      ? "COMPACT"
      : answer.conflictState.detected ||
          answer.recommendedHandling.length > 2 ||
          answer.missingInformation.length > 0 ||
          sourceCount > 2
        ? "DETAILED"
        : "COMPACT";
  return groundedAssistantResponseSchema.parse({
    ...answer,
    kind: "GROUNDED",
    mode,
    presentation,
    text: answer.assessment.text
  });
}

export function normalizeAssistantResponse(value: unknown): AssistantResponse | null {
  const adaptive = assistantResponseSchema.safeParse(value);
  if (adaptive.success) return adaptive.data;
  const legacy = answerSchema.safeParse(value);
  return legacy.success
    ? groundedResponse("INTERNAL_KNOWLEDGE", legacy.data, legacy.data.citations.length)
    : null;
}
