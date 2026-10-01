/**
 * Formats a message timestamp into 24-hour HH:mm in Vietnam timezone (Asia/Ho_Chi_Minh).
 * Preserves the exact persisted time across reloads without regenerating.
 */
export function formatMessageTime(dateInput?: string | Date | null): string {
  if (!dateInput) return "";
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
}

/**
 * Formats date for conversation history grouping and displays.
 */
export function formatRelativeDateGroup(
  dateInput?: string | Date | null
): "Hôm nay" | "Hôm qua" | "7 ngày trước" | "Cũ hơn" {
  if (!dateInput) return "Cũ hơn";
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return "Cũ hơn";

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86_400_000;
  const startOf7DaysAgo = startOfToday - 7 * 86_400_000;

  const targetTime = date.getTime();
  if (targetTime >= startOfToday) return "Hôm nay";
  if (targetTime >= startOfYesterday) return "Hôm qua";
  if (targetTime >= startOf7DaysAgo) return "7 ngày trước";
  return "Cũ hơn";
}

/**
 * Formats full date-time in Vietnamese for history items or detail displays.
 */
export function formatHistoryDateTime(dateInput?: string | Date | null): string {
  if (!dateInput) return "";
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return "";

  const timeStr = formatMessageTime(date);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86_400_000;

  const targetTime = date.getTime();
  if (targetTime >= startOfToday) {
    return timeStr;
  }
  if (targetTime >= startOfYesterday) {
    return `Hôm qua ${timeStr}`;
  }
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(date);
}
