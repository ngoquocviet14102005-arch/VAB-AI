"use client";

import React from "react";
import Link from "next/link";
import { AdminNavTabs } from "./admin-nav-tabs";

export interface AdminReviewItem {
  id: string;
  userName: string;
  userInitials: string;
  documentTitle: string;
  validUntil: string;
  href?: string;
}

export interface AdminOverviewViewProps {
  userCount?: number;
  usersWithV2Assignments?: number;
  orgCount?: number;
  docCount?: number;
  pendingCount?: number;
  activeDelegationCount?: number;
  restrictedGroupCount?: number;
  functionalRoleCount?: number;
  reviewItems?: AdminReviewItem[];
  isDemo?: boolean;
  showHeaderAndNav?: boolean;
  onNavigateTab?: (tab: string) => void;
}

export function AdminOverviewView({
  userCount = 12,
  usersWithV2Assignments,
  orgCount = 8,
  docCount = 15,
  pendingCount = 0,
  activeDelegationCount = 0,
  restrictedGroupCount = 4,
  functionalRoleCount = 6,
  reviewItems,
  isDemo = false,
  showHeaderAndNav = false,
  onNavigateTab
}: AdminOverviewViewProps) {
  const content = (
    <>
      {/* 4-cell Metric Strip */}
      <div className="admin-metrics" data-testid="admin-metrics">
        <div className="admin-metric">
          <span>Người dùng</span>
          <strong>{userCount}</strong>
          <small>
            {typeof usersWithV2Assignments === "number"
              ? `${usersWithV2Assignments} đã gán quyền V2`
              : "Tổng số người dùng hệ thống"}
          </small>
        </div>
        <div className="admin-metric">
          <span>Đơn vị tổ chức</span>
          <strong>{orgCount}</strong>
          <small>Trong cơ cấu tổ chức</small>
        </div>
        <div className="admin-metric">
          <span>Tài liệu</span>
          <strong>{docCount}</strong>
          <small>Chính sách và tài liệu hệ thống</small>
        </div>
        <div className="admin-metric">
          <span>Ủy quyền chờ duyệt</span>
          <strong>{pendingCount}</strong>
          <small>{activeDelegationCount} đang hiệu lực</small>
        </div>
      </div>

      {/* Admin Grid */}
      <div className="admin-grid">
        {/* Left Surface: Review Queue */}
        <section className="admin-surface">
          <header className="admin-surface-head">
            <div>
              <h2 className="text-lg font-semibold text-[var(--ink)]">Cần xem xét</h2>
              <p className="text-xs text-[var(--muted)]">Ủy quyền đang chờ quyết định của quản trị viên.</p>
            </div>
            <span className={`admin-badge ${pendingCount > 0 ? "warn" : "good"}`}>
              {pendingCount} yêu cầu
            </span>
          </header>
          {pendingCount === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--muted)]">
              <strong className="block text-sm font-semibold text-[var(--ink)] mb-1">Đã xử lý hết yêu cầu</strong>
              Yêu cầu mới sẽ xuất hiện tại đây.
            </div>
          ) : reviewItems && reviewItems.length > 0 ? (
            reviewItems.map((item) => (
              <div key={item.id} className="admin-queue">
                <span className="admin-avatar">{item.userInitials}</span>
                <div>
                  <strong>{item.userName}</strong>
                  <p>{item.documentTitle}</p>
                  <p>Đến {item.validUntil}</p>
                </div>
                <Link
                  href={item.href || `/app/admin/delegations?id=${encodeURIComponent(item.id)}`}
                  className="admin-link text-xs font-semibold text-[var(--blue)] inline-flex items-center"
                  onClick={(e) => {
                    if (onNavigateTab) {
                      e.preventDefault();
                      onNavigateTab("delegations");
                    }
                  }}
                >
                  Xem yêu cầu
                </Link>
              </div>
            ))
          ) : (
            <div className="p-6 text-center text-xs text-[var(--muted)] space-y-3">
              <p className="text-sm font-medium text-[var(--ink)]">
                Có {pendingCount} yêu cầu ủy quyền đang chờ quản trị viên xem xét và phê duyệt.
              </p>
              <div>
                <Link
                  href="/app/admin/delegations"
                  className="admin-button primary inline-flex items-center gap-1.5 text-xs font-semibold"
                  onClick={(e) => {
                    if (onNavigateTab) {
                      e.preventDefault();
                      onNavigateTab("delegations");
                    }
                  }}
                >
                  Chuyển đến trang duyệt ủy quyền ({pendingCount}) →
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* Right Surface: Scope & Facts */}
        <section className="admin-surface">
          <header className="admin-surface-head">
            <h2 className="text-lg font-semibold text-[var(--ink)]">Phạm vi quản lý</h2>
          </header>
          <dl className="admin-facts">
            <div>
              <dt>Nhóm giới hạn</dt>
              <dd>{restrictedGroupCount} nhóm</dd>
            </div>
            <div>
              <dt>Vai trò chức năng</dt>
              <dd>{functionalRoleCount} vai trò</dd>
            </div>
            <div>
              <dt>Ủy quyền đang hiệu lực</dt>
              <dd>{activeDelegationCount}</dd>
            </div>
            <div>
              <dt>Kiểm tra quyền</dt>
              <dd>
                <Link
                  href="/app/admin/simulator"
                  className="admin-link text-xs font-semibold text-[var(--blue)] inline-flex items-center"
                  onClick={(e) => {
                    if (onNavigateTab) {
                      e.preventDefault();
                      onNavigateTab("simulator");
                    }
                  }}
                >
                  Mở mô phỏng
                </Link>
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Admin Note */}
      <p className="admin-note">
        Không gian quản trị phân quyền VAB Intelligence. Thay đổi chính sách và phê duyệt ủy quyền có hiệu lực ngay trong phiên làm việc.
      </p>
    </>
  );

  if (!showHeaderAndNav) {
    return <div className="space-y-6">{content}</div>;
  }

  return (
    <section className="admin-view w-full max-w-[1120px] mx-auto py-2" aria-label="Khu vực quản trị">
      <header className="admin-heading">
        <div>
          <h1 id="admin-title" tabIndex={-1} className="text-3xl font-bold tracking-tight text-[var(--ink)]">
            Quản trị hệ thống
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Quản lý tổ chức, người dùng và quyền truy cập nội bộ.
          </p>
        </div>
        {isDemo && <span className="admin-demo">Dữ liệu minh họa</span>}
      </header>
      <AdminNavTabs />
      <div className="admin-panel" id="admin-panel">
        {content}
      </div>
    </section>
  );
}
