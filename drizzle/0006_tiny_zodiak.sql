ALTER TABLE "ai_usage" ADD COLUMN "requested_tier" text;--> statement-breakpoint
ALTER TABLE "ai_usage" ADD COLUMN "actual_tier" text;--> statement-breakpoint
ALTER TABLE "ai_usage" ADD COLUMN "requested_model" text;--> statement-breakpoint
ALTER TABLE "ai_usage" ADD COLUMN "routing_reason" text;