// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import { aiConfig } from "./config";
import { routeModel } from "./routing";

const envKeys = [
  "AI_PROVIDER",
  "AI_MODEL",
  "AI_THINKING_LEVEL",
  "AI_DEFAULT_MODEL",
  "AI_DEFAULT_THINKING_LEVEL",
  "AI_PREMIUM_MODEL",
  "AI_PREMIUM_THINKING_LEVEL",
  "AI_FALLBACK_MODEL"
];

afterEach(() => {
  for (const key of envKeys) delete process.env[key];
});

describe("adaptive model routing", () => {
  it("keeps ordinary and long requests on DEFAULT", () => {
    expect(
      routeModel({
        materialConflict: false,
        sourceCount: 2,
        distinctDocumentCount: 2,
        queryLength: 50_000
      })
    ).toEqual({ requestedTier: "DEFAULT", reason: "DEFAULT_STANDARD" });
  });

  it("routes genuine conflict and complex multi-document synthesis to PREMIUM", () => {
    expect(
      routeModel({ materialConflict: true, sourceCount: 2, distinctDocumentCount: 2 })
    ).toEqual({ requestedTier: "PREMIUM", reason: "PREMIUM_MATERIAL_CONFLICT" });
    expect(
      routeModel({ materialConflict: false, sourceCount: 4, distinctDocumentCount: 4 })
    ).toEqual({
      requestedTier: "PREMIUM",
      reason: "PREMIUM_MULTI_DOCUMENT_SYNTHESIS"
    });
  });

  it("supports only trusted explicit premium reasons", () => {
    expect(
      routeModel({
        materialConflict: false,
        sourceCount: 1,
        distinctDocumentCount: 1,
        explicitPremiumReason: "COMPLEX_RISK_COMPLIANCE"
      })
    ).toEqual({
      requestedTier: "PREMIUM",
      reason: "PREMIUM_COMPLEX_RISK_COMPLIANCE"
    });
  });

  it("preserves the legacy Gemini environment when tiered variables are absent", () => {
    process.env.AI_PROVIDER = "gemini";
    process.env.AI_MODEL = "gemini-3.8-flash";
    process.env.AI_THINKING_LEVEL = "high";
    process.env.AI_FALLBACK_MODEL = "gemini-3.7-flash";
    const config = aiConfig();
    expect(config).toMatchObject({
      geminiTiered: false,
      defaultModel: "gemini-3.8-flash",
      defaultThinkingLevel: "high",
      premiumModel: "gemini-3.8-flash",
      premiumThinkingLevel: "high",
      fallbackModel: "gemini-3.7-flash"
    });
  });

  it("prefers the complete tiered Gemini environment over legacy aliases", () => {
    process.env.AI_PROVIDER = "gemini";
    process.env.AI_MODEL = "gemini-3.8-flash";
    process.env.AI_THINKING_LEVEL = "high";
    process.env.AI_DEFAULT_MODEL = "gemini-3.5-flash-lite";
    process.env.AI_DEFAULT_THINKING_LEVEL = "medium";
    process.env.AI_PREMIUM_MODEL = "gemini-3.8-flash";
    process.env.AI_PREMIUM_THINKING_LEVEL = "high";
    process.env.AI_FALLBACK_MODEL = "gemini-3.1-flash-lite";
    const config = aiConfig();
    expect(config).toMatchObject({
      geminiTiered: true,
      model: "gemini-3.5-flash-lite",
      thinkingLevel: "medium",
      defaultModel: "gemini-3.5-flash-lite",
      defaultThinkingLevel: "medium",
      premiumModel: "gemini-3.8-flash",
      premiumThinkingLevel: "high",
      fallbackModel: "gemini-3.1-flash-lite"
    });
  });
});
