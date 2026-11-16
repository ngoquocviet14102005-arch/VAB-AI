import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { TxtParser, XlsxParser } from "./parsers";

describe("document parsers", () => {
  it("preserves plain-text headings and paragraph order", async () => {
    const result = await new TxtParser().parse(
      new TextEncoder().encode("CREDIT CONTROLS\n\nFirst paragraph.\n\nSecond paragraph.")
    );
    expect(result.blocks.map((block) => block.kind)).toEqual(["heading", "paragraph", "paragraph"]);
    expect(result.blocks[1].heading).toBe("CREDIT CONTROLS");
  });

  it("serializes spreadsheet rows as a model-friendly table with sheet provenance", async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Checklist");
    sheet.addRows([
      ["Field", "Rule"],
      ["Identity", "Required"]
    ]);
    const bytes = new Uint8Array(await workbook.xlsx.writeBuffer());
    const result = await new XlsxParser().parse(bytes);
    const table = result.blocks.find((block) => block.kind === "table");
    expect(table).toMatchObject({ sheet: "Checklist", heading: "Checklist" });
    expect(table?.text).toContain("| Field | Rule |");
    expect(table?.text).toContain("| Identity | Required |");
  });
});
