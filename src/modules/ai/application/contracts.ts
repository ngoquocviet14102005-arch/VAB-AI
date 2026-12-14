export interface LlmMessage {
  role: "system" | "user" | "assistant";
  content: string;
}
export interface LlmProvider {
  complete(input: {
    messages: LlmMessage[];
    signal?: AbortSignal;
    onProgress?: (characters: number, text?: string) => void;
    routing?: ModelRoutingDecision;
  }): Promise<{
    text: string;
    model: string;
    usage?: { prompt_tokens: number; completion_tokens: number };
    fallbackUsed?: boolean;
    thinkingLevel?: "low" | "medium" | "high";
    requestedTier?: Exclude<ModelTier, "FALLBACK">;
    actualTier?: ModelTier;
    requestedModel?: string;
    routingReason?: RoutingReason;
  }>;
  describeImage?(input: { bytes: Uint8Array; mimeType: string; signal?: AbortSignal }): Promise<{
    observation: string;
    model: string;
    usage?: { prompt_tokens: number; completion_tokens: number };
    fallbackUsed?: boolean;
    thinkingLevel?: "low" | "medium" | "high";
    requestedTier?: "DEFAULT";
    actualTier?: "DEFAULT" | "FALLBACK";
    requestedModel?: string;
    routingReason?: "DEFAULT_STANDARD";
  }>;
  readonly external?: boolean;
  readonly externalImageAllowed?: boolean;
  readonly name?: string;
}
import type { ModelRoutingDecision, ModelTier, RoutingReason } from "./routing";
