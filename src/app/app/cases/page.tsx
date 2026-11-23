import { CaseWorkspace } from "@/components/case-workspace";
import { EmptyState } from "@/components/states";
import { requireArea } from "@/modules/auth/application/session";
import { getDb } from "@/modules/database/client";
import { departments } from "@/modules/database/schema";
import { inArray } from "drizzle-orm";

export default async function Page() {
  const user = await requireArea("workspace:access");
  let visibleDepartments: { id: string; name: string }[] = [];
  let departmentsAvailable = true;

  try {
    visibleDepartments = user.roles.includes("ADMIN")
      ? await getDb().select({ id: departments.id, name: departments.name }).from(departments)
      : user.departmentIds.length
        ? await getDb()
            .select({ id: departments.id, name: departments.name })
            .from(departments)
            .where(inArray(departments.id, user.departmentIds))
        : [];
  } catch {
    departmentsAvailable = false;
    console.error("Cases page department lookup unavailable");
  }

  if (!departmentsAvailable) {
    return (
      <div role="alert" className="chat-workspace w-full max-w-[930px] mx-auto py-1">
        <header className="workspace-heading mb-6">
          <h1 className="text-[25px] font-semibold tracking-[-0.03em] leading-[1.3] text-[var(--ink)]">
            Tình huống nghiệp vụ
          </h1>
          <p className="text-[12px] text-[var(--muted)] mt-2">
            Theo dõi thông tin cần bổ sung và căn cứ cho bước xử lý tiếp theo.
          </p>
        </header>
        <EmptyState
          title="Chưa thể mở danh sách tình huống"
          description="Dịch vụ tạm thời không khả dụng. Vui lòng thử lại sau."
          action={
            <form action="/app/cases" method="get" className="mt-4">
              <button type="submit" className="btn-secondary">
                Thử lại
              </button>
            </form>
          }
        />
      </div>
    );
  }

  return <CaseWorkspace departments={visibleDepartments} />;
}
