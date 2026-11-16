/**
 * Phase 5A — Enterprise Authorization Domain Types
 *
 * Pure TypeScript types. No I/O, no database imports, no framework dependencies.
 * These types coexist with Phase 4 types (AuthenticatedUser, RoleCode) without replacing them.
 */

// ─── Clearance ────────────────────────────────────────────────────────────────

export const CLEARANCE_LEVELS = ["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"] as const;
export type ClearanceLevel = (typeof CLEARANCE_LEVELS)[number];

const clearanceRank: Record<ClearanceLevel, number> = {
  PUBLIC: 0,
  INTERNAL: 1,
  CONFIDENTIAL: 2,
  RESTRICTED: 3
};

/**
 * Returns true if userClearance >= requiredClearance (user can access the document).
 * Deterministic: purely rank-based comparison.
 */
export function hasSufficientClearance(
  userClearance: ClearanceLevel,
  requiredClearance: ClearanceLevel
): boolean {
  return clearanceRank[userClearance] >= clearanceRank[requiredClearance];
}

// ─── Access Scope ─────────────────────────────────────────────────────────────

export const ACCESS_SCOPES = [
  "SELF",
  "ORG_UNIT",
  "SELF_AND_DESCENDANTS",
  "EXPLICIT",
  "BANK_WIDE"
] as const;
export type AccessScope = (typeof ACCESS_SCOPES)[number];

/** Whether a requested delegated scope is no broader than the delegator's scope. */
export function isAccessScopeWithin(requested: AccessScope, held: AccessScope): boolean {
  if (requested === "EXPLICIT") return true;
  if (held === "BANK_WIDE") return true;
  if (requested === "BANK_WIDE") return false;
  if (requested === "SELF_AND_DESCENDANTS") return held === "SELF_AND_DESCENDANTS";
  if (requested === "SELF" || requested === "ORG_UNIT") {
    return held === "SELF" || held === "ORG_UNIT" || held === "SELF_AND_DESCENDANTS";
  }
  return false;
}

// ─── OrgUnit Type ─────────────────────────────────────────────────────────────

export const ORG_UNIT_TYPES = [
  "BANK",
  "GENERAL_ASSEMBLY",
  "BOARD",
  "COMMITTEE",
  "CONTROL_BODY",
  "COUNCIL",
  "DIVISION",
  "CENTER",
  "DEPARTMENT",
  "OFFICE",
  "TEAM",
  "BRANCH",
  "TRANSACTION_OFFICE"
] as const;
export type OrgUnitType = (typeof ORG_UNIT_TYPES)[number];

// ─── OrgUnit (in-memory representation for authorization) ─────────────────────

export interface OrgUnitNode {
  id: string;
  code: string;
  type: OrgUnitType;
  parentId: string | null;
  level: number;
  active: boolean;
}

// ─── Temporary Delegation ─────────────────────────────────────────────────────

export const DELEGATION_STATUSES = ["ACTIVE", "EXPIRED", "REVOKED"] as const;
export type DelegationStatus = (typeof DELEGATION_STATUSES)[number];

export interface DelegationScope {
  orgUnitId?: string;
  positionCode?: string | null;
  functionalRoleCodes?: string[];
  maximumClearance?: ClearanceLevel;
  accessScope?: AccessScope;
  allowedDocumentIds?: string[];
}

const DELEGATION_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DELEGATION_CODE_REGEX = /^[A-Z][A-Z0-9_]{1,63}$/;

