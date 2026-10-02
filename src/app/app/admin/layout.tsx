import { requirePermission } from "@/modules/auth/application/session";
import { auditService } from "@/modules/audit/application/audit-service";
import { AdminNavTabs } from "@/components/admin/admin-nav-tabs";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePermission("admin:access");

  await auditService.record({
    actorId: user.id,
    action: "ADMIN_ACCESS",
    resourceType: "admin_workspace",
    outcome: "SUCCESS"
  });

  return (
    <div className="space-y-6">
      <AdminNavTabs />
      {children}
    </div>
  );
}
