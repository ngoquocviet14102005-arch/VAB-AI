import "server-only";
import { and, eq } from "drizzle-orm";
import type { getDb } from "@/modules/database/client";
import {
  departments,
  functionalRoles,
  roles,
  userDepartments,
  userFunctionalRoleAssignments,
  userRoles
} from "@/modules/database/schema";
import { ROLE_CODES, type RoleCode } from "@/modules/roles/domain/permissions";

export interface UserGrants {
  roles: RoleCode[];
  departmentIds: string[];
  departmentCodes: string[];
}

/**
 * Loads a user's effective roles (base roles plus active functional roles, filtered to known role codes) and
 * department memberships. Shared by login and per-request session validation so both always agree.
 */
export async function loadUserGrants(
  db: ReturnType<typeof getDb>,
  userId: string
): Promise<UserGrants> {
  const [assignedRoles, assignedFunctionalRoles, assignedDepartments] = await Promise.all([
    db
      .select({ code: roles.code })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, userId)),
    db
      .select({ code: functionalRoles.code })
      .from(userFunctionalRoleAssignments)
      .innerJoin(
        functionalRoles,
        eq(userFunctionalRoleAssignments.functionalRoleId, functionalRoles.id)
      )
      .where(
        and(eq(userFunctionalRoleAssignments.userId, userId), eq(functionalRoles.active, true))
      ),
    db
      .select({ id: departments.id, code: departments.code })
      .from(userDepartments)
      .innerJoin(departments, eq(userDepartments.departmentId, departments.id))
      .where(eq(userDepartments.userId, userId))
  ]);

  const validRoleCodes = new Set<string>(ROLE_CODES);
  const combinedRoles = new Set<RoleCode>();
  for (const r of [...assignedRoles, ...assignedFunctionalRoles]) {
    if (validRoleCodes.has(r.code)) combinedRoles.add(r.code as RoleCode);
  }

  return {
    roles: Array.from(combinedRoles),
    departmentIds: assignedDepartments.map((d) => d.id),
    departmentCodes: assignedDepartments.map((d) => d.code)
  };
}
