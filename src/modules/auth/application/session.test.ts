// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { createSessionToken, readSessionToken } from "./token";

describe("authentication sessions", () => {
  beforeEach(() => {
    process.env.AUTH_SECRET = "test-secret-that-is-longer-than-thirty-two-chars";
  });
  it("round-trips a signed session", async () => {
    const user = {
      id: "user-1",
      email: "employee@demo.local",
      firstName: "An",
      lastName: "Nguyễn",
      roles: ["EMPLOYEE" as const],
      departmentIds: ["ops"],
      departmentCodes: ["OPERATIONS"]
    };
    expect(await readSessionToken(await createSessionToken(user))).toMatchObject(user);
  });
  it("rejects a modified token", async () => {
    expect(await readSessionToken("not-a-valid-token")).toBeNull();
  });
});
