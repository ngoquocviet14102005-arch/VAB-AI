export interface DepartmentPrincipal {
  roles: readonly string[];
  departmentIds: readonly string[];
}

export function canAccessDepartment(principal: DepartmentPrincipal, departmentId: string): boolean {
  return principal.roles.includes("ADMIN") || principal.departmentIds.includes(departmentId);
}

export function sharesDepartment(
  a: DepartmentPrincipal,
  bDepartmentIds: readonly string[]
): boolean {
  return a.roles.includes("ADMIN") || bDepartmentIds.some((id) => a.departmentIds.includes(id));
}
