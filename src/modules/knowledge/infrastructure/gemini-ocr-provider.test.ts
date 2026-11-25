// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GeminiOcrProvider, type PageImage } from "./gemini-ocr-provider";
import { selectOcrProvider } from "./ocr-provider-factory";

function geminiText(text: string, finishReason = "STOP") {
  return new Response(
    JSON.stringify({ candidates: [{ finishReason, content: { parts: [{ text }] } }] }),
    { status: 200, headers: { "content-type": "application/json" } }
  );
}

const storage = { read: vi.fn(async () => new Uint8Array([1, 2, 3])) };
const twoPages = async (): Promise<PageImage[]> => [
  { page: 1, bytes: new Uint8Array([1]), mimeType: "image/jpeg" },
  { page: 2, bytes: new Uint8Array([2]), mimeType: "image/jpeg" }
];

describe("GeminiOcrProvider", () => {
  beforeEach(() => {
    process.env.LIVE_AI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "synthetic-test-key";
    process.env.AI_RETRY_DELAYS_MS = "0,0";
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    for (const key of ["LIVE_AI_ENABLED", "GEMINI_API_KEY", "AI_RETRY_DELAYS_MS", "OCR_PROVIDER"])
      delete process.env[key];
  });

  it("transcribes every PDF page in order and always flags the result for review", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(geminiText("Điều 1. Phạm vi điều chỉnh"))
      .mockResolvedValueOnce(geminiText("Điều 2. Hiệu lực"));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new GeminiOcrProvider(storage, {
      renderPdf: twoPages,
      concurrency: 1,
      model: "gemini-ocr-test"
    }).extract({ storageKey: "approved/originals/x/a.pdf", mimeType: "application/pdf" });
    expect(result.pages).toEqual([
      { page: 1, text: "Điều 1. Phạm vi điều chỉnh" },
      { page: 2, text: "Điều 2. Hiệu lực" }
    ]);
    expect(result.text).toBe("Điều 1. Phạm vi điều chỉnh\n\nĐiều 2. Hiệu lực");
    expect(result.requiresReview).toBe(true);
    expect(String(fetchMock.mock.calls[0][0])).toContain("/models/gemini-ocr-test:generateContent");
    const body = JSON.parse(String(fetchMock.mock.calls[0][1].body));
    expect(body.contents[0].parts[0].inlineData.mimeType).toBe("image/jpeg");
  });

  it("retries a page when Gemini is temporarily overloaded", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(geminiText("Nội dung"));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new GeminiOcrProvider(storage).extract({
      storageKey: "approved/originals/x/a.png",
      mimeType: "image/png"
    });
    expect(result.text).toBe("Nội dung");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("moves a page to the fallback model during a lasting overload", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(geminiText("Trang dự phòng"));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new GeminiOcrProvider(storage, {
      model: "primary-ocr",
      fallbackModel: "fallback-ocr"
    }).extract({ storageKey: "approved/originals/x/a.png", mimeType: "image/png" });
    expect(result.text).toBe("Trang dự phòng");
    expect(String(fetchMock.mock.calls[2][0])).toContain("primary-ocr");
    expect(String(fetchMock.mock.calls[3][0])).toContain("fallback-ocr");
  });

  it("gives pages that failed during an overload a second pass instead of dropping the document", async () => {
    const fetchMock = vi
      .fn()
      // page 1 fine; page 2 fails 3x on primary and 3x on fallback, then succeeds in the second pass
      .mockResolvedValueOnce(geminiText("Trang 1"))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(geminiText("Trang 2"));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new GeminiOcrProvider(storage, {
      renderPdf: twoPages,
      concurrency: 1,
      secondPassDelayMs: 0
    }).extract({ storageKey: "approved/originals/x/a.pdf", mimeType: "application/pdf" });
    expect(result.pages.map((page) => page.text)).toEqual(["Trang 1", "Trang 2"]);
  });

  it("fails the document when a page still cannot be read after the second pass", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(geminiText("Trang 1"))
      .mockImplementation(async () => new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      new GeminiOcrProvider(storage, {
        renderPdf: twoPages,
        concurrency: 1,
        secondPassDelayMs: 0
      }).extract({ storageKey: "approved/originals/x/a.pdf", mimeType: "application/pdf" })
    ).rejects.toThrow("PROVIDER_UNAVAILABLE");
  });

  it("can OCR through an OpenAI-compatible gateway (e.g. stali) with the image as a data URL", async () => {
    process.env.AI_BASE_URL = "https://gateway.example.test/v1";
    process.env.AI_API_KEY = "synthetic-test-key";
    process.env.AI_PROVIDER = "compatible";
    process.env.AI_MODEL = "gateway-vision-model";
    try {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            choices: [{ finish_reason: "stop", message: { content: "Quyết định số 1" } }]
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        )
      );
      vi.stubGlobal("fetch", fetchMock);
      const provider = new GeminiOcrProvider(storage, { transport: "compatible" });
      expect(provider.name).toBe("compatible-vision-ocr");
      const result = await provider.extract({
        storageKey: "approved/originals/x/a.png",
        mimeType: "image/png"
      });
      expect(result.text).toBe("Quyết định số 1");
      expect(String(fetchMock.mock.calls[0][0])).toBe(
        "https://gateway.example.test/v1/chat/completions"
      );
      const body = JSON.parse(String(fetchMock.mock.calls[0][1].body));
      expect(body.model).toBe("gateway-vision-model");
      expect(body.messages[0].content[0].image_url.url).toMatch(/^data:image\/png;base64,/);
    } finally {
      for (const key of ["AI_BASE_URL", "AI_API_KEY", "AI_PROVIDER", "AI_MODEL"])
        delete process.env[key];
    }
  });

  it("fails instead of inventing text when nothing is readable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async () => geminiText(""))
    );
    await expect(
      new GeminiOcrProvider(storage, { renderPdf: twoPages }).extract({
        storageKey: "approved/originals/x/a.pdf",
        mimeType: "application/pdf"
      })
    ).rejects.toThrow("OCR_NO_TEXT");
  });

  it("rejects file types it cannot OCR", async () => {
    await expect(
      new GeminiOcrProvider(storage).extract({ storageKey: "k", mimeType: "text/plain" })
    ).rejects.toThrow("OCR_UNSUPPORTED_MIME_TYPE");
  });
});

