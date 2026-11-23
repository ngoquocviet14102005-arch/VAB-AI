export const ROLE_CODES = ["EMPLOYEE", "MANAGER", "ADMIN", "SYSTEM_ADMIN", "AUDITOR"] as const;
export type RoleCode = (typeof ROLE_CODES)[number];

export const PERMISSIONS = [
  /** Business workspace: assistant chat, cases, conversation history. */
  "workspace:access",
  /** Search and read documents the document-level policy allows. */
  "documents:read",
  /** Upload, edit, re-permission and version documents (department-scoped unless ADMIN). */
  "documents:manage",
  /** Control plane: users, organization, delegations, policies, simulator. */
  "admin:access",
  /** Read the audit log. */
  "audit:read"
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const rolePermissions: Record<RoleCode, ReadonlySet<Permission>> = {
  EMPLOYEE: new Set(["workspace:access", "documents:read"]),
  MANAGER: new Set(["workspace:access", "documents:read", "documents:manage"]),
  ADMIN: new Set(PERMISSIONS),
  // Separation of duties: the control-plane role administers access but neither reads nor manages business
  // documents, and does not use the business workspace.
  SYSTEM_ADMIN: new Set(["admin:access", "audit:read"]),
  // Internal audit reads documents (per document policy) and the audit log, and changes nothing.
  AUDITOR: new Set(["workspace:access", "documents:read", "audit:read"])
};

/**
 * Organization positions that carry line-management duties. Holding one (primary or not) grants the MANAGER
 * system role, so department heads and deputies get manager features without a separate role assignment.
 */
export const MANAGERIAL_POSITION_CODES: ReadonlySet<string> = new Set([
  "DIVISION_HEAD",
  "DIVISION_DEPUTY_HEAD",
  "CENTER_HEAD",
  "DEPARTMENT_HEAD",
  "DEPARTMENT_DEPUTY_HEAD"
]);

export function hasRole(roles: readonly RoleCode[], role: RoleCode): boolean {
  return roles.includes(role);
}

export function hasPermission(roles: readonly RoleCode[], permission: Permission): boolean {
  return roles.some((role) => rolePermissions[role]?.has(permission) ?? false);
}

/** Where to land a user after login or when they open an area they cannot use. */
export function homePathFor(roles: readonly RoleCode[]): string {
  if (hasPermission(roles, "workspace:access")) return "/app";
  if (hasPermission(roles, "admin:access")) return "/app/admin";
  if (hasPermission(roles, "audit:read")) return "/app/audit";
  return "/app/settings";
}
