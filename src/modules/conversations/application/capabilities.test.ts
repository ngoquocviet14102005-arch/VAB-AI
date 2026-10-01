import { describe, expect, it } from "vitest";
import { productCapabilities, productHelpAnswer } from "./capabilities";

describe("product capability manifest", () => {
  it("answers product help from implemented, typed capabilities", () => {
    const overview = productHelpAnswer("Bạn có thể làm gì?");
    expect(overview).toContain("trợ lý công việc nội bộ");
    expect(overview).toContain("tệp đính kèm");
    expect(overview).toContain("kho tri thức");
    expect(overview).not.toMatch(/lexical|hybrid|\bCase\b|\bKnowledge\b/);
    expect(productHelpAnswer("Cách dùng Knowledge?")).toContain("/app/knowledge");
    expect(productCapabilities.map((item) => item.id)).toEqual([
      "CHAT",
      "KNOWLEDGE",
      "SOURCES",
      "ATTACHMENTS",
      "CASES",
      "DOCUMENTS"
    ]);
  });

  it("explains RAG concisely without claiming that it requires an external database", () => {
    const answer = productHelpAnswer("RAG là gì?");
    expect(answer).toContain("kho tri thức mà bạn được phép truy cập");
    expect(answer).toContain("nguồn trích dẫn");
    expect(answer).not.toMatch(/cơ sở dữ liệu bên ngoài|external database/i);
  });

  it("does not expose hidden configuration or secrets", () => {
    const answer = productHelpAnswer("VAB là gì?").toLowerCase();
    expect(answer).not.toContain("api_key");
    expect(answer).not.toContain("database_url");
    expect(answer).not.toContain("system prompt");
    expect(answer).not.toContain("hidden");
  });
});
