ALTER TYPE "public"."audit_action" ADD VALUE 'AI_QUERY';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'AI_RESPONSE';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'AI_PROVIDER_FAILURE';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'RAG_RETRIEVAL';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CITATION_VALIDATION_FAILURE';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'PII_REDACTION_APPLIED';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'EXTERNAL_AI_BLOCKED';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CONVERSATION_CREATED';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CONVERSATION_DELETED';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'FEEDBACK_SUBMITTED';--> statement-breakpoint
ALTER TABLE "ai_usage" ADD COLUMN "message_id" uuid;--> statement-breakpoint
ALTER TABLE "ai_usage" ADD COLUMN "embedding_tokens" integer;--> statement-breakpoint
ALTER TABLE "ai_usage" ADD COLUMN "retrieved_chunk_count" integer;--> statement-breakpoint
ALTER TABLE "ai_usage" ADD COLUMN "kind" text DEFAULT 'CHAT' NOT NULL;--> statement-breakpoint
ALTER TABLE "citations" ADD COLUMN "document_id" uuid;--> statement-breakpoint
ALTER TABLE "citations" ADD COLUMN "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "embedding_status" text DEFAULT 'PENDING' NOT NULL;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "embedding_provider" text;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "embedding_hash" text;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "embedding_dimensions" integer;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "embedding_attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "embedding_error" text;--> statement-breakpoint
ALTER TABLE "document_chunks" ADD COLUMN "embedding_updated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "feedback" ADD COLUMN "category" text DEFAULT 'HELPFUL' NOT NULL;--> statement-breakpoint
ALTER TABLE "message_attachments" ADD COLUMN "extracted_text" text;--> statement-breakpoint
ALTER TABLE "message_attachments" ADD COLUMN "extraction_status" text DEFAULT 'PENDING' NOT NULL;--> statement-breakpoint
ALTER TABLE "message_attachments" ADD COLUMN "checksum_sha256" text;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "provider" text;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "status" text DEFAULT 'COMPLETE' NOT NULL;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "grounding_status" text;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "response" jsonb;--> statement-breakpoint
ALTER TABLE "ai_usage" ADD CONSTRAINT "ai_usage_message_id_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "citations" ADD CONSTRAINT "citations_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX document_chunks_embedding_hnsw_idx ON document_chunks USING hnsw (embedding vector_cosine_ops) WHERE embedding_status='READY';
--> statement-breakpoint
CREATE INDEX document_chunks_lexical_idx ON document_chunks USING gin(to_tsvector('simple', content));
--> statement-breakpoint
ALTER TABLE document_chunks ADD CONSTRAINT embedding_state_valid CHECK (embedding_status IN ('PENDING','EMBEDDING','READY','FAILED'));
--> statement-breakpoint
ALTER TABLE document_chunks ADD CONSTRAINT embedding_ready_valid CHECK (embedding_status <> 'READY' OR (embedding IS NOT NULL AND embedding_dimensions=1536 AND embedding_hash IS NOT NULL AND embedding_model IS NOT NULL AND embedding_provider IS NOT NULL));
