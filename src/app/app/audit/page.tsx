import Link from "next/link";
import { requirePermission } from "@/modules/auth/application/session";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";
import {
  AUDIT_ACTIONS,
  AUDIT_OUTCOMES,
  listAuditLogs,
  parseAuditFilter,
  type AuditLogFilter
} from "@/modules/audit/application/audit-query";
import { VN_TIME_ZONE } from "@/lib/date-utils";

export const dynamic = "force-dynamic";

const ACTION_LABELS: Partial<Record<string, string>> = {
  LOGIN: "Đăng nhập",
  LOGOUT: "Đăng xuất",
  FAILED_LOGIN: "Đăng nhập thất bại",
  ADMIN_ACCESS: "Vào khu quản trị",
  PERMISSION_DENIED: "Bị từ chối quyền",
  DOCUMENT_VIEW: "Xem tài liệu",
  DOCUMENT_UPLOAD: "Tải lên tài liệu",
  DOCUMENT_DOWNLOAD: "Tải xuống tài liệu",
  DOCUMENT_METADATA_UPDATE: "Sửa thông tin tài liệu",
  DOCUMENT_PERMISSION_UPDATE: "Đổi quyền tài liệu",
  DOCUMENT_ACTIVATED: "Kích hoạt phiên bản",
  DOCUMENT_ARCHIVED: "Lưu trữ phiên bản",
  DOCUMENT_REPROCESS: "Xử lý lại tài liệu",
  DOCUMENT_SCAN_FAILED: "Quét tệp thất bại",
  AI_QUERY: "Hỏi trợ lý",
  AI_PROVIDER_FAILURE: "Lỗi nhà cung cấp AI",
  KNOWLEDGE_SEARCH: "Tìm kho tri thức",
  SOURCE_VIEWED: "Xem trích dẫn",
  SOURCE_ACCESS_DENIED: "Bị chặn xem nguồn",
  EXTERNAL_AI_BLOCKED: "Chặn gửi AI bên ngoài",
  PII_REDACTION_APPLIED: "Che dữ liệu cá nhân",
  CASE_CREATED: "Tạo tình huống",
  CASE_UPDATED: "Cập nhật tình huống",
  CONVERSATION_DELETED: "Xóa hội thoại"
};

const OUTCOME_LABELS: Record<string, string> = {
  SUCCESS: "Thành công",
  DENIED: "Bị từ chối",
  FAILURE: "Lỗi"
};

const OUTCOME_COLORS: Record<string, string> = {
  SUCCESS: "var(--success, #157347)",
  DENIED: "var(--error, #b42318)",
  FAILURE: "var(--warning, #b54708)"
};

