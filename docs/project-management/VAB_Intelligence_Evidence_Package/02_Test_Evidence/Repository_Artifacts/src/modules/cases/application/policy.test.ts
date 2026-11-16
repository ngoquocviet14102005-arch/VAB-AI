import { describe, expect, it } from "vitest";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { canManageCase, canViewCase } from "./policy";

const employee: AuthenticatedUser = {
  id: "employee",
  email: "employee@example.test",
  firstName: "Employee",
  lastName: "One",
  roles: ["EMPLOYEE"],
  departmentIds: ["operations"],
  departmentCodes: ["OPERATIONS"]
};
const record = { createdById: "owner", assignedToId: "assignee", departmentId: "operations" };

describe("case access policy", () => {
  it("allows department viewing without granting unrelated management", () => {
    expect(canViewCase(employee, record)).toBe(true);
    expect(canManageCase(employee, record)).toBe(false);
  });
  it("allows owners and assignees to manage", () => {
    expect(canManageCase({ ...employee, id: "owner" }, record)).toBe(true);
    expect(canManageCase({ ...employee, id: "assignee" }, record)).toBe(true);
  });
  it("denies unrelated employees and allows admins", () => {
    const credit = { ...employee, departmentIds: ["credit"] };
    expect(canViewCase(credit, record)).toBe(false);
    expect(canViewCase({ ...credit, roles: ["ADMIN"] }, record)).toBe(true);
  });
});
