import "server-only";
import { aiConfig } from "../application/config";
const MAX_RESPONSE_BYTES = 2_000_000;

export class ProviderTransportError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

async function requestProvider(
  base: string | undefined,
  key: string | undefined,
  path: string,
  body: unknown,
  signal?: AbortSignal,
  authHeaders?: Record<string, string>
) {
  if (!base || !key) throw new ProviderTransportError("PROVIDER_NOT_CONFIGURED");
  const url = new URL(base);
  if (url.username || url.password || url.search || url.hash)
    throw new ProviderTransportError("INVALID_PROVIDER_ENDPOINT");
  if (
    url.protocol !== "https:" &&
    !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))
  )
    throw new ProviderTransportError("PROVIDER_TLS_REQUIRED");
  try {
    const response = await fetch(base.replace(/\/$/, "") + path, {
      method: "POST",
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        ...(authHeaders ?? { Authorization: `Bearer ${key}` })
      },
      body: JSON.stringify(body),
      signal: AbortSignal.any([
        AbortSignal.timeout(aiConfig().timeoutMs),
        ...(signal ? [signal] : [])
      ])
    });
    if (!response.ok) {
      await response.body?.cancel();
      if (response.status === 401 || response.status === 403)
        throw new ProviderTransportError("PROVIDER_AUTH_FAILED");
      if (response.status === 408 || response.status === 504)
        throw new ProviderTransportError("PROVIDER_TIMEOUT");
      if (response.status === 429) throw new ProviderTransportError("PROVIDER_RATE_LIMITED");
      // 402: the provider account is out of credit/quota (e.g. stali "balance_depleted"). Not retryable.
      if (response.status === 402) throw new ProviderTransportError("PROVIDER_BALANCE_DEPLETED");
      if (response.status >= 500) throw new ProviderTransportError("PROVIDER_UNAVAILABLE");
      throw new ProviderTransportError("PROVIDER_REQUEST_FAILED");
    }
    return response;
  } catch (error) {
    if (error instanceof ProviderTransportError) throw error;
    if (error instanceof DOMException && ["AbortError", "TimeoutError"].includes(error.name))
      throw new ProviderTransportError("PROVIDER_TIMEOUT");
    if (error instanceof TypeError) throw new ProviderTransportError("PROVIDER_NETWORK_FAILED");
    throw new ProviderTransportError("PROVIDER_REQUEST_FAILED");
  }
}

export async function providerRequest(
  kind: "AI" | "EMBEDDING",
  path: string,
  body: unknown,
  signal?: AbortSignal
) {
  const base = process.env[kind + "_BASE_URL"];
  const key = process.env[kind + "_API_KEY"];
  return requestProvider(base, key, path, body, signal);
}

export async function openAiRequest(path: string, body: unknown, signal?: AbortSignal) {
  if (process.env.LIVE_AI_ENABLED !== "true") throw new ProviderTransportError("LIVE_AI_DISABLED");
  return requestProvider(
    process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
    process.env.OPENAI_API_KEY,
    path,
    body,
    signal
  );
}

