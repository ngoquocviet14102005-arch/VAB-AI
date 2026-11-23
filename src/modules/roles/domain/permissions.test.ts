import { describe, expect, it } from "vitest";
import { hasPermission, hasRole, homePathFor } from "./permissions";

describe("role authorization", () => {
  it("does not grant admin access to employees", () =>
    expect(hasPermission(["EMPLOYEE"], "admin:access")).toBe(false));
  it("grants admin and audit access to admins", () => {
    expect(hasPermission(["ADMIN"], "admin:access")).toBe(true);
    expect(hasPermission(["ADMIN"], "audit:read")).toBe(true);
  });
  it("supports explicit role checks", () =>
    expect(hasRole(["EMPLOYEE", "MANAGER"], "MANAGER")).toBe(true));

  it("lets managers manage documents but not the control plane", () => {
    expect(hasPermission(["MANAGER"], "documents:manage")).toBe(true);
    expect(hasPermission(["MANAGER"], "admin:access")).toBe(false);
    expect(hasPermission(["EMPLOYEE"], "documents:manage")).toBe(false);
  });

  it("keeps system admins on the control plane only (separation of duties)", () => {
    expect(hasPermission(["SYSTEM_ADMIN"], "admin:access")).toBe(true);
    expect(hasPermission(["SYSTEM_ADMIN"], "audit:read")).toBe(true);
    // Boundary enforcement: control-plane role cannot read or manage business documents or use the workspace
    expect(hasPermission(["SYSTEM_ADMIN"], "workspace:access")).toBe(false);
    expect(hasPermission(["SYSTEM_ADMIN"], "documents:read")).toBe(false);
    expect(hasPermission(["SYSTEM_ADMIN"], "documents:manage")).toBe(false);
  });

  it("gives auditors read-only access including the audit log", () => {
    expect(hasPermission(["AUDITOR"], "audit:read")).toBe(true);
    expect(hasPermission(["AUDITOR"], "documents:read")).toBe(true);
    expect(hasPermission(["AUDITOR"], "documents:manage")).toBe(false);
    expect(hasPermission(["AUDITOR"], "admin:access")).toBe(false);
  });

  it("sends each role to an area it can use", () => {
    expect(homePathFor(["EMPLOYEE"])).toBe("/app");
    expect(homePathFor(["SYSTEM_ADMIN"])).toBe("/app/admin");
    expect(homePathFor([])).toBe("/app/settings");
  });
});
