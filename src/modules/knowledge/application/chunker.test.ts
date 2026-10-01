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
});