function pageHref(filter: AuditLogFilter, page: number): string {
  const params = new URLSearchParams();
  if (filter.action) params.set("action", filter.action);
  if (filter.outcome) params.set("outcome", filter.outcome);
  if (filter.actorEmail) params.set("actor", filter.actorEmail);
  if (filter.from) params.set("from", filter.from);
  if (filter.to) params.set("to", filter.to);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/app/audit?${query}` : "/app/audit";
}

export default async function AuditPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("audit:read");
  const filter = parseAuditFilter(await searchParams);

  let result: Awaited<ReturnType<typeof listAuditLogs>> | null = null;
  try {
    result = await listAuditLogs(filter);
  } catch (error) {
    console.error("Audit log unavailable", error instanceof Error ? error.message : "unknown");
  }

  return (
    <div className="page-container py-1">
      <PageHeader
        eyebrow="An toàn"
        title="Nhật ký kiểm toán"
        description="Đăng nhập, truy cập quản trị, thay đổi tài liệu, từ chối quyền và các sự kiện AI. Chỉ xem, không sửa được."
      />

      <form method="get" action="/app/audit" className="admin-toolbar" aria-label="Lọc nhật ký">
        <label className="admin-field admin-filter" htmlFor="audit-action">
          <span>Hành động</span>
          <select id="audit-action" name="action" defaultValue={filter.action ?? ""}>
            <option value="">Tất cả</option>
            {AUDIT_ACTIONS.map((action) => (
              <option key={action} value={action}>
                {ACTION_LABELS[action] ?? action}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-field admin-filter" htmlFor="audit-outcome">
          <span>Kết quả</span>
          <select id="audit-outcome" name="outcome" defaultValue={filter.outcome ?? ""}>
            <option value="">Tất cả</option>
            {AUDIT_OUTCOMES.map((outcome) => (
              <option key={outcome} value={outcome}>
                {OUTCOME_LABELS[outcome]}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-field admin-filter" htmlFor="audit-actor">
          <span>Email người thực hiện</span>
          <input
            id="audit-actor"
            name="actor"
            type="email"
            placeholder="ten@vietabank.com.vn"
            defaultValue={filter.actorEmail ?? ""}
          />
        </label>
        <label className="admin-field" htmlFor="audit-from">
          <span>Từ ngày</span>
          <input id="audit-from" name="from" type="date" defaultValue={filter.from ?? ""} />
        </label>
        <label className="admin-field" htmlFor="audit-to">
          <span>Đến ngày</span>
          <input id="audit-to" name="to" type="date" defaultValue={filter.to ?? ""} />
        </label>
        <button type="submit" className="btn-primary text-xs h-9 px-3">
          Lọc
        </button>
        <Link href="/app/audit" className="btn-secondary text-xs h-9 px-3 inline-flex items-center">
          Xóa lọc
        </Link>
        {result && (
          <span className="admin-count" aria-live="polite">
            {result.total.toLocaleString("vi-VN")} sự kiện
          </span>
        )}
      </form>

      {!result && (
        <EmptyState
          title="Chưa tải được nhật ký"
          description="Không kết nối được cơ sở dữ liệu. Vui lòng thử lại sau."
        />
      )}

      {result && result.rows.length === 0 && (
        <EmptyState
          title="Không có sự kiện phù hợp"
          description="Thử bỏ bớt điều kiện lọc hoặc mở rộng khoảng ngày."
        />
      )}

      {result && result.rows.length > 0 && (
        <>
          <div
            className="admin-table-wrap"
            role="region"
            aria-label="Bảng nhật ký kiểm toán"
            tabIndex={0}
          >
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Thời gian</th>
                  <th scope="col">Người thực hiện</th>
                  <th scope="col">Hành động</th>
                  <th scope="col">Đối tượng</th>
                  <th scope="col">Kết quả</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => {
                  const details = Object.entries(row.metadata ?? {});
                  return (
                    <tr key={row.id}>
                      <td className="whitespace-nowrap">
                        {row.createdAt.toLocaleString("vi-VN", VN_TIME_ZONE)}
                      </td>
                      <td>
                        {row.actorEmail ? (
                          <>
                            <span className="block font-medium">
                              {row.actorName ?? row.actorEmail}
                            </span>
                            <small className="block text-[var(--muted)]">{row.actorEmail}</small>
                          </>
                        ) : (
                          <span className="text-[var(--muted)]">Không xác định</span>
                        )}
                      </td>
                      <td>
                        <span className="block">{ACTION_LABELS[row.action] ?? row.action}</span>
                        {details.length > 0 && (
                          <small className="block text-[var(--muted)] break-all">
                            {details
                              .slice(0, 4)
                              .map(([key, value]) => `${key}: ${String(value)}`)
                              .join(" · ")}
                          </small>
                        )}
                      </td>
                      <td>
                        {row.resourceType ? (
                          <>
                            <span className="block">{row.resourceType}</span>
                            {row.resourceId && (
                              <small className="block text-[var(--muted)] break-all">
                                {row.resourceId}
                              </small>
                            )}
                          </>
                        ) : (
                          <span className="text-[var(--muted)]">—</span>
                        )}
                      </td>
                      <td>
                        <span
                          className="font-medium whitespace-nowrap"
                          style={{ color: OUTCOME_COLORS[row.outcome] ?? "var(--muted)" }}
                        >
                          {OUTCOME_LABELS[row.outcome] ?? row.outcome}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {result.pageCount > 1 && (
            <nav
              className="mt-4 flex items-center justify-between text-xs text-[var(--muted)]"
              aria-label="Phân trang nhật ký"
            >
              <span>
                Trang {result.page} / {result.pageCount}
              </span>
              <span className="flex gap-2">
                {result.page > 1 && (
                  <Link
                    className="btn-secondary text-xs h-8 px-3 inline-flex items-center"
                    href={pageHref(filter, result.page - 1)}
                  >
                    Trang trước
                  </Link>
                )}
                {result.page < result.pageCount && (
                  <Link
                    className="btn-secondary text-xs h-8 px-3 inline-flex items-center"
                    href={pageHref(filter, result.page + 1)}
                  >
                    Trang sau
                  </Link>
                )}
              </span>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
