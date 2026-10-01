CREATE TYPE "public"."document_processing_state" AS ENUM('UPLOADED', 'QUARANTINED', 'SCANNING', 'PROCESSING', 'PARSED', 'CHUNKED', 'INDEX_READY', 'FAILED', 'ARCHIVED');--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'DOCUMENT_UPLOAD' BEFORE 'CASE_CHANGE';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'DOCUMENT_SCAN_FAILED' BEFORE 'CASE_CHANGE';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'DOCUMENT_PROCESSING_FAILED' BEFORE 'CASE_CHANGE';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'DOCUMENT_REPROCESS' BEFORE 'CASE_CHANGE';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'DOCUMENT_METADATA_UPDATE' BEFORE 'CASE_CHANGE';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'DOCUMENT_PERMISSION_UPDATE' BEFORE 'CASE_CHANGE';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'DOCUMENT_VERSION_CREATED' BEFORE 'CASE_CHANGE';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'DOCUMENT_ACTIVATED' BEFORE 'CASE_CHANGE';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'DOCUMENT_SUPERSEDED' BEFORE 'CASE_CHANGE';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'DOCUMENT_ARCHIVED' BEFORE 'CASE_CHANGE';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'DOCUMENT_DOWNLOAD' BEFORE 'CASE_CHANGE';--> statement-breakpoint
ALTER TYPE "public"."document_type" ADD VALUE 'REGULATION' BEFORE 'POLICY';--> statement-breakpoint
ALTER TYPE "public"."document_type" ADD VALUE 'INTERNAL_POLICY' BEFORE 'POLICY';--> statement-breakpoint
ALTER TYPE "public"."document_type" ADD VALUE 'MANUAL' BEFORE 'GUIDELINE';--> statement-breakpoint
ALTER TYPE "public"."document_type" ADD VALUE 'CHECKLIST' BEFORE 'GUIDELINE';--> statement-breakpoint
ALTER TYPE "public"."document_type" ADD VALUE 'TRAINING_MATERIAL' BEFORE 'GUIDELINE';--> statement-breakpoint
ALTER TYPE "public"."document_type" ADD VALUE 'APPROVED_HISTORICAL_CASE' BEFORE 'OTHER';--> statement-breakpoint
ALTER TYPE "public"."processing_status" ADD VALUE 'RETRYING' BEFORE 'SUCCEEDED';--> statement-breakpoint
ALTER TYPE "public"."processing_status" ADD VALUE 'COMPLETED' BEFORE 'SUCCEEDED';--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "document_id" uuid;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "sheet_name" text;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "heading" text;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "section" text;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "classification" "security_classification";--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "department_id" uuid;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "document_status" "document_status";--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "document_type" "document_type";--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "version" integer;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "effective_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "document_processing_jobs" ADD COLUMN "max_attempts" integer DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE "document_processing_jobs" ADD COLUMN "last_error_message" text;--> statement-breakpoint
ALTER TABLE "document_processing_jobs" ADD COLUMN "next_attempt_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "document_versions" ADD COLUMN "quarantine_storage_key" text;--> statement-breakpoint
ALTER TABLE "document_versions" ADD COLUMN "source_file_name" text;--> statement-breakpoint
ALTER TABLE "document_versions" ADD COLUMN "status" "document_status" DEFAULT 'DRAFT' NOT NULL;--> statement-breakpoint
ALTER TABLE "document_versions" ADD COLUMN "processing_status" "document_processing_state" DEFAULT 'UPLOADED' NOT NULL;--> statement-breakpoint
ALTER TABLE "document_versions" ADD COLUMN "scanner_status" text DEFAULT 'PENDING' NOT NULL;--> statement-breakpoint
ALTER TABLE "document_versions" ADD COLUMN "scanner_provider" text;--> statement-breakpoint
ALTER TABLE "document_versions" ADD COLUMN "scanner_result" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "document_versions" ADD COLUMN "parsed_text" text;--> statement-breakpoint
ALTER TABLE "document_versions" ADD COLUMN "parser_provider" text;--> statement-breakpoint
ALTER TABLE "document_versions" ADD COLUMN "ocr_status" text DEFAULT 'NOT_REQUIRED' NOT NULL;--> statement-breakpoint
ALTER TABLE "document_versions" ADD COLUMN "ocr_provider" text;--> statement-breakpoint
ALTER TABLE "document_versions" ADD COLUMN "ocr_provenance" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "document_versions" ADD COLUMN "processing_error" text;--> statement-breakpoint
ALTER TABLE "document_versions" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "tags" text[] DEFAULT ARRAY[]::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "review_at" timestamp with time zone;--> statement-breakpoint
UPDATE "document_versions" SET "source_file_name" = regexp_replace("storage_key", '^.*/', '') WHERE "source_file_name" IS NULL;--> statement-breakpoint
ALTER TABLE "document_versions" ALTER COLUMN "source_file_name" SET NOT NULL;--> statement-breakpoint
UPDATE "document_chunks" c SET
  "document_id" = v."document_id",
  "classification" = d."classification",
  "department_id" = d."owner_department_id",
  "document_status" = d."status",
  "document_type" = d."type",
  "version" = v."version",
  "effective_at" = d."effective_at"
FROM "document_versions" v
JOIN "documents" d ON d."id" = v."document_id"
WHERE c."document_version_id" = v."id";--> statement-breakpoint
ALTER TABLE "document_chunks" ALTER COLUMN "document_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "document_chunks" ALTER COLUMN "classification" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "document_chunks" ALTER COLUMN "document_status" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "document_chunks" ALTER COLUMN "document_type" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "document_chunks" ALTER COLUMN "version" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD CONSTRAINT "document_chunks_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD CONSTRAINT "document_chunks_department_id_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."departments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "document_versions_one_active_uq" ON "document_versions" USING btree ("document_id") WHERE "document_versions"."status" = 'ACTIVE';--> statement-breakpoint
CREATE INDEX "document_versions_checksum_idx" ON "document_versions" USING btree ("checksum_sha256");--> statement-breakpoint
CREATE INDEX "document_versions_processing_idx" ON "document_versions" USING btree ("processing_status");
