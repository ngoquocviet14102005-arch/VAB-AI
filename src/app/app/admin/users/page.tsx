import { PageHeader } from "@/components/page-header";
import { adminService } from "@/modules/admin/application/admin-service";
import { UsersAdminView } from "@/components/admin/users-admin-view";
import { getDb } from "@/modules/database/client";
import { orgUnits, positions, functionalRoles, restrictedGroups } from "@/modules/database/schema";
import { OFFICIAL_VAB_SKELETON_NODES } from "@/modules/authorization/infrastructure/seed-data";

export default async function AdminUsersPage() {
  const db = getDb();
  const officialCodes = new Set(OFFICIAL_VAB_SKELETON_NODES.map((n) => n.code));

  const [initialUsers, orgUnitRows, positionRows, roleRows, groupRows] = await Promise.all([
    adminService.getUsersAndAssignments(),
    db.select({ id: orgUnits.id, code: orgUnits.code, name: orgUnits.name }).from(orgUnits),
    db.select({ id: positions.id, code: positions.code, name: positions.name }).from(positions),
    db
      .select({ id: functionalRoles.id, code: functionalRoles.code, name: functionalRoles.name })
      .from(functionalRoles),
    db
      .select({ id: restrictedGroups.id, code: restrictedGroups.code, name: restrictedGroups.name })
      .from(restrictedGroups)
  ]);

  const uniqueOrgUnits = Array.from(new Map(orgUnitRows.map((u) => [u.id, u])).values());
  const uniquePositions = Array.from(new Map(positionRows.map((p) => [p.id, p])).values());
  const uniqueRoles = Array.from(new Map(roleRows.map((r) => [r.id, r])).values());
  const uniqueGroups = Array.from(new Map(groupRows.map((g) => [g.id, g])).values());

  const allOrgUnits = uniqueOrgUnits.map((u) => ({
    id: u.id,
    code: u.code,
    name: u.name,
    provenance: officialCodes.has(u.code) ? "OFFICIAL_SKELETON" : "PILOT_DEMO"
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Người dùng & Phân quyền"
        title="Quản lý Phân quyền Người dùng"
        description="Gán Đơn vị công tác, Chức danh tổ chức, Vai trò chức năng, Mức độ mật và Nhóm quyền đặc biệt cho cán bộ nhân viên."
      />
      <UsersAdminView
        initialUsers={initialUsers}
        allOrgUnits={allOrgUnits}
        allPositions={uniquePositions}
        allFunctionalRoles={uniqueRoles}
        allRestrictedGroups={uniqueGroups}
      />
    </div>
  );
}
