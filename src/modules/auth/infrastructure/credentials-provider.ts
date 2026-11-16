import "server-only";
import { compare } from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/modules/database/client";
import {
  departments,
  functionalRoles,
  roles,
  userDepartments,
  userFunctionalRoleAssignments,
  userRoles,
  users
} from "@/modules/database/schema";
import type { AuthProvider, AuthenticatedUser } from "../domain/types";
import { ROLE_CODES, type RoleCode } from "@/modules/roles/domain/permissions";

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
    roles: ["SYSTEM_ADMIN"],
    departmentIds: [],
    departmentCodes: []
  }
};

export const credentialsProvider: AuthProvider = {
  async verify(rawEmail, password) {
    const email = rawEmail.trim().toLowerCase();
    if (process.env.ENABLE_DEMO_AUTH === "true" && process.env.NODE_ENV !== "production") {
      if (password !== "DemoOnly!2026") {
        return null;
      }
      const demoUser = demoUsers[email];
      if (!demoUser) {
        return null;
      }
      if (process.env.DATABASE_URL) {
        try {
          const db = getDb();
          const [dbRecord] = await db
            .select({
              sessionVersion: users.sessionVersion,
              active: users.active
            })
            .from(users)
            .where(eq(users.id, demoUser.id))
            .limit(1);
          if (dbRecord) {
            if (!dbRecord.active) {
              return null;
            }
            return {
              ...demoUser,
              sessionVersion: dbRecord.sessionVersion ?? 1
            };
          }
        } catch {
          // Fall back to demoUser if DB is unreachable in offline mode
        }
      }
      return demoUser;
    }

    const db = getDb();
    const [record] = await db
      .select()
      .from(users)
      .where(and(eq(users.email, email), eq(users.active, true)))
      .limit(1);
    if (!record?.passwordHash || !(await compare(password, record.passwordHash))) return null;

    const [assignedRoles, assignedFunctionalRoles, assignedDepartments] = await Promise.all([
      db
        .select({ code: roles.code })
        .from(userRoles)
        .innerJoin(roles, eq(userRoles.roleId, roles.id))
        .where(eq(userRoles.userId, record.id)),
      db
        .select({ code: functionalRoles.code })
        .from(userFunctionalRoleAssignments)
        .innerJoin(
          functionalRoles,
          eq(userFunctionalRoleAssignments.functionalRoleId, functionalRoles.id)
        )
        .where(
          and(eq(userFunctionalRoleAssignments.userId, record.id), eq(functionalRoles.active, true))
        ),
      db
        .select({ id: departments.id, code: departments.code })
        .from(userDepartments)
        .innerJoin(departments, eq(userDepartments.departmentId, departments.id))
        .where(eq(userDepartments.userId, record.id))
    ]);

    const validRoleCodes = new Set<string>(ROLE_CODES);
    const combinedRoles = new Set<RoleCode>();
    for (const r of assignedRoles) {
      if (validRoleCodes.has(r.code)) {
        combinedRoles.add(r.code as RoleCode);
      }
    }
    for (const r of assignedFunctionalRoles) {
      if (validRoleCodes.has(r.code)) {
        combinedRoles.add(r.code as RoleCode);
      }
    }

    return {
      id: record.id,
      email: record.email,
      firstName: record.firstName,
      lastName: record.lastName,
      roles: Array.from(combinedRoles),
      departmentIds: assignedDepartments.map((d) => d.id),
      departmentCodes: assignedDepartments.map((d) => d.code),
      sessionVersion: record.sessionVersion ?? 1
    };
  }
};
