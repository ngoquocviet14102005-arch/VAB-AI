"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { AppSidebar } from "./app-sidebar";
import { TopBar } from "./top-bar";

export function AppShell({
  user,
  children
}: {
  user: AuthenticatedUser;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const pathname = usePathname();
  const isChat = pathname === "/app";

  return (
    <div className="flex h-dvh overflow-hidden bg-[#F5F8FC]">
      <a
        href="#main-content"
        className="fixed left-3 top-3 z-[100] -translate-y-20 rounded-lg bg-white px-3 py-2 text-sm font-bold text-[#102D5C] shadow-lg transition focus:translate-y-0"
      >
        Chuyển đến nội dung chính
      </a>
      <AppSidebar
        roles={user.roles}
        user={user}
        collapsed={collapsed}
        mobileOpen={mobileNav}
        onCollapse={() => setCollapsed((value) => !value)}
        onMobileClose={() => setMobileNav(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar user={user} onMenu={() => setMobileNav(true)} />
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
    </div>
  );
}
