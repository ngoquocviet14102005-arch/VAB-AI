import { KnowledgeWorkspace } from "@/components/knowledge-workspace";
import { EmptyState } from "@/components/states";
import { requireArea } from "@/modules/auth/application/session";
import { getDb } from "@/modules/database/client";
import { departments } from "@/modules/database/schema";
import { inArray } from "drizzle-orm";
import { hasPermission } from "@/modules/roles/domain/permissions";

export default async function Page() {
  const user = await requireArea("documents:read");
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
    console.error("Knowledge page department lookup unavailable");
  }

  if (!departmentsAvailable) {
    return (
      <div role="alert" className="chat-workspace w-full max-w-[930px] mx-auto py-1">
        <header className="workspace-heading mb-6">
          <h1 className="text-[25px] font-semibold tracking-[-0.03em] leading-[1.3] text-[var(--ink)]">
            Kho tri thức
          </h1>
          <p className="text-[12px] text-[var(--muted)] mt-2">
            Tra cứu tài liệu và mở đúng trích đoạn để đối chiếu.
          </p>
        </header>
        <EmptyState
          title="Chưa thể mở kho tri thức"
          description="Dịch vụ tạm thời không khả dụng. Vui lòng thử lại sau."
          action={
            <form action="/app/knowledge" method="get" className="mt-4">
              <button type="submit" className="btn-secondary">
                Thử lại
              </button>
            </form>
          }
        />
      </div>
    );
  }

  return (
    <KnowledgeWorkspace
      departments={visibleDepartments}
      historicalAllowed={user.roles.some((role) => role === "MANAGER" || role === "ADMIN")}
      canManageDocuments={
        hasPermission(user.roles, "documents:manage") &&
        (user.roles.includes("ADMIN") || user.departmentIds.length > 0)
      }
    />
  );
}
