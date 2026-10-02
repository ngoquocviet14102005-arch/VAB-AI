import { PageHeader } from "@/components/page-header";
import { adminService } from "@/modules/admin/application/admin-service";
import { RestrictedGroupsView } from "@/components/admin/restricted-groups-view";
import { getDb } from "@/modules/database/client";
import { users } from "@/modules/database/schema";

export default async function AdminRestrictedGroupsPage() {
  const db = getDb();

  const [initialGroups, userRows] = await Promise.all([
    adminService.getRestrictedGroupsList(),
    db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName
      })
      .from(users)
  ]);

  const allUsers = userRows.map((u) => ({
    id: u.id,
    email: u.email,
    name: `${u.firstName} ${u.lastName}`
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nhóm quyền đặc biệt"
        title="Quản lý Nhóm Giới hạn (Restricted Groups)"
        description="Kiểm soát tư cách thành viên cho các nhóm bảo mật độc lập: Kiểm toán nội bộ, Nhân sự nhạy cảm, Pháp chế tuân thủ và HĐQT. Nghiêm cấm mọi cơ chế vượt quyền tự động."
      />
      <RestrictedGroupsView initialGroups={initialGroups} allUsers={allUsers} />
    </div>
  );
}
