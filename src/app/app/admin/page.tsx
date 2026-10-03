import { PageHeader } from "@/components/page-header";
import {
  Building2,
  Users,
  Briefcase,
  Shield,
  ShieldAlert,
  FileKey,
  Layers,
  Sparkles,
  UserCheck
} from "lucide-react";
import { adminService } from "@/modules/admin/application/admin-service";
import { EmbeddingDiagnostics } from "@/components/embedding-diagnostics";
import Link from "next/link";

export default async function AdminOverviewPage() {
  const stats = await adminService.getOverviewStats();

  const statCards = [
    {
      title: "Đơn vị tổ chức",
      value: stats.orgUnits.total,
      subtitle: `${stats.orgUnits.officialSkeleton} Khung chính thức • ${stats.orgUnits.pilotDemo} Thử nghiệm KHDN`,
      icon: Building2,
      href: "/app/admin/organization",
      accent: "bg-blue-50 text-[#1756A9]"
    },
    {
      title: "Người dùng hệ thống",
      value: stats.users.total,
      subtitle: `${stats.users.withV2Assignments} đã gán quyền V2`,
      icon: Users,
      href: "/app/admin/users",
      accent: "bg-indigo-50 text-indigo-700"
    },
    {
      title: "Chức danh tổ chức",
      value: stats.positions.total,
      subtitle: "Phân cấp từ Tổng giám đốc đến Chuyên viên",
      icon: Briefcase,
      href: "/app/admin/users",
      accent: "bg-cyan-50 text-cyan-700"
    },
    {
      title: "Vai trò chức năng",
      value: stats.functionalRoles.total,
      subtitle: "Tách biệt khỏi phòng ban (KHDN, Rủi ro...)",
      icon: Shield,
      href: "/app/admin/users",
      accent: "bg-emerald-50 text-emerald-700"
    },
    {
      title: "Nhóm quyền giới hạn",
      value: stats.restrictedGroups.total,
      subtitle: "Kiểm toán, Nhân sự, Pháp chế, HĐQT",
      icon: ShieldAlert,
      href: "/app/admin/restricted-groups",
      accent: "bg-amber-50 text-amber-700"
    },
    {
      title: "Chính sách tài liệu V2",
      value: stats.policies.v2PoliciesCount,
      subtitle: `${stats.policies.totalDocuments} tổng tài liệu (${stats.policies.legacyV1Count} legacy V1)`,
      icon: FileKey,
      href: "/app/admin/policies",
      accent: "bg-purple-50 text-purple-700"
    },
    {
      title: "Ủy quyền tạm thời",
      value: stats.delegations?.active ?? 0,
      subtitle: `${stats.delegations?.total ?? 0} tổng • ${stats.delegations?.pendingApproval ?? 0} chờ duyệt`,
      icon: UserCheck,
      href: "/app/admin/delegations",
      accent: "bg-teal-50 text-teal-700"
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Quản trị phân quyền doanh nghiệp"
        title="Quản trị hệ thống"
        description="Tổng quan hệ thống phân quyền Phase 5: Cơ cấu tổ chức, Chức danh, Vai trò chức năng, Độ mật, Nhóm giới hạn và Chính sách bảo mật tài liệu."
        action={
          <Link
            href="/app/admin/simulator"
            className="btn-primary inline-flex items-center gap-2 text-xs sm:text-sm"
          >
            <Sparkles size={16} />
            <span>Mô phỏng truy cập</span>
          </Link>
        }
      />

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              href={card.href}
              className="surface-card group p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1756A9]/30 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <span className={`grid h-12 w-12 place-items-center rounded-xl ${card.accent}`}>
                  <Icon size={22} />
                </span>
                <span className="text-xs font-semibold text-[#1756A9] opacity-0 transition-opacity group-hover:opacity-100">
                  Xem chi tiết →
                </span>
              </div>
              <p className="mt-4 text-xs font-medium uppercase tracking-wider text-[#667085]">
                {card.title}
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-[#102D5C]">{card.value}</p>
              <p className="mt-1 text-xs text-[#667085]">{card.subtitle}</p>
            </Link>
          );
        })}
      </div>

      {/* Model & Architecture Summary Notice */}
      <div className="surface-card p-5">
        <div className="flex items-start gap-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-blue-50 text-[#1756A9]">
            <Layers size={20} />
          </span>
          <div className="space-y-1 text-xs leading-relaxed text-[#475467] sm:text-sm">
            <h3 className="font-semibold text-[#102D5C]">
              Mô hình Phân quyền Đa chiều Ngân hàng (Bank-Wide Multi-Dimensional Model)
            </h3>
            <p>
              Hệ thống tách biệt hoàn toàn <strong>Đơn vị tổ chức</strong> (vị trí thuộc về),{" "}
              <strong>Chức danh</strong> (cấp bậc tổ chức), <strong>Vai trò chức năng</strong>{" "}
              (trách nhiệm nghiệp vụ), <strong>Mức độ mật (Clearance)</strong> và{" "}
              <strong>Nhóm giới hạn</strong>.
            </p>
            <p className="text-xs text-[#667085]">
              Cơ cấu tổ chức hiển thị rõ ràng nhãn <code>OFFICIAL_SKELETON</code> đối với khung ngân
              hàng chính thức và <code>PILOT_DEMO</code> đối với các đơn vị thử nghiệm Khối Khách
              hàng Doanh nghiệp (KHDN).
            </p>
          </div>
        </div>
      </div>

      {/* System Diagnostics */}
      <div className="mt-8 border-t border-[#E6EBF2] pt-6">
        <h2 className="mb-3 text-sm font-semibold tracking-wide text-[#667085] uppercase">
          Chẩn đoán & Chỉ số Nền tảng
        </h2>
        <EmbeddingDiagnostics />
      </div>
    </div>
  );
}
