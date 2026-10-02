CREATE TYPE "public"."access_scope" AS ENUM('SELF', 'ORG_UNIT', 'SELF_AND_DESCENDANTS', 'EXPLICIT', 'BANK_WIDE');--> statement-breakpoint
CREATE TYPE "public"."clearance_level" AS ENUM('PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'RESTRICTED');--> statement-breakpoint
CREATE TYPE "public"."delegation_status" AS ENUM('ACTIVE', 'EXPIRED', 'REVOKED');--> statement-breakpoint
CREATE TYPE "public"."org_unit_type" AS ENUM('BANK', 'GENERAL_ASSEMBLY', 'BOARD', 'COMMITTEE', 'CONTROL_BODY', 'COUNCIL', 'DIVISION', 'CENTER', 'DEPARTMENT', 'OFFICE', 'TEAM', 'BRANCH', 'TRANSACTION_OFFICE');--> statement-breakpoint
CREATE TABLE "document_access_policies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid NOT NULL,
	"owner_org_unit_id" uuid,
	"minimum_clearance" "clearance_level" DEFAULT 'INTERNAL' NOT NULL,
	"include_descendants" boolean DEFAULT false NOT NULL,
	"created_by_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document_policy_functional_roles" (
	"policy_id" uuid NOT NULL,
	"functional_role_id" uuid NOT NULL,
	"effect" "permission_effect" DEFAULT 'ALLOW' NOT NULL,
	CONSTRAINT "document_policy_functional_roles_policy_id_functional_role_id_pk" PRIMARY KEY("policy_id","functional_role_id")
);
--> statement-breakpoint
CREATE TABLE "document_policy_org_units" (
	"policy_id" uuid NOT NULL,
	"org_unit_id" uuid NOT NULL,
	"effect" "permission_effect" DEFAULT 'ALLOW' NOT NULL,
	CONSTRAINT "document_policy_org_units_policy_id_org_unit_id_pk" PRIMARY KEY("policy_id","org_unit_id")
);
--> statement-breakpoint
CREATE TABLE "document_policy_positions" (
	"policy_id" uuid NOT NULL,
	"position_id" uuid NOT NULL,
	"effect" "permission_effect" DEFAULT 'ALLOW' NOT NULL,
	CONSTRAINT "document_policy_positions_policy_id_position_id_pk" PRIMARY KEY("policy_id","position_id")
);
--> statement-breakpoint
CREATE TABLE "document_policy_restricted_groups" (
	"policy_id" uuid NOT NULL,
	"restricted_group_id" uuid NOT NULL,
	CONSTRAINT "document_policy_restricted_groups_policy_id_restricted_group_id_pk" PRIMARY KEY("policy_id","restricted_group_id")
);
--> statement-breakpoint
CREATE TABLE "document_policy_user_overrides" (
	"policy_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"effect" "permission_effect" NOT NULL,
	"granted_by_id" uuid NOT NULL,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "document_policy_user_overrides_policy_id_user_id_pk" PRIMARY KEY("policy_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "functional_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"name_en" text,
	"description" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "org_units" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"name_en" text,
	"type" "org_unit_type" NOT NULL,
	"parent_id" uuid,
	"level" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "positions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"name_en" text,
	"level" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "restricted_group_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"restricted_group_id" uuid NOT NULL,
	"granted_by_id" uuid NOT NULL,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "restricted_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "temporary_delegations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"from_user_id" uuid NOT NULL,
	"to_user_id" uuid NOT NULL,
	"permission_scope" jsonb NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_until" timestamp with time zone NOT NULL,
	"reason" text NOT NULL,
	"approved_by_id" uuid,
	"status" "delegation_status" DEFAULT 'ACTIVE' NOT NULL,
	"revoked_at" timestamp with time zone,
	"revoked_by_id" uuid,
	"audit_metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_functional_role_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"functional_role_id" uuid NOT NULL,
	"org_unit_id" uuid,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"assigned_by_id" uuid
);
--> statement-breakpoint
CREATE TABLE "user_org_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"org_unit_id" uuid NOT NULL,
	"position_id" uuid,
	"clearance" "clearance_level" DEFAULT 'INTERNAL' NOT NULL,
	"access_scope" "access_scope" DEFAULT 'ORG_UNIT' NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"assigned_by_id" uuid
);
--> statement-breakpoint
ALTER TABLE "document_access_policies" ADD CONSTRAINT "document_access_policies_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_access_policies" ADD CONSTRAINT "document_access_policies_owner_org_unit_id_org_units_id_fk" FOREIGN KEY ("owner_org_unit_id") REFERENCES "public"."org_units"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_access_policies" ADD CONSTRAINT "document_access_policies_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_policy_functional_roles" ADD CONSTRAINT "document_policy_functional_roles_policy_id_document_access_policies_id_fk" FOREIGN KEY ("policy_id") REFERENCES "public"."document_access_policies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_policy_functional_roles" ADD CONSTRAINT "document_policy_functional_roles_functional_role_id_functional_roles_id_fk" FOREIGN KEY ("functional_role_id") REFERENCES "public"."functional_roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_policy_org_units" ADD CONSTRAINT "document_policy_org_units_policy_id_document_access_policies_id_fk" FOREIGN KEY ("policy_id") REFERENCES "public"."document_access_policies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_policy_org_units" ADD CONSTRAINT "document_policy_org_units_org_unit_id_org_units_id_fk" FOREIGN KEY ("org_unit_id") REFERENCES "public"."org_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_policy_positions" ADD CONSTRAINT "document_policy_positions_policy_id_document_access_policies_id_fk" FOREIGN KEY ("policy_id") REFERENCES "public"."document_access_policies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_policy_positions" ADD CONSTRAINT "document_policy_positions_position_id_positions_id_fk" FOREIGN KEY ("position_id") REFERENCES "public"."positions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_policy_restricted_groups" ADD CONSTRAINT "document_policy_restricted_groups_policy_id_document_access_policies_id_fk" FOREIGN KEY ("policy_id") REFERENCES "public"."document_access_policies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_policy_restricted_groups" ADD CONSTRAINT "document_policy_restricted_groups_restricted_group_id_restricted_groups_id_fk" FOREIGN KEY ("restricted_group_id") REFERENCES "public"."restricted_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_policy_user_overrides" ADD CONSTRAINT "document_policy_user_overrides_policy_id_document_access_policies_id_fk" FOREIGN KEY ("policy_id") REFERENCES "public"."document_access_policies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_policy_user_overrides" ADD CONSTRAINT "document_policy_user_overrides_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_policy_user_overrides" ADD CONSTRAINT "document_policy_user_overrides_granted_by_id_users_id_fk" FOREIGN KEY ("granted_by_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restricted_group_memberships" ADD CONSTRAINT "restricted_group_memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restricted_group_memberships" ADD CONSTRAINT "restricted_group_memberships_restricted_group_id_restricted_groups_id_fk" FOREIGN KEY ("restricted_group_id") REFERENCES "public"."restricted_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restricted_group_memberships" ADD CONSTRAINT "restricted_group_memberships_granted_by_id_users_id_fk" FOREIGN KEY ("granted_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "temporary_delegations" ADD CONSTRAINT "temporary_delegations_from_user_id_users_id_fk" FOREIGN KEY ("from_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "temporary_delegations" ADD CONSTRAINT "temporary_delegations_to_user_id_users_id_fk" FOREIGN KEY ("to_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "temporary_delegations" ADD CONSTRAINT "temporary_delegations_approved_by_id_users_id_fk" FOREIGN KEY ("approved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "temporary_delegations" ADD CONSTRAINT "temporary_delegations_revoked_by_id_users_id_fk" FOREIGN KEY ("revoked_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_functional_role_assignments" ADD CONSTRAINT "user_functional_role_assignments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_functional_role_assignments" ADD CONSTRAINT "user_functional_role_assignments_functional_role_id_functional_roles_id_fk" FOREIGN KEY ("functional_role_id") REFERENCES "public"."functional_roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_functional_role_assignments" ADD CONSTRAINT "user_functional_role_assignments_org_unit_id_org_units_id_fk" FOREIGN KEY ("org_unit_id") REFERENCES "public"."org_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_functional_role_assignments" ADD CONSTRAINT "user_functional_role_assignments_assigned_by_id_users_id_fk" FOREIGN KEY ("assigned_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_org_assignments" ADD CONSTRAINT "user_org_assignments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_org_assignments" ADD CONSTRAINT "user_org_assignments_org_unit_id_org_units_id_fk" FOREIGN KEY ("org_unit_id") REFERENCES "public"."org_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_org_assignments" ADD CONSTRAINT "user_org_assignments_position_id_positions_id_fk" FOREIGN KEY ("position_id") REFERENCES "public"."positions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_org_assignments" ADD CONSTRAINT "user_org_assignments_assigned_by_id_users_id_fk" FOREIGN KEY ("assigned_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "document_access_policies_doc_uq" ON "document_access_policies" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "document_access_policies_org_unit_idx" ON "document_access_policies" USING btree ("owner_org_unit_id");--> statement-breakpoint
CREATE INDEX "doc_policy_func_roles_policy_idx" ON "document_policy_functional_roles" USING btree ("policy_id");--> statement-breakpoint
CREATE INDEX "doc_policy_org_units_policy_idx" ON "document_policy_org_units" USING btree ("policy_id");--> statement-breakpoint
CREATE INDEX "doc_policy_positions_policy_idx" ON "document_policy_positions" USING btree ("policy_id");--> statement-breakpoint
CREATE INDEX "doc_policy_restricted_groups_policy_idx" ON "document_policy_restricted_groups" USING btree ("policy_id");--> statement-breakpoint
CREATE INDEX "doc_policy_user_overrides_policy_idx" ON "document_policy_user_overrides" USING btree ("policy_id");--> statement-breakpoint
CREATE INDEX "doc_policy_user_overrides_user_idx" ON "document_policy_user_overrides" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "functional_roles_code_uq" ON "functional_roles" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "org_units_code_uq" ON "org_units" USING btree ("code");--> statement-breakpoint
CREATE INDEX "org_units_parent_idx" ON "org_units" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "org_units_type_active_idx" ON "org_units" USING btree ("type","active");--> statement-breakpoint
CREATE UNIQUE INDEX "positions_code_uq" ON "positions" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "restricted_group_membership_uq" ON "restricted_group_memberships" USING btree ("user_id","restricted_group_id");--> statement-breakpoint
CREATE INDEX "restricted_group_memberships_user_idx" ON "restricted_group_memberships" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "restricted_groups_code_uq" ON "restricted_groups" USING btree ("code");--> statement-breakpoint
CREATE INDEX "temporary_delegations_from_user_idx" ON "temporary_delegations" USING btree ("from_user_id");--> statement-breakpoint
CREATE INDEX "temporary_delegations_to_user_idx" ON "temporary_delegations" USING btree ("to_user_id");--> statement-breakpoint
CREATE INDEX "temporary_delegations_status_until_idx" ON "temporary_delegations" USING btree ("status","valid_until");--> statement-breakpoint
CREATE INDEX "user_func_role_user_idx" ON "user_functional_role_assignments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_func_role_role_idx" ON "user_functional_role_assignments" USING btree ("functional_role_id");--> statement-breakpoint
CREATE UNIQUE INDEX "user_org_assignments_user_unit_uq" ON "user_org_assignments" USING btree ("user_id","org_unit_id");--> statement-breakpoint
CREATE INDEX "user_org_assignments_org_unit_idx" ON "user_org_assignments" USING btree ("org_unit_id");--> statement-breakpoint
CREATE INDEX "user_org_assignments_user_idx" ON "user_org_assignments" USING btree ("user_id");