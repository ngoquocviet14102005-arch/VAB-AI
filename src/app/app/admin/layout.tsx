import { requirePermission } from "@/modules/auth/application/session";
import { auditService } from "@/modules/audit/application/audit-service";
import { AdminFrame } from "@/components/admin/admin-frame";

export { AdminFrame };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePermission("admin:access");

  await auditService.record({
    actorId: user.id,
    action: "ADMIN_ACCESS",
    resourceType: "admin_workspace",
    outcome: "SUCCESS"
  });

  return <AdminFrame>{children}</AdminFrame>;
}