export async function geminiRequest(path: string, body: unknown, signal?: AbortSignal) {
  if (process.env.LIVE_AI_ENABLED !== "true") throw new ProviderTransportError("LIVE_AI_DISABLED");
  const key = process.env.GEMINI_API_KEY;
  return requestProvider(
    process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta",
    key,
    path,
    body,
    signal,
    key ? { "x-goog-api-key": key } : undefined
  );
}
export async function readBounded(response: Response) {
  if (!response.body) throw new Error("PROVIDER_EMPTY_RESPONSE");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      bytes += item.value.byteLength;
      if (bytes > MAX_RESPONSE_BYTES) throw new Error("PROVIDER_RESPONSE_TOO_LARGE");
      text += decoder.decode(item.value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    await reader.cancel();
  }
}
/** SSE tokens stay server-side; only counts cross the client stream before final validation. */
export async function readCompletionStream(
  response: Response,
  onProgress?: (characters: number, text?: string) => void
) {
  if (!response.body) throw new Error("PROVIDER_EMPTY_RESPONSE");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let bytes = 0;
  let finished = false;
  let done = false;
  let usage: { prompt_tokens: number; completion_tokens: number } | undefined;
  function event(block: string) {
    const data = block
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart())
      .join("\n");
    if (!data) return;
    if (data === "[DONE]") {
      done = true;
      return;
    }
    const item = JSON.parse(data);
    if (item.error) throw new Error("PROVIDER_STREAM_ERROR");
    if (
      item.usage &&
      Number.isInteger(item.usage.prompt_tokens) &&
      Number.isInteger(item.usage.completion_tokens)
    )
      usage = item.usage;
    const choice = item.choices?.[0];
    if (choice?.finish_reason === "stop") finished = true;
    if (choice?.finish_reason && choice.finish_reason !== "stop")
      throw new Error("PROVIDER_INCOMPLETE_RESPONSE");
    if (typeof choice?.delta?.content === "string") {
      text += choice.delta.content;
      onProgress?.(text.length, text);
    }
  }
  try {
    while (!done) {
      let item: Awaited<ReturnType<typeof reader.read>>;
      try {
        item = await reader.read();
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") throw error;
        throw new ProviderTransportError("PROVIDER_STREAM_TRUNCATED");
      }
      if (item.done) break;
      bytes += item.value.byteLength;
      if (bytes > MAX_RESPONSE_BYTES) throw new Error("PROVIDER_RESPONSE_TOO_LARGE");
      buffer += decoder.decode(item.value, { stream: true }).replace(/\r/g, "");
      let end: number;
      while ((end = buffer.indexOf("\n\n")) >= 0) {
        event(buffer.slice(0, end));
        buffer = buffer.slice(end + 2);
      }
    }
    // Closed before a stop/[DONE]: a dropped connection rather than a model decision, so callers may retry.
    if (!done || !finished) throw new ProviderTransportError("PROVIDER_STREAM_TRUNCATED");
    if (!text) throw new Error("PROVIDER_INCOMPLETE_RESPONSE");
    return { text, usage };
  } finally {
    await reader.cancel();
  }
}

/** Responses API deltas stay server-side; only character counts cross the application stream. */
export async function readResponsesStream(
  response: Response,
  onProgress?: (characters: number, text?: string) => void
) {
  if (!response.body) throw new Error("PROVIDER_EMPTY_RESPONSE");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let bytes = 0;
  let completed = false;
  let usage: { prompt_tokens: number; completion_tokens: number } | undefined;
  function event(block: string) {
    const data = block
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart())
      .join("\n");
    if (!data || data === "[DONE]") return;
    const item = JSON.parse(data) as Record<string, unknown>;
    const type = item.type;
    if (type === "error" || type === "response.failed" || type === "response.incomplete")
      throw new Error("PROVIDER_STREAM_ERROR");
    if (type === "response.output_text.delta") {
      if (typeof item.delta !== "string") throw new Error("PROVIDER_STREAM_ERROR");
      text += item.delta;
      onProgress?.(text.length, text);
    }
    if (type === "response.completed") {
      const completedResponse = item.response as
        | {
            status?: string;
            usage?: { input_tokens?: number; output_tokens?: number };
          }
        | undefined;
      if (completedResponse?.status && completedResponse.status !== "completed")
        throw new Error("PROVIDER_INCOMPLETE_RESPONSE");
      if (
        Number.isInteger(completedResponse?.usage?.input_tokens) &&
        Number.isInteger(completedResponse?.usage?.output_tokens)
      )
        usage = {
          prompt_tokens: completedResponse!.usage!.input_tokens!,
          completion_tokens: completedResponse!.usage!.output_tokens!
        };
      completed = true;
    }
  }
  try {
    while (!completed) {
      const item = await reader.read();
      if (item.done) break;
      bytes += item.value.byteLength;
      if (bytes > MAX_RESPONSE_BYTES) throw new Error("PROVIDER_RESPONSE_TOO_LARGE");
      buffer += decoder.decode(item.value, { stream: true }).replace(/\r/g, "");
      let end: number;
      while ((end = buffer.indexOf("\n\n")) >= 0) {
        event(buffer.slice(0, end));
        buffer = buffer.slice(end + 2);
      }
    }
    if (!completed || !text) throw new Error("PROVIDER_INCOMPLETE_RESPONSE");
    return { text, usage };
  } finally {
    await reader.cancel();
  }
}

