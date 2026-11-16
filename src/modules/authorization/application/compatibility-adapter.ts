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
 * - If a document is marked/configured for V2 but its policy cannot be safely evaluated:
 *   FAIL CLOSED (DENY) — never silently route to V1.
 */
import "server-only";

import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { canUserViewDocument, userClearance } from "@/modules/documents/domain/access-policy";
import type { DocumentAccessResource, DocumentAcl } from "@/modules/documents/domain/access-policy";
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
  deriveEffectiveClearance,
  type AuthorizationEvaluationMode,
  type AuthorizationContext
} from "@/modules/authorization/domain/engine-v2";
import type { Source } from "@/modules/rag/application/answer";
import { auditService } from "@/modules/audit/application/audit-service";
import { getDb } from "@/modules/database/client";
import { documentPermissions, roles } from "@/modules/database/schema";
import { eq, inArray } from "drizzle-orm";
import {
  loadDocumentAccessPolicies,
  loadUserAccessPrincipalV2,
  loadAuthorizationContext
} from "./policy-loader";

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
  context: AuthorizationContext,
  mode: AuthorizationEvaluationMode = "RETRIEVAL"
): CompatibilityAuthResult {
  const v2Result = evaluateAuthorizationV2(principal, lifecycle, policy, context, { mode });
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
  /** Whether the document has a designated V2 policy */
  hasV2Policy?: boolean;
  /** V2 principal — provided when V2 path should be tried */
  v2Principal?: UserAccessPrincipalV2 | null;
  /** V2 document lifecycle snapshot */
  v2Lifecycle?: DocumentLifecycleSnapshot | null;
  /** V2 document access policy (null = no Phase 5 policy exists → use V1) */
  v2Policy?: DocumentAccessPolicyV2 | null | "INVALID" | "ERROR";
  /** V2 org unit hierarchy context */
  v2Context?: AuthorizationContext | null;
  /** Whether policy or principal loading encountered a system error */
  loadError?: boolean;
  /** Evaluation mode */
  mode?: AuthorizationEvaluationMode;
}

/**
 * Resolve which authorization engine to use and evaluate.
 *
 * Decision rule:
 *   - isV2Configured is true or loadError is true:
 *     - If v2Policy is "INVALID" / "ERROR" or prerequisites missing: FAIL CLOSED (DENY, engine="v2")
 *     - If valid: evaluate with AuthorizationEngineV2 (engine="v2")
 *   - Otherwise: use V1 (Phase 4 behavior, engine="v1")
 *
 * Absence of V2 policy NEVER widens access. If V2 policy is missing, V1 applies its
 * own conservative deny logic. System errors NEVER fallback to V1!
 */
export function resolveAndEvaluate(input: AdapterInput): CompatibilityAuthResult {
  const { user, v1Resource, hasV2Policy, v2Principal, v2Lifecycle, v2Policy, v2Context, loadError } = input;

  const isV2Configured = hasV2Policy === true || (v2Policy !== undefined && v2Policy !== null) || loadError === true;

  if (isV2Configured) {
    // If marked or configured for V2, but policy is invalid or evaluation prerequisites are missing or errored:
    // FAIL CLOSED. Never silently fall back to V1!
    if (loadError || v2Policy === "INVALID" || v2Policy === "ERROR" || !v2Policy || !v2Principal || !v2Lifecycle || !v2Context) {
      return {
        allowed: false,
        authorizationEngine: "v2",
        v2Result: {
          decision: "DENY",
          reasonCodes: ["DOCUMENT_NOT_ACTIVE"],
          steps: [
            {
              step: 0,
              label: "Policy Integrity & Fail-Closed Safety",
              outcome: "DENY",
              reasonCode: "DOCUMENT_NOT_ACTIVE",
              detail:
                "Document marked for V2 authorization but V2 policy, principal, or context is invalid, incomplete, or failed to load (fail-closed)"
            }
          ],
          matchedPolicyId: typeof v2Policy === "object" && v2Policy ? v2Policy.policyId : null,
          effectiveClearance: v2Principal?.effectiveClearance ?? null,
          effectiveScope: null,
          engineVersion: "v2"
        }
      };
    }

    return evaluateV2(v2Principal, v2Lifecycle, v2Policy, v2Context, input.mode);
  }

  // No V2 policy → fall back to V1. This is the safe path.
  return evaluateV1(user, v1Resource);
}

