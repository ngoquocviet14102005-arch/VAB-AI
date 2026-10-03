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

export function AdminNavTabs() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin Navigation"
      className="mb-6 flex flex-wrap items-center gap-1.5 border-b border-[#E6EBF2] pb-3"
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
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm",
              isActive
                ? "bg-[#1756A9] text-white shadow-xs"
                : "text-[#475467] hover:bg-[#F2F6FB] hover:text-[#102D5C]"
            )}
          >
            <Icon size={16} className={isActive ? "text-white" : "text-[#667085]"} />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
