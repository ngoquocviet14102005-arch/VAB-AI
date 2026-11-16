import Link from "next/link";
import { CircleAlert, FileQuestion, LoaderCircle, LockKeyhole } from "lucide-react";

// `.surface-card` (globals.css) paints a literal white background outside any cascade layer, so a Tailwind `bg-*` utility cannot
// override it. The surface is therefore set through the existing `--surface` token inline so it follows light/dark.
const SURFACE_STYLE = { background: "var(--surface)" } as const;
const SKELETON_STYLE = { background: "var(--surface-soft)" } as const;

export function EmptyState({
  title = "Chưa có dữ liệu",
  description = "Nội dung sẽ xuất hiện tại đây khi có cập nhật.",
  action
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="surface-card border-dashed p-8 text-center" style={SURFACE_STYLE}>
      <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[var(--surface-blue)] text-[var(--blue)]">
        <FileQuestion />
      </span>
      <h3 className="font-semibold text-[var(--ink)]">{title}</h3>
      <p className="mt-1 text-sm text-[var(--text-secondary)]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export function LoadingState({ label = "Đang tải nội dung" }: { label?: string } = {}) {
  return (
    <div className="space-y-3" role="status" aria-label={label}>
      <div className="skeleton h-5 w-2/5" style={SKELETON_STYLE} />
      <div className="skeleton h-20 w-full" style={SKELETON_STYLE} />
      <span className="sr-only">
        <LoaderCircle size={18} /> Đang tải…
      </span>
    </div>
  );
}

/**
 * Shared error state. The caller supplies SAFE, already-localised copy: never pass raw response bodies, stack traces or backend
 * messages here. `onRetry` is optional; while `retrying` is true the button is disabled so clicks cannot stack requests.
 */
export function ErrorState({
  title = "Không thể tải dữ liệu",
  description = "Vui lòng thử lại sau ít phút.",
  onRetry,
  retrying = false,
  retryLabel = "Thử lại"
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retrying?: boolean;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="surface-card flex flex-col items-center justify-center p-8 text-center"
      style={{ background: "var(--error-bg)", borderColor: "var(--error-line)" }}
    >
      <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[var(--surface)] text-[var(--error)]">
        <CircleAlert aria-hidden="true" />
      </span>
      <h3 className="font-semibold text-[var(--error)]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-[var(--ink)]">{description}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-4 inline-flex min-h-9 items-center justify-center rounded-lg border px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ background: "var(--blue)", borderColor: "var(--blue)", color: "var(--on-blue)", outlineColor: "var(--focus)" }}
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}
export function PermissionDenied({
  title = "Bạn không có quyền truy cập",
  description = "Yêu cầu đã được ghi nhận. Liên hệ quản trị viên nếu bạn cho rằng đây là nhầm lẫn.",
  returnHref = "/app",
  returnLabel = "Quay về trang chính"
}: {
  title?: string;
  description?: string;
  returnHref?: string;
  returnLabel?: string;
} = {}) {
  return (
    <div className="mx-auto max-w-lg p-10 text-center">
      <LockKeyhole className="mx-auto mb-4 text-[var(--error)]" size={36} />
      <h1 className="text-2xl font-semibold text-[var(--ink)]">{title}</h1>
      <p className="mt-2 text-[var(--text-secondary)]">{description}</p>
      {returnHref && (
        <div className="mt-6">
          <Link
            href={returnHref}
            className="inline-flex min-h-9 items-center justify-center rounded-lg border px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              background: "var(--blue)",
              borderColor: "var(--blue)",
              color: "var(--on-blue)",
              outlineColor: "var(--focus)"
            }}
          >
            {returnLabel}
          </Link>
        </div>
      )}
    </div>
  );
}