// ─── Candidates Authorizer for Retrieval Runtime ──────────────────────────────

export interface AuthorizeCandidatesOptions {
  principalV2?: UserAccessPrincipalV2 | null;
  policyMap?: Map<string, DocumentAccessPolicyV2 | "INVALID">;
  orgContext?: AuthorizationContext;
  aclMap?: Map<string, DocumentAcl[]>;
  mode?: AuthorizationEvaluationMode;
  policyLoader?: (
    documentIds: string[]
  ) => Promise<Map<string, DocumentAccessPolicyV2 | "INVALID">>;
  principalLoader?: (userId: string) => Promise<UserAccessPrincipalV2 | null>;
  contextLoader?: () => Promise<AuthorizationContext>;
  aclLoader?: (documentIds: string[]) => Promise<Map<string, DocumentAcl[]>>;
}

/**
 * Evaluates candidate chunks discovered during retrieval against the authorization compatibility adapter.
 *
 * Rules:
 * - V1 document (no V2 policy): evaluated by V1 authorization (`authorizationEngine: "v1"`).
 * - V2 document (has V2 policy): evaluated by `AuthorizationEngineV2` (`authorizationEngine: "v2"`).
 * - Invalid/corrupt V2 policy: fails closed (DENY, `authorizationEngine: "v2"`).
 * - Returns ONLY authorized sources.
 */
