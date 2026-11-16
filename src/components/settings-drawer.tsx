"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { X } from "lucide-react";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { useTheme, Theme } from "@/components/theme-provider";
import { useMotionPreference } from "@/lib/use-reduced-motion";
import { formatUserRole } from "./account-menu";

export interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  user: AuthenticatedUser;
  triggerRef?: React.RefObject<HTMLElement | null>;
  opener?: HTMLElement | null;
}

export function SettingsDrawer({
  open,
  onClose,
  user,
  triggerRef,
  opener
}: SettingsDrawerProps) {
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  const { theme, setTheme } = useTheme();
  const {
    isReducedMotion,
    osReducedMotion,
    userReducedMotion,
    setUserReducedMotion
  } = useMotionPreference();

  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}` || "AN";
  const fullName = `${user.firstName} ${user.lastName}`.trim() || user.email;
  const roleLabel = formatUserRole(user.roles);

  const restoreFocus = useCallback(() => {
    let target = opener;
    if (target && typeof window !== "undefined") {
      const rect = target.getBoundingClientRect();
      const style = window.getComputedStyle(target);
      const isVisible =
        style.visibility !== "hidden" &&
        style.display !== "none" &&
        rect.width > 0 &&
        rect.height > 0;
      if (!isVisible) {
        target = document.getElementById("topbar-account-btn");
      }
    }
    if (!target) {
      target =
        triggerRef?.current ||
        document.getElementById("topbar-account-btn") ||
        document.getElementById("sidebar-account-btn");
    }
    target?.focus();
  }, [opener, triggerRef]);

  const hasAnimatedRef = useRef(false);
  const drawerAnimRef = useRef<Animation | null>(null);
  const exitAnimRef = useRef<Animation | null>(null);

  const handleClose = useCallback(() => {
    restoreFocus();
    const osReduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (drawerRef.current && !isReducedMotion && !osReduce && typeof drawerRef.current.animate === "function") {
      setIsClosing(true);
      drawerAnimRef.current?.cancel();
      drawerAnimRef.current = null;

      const anim = drawerRef.current.animate(
        [
          { transform: "translateX(0)" },
          { transform: "translateX(100%)" }
        ],
        {
          duration: 320,
          easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
          fill: "both"
        }
      );
      exitAnimRef.current = anim;
      anim.onfinish = () => {
        exitAnimRef.current = null;
        setIsClosing(false);
        onClose();
        restoreFocus();
      };
      anim.oncancel = () => {
        exitAnimRef.current = null;
        setIsClosing(false);
      };
    } else {
      if (exitAnimRef.current) {
        exitAnimRef.current.cancel();
        exitAnimRef.current = null;
      }
      setIsClosing(false);
      onClose();
      restoreFocus();
    }
  }, [isReducedMotion, onClose, restoreFocus]);

  // Entrance animation when open becomes true
  useEffect(() => {
    if (!open) {
      hasAnimatedRef.current = false;
      return;
    }
    if (hasAnimatedRef.current) return;
    hasAnimatedRef.current = true;

    if (typeof window === "undefined") return;
    const osReduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (isReducedMotion || osReduce) return;

    if (drawerRef.current && typeof drawerRef.current.animate === "function") {
      drawerAnimRef.current = drawerRef.current.animate(
        [
          { transform: "translateX(100%)" },
          { transform: "translateX(0)" }
        ],
        {
          duration: 320,
          easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
          fill: "both"
        }
      );
    }

    return () => {
      drawerAnimRef.current?.cancel();
      drawerAnimRef.current = null;
    };
  }, [open, isReducedMotion]);

  useEffect(() => {
    const osReduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (isReducedMotion || osReduce) {
      if (drawerAnimRef.current) {
        drawerAnimRef.current.cancel();
        drawerAnimRef.current = null;
      }
      if (exitAnimRef.current) {
        exitAnimRef.current.cancel();
        exitAnimRef.current = null;
        setIsClosing(false);
        onClose();
        restoreFocus();
      }
    }
  }, [isReducedMotion, onClose, restoreFocus]);

  useEffect(() => {
    return () => {
      drawerAnimRef.current?.cancel();
      drawerAnimRef.current = null;
      exitAnimRef.current?.cancel();
      exitAnimRef.current = null;
    };
  }, []);

  // Focus trap and Escape key handler
  useEffect(() => {
    if (!open) return;

    // Initial focus on close button
    const timer = setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 50);

    // Prevent body background scroll while modal drawer is open
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const rawElements = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]):not([aria-hidden="true"]), [href]:not([aria-hidden="true"]), input:not([disabled]):not([aria-hidden="true"]), select:not([disabled]):not([aria-hidden="true"]), textarea:not([disabled]):not([aria-hidden="true"]), [tabindex]:not([tabindex="-1"]):not([disabled]):not([aria-hidden="true"])'
          )
        );
        const focusableElements = rawElements.filter(
          (el) =>
            !(el as HTMLInputElement).disabled &&
            getComputedStyle(el).display !== "none" &&
            getComputedStyle(el).visibility !== "hidden"
        );
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement || !drawerRef.current.contains(document.activeElement)) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement || !drawerRef.current.contains(document.activeElement)) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = originalOverflow === "hidden" ? "" : originalOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, handleClose]);

  if (!open && !isClosing) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="presentation"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Đóng ngăn cài đặt"
        onClick={handleClose}
        className="fixed inset-0 bg-[#071a34]/40 backdrop-blur-xs transition-opacity duration-300"
      />

      {/* Drawer panel: max 400px (matching reference dialog.settings-drawer) */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Cài đặt"
        aria-labelledby="settings-drawer-title"
        className="relative z-10 flex h-full w-full max-w-[400px] flex-col border-l border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between border-b border-[var(--line)] px-6 py-5">
          <div>
            <small className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              VAB Intelligence
            </small>
            <h2
              id="settings-drawer-title"
              className="text-lg font-bold tracking-tight text-[var(--ink)]"
            >
              Cài đặt
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            aria-label="Đóng cài đặt"
            className="flex h-[35px] w-[35px] items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] text-[var(--ink)] transition hover:bg-[var(--line)] focus:outline-none focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
          >
            <X size={18} aria-hidden />
          </button>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* User Account Info */}
          <section className="flex items-center gap-3.5 pb-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--blue)] text-sm font-bold text-[var(--on-blue)]">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <strong className="block truncate text-sm font-semibold text-[var(--ink)]">
                {fullName}
              </strong>
              <p className="truncate text-xs text-[var(--text-secondary)]">
                {roleLabel} · {user.email}
              </p>
            </div>
          </section>

          {/* Theme Settings */}
          <section className="border-t border-[var(--line)] pt-5">
            <h3 className="text-sm font-semibold text-[var(--ink)]">Giao diện</h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Áp dụng cho cả đăng nhập và không gian làm việc.
            </p>

            <label htmlFor="settings-theme-select" className="mt-3.5 block text-xs font-medium text-[var(--ink)]">
              Chế độ màu
            </label>
            <select
              id="settings-theme-select"
              value={theme}
              onChange={(e) => setTheme(e.target.value as Theme)}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-[var(--input-line)] bg-[var(--surface-soft)] px-3 py-2 text-xs text-[var(--ink)] transition hover:border-[var(--blue)] focus:border-[var(--focus)] focus:outline-none"
            >
              <option value="system">Theo hệ thống</option>
              <option value="light">Sáng</option>
              <option value="dark">Tối</option>
            </select>

            {/* Theme Visual Preview Samples */}
            <div className="theme-samples" aria-hidden="true">
              <div className="theme-sample light-sample">
                <span />
                <i />
                <i />
              </div>
              <div className="theme-sample dark-sample">
                <span />
                <i />
                <i />
              </div>
            </div>
          </section>

          {/* Motion Settings */}
          <section className="border-t border-[var(--line)] pt-5">
            <h3 className="text-sm font-semibold text-[var(--ink)]">Chuyển động</h3>
            <div className="mt-3 flex items-start justify-between gap-4">
              <label htmlFor="settings-motion-reduce" className="cursor-pointer">
                <strong className="block text-xs font-semibold text-[var(--ink)]">
                  Giảm chuyển động
                </strong>
                <small className="block text-[11px] leading-relaxed text-[var(--text-secondary)] mt-0.5">
                  Chuyển màn hình ngay lập tức, giữ các điều khiển hoạt động mượt mà.
                </small>
              </label>
              <input
                id="settings-motion-reduce"
                type="checkbox"
                checked={isReducedMotion}
                disabled={osReducedMotion}
                onChange={(e) => setUserReducedMotion(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[var(--blue)] cursor-pointer disabled:cursor-not-allowed"
              />
            </div>
            <p id="motion-setting-note" className="mt-2.5 text-[11px] text-[var(--text-secondary)]">
              {osReducedMotion
                ? "Hệ điều hành đang bật chế độ giảm chuyển động (luôn được tôn trọng)."
                : userReducedMotion
                  ? "Chuyển động đã được giảm theo cài đặt của bạn."
                  : "Các hiệu ứng trượt và phản hồi nhỏ đang bật."}
            </p>
          </section>

          {/* Composer Tips */}
          <section className="border-t border-[var(--line)] pt-5 pb-2">
            <h3 className="text-sm font-semibold text-[var(--ink)]">Soạn tin nhắn</h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Nhấn <kbd className="rounded border border-[var(--line)] bg-[var(--surface-soft)] px-1.5 py-0.5 font-mono text-[11px]">Enter</kbd> để gửi câu hỏi. Dùng <kbd className="rounded border border-[var(--line)] bg-[var(--surface-soft)] px-1.5 py-0.5 font-mono text-[11px]">Shift + Enter</kbd> khi muốn xuống dòng.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
