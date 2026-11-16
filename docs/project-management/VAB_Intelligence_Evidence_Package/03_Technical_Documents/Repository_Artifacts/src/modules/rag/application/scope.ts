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

/**
 * Candidate discovery SQL scope.
 *
 * For legacy V1 documents (no document_access_policies row):
 *   Applies proven Phase 4 RBAC: classification, owner/department/permissions, no DENY.
 *
 * For Phase 5 V2 documents (document_access_policies row exists):
 *   Makes candidate discoverable for AuthorizationEngineV2 evaluation,
 *   narrowed by the non-existence of an explicit user DENY override in V2.
 *
 * Note: Absence of V2 policy NEVER broadens access; legacy documents remain strictly
 * governed by documentAuthorizationScope(user).
 */
export function candidateAuthorizationScope(user: AuthenticatedUser) {
  const v1Scope = documentAuthorizationScope(user);
  return sql`(
    (${v1Scope} and not exists (
      select 1 from document_access_policies dap where dap.document_id = d.id
    ))
    or
    (exists (
      select 1 from document_access_policies dap
      where dap.document_id = d.id
        and not exists (
          select 1 from document_policy_user_overrides dpuo
          where dpuo.policy_id = dap.id
            and dpuo.user_id = ${user.id}::uuid
            and dpuo.effect = 'DENY'
        )
    ))
  )`;
}

export function authorizedScope(user: AuthenticatedUser, now = new Date()) {
  return sql`${candidateAuthorizationScope(user)}
    and d.status='ACTIVE' and d.ai_processing_allowed=true
    and (d.effective_at is null or d.effective_at <= ${now.toISOString()}::timestamptz)
    and (d.expires_at is null or d.expires_at > ${now.toISOString()}::timestamptz)
    and v.status='ACTIVE' and v.processing_status='INDEX_READY'`;
}
