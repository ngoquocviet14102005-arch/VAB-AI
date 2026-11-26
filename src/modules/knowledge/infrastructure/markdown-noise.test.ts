// @vitest-environment node
import { describe, expect, it } from "vitest";
import { cleanMarkdownNoise } from "./parsers";

describe("cleanMarkdownNoise", () => {
  it("removes mammoth escapes, bold markers and bookmark anchors", () => {
    expect(
      cleanMarkdownNoise(
        '### <a id="_Toc1"></a>2\. Cài đặt\n\- Bước 1: __Kiểm tra__ hồ sơ \(bản gốc\)'
      )
    ).toBe("### 2. Cài đặt\n- Bước 1: Kiểm tra hồ sơ (bản gốc)");
  });

  it("keeps escaped table-cell pipes", () => {
    expect(cleanMarkdownNoise("| a \| b | c |")).toBe("| a \| b | c |");
  });
});
