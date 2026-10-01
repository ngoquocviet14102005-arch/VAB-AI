import { PageHeader } from "@/components/page-header";
import { KnowledgeWorkspace } from "@/components/knowledge-workspace";
import { requireUser } from "@/modules/auth/application/session";
import { getDb } from "@/modules/database/client";
import { departments } from "@/modules/database/schema";
import { inArray } from "drizzle-orm";
import { hasPermission } from "@/modules/roles/domain/permissions";
export default async function Page() {
  const user = await requireUser();
  const visibleDepartments = user.roles.includes("ADMIN")
    ? await getDb().select({ id: departments.id, name: departments.name }).from(departments)
    : user.departmentIds.length
      ? await getDb()
          .select({ id: departments.id, name: departments.name })
          .from(departments)
          .where(inArray(departments.id, user.departmentIds))
      : [];
  return (
    <>
      <PageHeader
        eyebrow="Tri thức"
        title="Kho tri thức"
        description="Khám phá kiến thức đã duyệt trong phạm vi quyền truy cập."
      />
      <KnowledgeWorkspace
        departments={visibleDepartments}
        historicalAllowed={user.roles.some((role) => role === "MANAGER" || role === "ADMIN")}
        canManageDocuments={hasPermission(user.roles, "documents:manage")}
      />
    </>
  );
}
