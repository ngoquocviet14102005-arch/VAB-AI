import { or, sql } from "drizzle-orm";
import { cases } from "@/modules/database/schema";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";

export type CaseAccessRecord = {
  createdById: string;
  assignedToId: string | null;
  departmentId: string | null;
};

export function caseAccessScope(user: AuthenticatedUser) {
  if (user.roles.includes("ADMIN")) return sql`true`;
  const departments = user.departmentIds.length
    ? sql`${cases.departmentId} in (${sql.join(
        user.departmentIds.map((id) => sql`${id}::uuid`),
        sql`, `
      )})`
    : sql`false`;
  return or(
    sql`${cases.createdById}=${user.id}::uuid`,
    sql`${cases.assignedToId}=${user.id}::uuid`,
    departments
  )!;
}

export function canViewCase(user: AuthenticatedUser, record: CaseAccessRecord) {
  return (
    user.roles.includes("ADMIN") ||
    record.createdById === user.id ||
    record.assignedToId === user.id ||
    Boolean(record.departmentId && user.departmentIds.includes(record.departmentId))
  );
}

export function canManageCase(user: AuthenticatedUser, record: CaseAccessRecord) {
  return (
    user.roles.includes("ADMIN") ||
    record.createdById === user.id ||
    record.assignedToId === user.id ||
    (user.roles.includes("MANAGER") &&
      Boolean(record.departmentId && user.departmentIds.includes(record.departmentId)))
  );
}