/** Parse untrusted JSON delegation scope. Invalid or unknown fields fail closed. */
export function parseDelegationScope(value: unknown): DelegationScope | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const allowedKeys = new Set([
    "orgUnitId",
    "positionCode",
    "functionalRoleCodes",
    "maximumClearance",
    "accessScope",
    "allowedDocumentIds"
  ]);
  if (Object.keys(record).some((key) => !allowedKeys.has(key))) return null;

  const scope: DelegationScope = {};
  if (record.orgUnitId !== undefined) {
    if (typeof record.orgUnitId !== "string" || !DELEGATION_UUID_REGEX.test(record.orgUnitId)) {
      return null;
    }
    scope.orgUnitId = record.orgUnitId;
  }
  if (record.positionCode !== undefined) {
    if (
      record.positionCode !== null &&
      (typeof record.positionCode !== "string" || !DELEGATION_CODE_REGEX.test(record.positionCode))
    ) {
      return null;
    }
    scope.positionCode = record.positionCode as string | null;
  }
  if (record.functionalRoleCodes !== undefined) {
    if (
      !Array.isArray(record.functionalRoleCodes) ||
      record.functionalRoleCodes.length === 0 ||
      record.functionalRoleCodes.some(
        (code) => typeof code !== "string" || !DELEGATION_CODE_REGEX.test(code)
      )
    ) {
      return null;
    }
    scope.functionalRoleCodes = [...new Set(record.functionalRoleCodes as string[])].sort();
  }
  if (record.maximumClearance !== undefined) {
    if (!CLEARANCE_LEVELS.includes(record.maximumClearance as ClearanceLevel)) return null;
    scope.maximumClearance = record.maximumClearance as ClearanceLevel;
  }
  if (record.accessScope !== undefined) {
    if (!ACCESS_SCOPES.includes(record.accessScope as AccessScope)) return null;
    scope.accessScope = record.accessScope as AccessScope;
  }
  if (record.allowedDocumentIds !== undefined) {
    if (
      !Array.isArray(record.allowedDocumentIds) ||
      record.allowedDocumentIds.length === 0 ||
      record.allowedDocumentIds.length > 100 ||
      record.allowedDocumentIds.some(
        (documentId) => typeof documentId !== "string" || !DELEGATION_UUID_REGEX.test(documentId)
      )
    ) {
      return null;
    }
    scope.allowedDocumentIds = [...new Set(record.allowedDocumentIds as string[])].sort();
  }

  return Object.keys(scope).length > 0 ? scope : null;
}

export interface ActiveDelegationSummary {
  id: string;
  fromUserId: string;
  fromUserEmail?: string;
  fromUserName?: string;
  orgUnitId?: string;
  positionCode?: string | null;
  functionalRoleCodes?: string[];
  clearance?: ClearanceLevel;
  accessScope?: AccessScope;
  allowedDocumentIds?: string[];
  validUntil: Date;
  reason?: string;
  /** Permanent principal of the delegator, loaded without chained delegations. */
  delegatorPrincipal?: UserAccessPrincipalV2;
}

