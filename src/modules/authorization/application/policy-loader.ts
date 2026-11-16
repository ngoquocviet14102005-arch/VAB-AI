import "server-only";

import { and, eq, gt, inArray, isNull, lte, or } from "drizzle-orm";
import { getDb } from "@/modules/database/client";
import {
  documentAccessPolicies,
  documentPolicyFunctionalRoles,
  documentPolicyOrgUnits,
  documentPolicyPositions,
  documentPolicyRestrictedGroups,
  documentPolicyUserOverrides,
  functionalRoles,
  orgUnits,
  positions,
  restrictedGroupMemberships,
  restrictedGroups,
  temporaryDelegations,
  userFunctionalRoleAssignments,
  userOrgAssignments
} from "@/modules/database/schema";
import type {
  AccessScope,
  ActiveDelegationSummary,
  ClearanceLevel,
  DocumentAccessPolicyV2,
  OrgUnitNode,
  UserAccessPrincipalV2,
  UserFunctionalRoleAssignment,
  UserOrgAssignment
} from "../domain/types";
import { hasSufficientClearance, isAccessScopeWithin, parseDelegationScope } from "../domain/types";
import { deriveEffectiveClearance, type AuthorizationContext } from "../domain/engine-v2";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Loads V2 DocumentAccessPolicy records from PostgreSQL for given document IDs.
 * Returns a Map keyed by documentId. Documents without V2 policies are absent from the Map.
 */
