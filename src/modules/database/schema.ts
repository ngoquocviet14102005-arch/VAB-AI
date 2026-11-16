import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  vector
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
};

export const roleCodeEnum = pgEnum("role_code", ["EMPLOYEE", "MANAGER", "ADMIN"]);
export const documentTypeEnum = pgEnum("document_type", [
  "REGULATION",
  "INTERNAL_POLICY",
  "POLICY",
  "SOP",
  "MANUAL",
  "CHECKLIST",
  "TRAINING_MATERIAL",
  "GUIDELINE",
  "FORM",
  "FAQ",
  "APPROVED_HISTORICAL_CASE",
  "OTHER"
]);
export const documentStatusEnum = pgEnum("document_status", [
  "DRAFT",
  "ACTIVE",
  "SUPERSEDED",
  "EXPIRED",
  "ARCHIVED"
]);
export const classificationEnum = pgEnum("security_classification", [
  "PUBLIC",
  "INTERNAL",
  "CONFIDENTIAL",
  "RESTRICTED"
]);
export const permissionEffectEnum = pgEnum("permission_effect", ["ALLOW", "DENY"]);
export const conversationStatusEnum = pgEnum("conversation_status", ["ACTIVE", "ARCHIVED"]);
export const messageRoleEnum = pgEnum("message_role", ["USER", "ASSISTANT", "SYSTEM"]);
export const caseStatusEnum = pgEnum("case_status", [
  "OPEN",
  "IN_PROGRESS",
  "WAITING",
  "INVESTIGATING",
  "WAITING_FOR_INFORMATION",
  "ESCALATED",
  "RESOLVED",
  "CLOSED",
  "ARCHIVED"
]);
export const casePriorityEnum = pgEnum("case_priority", ["LOW", "NORMAL", "HIGH", "CRITICAL"]);
export const processingStatusEnum = pgEnum("processing_status", [
  "QUEUED",
  "RUNNING",
  "RETRYING",
  "COMPLETED",
  "SUCCEEDED",
  "FAILED",
  "CANCELLED"
]);
export const documentProcessingStateEnum = pgEnum("document_processing_state", [
  "UPLOADED",
  "QUARANTINED",
  "SCANNING",
  "PROCESSING",
  "PARSED",
  "CHUNKED",
  "INDEX_READY",
  "FAILED",
  "ARCHIVED"
]);
export const feedbackRatingEnum = pgEnum("feedback_rating", ["HELPFUL", "NOT_HELPFUL"]);
export const auditActionEnum = pgEnum("audit_action", [
  "LOGIN",
  "LOGOUT",
  "FAILED_LOGIN",
  "ADMIN_ACCESS",
  "PERMISSION_DENIED",
  "DOCUMENT_VIEW",
  "DOCUMENT_CHANGE",
  "DOCUMENT_UPLOAD",
  "DOCUMENT_SCAN_FAILED",
  "DOCUMENT_PROCESSING_FAILED",
  "DOCUMENT_REPROCESS",
  "DOCUMENT_METADATA_UPDATE",
  "DOCUMENT_PERMISSION_UPDATE",
  "DOCUMENT_VERSION_CREATED",
  "DOCUMENT_ACTIVATED",
  "DOCUMENT_SUPERSEDED",
  "DOCUMENT_ARCHIVED",
  "DOCUMENT_DOWNLOAD",
  "CASE_CHANGE",
  "AI_QUERY",
  "AI_RESPONSE",
  "AI_PROVIDER_FAILURE",
  "RAG_RETRIEVAL",
  "CITATION_VALIDATION_FAILURE",
  "PII_REDACTION_APPLIED",
  "EXTERNAL_AI_BLOCKED",
  "CONVERSATION_CREATED",
  "CONVERSATION_DELETED",
  "FEEDBACK_SUBMITTED",
  "SOURCE_VIEWED",
  "SOURCE_DOWNLOAD_ATTEMPT",
  "SOURCE_ACCESS_DENIED",
  "KNOWLEDGE_SEARCH",
  "CASE_CREATED",
  "CASE_UPDATED",
  "CASE_STATUS_CHANGED",
  "CASE_ESCALATED",
  "CASE_RESOLVED",
  "CASE_ARCHIVED",
  "CASE_FILE_UPLOADED",
  "CASE_FILE_DOWNLOADED"
]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash"),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    active: boolean("active").notNull().default(true),
    sessionVersion: integer("session_version").notNull().default(1),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    ...timestamps
  },
  (table) => [uniqueIndex("users_email_uq").on(table.email)]
);

