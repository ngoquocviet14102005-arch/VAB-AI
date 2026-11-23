import { requireUser } from "@/modules/auth/application/session";
import { PageHeader } from "@/components/page-header";
import { Building2, Mail, Shield, User } from "lucide-react";

export const metadata = {
  title: "Cài đặt tài khoản · VAB Intelligence"
};

export default async function SettingsPage() {
  const user = await requireUser();

  const roleLabel =
    user.roles.includes("ADMIN") || user.roles.includes("SYSTEM_ADMIN")
      ? "Quản trị viên hệ thống"
      : user.roles.includes("AUDITOR")
        ? "Kiểm toán viên"
        : user.roles.includes("MANAGER")
          ? "Quản lý nghiệp vụ"
          : "Chuyên viên nghiệp vụ";

  const departmentLabel =
    user.departmentCodes && user.departmentCodes.length > 0
      ? user.departmentCodes.join(", ")
      : "Hội sở chính";

  return (
    <div className="page-container max-w-4xl py-6">
      <PageHeader
        eyebrow="Tài khoản cá nhân"
        title="Cài đặt"
        description="Thông tin tài khoản, phạm vi phân quyền và quản lý phiên đăng nhập an toàn."
      />

      <div className="mt-6 space-y-6">
        {/* User Information Card */}
        <section className="surface-card p-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#667085]">
            Thông tin nhân sự
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-xl border border-[#E6EBF2] bg-[#F8FAFD] p-3.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#EBF3FC] text-[#1756A9]">
                <User size={18} />
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-medium text-[#667085]">Họ và tên</span>
                <span className="block truncate text-sm font-bold text-[#102D5C]">
                  {user.firstName} {user.lastName}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-[#E6EBF2] bg-[#F8FAFD] p-3.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#EBF3FC] text-[#1756A9]">
                <Mail size={18} />
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-medium text-[#667085]">Email nội bộ</span>
                <span className="block truncate text-sm font-semibold text-[#102D5C]">
                  {user.email}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-[#E6EBF2] bg-[#F8FAFD] p-3.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
                <Shield size={18} />
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-medium text-[#667085]">
                  Vai trò ủy quyền
                </span>
                <span className="block truncate text-sm font-semibold text-[#102D5C]">
                  {roleLabel}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-[#E6EBF2] bg-[#F8FAFD] p-3.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-[#2588E8]">
                <Building2 size={18} />
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-medium text-[#667085]">
                  Phòng ban trực thuộc
                </span>
                <span className="block truncate text-sm font-semibold text-[#102D5C]">
                  {departmentLabel}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Session & Security Section */}
        <section className="surface-card p-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#667085]">
            Phiên làm việc & Bảo mật
          </h2>
          <p className="mt-1 text-xs text-[#667085]">
            Phiên làm việc hiện tại được mã hóa theo tiêu chuẩn an toàn thông tin VietABank.
          </p>

          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[#E6EBF2] bg-[#F8FAFD] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="block text-sm font-semibold text-[#102D5C]">
                Thiết bị và phiên đăng nhập hiện hành
              </span>
              <span className="block text-xs text-emerald-700 font-medium">
                ● Đang kết nối an toàn (Phiên nội bộ)
              </span>
            </div>

            <form action="/api/auth/logout" method="post">
              <button
                type="submit"
                className="btn-secondary min-h-9 border-red-200 text-xs font-semibold text-[#EC2938] hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-[#EC2938]"
              >
                Đăng xuất
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
