import { PageHeader } from "@/components/page-header";
import { delegationService } from "@/modules/authorization/application/delegation-service";
import { DelegationsView } from "@/components/admin/delegations-view";
import { getDb } from "@/modules/database/client";
import { users, orgUnits, positions, functionalRoles } from "@/modules/database/schema";
import { eq } from "drizzle-orm";

export default async function AdminDelegationsPage() {
  const db = getDb();

  const [initialDelegations, allUsers, allUnits, allPositions, allRoles] = await Promise.all([
    delegationService.listDelegations(),
    db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName
      })
      .from(users)
      .where(eq(users.active, true)),
    db
      .select({
        id: orgUnits.id,
        code: orgUnits.code,
        name: orgUnits.name,
        type: orgUnits.type
      })
      .from(orgUnits)
      .where(eq(orgUnits.active, true)),
    db
      .select({
        id: positions.id,
        code: positions.code,
        name: positions.name,
        level: positions.level
      })
      .from(positions)
      .where(eq(positions.active, true)),
    db
      .select({
        id: functionalRoles.id,
        code: functionalRoles.code,
        name: functionalRoles.name
      })
      .from(functionalRoles)
      .where(eq(functionalRoles.active, true))
  ]);

  const userOptions = allUsers.map((u) => ({
    id: u.id,
    email: u.email,
    name: `${u.firstName} ${u.lastName}`.trim()
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vận hành & Quản trị phân quyền"
        title="Quản lý Ủy quyền Tạm thời (Temporary Delegations)"
        description="Thiết lập, theo dõi và thu hồi ủy quyền truy cập có thời hạn. Bảo đảm nguyên tắc giới hạn thẩm quyền: không vượt quyền người ủy quyền, không ủy quyền nhóm giới hạn, và bảo lưu quyền từ chối tuyệt đối."
      />
      <DelegationsView
        initialDelegations={initialDelegations}
        users={userOptions}
        orgUnits={allUnits}
        positions={allPositions}
        functionalRoles={allRoles}
      />
    </div>
  );
}