export const roles = pgTable(
  "roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: roleCodeEnum("code").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex("roles_code_uq").on(table.code)]
);

export const departments = pgTable(
  "departments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    active: boolean("active").notNull().default(true),
    ...timestamps
  },
  (table) => [uniqueIndex("departments_code_uq").on(table.code)]
);

export const userRoles = pgTable(
  "user_roles",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.roleId] }),
    index("user_roles_role_idx").on(table.roleId)
  ]
);

export const userDepartments = pgTable(
  "user_departments",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    departmentId: uuid("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "cascade" }),
    isPrimary: boolean("is_primary").notNull().default(false),
    assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.departmentId] }),
    index("user_departments_department_idx").on(table.departmentId)
  ]
);

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    slug: text("slug").notNull(),
    type: documentTypeEnum("type").notNull(),
    status: documentStatusEnum("status").notNull().default("DRAFT"),
    classification: classificationEnum("classification").notNull().default("INTERNAL"),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id),
    ownerDepartmentId: uuid("owner_department_id").references(() => departments.id),
    effectiveAt: timestamp("effective_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    aiProcessingAllowed: boolean("ai_processing_allowed").notNull().default(false),
    externalAiProcessingAllowed: boolean("external_ai_processing_allowed").notNull().default(false),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    reviewAt: timestamp("review_at", { withTimezone: true }),
    ...timestamps
  },
  (table) => [
    uniqueIndex("documents_slug_uq").on(table.slug),
    index("documents_governance_idx").on(table.status, table.classification),
    index("documents_owner_department_idx").on(table.ownerDepartmentId)
  ]
);

export const documentVersions = pgTable(
  "document_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    storageKey: text("storage_key").notNull(),
    quarantineStorageKey: text("quarantine_storage_key"),
    sourceFileName: text("source_file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    checksumSha256: text("checksum_sha256").notNull(),
    status: documentStatusEnum("status").notNull().default("DRAFT"),
    processingStatus: documentProcessingStateEnum("processing_status")
      .notNull()
      .default("UPLOADED"),
    scannerStatus: text("scanner_status").notNull().default("PENDING"),
    scannerProvider: text("scanner_provider"),
    scannerResult: jsonb("scanner_result").$type<Record<string, unknown>>().notNull().default({}),
    parsedText: text("parsed_text"),
    parserProvider: text("parser_provider"),
    ocrStatus: text("ocr_status").notNull().default("NOT_REQUIRED"),
    ocrProvider: text("ocr_provider"),
    ocrProvenance: jsonb("ocr_provenance").$type<Record<string, unknown>>().notNull().default({}),
    processingError: text("processing_error"),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id),
    changeNote: text("change_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex("document_versions_number_uq").on(table.documentId, table.version),
    uniqueIndex("document_versions_one_active_uq")
      .on(table.documentId)
      .where(sql`${table.status} = 'ACTIVE'`),
    index("document_versions_checksum_idx").on(table.checksumSha256),
    index("document_versions_processing_idx").on(table.processingStatus),
    index("document_versions_document_idx").on(table.documentId)
  ]
);

export const documentPermissions = pgTable(
  "document_permissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    roleId: uuid("role_id").references(() => roles.id, { onDelete: "cascade" }),
    departmentId: uuid("department_id").references(() => departments.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    effect: permissionEffectEnum("effect").notNull().default("ALLOW"),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("document_permissions_lookup_idx").on(table.documentId, table.effect)]
);

