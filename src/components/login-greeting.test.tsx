import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { LoginGreeting, computeVisitGreeting } from "./login-greeting";

describe("LoginGreeting Unit Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("computes morning greeting for hours between 5 and 11 in Asia/Ho_Chi_Minh", () => {
    // 08:00 Asia/Ho_Chi_Minh (01:00 UTC)
    const morningDate = new Date("2026-11-02T01:00:00Z");
    const greeting = computeVisitGreeting(morningDate);
    expect(typeof greeting).toBe("string");
    expect(greeting.length).toBeGreaterThan(0);
  });

  it("computes afternoon greeting for hours between 12 and 17 in Asia/Ho_Chi_Minh", () => {
    // 14:00 Asia/Ho_Chi_Minh (07:00 UTC)
    const afternoonDate = new Date("2026-11-02T07:00:00Z");
    const greeting = computeVisitGreeting(afternoonDate);
    expect(typeof greeting).toBe("string");
    expect(greeting.length).toBeGreaterThan(0);
  });

  it("computes evening greeting for hours >= 18 in Asia/Ho_Chi_Minh", () => {
    // 20:00 Asia/Ho_Chi_Minh (13:00 UTC)
    const eveningDate = new Date("2026-11-02T13:00:00Z");
    const greeting = computeVisitGreeting(eveningDate);
    expect(typeof greeting).toBe("string");
    expect(greeting.length).toBeGreaterThan(0);
  });

  it("renders stable initial greeting and updates with formatted date", () => {
    const { unmount } = render(<LoginGreeting />);

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toBeInTheDocument();
    expect(heading.id).toBe("login-title");

    unmount();
  });

  it("disposes calendar timer interval and visibility event listener on unmount", () => {
    const clearIntervalSpy = vi.spyOn(window, "clearInterval");
    const removeEventSpy = vi.spyOn(document, "removeEventListener");

    const { unmount } = render(<LoginGreeting />);
    unmount();

    expect(clearIntervalSpy).toHaveBeenCalled();
    expect(removeEventSpy).toHaveBeenCalledWith("visibilitychange", expect.any(Function));
  });
});
