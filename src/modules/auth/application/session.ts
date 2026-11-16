import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, sql } from "drizzle-orm";
import type { AuthenticatedUser } from "../domain/types";
import type { RoleCode } from "@/modules/roles/domain/permissions";
import { hasPermission, ROLE_CODES, type Permission } from "@/modules/roles/domain/permissions";
import { auditService } from "@/modules/audit/application/audit-service";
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
import { readSessionToken } from "./token";

export { createSessionToken, readSessionToken } from "./token";

export function sessionCookieName(): string {
  return process.env.AUTH_COOKIE_NAME ?? "vab_session";
}

export async function validateSessionUser(
  tokenUser: AuthenticatedUser
): Promise<AuthenticatedUser | null> {
  const isProd = process.env.NODE_ENV === "production";
  const isDemo = process.env.ENABLE_DEMO_AUTH === "true";

  if (!process.env.DATABASE_URL) {
    // In production, database is strictly required. Never accept an unvalidated token!
    if (isProd || !isDemo) {
      return null;
    }
    // Only outside production with explicit demo auth enabled:
    return tokenUser;
  }
  try {
    const db = getDb();
    const [userRecord] = await db
      .select({
        id: users.id,
        active: users.active,
        sessionVersion: users.sessionVersion
      })
      .from(users)
      .where(eq(users.id, tokenUser.id))
      .limit(1);

    if (!userRecord || !userRecord.active) {
      return null;
    }

    const tokenVersion = tokenUser.sessionVersion ?? 1;
    const dbVersion = userRecord.sessionVersion ?? 1;
    if (tokenVersion < dbVersion) {
      return null;
    }

    // Refresh roles and departments from database so role revocations/demotions apply immediately
    const [assignedRoles, assignedFunctionalRoles, assignedDepartments] = await Promise.all([
      db
        .select({ code: roles.code })
        .from(userRoles)
        .innerJoin(roles, eq(userRoles.roleId, roles.id))
        .where(eq(userRoles.userId, tokenUser.id)),
      db
        .select({ code: functionalRoles.code })
        .from(userFunctionalRoleAssignments)
        .innerJoin(
          functionalRoles,
          eq(userFunctionalRoleAssignments.functionalRoleId, functionalRoles.id)
        )
        .where(
          and(
            eq(userFunctionalRoleAssignments.userId, tokenUser.id),
            eq(functionalRoles.active, true)
          )
        ),
      db
        .select({ id: departments.id, code: departments.code })
        .from(userDepartments)
        .innerJoin(departments, eq(userDepartments.departmentId, departments.id))
        .where(eq(userDepartments.userId, tokenUser.id))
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
      ...tokenUser,
      roles: Array.from(combinedRoles),
      departmentIds: assignedDepartments.map((d) => d.id),
      departmentCodes: assignedDepartments.map((d) => d.code),
      sessionVersion: dbVersion
    };
  } catch (error) {
    if (!isProd && isDemo) {
      return tokenUser;
    }
    console.error(
      "[Auth] Session validation failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return null;
  }
}

export async function revokeUserSessions(userId: string): Promise<void> {
  if (!process.env.DATABASE_URL) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("DATABASE_URL is required to revoke user sessions in production");
    }
    return;
  }
  try {
    const db = getDb();
    await db
      .update(users)
      .set({
        sessionVersion: sql`${users.sessionVersion} + 1`,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));
  } catch (error) {
    console.error(
      "[Auth] Failed to revoke user sessions:",
      error instanceof Error ? error.message : "unknown"
    );
    throw error;
  }
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const store = await cookies();
  const tokenUser = await readSessionToken(store.get(sessionCookieName())?.value);
  if (!tokenUser) return null;
  return validateSessionUser(tokenUser);
}

export async function requireUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requirePermission(permission: Permission): Promise<AuthenticatedUser> {
  const user = await requireUser();
  if (!hasPermission(user.roles, permission)) {
    await auditService.record({
      actorId: user.id,
      action: "PERMISSION_DENIED",
      resourceType: "permission",
      resourceId: permission,
      outcome: "DENIED"
    });
    redirect("/app/forbidden");
  }
  return user;
}