export async function loadDocumentAccessPolicies(
  documentIds: string[]
): Promise<Map<string, DocumentAccessPolicyV2>> {
  const validDocIds = documentIds.filter((id) => UUID_REGEX.test(id));
  if (validDocIds.length === 0) return new Map();
  try {
    const db = getDb();
    const policyRows = await db
      .select({
        id: documentAccessPolicies.id,
        documentId: documentAccessPolicies.documentId,
        ownerOrgUnitId: documentAccessPolicies.ownerOrgUnitId,
        minimumClearance: documentAccessPolicies.minimumClearance,
        includeDescendants: documentAccessPolicies.includeDescendants
      })
      .from(documentAccessPolicies)
      .where(inArray(documentAccessPolicies.documentId, validDocIds));

    if (policyRows.length === 0) return new Map();

    const policyIds = policyRows.map((p) => p.id);

    const [orgUnitsRows, positionsRows, rolesRows, groupsRows, overridesRows] = await Promise.all([
      db
        .select({
          policyId: documentPolicyOrgUnits.policyId,
          orgUnitId: documentPolicyOrgUnits.orgUnitId,
          effect: documentPolicyOrgUnits.effect
        })
        .from(documentPolicyOrgUnits)
        .where(inArray(documentPolicyOrgUnits.policyId, policyIds)),
      db
        .select({
          policyId: documentPolicyPositions.policyId,
          positionCode: positions.code,
          effect: documentPolicyPositions.effect
        })
        .from(documentPolicyPositions)
        .leftJoin(positions, eq(documentPolicyPositions.positionId, positions.id))
        .where(inArray(documentPolicyPositions.policyId, policyIds)),
      db
        .select({
          policyId: documentPolicyFunctionalRoles.policyId,
          roleCode: functionalRoles.code,
          effect: documentPolicyFunctionalRoles.effect
        })
        .from(documentPolicyFunctionalRoles)
        .leftJoin(
          functionalRoles,
          eq(documentPolicyFunctionalRoles.functionalRoleId, functionalRoles.id)
        )
        .where(inArray(documentPolicyFunctionalRoles.policyId, policyIds)),
      db
        .select({
          policyId: documentPolicyRestrictedGroups.policyId,
          groupCode: restrictedGroups.code
        })
        .from(documentPolicyRestrictedGroups)
        .leftJoin(
          restrictedGroups,
          eq(documentPolicyRestrictedGroups.restrictedGroupId, restrictedGroups.id)
        )
        .where(inArray(documentPolicyRestrictedGroups.policyId, policyIds)),
      db
        .select({
          policyId: documentPolicyUserOverrides.policyId,
          userId: documentPolicyUserOverrides.userId,
          effect: documentPolicyUserOverrides.effect
        })
        .from(documentPolicyUserOverrides)
        .where(inArray(documentPolicyUserOverrides.policyId, policyIds))
    ]);

    const result = new Map<string, DocumentAccessPolicyV2>();

    for (const policy of policyRows) {
      const allowedOrgUnitIds = orgUnitsRows
        .filter((r) => r.policyId === policy.id && r.effect === "ALLOW")
        .map((r) => r.orgUnitId);
      const deniedOrgUnitIds = orgUnitsRows
        .filter((r) => r.policyId === policy.id && r.effect === "DENY")
        .map((r) => r.orgUnitId);
      const allowedPositionCodes = positionsRows
        .filter((r) => r.policyId === policy.id && r.effect === "ALLOW" && r.positionCode)
        .map((r) => r.positionCode as string);
      const allowedFunctionalRoleCodes = rolesRows
        .filter((r) => r.policyId === policy.id && r.effect === "ALLOW" && r.roleCode)
        .map((r) => r.roleCode as string);
      const requiredRestrictedGroupCodes = groupsRows
        .filter((r) => r.policyId === policy.id && r.groupCode)
        .map((r) => r.groupCode as string);
      const explicitUserGrants = overridesRows
        .filter((r) => r.policyId === policy.id && r.effect === "ALLOW")
        .map((r) => r.userId);
      const explicitUserDenies = overridesRows
        .filter((r) => r.policyId === policy.id && r.effect === "DENY")
        .map((r) => r.userId);

      result.set(policy.documentId, {
        policyId: policy.id,
        documentId: policy.documentId,
        ownerOrgUnitId: policy.ownerOrgUnitId,
        minimumClearance: policy.minimumClearance as ClearanceLevel,
        includeDescendants: policy.includeDescendants,
        allowedOrgUnitIds,
        deniedOrgUnitIds,
        allowedPositionCodes,
        allowedFunctionalRoleCodes,
        requiredRestrictedGroupCodes,
        explicitUserGrants,
        explicitUserDenies
      });
    }

    return result;
  } catch (err) {
    console.error(
      "[Authorization] Failed to load V2 document access policies:",
      err instanceof Error ? err.message : "unknown"
    );
    throw new Error("FAILED_TO_LOAD_V2_POLICIES");
  }
}

export interface LoadPrincipalOptions {
  asOf?: Date;
  documentId?: string;
  skipDelegations?: boolean;
}

/**
 * Loads V2 UserAccessPrincipal from PostgreSQL for a given user.
 * If user has no V2 org assignments or active delegations, returns null.
 */
