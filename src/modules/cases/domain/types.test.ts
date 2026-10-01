import { describe, expect, it } from "vitest";
import { canTransitionCase } from "./types";

describe("case lifecycle", () => {
  it("supports investigation, waiting, escalation, resolution, reopening and archive", () => {
    expect(canTransitionCase("OPEN", "INVESTIGATING")).toBe(true);
    expect(canTransitionCase("INVESTIGATING", "WAITING_FOR_INFORMATION")).toBe(true);
    expect(canTransitionCase("WAITING_FOR_INFORMATION", "ESCALATED")).toBe(true);
    expect(canTransitionCase("ESCALATED", "RESOLVED")).toBe(true);
    expect(canTransitionCase("RESOLVED", "INVESTIGATING")).toBe(true);
    expect(canTransitionCase("RESOLVED", "ARCHIVED")).toBe(true);
  });

  it("does not reopen an archived case", () => {
    expect(canTransitionCase("ARCHIVED", "OPEN")).toBe(false);
    expect(canTransitionCase("ARCHIVED", "INVESTIGATING")).toBe(false);
  });
});
