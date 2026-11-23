"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MessageSquare, X, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import type { RoleCode, Permission } from "@/modules/roles/domain/permissions";
import { hasPermission, homePathFor } from "@/modules/roles/domain/permissions";
import { VabLogo } from "@/components/brand/vab-logo";
import {
  AssistantIcon,
  CaseAnalysisIcon,
  ProcedureIcon,
  DocumentNavIcon,
  HistoryNavIcon,
  AdminNavIcon,
  AuditNavIcon
} from "@/components/icons/v-line-icons";
import { useMotionPreference } from "@/lib/use-reduced-motion";
import { AccountMenu, formatUserRole } from "./account-menu";

interface ConversationItem {
  id: string;
  title: string | null;
  status: string;
  updatedAt: string;
}

interface NavItemDef {
  label: string;
  href: string;
  icon: React.ComponentType<{
    size?: number | string;
    className?: string;
    ariaLabel?: string;
    "aria-hidden"?: boolean | "true" | "false";
  }>;
  permission?: Permission;
}

const navItems: NavItemDef[] = [
  { label: "Hỏi trợ lý", href: "/app", icon: AssistantIcon, permission: "workspace:access" },
  {
    label: "Tình huống",
    href: "/app/cases",
    icon: CaseAnalysisIcon,
    permission: "workspace:access"
  },
  {
    label: "Kho tri thức",
    href: "/app/knowledge",
    icon: ProcedureIcon,
    permission: "documents:read"
  },
  {
    label: "Tài liệu",
    href: "/app/documents",
    icon: DocumentNavIcon,
    permission: "documents:read"
  },
  { label: "Lịch sử", href: "/app/history", icon: HistoryNavIcon, permission: "workspace:access" },
  { label: "Quản trị", href: "/app/admin", icon: AdminNavIcon, permission: "admin:access" },
  { label: "Kiểm toán", href: "/app/audit", icon: AuditNavIcon, permission: "audit:read" }
];

export interface AppSidebarProps {
  roles: RoleCode[];
  user?: AuthenticatedUser;
  collapsed: boolean;
  mobileOpen: boolean;
  onCollapse(): void;
  onMobileClose(): void;
  onOpenSettings?(opener?: HTMLElement | null): void;
  onLogoutTransitionStart?(): void;
  menuButtonRef?: React.RefObject<HTMLElement | null>;
  currentPath?: string;
}

