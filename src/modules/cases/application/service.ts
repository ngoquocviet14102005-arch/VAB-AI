import "server-only";
import { randomUUID } from "node:crypto";
import { aliasedTable, and, count, desc, eq, ilike, inArray } from "drizzle-orm";
import { getDb } from "@/modules/database/client";
import {
  caseCitations,
  caseEvents,
  caseFiles,
  caseMessages,
  cases,
  citations,
  conversations,
  departments,
  messages,
  users
} from "@/modules/database/schema";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { auditService } from "@/modules/audit/application/audit-service";
import { ownedConversation } from "@/modules/conversations/application/service";
import { canTransitionCase, type CasePriority, type CaseStatus } from "../domain/types";
import { canManageCase, caseAccessScope } from "./policy";
import { piiRedactor } from "@/modules/security/application/pii";

export class CaseError extends Error {
  constructor(
    readonly code: string,
    readonly status = 400
  ) {
    super(code);
  }
}

const legacyStatus: Record<string, CaseStatus> = {
  IN_PROGRESS: "INVESTIGATING",
  WAITING: "WAITING_FOR_INFORMATION",
  CLOSED: "ARCHIVED"
};
function currentStatus(value: string) {
  return legacyStatus[value] ?? (value as CaseStatus);
}
function reference() {
  return `VAB-${new Date().getUTCFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;
}

export async function getAuthorizedCase(user: AuthenticatedUser, id: string) {
  const [row] = await getDb()
    .select()
    .from(cases)
    .where(and(eq(cases.id, id), caseAccessScope(user)));
  if (!row) throw new CaseError("NOT_FOUND", 404);
  return row;
}

export async function listCases(
  user: AuthenticatedUser,
  input: { page: number; pageSize: number; status?: CaseStatus; search?: string }
) {
  const filters = [caseAccessScope(user)];
  if (input.status) filters.push(eq(cases.status, input.status));
  if (input.search) filters.push(ilike(cases.title, `%${input.search}%`));
  const where = and(...filters);
  const [totalRow] = await getDb().select({ value: count() }).from(cases).where(where);
  const owner = aliasedTable(users, "case_owner");
  const rows = await getDb()
    .select({
      id: cases.id,
      reference: cases.reference,
      title: cases.title,
      description: cases.description,
      status: cases.status,
      priority: cases.priority,
      ownerId: cases.assignedToId,
      ownerFirstName: owner.firstName,
      ownerLastName: owner.lastName,
      departmentId: cases.departmentId,
      department: departments.name,
      conversationId: cases.conversationId,
      createdAt: cases.createdAt,
      updatedAt: cases.updatedAt
    })
    .from(cases)
    .leftJoin(owner, eq(cases.assignedToId, owner.id))
    .leftJoin(departments, eq(cases.departmentId, departments.id))
    .where(where)
    .orderBy(desc(cases.updatedAt), desc(cases.id))
    .limit(input.pageSize)
    .offset((input.page - 1) * input.pageSize);
  return {
    total: totalRow.value,
    items: rows.map((row) => ({
      ...row,
      status: currentStatus(row.status),
      owner: [row.ownerFirstName, row.ownerLastName].filter(Boolean).join(" ") || null
    }))
  };
}

export async function createCase(
  user: AuthenticatedUser,
  input: {
    title: string;
    description?: string;
    priority?: CasePriority;
    departmentId?: string;
    conversationId?: string;
    selectedMessageIds?: string[];
  }
) {
  let linkedMessages: { id: string }[] = [];
  let linkedCitations: { id: string }[] = [];
  if (input.conversationId) {
    await ownedConversation(user, input.conversationId);
    const [existing] = await getDb()
      .select({ id: cases.id })
      .from(cases)
      .where(eq(cases.conversationId, input.conversationId));
    if (existing) return getCaseDetail(user, existing.id);
    const rows = await getDb()
      .select({ id: messages.id })
      .from(messages)
      .where(eq(messages.conversationId, input.conversationId))
      .orderBy(messages.createdAt)
      .limit(100);
    const selected = input.selectedMessageIds?.length
      ? new Set(input.selectedMessageIds)
      : new Set(rows.map((row) => row.id));
    linkedMessages = rows.filter((row) => selected.has(row.id));
    if (input.selectedMessageIds?.some((id) => !rows.some((row) => row.id === id)))
      throw new CaseError("INVALID_MESSAGE", 400);
    if (linkedMessages.length)
      linkedCitations = await getDb()
        .select({ id: citations.id })
        .from(citations)
        .where(
          inArray(
            citations.messageId,
            linkedMessages.map((row) => row.id)
          )
        );
  }
  const departmentId = input.departmentId ?? user.departmentIds[0];
  if (departmentId && !user.roles.includes("ADMIN") && !user.departmentIds.includes(departmentId))
    throw new CaseError("NOT_FOUND", 404);
  const row = await getDb().transaction(async (tx) => {
    const [created] = await tx
      .insert(cases)
      .values({
        reference: reference(),
        title: input.title,
        description: input.description,
        status: "OPEN",
        priority: input.priority ?? "NORMAL",
        createdById: user.id,
        assignedToId: user.id,
        departmentId,
        conversationId: input.conversationId
      })
      .returning();
    if (linkedMessages.length)
      await tx
        .insert(caseMessages)
        .values(linkedMessages.map((message) => ({ caseId: created.id, messageId: message.id })));
    if (linkedCitations.length)
      await tx
        .insert(caseCitations)
        .values(
          linkedCitations.map((citation) => ({ caseId: created.id, citationId: citation.id }))
        );
    await tx.insert(caseEvents).values([
      { caseId: created.id, actorId: user.id, type: "CASE_CREATED", payload: {} },
      ...(input.conversationId
        ? [
            {
              caseId: created.id,
              actorId: user.id,
              type: "AI_QUERY_LINKED",
              payload: { messageCount: linkedMessages.length }
            }
          ]
        : []),
      ...(linkedCitations.length
        ? [
            {
              caseId: created.id,
              actorId: user.id,
              type: "CITATION_LINKED",
              payload: { citationCount: linkedCitations.length }
            }
          ]
        : [])
    ]);
    return created;
  });
  await auditService.record({
    actorId: user.id,
    action: "CASE_CREATED",
    resourceType: "case",
    resourceId: row.id,
    outcome: "SUCCESS",
    metadata: { linkedMessages: linkedMessages.length, linkedCitations: linkedCitations.length }
  });
  return getCaseDetail(user, row.id);
}

export async function getCaseDetail(user: AuthenticatedUser, id: string) {
  const row = await getAuthorizedCase(user, id);
  const actor = aliasedTable(users, "case_event_actor");
  const [
    departmentRows,
    ownerRows,
    events,
    files,
    linkedMessages,
    linkedCitations,
    linkedConversation
  ] = await Promise.all([
    row.departmentId
      ? getDb().select().from(departments).where(eq(departments.id, row.departmentId))
      : [],
    row.assignedToId ? getDb().select().from(users).where(eq(users.id, row.assignedToId)) : [],
    getDb()
      .select({
        id: caseEvents.id,
        type: caseEvents.type,
        payload: caseEvents.payload,
        createdAt: caseEvents.createdAt,
        actorId: caseEvents.actorId,
        actorFirstName: actor.firstName,
        actorLastName: actor.lastName
      })
      .from(caseEvents)
      .innerJoin(actor, eq(caseEvents.actorId, actor.id))
      .where(eq(caseEvents.caseId, id))
      .orderBy(desc(caseEvents.createdAt)),
    getDb()
      .select({
        id: caseFiles.id,
        fileName: caseFiles.fileName,
        mimeType: caseFiles.mimeType,
        byteSize: caseFiles.byteSize,
        scanStatus: caseFiles.scanStatus,
        checksumSha256: caseFiles.checksumSha256,
        createdAt: caseFiles.createdAt
      })
      .from(caseFiles)
      .where(eq(caseFiles.caseId, id)),
    getDb()
      .select({ id: messages.id, role: messages.role, content: messages.content })
      .from(caseMessages)
      .innerJoin(messages, eq(caseMessages.messageId, messages.id))
      .where(eq(caseMessages.caseId, id))
      .orderBy(messages.createdAt),
    getDb()
      .select({ id: caseCitations.citationId })
      .from(caseCitations)
      .where(eq(caseCitations.caseId, id)),
    row.conversationId
      ? getDb()
          .select({ id: conversations.id, userId: conversations.userId })
          .from(conversations)
          .where(eq(conversations.id, row.conversationId))
      : []
  ]);
  const owner = ownerRows[0];
  return {
    ...row,
    status: currentStatus(row.status),
    department: departmentRows[0]?.name ?? null,
    owner: owner ? `${owner.firstName} ${owner.lastName}`.trim() : null,
    relatedConversationId:
      linkedConversation[0]?.userId === user.id ? linkedConversation[0].id : null,
    events: events.map((event) => ({
      ...event,
      actor: `${event.actorFirstName} ${event.actorLastName}`.trim()
    })),
    files,
    messages: linkedMessages.map((message) => ({
      ...message,
      content: message.content.slice(0, 1000)
    })),
    citations: linkedCitations
  };
}

export async function updateCase(
  user: AuthenticatedUser,
  id: string,
  input: {
    title?: string;
    description?: string;
    priority?: CasePriority;
    status?: CaseStatus;
    assignedToId?: string;
    resolution?: string;
    escalationReason?: string;
    targetDepartmentId?: string;
  }
) {
  const row = await getAuthorizedCase(user, id);
  if (!canManageCase(user, row)) throw new CaseError("NOT_FOUND", 404);
  const from = currentStatus(row.status);
  if (input.status && !canTransitionCase(from, input.status))
    throw new CaseError("INVALID_TRANSITION", 409);
  if (input.status === "RESOLVED" && !(input.resolution ?? row.resolution)?.trim())
    throw new CaseError("RESOLUTION_REQUIRED");
  if (input.status === "ESCALATED" && !input.escalationReason?.trim())
    throw new CaseError("ESCALATION_REASON_REQUIRED");
  if (
    input.assignedToId &&
    input.assignedToId !== user.id &&
    !user.roles.some((role) => role === "MANAGER" || role === "ADMIN")
  )
    throw new CaseError("NOT_FOUND", 404);
  if (input.assignedToId) {
    const [target] = await getDb()
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, input.assignedToId));
    if (!target) throw new CaseError("NOT_FOUND", 404);
  }
  const changes: Partial<typeof cases.$inferInsert> = {
    title: input.title,
    description: input.description,
    priority: input.priority,
    assignedToId: input.assignedToId,
    status: input.status,
    resolution: input.resolution,
    escalatedToDepartmentId: input.targetDepartmentId,
    updatedAt: new Date()
  };
  if (input.status === "RESOLVED") {
    changes.resolvedAt = new Date();
    changes.resolvedById = user.id;
  } else if (input.status && from === "RESOLVED") {
    changes.resolvedAt = null;
    changes.resolvedById = null;
    changes.resolution = null;
  }
  const eventRows: (typeof caseEvents.$inferInsert)[] = [];
  const safeEscalationReason = input.escalationReason
    ? (await piiRedactor.redact(input.escalationReason)).text.slice(0, 500)
    : undefined;
  if (input.title !== undefined || input.description !== undefined)
    eventRows.push({ caseId: id, actorId: user.id, type: "CASE_UPDATED", payload: {} });
  if (input.priority && input.priority !== row.priority)
    eventRows.push({
      caseId: id,
      actorId: user.id,
      type: "PRIORITY_CHANGED",
      payload: { from: row.priority, to: input.priority }
    });
  if (input.assignedToId && input.assignedToId !== row.assignedToId)
    eventRows.push({ caseId: id, actorId: user.id, type: "OWNER_CHANGED", payload: {} });
  if (input.status && input.status !== from) {
    eventRows.push({
      caseId: id,
      actorId: user.id,
      type: "STATUS_CHANGED",
      payload: { from, to: input.status }
    });
    const specialType =
      input.status === "ESCALATED"
        ? "CASE_ESCALATED"
        : input.status === "RESOLVED"
          ? "CASE_RESOLVED"
          : input.status === "ARCHIVED"
            ? "CASE_ARCHIVED"
            : from === "RESOLVED"
              ? "CASE_REOPENED"
              : null;
    if (specialType)
      eventRows.push({
        caseId: id,
        actorId: user.id,
        type: specialType,
        payload:
          input.status === "ESCALATED"
            ? {
                reason: safeEscalationReason,
                targetDepartmentId: input.targetDepartmentId ?? null
              }
            : {}
      });
  }
  await getDb().transaction(async (tx) => {
    await tx.update(cases).set(changes).where(eq(cases.id, id));
    if (eventRows.length) await tx.insert(caseEvents).values(eventRows);
  });
  const auditAction =
    input.status === "ESCALATED"
      ? "CASE_ESCALATED"
      : input.status === "RESOLVED"
        ? "CASE_RESOLVED"
        : input.status === "ARCHIVED"
          ? "CASE_ARCHIVED"
          : input.status
            ? "CASE_STATUS_CHANGED"
            : "CASE_UPDATED";
  await auditService.record({
    actorId: user.id,
    action: auditAction,
    resourceType: "case",
    resourceId: id,
    outcome: "SUCCESS"
  });
  return getCaseDetail(user, id);
}
