import { describe, expect, it } from "vitest";
import { getDayPeriod, getGreeting } from "./greetings";

describe("dynamic greeting", () => {
  it("maps local hours to periods", () => {
    expect(getDayPeriod(7)).toBe("morning");
    expect(getDayPeriod(14)).toBe("afternoon");
    expect(getDayPeriod(22)).toBe("evening");
  });
  it("includes the first name", () =>
    expect(getGreeting("An", new Date(2026, 8, 28, 8))).toContain("An"));
  it("uses the fallback without a name", () =>
    expect(getGreeting("", new Date())).toBe("Hôm nay mình có thể hỗ trợ bạn điều gì?"));
});
