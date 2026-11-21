import { describe, expect, it } from "vitest";
import { insufficient, repairUncitedHandling, validateAnswer } from "./answer";

const source = {
  id: "80000000-0000-4000-9000-000000000201",
  title: "Doc",
  version: 1,
  excerpt: "x"
};
const sources = [source] as never;

function answer(overrides: Record<string, unknown>) {
  return { ...insufficient(false), ...overrides };
}

describe("repairUncitedHandling", () => {
  it("moves uncited recommendations to missingInformation so the answer validates as PARTIAL", () => {
    const raw = answer({
      assessment: { text: "Nguồn chỉ nêu phạm vi.", citationIds: [source.id] },
      recommendedHandling: [
        { text: "Có nguồn.", citationIds: [source.id] },
        { text: "Cần bổ sung tài liệu chuyên sâu.", citationIds: [] }
      ],
      citations: [source.id],
      groundingStatus: "PARTIAL"
    });
    expect(() => validateAnswer(raw, sources)).toThrow("UNGROUNDED_CLAIM");
    const fixed = validateAnswer(repairUncitedHandling(raw), sources);
    expect(fixed.recommendedHandling).toHaveLength(1);
    expect(fixed.missingInformation).toContain("Cần bổ sung tài liệu chuyên sâu.");
    expect(fixed.groundingStatus).toBe("PARTIAL");
  });

  it("leaves an already valid answer untouched", () => {
    const raw = answer({
      assessment: { text: "ok", citationIds: [source.id] },
      recommendedHandling: [{ text: "Có nguồn.", citationIds: [source.id] }],
      citations: [source.id]
    });
    expect(repairUncitedHandling(raw)).toBe(raw);
  });

  it("does not hide invalid citations or malformed output", () => {
    const bad = answer({
      assessment: { text: "ok", citationIds: ["not-a-source"] },
      recommendedHandling: [{ text: "x", citationIds: [] }],
      citations: ["not-a-source"]
    });
    expect(() => validateAnswer(repairUncitedHandling(bad), sources)).toThrow("INVALID_CITATION");
    expect(repairUncitedHandling({ nonsense: true })).toEqual({ nonsense: true });
  });
});