/** Gemini SSE deltas stay server-side until the complete JSON answer is locally validated. */
export async function readGeminiStream(
  response: Response,
  onProgress?: (characters: number, text?: string) => void
) {
  if (!response.body) throw new Error("PROVIDER_EMPTY_RESPONSE");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let bytes = 0;
  let finished = false;
  let usage: { prompt_tokens: number; completion_tokens: number } | undefined;
  let modelVersion: string | undefined;
  function event(block: string) {
    const data = block
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart())
      .join("\n");
    if (!data) return;
    const item = JSON.parse(data) as {
      candidates?: Array<{
        finishReason?: string;
        content?: { parts?: Array<{ text?: string; thought?: boolean }> };
      }>;
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      modelVersion?: string;
      promptFeedback?: { blockReason?: string };
    };
    if (item.promptFeedback?.blockReason) throw new Error("PROVIDER_SAFETY_BLOCKED");
    modelVersion = item.modelVersion ?? modelVersion;
    if (
      Number.isInteger(item.usageMetadata?.promptTokenCount) &&
      Number.isInteger(item.usageMetadata?.candidatesTokenCount)
    )
      usage = {
        prompt_tokens: item.usageMetadata!.promptTokenCount!,
        completion_tokens: item.usageMetadata!.candidatesTokenCount!
      };
    const candidate = item.candidates?.[0];
    if (candidate?.finishReason === "STOP") finished = true;
    if (candidate?.finishReason && candidate.finishReason !== "STOP")
      throw new Error("PROVIDER_INCOMPLETE_RESPONSE");
    const delta = (candidate?.content?.parts ?? [])
      .filter((part) => part.thought !== true)
      .map((part) => part.text ?? "")
      .join("");
    if (delta) {
      text += delta;
      onProgress?.(text.length, text);
    }
  }
  try {
    while (!finished) {
      let item: Awaited<ReturnType<typeof reader.read>>;
      try {
        item = await reader.read();
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") throw error;
        throw new ProviderTransportError("PROVIDER_STREAM_TRUNCATED");
      }
      if (item.done) break;
      bytes += item.value.byteLength;
      if (bytes > MAX_RESPONSE_BYTES) throw new Error("PROVIDER_RESPONSE_TOO_LARGE");
      buffer += decoder.decode(item.value, { stream: true }).replace(/\r/g, "");
      let end: number;
      while ((end = buffer.indexOf("\n\n")) >= 0) {
        event(buffer.slice(0, end));
        buffer = buffer.slice(end + 2);
      }
    }
    // The connection closed before Gemini sent a finish reason: a dropped stream (seen under provider load),
    // not a model decision, so callers may retry it.
    if (!finished) throw new ProviderTransportError("PROVIDER_STREAM_TRUNCATED");
    if (!text) throw new Error("PROVIDER_INCOMPLETE_RESPONSE");
    return { text, usage, modelVersion };
  } finally {
    await reader.cancel();
  }
}
export async function withCancellation<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  signal.throwIfAborted();
  let abort: () => void = () => {};
  const cancelled = new Promise<never>((_resolve, reject) => {
    abort = () => reject(new Error("REQUEST_CANCELLED"));
    signal.addEventListener("abort", abort, { once: true });
  });
  try {
    return await Promise.race([work, cancelled]);
  } finally {
    signal.removeEventListener("abort", abort);
  }
}
