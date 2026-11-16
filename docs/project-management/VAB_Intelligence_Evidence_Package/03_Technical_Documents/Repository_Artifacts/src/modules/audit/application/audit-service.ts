import "server-only";
import { auditLogs } from "@/modules/database/schema";
import { getDb } from "@/modules/database/client";

export type AuditAction = typeof auditLogs.$inferInsert.action;

export interface AuditEvent {
  actorId?: string;
  action: AuditAction;
  resourceType?: string;
  resourceId?: string;
  outcome: "SUCCESS" | "DENIED" | "FAILURE";
  metadata?: Record<string, string | number | boolean>;
}

export interface AuditService {
  record(event: AuditEvent): Promise<void>;
}

export const auditService: AuditService = {
  async record(event) {
    try {
      await getDb()
        .insert(auditLogs)
        .values({
          actorId: event.actorId,
          action: event.action,
          resourceType: event.resourceType,
          resourceId: event.resourceId,
          outcome: event.outcome,
          metadata: event.metadata ?? {}
        });
    } catch {
      // Authentication should fail closed, but unavailable audit storage must not expose internals.
      console.error("Audit persistence unavailable");
    }
  }
};
