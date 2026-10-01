"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  BriefcaseBusiness,
  Files,
  History,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ScrollText,
  Settings,
  Shield,
  Sparkles,
  X
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import type { RoleCode } from "@/modules/roles/domain/permissions";
import { hasPermission } from "@/modules/roles/domain/permissions";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { cn } from "@/lib/utils";

type ConversationItem = {
  id: string;
  title: string;
  status: string;
  updatedAt?: string;
};

const navItems = [
  { label: "Hỏi trợ lý", href: "/app", icon: Sparkles },
  { label: "Tình huống", href: "/app/cases", icon: BriefcaseBusiness },
  { label: "Kho tri thức", href: "/app/knowledge", icon: BookOpen },
  { label: "Tài liệu", href: "/app/documents", icon: Files },
  { label: "Lịch sử", href: "/app/history", icon: History },
  { label: "Quản trị", href: "/app/admin", icon: Shield, permission: "admin:access" as const },
  { label: "Kiểm toán", href: "/app/audit", icon: ScrollText, permission: "audit:read" as const },
  { label: "Cài đặt", href: "/app/settings", icon: Settings }
];

export function AppSidebar({
  roles,
  user,
  collapsed,
  mobileOpen,
  onCollapse,
  onMobileClose
}: {
  roles: RoleCode[];
  user?: AuthenticatedUser;
  collapsed: boolean;
  mobileOpen: boolean;
  onCollapse(): void;
  onMobileClose(): void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const reduced = useReducedMotion();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);

  const refreshConversations = () => {
    fetch("/api/conversations")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) {
          setConversations(data.slice(0, 10));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshConversations();
    window.addEventListener("app:conversations-updated", refreshConversations);
    window.addEventListener("app:new-conversation", refreshConversations);
    return () => {
      window.removeEventListener("app:conversations-updated", refreshConversations);
      window.removeEventListener("app:new-conversation", refreshConversations);
    };
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onMobileClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileOpen, onMobileClose]);

  const visibleItems = navItems.filter(
    (item) => !item.permission || hasPermission(roles, item.permission)
  );

  const roleLabel = roles.includes("ADMIN")
    ? "Quản trị viên"
    : roles.includes("MANAGER")
      ? "Quản lý"
      : "Nhân viên";

  const initials = user ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}` : "AN";

  return (
    <>
      {mobileOpen && (
        <button
          aria-label="Đóng menu"
          onClick={onMobileClose}
          className="fixed inset-0 z-40 bg-[#102D5C]/40 backdrop-blur-sm lg:hidden"
        />
      )}
      <motion.aside
        style={{ width: collapsed ? 76 : 256 }}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col overflow-hidden border-r border-[#1E3A6C] bg-[#102D5C] text-white shadow-xl lg:relative lg:z-0 lg:shadow-none shrink-0",
          collapsed ? "w-[76px]" : "w-64",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
        animate={{ width: collapsed ? 76 : 256 }}
        transition={reduced ? { duration: 0 } : { duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
        aria-label="Thanh điều hướng bên"
      >
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
          <Link
            href="/app"
            className="flex items-center gap-3 overflow-hidden"
            onClick={onMobileClose}
          >
            <Image
              src="/brand/vietabank-logo.png"
              alt="VietABank"
              width={38}
              height={38}
              priority
              className="h-9 w-9 shrink-0 rounded-lg object-contain bg-white/5 p-0.5"
            />
            {!collapsed && (
              <div className="min-w-0">
                <span className="block truncate text-sm font-bold tracking-tight text-white">
                  VAB Intelligence
                </span>
                <span className="block truncate text-[10px] text-cyan-200/80">
                  Secure Internal AI Workspace
                </span>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={onMobileClose}
            aria-label="Đóng menu"
            className="ml-auto rounded-lg p-1.5 text-white/70 hover:bg-white/10 lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Primary Action: New Chat */}
        <div className="p-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              onMobileClose();
              router.push("/app");
              window.dispatchEvent(new Event("app:new-conversation"));
              router.refresh();
            }}
            title={collapsed ? "Cuộc hội thoại mới" : undefined}
            className={cn(
              "flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1756A9] text-[14px] font-medium text-white shadow-sm transition hover:bg-[#1a64c4] active:scale-[0.98]",
              collapsed ? "px-2" : "px-3"
            )}
          >
            <Plus size={16} className="text-white/90" />
            {!collapsed && <span>Cuộc hội thoại mới</span>}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="space-y-0.5 px-3 py-1 shrink-0" aria-label="Điều hướng chính">
          {visibleItems.map(({ label, href, icon: Icon }) => {
            const active = href === "/app" ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                title={collapsed ? label : undefined}
                onClick={onMobileClose}
                className={cn(
                  "group relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-white/15 text-white font-semibold"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon
                  size={16}
                  className={cn("shrink-0", active ? "text-[#38C6F4]" : "text-slate-300")}
                />
                {!collapsed && <span className="truncate">{label}</span>}
                {active && (
                  <span className="absolute right-0 top-1.5 bottom-1.5 w-1 rounded-l bg-[#38C6F4]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Recent Conversations */}
        {!collapsed && conversations.length > 0 && (
          <div
            role="complementary"
            aria-label="Lịch sử hội thoại"
            className="mt-2 flex min-h-0 flex-1 flex-col border-t border-white/10 px-3 pt-2 pb-1 hidden lg:flex"
          >
            <div className="flex shrink-0 items-center justify-between px-2 pb-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Gần đây
              </span>
              <Link
                href="/app/history"
                onClick={onMobileClose}
                className="text-[11px] font-medium text-cyan-300 hover:text-white transition"
              >
                Xem tất cả
              </Link>
            </div>
            <div className="sidebar-scrollbar min-h-0 flex-1 overflow-y-auto pr-1 space-y-0.5">
              {conversations.slice(0, 5).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onMobileClose();
                    router.push(`/app?conversation=${c.id}`);
                    window.dispatchEvent(
                      new CustomEvent("app:open-conversation", { detail: c.id })
                    );
                  }}
                  className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <MessageSquare
                    size={13}
                    className="shrink-0 text-slate-400 group-hover:text-cyan-300"
                  />
                  <span className="truncate">{c.title || "Hội thoại"}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Sidebar Footer: User Profile & Collapse Toggle */}
        <div className="mt-auto shrink-0 border-t border-white/10 p-3">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#2588E8] text-xs font-bold text-white">
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-white">
                  {user ? `${user.firstName} ${user.lastName}` : "An Nguyễn"}
                </span>
                <span className="block truncate text-[10px] text-slate-400">{roleLabel}</span>
              </div>
            )}
            {!collapsed && (
              <button
                type="button"
                onClick={onCollapse}
                className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:block"
                aria-label="Thu gọn sidebar"
              >
                <PanelLeftClose size={16} />
              </button>
            )}
          </div>
          {collapsed && (
            <button
              type="button"
              onClick={onCollapse}
              className="mt-2 hidden w-full justify-center rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:flex"
              aria-label="Mở rộng sidebar"
            >
              <PanelLeftOpen size={16} />
            </button>
          )}
        </div>
      </motion.aside>
    </>
  );
}