export const documentChunks = pgTable(
  "document_chunks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    documentVersionId: uuid("document_version_id")
      .notNull()
      .references(() => documentVersions.id, { onDelete: "cascade" }),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    ordinal: integer("ordinal").notNull(),
    content: text("content").notNull(),
    tokenCount: integer("token_count"),
    pageNumber: integer("page_number"),
    sheetName: text("sheet_name"),
    heading: text("heading"),
    section: text("section"),
    classification: classificationEnum("classification").notNull(),
    departmentId: uuid("department_id").references(() => departments.id),
    documentStatus: documentStatusEnum("document_status").notNull(),
    documentType: documentTypeEnum("document_type").notNull(),
    version: integer("version").notNull(),
    effectiveAt: timestamp("effective_at", { withTimezone: true }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    embedding: vector("embedding", { dimensions: 1536 }),
    embeddingModel: text("embedding_model"),
    embeddingStatus: text("embedding_status").notNull().default("PENDING"),
    embeddingProvider: text("embedding_provider"),
    embeddingHash: text("embedding_hash"),
    embeddingDimensions: integer("embedding_dimensions"),
    embeddingAttempts: integer("embedding_attempts").notNull().default(0),
    embeddingError: text("embedding_error"),
    embeddingUpdatedAt: timestamp("embedding_updated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex("document_chunks_ordinal_uq").on(table.documentVersionId, table.ordinal),
    index("document_chunks_version_idx").on(table.documentVersionId)
  ]
);

export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    status: conversationStatusEnum("status").notNull().default("ACTIVE"),
    ...timestamps
  },
  (table) => [index("conversations_user_updated_idx").on(table.userId, table.updatedAt)]
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    role: messageRoleEnum("role").notNull(),
    content: text("content").notNull(),
    model: text("model"),
    provider: text("provider"),
    status: text("status").notNull().default("COMPLETE"),
    groundingStatus: text("grounding_status"),
    response: jsonb("response").$type<Record<string, unknown>>(),
    safetyMetadata: jsonb("safety_metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("messages_conversation_created_idx").on(table.conversationId, table.createdAt)]
);

export const messageAttachments = pgTable(
  "message_attachments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    storageKey: text("storage_key").notNull(),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    scanStatus: processingStatusEnum("scan_status").notNull().default("QUEUED"),
    extractedText: text("extracted_text"),
    extractionStatus: text("extraction_status").notNull().default("PENDING"),
    checksumSha256: text("checksum_sha256"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("message_attachments_message_idx").on(table.messageId)]
);

export const citations = pgTable(
  "citations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    documentVersionId: uuid("document_version_id")
      .notNull()
      .references(() => documentVersions.id),
    chunkId: uuid("chunk_id").references(() => documentChunks.id, { onDelete: "set null" }),
    label: text("label").notNull(),
    documentId: uuid("document_id").references(() => documents.id),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    excerpt: text("excerpt"),
    ordinal: integer("ordinal").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("citations_message_idx").on(table.messageId)]
);

export const cases = pgTable(
  "cases",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reference: text("reference").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    status: caseStatusEnum("status").notNull().default("OPEN"),
    priority: casePriorityEnum("priority").notNull().default("NORMAL"),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id),
    assignedToId: uuid("assigned_to_id").references(() => users.id),
    departmentId: uuid("department_id").references(() => departments.id),
    conversationId: uuid("conversation_id").references(() => conversations.id, {
      onDelete: "set null"
    }),
    resolution: text("resolution"),
    resolvedById: uuid("resolved_by_id").references(() => users.id, { onDelete: "set null" }),
    escalatedToDepartmentId: uuid("escalated_to_department_id").references(() => departments.id, {
      onDelete: "set null"
    }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    ...timestamps
  },
  (table) => [
    uniqueIndex("cases_reference_uq").on(table.reference),
    index("cases_assignee_status_idx").on(table.assignedToId, table.status),
    index("cases_department_updated_idx").on(table.departmentId, table.updatedAt),
    uniqueIndex("cases_conversation_uq")
      .on(table.conversationId)
      .where(sql`${table.conversationId} is not null`)
  ]
);

