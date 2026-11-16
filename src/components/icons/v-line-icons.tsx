import React from "react";

export interface VLineIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  ariaLabel?: string;
  accentColor?: string;
}

export function AssistantIcon({
  size = 24,
  ariaLabel = "Trợ lý VAB",
  accentColor = "var(--icon-accent, #2588e8)",
  className,
  width,
  height,
  style,
  ...props
}: VLineIconProps) {
  return (
    <svg
      viewBox="0 0 32 34"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="square"
      strokeLinejoin="miter"
      role={ariaLabel ? "img" : "presentation"}
      aria-label={ariaLabel}
      aria-hidden={!ariaLabel}
      width={width ?? size}
      height={height ?? size}
      className={className}
      style={style}
      {...props}
    >
      <path d="M5 8h7l4 9 4-9h7l-11 19Z" />
      <path stroke={accentColor} d="m5 8 11 19M20 8h7l-5 9" />
    </svg>
  );
}

export function CaseAnalysisIcon({
  size = 24,
  ariaLabel = "Phân tích tình huống",
  accentColor = "var(--icon-accent, #2588e8)",
  className,
  width,
  height,
  style,
  ...props
}: VLineIconProps) {
  return (
    <svg
      viewBox="0 0 32 34"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="square"
      strokeLinejoin="miter"
      role={ariaLabel ? "img" : "presentation"}
      aria-label={ariaLabel}
      aria-hidden={!ariaLabel}
      width={width ?? size}
      height={height ?? size}
      className={className}
      style={style}
      {...props}
    >
      <path d="M5 7h7v6H5ZM20 7h7v6h-7ZM12 22h8v6h-8ZM8.5 13v5h15v-5M16 18v4" />
      <path stroke={accentColor} d="m13.5 8.5 2.5 5 2.5-5" />
    </svg>
  );
}

export function CompareIcon({
  size = 24,
  ariaLabel = "So sánh văn bản",
  accentColor = "var(--icon-accent, #2588e8)",
  className,
  width,
  height,
  style,
  ...props
}: VLineIconProps) {
  return (
    <svg
      viewBox="0 0 32 34"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="square"
      strokeLinejoin="miter"
      role={ariaLabel ? "img" : "presentation"}
      aria-label={ariaLabel}
      aria-hidden={!ariaLabel}
      width={width ?? size}
      height={height ?? size}
      className={className}
      style={style}
      {...props}
    >
      <path d="M3 24V5h10l3 3M19 8V5h7l3 3v19H19M7 11h5M7 15h5M23 12h2M23 16h2" />
      <path stroke={accentColor} d="m11 23 5 5 5-5M16 17v11" />
    </svg>
  );
}

export function ProcedureIcon({
  size = 24,
  ariaLabel = "Tra cứu quy trình",
  accentColor = "var(--icon-accent, #2588e8)",
  className,
  width,
  height,
  style,
  ...props
}: VLineIconProps) {
  return (
    <svg
      viewBox="0 0 32 34"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="square"
      strokeLinejoin="miter"
      role={ariaLabel ? "img" : "presentation"}
      aria-label={ariaLabel}
      aria-hidden={!ariaLabel}
      width={width ?? size}
      height={height ?? size}
      className={className}
      style={style}
      {...props}
    >
      <path d="M6 27V5h13l5 5v5M19 5v6h5M10 12h5M10 17h5M10 22h3" />
      <path stroke={accentColor} d="m19 22 3 3 6-8" />
    </svg>
  );
}

export function SummaryIcon({
  size = 24,
  ariaLabel = "Tóm tắt tài liệu",
  accentColor = "var(--icon-accent, #2588e8)",
  className,
  width,
  height,
  style,
  ...props
}: VLineIconProps) {
  return (
    <svg
      viewBox="0 0 32 34"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="square"
      strokeLinejoin="miter"
      role={ariaLabel ? "img" : "presentation"}
      aria-label={ariaLabel}
      aria-hidden={!ariaLabel}
      width={width ?? size}
      height={height ?? size}
      className={className}
      style={style}
      {...props}
    >
      <path d="M6 27V5h14l5 5v17ZM20 5v6h5M10 14h11M10 18h8" />
      <path stroke={accentColor} d="m11 22 3 3 7-5" />
    </svg>
  );
}

export function AdminNavIcon({
  size = 20,
  ariaLabel = "Quản trị",
  className,
  width,
  height,
  style,
  ...props
}: VLineIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={ariaLabel ? "img" : "presentation"}
      aria-label={ariaLabel}
      aria-hidden={!ariaLabel}
      width={width ?? size}
      height={height ?? size}
      className={className}
      style={style}
      {...props}
    >
      <path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function SettingsIcon({
  size = 20,
  ariaLabel = "Cài đặt",
  className,
  width,
  height,
  style,
  ...props
}: VLineIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={ariaLabel ? "img" : "presentation"}
      aria-label={ariaLabel}
      aria-hidden={!ariaLabel}
      width={width ?? size}
      height={height ?? size}
      className={className}
      style={style}
      {...props}
    >
      <path d="m10 3-.7 3-2.1 1.2-3-.8-2 3.5 2.3 2.1v2.4l-2.3 2.1 2 3.5 3-.8 2.1 1.2.7 3h4l.7-3 2.1-1.2 3 .8 2-3.5-2.3-2.1v-2.4l2.3-2.1-2-3.5-3 .8-2.1-1.2-.7-3Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function LogoutIcon({
  size = 20,
  ariaLabel = "Đăng xuất",
  className,
  width,
  height,
  style,
  ...props
}: VLineIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={ariaLabel ? "img" : "presentation"}
      aria-label={ariaLabel}
      aria-hidden={!ariaLabel}
      width={width ?? size}
      height={height ?? size}
      className={className}
      style={style}
      {...props}
    >
      <path d="M10 4H4v16h6M10 12h11m-4-4 4 4-4 4" />
    </svg>
  );
}

export function HistoryNavIcon({
  size = 20,
  ariaLabel = "Lịch sử hội thoại",
  accentColor = "var(--icon-accent, #2588e8)",
  className,
  width,
  height,
  style,
  ...props
}: VLineIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={ariaLabel ? "img" : "presentation"}
      aria-label={ariaLabel}
      aria-hidden={!ariaLabel}
      width={width ?? size}
      height={height ?? size}
      className={className}
      style={style}
      {...props}
    >
      <circle cx="12" cy="12" r="9" />
      <path stroke={accentColor} d="M12 7v5l3 3" />
    </svg>
  );
}

export function DocumentNavIcon({
  size = 20,
  ariaLabel = "Tài liệu",
  accentColor = "var(--icon-accent, #2588e8)",
  className,
  width,
  height,
  style,
  ...props
}: VLineIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={ariaLabel ? "img" : "presentation"}
      aria-label={ariaLabel}
      aria-hidden={!ariaLabel}
      width={width ?? size}
      height={height ?? size}
      className={className}
      style={style}
      {...props}
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" stroke={accentColor} />
    </svg>
  );
}

export function AuditNavIcon({
  size = 20,
  ariaLabel = "Kiểm toán",
  accentColor = "var(--icon-accent, #2588e8)",
  className,
  width,
  height,
  style,
  ...props
}: VLineIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={ariaLabel ? "img" : "presentation"}
      aria-label={ariaLabel}
      aria-hidden={!ariaLabel}
      width={width ?? size}
      height={height ?? size}
      className={className}
      style={style}
      {...props}
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="m9 15 2 2 4-4" stroke={accentColor} />
    </svg>
  );
}
