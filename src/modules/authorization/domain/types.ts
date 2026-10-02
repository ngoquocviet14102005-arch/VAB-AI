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

// ─── User Access Principal V2 ─────────────────────────────────────────────────

export interface UserOrgAssignment {
  orgUnitId: string;
  positionCode: string | null; // null = no position configured
  clearance: ClearanceLevel;
  accessScope: AccessScope;
  isPrimary: boolean;
}

export interface UserAccessPrincipalV2 {
  /** Stable user ID — must match session user.id */
  userId: string;
  /** All org unit assignments for this user */
  orgAssignments: readonly UserOrgAssignment[];
  /** Functional role codes (e.g. RELATIONSHIP_MANAGER, AUDITOR) */
  functionalRoleCodes: readonly string[];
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
}
