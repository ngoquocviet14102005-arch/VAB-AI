import { requirePermission } from "@/modules/auth/application/session";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";
export default async function AuditPage() {
  await requirePermission("audit:read");
  return (
    <>
      <PageHeader
        eyebrow="An toàn"
        title="Nhật ký kiểm toán"
        description="Hoạt động xác thực, truy cập quản trị và từ chối quyền sẽ được ghi nhận tại đây."
      />
      <EmptyState
        title="Chưa tải dữ liệu kiểm toán"
        description="Giao diện truy vấn và bộ lọc kiểm toán được lên kế hoạch cho giai đoạn tiếp theo."
      />
    </>
  );
}
