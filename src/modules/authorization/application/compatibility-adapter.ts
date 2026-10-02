/**
 * Phase 5A — Authorization Compatibility Adapter
 *
 * Dual-read strategy:
 * - If a document has a valid Phase 5 access policy in `document_access_policies`
 *   → use AuthorizationEngineV2
 * - If a document has NO Phase 5 policy
 *   → use existing Phase 4 canUserViewDocument (engine v1)
 *
 * INVARIANTS:
 * - Absence of a V2 policy NEVER broadens access vs Phase 4.
 * - Phase 4 canUserViewDocument behavior is UNCHANGED.
 * - The adapter exposes which engine made the decision: "v1" | "v2".
 * - No unauthorized chunk may reach BGE regardless of engine version.
 */
import "server-only";

import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { canUserViewDocument, userClearance } from "@/modules/documents/domain/access-policy";
import type { DocumentAccessResource } from "@/modules/documents/domain/access-policy";
import type {
  UserAccessPrincipalV2,
  DocumentAccessPolicyV2,
  DocumentLifecycleSnapshot,
  AuthorizationResult,
  ClearanceLevel,
  AccessScope
} from "@/modules/authorization/domain/types";
import {
  evaluateAuthorizationV2,
  deriveEffectiveClearance
} from "@/modules/authorization/domain/engine-v2";
import type { AuthorizationContext } from "@/modules/authorization/domain/engine-v2";

// ─── Adapter result ───────────────────────────────────────────────────────────

export interface CompatibilityAuthResult {
  allowed: boolean;
  authorizationEngine: "v1" | "v2";
  v2Result: AuthorizationResult | null; // null if v1 was used
}

// ─── Phase 4 V1 path ─────────────────────────────────────────────────────────

/**
 * Evaluate document access using the existing Phase 4 engine.
 * Called when no Phase 5 policy exists for the document.
 */
function evaluateV1(
  user: AuthenticatedUser,
  resource: DocumentAccessResource
): CompatibilityAuthResult {
  const allowed = canUserViewDocument(user, resource);
  return { allowed, authorizationEngine: "v1", v2Result: null };
}

// ─── Phase 5A V2 path ─────────────────────────────────────────────────────────

/**
 * Evaluate document access using AuthorizationEngineV2.
 * Called when a Phase 5 policy exists for the document.
 */
function evaluateV2(
  principal: UserAccessPrincipalV2,
  lifecycle: DocumentLifecycleSnapshot,
  policy: DocumentAccessPolicyV2,
  context: AuthorizationContext
): CompatibilityAuthResult {
  const v2Result = evaluateAuthorizationV2(principal, lifecycle, policy, context);
  return {
    allowed: v2Result.decision === "ALLOW",
    authorizationEngine: "v2",
    v2Result
  };
}

// ─── Main adapter ─────────────────────────────────────────────────────────────

export interface AdapterInput {
  /** Phase 4 user — always provided for backward compatibility */
  user: AuthenticatedUser;
  /** Phase 4 document resource — always provided for fallback */
  v1Resource: DocumentAccessResource;
  /** V2 principal — provided when V2 path should be tried */
  v2Principal?: UserAccessPrincipalV2 | null;
  /** V2 document lifecycle snapshot */
  v2Lifecycle?: DocumentLifecycleSnapshot | null;
  /** V2 document access policy (null = no Phase 5 policy exists → use V1) */
  v2Policy?: DocumentAccessPolicyV2 | null;
  /** V2 org unit hierarchy context */
  v2Context?: AuthorizationContext | null;
}

/**
 * Resolve which authorization engine to use and evaluate.
 *
 * Decision rule:
 *   - v2Policy is set and v2Principal/v2Lifecycle/v2Context are available → use V2
 *   - Otherwise → use V1 (Phase 4 behavior)
 *
 * Absence of V2 policy NEVER widens access. If V2 policy is missing, V1 applies its
 * own conservative deny logic.
 */
export function resolveAndEvaluate(input: AdapterInput): CompatibilityAuthResult {
  const { user, v1Resource, v2Principal, v2Lifecycle, v2Policy, v2Context } = input;

  if (v2Policy && v2Principal && v2Lifecycle && v2Context) {
    return evaluateV2(v2Principal, v2Lifecycle, v2Policy, v2Context);
  }

  // No V2 policy → fall back to V1. This is the safe path.
  return evaluateV1(user, v1Resource);
}

// ─── Principal builder ─────────────────────────────────────────────────────────

export interface UserOrgAssignmentRow {
  orgUnitId: string;
  positionCode: string | null;
  clearance: ClearanceLevel;
  accessScope: AccessScope;
  isPrimary: boolean;
}

/**
 * Build a UserAccessPrincipalV2 from database rows.
 * Called by the retrieval scope builder when constructing V2 scope.
 */
export function buildUserPrincipalV2(
  userId: string,
  orgAssignments: readonly UserOrgAssignmentRow[],
  functionalRoleCodes: readonly string[],
  restrictedGroupCodes: readonly string[]
): UserAccessPrincipalV2 {
  const effectiveClearance = deriveEffectiveClearance(orgAssignments.map((a) => a.clearance));
  return {
    userId,
    orgAssignments,
    functionalRoleCodes,
    restrictedGroupCodes,
    effectiveClearance,
    engineVersion: "v2"
  };
}

/**
 * Build a minimal V2 principal from a Phase 4 AuthenticatedUser.
 * Used during migration when user has no V2 org assignments yet.
 * Maps ADMIN → RESTRICTED, MANAGER → CONFIDENTIAL, EMPLOYEE → INTERNAL.
 */
export function buildFallbackPrincipalFromV1User(user: AuthenticatedUser): UserAccessPrincipalV2 {
  // Map Phase 4 clearance shim to explicit clearance
  const v1Clearance = userClearance(user) as ClearanceLevel;
  return {
    userId: user.id,
    orgAssignments: [], // no V2 org assignments yet
    functionalRoleCodes: [], // no V2 functional roles yet
    restrictedGroupCodes: [], // no restricted group memberships yet
    effectiveClearance: v1Clearance,
    engineVersion: "v2"
  };
}

/**
 * Build a minimal V2 org unit node list from Phase 4 department IDs.
 * Used as a no-op hierarchy context when no Phase 5 org units exist yet.
 */
export function buildEmptyOrgContext(): AuthorizationContext {
  return { allOrgUnits: [] };
}
