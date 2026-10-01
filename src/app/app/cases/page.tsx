import { PageHeader } from "@/components/page-header";
import { CaseWorkspace } from "@/components/case-workspace";
import { requireUser } from "@/modules/auth/application/session";
import { getDb } from "@/modules/database/client";
import { departments } from "@/modules/database/schema";
import { inArray } from "drizzle-orm";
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
        eyebrow="Vận hành"
        title="Tình huống"
        description="Quản lý tình huống nghiệp vụ và dòng sự kiện có thể truy vết."
      />
      <CaseWorkspace departments={visibleDepartments} />
    </>
  );
}
