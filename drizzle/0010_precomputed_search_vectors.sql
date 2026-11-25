-- Precomputed, accent-folded full-text vectors so lexical search does not fold 20M+ characters per query.
ALTER TABLE "document_chunks" ADD COLUMN IF NOT EXISTS "search_vector" tsvector
  GENERATED ALWAYS AS (to_tsvector('simple', vab_fold(content))) STORED;
--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN IF NOT EXISTS "title_vector" tsvector
  GENERATED ALWAYS AS (to_tsvector('simple', vab_fold(title))) STORED;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "document_chunks_search_vector_idx" ON "document_chunks" USING gin ("search_vector");
