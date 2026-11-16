"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { useMotionPreference } from "@/lib/use-reduced-motion";
import { AppSidebar } from "./app-sidebar";
import { TopBar } from "./top-bar";
import { SettingsDrawer } from "./settings-drawer";

export function AppShell({
  user,
  children,
  currentPath
}: {
  user: AuthenticatedUser;
  children: React.ReactNode;
  currentPath?: string;
}) {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const hamburgerRef = useRef<HTMLButtonElement | null>(null);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsOpener, setSettingsOpener] = useState<HTMLElement | null>(null);

  const activePath = usePathname();
  const pathname = currentPath ?? activePath;
  const isChat = pathname === "/app";
  const { isReducedMotion } = useMotionPreference();
  const animatedOnceRef = useRef(false);
  const entranceAnimRef = useRef<Animation | null>(null);

  // Signal destination readiness on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const isCancelled = !!(window as unknown as { __vabTransitionCancelled?: boolean }).__vabTransitionCancelled;
      if (!isCancelled) {
        window.dispatchEvent(new CustomEvent("vab:destination-ready"));
      }
    }
  }, []);

  // Incoming slide-in from right animation ONLY on initial mount (600ms, 0ms if reduced motion)
  useEffect(() => {
    if (animatedOnceRef.current) return;

    if (typeof window === "undefined") return;

    const isCancelled = !!(window as unknown as { __vabTransitionCancelled?: boolean }).__vabTransitionCancelled;
    if (isCancelled) {
      animatedOnceRef.current = true;
      return;
    }

    const osReduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (isReducedMotion || osReduce) {
      animatedOnceRef.current = true;
      return;
    }

    let rafId: number | null = null;
    let localCancelled = false;

    const handleCancelled = () => {
      localCancelled = true;
      animatedOnceRef.current = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (entranceAnimRef.current) {
        entranceAnimRef.current.cancel();
        entranceAnimRef.current = null;
      }
    };
    window.addEventListener("vab:transition-cancelled", handleCancelled);

    if (localCancelled || (typeof window !== "undefined" && (window as unknown as { __vabTransitionCancelled?: boolean }).__vabTransitionCancelled)) {
      animatedOnceRef.current = true;
      return () => {
        window.removeEventListener("vab:transition-cancelled", handleCancelled);
      };
    }

    rafId = requestAnimationFrame(() => {
      rafId = null;
      if (localCancelled || animatedOnceRef.current) return;
      if (typeof window !== "undefined" && (window as unknown as { __vabTransitionCancelled?: boolean }).__vabTransitionCancelled) {
        animatedOnceRef.current = true;
        return;
      }
      if (shellRef.current && typeof shellRef.current.animate === "function") {
        entranceAnimRef.current = shellRef.current.animate(
          [
            { transform: "translateX(100%)", opacity: 0.9 },
            { transform: "translateX(0)", opacity: 1 }
          ],
          {
            duration: 600,
            easing: "cubic-bezier(0.22, 0.8, 0.25, 1)",
            fill: "both"
          }
        );
        entranceAnimRef.current.onfinish = () => {
          animatedOnceRef.current = true;
        };
      }
    });

    return () => {
      window.removeEventListener("vab:transition-cancelled", handleCancelled);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      entranceAnimRef.current?.cancel();
      entranceAnimRef.current = null;
    };
  }, [isReducedMotion]);

  useEffect(() => {
    if (isReducedMotion && entranceAnimRef.current) {
      entranceAnimRef.current.cancel();
      entranceAnimRef.current = null;
      animatedOnceRef.current = true;
    }
  }, [isReducedMotion]);

  // When logout transition starts, dispatch event to layout SceneCoordinator
  // Native DOM contract remains intact at all times (F04-B)
  const handleLogoutTransitionStart = useCallback(() => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("vab:logout-transition"));
    }
  }, []);

  const handleOpenSettings = useCallback((opener?: HTMLElement | null) => {
    // Close mobile nav so it does not compete for focus or trap key events with Settings (F02)
    setMobileNav(false);
    const target =
      opener ||
      document.getElementById("topbar-account-btn") ||
      document.getElementById("sidebar-account-btn");
    setSettingsOpener(target);
    setSettingsOpen(true);
  }, []);

  return (
    <div
      ref={shellRef}
      className="flex h-dvh w-full overflow-hidden bg-[var(--bg)] text-[var(--ink)] relative"
    >
      {/* Accessible Skip-Link */}
      <a
        href="#main-content"
        className="fixed left-3 top-3 z-[100] -translate-y-20 rounded-lg bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--ink)] shadow-lg transition focus:translate-y-0 focus:outline-none focus:ring-2 focus:ring-[var(--focus)]"
      >
        Chuyển đến nội dung chính
      </a>

      {/* Sidebar */}
      <AppSidebar
        roles={user.roles}
        user={user}
        collapsed={collapsed}
        mobileOpen={mobileNav}
        onCollapse={() => setCollapsed((value) => !value)}
        onMobileClose={() => setMobileNav(false)}
        onOpenSettings={handleOpenSettings}
        onLogoutTransitionStart={handleLogoutTransitionStart}
        menuButtonRef={hamburgerRef}
        currentPath={currentPath}
      />

      {/* Main content column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar
          user={user}
          onMenu={() => setMobileNav(true)}
          onOpenSettings={handleOpenSettings}
          onLogoutTransitionStart={handleLogoutTransitionStart}
          menuButtonRef={hamburgerRef}
          currentPath={currentPath}
        />
        <main
          id="main-content"
          className={
            isChat
              ? "flex min-h-0 flex-1 flex-col overflow-hidden"
              : "min-h-0 flex-1 overflow-y-auto overflow-x-hidden"
          }
        >
          {isChat ? children : <div className="page-container">{children}</div>}
        </main>
      </div>

      {/* Global Settings Drawer (accessible from AccountMenu) */}
      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        user={user}
        opener={settingsOpener}
      />
    </div>
  );
}