export const caseMessages = pgTable(
  "case_messages",
  {
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    linkedAt: timestamp("linked_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [primaryKey({ columns: [table.caseId, table.messageId] })]
);

export const caseCitations = pgTable(
  "case_citations",
  {
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    citationId: uuid("citation_id")
      .notNull()
      .references(() => citations.id, { onDelete: "cascade" }),
    linkedAt: timestamp("linked_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [primaryKey({ columns: [table.caseId, table.citationId] })]
);

export const caseFiles = pgTable(
  "case_files",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    storageKey: text("storage_key").notNull(),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    uploadedById: uuid("uploaded_by_id")
      .notNull()
      .references(() => users.id),
    scanStatus: processingStatusEnum("scan_status").notNull().default("QUEUED"),
    checksumSha256: text("checksum_sha256"),
    scannerProvider: text("scanner_provider"),
    scannerResult: jsonb("scanner_result").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("case_files_case_idx").on(table.caseId)]
);

export const caseEvents = pgTable(
  "case_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    actorId: uuid("actor_id")
      .notNull()
      .references(() => users.id),
    type: text("type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("case_events_case_created_idx").on(table.caseId, table.createdAt)]
);

export const feedback = pgTable(
  "feedback",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    messageId: uuid("message_id").references(() => messages.id, { onDelete: "cascade" }),
    rating: feedbackRatingEnum("rating").notNull(),
    category: text("category").notNull().default("HELPFUL"),
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("feedback_message_idx").on(table.messageId)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: auditActionEnum("action").notNull(),
    resourceType: text("resource_type"),
    resourceId: text("resource_id"),
    outcome: text("outcome").notNull(),
    ipHash: text("ip_hash"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index("audit_logs_actor_created_idx").on(table.actorId, table.createdAt),
    index("audit_logs_action_created_idx").on(table.action, table.createdAt)
  ]
);

export const systemSettings = pgTable("system_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  description: text("description"),
  updatedById: uuid("updated_by_id").references(() => users.id),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});

export const aiUsage = pgTable(
  "ai_usage",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    conversationId: uuid("conversation_id").references(() => conversations.id, {
      onDelete: "set null"
    }),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    messageId: uuid("message_id").references(() => messages.id, { onDelete: "set null" }),
    embeddingTokens: integer("embedding_tokens"),
    retrievedChunkCount: integer("retrieved_chunk_count"),
    kind: text("kind").notNull().default("CHAT"),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    latencyMs: integer("latency_ms"),
    estimatedCostMicros: integer("estimated_cost_micros"),
    thinkingLevel: text("thinking_level"),
    fallbackUsed: boolean("fallback_used").notNull().default(false),
    requestedTier: text("requested_tier"),
    actualTier: text("actual_tier"),
    requestedModel: text("requested_model"),
    routingReason: text("routing_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("ai_usage_user_created_idx").on(table.userId, table.createdAt)]
);

export const documentProcessingJobs = pgTable(
  "document_processing_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    documentVersionId: uuid("document_version_id")
      .notNull()
      .references(() => documentVersions.id, { onDelete: "cascade" }),
    status: processingStatusEnum("status").notNull().default("QUEUED"),
    jobType: text("job_type").notNull(),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(3),
    lastErrorCode: text("last_error_code"),
    lastErrorMessage: text("last_error_message"),
    nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    ...timestamps
  },
  (table) => [index("document_processing_jobs_status_idx").on(table.status, table.createdAt)]
);

export type UserRecord = typeof users.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// Phase 5A — Enterprise Authorization Foundation (ADDITIVE — Phase 4 tables unchanged)
// ─────────────────────────────────────────────────────────────────────────────

export const orgUnitTypeEnum = pgEnum("org_unit_type", [
  "BANK",
  "GENERAL_ASSEMBLY",
  "BOARD",
  "COMMITTEE",
  "CONTROL_BODY",
  "COUNCIL",
  "DIVISION",
  "CENTER",
  "DEPARTMENT",
  "OFFICE",
  "TEAM",
  "BRANCH",
  "TRANSACTION_OFFICE"
]);

export const clearanceLevelEnum = pgEnum("clearance_level", [
  "PUBLIC",
  "INTERNAL",
  "CONFIDENTIAL",
  "RESTRICTED"
]);

export const accessScopeEnum = pgEnum("access_scope", [
  "SELF",
  "ORG_UNIT",
  "SELF_AND_DESCENDANTS",
  "EXPLICIT",
  "BANK_WIDE"
]);

export const delegationStatusEnum = pgEnum("delegation_status", [
  "ACTIVE",
  "EXPIRED",
  "REVOKED"
]);

/**
 * org_units — Generic hierarchical organization model.
 * Supports arbitrary depth via parentId. No hardcoded department codes.
 * Phase 4 `departments` table is PRESERVED alongside this table.
 */
export const orgUnits = pgTable(
  "org_units",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    nameEn: text("name_en"),
    type: orgUnitTypeEnum("type").notNull(),
    parentId: uuid("parent_id"), // self-referential; no FK to avoid circular ref in Drizzle
    level: integer("level").notNull().default(0),
    active: boolean("active").notNull().default(true),
    ...timestamps
  },
  (table) => [
    uniqueIndex("org_units_code_uq").on(table.code),
    index("org_units_parent_idx").on(table.parentId),
    index("org_units_type_active_idx").on(table.type, table.active)
  ]
);

/**
 * positions — Organizational rank/title. Data-driven, extensible.
 * Higher `level` = more senior. Seniority does NOT grant access automatically.
 */
export const positions = pgTable(
  "positions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    nameEn: text("name_en"),
    level: integer("level").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex("positions_code_uq").on(table.code)]
);

/**
 * functional_roles — What the user does, regardless of org position.
 * Data-driven. No department-prefixed codes (no KHDN_MANAGER etc.).
 */
export const functionalRoles = pgTable(
  "functional_roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    nameEn: text("name_en"),
    description: text("description"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex("functional_roles_code_uq").on(table.code)]
);

/**
 * user_org_assignments — User ↔ OrgUnit assignment with position, clearance, and access scope.
 * Phase 4 user_departments is PRESERVED alongside this table.
 */
export const userOrgAssignments = pgTable(
  "user_org_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    orgUnitId: uuid("org_unit_id")
      .notNull()
      .references(() => orgUnits.id, { onDelete: "cascade" }),
    positionId: uuid("position_id").references(() => positions.id, { onDelete: "set null" }),
    clearance: clearanceLevelEnum("clearance").notNull().default("INTERNAL"),
    accessScope: accessScopeEnum("access_scope").notNull().default("ORG_UNIT"),
    isPrimary: boolean("is_primary").notNull().default(false),
    assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
    assignedById: uuid("assigned_by_id").references(() => users.id, { onDelete: "set null" })
  },
  (table) => [
    uniqueIndex("user_org_assignments_user_unit_uq").on(table.userId, table.orgUnitId),
    index("user_org_assignments_org_unit_idx").on(table.orgUnitId),
    index("user_org_assignments_user_idx").on(table.userId)
  ]
);

