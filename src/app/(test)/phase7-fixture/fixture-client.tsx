"use client";

import React from "react";
import { useTheme } from "@/components/theme-provider";
import { VabLogo } from "@/components/brand/vab-logo";
import {
  AssistantIcon,
  CaseAnalysisIcon,
  CompareIcon,
  ProcedureIcon,
  SummaryIcon,
  AdminNavIcon,
  SettingsIcon,
  LogoutIcon
} from "@/components/icons/v-line-icons";

export function Phase7FixtureClient() {
  const { theme, resolvedTheme, setTheme } = useTheme();

  return (
    <div className="p-8 space-y-8 bg-[var(--bg)] text-[var(--ink)] min-h-screen">
      <header className="border-b border-[var(--line)] pb-4">
        <h1 className="text-2xl font-bold">Phase 7 Package 2A Test Fixture</h1>
        <p className="text-sm text-[var(--muted)]">Dedicated verification fixture for theme and brand</p>
      </header>

      {/* Theme Status & Controls */}
      <section className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--line)] space-y-4">
        <div className="flex gap-4 items-center">
          <span>Theme: <strong data-testid="theme-val">{theme}</strong></span>
          <span>Resolved: <strong data-testid="resolved-val">{resolvedTheme}</strong></span>
        </div>
        <div className="flex gap-2">
          <button
            data-testid="btn-dark"
            onClick={() => setTheme("dark")}
            className="px-3 py-1.5 rounded bg-[var(--surface-soft)] border border-[var(--input-line)] text-sm font-medium"
          >
            Set Dark
          </button>
          <button
            data-testid="btn-light"
            onClick={() => setTheme("light")}
            className="px-3 py-1.5 rounded bg-[var(--surface-soft)] border border-[var(--input-line)] text-sm font-medium"
          >
            Set Light
          </button>
          <button
            data-testid="btn-system"
            onClick={() => setTheme("system")}
            className="px-3 py-1.5 rounded bg-[var(--surface-soft)] border border-[var(--input-line)] text-sm font-medium"
          >
            Set System
          </button>
        </div>
      </section>

      {/* Brand Components Section */}
      <section className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--line)] space-y-4">
        <h2 className="text-lg font-semibold">Brand Components & Icons</h2>
        <div className="flex items-center gap-6">
          <VabLogo data-testid="vab-logo" className="w-28 h-20" />
        </div>
        <div className="grid grid-cols-4 gap-4 pt-4 border-t border-[var(--line)]">
          <div className="flex flex-col items-center p-2 rounded bg-[var(--surface-soft)]">
            <AssistantIcon data-testid="icon-assistant" size={28} />
            <span className="text-xs mt-1">Trợ lý</span>
          </div>
          <div className="flex flex-col items-center p-2 rounded bg-[var(--surface-soft)]">
            <CaseAnalysisIcon data-testid="icon-case" size={28} />
            <span className="text-xs mt-1">Phân tích</span>
          </div>
          <div className="flex flex-col items-center p-2 rounded bg-[var(--surface-soft)]">
            <CompareIcon data-testid="icon-compare" size={28} />
            <span className="text-xs mt-1">So sánh</span>
          </div>
          <div className="flex flex-col items-center p-2 rounded bg-[var(--surface-soft)]">
            <ProcedureIcon data-testid="icon-procedure" size={28} />
            <span className="text-xs mt-1">Quy trình</span>
          </div>
          <div className="flex flex-col items-center p-2 rounded bg-[var(--surface-soft)]">
            <SummaryIcon data-testid="icon-summary" size={28} />
            <span className="text-xs mt-1">Tóm tắt</span>
          </div>
          <div className="flex flex-col items-center p-2 rounded bg-[var(--surface-soft)]">
            <AdminNavIcon data-testid="icon-admin" size={28} />
            <span className="text-xs mt-1">Quản trị</span>
          </div>
          <div className="flex flex-col items-center p-2 rounded bg-[var(--surface-soft)]">
            <SettingsIcon data-testid="icon-settings" size={28} />
            <span className="text-xs mt-1">Cài đặt</span>
          </div>
          <div className="flex flex-col items-center p-2 rounded bg-[var(--surface-soft)]">
            <LogoutIcon data-testid="icon-logout" size={28} />
            <span className="text-xs mt-1">Đăng xuất</span>
          </div>
        </div>
      </section>

      {/* Rendered Token Contrast Probe Samples */}
      <section className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--line)] space-y-4">
        <h2 className="text-lg font-semibold">Contrast Probe Samples</h2>
        <div className="grid grid-cols-2 gap-4">
          <div
            data-testid="probe-ink-on-bg"
            className="p-3 rounded border border-[var(--line)]"
            style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}
          >
            Văn bản chính trên nền Canvas (ink on bg)
          </div>
          <div
            data-testid="probe-ink-on-surface"
            className="p-3 rounded border border-[var(--line)]"
            style={{ backgroundColor: "var(--surface)", color: "var(--ink)" }}
          >
            Văn bản chính trên thẻ (ink on surface)
          </div>
          <div
            data-testid="probe-muted-on-surface"
            className="p-3 rounded border border-[var(--line)]"
            style={{ backgroundColor: "var(--surface)", color: "var(--muted)" }}
          >
            Văn bản phụ trên thẻ (muted on surface)
          </div>
          <div
            data-testid="probe-muted-on-bg"
            className="p-3 rounded border border-[var(--line)]"
            style={{ backgroundColor: "var(--bg)", color: "var(--muted)" }}
          >
            Văn bản phụ trên nền Canvas (muted on bg)
          </div>
          <div
            data-testid="probe-blue-on-surface"
            className="p-3 rounded border border-[var(--line)] font-semibold"
            style={{ backgroundColor: "var(--surface)", color: "var(--blue)" }}
          >
            Nhận diện màu thương hiệu trên thẻ (blue on surface)
          </div>
        </div>
      </section>
    </div>
  );
}
