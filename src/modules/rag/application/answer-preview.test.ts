import { describe, expect, it } from "vitest";
import { extractAnswerPreview } from "./answer";

describe("extractAnswerPreview", () => {
  it("reads the assessment text from a partial answer JSON", () => {
    const partial =
      '{"issueIdentified":"x","assessment":{"text":"Phí thường niên là 300.000 VND\ncho thẻ ch';
    expect(extractAnswerPreview(partial)).toBe("Phí thường niên là 300.000 VND\ncho thẻ ch");
  });

  it("stops at the closing quote and decodes escapes", () => {
    expect(
      extractAnswerPreview('{"assessment": {"text": "A \\"B\\" \u0110", "citationIds": []}')
    ).toBe('A "B" Đ');
  });

  it("returns nothing before the assessment starts", () => {
    expect(extractAnswerPreview('{"issueIdentified":"Đang')).toBe("");
  });
});
