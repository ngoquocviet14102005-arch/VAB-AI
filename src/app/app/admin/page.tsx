import { requirePermission } from "@/modules/auth/application/session";
import { auditService } from "@/modules/audit/application/audit-service";
import { PageHeader } from "@/components/page-header";
import { Building2, Settings2, ShieldCheck, Users } from "lucide-react";
import { EmbeddingDiagnostics } from "@/components/embedding-diagnostics";

export default async function AdminPage() {
  const user = await requirePermission("admin:access");
  await auditService.record({
    actorId: user.id,
    action: "ADMIN_ACCESS",
    resourceType: "admin",
    outcome: "SUCCESS"
  });
  return (
    <>
      <PageHeader
        eyebrow="Quản trị"
        title="Quản trị hệ thống"
        description="Điểm mở rộng cho người dùng, vai trò, phòng ban và cấu hình quản trị."
      />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          [Users, "Người dùng", "4 tài khoản demo"],
          [ShieldCheck, "Vai trò", "3 vai trò nền tảng"],
          [Building2, "Phòng ban", "7 phòng ban"],
          [Settings2, "Cấu hình", "Sẵn sàng mở rộng"]
        ].map(([Icon, title, value]) => {
          const IconComponent = Icon as typeof Users;
          return (
            <article
              key={String(title)}
              className="surface-card group p-4 transition-colors hover:border-[#BFD8EF] sm:p-5"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-[#2588E8] transition group-hover:bg-[#1756A9] group-hover:text-white">
                <IconComponent size={20} />
              </span>
              <p className="mt-4 text-xs text-[#65758B] sm:text-sm">{String(title)}</p>
              <p className="mt-1 font-semibold text-[#102D5C]">{String(value)}</p>
            </article>
          );
        })}
      </div>
      <EmbeddingDiagnostics />
    </>
  );
}