export interface TemporaryDelegationRecord {
  id: string;
  fromUserId: string;
  toUserId: string;
  permissionScope: DelegationScope;
  validFrom: Date;
  validUntil: Date;
  reason: string;
  approvedById: string | null;
  status: DelegationStatus;
  revokedAt: Date | null;
  revokedById: string | null;
  auditMetadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

// ─── User Access Principal V2 ─────────────────────────────────────────────────

export interface UserOrgAssignment {
  orgUnitId: string;
  positionCode: string | null; // null = no position configured
  clearance: ClearanceLevel;
  accessScope: AccessScope;
  isPrimary: boolean;
  isDelegated?: boolean;
  delegationId?: string;
  allowedDocumentIds?: readonly string[];
}

export interface UserFunctionalRoleAssignment {
  roleCode: string;
  orgUnitId: string | null;
}

export interface UserAccessPrincipalV2 {
  /** Stable user ID — must match session user.id */
  userId: string;
  /** All org unit assignments for this user */
  orgAssignments: readonly UserOrgAssignment[];
  /** Functional role codes (e.g. RELATIONSHIP_MANAGER, AUDITOR) */
  functionalRoleCodes: readonly string[];
  /** Functional role assignments preserving org unit scope */
  functionalRoles?: readonly UserFunctionalRoleAssignment[];
  /** Restricted group codes the user belongs to (e.g. INTERNAL_AUDIT) */
  restrictedGroupCodes: readonly string[];
  /**
   * Effective (highest) clearance across all assignments.
   * Derived by the principal builder; not set by callers directly.
   */
  effectiveClearance: ClearanceLevel;
  /**
   * Engine version tag — always "v2" for Phase 5A principals.
   * Compatibility adapter sets "v1" for Phase 4 paths.
   */
  engineVersion: "v2";
  /** Active temporary delegations contributing to this principal */
  activeDelegations?: readonly ActiveDelegationSummary[];
}

// ─── Document Access Policy V2 ────────────────────────────────────────────────

export interface DocumentAccessPolicyV2 {
  /** UUID of the document_access_policies row */
  policyId: string;
  documentId: string;
  /** Org unit that owns the document (default access for org members) */
  ownerOrgUnitId: string | null;
  /** Minimum clearance required to access this document */
  minimumClearance: ClearanceLevel;
  /** Whether descendant org units of allowedOrgUnits also gain access */
  includeDescendants: boolean;
  /** Org units explicitly permitted or denied at policy level */
  allowedOrgUnitIds: readonly string[];
  deniedOrgUnitIds: readonly string[];
  /** Positions required (if non-empty, user MUST hold one) */
  allowedPositionCodes: readonly string[];
  /** Functional roles required (if non-empty, user MUST hold one) */
  allowedFunctionalRoleCodes: readonly string[];
  /** Restricted groups ALL required (AND semantics) */
  requiredRestrictedGroupCodes: readonly string[];
  /** Explicit per-user overrides */
  explicitUserGrants: readonly string[]; // userIds granted ALLOW
  explicitUserDenies: readonly string[]; // userIds with absolute DENY
}

// ─── Document Lifecycle Snapshot ─────────────────────────────────────────────

export interface DocumentLifecycleSnapshot {
  status: "DRAFT" | "ACTIVE" | "SUPERSEDED" | "EXPIRED" | "ARCHIVED";
  processingStatus: string;
  aiProcessingAllowed: boolean;
  effectiveAt: Date | null;
  expiresAt: Date | null;
}

// ─── Authorization Result & Reason Codes ─────────────────────────────────────

export const REASON_CODES = [
  // DENY reasons
  "AUTH_REQUIRED", // Step 1: user is not authenticated
  "DOCUMENT_NOT_ACTIVE", // Step 2: lifecycle / processing / date ineligible
  "EXPLICIT_DENY", // Step 3: explicit per-user deny
  "RESTRICTED_GROUP_REQUIRED", // Step 4: restricted group not satisfied
  "CLEARANCE_INSUFFICIENT", // Step 5: user clearance < document minimum
  "ORG_SCOPE_DENIED", // Step 6: org unit/scope not authorized
  "POSITION_DENIED", // Step 7: required position not held
  "FUNCTIONAL_ROLE_DENIED", // Step 8: required functional role not held
  // ALLOW reasons
  "EXPLICIT_GRANT", // Step 9: explicit per-user grant
  "POLICY_ALLOW", // Step 10: passes all policy checks
  "NO_MATCHING_POLICY" // Step 10: no V2 policy (compatibility bridge)
] as const;
export type ReasonCode = (typeof REASON_CODES)[number];

export interface AuthorizationStep {
  step: number;
  label: string;
  outcome: "PASS" | "DENY" | "TERMINAL_ALLOW";
  reasonCode: ReasonCode;
  detail: string;
}

export interface AuthorizationResult {
  decision: "ALLOW" | "DENY";
  reasonCodes: ReasonCode[];
  steps: AuthorizationStep[];
  matchedPolicyId: string | null;
  effectiveClearance: ClearanceLevel | null;
  effectiveScope: AccessScope | null;
  engineVersion: "v2";
  /** Non-empty only when the final ALLOW depended on bounded temporary authority. */
  usedDelegationIds?: string[];
}
