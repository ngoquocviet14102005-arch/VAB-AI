import "server-only";
import { and, count, desc, eq, gte, lt, type SQL } from "drizzle-orm";
import { getDb } from "@/modules/database/client";
import { auditActionEnum, auditLogs, users } from "@/modules/database/schema";
import type { AuditAction } from "./audit-service";

export const AUDIT_ACTIONS = auditActionEnum.enumValues;
export const AUDIT_OUTCOMES = ["SUCCESS", "DENIED", "FAILURE"] as const;
export const AUDIT_PAGE_SIZE = 50;

export interface AuditLogFilter {
  action?: AuditAction;
  outcome?: (typeof AUDIT_OUTCOMES)[number];
  actorEmail?: string;
  /** Inclusive start day, YYYY-MM-DD in Vietnam time. */
  from?: string;
  /** Inclusive end day, YYYY-MM-DD in Vietnam time. */
  to?: string;
  page?: number;
}

export interface AuditLogRow {
  id: string;
  createdAt: Date;
  action: string;
  outcome: string;
  resourceType: string | null;
  resourceId: string | null;
  actorEmail: string | null;
  actorName: string | null;
  metadata: Record<string, unknown>;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Parses untrusted query-string values into a safe filter; anything unrecognised is dropped. */
export function parseAuditFilter(
  params: Record<string, string | string[] | undefined>
): AuditLogFilter {
  const one = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
  };
  const action = one("action");
  const outcome = one("outcome");
  const from = one("from");
  const to = one("to");
  const page = Number(one("page") ?? 1);
  return {
    action: AUDIT_ACTIONS.includes(action as AuditAction) ? (action as AuditAction) : undefined,
    outcome: AUDIT_OUTCOMES.includes(outcome as (typeof AUDIT_OUTCOMES)[number])
      ? (outcome as (typeof AUDIT_OUTCOMES)[number])
      : undefined,
    actorEmail: one("actor")?.toLowerCase().slice(0, 200),
    from: from && DAY.test(from) ? from : undefined,
    to: to && DAY.test(to) ? to : undefined,
    page: Number.isInteger(page) && page > 0 && page <= 10_000 ? page : 1
  };
}

/** Newest-first page of audit events. Read-only; callers must hold `audit:read`. */
export async function listAuditLogs(
  filter: AuditLogFilter
): Promise<{ rows: AuditLogRow[]; total: number; page: number; pageCount: number }> {
  const conditions: SQL[] = [];
  if (filter.action) conditions.push(eq(auditLogs.action, filter.action));
  if (filter.outcome) conditions.push(eq(auditLogs.outcome, filter.outcome));
  if (filter.actorEmail) conditions.push(eq(users.email, filter.actorEmail));
  if (filter.from)
    conditions.push(gte(auditLogs.createdAt, new Date(`${filter.from}T00:00:00+07:00`)));
  if (filter.to) {
    const end = new Date(`${filter.to}T00:00:00+07:00`);
    end.setUTCDate(end.getUTCDate() + 1);
    conditions.push(lt(auditLogs.createdAt, end));
  }
  const where = conditions.length ? and(...conditions) : undefined;
  const page = filter.page ?? 1;
  const db = getDb();

  const [totalRow] = await db
    .select({ value: count() })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.actorId, users.id))
    .where(where);
  const total = totalRow?.value ?? 0;

  const rows = await db
    .select({
      id: auditLogs.id,
      createdAt: auditLogs.createdAt,
      action: auditLogs.action,
      outcome: auditLogs.outcome,
      resourceType: auditLogs.resourceType,
      resourceId: auditLogs.resourceId,
      actorEmail: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      metadata: auditLogs.metadata
    })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.actorId, users.id))
    .where(where)
    .orderBy(desc(auditLogs.createdAt))
    .limit(AUDIT_PAGE_SIZE)
    .offset((page - 1) * AUDIT_PAGE_SIZE);

  return {
    rows: rows.map(({ firstName, lastName, ...row }) => ({
      ...row,
      actorName: firstName || lastName ? `${firstName ?? ""} ${lastName ?? ""}`.trim() : null
    })),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE))
  };
}
