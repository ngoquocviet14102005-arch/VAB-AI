import { describe, expect, it, vi, afterEach, beforeEach } from "vitest";
import {
  formatMessageTime,
  formatRelativeDateGroup,
  formatHistoryDateTime
} from "@/lib/date-utils";

describe("message timestamp formatting with controlled clock", () => {
  beforeEach(() => {
    // 2026-10-01 17:35:00 UTC+7 is 2026-10-01 10:35:00 UTC
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-01T10:35:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("formats message createdAt in 24-hour HH:mm Vietnam time (UTC+7)", () => {
    // 10:35 UTC = 17:35 in Vietnam
    const time1 = formatMessageTime("2026-10-01T10:35:00.000Z");
    expect(time1).toBe("17:35");

    // 01:05 UTC = 08:05 in Vietnam
    const time2 = formatMessageTime("2026-10-01T01:05:00.000Z");
    expect(time2).toBe("08:05");

    // Midnight in UTC = 07:00 in Vietnam
    const time3 = formatMessageTime("2026-10-01T00:00:00.000Z");
    expect(time3).toBe("07:00");
  });

  it("returns empty string for null or invalid dates without throwing", () => {
    expect(formatMessageTime(null)).toBe("");
    expect(formatMessageTime(undefined)).toBe("");
    expect(formatMessageTime("invalid-date-string")).toBe("");
  });

  it("preserves exact persisted timestamp and does not change across rerenders", () => {
    const fixedIso = "2026-10-01T08:15:00.000Z"; // 15:15 in Vietnam
    const firstRender = formatMessageTime(fixedIso);
    expect(firstRender).toBe("15:15");

    // Advance clock by 3 hours
    vi.advanceTimersByTime(3 * 3600 * 1000);

    const secondRender = formatMessageTime(fixedIso);
    expect(secondRender).toBe("15:15");
  });

  it("groups dates meaningfully for conversation history", () => {
    // Today
    expect(formatRelativeDateGroup("2026-10-01T10:00:00.000Z")).toBe("Hôm nay");

    // Yesterday: 2026-09-30
    expect(formatRelativeDateGroup("2026-09-30T10:00:00.000Z")).toBe("Hôm qua");

    // 3 days ago: 2026-09-28
    expect(formatRelativeDateGroup("2026-09-28T10:00:00.000Z")).toBe("7 ngày trước");

    // 20 days ago: 2026-09-10
    expect(formatRelativeDateGroup("2026-09-10T10:00:00.000Z")).toBe("Cũ hơn");
  });

  it("formats history timestamps appropriately for today, yesterday, and older", () => {
    // Today: returns time
    expect(formatHistoryDateTime("2026-10-01T03:30:00.000Z")).toBe("10:30");

    // Yesterday: returns "Hôm qua HH:mm"
    expect(formatHistoryDateTime("2026-09-30T09:20:00.000Z")).toBe("Hôm qua 16:20");

    // Older: returns "dd/MM/yyyy"
    expect(formatHistoryDateTime("2026-09-15T02:00:00.000Z")).toBe("15/09/2026");
  });
});
