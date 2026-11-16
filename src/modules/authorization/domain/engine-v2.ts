/**
 * Phase 5A — Authorization Engine V2
 *
 * Implements the deterministic 10-step authorization precedence chain
 * defined in docs/architecture/phase-5-enterprise-authorization.md §2.
 *
 * INVARIANTS:
 * - Pure function: no I/O, no side effects, fully deterministic.
 * - Never returns sensitive document content.
 * - Explicit DENY always overrides inherited ALLOW (step 3 is checked before step 9).
 * - System Admin functional role does NOT bypass business authorization.
 * - Organizational seniority alone does NOT imply access.
 * - Empty optional policy dimensions are treated as "unrestricted", not "nobody allowed".
 * - Authorization must complete before any chunk reaches BGE/reranker/LLM.
 */

import type {
  UserAccessPrincipalV2,
  DocumentAccessPolicyV2,
  DocumentLifecycleSnapshot,
  AuthorizationResult,
  AuthorizationStep,
  ClearanceLevel,
  AccessScope,
  ReasonCode,
  OrgUnitNode
} from "./types";
import { hasSufficientClearance } from "./types";
import { matchesOrgScope, buildOrgUnitMap, isDescendant } from "./hierarchy";

// ─── Engine context ───────────────────────────────────────────────────────────

export interface AuthorizationContext {
  /** All org unit nodes known to the system (for hierarchy traversal) */
  allOrgUnits: readonly OrgUnitNode[];
  /** Evaluation timestamp (default: now) */
  asOf?: Date;
}

// ─── Engine entry point ───────────────────────────────────────────────────────

export type AuthorizationEvaluationMode = "RETRIEVAL" | "RESOURCE_ACCESS" | "HISTORICAL_REVIEW";

export interface EvaluationOptions {
  now?: Date;
  mode?: AuthorizationEvaluationMode;
}

/**
 * Evaluate authorization for a V2 principal against a V2 document policy.
 *
 * Returns a fully traced AuthorizationResult. The same function is used
 * by production retrieval AND the Permission Simulator — never diverge.
 */
