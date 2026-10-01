// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  geminiRequest,
  openAiRequest,
  readCompletionStream,
  readGeminiStream,
  readResponsesStream,
  withCancellation
} from "./transport";

function streamResponse(parts: string[]) {
  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream({
      start(controller) {
        for (const part of parts) controller.enqueue(encoder.encode(part));
        controller.close();
      }
    }),
    { headers: { "content-type": "text/event-stream" } }
  );
}

describe("provider transport", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_BASE_URL;
    delete process.env.LIVE_AI_ENABLED;
    delete process.env.GEMINI_API_KEY;
  });
  it("assembles a completed SSE response while exposing progress counts only", async () => {
    const progress = vi.fn();
    const response = streamResponse([
      'data: {"choices":[{"delta":{"content":"{\\""}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"}"},"finish_reason":"stop"}],"usage":{"prompt_tokens":4,"completion_tokens":2}}\n\n',
      "data: [DONE]\n\n"
    ]);

    await expect(readCompletionStream(response, progress)).resolves.toEqual({
      text: '{"}',
      usage: { prompt_tokens: 4, completion_tokens: 2 }
    });
    expect(progress.mock.calls.map(([characters]) => characters)).toEqual([2, 3]);
  });

  it("rejects an interrupted provider stream instead of trusting partial output", async () => {
    const response = streamResponse(['data: {"choices":[{"delta":{"content":"partial"}}]}\n\n']);
    await expect(readCompletionStream(response)).rejects.toThrow("PROVIDER_INCOMPLETE_RESPONSE");
  });

  it("assembles typed Responses API SSE events and captures usage", async () => {
    const progress = vi.fn();
    const response = streamResponse([
      'event: response.output_text.delta\ndata: {"type":"response.output_text.delta","delta":"{\\""}\n\n',
      'data: {"type":"response.output_text.delta","delta":"}"}\n\n',
      'data: {"type":"response.completed","response":{"status":"completed","usage":{"input_tokens":7,"output_tokens":3}}}\n\n'
    ]);
    await expect(readResponsesStream(response, progress)).resolves.toEqual({
      text: '{"}',
      usage: { prompt_tokens: 7, completion_tokens: 3 }
    });
    expect(progress.mock.calls.map(([characters]) => characters)).toEqual([2, 3]);
  });

  it("rejects an incomplete Responses API stream", async () => {
    const response = streamResponse([
      'data: {"type":"response.output_text.delta","delta":"partial"}\n\n'
    ]);
    await expect(readResponsesStream(response)).rejects.toThrow("PROVIDER_INCOMPLETE_RESPONSE");
  });

  it("fails closed when live OpenAI mode or its key is missing", async () => {
    process.env.LIVE_AI_ENABLED = "false";
    await expect(openAiRequest("/responses", {})).rejects.toThrow("LIVE_AI_DISABLED");
    process.env.LIVE_AI_ENABLED = "true";
    await expect(openAiRequest("/responses", {})).rejects.toThrow("PROVIDER_NOT_CONFIGURED");
  });

  it.each([
    [401, "PROVIDER_AUTH_FAILED"],
    [429, "PROVIDER_RATE_LIMITED"],
    [500, "PROVIDER_UNAVAILABLE"]
  ])("maps OpenAI HTTP %s to a non-disclosing error", async (status, code) => {
    process.env.LIVE_AI_ENABLED = "true";
    process.env.OPENAI_API_KEY = "synthetic-test-key";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status })));
    await expect(openAiRequest("/responses", {})).rejects.toThrow(code);
  });

  it("maps a provider timeout without exposing request details", async () => {
    process.env.LIVE_AI_ENABLED = "true";
    process.env.OPENAI_API_KEY = "synthetic-test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new DOMException("synthetic timeout", "TimeoutError"))
    );
    await expect(openAiRequest("/responses", {})).rejects.toThrow("PROVIDER_TIMEOUT");
  });

  it("assembles Gemini SSE and excludes thought parts from returned text", async () => {
    const progress = vi.fn();
    const response = streamResponse([
      'data: {"candidates":[{"content":{"parts":[{"text":"hidden","thought":true},{"text":"{\\\""}]}}],"modelVersion":"gemini-3.8-flash"}\n\n',
      'data: {"candidates":[{"finishReason":"STOP","content":{"parts":[{"text":"}"}]}}],"usageMetadata":{"promptTokenCount":9,"candidatesTokenCount":3}}\n\n'
    ]);
    await expect(readGeminiStream(response, progress)).resolves.toEqual({
      text: '{"}',
      usage: { prompt_tokens: 9, completion_tokens: 3 },
      modelVersion: "gemini-3.8-flash"
    });
    expect(progress.mock.calls.map(([characters]) => characters)).toEqual([2, 3]);
  });

  it("uses Gemini header authentication and maps network failures safely", async () => {
    process.env.LIVE_AI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "synthetic-test-key";
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("synthetic network failure"));
    vi.stubGlobal("fetch", fetchMock);
    await expect(geminiRequest("/models/test:generateContent", {})).rejects.toThrow(
      "PROVIDER_NETWORK_FAILED"
    );
    expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({
      "x-goog-api-key": "synthetic-test-key"
    });
  });

  it("stops waiting for provider work when the request is cancelled", async () => {
    const controller = new AbortController();
    const work = new Promise<string>(() => undefined);
    const result = withCancellation(work, controller.signal);
    controller.abort();
    await expect(result).rejects.toThrow("REQUEST_CANCELLED");
  });
});
