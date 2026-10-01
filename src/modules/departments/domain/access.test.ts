import { describe, expect, it } from "vitest";
import { canAccessDepartment, sharesDepartment } from "./access";

describe("department access", () => {
  const employee = { roles: ["EMPLOYEE"], departmentIds: ["credit", "risk"] };
  it("allows a user's own department", () =>
    expect(canAccessDepartment(employee, "credit")).toBe(true));
  it("denies unrelated departments", () => expect(canAccessDepartment(employee, "hr")).toBe(false));
  it("allows administrators across departments", () =>
    expect(canAccessDepartment({ roles: ["ADMIN"], departmentIds: [] }, "hr")).toBe(true));
  it("detects shared membership", () =>
    expect(sharesDepartment(employee, ["operations", "risk"])).toBe(true));
});
