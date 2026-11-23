import "server-only";
import { and, eq } from "drizzle-orm";
import type { getDb } from "@/modules/database/client";
import {
  departments,
  functionalRoles,
  positions,
  roles,
  userDepartments,
  userFunctionalRoleAssignments,
  userOrgAssignments,
  userRoles
} from "@/modules/database/schema";
import {
  MANAGERIAL_POSITION_CODES,
  ROLE_CODES,
  type RoleCode
} from "@/modules/roles/domain/permissions";

export interface UserGrants {
  roles: RoleCode[];
  departmentIds: string[];
  departmentCodes: string[];
}

/**
 * Loads a user's effective roles (base roles plus active functional roles, filtered to known role codes) and
 * department memberships. A managerial position (see MANAGERIAL_POSITION_CODES) also grants MANAGER, and functional
 * roles whose code matches a system role (SYSTEM_ADMIN, AUDITOR) grant that role. Shared by login and per-request session validation so both always agree.
 */
export async function loadUserGrants(
  db: ReturnType<typeof getDb>,
  userId: string
): Promise<UserGrants> {
  const [assignedRoles, assignedFunctionalRoles, assignedDepartments, heldPositions] =
    await Promise.all([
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
        .where(eq(userDepartments.userId, userId)),
      db
        .select({ code: positions.code })
        .from(userOrgAssignments)
        .innerJoin(positions, eq(userOrgAssignments.positionId, positions.id))
        .where(and(eq(userOrgAssignments.userId, userId), eq(positions.active, true)))
    ]);

  const validRoleCodes = new Set<string>(ROLE_CODES);
  const combinedRoles = new Set<RoleCode>();
  for (const r of [...assignedRoles, ...assignedFunctionalRoles]) {
    if (validRoleCodes.has(r.code)) combinedRoles.add(r.code as RoleCode);
  }
  // Department heads and deputies manage their unit's documents and see historical versions.
  if (heldPositions.some((p) => MANAGERIAL_POSITION_CODES.has(p.code)))
    combinedRoles.add("MANAGER");

  return {
    roles: Array.from(combinedRoles),
    departmentIds: assignedDepartments.map((d) => d.id),
    departmentCodes: assignedDepartments.map((d) => d.code)
  };
}