export async function authorizeCandidates(
  candidates: Source[],
  user: AuthenticatedUser,
  options: AuthorizeCandidatesOptions = {}
): Promise<{
  authorized: Source[];
  denied: Array<{ sourceId: string; documentId: string; engine: "v1" | "v2"; reason: string }>;
}> {
  if (candidates.length === 0) {
    return { authorized: [], denied: [] };
  }

  const documentIds = Array.from(new Set(candidates.map((c) => c.documentId)));

  // 1. Load policies
  let policyMap: Map<string, DocumentAccessPolicyV2 | "INVALID">;
  try {
    if (options.policyMap) {
      policyMap = options.policyMap;
    } else if (options.policyLoader) {
      policyMap = await options.policyLoader(documentIds);
    } else {
      policyMap = await loadDocumentAccessPolicies(documentIds);
    }
  } catch (err) {
    console.error(
      "[Authorization] Policy load failed in authorizeCandidates; failing closed",
      err instanceof Error ? err.message : "unknown"
    );
    return {
      authorized: [],
      denied: candidates.map((c) => ({
        sourceId: c.id,
        documentId: c.documentId,
        engine: "v2" as const,
        reason: "POLICY_LOAD_ERROR"
      }))
    };
  }

  // 2. Load V2 principal
  let principal: UserAccessPrincipalV2;
  try {
    if (options.principalV2 !== undefined && options.principalV2 !== null) {
      principal = options.principalV2;
    } else {
      const loadedPrincipal = options.principalLoader
        ? await options.principalLoader(user.id)
        : await loadUserAccessPrincipalV2(user.id);
      principal = loadedPrincipal ?? buildFallbackPrincipalFromV1User(user);
    }
  } catch (err) {
    console.error(
      "[Authorization] Principal load failed in authorizeCandidates; failing closed",
      err instanceof Error ? err.message : "unknown"
    );
    return {
      authorized: [],
      denied: candidates.map((c) => ({
        sourceId: c.id,
        documentId: c.documentId,
        engine: "v2" as const,
        reason: "PRINCIPAL_LOAD_ERROR"
      }))
    };
  }

  // 3. Load org context
  let orgContext: AuthorizationContext;
  try {
    if (options.orgContext) {
      orgContext = options.orgContext;
    } else {
      orgContext = options.contextLoader
        ? await options.contextLoader()
        : await loadAuthorizationContext();
    }
  } catch (err) {
    console.error(
      "[Authorization] Context load failed in authorizeCandidates; failing closed",
      err instanceof Error ? err.message : "unknown"
    );
    return {
      authorized: [],
      denied: candidates.map((c) => ({
        sourceId: c.id,
        documentId: c.documentId,
        engine: "v2" as const,
        reason: "CONTEXT_LOAD_ERROR"
      }))
    };
  }

  let aclMap = options.aclMap;
  let aclLoadError = false;
  const nonV2DocIds = documentIds.filter((id) => !policyMap.has(id));
  if (!aclMap && nonV2DocIds.length > 0) {
    if (options.aclLoader) {
      try {
        aclMap = await options.aclLoader(nonV2DocIds);
      } catch (err) {
        console.error(
          "[Authorization] Failed to load V1 ACLs via aclLoader; failing closed for non-V2 documents",
          err instanceof Error ? err.message : "unknown"
        );
        aclLoadError = true;
      }
    } else if (process.env.DATABASE_URL) {
      try {
        const rows = await getDb()
          .select({
            documentId: documentPermissions.documentId,
            effect: documentPermissions.effect,
            roleCode: roles.code,
            departmentId: documentPermissions.departmentId,
            userId: documentPermissions.userId
          })
          .from(documentPermissions)
          .leftJoin(roles, eq(documentPermissions.roleId, roles.id))
          .where(inArray(documentPermissions.documentId, nonV2DocIds));
        aclMap = new Map();
        for (const row of rows) {
          const list = aclMap.get(row.documentId) ?? [];
          list.push(row);
          aclMap.set(row.documentId, list);
        }
      } catch (err) {
        console.error(
          "[Authorization] Failed to load V1 ACLs from database; failing closed for non-V2 documents",
          err instanceof Error ? err.message : "unknown"
        );
        aclLoadError = true;
      }
    } else {
      // In offline testing without DATABASE_URL and without aclLoader, treat as confirmed empty ACL
      aclMap = new Map();
    }
  }

  const authorized: Source[] = [];
  const denied: Array<{
    sourceId: string;
    documentId: string;
    engine: "v1" | "v2";
    reason: string;
  }> = [];
  const delegatedUseEvents = new Map<string, { delegationId: string; documentId: string }>();

  for (const candidate of candidates) {
    const v2Policy = policyMap.get(candidate.documentId);
    const hasV2Policy = policyMap.has(candidate.documentId);

    // If candidate has no V2 policy and ACL loading failed with a system error:
    // FAIL CLOSED! An unverified ACL could contain an explicit DENY.
    // Never allow via owner/department fallback when ACL state is unconfirmed.
    if (!hasV2Policy && aclLoadError) {
      denied.push({
        sourceId: candidate.id,
        documentId: candidate.documentId,
        engine: "v1",
        reason: "ACL_LOAD_ERROR"
      });
      continue;
    }

    const lifecycle: DocumentLifecycleSnapshot = {
      status: (candidate.status as DocumentLifecycleSnapshot["status"]) ?? "ACTIVE",
      processingStatus: (candidate.processingStatus as DocumentLifecycleSnapshot["processingStatus"]) ?? "INDEX_READY",
      aiProcessingAllowed: true,
      effectiveAt: candidate.effectiveAt ? new Date(candidate.effectiveAt) : null,
      expiresAt: null
    };

    const v1Resource: DocumentAccessResource = {
      classification: candidate.classification as DocumentAccessResource["classification"],
      ownerId: candidate.ownerId ?? null,
      ownerDepartmentId: candidate.departmentId ?? null,
      permissions: aclMap?.get(candidate.documentId) ?? []
    };

    const evalResult = resolveAndEvaluate({
      user,
      v1Resource,
      hasV2Policy,
      v2Policy,
      v2Principal: principal,
      v2Lifecycle: lifecycle,
      v2Context: orgContext,
      mode: options.mode ?? "RETRIEVAL"
    });

    if (evalResult.allowed) {
      authorized.push({
        ...candidate,
        authorizationEngine: evalResult.authorizationEngine
      });
      for (const delegationId of evalResult.v2Result?.usedDelegationIds ?? []) {
        delegatedUseEvents.set(`${delegationId}:${candidate.documentId}`, {
          delegationId,
          documentId: candidate.documentId
        });
      }
    } else {
      denied.push({
        sourceId: candidate.id,
        documentId: candidate.documentId,
        engine: evalResult.authorizationEngine,
        reason: evalResult.v2Result?.reasonCodes.join(", ") ?? "V1_DENIED"
      });
    }
  }

  await Promise.all(
    [...delegatedUseEvents.values()].map(({ delegationId, documentId }) =>
      auditService.record({
        actorId: user.id,
        action: "ADMIN_ACCESS",
        resourceType: "temporary_delegation",
        resourceId: delegationId,
        outcome: "SUCCESS",
        metadata: {
          action: "DELEGATION_USED",
          delegationId,
          documentId
        }
      })
    )
  );

  return { authorized, denied };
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
