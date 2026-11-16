import { AdminNavTabs } from "./admin-nav-tabs";

export function AdminFrame({
  children,
  currentPath
}: {
  children: React.ReactNode;
  currentPath?: string;
}) {
  return (
    <div className="admin-view w-full max-w-[1120px] mx-auto py-2" aria-label="Khu vực quản trị">
      <header className="admin-heading">
        <div>
          <h1 id="admin-title" tabIndex={-1} className="text-3xl font-bold tracking-tight text-[var(--ink)]">
            Quản trị hệ thống
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Quản lý tổ chức, người dùng và quyền truy cập nội bộ.
          </p>
        </div>
      </header>
      <AdminNavTabs currentPath={currentPath} />
      <div className="admin-panel" id="admin-panel">
        {children}
      </div>
    </div>
  );
}
