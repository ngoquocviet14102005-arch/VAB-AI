import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { hasPermission } from "@/modules/roles/domain/permissions";
import { isWithinClassification, type SecurityClassification } from "./governance";

export type DocumentAcl = {
  effect: "ALLOW" | "DENY";
  roleCode?: string | null;
  departmentId?: string | null;
  userId?: string | null;
};

export type DocumentAccessResource = {
  classification: SecurityClassification;
  ownerId?: string | null;
  ownerDepartmentId?: string | null;
  permissions: readonly DocumentAcl[];
};

export function userClearance(user: AuthenticatedUser): SecurityClassification {
  if (user.roles.includes("ADMIN")) return "RESTRICTED";
  if (user.roles.includes("MANAGER")) return "CONFIDENTIAL";
  return "INTERNAL";
}

function matches(user: AuthenticatedUser, acl: DocumentAcl): boolean {
  return Boolean(
    (acl.userId && acl.userId === user.id) ||
    (acl.roleCode && user.roles.some((role) => role === acl.roleCode)) ||
    (acl.departmentId && user.departmentIds.includes(acl.departmentId))
  );
}

/** Deny overrides allow. Admins manage documents but do not silently bypass document ACLs. */
export function canUserViewDocument(
  user: AuthenticatedUser,
  resource: DocumentAccessResource
): boolean {
  if (!isWithinClassification(userClearance(user), resource.classification)) return false;
  const matching = resource.permissions.filter((permission) => matches(user, permission));
  if (matching.some((permission) => permission.effect === "DENY")) return false;
  if (matching.some((permission) => permission.effect === "ALLOW")) return true;
  return (
    resource.ownerId === user.id ||
    Boolean(resource.ownerDepartmentId && user.departmentIds.includes(resource.ownerDepartmentId))
  );
}

/**
 * Who may upload, edit, re-permission or change versions of a document owned by `ownerDepartmentId`.
 * ADMIN manages every document. Other holders of `documents:manage` (MANAGER, including department heads)
 * manage only documents owned by one of their own departments. Everyone else, SYSTEM_ADMIN included, manages none.
 */
export function canManageDocumentsOf(
  user: AuthenticatedUser,
  ownerDepartmentId: string | null | undefined
): boolean {
  if (user.roles.includes("ADMIN")) return true;
  if (!hasPermission(user.roles, "documents:manage")) return false;
  return Boolean(ownerDepartmentId && user.departmentIds.includes(ownerDepartmentId));
}

export class DocumentManagementDeniedError extends Error {
  constructor() {
    super("You can only manage documents owned by your department.");
  }
}