export function evaluateAuthorizationV2(
  principal: UserAccessPrincipalV2 | null,
  lifecycle: DocumentLifecycleSnapshot,
  policy: DocumentAccessPolicyV2,
  context: AuthorizationContext,
  options?: Date | EvaluationOptions
): AuthorizationResult {
  const steps: AuthorizationStep[] = [];
  const reasonCodes: ReasonCode[] = [];
  const evalMode: AuthorizationEvaluationMode =
    options && !(options instanceof Date) && options.mode ? options.mode : "RETRIEVAL";
  const now =
    options instanceof Date
      ? options
      : (options?.now ?? context.asOf ?? new Date());
  const unitMap = buildOrgUnitMap(context.allOrgUnits);
  let evaluatedClearance = principal?.effectiveClearance ?? null;
  const usedDelegationIds = new Set<string>();

  // resolvedScope is set in step 6 and used in steps 9 and 10.
  let resolvedScope: AccessScope | null = null;

  // ─── Local helpers ─────────────────────────────────────────────────────────

  function deny(
    step: number,
    label: string,
    reasonCode: ReasonCode,
    detail: string
  ): AuthorizationResult {
    steps.push({ step, label, outcome: "DENY", reasonCode, detail });
    reasonCodes.push(reasonCode);
    return {
      decision: "DENY",
      reasonCodes,
      steps,
      matchedPolicyId: policy.policyId,
      effectiveClearance: evaluatedClearance,
      effectiveScope: null,
      engineVersion: "v2"
    };
  }

  function pass(step: number, label: string, reasonCode: ReasonCode, detail: string): void {
    steps.push({ step, label, outcome: "PASS", reasonCode, detail });
  }

  function allow(
    step: number,
    label: string,
    reasonCode: ReasonCode,
    detail: string,
    effectiveScope: AccessScope | null
  ): AuthorizationResult {
    steps.push({ step, label, outcome: "TERMINAL_ALLOW", reasonCode, detail });
    reasonCodes.push(reasonCode);
    return {
      decision: "ALLOW",
      reasonCodes,
      steps,
      matchedPolicyId: policy.policyId,
      effectiveClearance: evaluatedClearance,
      effectiveScope,
      engineVersion: "v2",
      usedDelegationIds: usedDelegationIds.size > 0 ? [...usedDelegationIds].sort() : undefined
    };
  }

  // ── Step 1: Authentication ────────────────────────────────────────────────
  if (!principal) {
    return deny(1, "Authentication", "AUTH_REQUIRED", "No authenticated principal provided");
  }
  pass(1, "Authentication", "AUTH_REQUIRED", `Authenticated principal: ${principal.userId}`);

  // ── Step 2: Document Lifecycle Eligibility ─────────────────────────────────
  {
    const { status, processingStatus, effectiveAt, expiresAt } = lifecycle;

    if (evalMode === "RESOURCE_ACCESS") {
      // In Resource Access mode (Document Management, metadata, activation, admin/owner view):
      // The user is managing or viewing the document resource. Lifecycle states like
      // DRAFT, SUPERSEDED, and EXPIRED are valid targets for authorized users.
      // Steps 3-10 (deny, restricted group, clearance, org scope, roles) still apply strictly.
      pass(
        2,
        "Lifecycle",
        "DOCUMENT_NOT_ACTIVE",
        `Resource access mode: lifecycle state is ${status} (processing: ${processingStatus})`
      );
    } else if (evalMode === "HISTORICAL_REVIEW") {
      // In Historical Review mode:
      // Superseded or expired indexed documents are eligible for historical audit/search.
      // DRAFT or future documents are never eligible.
      if (status === "DRAFT") {
        return deny(
          2,
          "Lifecycle",
          "DOCUMENT_NOT_ACTIVE",
          "Draft documents cannot be used in historical review"
        );
      }
      if (processingStatus !== "INDEX_READY") {
        return deny(
          2,
          "Lifecycle",
          "DOCUMENT_NOT_ACTIVE",
          `Processing status is ${processingStatus}; must be INDEX_READY`
        );
      }
      if (effectiveAt && effectiveAt > now) {
        return deny(
          2,
          "Lifecycle",
          "DOCUMENT_NOT_ACTIVE",
          `Document effective_at ${effectiveAt.toISOString()} is in the future`
        );
      }
      pass(
        2,
        "Lifecycle",
        "DOCUMENT_NOT_ACTIVE",
        `Historical review mode: document status is ${status} (processing: ${processingStatus})`
      );
    } else {
      // Default: RETRIEVAL mode (strict active knowledge for RAG answer generation)
      if (status !== "ACTIVE") {
        return deny(
          2,
          "Lifecycle",
          "DOCUMENT_NOT_ACTIVE",
          `Document status is ${status}; must be ACTIVE`
        );
      }
      if (processingStatus !== "INDEX_READY") {
        return deny(
          2,
          "Lifecycle",
          "DOCUMENT_NOT_ACTIVE",
          `Processing status is ${processingStatus}; must be INDEX_READY`
        );
      }
      if (effectiveAt && effectiveAt > now) {
        return deny(
          2,
          "Lifecycle",
          "DOCUMENT_NOT_ACTIVE",
          `Document effective_at ${effectiveAt.toISOString()} is in the future`
        );
      }
      if (expiresAt && expiresAt <= now) {
        return deny(
          2,
          "Lifecycle",
          "DOCUMENT_NOT_ACTIVE",
          `Document expired at ${expiresAt.toISOString()}`
        );
      }
      pass(
        2,
        "Lifecycle",
        "DOCUMENT_NOT_ACTIVE",
        "Document is ACTIVE, INDEX_READY, within date window"
      );
    }
  }

  // Resolve delegated authority against the exact document using the same engine.
  // A delegation is usable only while the delegator's permanent principal can
  // independently access this document. Malformed or chained principals fail closed.
  const permanentAssignments = principal.orgAssignments.filter(
    (assignment) => !assignment.isDelegated
  );
  const validDelegations = (principal.activeDelegations ?? [])
    .filter((delegation) => {
      if (
        !delegation.id ||
        !delegation.fromUserId ||
        !delegation.delegatorPrincipal ||
        delegation.delegatorPrincipal.userId !== delegation.fromUserId
      ) {
        return false;
      }
      if (
        delegation.allowedDocumentIds &&
        delegation.allowedDocumentIds.length > 0 &&
        !delegation.allowedDocumentIds.includes(policy.documentId)
      ) {
        return false;
      }

      const permanentDelegator = {
        ...delegation.delegatorPrincipal,
        orgAssignments: delegation.delegatorPrincipal.orgAssignments.filter(
          (assignment) => !assignment.isDelegated
        ),
        activeDelegations: undefined
      } satisfies UserAccessPrincipalV2;
      return (
        evaluateAuthorizationV2(permanentDelegator, lifecycle, policy, context).decision === "ALLOW"
      );
    })
    .sort((left, right) => left.id.localeCompare(right.id));
  const validDelegationIds = new Set(validDelegations.map((delegation) => delegation.id));
  const eligibleAssignments = [
    ...permanentAssignments,
    ...principal.orgAssignments.filter(
      (assignment) =>
        assignment.isDelegated &&
        Boolean(assignment.delegationId) &&
        validDelegationIds.has(assignment.delegationId!)
    )
  ];
  const effectiveFunctionalRoleCodes = [
    ...new Set([
      ...principal.functionalRoleCodes,
      ...validDelegations.flatMap((delegation) => delegation.functionalRoleCodes ?? [])
    ])
  ].sort();

  // ── Step 3: Explicit Deny ──────────────────────────────────────────────────
  // DENY is absolute — checked before ANY allow logic.
  {
    if (policy.explicitUserDenies.includes(principal.userId)) {
      return deny(
        3,
        "Explicit Deny",
        "EXPLICIT_DENY",
        `User ${principal.userId} has an explicit DENY override on this document`
      );
    }
    const userOrgUnitIds = eligibleAssignments.map((a) => a.orgUnitId);
    for (const deniedOrgUnitId of policy.deniedOrgUnitIds) {
      if (userOrgUnitIds.includes(deniedOrgUnitId)) {
        return deny(
          3,
          "Explicit Deny",
          "EXPLICIT_DENY",
          `User's org unit ${deniedOrgUnitId} has an explicit DENY on this document`
        );
      }
    }
    pass(3, "Explicit Deny", "EXPLICIT_DENY", "No explicit deny found");
  }

  // ── Step 4: Restricted Group Requirements ────────────────────────────────
  {
    const required = policy.requiredRestrictedGroupCodes;
    if (required.length > 0) {
      const missing = required.filter((code) => !principal.restrictedGroupCodes.includes(code));
      if (missing.length > 0) {
        return deny(
          4,
          "Restricted Groups",
          "RESTRICTED_GROUP_REQUIRED",
          `Document requires restricted group(s) [${required.join(", ")}]; ` +
            `user is missing [${missing.join(", ")}]`
        );
      }
      pass(
        4,
        "Restricted Groups",
        "RESTRICTED_GROUP_REQUIRED",
        `User satisfies all required restricted groups: [${required.join(", ")}]`
      );
    } else {
      pass(4, "Restricted Groups", "RESTRICTED_GROUP_REQUIRED", "No restricted group requirements");
    }
  }

  // ── Step 5: Clearance / Classification ───────────────────────────────────
  {
    const effectiveClearance =
      eligibleAssignments.length > 0
        ? deriveEffectiveClearance(eligibleAssignments.map((a) => a.clearance))
        : principal.effectiveClearance;
    evaluatedClearance = effectiveClearance;

    if (!hasSufficientClearance(effectiveClearance, policy.minimumClearance)) {
      return deny(
        5,
        "Clearance",
        "CLEARANCE_INSUFFICIENT",
        `User clearance ${effectiveClearance} is below required ${policy.minimumClearance}`
      );
    }
    const permanentClearance =
      permanentAssignments.length > 0
        ? deriveEffectiveClearance(permanentAssignments.map((assignment) => assignment.clearance))
        : principal.effectiveClearance;
    if (!hasSufficientClearance(permanentClearance, policy.minimumClearance)) {
      for (const assignment of eligibleAssignments) {
        if (assignment.isDelegated && assignment.delegationId) {
          usedDelegationIds.add(assignment.delegationId);
        }
      }
    }
    pass(
      5,
      "Clearance",
      "CLEARANCE_INSUFFICIENT",
      `User clearance ${effectiveClearance} ≥ required ${policy.minimumClearance}`
    );
  }

  // ── Step 6: Organizational Scope ─────────────────────────────────────────
  // A user may have multiple org assignments. Check each eligible assignment.
  {
    const allAllowed = [
      ...(policy.ownerOrgUnitId ? [policy.ownerOrgUnitId] : []),
      ...policy.allowedOrgUnitIds
    ];

    let orgScopeMatched = false;
    let matchedScope: AccessScope | null = null;

    // If document access is gated by restricted groups and has no specific allowed org units,
    // org scope does not restrict access (governed by restricted group membership in Step 4)
    if (policy.requiredRestrictedGroupCodes.length > 0 && policy.allowedOrgUnitIds.length === 0) {
      orgScopeMatched = true;
      matchedScope = "EXPLICIT";
    } else if (allAllowed.length === 0) {
      // No org restriction configured → unrestricted org scope
      orgScopeMatched = true;
    } else {
      for (const assignment of eligibleAssignments) {
        // BANK_WIDE scope always passes org scope check
        if (assignment.accessScope === "BANK_WIDE") {
          orgScopeMatched = true;
          matchedScope = "BANK_WIDE";
          if (assignment.isDelegated && assignment.delegationId) {
            usedDelegationIds.add(assignment.delegationId);
          }
          break;
        }

        // EXPLICIT scope: exact match to allowed org unit only (no hierarchy traversal)
        if (assignment.accessScope === "EXPLICIT") {
          if (allAllowed.includes(assignment.orgUnitId)) {
            orgScopeMatched = true;
            matchedScope = "EXPLICIT";
            if (assignment.isDelegated && assignment.delegationId) {
              usedDelegationIds.add(assignment.delegationId);
            }
            break;
          }
          continue;
        }

        // SELF / ORG_UNIT scope:
        // Matches if user's org unit is in allAllowed, OR if document broadcasts downwards (includeDescendants = true)
        // and user's unit is a descendant of an allowed unit.
        if (assignment.accessScope === "SELF" || assignment.accessScope === "ORG_UNIT") {
          if (
            matchesOrgScope(assignment.orgUnitId, allAllowed, policy.includeDescendants, unitMap)
          ) {
            orgScopeMatched = true;
            matchedScope = assignment.accessScope;
            if (assignment.isDelegated && assignment.delegationId) {
              usedDelegationIds.add(assignment.delegationId);
            }
            break;
          }
          continue;
        }

        // SELF_AND_DESCENDANTS scope:
        // 1. Matches if user's unit is in allAllowed or descendant of allowed (document flows down or matches unit)
        // 2. OR user's scope reaches downwards to child units (document belongs to a descendant of user's unit)
        if (assignment.accessScope === "SELF_AND_DESCENDANTS") {
          if (
            matchesOrgScope(assignment.orgUnitId, allAllowed, policy.includeDescendants, unitMap)
          ) {
            orgScopeMatched = true;
            matchedScope = "SELF_AND_DESCENDANTS";
            if (assignment.isDelegated && assignment.delegationId) {
              usedDelegationIds.add(assignment.delegationId);
            }
            break;
          }
          // Check if document org unit is a descendant of the user's unit (user reaching downwards)
          const reachesDocumentUnit = allAllowed.some((allowedId) =>
            isDescendant(allowedId, assignment.orgUnitId, unitMap)
          );
          if (reachesDocumentUnit) {
            orgScopeMatched = true;
            matchedScope = "SELF_AND_DESCENDANTS";
            if (assignment.isDelegated && assignment.delegationId) {
              usedDelegationIds.add(assignment.delegationId);
            }
            break;
          }
          continue;
        }
      }
    }

    if (!orgScopeMatched) {
      return deny(
        6,
        "Org Scope",
        "ORG_SCOPE_DENIED",
        `User's org units do not satisfy document org access policy. ` +
          `Allowed: [${allAllowed.join(", ")}], ` +
          `User org units: [${eligibleAssignments.map((a) => a.orgUnitId).join(", ")}]`
      );
    }
    pass(
      6,
      "Org Scope",
      "ORG_SCOPE_DENIED",
      `Org scope matched (scope: ${matchedScope ?? "unrestricted"})`
    );
    resolvedScope = matchedScope;
  }

  // ── Step 7: Position Policy ───────────────────────────────────────────────
  // Empty allowedPositionCodes = unrestricted (NOT "nobody allowed").
  {
    if (policy.allowedPositionCodes.length > 0) {
      const userPositionCodes = eligibleAssignments
        .map((a) => a.positionCode)
        .filter((c): c is string => c !== null);
      const positionMatch = policy.allowedPositionCodes.some((code) =>
        userPositionCodes.includes(code)
      );
      if (!positionMatch) {
        return deny(
          7,
          "Position Policy",
          "POSITION_DENIED",
          `Document requires position in [${policy.allowedPositionCodes.join(", ")}]; ` +
            `user positions: [${userPositionCodes.join(", ")}]`
        );
      }
      for (const assignment of eligibleAssignments) {
        if (
          assignment.isDelegated &&
          assignment.delegationId &&
          assignment.positionCode &&
          policy.allowedPositionCodes.includes(assignment.positionCode)
        ) {
          usedDelegationIds.add(assignment.delegationId);
        }
      }
      pass(
        7,
        "Position Policy",
        "POSITION_DENIED",
        `User holds a required position: [${userPositionCodes
          .filter((c) => policy.allowedPositionCodes.includes(c))
          .join(", ")}]`
      );
    } else {
      pass(7, "Position Policy", "POSITION_DENIED", "No position restriction configured");
    }
  }

  // ── Step 8: Functional Role Policy ───────────────────────────────────────
  // Empty allowedFunctionalRoleCodes = unrestricted (NOT "nobody allowed").
  {
    if (policy.allowedFunctionalRoleCodes.length > 0) {
      const allAllowed = [
        ...(policy.ownerOrgUnitId ? [policy.ownerOrgUnitId] : []),
        ...policy.allowedOrgUnitIds
      ];

      const permanentRoleAssignments = principal.functionalRoles
        ? principal.functionalRoles
        : principal.functionalRoleCodes.map((code) => ({ roleCode: code, orgUnitId: null }));

      const delegatedRoleAssignments = validDelegations.flatMap((del) =>
        (del.functionalRoleCodes ?? []).map((code) => ({
          roleCode: code,
          orgUnitId: del.orgUnitId ?? null,
          delegationId: del.id
        }))
      );

      const isRoleOrgScopeValid = (roleOrgUnitId: string | null) => {
        if (!roleOrgUnitId) return true; // unscoped role applies bank-wide
        if (allAllowed.length === 0) return true;
        if (allAllowed.includes(roleOrgUnitId)) return true;
        if (matchesOrgScope(roleOrgUnitId, allAllowed, policy.includeDescendants, unitMap)) return true;
        return allAllowed.some((allowedId) => isDescendant(allowedId, roleOrgUnitId, unitMap));
      };

      const matchingAssignments = [
        ...permanentRoleAssignments.map((a) => ({ ...a, delegationId: undefined })),
        ...delegatedRoleAssignments
      ].filter(
        (a) =>
          policy.allowedFunctionalRoleCodes.includes(a.roleCode) &&
          isRoleOrgScopeValid(a.orgUnitId)
      );

      if (matchingAssignments.length === 0) {
        return deny(
          8,
          "Functional Role",
          "FUNCTIONAL_ROLE_DENIED",
          `Document requires functional role in [${policy.allowedFunctionalRoleCodes.join(", ")}]; ` +
            `user roles: [${effectiveFunctionalRoleCodes.join(", ")}] do not satisfy requirement within document org scope`
        );
      }

      for (const m of matchingAssignments) {
        if (m.delegationId) {
          usedDelegationIds.add(m.delegationId);
        }
      }

      pass(
        8,
        "Functional Role",
        "FUNCTIONAL_ROLE_DENIED",
        `User holds a required functional role within valid org scope: [${[
          ...new Set(matchingAssignments.map((a) => a.roleCode))
        ].join(", ")}]`
      );
    } else {
      pass(
        8,
        "Functional Role",
        "FUNCTIONAL_ROLE_DENIED",
        "No functional role restriction configured"
      );
    }
  }

  // ── Step 9: Explicit Grants ───────────────────────────────────────────────
  {
    if (policy.explicitUserGrants.includes(principal.userId)) {
      return allow(
        9,
        "Explicit Grant",
        "EXPLICIT_GRANT",
        `User ${principal.userId} has an explicit ALLOW grant`,
        resolvedScope
      );
    }
    pass(9, "Explicit Grant", "EXPLICIT_GRANT", "No explicit grant; proceeding to final decision");
  }

  // ── Step 10: Final Authorization Decision ─────────────────────────────────
  // All checks passed → ALLOW
  return allow(
    10,
    "Final Decision",
    "POLICY_ALLOW",
    "All authorization checks passed",
    resolvedScope
  );
}

// ─── Principal builder helper ─────────────────────────────────────────────────

/**
 * Derive the effective (highest) clearance across all org assignments.
 * Called by the principal builder in the application layer.
 */
export function deriveEffectiveClearance(clearances: readonly ClearanceLevel[]): ClearanceLevel {
  const rank: Record<ClearanceLevel, number> = {
    PUBLIC: 0,
    INTERNAL: 1,
    CONFIDENTIAL: 2,
    RESTRICTED: 3
  };
  if (clearances.length === 0) return "PUBLIC";
  return clearances.reduce((best, current) => (rank[current] > rank[best] ? current : best));
}
