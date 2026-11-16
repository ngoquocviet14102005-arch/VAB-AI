"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Network,
  Users,
  ShieldAlert,
  FileKey,
  Compass,
  UserCheck
} from "lucide-react";
import { cn } from "@/lib/utils";

const adminTabs = [
  { label: "Tổng quan", href: "/app/admin", icon: LayoutDashboard, exact: true },
  { label: "Cơ cấu tổ chức", href: "/app/admin/organization", icon: Network },
  { label: "Người dùng & Phân quyền", href: "/app/admin/users", icon: Users },
  { label: "Ủy quyền", href: "/app/admin/delegations", icon: UserCheck },
  { label: "Chính sách tài liệu", href: "/app/admin/policies", icon: FileKey },
  { label: "Nhóm giới hạn", href: "/app/admin/restricted-groups", icon: ShieldAlert },
  { label: "Mô phỏng truy cập", href: "/app/admin/simulator", icon: Compass }
];

export function AdminNavTabs({ currentPath }: { currentPath?: string } = {}) {
  const routerPathname = usePathname();
  const pathname = currentPath ?? routerPathname ?? "";

  return (
    <nav
      aria-label="Điều hướng quản trị"
      className="admin-tabs mb-6 flex items-center gap-1 overflow-x-auto border-b border-[var(--line)] pb-2.5 scrollbar-thin"
    >
      {adminTabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-2 rounded-[7px] px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors",
              isActive
                ? "bg-[var(--art-fill,#e2ecf9)] text-[var(--blue,#1756a9)] font-semibold"
                : "text-[var(--muted,#61718a)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]"
            )}
          >
            <Icon size={16} className={isActive ? "text-[var(--blue,#1756a9)]" : "text-[var(--muted,#61718a)]"} />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
