// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { insufficient } from "@/modules/rag/application/answer";
import { routeModel } from "@/modules/ai/application/routing";
import {
  GeminiEmbeddingProvider,
  GeminiLlmProvider,
  isGeminiFallbackEligible,
  providers
} from "./providers";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" }
  });
}

function generation(text: string, modelVersion = "gemini-3.8-flash") {
  return {
    candidates: [{ finishReason: "STOP", content: { parts: [{ text }] } }],
    usageMetadata: { promptTokenCount: 11, candidatesTokenCount: 7 },
    modelVersion
  };
}

describe("Gemini providers", () => {
  beforeEach(() => {
    for (const key of [
      "AI_DEFAULT_MODEL",
      "AI_DEFAULT_THINKING_LEVEL",
      "AI_PREMIUM_MODEL",
      "AI_PREMIUM_THINKING_LEVEL"
    ])
      delete process.env[key];
    process.env.LIVE_AI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "synthetic-test-key";
    process.env.AI_PROVIDER = "gemini";
    process.env.AI_MODEL = "gemini-3.8-flash";
    process.env.AI_FALLBACK_MODEL = "gemini-3.7-flash";
    process.env.AI_THINKING_LEVEL = "high";
    process.env.AI_STREAMING = "false";
    process.env.AI_RETRY_DELAYS_MS = "0,0";
    process.env.AI_VISION_ENABLED = "true";
    process.env.EMBEDDING_PROVIDER = "gemini";
    process.env.EMBEDDING_MODEL = "gemini-embedding-2";
    process.env.EMBEDDING_DIMENSION = "1536";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    for (const key of [
      "LIVE_AI_ENABLED",
      "GEMINI_API_KEY",
      "AI_PROVIDER",
      "AI_MODEL",
      "AI_DEFAULT_MODEL",
      "AI_DEFAULT_THINKING_LEVEL",
      "AI_PREMIUM_MODEL",
      "AI_PREMIUM_THINKING_LEVEL",
      "AI_FALLBACK_MODEL",
      "AI_THINKING_LEVEL",
      "AI_STREAMING",
      "AI_RETRY_DELAYS_MS",
      "AI_VISION_ENABLED",
      "EMBEDDING_PROVIDER",
      "EMBEDDING_MODEL",
      "EMBEDDING_DIMENSION"
    ])
      delete process.env[key];
  });

  it("requests HIGH thinking, disables thought output, and validates structured JSON", async () => {
    const answer = insufficient(true);
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(generation(JSON.stringify(answer))));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new GeminiLlmProvider().complete({
      messages: [
        { role: "system", content: "Synthetic system instruction" },
        { role: "user", content: "Synthetic question" }
      ]
    });
    expect(JSON.parse(result.text)).toEqual(answer);
    expect(result).toMatchObject({
      model: "gemini-3.8-flash",
      fallbackUsed: false,
      thinkingLevel: "high",
      usage: { prompt_tokens: 11, completion_tokens: 7 }
    });
    const request = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(request.generationConfig).toMatchObject({
      thinkingConfig: { thinkingLevel: "HIGH", includeThoughts: false },
      responseMimeType: "application/json"
    });
    expect(request.generationConfig.responseJsonSchema).toMatchObject({
      type: "object",
      properties: { issueIdentified: { type: "string" } }
    });
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      "/models/gemini-3.8-flash:generateContent"
    );
    expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({
      "x-goog-api-key": "synthetic-test-key"
    });
  });

  it("falls back only after an eligible primary rate limit", async () => {
    const answer = insufficient(true);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(jsonResponse(generation(JSON.stringify(answer), "gemini-3.7-flash")));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new GeminiLlmProvider().complete({
      messages: [{ role: "user", content: "Synthetic question" }]
    });
    expect(result).toMatchObject({ model: "gemini-3.7-flash", fallbackUsed: true });
    expect(String(fetchMock.mock.calls[0][0])).toContain("gemini-3.8-flash");
    expect(String(fetchMock.mock.calls[1][0])).toContain("gemini-3.7-flash");
  });

  it("retries a transient primary unavailability once before considering fallback", async () => {
    const answer = insufficient(true);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(jsonResponse(generation(JSON.stringify(answer))));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new GeminiLlmProvider().complete({
      messages: [{ role: "user", content: "Synthetic question" }]
    });
    expect(result.fallbackUsed).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls.every(([url]) => String(url).includes("gemini-3.8-flash"))).toBe(
      true
    );
  });

  it("does not fall back on authentication failures", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      new GeminiLlmProvider().complete({
        messages: [{ role: "user", content: "Synthetic question" }]
      })
    ).rejects.toThrow("PROVIDER_AUTH_FAILED");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    "AUTHORIZATION_DENIED",
    "EXTERNAL_AI_BLOCKED",
    "PII_SECURITY_VIOLATION",
    "PROMPT_INJECTION",
    "INVALID_CITATION",
    "PROVIDER_STRUCTURED_OUTPUT_INVALID"
  ])("never treats security or validation error %s as fallback eligible", (code) => {
    expect(isGeminiFallbackEligible(new Error(code))).toBe(false);
  });

  it("allows one same-model repair but never fallback for malformed structured output", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(generation("{}")));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      new GeminiLlmProvider().complete({
        messages: [{ role: "user", content: "Synthetic question" }]
      })
    ).rejects.toThrow("PROVIDER_STRUCTURED_OUTPUT_INVALID");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls.every(([url]) => String(url).includes("gemini-3.8-flash"))).toBe(
      true
    );
  });

  it("requests and validates exactly 1536 Gemini embedding dimensions with task prefixes", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        embedding: { values: [1, ...Array<number>(1535).fill(0)] },
        usageMetadata: { promptTokenCount: 4 }
      })
    );
    vi.stubGlobal("fetch", fetchMock);
    const result = await new GeminiEmbeddingProvider().embed(["synthetic text"], undefined, {
      purpose: "document",
      title: "Synthetic title"
    });
    expect(result).toMatchObject({ model: "gemini-embedding-2", tokens: 4 });
    expect(result.vectors[0]).toHaveLength(1536);
    const request = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(request.outputDimensionality).toBe(1536);
    expect(request.content.parts[0].text).toBe("title: Synthetic title | text: synthetic text");
  });

  it("fails closed on an incompatible embedding dimension", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(jsonResponse({ embedding: { values: Array<number>(1535).fill(1) } }))
    );
    await expect(new GeminiEmbeddingProvider().embed(["synthetic text"])).rejects.toThrow(
      "EMBEDDING_DIMENSION_OR_VALUE"
    );
  });

  it("selects Gemini only behind the explicit live gate", () => {
    expect(providers().llm).toBeInstanceOf(GeminiLlmProvider);
    expect(providers().embedding).toBeInstanceOf(GeminiEmbeddingProvider);
    process.env.LIVE_AI_ENABLED = "false";
    expect(() => providers()).toThrow("LIVE_AI_DISABLED");
  });

  it("uses the tiered DEFAULT model with MEDIUM thinking for ordinary work", async () => {
    process.env.AI_DEFAULT_MODEL = "gemini-3.5-flash-lite";
    process.env.AI_DEFAULT_THINKING_LEVEL = "medium";
    process.env.AI_PREMIUM_MODEL = "gemini-3.8-flash";
    process.env.AI_PREMIUM_THINKING_LEVEL = "high";
    process.env.AI_FALLBACK_MODEL = "gemini-3.1-flash-lite";
    const answer = insufficient(true);
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(generation(JSON.stringify(answer), "gemini-3.5-flash-lite")));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new GeminiLlmProvider().complete({
      messages: [{ role: "user", content: "A very long ordinary synthetic request ".repeat(500) }],
      routing: routeModel({
        materialConflict: false,
        sourceCount: 2,
        distinctDocumentCount: 2,
        queryLength: 20_000
      })
    });
    expect(result).toMatchObject({
      requestedTier: "DEFAULT",
      actualTier: "DEFAULT",
      requestedModel: "gemini-3.5-flash-lite",
      model: "gemini-3.5-flash-lite",
      thinkingLevel: "medium",
      routingReason: "DEFAULT_STANDARD",
      fallbackUsed: false
    });
    expect(String(fetchMock.mock.calls[0][0])).toContain("gemini-3.5-flash-lite");
    expect(String(fetchMock.mock.calls[0][0])).not.toContain("gemini-3.8-flash");
    const request = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(request.generationConfig.thinkingConfig.thinkingLevel).toBe("MEDIUM");
  });

  it("uses PREMIUM once for a material conflict without fallback or retry", async () => {
    process.env.AI_DEFAULT_MODEL = "gemini-3.5-flash-lite";
    process.env.AI_DEFAULT_THINKING_LEVEL = "medium";
    process.env.AI_PREMIUM_MODEL = "gemini-3.8-flash";
    process.env.AI_PREMIUM_THINKING_LEVEL = "high";
    process.env.AI_FALLBACK_MODEL = "gemini-3.1-flash-lite";
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      new GeminiLlmProvider().complete({
        messages: [{ role: "user", content: "Synthetic conflicting controls" }],
        routing: routeModel({
          materialConflict: true,
          sourceCount: 2,
          distinctDocumentCount: 2
        })
      })
    ).rejects.toThrow("PROVIDER_UNAVAILABLE");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("gemini-3.8-flash");
  });

  it("falls back from DEFAULT only for an eligible transport failure", async () => {
    process.env.AI_DEFAULT_MODEL = "gemini-3.5-flash-lite";
    process.env.AI_DEFAULT_THINKING_LEVEL = "medium";
    process.env.AI_PREMIUM_MODEL = "gemini-3.8-flash";
    process.env.AI_PREMIUM_THINKING_LEVEL = "high";
    process.env.AI_FALLBACK_MODEL = "gemini-3.1-flash-lite";
    const answer = insufficient(true);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(
        jsonResponse(generation(JSON.stringify(answer), "gemini-3.1-flash-lite"))
      );
    vi.stubGlobal("fetch", fetchMock);
    const result = await new GeminiLlmProvider().complete({
      messages: [{ role: "user", content: "Synthetic ordinary request" }]
    });
    expect(result).toMatchObject({
      requestedTier: "DEFAULT",
      actualTier: "FALLBACK",
      requestedModel: "gemini-3.5-flash-lite",
      model: "gemini-3.1-flash-lite",
      thinkingLevel: "medium",
      fallbackUsed: true
    });
    expect(String(fetchMock.mock.calls[0][0])).toContain("gemini-3.5-flash-lite");
    expect(String(fetchMock.mock.calls[1][0])).toContain("gemini-3.1-flash-lite");
  });

  it("keeps retrying the DEFAULT model through a short overload spike before falling back", async () => {
    process.env.AI_DEFAULT_MODEL = "gemini-3.5-flash-lite";
    process.env.AI_DEFAULT_THINKING_LEVEL = "medium";
    process.env.AI_PREMIUM_MODEL = "gemini-3.8-flash";
    process.env.AI_PREMIUM_THINKING_LEVEL = "high";
    process.env.AI_FALLBACK_MODEL = "gemini-3.1-flash-lite";
    const answer = insufficient(true);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(
        jsonResponse(generation(JSON.stringify(answer), "gemini-3.5-flash-lite"))
      );
    vi.stubGlobal("fetch", fetchMock);
    const result = await new GeminiLlmProvider().complete({
      messages: [{ role: "user", content: "Synthetic ordinary request" }]
    });
    expect(result).toMatchObject({ actualTier: "DEFAULT", fallbackUsed: false });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(
      fetchMock.mock.calls.every(([url]) => String(url).includes("gemini-3.5-flash-lite"))
    ).toBe(true);
  });

  it("retries a dropped stream without streaming", async () => {
    process.env.AI_STREAMING = "true";
    const answer = insufficient(true);
    // SSE that sends a partial chunk and closes without a finish reason.
    const partialChunk = { candidates: [{ content: { parts: [{ text: '{"issue' }] } }] };
    const truncated = new Response(`data: ${JSON.stringify(partialChunk)}\n\n`, {
      status: 200,
      headers: { "content-type": "text/event-stream" }
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(truncated)
      .mockResolvedValueOnce(jsonResponse(generation(JSON.stringify(answer))));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new GeminiLlmProvider().complete({
      messages: [{ role: "user", content: "Synthetic question" }]
    });
    expect(result.fallbackUsed).toBe(false);
    expect(String(fetchMock.mock.calls[0][0])).toContain(":streamGenerateContent");
    expect(String(fetchMock.mock.calls[1][0])).toContain(":generateContent");
    expect(String(fetchMock.mock.calls[1][0])).not.toContain("stream");
  });

  it("gives up after bounded retries on both models during a sustained outage", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      new GeminiLlmProvider().complete({
        messages: [{ role: "user", content: "Synthetic question" }]
      })
    ).rejects.toThrow("PROVIDER_UNAVAILABLE");
    // 3 attempts on the primary model, then 3 on the fallback model.
    expect(fetchMock).toHaveBeenCalledTimes(6);
    expect(String(fetchMock.mock.calls[5][0])).toContain("gemini-3.7-flash");
  });
});
