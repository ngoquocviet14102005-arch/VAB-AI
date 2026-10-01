import { describe, expect, it } from "vitest";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { canUserViewDocument } from "./access-policy";

const employee: AuthenticatedUser = {
  id: "user-1",
  email: "employee@example.test",
  firstName: "Demo",
  lastName: "User",
  roles: ["EMPLOYEE"],
  departmentIds: ["operations"],
  departmentCodes: ["OPERATIONS"]
};

describe("document access policy", () => {
  it("enforces classification before ACL", () => {
    expect(
      canUserViewDocument(employee, {
        classification: "RESTRICTED",
        permissions: [{ effect: "ALLOW", userId: employee.id }]
      })
    ).toBe(false);
  });

  it("applies explicit deny over role or department allow", () => {
    expect(
      canUserViewDocument(employee, {
        classification: "INTERNAL",
        permissions: [
          { effect: "ALLOW", departmentId: "operations" },
          { effect: "DENY", userId: employee.id }
        ]
      })
    ).toBe(false);
  });

  it("isolates departments and allows matching departments", () => {
    expect(
      canUserViewDocument(employee, {
        classification: "INTERNAL",
        ownerDepartmentId: "credit",
        permissions: [{ effect: "ALLOW", departmentId: "credit" }]
      })
    ).toBe(false);
    expect(
      canUserViewDocument(employee, {
        classification: "INTERNAL",
        ownerDepartmentId: "operations",
        permissions: []
      })
    ).toBe(true);
  });
});
