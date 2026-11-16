import { redirect } from "next/navigation";
import Image from "next/image";
import { LoginForm } from "@/components/login-form";
import { getCurrentUser } from "@/modules/auth/application/session";

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  if (await getCurrentUser()) redirect("/app");
  const { from } = await searchParams;

  return (
    <main className="flex min-h-dvh flex-col lg:flex-row bg-[#F5F8FC]">
      {/* Left Brand Panel */}
      <section className="relative flex flex-col justify-between overflow-hidden bg-[#102D5C] p-8 text-white sm:p-12 lg:w-1/2 lg:min-h-dvh xl:p-16">
        {/* Subtle background ambient waves */}
        <div className="pointer-events-none absolute -left-20 -top-20 h-96 w-96 rounded-full bg-[#1756A9]/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -right-20 h-96 w-96 rounded-full bg-[#38C6F4]/15 blur-3xl" />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3">
          <Image
            src="/brand/vietabank-logo.png"
            alt="VietABank"
            width={44}
            height={44}
            priority
            className="h-11 w-11 rounded-lg object-contain bg-white/10 p-0.5"
          />
          <div>
            <strong className="block text-lg font-bold tracking-tight text-white">
              VAB Intelligence
            </strong>
            <span className="text-xs text-cyan-200/90 font-medium">
              Secure Internal AI Workspace
            </span>
          </div>
        </div>

        {/* Slogan & Motto */}
        <div className="relative z-10 my-12 lg:my-auto">
          <div className="space-y-3">
            <p className="text-2xl font-bold leading-snug tracking-tight sm:text-3xl text-white">
              Tri thức nội bộ.
            </p>
            <p className="text-2xl font-bold leading-snug tracking-tight sm:text-3xl text-cyan-100">
              Hỗ trợ công việc.
            </p>
            <p className="text-2xl font-bold leading-snug tracking-tight sm:text-3xl text-white">
              An toàn & hiệu quả.
            </p>
          </div>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-slate-300">
            Hệ thống trí tuệ nhân tạo hỗ trợ tra cứu quy trình, xử lý nghiệp vụ và quản trị tri thức
            nội bộ VietABank.
          </p>
        </div>

        {/* Brand Footer */}
        <div className="relative z-10 text-xs text-slate-400">
          © 2026 Ngân hàng TMCP Việt Á · Bảo mật thông tin nội bộ
        </div>
      </section>

      {/* Right Login Panel */}
      <section className="flex flex-1 items-center justify-center p-6 sm:p-12 lg:w-1/2">
        <div className="w-full max-w-[420px] rounded-2xl border border-[#E6EBF2] bg-white p-7 sm:p-9 shadow-sm">
          <div className="mb-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#102D5C]">Đăng nhập</h1>
            <p className="mt-1 text-xs text-[#667085]">Truy cập hệ thống an toàn</p>
          </div>

          <LoginForm returnTo={from} />

          <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-[#667085]">
            <span className="h-px w-10 bg-[#E6EBF2]" />
            <span>Truy cập an toàn</span>
            <span className="h-px w-10 bg-[#E6EBF2]" />
          </div>
        </div>
      </section>
    </main>
  );
}
