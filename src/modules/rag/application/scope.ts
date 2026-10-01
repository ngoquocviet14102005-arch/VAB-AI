import "server-only";
import { sql } from "drizzle-orm";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { userClearance } from "@/modules/documents/domain/access-policy";

/** SQL equivalent of canUserViewDocument. The caller owns aliases d and v. */
export function documentAuthorizationScope(user: AuthenticatedUser) {
  const clearance = ["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"];
  const allowed = clearance.slice(0, clearance.indexOf(userClearance(user)) + 1);
  const roles = user.roles.length
    ? sql.join(
        user.roles.map((role) => sql`${role}`),
        sql`, `
      )
    : sql`NULL::text`;
  const departments = user.departmentIds.length
    ? sql.join(
        user.departmentIds.map((id) => sql`${id}::uuid`),
        sql`, `
      )
    : sql`NULL::uuid`;
  const matching = sql`(p.user_id = ${user.id}::uuid or p.department_id in (${departments})
    or p.role_id in (select id from roles where code::text in (${roles})))`;
  return sql`d.classification::text in (${sql.join(
    allowed.map((c) => sql`${c}`),
    sql`, `
  )})
    and not exists(select 1 from document_permissions p where p.document_id=d.id and p.effect='DENY' and ${matching})
    and (d.owner_id=${user.id}::uuid or d.owner_department_id in (${departments})
      or exists(select 1 from document_permissions p where p.document_id=d.id and p.effect='ALLOW' and ${matching}))`;
}

export function authorizedScope(user: AuthenticatedUser, now = new Date()) {
  return sql`${documentAuthorizationScope(user)}
    and d.status='ACTIVE' and d.ai_processing_allowed=true
    and (d.effective_at is null or d.effective_at <= ${now.toISOString()}::timestamptz)
    and (d.expires_at is null or d.expires_at > ${now.toISOString()}::timestamptz)
    and v.status='ACTIVE' and v.processing_status='INDEX_READY'`;
}
