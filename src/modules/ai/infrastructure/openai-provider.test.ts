// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { insufficient } from "@/modules/rag/application/answer";
import { OpenAiEmbeddingProvider, OpenAiLlmProvider, providers } from "./providers";

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" }
  });
}

function responseOutput(text: string, inputTokens = 20, outputTokens = 10) {
  return {
    status: "completed",
    output: [
      {
        type: "message",
        status: "completed",
        content: [{ type: "output_text", text }]
      }
    ],
    usage: { input_tokens: inputTokens, output_tokens: outputTokens }
  };
}

describe("OpenAI providers", () => {
  beforeEach(() => {
    process.env.LIVE_AI_ENABLED = "true";
    process.env.OPENAI_API_KEY = "synthetic-test-key";
    process.env.AI_PROVIDER = "openai";
    process.env.AI_MODEL = "gpt-6-sol";
    process.env.AI_REASONING_EFFORT = "medium";
    process.env.AI_STREAMING = "false";
    process.env.AI_VISION_ENABLED = "true";
    process.env.EMBEDDING_PROVIDER = "openai";
    process.env.EMBEDDING_MODEL = "text-embedding-3-small";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    for (const key of [
      "LIVE_AI_ENABLED",
      "OPENAI_API_KEY",
      "AI_PROVIDER",
      "AI_MODEL",
      "AI_REASONING_EFFORT",
      "AI_STREAMING",
      "AI_VISION_ENABLED",
      "EMBEDDING_PROVIDER",
      "EMBEDDING_MODEL"
    ])
      delete process.env[key];
  });

  it("requests and validates exactly 1536 OpenAI embedding dimensions", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        data: [{ index: 0, embedding: [1, ...Array<number>(1535).fill(0)] }],
        usage: { total_tokens: 4 }
      })
    );
    vi.stubGlobal("fetch", fetchMock);
    const result = await new OpenAiEmbeddingProvider().embed(["synthetic text"]);
    expect(result.vectors[0]).toHaveLength(1536);
    expect(result.tokens).toBe(4);
    const request = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(request).toMatchObject({
      model: "text-embedding-3-small",
      dimensions: 1536,
      encoding_format: "float"
    });
  });

  it("fails closed rather than truncating or padding an embedding", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ data: [{ index: 0, embedding: Array<number>(1535).fill(1) }] })
        )
    );
    await expect(new OpenAiEmbeddingProvider().embed(["synthetic text"])).rejects.toThrow(
      "EMBEDDING_DIMENSION_OR_VALUE"
    );
  });

  it("uses the Responses API with medium reasoning, stateless storage and Structured Outputs", async () => {
    const answer = insufficient(true);
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(responseOutput(JSON.stringify(answer))));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new OpenAiLlmProvider().complete({
      messages: [
        { role: "system", content: "Synthetic system instruction" },
        { role: "user", content: "Synthetic question" }
      ]
    });
    expect(JSON.parse(result.text)).toEqual(answer);
    expect(result.usage).toEqual({ prompt_tokens: 20, completion_tokens: 10 });
    expect(String(fetchMock.mock.calls[0][0])).toBe("https://api.openai.com/v1/responses");
    const request = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(request).toMatchObject({
      model: "gpt-6-sol",
      reasoning: { effort: "medium" },
      store: false,
      text: { format: { type: "json_schema", name: "grounded_answer", strict: true } }
    });
    expect(request.instructions).toBe("Synthetic system instruction");
  });

  it("buffers typed OpenAI deltas and validates the final structured response", async () => {
    process.env.AI_STREAMING = "true";
    const answer = JSON.stringify(insufficient(true));
    const midpoint = Math.ceil(answer.length / 2);
    const stream = [
      `data: ${JSON.stringify({ type: "response.output_text.delta", delta: answer.slice(0, midpoint) })}\n\n`,
      `data: ${JSON.stringify({ type: "response.output_text.delta", delta: answer.slice(midpoint) })}\n\n`,
      `data: ${JSON.stringify({
        type: "response.completed",
        response: { status: "completed", usage: { input_tokens: 12, output_tokens: 8 } }
      })}\n\n`
    ];
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(stream.join(""), { headers: { "content-type": "text/event-stream" } })
        )
    );
    const progress = vi.fn();
    const result = await new OpenAiLlmProvider().complete({
      messages: [{ role: "user", content: "Synthetic question" }],
      onProgress: progress
    });
    expect(JSON.parse(result.text)).toEqual(insufficient(true));
    expect(progress).toHaveBeenCalled();
    expect(result.usage).toEqual({ prompt_tokens: 12, completion_tokens: 8 });
  });

  it("rejects a malformed structured response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(responseOutput("{}"))));
    await expect(
      new OpenAiLlmProvider().complete({
        messages: [{ role: "user", content: "Synthetic question" }]
      })
    ).rejects.toThrow("PROVIDER_STRUCTURED_OUTPUT_INVALID");
  });

  it("sends synthetic image evidence through Responses without storing provider state", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        jsonResponse(
          responseOutput(JSON.stringify({ observation: "Synthetic OTP lockout visible." }))
        )
      );
    vi.stubGlobal("fetch", fetchMock);
    const result = await new OpenAiLlmProvider().describeImage({
      bytes: new Uint8Array([137, 80, 78, 71]),
      mimeType: "image/png"
    });
    expect(result.observation).toBe("Synthetic OTP lockout visible.");
    const request = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(request.store).toBe(false);
    expect(request.input[0].content[1]).toMatchObject({
      type: "input_image",
      detail: "low"
    });
    expect(request.input[0].content[1].image_url).toMatch(/^data:image\/png;base64,/);
  });

  it("requires the explicit live-mode gate before provider selection", () => {
    process.env.LIVE_AI_ENABLED = "false";
    expect(() => providers()).toThrow("LIVE_AI_DISABLED");
  });
});
