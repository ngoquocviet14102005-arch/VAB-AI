import { describe, expect, it } from "vitest";
import { createChunks } from "./chunker";

describe("structure-aware chunking", () => {
  it("preserves page, sheet, heading and table context", () => {
    const chunks = createChunks(
      [
        { kind: "heading", text: "Credit controls", order: 0, page: 1, heading: "Credit controls" },
        {
          kind: "paragraph",
          text: "Validate the synthetic application.",
          order: 1,
          page: 1,
          heading: "Credit controls"
        },
        {
          kind: "table",
          text: "| Field | Rule |\n| --- | --- |\n| ID | Required |",
          order: 2,
          sheet: "Checklist",
          heading: "Checklist"
        }
      ],
      { maximumCharacters: 400, overlapCharacters: 20 }
    );
    expect(chunks).toHaveLength(2);
    expect(chunks[0]).toMatchObject({ page: 1, heading: "Credit controls" });
    expect(chunks[0].content).toContain("Validate the synthetic application");
    expect(chunks[1]).toMatchObject({ sheet: "Checklist", heading: "Checklist" });
    expect(chunks[1].content).toContain("| Field | Rule |");
  });

  it("splits large blocks with bounded overlap", () => {
    const chunks = createChunks(
      [{ kind: "paragraph", text: "sentence. ".repeat(100), order: 0, page: 4 }],
      { maximumCharacters: 400, overlapCharacters: 40 }
    );
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.content.length <= 400)).toBe(true);
    expect(chunks.every((chunk) => chunk.page === 4)).toBe(true);
  });

  it("merges one-line fragments with the following content", () => {
    const chunks = createChunks(
      [
        { kind: "paragraph", text: "30/09/2022", order: 0, page: 1, heading: "Phiên bản" },
        { kind: "heading", text: "Mục đích", order: 1, page: 1, heading: "Mục đích" },
        {
          kind: "paragraph",
          text: "Tài liệu hướng dẫn sử dụng phân hệ.",
          order: 2,
          page: 1,
          heading: "Mục đích"
        }
      ],
      { maximumCharacters: 1800, overlapCharacters: 180 }
    );
    expect(chunks).toHaveLength(1);
    expect(chunks[0].content).toContain("30/09/2022");
    expect(chunks[0].content).toContain("Tài liệu hướng dẫn");
  });

  it("drops embedded base64 images and repeated page headers", () => {
    const header = "VIETABANK ĐỒNG HÀNH CÙNG KHÁT VỌNG";
    const blocks = [1, 2, 3, 4].map((page) => ({
      kind: "paragraph" as const,
      text: `${header}\nNội dung trang ${page} ![](data:image/png;base64,${"QUJD".repeat(60)}) ${"A".repeat(150)}`,
      order: page,
      page
    }));
    const chunks = createChunks(blocks, { maximumCharacters: 1800, overlapCharacters: 180 });
    const all = chunks.map((chunk) => chunk.content).join("\n");
    expect(all).not.toContain(header);
    expect(all).not.toContain("base64");
    expect(all).not.toMatch(/A{100}/);
    expect(all).toContain("Nội dung trang 3");
  });
});
