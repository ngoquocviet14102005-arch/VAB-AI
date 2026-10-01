ALTER TABLE "ai_usage" ADD COLUMN "thinking_level" text;--> statement-breakpoint
ALTER TABLE "ai_usage" ADD COLUMN "fallback_used" boolean DEFAULT false NOT NULL;