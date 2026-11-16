import { adminService } from "@/modules/admin/application/admin-service";
import { OrgTreeView } from "@/components/admin/org-tree-view";

export default async function AdminOrganizationPage() {
  const tree = await adminService.getOrgUnitsTree();

  return <OrgTreeView initialTree={tree} />;
}
