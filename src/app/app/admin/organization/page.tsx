import { PageHeader } from "@/components/page-header";
import { adminService } from "@/modules/admin/application/admin-service";
import { OrgTreeView } from "@/components/admin/org-tree-view";

export default async function AdminOrganizationPage() {
  const tree = await adminService.getOrgUnitsTree();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Cơ cấu tổ chức"
        title="Sơ đồ Phân cấp Đơn vị Tổ chức"
        description="Khung cơ cấu tổ chức phân cấp toàn hàng và các đơn vị thử nghiệm Khối KHDN. Đảm bảo phân định rõ ràng nguồn gốc dữ liệu."
      />
      <OrgTreeView initialTree={tree} />
    </div>
  );
}
