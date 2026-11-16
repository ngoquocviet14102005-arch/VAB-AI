"use client";

import React, { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, MessageSquare } from "lucide-react";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { AccountMenu, formatUserRole } from "./account-menu";

const pageTitles: Record<string, string> = {
  "/app": "Hỏi trợ lý",
  "/app/cases": "Tình huống",
  "/app/knowledge": "Kho tri thức",
  "/app/documents": "Quản trị tài liệu",
  "/app/history": "Lịch sử hội thoại",
  "/app/admin": "Quản trị",
  "/app/audit": "Nhật ký kiểm toán",
  "/app/settings": "Cài đặt tài khoản"
};

export interface TopBarProps {
  user: AuthenticatedUser;
  onMenu(): void;
  onOpenSettings?(opener?: HTMLElement | null): void;
  onLogoutTransitionStart?(): void;
  menuButtonRef?: React.RefObject<HTMLButtonElement | null>;
  currentPath?: string;
}

export function TopBar({
  user,
  onMenu,
  onOpenSettings,
  onLogoutTransitionStart,
  menuButtonRef,
  currentPath
}: TopBarProps) {
  const activePath = usePathname();
  const pathname = currentPath ?? activePath ?? "";
  const currentTitle =
    pageTitles[pathname] ??
    (pathname.startsWith("/app/admin") ? "Quản trị" : "VAB Intelligence");
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);
  const mobileAvatarRef = useRef<HTMLButtonElement | null>(null);

  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}` || "AN";
  const fullName = `${user.firstName} ${user.lastName}`.trim() || user.email;
  const roleLabel = formatUserRole(user.roles);

  return (
    <header className="glass sticky top-0 z-30 flex min-h-[65px] items-center justify-between border-b border-[var(--line)] bg-[var(--surface)] px-6 backdrop-blur-md">
      {/* Left section: mobile hamburger + title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={onMenu}
          className="rounded-lg p-1.5 text-[var(--ink)] hover:bg-[var(--surface-soft)] lg:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
          aria-label="Mở menu điều hướng"
        >
          <Menu size={20} />
        </button>

        <div className="flex items-center gap-2">
          {pathname === "/app" ? (
            <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--ink)]">
              <MessageSquare size={16} className="text-[var(--blue)]" />
              <span>Hỏi trợ lý</span>
            </div>
          ) : (
            <span className="text-[13px] font-semibold text-[var(--ink)]">{currentTitle}</span>
          )}
        </div>
      </div>

      {/* Right section: actions & user profile */}
      <div className="relative flex items-center gap-2">
        {/* Progressive Enhancement: Visible Native Logout Button when JavaScript is disabled (F09) */}
        <noscript>
          <form method="POST" action="/api/auth/logout" className="inline-block">
            <button
              type="submit"
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              Đăng xuất
            </button>
          </form>
        </noscript>

        {/* User Avatar Button (Clickable on both Desktop and Mobile to open Account Menu) */}
        {/* Desktop shows the account in the sidebar footer; keep this one for small screens only. */}
        <div className="ml-1 flex items-center gap-2.5 border-l border-[var(--line)] pl-3 lg:hidden">
          <button
            ref={mobileAvatarRef}
            id="topbar-account-btn"
            type="button"
            onClick={() => setMobileAccountOpen((prev) => !prev)}
            aria-label="Mở menu tài khoản"
            aria-haspopup="menu"
            aria-controls="topbar-account-menu"
            aria-expanded={mobileAccountOpen}
            className="flex items-center gap-2.5 rounded-lg p-1 text-left transition hover:bg-[var(--surface-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
          >
            <div className="grid h-8 w-8 place-items-center rounded-full bg-[var(--blue)] text-xs font-semibold text-[var(--on-blue)]">
              {initials}
            </div>
            <div className="hidden leading-tight md:block">
              <span className="block text-xs font-semibold text-[var(--ink)]">
                {fullName}
              </span>
              <span className="block text-[11px] text-[var(--text-secondary)]">
                {roleLabel}
              </span>
            </div>
          </button>

          {/* Account Menu Popup anchored to TopBar */}
          <AccountMenu
            idPrefix="topbar-account"
            user={user}
            isOpen={mobileAccountOpen}
            onClose={() => setMobileAccountOpen(false)}
            onOpenSettings={(openerEl) => {
              if (onOpenSettings) onOpenSettings(openerEl || mobileAvatarRef.current);
            }}
            triggerRef={mobileAvatarRef}
            className="top-full right-0 mt-1.5"
            onLogoutTransitionStart={onLogoutTransitionStart}
          />
        </div>
      </div>
    </header>
  );
}
