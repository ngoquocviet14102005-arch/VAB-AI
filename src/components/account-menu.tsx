"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { SettingsIcon, LogoutIcon } from "@/components/icons/v-line-icons";
import { useMotionPreference } from "@/lib/use-reduced-motion";

export interface AccountMenuProps {
  user: AuthenticatedUser;
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: (opener?: HTMLElement | null) => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
  className?: string;
  onLogoutTransitionStart?: () => void;
  idPrefix?: string;
}

export function formatUserRole(roles: string[]): string {
  if (roles.includes("ADMIN") || roles.includes("SYSTEM_ADMIN")) {
    return "Quản trị viên";
  }
  if (roles.includes("AUDITOR")) {
    return "Kiểm toán viên";
  }
  if (roles.includes("MANAGER")) {
    return "Quản lý";
  }
  return "Nhân viên";
}

const MENU_ITEM_COUNT = 2;

export function AccountMenu({
  user,
  isOpen,
  onClose,
  onOpenSettings,
  triggerRef,
  className = "",
  onLogoutTransitionStart,
  idPrefix
}: AccountMenuProps) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const settingsItemRef = useRef<HTMLButtonElement | null>(null);
  const logoutItemRef = useRef<HTMLButtonElement | null>(null);

  const { isReducedMotion } = useMotionPreference();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [focusedIndex, setFocusedIndex] = useState(0);

  const isMountedRef = useRef(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const fullName = `${user.firstName} ${user.lastName}`.trim() || user.email;
  const roleLabel = formatUserRole(user.roles);

  // Close on Escape or click outside; handle Arrow keys
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        triggerRef?.current?.focus();
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocusedIndex((prev) => (prev + 1) % MENU_ITEM_COUNT);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocusedIndex((prev) => (prev - 1 + MENU_ITEM_COUNT) % MENU_ITEM_COUNT);
      } else if (e.key === "Home") {
        e.preventDefault();
        setFocusedIndex(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setFocusedIndex(MENU_ITEM_COUNT - 1);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        (!triggerRef?.current || !triggerRef.current.contains(e.target as Node))
      ) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose, triggerRef]);

  // Manage focus when opened or when focusedIndex changes
  useEffect(() => {
    if (!isOpen) return;
    if (focusedIndex === 0) {
      settingsItemRef.current?.focus();
    } else if (focusedIndex === 1) {
      logoutItemRef.current?.focus();
    }
  }, [isOpen, focusedIndex]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError("");

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });

      if (!isMountedRef.current) return;

      // Revocation contract requires valid redirect to /login on current origin
      let isRevoked = false;
      if (response.ok && response.url) {
        try {
          const currentOrigin =
            typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
          const parsed = new URL(response.url, currentOrigin);
          const isSameOrigin = parsed.origin === currentOrigin;
          const isExactLoginPath = parsed.pathname === "/login" || parsed.pathname === "/login/";
          if (response.redirected && isSameOrigin && isExactLoginPath) {
            isRevoked = true;
          }
        } catch {
          isRevoked = false;
        }
      }

      if (isRevoked) {
        const targetUrl = "/login?transition=logout";
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("vab:logout-transition"));
        }
        if (isReducedMotion) {
          router.replace(targetUrl);
          router.refresh();
        } else {
          if (onLogoutTransitionStart) {
            onLogoutTransitionStart();
          }
          // Coordinate simultaneous scene transition (~600ms):
          // Trigger the outgoing AppShell slide-out transition immediately,
          // and coordinate client navigation on next animation frame so the incoming
          // LoginScene mounts and runs its entrance animation simultaneously
          // within the same 600ms transition interval without artificial delay (F04).
          rafRef.current = requestAnimationFrame(() => {
            if (!isMountedRef.current) return;
            router.replace(targetUrl);
            router.refresh();
          });
        }
      } else {
        let errMessage: string;
        if (response.status === 403) {
          errMessage = "Không có quyền thực hiện đăng xuất.";
        } else if (response.status >= 500) {
          errMessage = "Hệ thống gặp sự cố khi đăng xuất. Vui lòng thử lại.";
        } else {
          errMessage = "Đăng xuất không thành công. Vui lòng thử lại.";
        }
        setLogoutError(errMessage);
        setLoggingOut(false);
      }
    } catch {
      if (!isMountedRef.current) return;
      setLogoutError("Không thể kết nối đến máy chủ khi đăng xuất.");
      setLoggingOut(false);
    }
  };

  if (!isOpen) return null;

  const menuId = idPrefix ? `${idPrefix}-menu` : "account-menu";

  return (
    <div
      ref={menuRef}
      id={menuId}
      role="menu"
      aria-label={`Tài khoản ${fullName}`}
      className={`absolute z-50 w-60 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1.5 text-[var(--ink)] shadow-xl ${className}`}
    >
      <div className="border-b border-[var(--line)] px-2.5 py-2">
        <p className="truncate text-xs font-semibold text-[var(--ink)]">{fullName}</p>
        <p className="truncate text-[11px] text-[var(--text-secondary)]">{user.email}</p>
        <span className="mt-1 inline-block rounded-full bg-[var(--surface-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--blue)]">
          {roleLabel}
        </span>
      </div>

      {logoutError && (
        <div
          role="alert"
          className="mb-1 rounded-md border border-[var(--error-line)] bg-[var(--error-bg)] p-2 text-[11px] text-[var(--error)]"
        >
          {logoutError}
        </div>
      )}

      {/* Settings Item */}
      <button
        ref={settingsItemRef}
        id="account-settings-btn"
        type="button"
        role="menuitem"
        tabIndex={focusedIndex === 0 ? 0 : -1}
        onClick={() => {
          onClose();
          onOpenSettings(triggerRef?.current);
        }}
        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--surface-soft)] hover:text-[var(--blue)] focus-visible:bg-[var(--surface-soft)] focus-visible:text-[var(--blue)] focus:outline-none"
      >
        <SettingsIcon
          size={16}
          ariaLabel=""
          aria-hidden="true"
          className="text-[var(--text-secondary)] shrink-0"
        />
        <span>Cài đặt</span>
      </button>

      {/* Logout Item */}
      <button
        ref={logoutItemRef}
        id="account-logout-btn"
        type="button"
        role="menuitem"
        disabled={loggingOut}
        tabIndex={focusedIndex === 1 ? 0 : -1}
        onClick={handleLogout}
        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--error)] transition hover:bg-[var(--error-bg)] focus-visible:bg-[var(--error-bg)] focus:outline-none disabled:opacity-50"
      >
        <LogoutIcon
          size={16}
          ariaLabel=""
          aria-hidden="true"
          className="text-[var(--error)] shrink-0"
        />
        <span>{loggingOut ? "Đang đăng xuất…" : "Đăng xuất"}</span>
      </button>
    </div>
  );
}