export function AppSidebar({
  roles,
  user,
  collapsed,
  mobileOpen,
  onCollapse,
  onMobileClose,
  onOpenSettings,
  onLogoutTransitionStart,
  menuButtonRef,
  currentPath
}: AppSidebarProps) {
  const activePath = usePathname();
  const pathname = currentPath ?? activePath;
  const router = useRouter();
  const { isReducedMotion } = useMotionPreference();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountButtonRef = useRef<HTMLButtonElement | null>(null);
  const sidebarRef = useRef<HTMLElement | null>(null);
  const mobileCloseButtonRef = useRef<HTMLButtonElement | null>(null);

  const canUseWorkspace = hasPermission(roles, "workspace:access");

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
    // Roles without the business workspace (e.g. SYSTEM_ADMIN) have no conversations to list.
    if (!canUseWorkspace) return;
    refreshConversations();
    window.addEventListener("app:conversations-updated", refreshConversations);
    window.addEventListener("app:new-conversation", refreshConversations);
    return () => {
      window.removeEventListener("app:conversations-updated", refreshConversations);
      window.removeEventListener("app:new-conversation", refreshConversations);
    };
  }, [pathname, canUseWorkspace]);

  const handleMobileClose = useCallback(() => {
    onMobileClose();
    if (menuButtonRef?.current) {
      menuButtonRef.current.focus();
    } else {
      document.querySelector<HTMLElement>('button[aria-label="Mở menu điều hướng"]')?.focus();
    }
  }, [onMobileClose, menuButtonRef]);

  // Mobile focus containment and Escape handler
  useEffect(() => {
    if (!mobileOpen) return;

    // Focus close button on open
    const timer = setTimeout(() => {
      mobileCloseButtonRef.current?.focus();
    }, 50);

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleMobileClose();
        return;
      }

      if (e.key === "Tab" && sidebarRef.current && window.innerWidth < 1024) {
        const focusable = Array.from(
          sidebarRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]):not([aria-hidden="true"]), [href]:not([aria-hidden="true"]), input:not([disabled]):not([aria-hidden="true"])'
          )
        ).filter(
          (el) =>
            getComputedStyle(el).display !== "none" && getComputedStyle(el).visibility !== "hidden"
        );

        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            !sidebarRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (
            document.activeElement === last ||
            !sidebarRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        onMobileClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = originalOverflow === "hidden" ? "" : originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [mobileOpen, handleMobileClose, onMobileClose]);

  const visibleItems = navItems.filter(
    (item) => !item.permission || hasPermission(roles, item.permission)
  );

  // Active item index for sliding marker
  const activeIndex = visibleItems.findIndex((item) =>
    item.href === "/app" ? pathname === item.href : pathname.startsWith(item.href)
  );

  const fallbackUser: AuthenticatedUser = user ?? {
    id: "synthetic",
    email: "user@vab.com.vn",
    firstName: "An",
    lastName: "Nguyễn",
    roles,
    departmentIds: [],
    departmentCodes: []
  };

  const roleLabel = formatUserRole(roles);
  const initials = user ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}` : "AN";
  const fullName = user ? `${user.firstName} ${user.lastName}` : "An Nguyễn";

  const transitionDuration = isReducedMotion ? "0ms" : "320ms";

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Đóng menu điều hướng"
          onClick={handleMobileClose}
          className="fixed inset-0 z-40 bg-[#102D5C]/60 backdrop-blur-sm lg:hidden transition-opacity duration-300"
        />
      )}

      {/* Sidebar Aside */}
      <aside
        ref={sidebarRef}
        aria-label="Thanh điều hướng bên"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col overflow-visible border-r border-[#1E3A6C] bg-[#102D5C] text-white shadow-xl lg:relative lg:z-0 lg:shadow-none shrink-0 transition-[width,transform] ease-[cubic-bezier(0.2,0.8,0.2,1)]",
          collapsed ? "w-[78px]" : "w-[244px]",
          mobileOpen
            ? "translate-x-0 visible w-[285px] max-w-[calc(100%-34px)]"
            : "-translate-x-full invisible lg:visible lg:translate-x-0"
        )}
        style={{
          transitionDuration
        }}
      >
        {/* Brand Header */}
        <div
          className={cn(
            "flex h-[69px] shrink-0 items-center justify-between border-b border-white/10 px-4",
            collapsed && "justify-center px-2"
          )}
        >
          <Link
            href={homePathFor(roles)}
            className="flex items-center gap-2.5 overflow-hidden"
            onClick={handleMobileClose}
            aria-label="VAB Intelligence - Về trang chủ"
          >
            <VabLogo
              className={cn("w-auto shrink-0 transition-all", collapsed ? "h-7" : "h-8")}
              typeColor="#FFFFFF"
              markColor="var(--brand-red, #ec2027)"
              ariaLabel="VietABank"
            />
            {!collapsed && (
              <div className="min-w-0">
                <span className="block truncate text-[13px] font-bold tracking-tight text-white">
                  VAB Intelligence
                </span>
                <span className="block truncate text-[10px] text-[#adc4e3] font-normal mt-0.5">
                  Trợ lý công việc nội bộ
                </span>
              </div>
            )}
          </Link>
          <button
            ref={mobileCloseButtonRef}
            id="mobile-sidebar-close-btn"
            type="button"
            onClick={handleMobileClose}
            aria-label="Đóng menu"
            className="ml-auto rounded-lg p-1.5 text-white/70 hover:bg-white/10 lg:hidden focus:outline-none"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        {/* Primary Action: New Chat (business workspace roles only) */}
        {canUseWorkspace && (
          <div className="p-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                handleMobileClose();
                router.push("/app");
                window.dispatchEvent(new Event("app:new-conversation"));
                router.refresh();
              }}
              title={collapsed ? "Cuộc hội thoại mới" : undefined}
              aria-label="Cuộc hội thoại mới"
              className={cn(
                "flex h-[41px] w-full items-center justify-center gap-2 rounded-[9px] bg-[#1756A9] border border-white/15 text-xs font-medium text-white shadow-sm transition hover:bg-[#1a64c4] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38C6F4]",
                collapsed ? "px-2" : "px-3"
              )}
            >
              <Plus size={16} className="text-white/90 shrink-0" aria-hidden />
              {!collapsed && <span>Cuộc hội thoại mới</span>}
            </button>
          </div>
        )}

        {/* Navigation Items with Sliding Active Marker */}
        <nav className="relative space-y-1 px-3 py-1 shrink-0" aria-label="Điều hướng chính">
          {/* Active Sliding Indicator (240ms) */}
          {activeIndex >= 0 && (
            <span
              className="chat-nav-marker absolute left-3 right-3 h-[42px] rounded-[8px] bg-white/10 pointer-events-none transition-transform ease-[cubic-bezier(0.2,0.8,0.2,1)]"
              style={{
                transform: `translateY(${activeIndex * 46}px)`,
                transitionDuration: isReducedMotion ? "0ms" : "240ms"
              }}
              aria-hidden="true"
            >
              <span className="absolute right-0 top-2 bottom-2 w-[3px] rounded-l-[3px] bg-[#38C6F4]" />
            </span>
          )}

          {visibleItems.map(({ label, href, icon: Icon }) => {
            const active = href === "/app" ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                title={collapsed ? label : undefined}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                onClick={handleMobileClose}
                className={cn(
                  "group relative z-10 flex h-[42px] items-center gap-3 rounded-[8px] px-2.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38C6F4]",
                  active
                    ? "text-white font-semibold"
                    : "text-slate-300 hover:bg-white/10 hover:text-white",
                  collapsed && "justify-center px-0"
                )}
              >
                <Icon
                  size={18}
                  ariaLabel=""
                  aria-hidden={true}
                  className={cn(
                    "shrink-0 transition-colors",
                    active ? "text-[#38C6F4]" : "text-slate-300"
                  )}
                />
                {!collapsed && <span className="truncate">{label}</span>}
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
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                Gần đây
              </span>
              <Link
                href="/app/history"
                onClick={handleMobileClose}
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
                    handleMobileClose();
                    router.push(`/app?conversation=${c.id}`);
                    window.dispatchEvent(
                      new CustomEvent("app:open-conversation", { detail: c.id })
                    );
                  }}
                  className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-slate-300 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-1 focus-visible:ring-white"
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

        {/* Progressive Enhancement: Native Logout Form when JS is disabled */}
        <form method="POST" action="/api/auth/logout" className="hidden" id="native-sidebar-logout">
          <button type="submit">Đăng xuất</button>
        </form>
        <noscript>
          <form method="POST" action="/api/auth/logout" className="mt-2 w-full px-2">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600/20 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-600/30"
            >
              Đăng xuất
            </button>
          </form>
        </noscript>

        {/* Sidebar Footer: Avatar Profile Button & Collapse Toggle */}
        <div className="relative mt-auto shrink-0 border-t border-white/10 p-2.5">
          {/* Avatar Menu Popup */}
          <AccountMenu
            idPrefix="sidebar-account"
            user={fallbackUser}
            isOpen={accountMenuOpen}
            onClose={() => setAccountMenuOpen(false)}
            onOpenSettings={(openerEl) => {
              if (onOpenSettings) onOpenSettings(openerEl || accountButtonRef.current);
            }}
            triggerRef={accountButtonRef}
            className="bottom-full left-2 mb-2"
            onLogoutTransitionStart={onLogoutTransitionStart}
          />

          <button
            ref={accountButtonRef}
            id="sidebar-account-btn"
            type="button"
            onClick={() => setAccountMenuOpen((prev) => !prev)}
            aria-label="Mở menu tài khoản"
            aria-haspopup="menu"
            aria-controls="sidebar-account-menu"
            aria-expanded={accountMenuOpen}
            className={cn(
              "group flex min-w-0 w-full items-center gap-2.5 rounded-[8px] p-1.5 text-left transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38C6F4]",
              collapsed && "justify-center px-0"
            )}
          >
            <div className="grid h-[31px] w-[31px] shrink-0 place-items-center rounded-full bg-[#2766B2] text-xs font-bold text-white shadow-xs">
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <strong className="block truncate text-[12px] font-semibold text-white leading-tight">
                  {fullName}
                </strong>
                <small className="block truncate text-[10px] text-[#adc4e3] font-normal mt-0.5 leading-tight">
                  {roleLabel}
                </small>
              </div>
            )}
          </button>

          {/* Collapse Toggle Button styled as reference .chat-collapse */}
          {!collapsed ? (
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Thu gọn thanh điều hướng"
              aria-expanded={true}
              className="chat-collapse mt-2 hidden w-full items-center justify-center gap-2 min-h-[32px] rounded-[7px] border border-white/15 bg-transparent text-[10px] text-[#bbcee6] hover:bg-white/5 transition lg:flex focus:outline-none focus-visible:ring-1 focus-visible:ring-white"
            >
              <span aria-hidden="true" className="text-sm">
                ⇤
              </span>
              <span className="sidebar-label">Thu gọn menu</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Mở rộng thanh điều hướng"
              aria-expanded={false}
              className="chat-collapse mt-2 hidden w-full items-center justify-center min-h-[32px] rounded-[7px] border border-white/15 bg-transparent text-sm text-[#bbcee6] hover:bg-white/5 transition lg:flex focus:outline-none focus-visible:ring-1 focus-visible:ring-white"
            >
              <span aria-hidden="true">⇥</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