/**
 * user_functional_role_assignments — User ↔ FunctionalRole, optionally scoped to org unit.
 */
export const userFunctionalRoleAssignments = pgTable(
  "user_functional_role_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    functionalRoleId: uuid("functional_role_id")
      .notNull()
      .references(() => functionalRoles.id, { onDelete: "cascade" }),
    orgUnitId: uuid("org_unit_id").references(() => orgUnits.id, { onDelete: "cascade" }),
    assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
    assignedById: uuid("assigned_by_id").references(() => users.id, { onDelete: "set null" })
  },
  (table) => [
    index("user_func_role_user_idx").on(table.userId),
    index("user_func_role_role_idx").on(table.functionalRoleId)
  ]
);

/**
 * restricted_groups — Explicit membership-gated access groups.
 * Examples: INTERNAL_AUDIT, HR_SENSITIVE, LEGAL_COMPLIANCE, BOARD_RESTRICTED.
 * Data-driven; list is not hardcoded in application logic.
 */
export const restrictedGroups = pgTable(
  "restricted_groups",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex("restricted_groups_code_uq").on(table.code)]
);

/**
 * restricted_group_memberships — User ↔ RestrictedGroup membership.
 * Membership is explicit and non-delegatable.
 */
export const restrictedGroupMemberships = pgTable(
  "restricted_group_memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    restrictedGroupId: uuid("restricted_group_id")
      .notNull()
      .references(() => restrictedGroups.id, { onDelete: "cascade" }),
    grantedById: uuid("granted_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    grantedAt: timestamp("granted_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true })
  },
  (table) => [
    uniqueIndex("restricted_group_membership_uq").on(table.userId, table.restrictedGroupId),
    index("restricted_group_memberships_user_idx").on(table.userId)
  ]
);

/**
 * document_access_policies — Phase 5 access policy per document.
 * Replaces document_permissions conceptually; document_permissions PRESERVED for Phase 4 compatibility.
 */
export const documentAccessPolicies = pgTable(
  "document_access_policies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    ownerOrgUnitId: uuid("owner_org_unit_id").references(() => orgUnits.id, {
      onDelete: "set null"
    }),
    minimumClearance: clearanceLevelEnum("minimum_clearance").notNull().default("INTERNAL"),
    includeDescendants: boolean("include_descendants").notNull().default(false),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id),
    ...timestamps
  },
  (table) => [
    uniqueIndex("document_access_policies_doc_uq").on(table.documentId),
    index("document_access_policies_org_unit_idx").on(table.ownerOrgUnitId)
  ]
);

/**
 * document_policy_org_units — Which org units are allowed/denied at the policy level.
 */
export const documentPolicyOrgUnits = pgTable(
  "document_policy_org_units",
  {
    policyId: uuid("policy_id")
      .notNull()
      .references(() => documentAccessPolicies.id, { onDelete: "cascade" }),
    orgUnitId: uuid("org_unit_id")
      .notNull()
      .references(() => orgUnits.id, { onDelete: "cascade" }),
    effect: permissionEffectEnum("effect").notNull().default("ALLOW")
  },
  (table) => [
    primaryKey({ columns: [table.policyId, table.orgUnitId] }),
    index("doc_policy_org_units_policy_idx").on(table.policyId)
  ]
);

