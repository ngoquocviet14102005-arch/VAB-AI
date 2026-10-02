import "server-only";
import { compare } from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/modules/database/client";
import { departments, roles, userDepartments, userRoles, users } from "@/modules/database/schema";
import type { AuthProvider, AuthenticatedUser } from "../domain/types";
import type { RoleCode } from "@/modules/roles/domain/permissions";

const demoUsers: Record<string, AuthenticatedUser> = {
  "employee@demo.local": {
    id: "00000000-0000-4000-8000-000000000001",
    email: "employee@demo.local",
    firstName: "An",
    lastName: "Nguyễn",
    roles: ["EMPLOYEE"],
    departmentIds: ["10000000-0000-4000-8000-000000000001"],
    departmentCodes: ["OPERATIONS"]
  },
  "manager@demo.local": {
    id: "00000000-0000-4000-8000-000000000002",
    email: "manager@demo.local",
    firstName: "Minh",
    lastName: "Trần",
    roles: ["MANAGER"],
    departmentIds: ["10000000-0000-4000-8000-000000000001"],
    departmentCodes: ["OPERATIONS"]
  },
  "admin@demo.local": {
    id: "00000000-0000-4000-8000-000000000003",
    email: "admin@demo.local",
    firstName: "Linh",
    lastName: "Phạm",
    roles: ["ADMIN"],
    departmentIds: ["10000000-0000-4000-8000-000000000006"],
    departmentCodes: ["IT"]
  },
  "credit.employee@demo.local": {
    id: "00000000-0000-4000-8000-000000000004",
    email: "credit.employee@demo.local",
    firstName: "Hà",
    lastName: "Lê",
    roles: ["EMPLOYEE"],
    departmentIds: ["10000000-0000-4000-8000-000000000002"],
    departmentCodes: ["CREDIT"]
  },
  "sysadmin@demo.local": {
    id: "60000000-0000-4000-9000-000000000006",
    email: "sysadmin@demo.local",
    firstName: "Admin",
    lastName: "Hệ Thống",
    roles: ["ADMIN"],
    departmentIds: ["10000000-0000-4000-9000-000000000047"],
    departmentCodes: ["KHOI_CNNH"]
  }
};

export const credentialsProvider: AuthProvider = {
  async verify(rawEmail, password) {
    const email = rawEmail.trim().toLowerCase();
    if (process.env.ENABLE_DEMO_AUTH === "true" && process.env.NODE_ENV !== "production") {
      return password === "DemoOnly!2026" ? (demoUsers[email] ?? null) : null;
    }

    const db = getDb();
    const [record] = await db
      .select()
      .from(users)
      .where(and(eq(users.email, email), eq(users.active, true)))
      .limit(1);
    if (!record?.passwordHash || !(await compare(password, record.passwordHash))) return null;

    const assignedRoles = await db
      .select({ code: roles.code })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, record.id));
    const assignedDepartments = await db
      .select({ id: departments.id, code: departments.code })
      .from(userDepartments)
      .innerJoin(departments, eq(userDepartments.departmentId, departments.id))
      .where(eq(userDepartments.userId, record.id));
    return {
      id: record.id,
      email: record.email,
      firstName: record.firstName,
      lastName: record.lastName,
      roles: assignedRoles.map((item) => item.code as RoleCode),
      departmentIds: assignedDepartments.map((item) => item.id),
      departmentCodes: assignedDepartments.map((item) => item.code)
    };
  }
};
