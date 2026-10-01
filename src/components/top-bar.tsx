"use client";

import { usePathname } from "next/navigation";
import { Menu, MessageSquare, Search } from "lucide-react";
import Link from "next/link";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";

const pageTitles: Record<string, string> = {
  "/app": "Hỏi trợ lý",
  "/app/cases": "Quản lý tình huống",
  "/app/knowledge": "Kho tri thức",
  "/app/documents": "Quản trị tài liệu",
  "/app/history": "Lịch sử hội thoại",
  "/app/admin": "Quản trị hệ thống",
  "/app/audit": "Nhật ký kiểm toán",
  "/app/settings": "Cài đặt tài khoản"
};

export function TopBar({ user, onMenu }: { user: AuthenticatedUser; onMenu(): void }) {
  const pathname = usePathname();
  const currentTitle = pageTitles[pathname] ?? "VAB Intelligence";

  return (
    <header className="glass sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E6EBF2] bg-white/90 px-4 backdrop-blur-md">
      {/* Left section: mobile hamburger + title */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenu}
          className="rounded-lg p-1.5 text-[#102D5C] hover:bg-[#F0F4FA] lg:hidden"
          aria-label="Mở menu"
        >
          <Menu size={20} />
        </button>

        <div className="flex items-center gap-2">
          {pathname === "/app" ? (
            <div className="flex items-center gap-2 text-sm font-semibold text-[#102D5C]">
              <MessageSquare size={16} className="text-[#1756A9]" />
              <span>Trợ lý VAB</span>
            </div>
          ) : (
            <span className="text-sm font-semibold text-[#102D5C]">{currentTitle}</span>
          )}
        </div>
      </div>

      {/* Right section: actions & user profile */}
      <div className="flex items-center gap-2">
        <Link
          href="/app/knowledge"
          className="rounded-lg p-2 text-[#667085] transition-colors hover:bg-[#F0F4FA] hover:text-[#102D5C]"
          aria-label="Mở tìm kiếm tri thức"
          title="Tìm kiếm tri thức"
        >
          <Search size={18} />
        </Link>

        <div className="ml-1 flex items-center gap-2.5 border-l border-[#E6EBF2] pl-3">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-[#1756A9] text-xs font-semibold text-white">
            {user.firstName.charAt(0)}
            {user.lastName.charAt(0)}
          </div>
          <div className="hidden leading-tight md:block">
            <span className="block text-xs font-semibold text-[#14213D]">
              {user.firstName} {user.lastName}
            </span>
            <span className="block text-[11px] text-[#667085]">
              {user.roles.includes("ADMIN") ? "Quản trị" : "Nhân viên"}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
