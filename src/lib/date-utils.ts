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

/**
 * Pass to toLocale*String so server render (often UTC, e.g. in Docker) and the browser show the same
 * Vietnam wall-clock time and do not cause hydration mismatches.
 */
export const VN_TIME_ZONE = { timeZone: "Asia/Ho_Chi_Minh" } as const;

const VN_OFFSET_MS = 7 * 60 * 60 * 1000; // Vietnam has no daylight saving time.

/** Formats an instant as a `<input type="datetime-local">` value in Vietnam time (YYYY-MM-DDTHH:mm). */
export function toVnDateTimeLocal(date: Date): string {
  return new Date(date.getTime() + VN_OFFSET_MS).toISOString().slice(0, 16);
}

/** Reads a `datetime-local` value as Vietnam time, whatever timezone the browser is in. */
export function fromVnDateTimeLocal(value: string): Date {
  return new Date(`${value}:00+07:00`);
}
