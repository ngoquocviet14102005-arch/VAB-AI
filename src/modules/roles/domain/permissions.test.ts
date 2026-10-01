import { describe, expect, it } from "vitest";
import { hasPermission, hasRole } from "./permissions";

describe("role authorization", () => {
  it("does not grant admin access to employees", () =>
    expect(hasPermission(["EMPLOYEE"], "admin:access")).toBe(false));
  it("grants admin and audit access to admins", () => {
    expect(hasPermission(["ADMIN"], "admin:access")).toBe(true);
    expect(hasPermission(["ADMIN"], "audit:read")).toBe(true);
  });
  it("supports explicit role checks", () =>
    expect(hasRole(["EMPLOYEE", "MANAGER"], "MANAGER")).toBe(true));
});
