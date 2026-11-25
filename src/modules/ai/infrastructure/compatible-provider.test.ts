// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { insufficient } from "@/modules/rag/application/answer";
import {
  CompatibleLlmProvider,
  compatibleJsonInstruction,
  extractAnswerJson,
  withJsonInstruction
} from "./providers";

const valid = insufficient(false);

function completion(content: string, usage = { prompt_tokens: 10, completion_tokens: 5 }) {
  return new Response(JSON.stringify({ choices: [{ message: { content } }], usage }), {
    status: 200,
    headers: { "content-type": "application/json" }
  });
}

describe("extractAnswerJson", () => {
  it("accepts a bare JSON object", () => {
    expect(JSON.parse(extractAnswerJson(JSON.stringify(valid)))).toEqual(valid);
  });

  it("strips a markdown code fence and surrounding prose", () => {
    const wrapped = "Here is the answer:\n```json\n" + JSON.stringify(valid) + "\n```\nDone.";
    expect(JSON.parse(extractAnswerJson(wrapped))).toEqual(valid);
    expect(JSON.parse(extractAnswerJson("Answer: " + JSON.stringify(valid)))).toEqual(valid);
  });

  it("rejects text without a JSON object and JSON that does not match the schema", () => {
    expect(() => extractAnswerJson("no json here")).toThrow("PROVIDER_STRUCTURED_OUTPUT_INVALID");
    expect(() => extractAnswerJson('{"response":"hello"}')).toThrow(
      "PROVIDER_STRUCTURED_OUTPUT_INVALID"
    );
    expect(() => extractAnswerJson("{broken")).toThrow("PROVIDER_STRUCTURED_OUTPUT_INVALID");
  });
});

describe("withJsonInstruction", () => {
  it("appends the schema instruction to the first system message only", () => {
    const messages = withJsonInstruction([
      { role: "system", content: "SYS" },
      { role: "user", content: "Q" }
    ]);
    expect(messages).toHaveLength(2);
    expect(messages[0].content).toContain("SYS");
    expect(messages[0].content).toContain(compatibleJsonInstruction());
    expect(messages[1]).toEqual({ role: "user", content: "Q" });
  });

  it("adds a system message when there is none", () => {
    const messages = withJsonInstruction([{ role: "user", content: "Q" }]);
    expect(messages[0].role).toBe("system");
    expect(messages).toHaveLength(2);
  });
});

describe("CompatibleLlmProvider against a gateway that ignores response_format", () => {
  beforeEach(() => {
    process.env.LIVE_AI_ENABLED = "true";
    process.env.AI_PROVIDER = "compatible";
    process.env.AI_MODEL = "gateway-model";
    process.env.AI_BASE_URL = "https://gateway.example.test/v1";
    process.env.AI_API_KEY = "synthetic-test-key";
    process.env.AI_STREAMING = "false";
    process.env.AI_RETRY_DELAYS_MS = "0,0";
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    for (const key of [
      "LIVE_AI_ENABLED",
      "AI_PROVIDER",
      "AI_MODEL",
      "AI_BASE_URL",
      "AI_API_KEY",
      "AI_STREAMING",
      "AI_RETRY_DELAYS_MS"
    ])
      delete process.env[key];
  });

  it("sends the schema in the prompt and returns the validated JSON", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(completion("```json\n" + JSON.stringify(valid) + "\n```"));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new CompatibleLlmProvider().complete({
      messages: [
        { role: "system", content: "SYS" },
        { role: "user", content: "Q" }
      ]
    });
    expect(JSON.parse(result.text)).toEqual(valid);
    const sent = JSON.parse(String(fetchMock.mock.calls[0][1].body));
    expect(sent.messages[0].content).toContain("JSON Schema");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries once with a corrective turn when the first reply has the wrong shape", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(completion('{"response":"hi"}'))
      .mockResolvedValueOnce(completion(JSON.stringify(valid)));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new CompatibleLlmProvider().complete({
      messages: [{ role: "user", content: "Q" }]
    });
    expect(JSON.parse(result.text)).toEqual(valid);
    expect(result.usage).toEqual({ prompt_tokens: 20, completion_tokens: 10 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const retryBody = JSON.parse(String(fetchMock.mock.calls[1][1].body));
    expect(retryBody.messages.at(-2)).toMatchObject({ role: "assistant" });
    expect(retryBody.messages.at(-1).role).toBe("user");
  });

  it("fails closed after one retry when the gateway never returns valid JSON", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => completion("I cannot do that."));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      new CompatibleLlmProvider().complete({ messages: [{ role: "user", content: "Q" }] })
    ).rejects.toThrow("PROVIDER_STRUCTURED_OUTPUT_INVALID");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("retries a transient gateway outage on the same model", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(completion(JSON.stringify(valid)));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new CompatibleLlmProvider().complete({
      messages: [{ role: "user", content: "Q" }]
    });
    expect(JSON.parse(result.text)).toEqual(valid);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("gives up after the bounded retries during a sustained outage", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      new CompatibleLlmProvider().complete({ messages: [{ role: "user", content: "Q" }] })
    ).rejects.toThrow("PROVIDER_UNAVAILABLE");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("does not retry authentication failures", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      new CompatibleLlmProvider().complete({ messages: [{ role: "user", content: "Q" }] })
    ).rejects.toThrow("PROVIDER_AUTH_FAILED");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries a dropped stream without streaming", async () => {
    process.env.AI_STREAMING = "true";
    const partial = { choices: [{ delta: { content: "{" } }] };
    const dropped = new Response(`data: ${JSON.stringify(partial)}\n\n`, {
      status: 200,
      headers: { "content-type": "text/event-stream" }
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(dropped)
      .mockResolvedValueOnce(completion(JSON.stringify(valid)));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new CompatibleLlmProvider().complete({
      messages: [{ role: "user", content: "Q" }]
    });
    expect(JSON.parse(result.text)).toEqual(valid);
    expect(JSON.parse(String(fetchMock.mock.calls[0][1].body)).stream).toBe(true);
    expect(JSON.parse(String(fetchMock.mock.calls[1][1].body)).stream).toBeUndefined();
  });
});
