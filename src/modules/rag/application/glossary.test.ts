import { describe, expect, it } from "vitest";
import { expandQuery } from "./glossary";

describe("banking glossary expansion", () => {
  it("adds the full phrase for an abbreviation", () => {
    expect(expandQuery("Phí dịch vụ cho KHDN")).toBe(
      "Phí dịch vụ cho KHDN khach hang doanh nghiep"
    );
  });

  it("adds the abbreviation for a full phrase, ignoring diacritics", () => {
    expect(expandQuery("Mở tài khoản thanh toán cho khách hàng tổ chức")).toContain("tktt");
    expect(expandQuery("Mở tài khoản thanh toán cho khách hàng tổ chức")).toContain("khtc");
  });

  it("leaves unrelated queries and partial words untouched", () => {
    expect(expandQuery("Lãi suất tiền gửi")).toBe("Lãi suất tiền gửi");
    expect(expandQuery("cifra")).toBe("cifra");
  });
});
