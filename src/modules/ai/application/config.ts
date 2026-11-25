import { z } from "zod";
export function aiConfig() {
  const config = z
    .object({
      provider: z
        .enum(["fake", "compatible", "compatible-internal", "openai", "gemini"])
        .default("fake"),
      liveEnabled: z
        .enum(["true", "false"])
        .default("false")
        .transform((v) => v === "true"),
      streaming: z
        .enum(["true", "false"])
        .default("true")
        .transform((v) => v === "true"),
      vision: z
        .enum(["true", "false"])
        .default("false")
        .transform((v) => v === "true"),
      embeddingProvider: z
        .enum(["fake", "compatible", "openai", "gemini", "local"])
        .default("fake"),
      model: z.string().default("deterministic-grounded-v1"),
      defaultModel: z.string().optional(),
      premiumModel: z.string().optional(),
      fallbackModel: z.string().optional(),
      embeddingModel: z.string().default("deterministic-hash-v1"),
      embeddingDimension: z.coerce.number().int().positive().default(1536),
      thinkingLevel: z.enum(["low", "medium", "high"]).default("medium"),
      defaultThinkingLevel: z.enum(["low", "medium", "high"]).optional(),
      premiumThinkingLevel: z.enum(["low", "medium", "high"]).optional(),
      reasoningEffort: z.enum(["none", "low", "medium", "high", "xhigh", "max"]).default("medium"),
      temperature: z.coerce.number().min(0).max(1).default(0),
      maxTokens: z.coerce.number().int().min(256).max(8192).default(2048),
      candidates: z.coerce.number().int().min(1).max(100).default(30),
      contextChunks: z.coerce.number().int().min(1).max(12).default(6),
      contextCharacters: z.coerce.number().int().min(1000).max(32000).default(12000),
      timeoutMs: z.coerce.number().int().min(1000).max(120000).default(45000),
      chatRate: z.coerce.number().int().min(1).max(1000).default(20),
      attachmentRate: z.coerce.number().int().min(1).max(100).default(10),
      embeddingRate: z.coerce.number().int().min(1).max(1000).default(60),
      // Waits (ms) before each same-model retry of a transient provider failure (503, timeout, cut stream).
      retryDelaysMs: z
        .string()
        .default("1000,3000")
        .transform((v) =>
          v
            .split(",")
            .map((part) => Number(part.trim()))
            .filter((n) => Number.isInteger(n) && n >= 0 && n <= 30_000)
            .slice(0, 4)
        )
    })
    .parse({
      provider: process.env.AI_PROVIDER,
      liveEnabled: process.env.LIVE_AI_ENABLED,
      streaming: process.env.AI_STREAMING,
      vision: process.env.AI_VISION_ENABLED,
      embeddingProvider: process.env.EMBEDDING_PROVIDER,
      model: process.env.AI_MODEL,
      defaultModel: process.env.AI_DEFAULT_MODEL,
      premiumModel: process.env.AI_PREMIUM_MODEL,
      fallbackModel: process.env.AI_FALLBACK_MODEL,
      embeddingModel: process.env.EMBEDDING_MODEL,
      embeddingDimension: process.env.EMBEDDING_DIMENSION,
      thinkingLevel: process.env.AI_THINKING_LEVEL,
      defaultThinkingLevel: process.env.AI_DEFAULT_THINKING_LEVEL,
      premiumThinkingLevel: process.env.AI_PREMIUM_THINKING_LEVEL,
      reasoningEffort: process.env.AI_REASONING_EFFORT,
      temperature: process.env.AI_TEMPERATURE,
      maxTokens: process.env.AI_MAX_OUTPUT_TOKENS,
      candidates: process.env.RETRIEVAL_CANDIDATES,
      contextChunks: process.env.RETRIEVAL_CONTEXT_CHUNKS,
      contextCharacters: process.env.RETRIEVAL_CONTEXT_CHARACTERS,
      timeoutMs: process.env.AI_TIMEOUT_MS,
      chatRate: process.env.AI_CHAT_RATE,
      attachmentRate: process.env.AI_ATTACHMENT_RATE,
      embeddingRate: process.env.AI_EMBEDDING_RATE,
      retryDelaysMs: process.env.AI_RETRY_DELAYS_MS
    });
  const tieredExplicit = Boolean(
    process.env.AI_DEFAULT_MODEL ||
    process.env.AI_DEFAULT_THINKING_LEVEL ||
    process.env.AI_PREMIUM_MODEL ||
    process.env.AI_PREMIUM_THINKING_LEVEL
  );
  const legacyExplicit = Boolean(
    process.env.AI_MODEL || process.env.AI_THINKING_LEVEL || process.env.AI_FALLBACK_MODEL
  );
  const geminiTiered = tieredExplicit || !legacyExplicit;
  const defaultModel =
    config.defaultModel ??
    (geminiTiered ? "gemini-3.5-flash-lite" : process.env.AI_MODEL || "gemini-3.8-flash");
  const premiumModel =
    config.premiumModel ??
    (geminiTiered ? "gemini-3.8-flash" : process.env.AI_MODEL || "gemini-3.8-flash");
  const fallbackModel =
    config.fallbackModel ?? (geminiTiered ? "gemini-3.1-flash-lite" : "gemini-3.7-flash");
  const defaultThinkingLevel =
    config.defaultThinkingLevel ?? (geminiTiered ? "medium" : config.thinkingLevel);
  const premiumThinkingLevel =
    config.premiumThinkingLevel ?? (geminiTiered ? "high" : config.thinkingLevel);
  if (config.provider === "gemini") {
    if (geminiTiered) {
      if (defaultModel !== "gemini-3.5-flash-lite") throw new Error("GEMINI_DEFAULT_MODEL_INVALID");
      if (defaultThinkingLevel !== "medium")
        throw new Error("GEMINI_DEFAULT_THINKING_LEVEL_INVALID");
      if (premiumModel !== "gemini-3.8-flash") throw new Error("GEMINI_PREMIUM_MODEL_INVALID");
      if (premiumThinkingLevel !== "high") throw new Error("GEMINI_PREMIUM_THINKING_LEVEL_INVALID");
      if (fallbackModel !== "gemini-3.1-flash-lite")
        throw new Error("GEMINI_FALLBACK_MODEL_INVALID");
    } else {
      if (defaultModel !== "gemini-3.8-flash") throw new Error("GEMINI_PRIMARY_MODEL_INVALID");
      if (fallbackModel !== "gemini-3.7-flash") throw new Error("GEMINI_FALLBACK_MODEL_INVALID");
    }
  }
  if (config.embeddingProvider === "gemini") {
    if (config.embeddingModel !== "gemini-embedding-2")
      throw new Error("GEMINI_EMBEDDING_MODEL_INVALID");
    if (config.embeddingDimension !== 1536) throw new Error("GEMINI_EMBEDDING_DIMENSION_INVALID");
  }
  return {
    ...config,
    model: config.provider === "gemini" ? defaultModel : config.model,
    thinkingLevel: config.provider === "gemini" ? defaultThinkingLevel : config.thinkingLevel,
    defaultModel,
    defaultThinkingLevel,
    premiumModel,
    premiumThinkingLevel,
    fallbackModel,
    geminiTiered
  };
}
