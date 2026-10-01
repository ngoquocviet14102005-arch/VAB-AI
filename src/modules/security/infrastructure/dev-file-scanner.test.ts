import { describe, expect, it } from "vitest";
import { inspectDevelopmentSignatures } from "./dev-file-scanner";

describe("development file scanner", () => {
  it("blocks the EICAR marker and Office macro packages", () => {
    expect(
      inspectDevelopmentSignatures(
        new TextEncoder().encode("X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE")
      )
    ).toMatchObject({ safe: false, signature: "EICAR" });
    expect(
      inspectDevelopmentSignatures(new TextEncoder().encode("word/vbaProject.bin"))
    ).toMatchObject({
      safe: false,
      signature: "OFFICE_MACRO"
    });
  });

  it("marks ordinary bytes clean while clearly remaining a development check", () => {
    expect(
      inspectDevelopmentSignatures(new TextEncoder().encode("synthetic safe document"))
    ).toEqual({
      safe: true,
      signature: undefined,
      reason: undefined
    });
  });
});
