export const CASE_STATUSES = [
  "OPEN",
  "INVESTIGATING",
  "WAITING_FOR_INFORMATION",
  "ESCALATED",
  "RESOLVED",
  "ARCHIVED"
] as const;
export type CaseStatus = (typeof CASE_STATUSES)[number];
export type CasePriority = "LOW" | "NORMAL" | "HIGH" | "CRITICAL";

const transitions: Record<CaseStatus, readonly CaseStatus[]> = {
  OPEN: ["INVESTIGATING", "WAITING_FOR_INFORMATION", "ESCALATED", "RESOLVED", "ARCHIVED"],
  INVESTIGATING: ["WAITING_FOR_INFORMATION", "ESCALATED", "RESOLVED", "ARCHIVED"],
  WAITING_FOR_INFORMATION: ["INVESTIGATING", "ESCALATED", "RESOLVED", "ARCHIVED"],
  ESCALATED: ["INVESTIGATING", "WAITING_FOR_INFORMATION", "RESOLVED", "ARCHIVED"],
  RESOLVED: ["INVESTIGATING", "ARCHIVED"],
  ARCHIVED: []
};

export function canTransitionCase(from: CaseStatus, to: CaseStatus) {
  return from === to || transitions[from].includes(to);
}