/**
 * document_policy_positions — Position-level access requirements on a document policy.
 */
export const documentPolicyPositions = pgTable(
  "document_policy_positions",
  {
    policyId: uuid("policy_id")
      .notNull()
      .references(() => documentAccessPolicies.id, { onDelete: "cascade" }),
    positionId: uuid("position_id")
      .notNull()
      .references(() => positions.id, { onDelete: "cascade" }),
    effect: permissionEffectEnum("effect").notNull().default("ALLOW")
  },
  (table) => [
    primaryKey({ columns: [table.policyId, table.positionId] }),
    index("doc_policy_positions_policy_idx").on(table.policyId)
  ]
);

/**
 * document_policy_functional_roles — Functional role requirements on a document policy.
 */
export const documentPolicyFunctionalRoles = pgTable(
  "document_policy_functional_roles",
  {
    policyId: uuid("policy_id")
      .notNull()
      .references(() => documentAccessPolicies.id, { onDelete: "cascade" }),
    functionalRoleId: uuid("functional_role_id")
      .notNull()
      .references(() => functionalRoles.id, { onDelete: "cascade" }),
    effect: permissionEffectEnum("effect").notNull().default("ALLOW")
  },
  (table) => [
    primaryKey({ columns: [table.policyId, table.functionalRoleId] }),
    index("doc_policy_func_roles_policy_idx").on(table.policyId)
  ]
);

/**
 * document_policy_restricted_groups — Restricted group requirements on a document policy.
 * All listed groups MUST be satisfied (AND semantics).
 */
export const documentPolicyRestrictedGroups = pgTable(
  "document_policy_restricted_groups",
  {
    policyId: uuid("policy_id")
      .notNull()
      .references(() => documentAccessPolicies.id, { onDelete: "cascade" }),
    restrictedGroupId: uuid("restricted_group_id")
      .notNull()
      .references(() => restrictedGroups.id, { onDelete: "cascade" })
  },
  (table) => [
    primaryKey({ columns: [table.policyId, table.restrictedGroupId] }),
    index("doc_policy_restricted_groups_policy_idx").on(table.policyId)
  ]
);

/**
 * document_policy_user_overrides — Explicit per-user ALLOW or DENY on a document policy.
 * DENY overrides all inherited ALLOWs (explicit deny is absolute).
 */
export const documentPolicyUserOverrides = pgTable(
  "document_policy_user_overrides",
  {
    policyId: uuid("policy_id")
      .notNull()
      .references(() => documentAccessPolicies.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    effect: permissionEffectEnum("effect").notNull(),
    grantedById: uuid("granted_by_id")
      .notNull()
      .references(() => users.id),
    grantedAt: timestamp("granted_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    primaryKey({ columns: [table.policyId, table.userId] }),
    index("doc_policy_user_overrides_policy_idx").on(table.policyId),
    index("doc_policy_user_overrides_user_idx").on(table.userId)
  ]
);

/**
 * temporary_delegations — Defined in schema for completeness per frozen spec.
 * Delegation BEHAVIOR is NOT implemented in Phase 5A.
 */
export const temporaryDelegations = pgTable(
  "temporary_delegations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fromUserId: uuid("from_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    toUserId: uuid("to_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    permissionScope: jsonb("permission_scope").$type<Record<string, unknown>>().notNull(),
    validFrom: timestamp("valid_from", { withTimezone: true }).notNull(),
    validUntil: timestamp("valid_until", { withTimezone: true }).notNull(),
    reason: text("reason").notNull(),
    approvedById: uuid("approved_by_id").references(() => users.id, { onDelete: "set null" }),
    status: delegationStatusEnum("status").notNull().default("ACTIVE"),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    revokedById: uuid("revoked_by_id").references(() => users.id, { onDelete: "set null" }),
    auditMetadata: jsonb("audit_metadata").$type<Record<string, unknown>>().notNull().default({}),
    ...timestamps
  },
  (table) => [
    index("temporary_delegations_from_user_idx").on(table.fromUserId),
    index("temporary_delegations_to_user_idx").on(table.toUserId),
    index("temporary_delegations_status_until_idx").on(table.status, table.validUntil)
  ]
);
