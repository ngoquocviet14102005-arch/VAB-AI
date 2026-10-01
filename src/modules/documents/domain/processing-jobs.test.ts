import { describe, expect, it } from "vitest";
import { processingFailureStatus } from "./processing-jobs";

describe("processing retry policy", () => {
  it("retries below the configured cap and stops at the cap", () => {
    expect(processingFailureStatus(1, 3)).toBe("RETRYING");
    expect(processingFailureStatus(2, 3)).toBe("RETRYING");
    expect(processingFailureStatus(3, 3)).toBe("FAILED");
  });
});