export async function loadUserAccessPrincipalV2(
  userId: string,
  options: LoadPrincipalOptions = {}
): Promise<UserAccessPrincipalV2 | null> {
  if (!UUID_REGEX.test(userId)) return null;
  try {
    const db = getDb();
    const now = options.asOf ?? new Date();

    const [orgAssignmentsRows, funcRolesRows, groupRows] = await Promise.all([
      db
        .select({
          orgUnitId: userOrgAssignments.orgUnitId,
          positionCode: positions.code,
          clearance: userOrgAssignments.clearance,
          accessScope: userOrgAssignments.accessScope,
          isPrimary: userOrgAssignments.isPrimary
        })
        .from(userOrgAssignments)
        .leftJoin(positions, eq(userOrgAssignments.positionId, positions.id))
        .where(eq(userOrgAssignments.userId, userId)),
      db
        .select({
          roleCode: functionalRoles.code,
          orgUnitId: userFunctionalRoleAssignments.orgUnitId
        })
        .from(userFunctionalRoleAssignments)
        .leftJoin(
          functionalRoles,
          eq(userFunctionalRoleAssignments.functionalRoleId, functionalRoles.id)
        )
        .where(eq(userFunctionalRoleAssignments.userId, userId)),
      db
        .select({
          groupCode: restrictedGroups.code
        })
        .from(restrictedGroupMemberships)
        .leftJoin(
          restrictedGroups,
          eq(restrictedGroupMemberships.restrictedGroupId, restrictedGroups.id)
        )
        .where(
          and(
            eq(restrictedGroupMemberships.userId, userId),
            or(
              isNull(restrictedGroupMemberships.expiresAt),
              gt(restrictedGroupMemberships.expiresAt, now)
            )
          )
        )
    ]);

    const orgAssignments: UserOrgAssignment[] = orgAssignmentsRows.map((r) => ({
      orgUnitId: r.orgUnitId,
      positionCode: r.positionCode ?? null,
      clearance: r.clearance as ClearanceLevel,
      accessScope: r.accessScope as AccessScope,
      isPrimary: r.isPrimary
    }));

    const functionalRolesList: UserFunctionalRoleAssignment[] = funcRolesRows
      .filter((r): r is { roleCode: string; orgUnitId: string | null } => Boolean(r.roleCode))
      .map((r) => ({
        roleCode: r.roleCode,
        orgUnitId: r.orgUnitId ?? null
      }));

    const functionalRoleCodes = [
      ...new Set(functionalRolesList.map((r) => r.roleCode))
    ].sort();

    const restrictedGroupCodes = groupRows
      .map((r) => r.groupCode)
      .filter((c): c is string => Boolean(c));

    const activeDelegations: ActiveDelegationSummary[] = [];

    // Process delegations if not skipped
    if (!options.skipDelegations) {
      const delegationRows = await db
        .select({
          id: temporaryDelegations.id,
          fromUserId: temporaryDelegations.fromUserId,
          permissionScope: temporaryDelegations.permissionScope,
          validFrom: temporaryDelegations.validFrom,
          validUntil: temporaryDelegations.validUntil,
          reason: temporaryDelegations.reason,
          approvedById: temporaryDelegations.approvedById,
          status: temporaryDelegations.status,
          revokedAt: temporaryDelegations.revokedAt,
          auditMetadata: temporaryDelegations.auditMetadata
        })
        .from(temporaryDelegations)
        .where(
          and(
            eq(temporaryDelegations.toUserId, userId),
            eq(temporaryDelegations.status, "ACTIVE"),
            lte(temporaryDelegations.validFrom, now),
            gt(temporaryDelegations.validUntil, now),
            isNull(temporaryDelegations.revokedAt)
          )
        );

      for (const del of delegationRows) {
        const meta = (del.auditMetadata as Record<string, unknown>) ?? {};
        if (meta.approvalStatus === "REJECTED") continue;

        const scope = parseDelegationScope(del.permissionScope);
        if (!scope) continue;

        // Pending approval for RESTRICTED clearance grants zero access
        if (scope.maximumClearance === "RESTRICTED" && !del.approvedById) {
          continue;
        }

        // Target document check
        if (
          options.documentId &&
          scope.allowedDocumentIds &&
          scope.allowedDocumentIds.length > 0 &&
          !scope.allowedDocumentIds.includes(options.documentId)
        ) {
          continue;
        }

        // Dynamic delegator authority check:
        // Load delegator's permanent principal as of now
        const delegatorPrincipal = await loadUserAccessPrincipalV2(del.fromUserId, {
          asOf: now,
          skipDelegations: true
        });

        if (!delegatorPrincipal) {
          // Delegator has no authority -> delegation provides 0 access
          continue;
        }

        // Revalidate every requested dimension against the delegator's current
        // permanent authority. A partial match is not enough: losing any part
        // of the granted scope invalidates the delegation as a whole.
        let delegatorOrg: UserOrgAssignment | undefined;
        if (scope.orgUnitId) {
          delegatorOrg = delegatorPrincipal.orgAssignments.find(
            (a) => a.orgUnitId === scope.orgUnitId || a.accessScope === "BANK_WIDE"
          );
          if (!delegatorOrg) continue;
          if (scope.positionCode && delegatorOrg.positionCode !== scope.positionCode) continue;
          if (
            scope.accessScope &&
            !isAccessScopeWithin(scope.accessScope, delegatorOrg.accessScope)
          ) {
            continue;
          }
        } else if (scope.positionCode || scope.accessScope || scope.maximumClearance) {
          continue;
        }

        const delegatedRoles = scope.functionalRoleCodes ?? [];
        if (scope.functionalRoleCodes && scope.functionalRoleCodes.length > 0) {
          if (
            scope.functionalRoleCodes.some(
              (role) => !delegatorPrincipal.functionalRoleCodes.includes(role)
            )
          ) {
            continue;
          }
        }
        if (
          scope.maximumClearance &&
          !hasSufficientClearance(delegatorPrincipal.effectiveClearance, scope.maximumClearance)
        ) {
          continue;
        }

        if (scope.orgUnitId && delegatorOrg) {
          orgAssignments.push({
            orgUnitId: scope.orgUnitId,
            positionCode: scope.positionCode ?? null,
            clearance: scope.maximumClearance ?? "PUBLIC",
            accessScope: scope.accessScope ?? "ORG_UNIT",
            isPrimary: false,
            isDelegated: true,
            delegationId: del.id,
            allowedDocumentIds: scope.allowedDocumentIds
          });
        }

        activeDelegations.push({
          id: del.id,
          fromUserId: del.fromUserId,
          orgUnitId: scope.orgUnitId,
          positionCode: scope.positionCode,
          functionalRoleCodes: delegatedRoles,
          clearance: scope.maximumClearance,
          accessScope: scope.accessScope,
          allowedDocumentIds: scope.allowedDocumentIds,
          validUntil: del.validUntil,
          reason: del.reason,
          delegatorPrincipal
        });
      }
    }

    if (
      orgAssignments.length === 0 &&
      functionalRoleCodes.length === 0 &&
      restrictedGroupCodes.length === 0
    ) {
      return null;
    }

    const effectiveClearance = deriveEffectiveClearance(orgAssignments.map((a) => a.clearance));

    return {
      userId,
      orgAssignments,
      functionalRoleCodes,
      functionalRoles: functionalRolesList,
      restrictedGroupCodes,
      effectiveClearance,
      engineVersion: "v2",
      activeDelegations: activeDelegations.length > 0 ? activeDelegations : undefined
    };
  } catch (err) {
    console.error(
      "[Authorization] Failed to load V2 user access principal:",
      err instanceof Error ? err.message : "unknown"
    );
    throw new Error("FAILED_TO_LOAD_V2_PRINCIPAL");
  }
}

/**
 * Loads active OrgUnit hierarchy context from PostgreSQL.
 */
export async function loadAuthorizationContext(): Promise<AuthorizationContext> {
  try {
    const db = getDb();
    const rows = await db
      .select({
        id: orgUnits.id,
        code: orgUnits.code,
        type: orgUnits.type,
        parentId: orgUnits.parentId,
        level: orgUnits.level,
        active: orgUnits.active
      })
      .from(orgUnits)
      .where(eq(orgUnits.active, true));

    const allOrgUnits: OrgUnitNode[] = rows.map((r) => ({
      id: r.id,
      code: r.code,
      type: r.type,
      parentId: r.parentId,
      level: r.level,
      active: r.active
    }));

    return { allOrgUnits };
  } catch (err) {
    console.error(
      "[Authorization] Failed to load org units context:",
      err instanceof Error ? err.message : "unknown"
    );
    throw new Error("FAILED_TO_LOAD_AUTH_CONTEXT");
  }
}
