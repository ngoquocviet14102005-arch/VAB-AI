import { PageHeader } from "@/components/page-header";
import { adminService } from "@/modules/admin/application/admin-service";
import { DocumentPoliciesView } from "@/components/admin/document-policies-view";
import { getDb } from "@/modules/database/client";
import {
  orgUnits,
  positions,
  functionalRoles,
  restrictedGroups,
  users
} from "@/modules/database/schema";

export default async function AdminPoliciesPage() {
  const db = getDb();

  const [initialPolicies, orgUnitRows, positionRows, roleRows, groupRows, userRows] =
    await Promise.all([
      adminService.getDocumentPoliciesList(),
      db.select({ id: orgUnits.id, code: orgUnits.code, name: orgUnits.name }).from(orgUnits),
      db.select({ id: positions.id, code: positions.code, name: positions.name }).from(positions),
      db
        .select({ id: functionalRoles.id, code: functionalRoles.code, name: functionalRoles.name })
        .from(functionalRoles),
      db
        .select({
          id: restrictedGroups.id,
          code: restrictedGroups.code,
          name: restrictedGroups.name
        })
        .from(restrictedGroups),
      db
        .select({
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName
        })
        .from(users)
    ]);

  const uniqueOrgUnits = Array.from(new Map(orgUnitRows.map((u) => [u.id, u])).values());
  const uniquePositions = Array.from(new Map(positionRows.map((p) => [p.id, p])).values());
  const uniqueRoles = Array.from(new Map(roleRows.map((r) => [r.id, r])).values());
  const uniqueGroups = Array.from(new Map(groupRows.map((g) => [g.id, g])).values());
  const uniqueUsers = Array.from(new Map(userRows.map((u) => [u.id, u])).values());

  const allUsers = uniqueUsers.map((u) => ({
    id: u.id,
    email: u.email,
    name: `${u.firstName} ${u.lastName}`
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Chính sách tài liệu"
        title="Quản lý Chính sách Phân quyền Tài liệu"
        description="Thiết lập quyền truy cập tài liệu: Đơn vị sở hữu, Đơn vị được phép, Cấp dưới trực thuộc, Độ mật tối thiểu, Nhóm giới hạn và Quy tắc từ chối đích danh."
      />
      <DocumentPoliciesView
        initialPolicies={initialPolicies}
        allOrgUnits={uniqueOrgUnits}
        allPositions={uniquePositions}
        allFunctionalRoles={uniqueRoles}
        allRestrictedGroups={uniqueGroups}
        allUsers={allUsers}
      />
    </div>
  );
}
