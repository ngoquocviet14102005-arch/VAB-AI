import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { AuthenticatedUser } from "../domain/types";
import { hasPermission, type Permission } from "@/modules/roles/domain/permissions";
import { auditService } from "@/modules/audit/application/audit-service";
import { readSessionToken } from "./token";

export { createSessionToken, readSessionToken } from "./token";

export function sessionCookieName(): string {
  return process.env.AUTH_COOKIE_NAME ?? "vab_session";
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const store = await cookies();
  return readSessionToken(store.get(sessionCookieName())?.value);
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