describe("selectOcrProvider", () => {
  afterEach(() => {
    delete process.env.OCR_PROVIDER;
    delete process.env.LIVE_AI_ENABLED;
  });

  it("uses Gemini only when configured and the document allows external AI", () => {
    process.env.OCR_PROVIDER = "gemini";
    process.env.LIVE_AI_ENABLED = "true";
    const allowed = { storage, aiProcessingAllowed: true, externalAiProcessingAllowed: true };
    expect(selectOcrProvider(allowed).name).toBe("gemini-vision-ocr");
    expect(selectOcrProvider({ ...allowed, externalAiProcessingAllowed: false }).name).not.toBe(
      "gemini-vision-ocr"
    );
    expect(selectOcrProvider({ ...allowed, aiProcessingAllowed: false }).name).not.toBe(
      "gemini-vision-ocr"
    );
  });

  it("applies the same document gate to the compatible gateway", () => {
    process.env.OCR_PROVIDER = "compatible";
    process.env.LIVE_AI_ENABLED = "true";
    const allowed = { storage, aiProcessingAllowed: true, externalAiProcessingAllowed: true };
    expect(selectOcrProvider(allowed).name).toBe("compatible-vision-ocr");
    expect(selectOcrProvider({ ...allowed, externalAiProcessingAllowed: false }).name).not.toBe(
      "compatible-vision-ocr"
    );
  });

  it("never sends pages out when OCR is not configured or live AI is off", () => {
    const allowed = { storage, aiProcessingAllowed: true, externalAiProcessingAllowed: true };
    expect(selectOcrProvider(allowed).name).not.toBe("gemini-vision-ocr");
    process.env.OCR_PROVIDER = "gemini";
    expect(selectOcrProvider(allowed).name).not.toBe("gemini-vision-ocr");
  });
});
