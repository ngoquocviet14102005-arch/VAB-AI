import { adminService } from "@/modules/admin/application/admin-service";
import { AdminOverviewView } from "@/components/admin/admin-overview-view";
import { EmbeddingDiagnostics } from "@/components/embedding-diagnostics";

export default async function AdminOverviewPage() {
  const stats = await adminService.getOverviewStats();

  return (
    <div className="space-y-6">
      <AdminOverviewView
        userCount={stats.users.total}
        usersWithV2Assignments={stats.users.withV2Assignments}
        orgCount={stats.orgUnits.total}
        docCount={stats.policies.totalDocuments}
        pendingCount={stats.delegations?.pendingApproval ?? 0}
        activeDelegationCount={stats.delegations?.active ?? 0}
        restrictedGroupCount={stats.restrictedGroups?.total ?? 0}
        functionalRoleCount={stats.functionalRoles?.total ?? 0}
        isDemo={false}
        showHeaderAndNav={false}
      />

      {/* System Diagnostics */}
      <div className="mt-8 border-t border-[var(--line)] pt-6">
        <h2 className="mb-3 text-sm font-semibold tracking-wide text-[var(--muted)] uppercase">
          Chẩn đoán & Chỉ số Nền tảng
        </h2>
        <EmbeddingDiagnostics />
      </div>
    </div>
  );
}
