ALTER TYPE "public"."audit_action" ADD VALUE 'SOURCE_VIEWED';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'SOURCE_DOWNLOAD_ATTEMPT';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'SOURCE_ACCESS_DENIED';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'KNOWLEDGE_SEARCH';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CASE_CREATED';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CASE_UPDATED';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CASE_STATUS_CHANGED';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CASE_ESCALATED';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CASE_RESOLVED';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CASE_ARCHIVED';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CASE_FILE_UPLOADED';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CASE_FILE_DOWNLOADED';--> statement-breakpoint
ALTER TYPE "public"."case_status" ADD VALUE 'INVESTIGATING' BEFORE 'RESOLVED';--> statement-breakpoint
ALTER TYPE "public"."case_status" ADD VALUE 'WAITING_FOR_INFORMATION' BEFORE 'RESOLVED';--> statement-breakpoint
ALTER TYPE "public"."case_status" ADD VALUE 'ESCALATED' BEFORE 'RESOLVED';--> statement-breakpoint
ALTER TYPE "public"."case_status" ADD VALUE 'ARCHIVED';--> statement-breakpoint
CREATE TABLE "case_citations" (
	"case_id" uuid NOT NULL,
	"citation_id" uuid NOT NULL,
	"linked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "case_citations_case_id_citation_id_pk" PRIMARY KEY("case_id","citation_id")
);
--> statement-breakpoint
CREATE TABLE "case_messages" (
	"case_id" uuid NOT NULL,
	"message_id" uuid NOT NULL,
	"linked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "case_messages_case_id_message_id_pk" PRIMARY KEY("case_id","message_id")
);
--> statement-breakpoint
ALTER TABLE "case_files" ADD COLUMN "checksum_sha256" text;--> statement-breakpoint
ALTER TABLE "case_files" ADD COLUMN "scanner_provider" text;--> statement-breakpoint
ALTER TABLE "case_files" ADD COLUMN "scanner_result" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "cases" ADD COLUMN "conversation_id" uuid;--> statement-breakpoint
ALTER TABLE "cases" ADD COLUMN "resolution" text;--> statement-breakpoint
ALTER TABLE "cases" ADD COLUMN "resolved_by_id" uuid;--> statement-breakpoint
ALTER TABLE "cases" ADD COLUMN "escalated_to_department_id" uuid;--> statement-breakpoint
ALTER TABLE "case_citations" ADD CONSTRAINT "case_citations_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_citations" ADD CONSTRAINT "case_citations_citation_id_citations_id_fk" FOREIGN KEY ("citation_id") REFERENCES "public"."citations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_messages" ADD CONSTRAINT "case_messages_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_messages" ADD CONSTRAINT "case_messages_message_id_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cases" ADD CONSTRAINT "cases_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cases" ADD CONSTRAINT "cases_resolved_by_id_users_id_fk" FOREIGN KEY ("resolved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cases" ADD CONSTRAINT "cases_escalated_to_department_id_departments_id_fk" FOREIGN KEY ("escalated_to_department_id") REFERENCES "public"."departments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cases_department_updated_idx" ON "cases" USING btree ("department_id","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "cases_conversation_uq" ON "cases" USING btree ("conversation_id") WHERE "cases"."conversation_id" is not null;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION prevent_case_event_mutation() RETURNS trigger AS $$
BEGIN
	IF pg_trigger_depth() = 1 THEN
		RAISE EXCEPTION 'case event history is immutable';
	END IF;
	RETURN OLD;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER case_events_immutable BEFORE UPDATE OR DELETE ON case_events
FOR EACH ROW EXECUTE FUNCTION prevent_case_event_mutation();
