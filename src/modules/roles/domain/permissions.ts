export const ROLE_CODES = ["EMPLOYEE", "MANAGER", "ADMIN", "SYSTEM_ADMIN"] as const;
export type RoleCode = (typeof ROLE_CODES)[number];

export const PERMISSIONS = [
  "workspace:access",
  "cases:manage",
  "documents:read",
  "documents:manage",
  "admin:access",
  "audit:read"
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const rolePermissions: Record<RoleCode, ReadonlySet<Permission>> = {
  EMPLOYEE: new Set(["workspace:access", "documents:read"]),
  MANAGER: new Set(["workspace:access", "documents:read", "cases:manage", "documents:manage"]),
  ADMIN: new Set(PERMISSIONS),
  SYSTEM_ADMIN: new Set(["workspace:access", "admin:access", "audit:read"])
};

export function hasRole(roles: readonly RoleCode[], role: RoleCode): boolean {
  return roles.includes(role);
}

export function hasPermission(roles: readonly RoleCode[], permission: Permission): boolean {
  return roles.some((role) => rolePermissions[role]?.has(permission) ?? false);
}
