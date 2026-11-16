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

  it("grants control-plane permissions to system admins while denying document access", () => {
    expect(hasPermission(["SYSTEM_ADMIN"], "workspace:access")).toBe(true);
    expect(hasPermission(["SYSTEM_ADMIN"], "admin:access")).toBe(true);
    expect(hasPermission(["SYSTEM_ADMIN"], "audit:read")).toBe(true);
    // Boundary enforcement: control-plane role cannot bypass document read/management
    expect(hasPermission(["SYSTEM_ADMIN"], "documents:read")).toBe(false);
    expect(hasPermission(["SYSTEM_ADMIN"], "documents:manage")).toBe(false);
    expect(hasPermission(["SYSTEM_ADMIN"], "cases:manage")).toBe(false);
  });
});
