import "server-only";
import { NextResponse } from "next/server";
import { getCurrentUser } from "./session";
import { hasPermission, type Permission } from "@/modules/roles/domain/permissions";
import { auditService } from "@/modules/audit/application/audit-service";

export async function authorizeApi(permission: Permission) {
  const user = await getCurrentUser();
  if (!user) {
    return {
      response: NextResponse.json({ error: "Authentication required." }, { status: 401 })
    } as const;
  }
  if (!hasPermission(user.roles, permission)) {
    await auditService.record({
      actorId: user.id,
      action: "PERMISSION_DENIED",
      resourceType: "permission",
      resourceId: permission,
      outcome: "DENIED"
    });
    return {
      response: NextResponse.json({ error: "You do not have permission." }, { status: 403 })
    } as const;
  }
  return { user } as const;
}
