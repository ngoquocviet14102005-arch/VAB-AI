import "server-only";

import { and, eq, gt, inArray, isNull, or } from "drizzle-orm";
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
  userFunctionalRoleAssignments,
  userOrgAssignments
} from "@/modules/database/schema";
import type {
  AccessScope,
  ClearanceLevel,
  DocumentAccessPolicyV2,
  OrgUnitNode,
  UserAccessPrincipalV2
} from "../domain/types";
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
    console.error("[Authorization] Failed to load V2 document access policies:", err);
    return new Map();
  }
}

/**
 * Loads V2 UserAccessPrincipal from PostgreSQL for a given user.
 * If user has no V2 org assignments, returns null.
 */
export async function loadUserAccessPrincipalV2(
  userId: string
): Promise<UserAccessPrincipalV2 | null> {
  if (!UUID_REGEX.test(userId)) return null;
  try {
    const db = getDb();
    const now = new Date();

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
          roleCode: functionalRoles.code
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

    if (orgAssignmentsRows.length === 0 && funcRolesRows.length === 0 && groupRows.length === 0) {
      return null;
    }

    const orgAssignments = orgAssignmentsRows.map((r) => ({
      orgUnitId: r.orgUnitId,
      positionCode: r.positionCode ?? null,
      clearance: r.clearance as ClearanceLevel,
      accessScope: r.accessScope as AccessScope,
      isPrimary: r.isPrimary
    }));

    const functionalRoleCodes = funcRolesRows
      .map((r) => r.roleCode)
      .filter((c): c is string => Boolean(c));

    const restrictedGroupCodes = groupRows
      .map((r) => r.groupCode)
      .filter((c): c is string => Boolean(c));

    const effectiveClearance = deriveEffectiveClearance(orgAssignments.map((a) => a.clearance));

    return {
      userId,
      orgAssignments,
      functionalRoleCodes,
      restrictedGroupCodes,
      effectiveClearance,
      engineVersion: "v2"
    };
  } catch (err) {
    console.error("[Authorization] Failed to load V2 user access principal:", err);
    return null;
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
    console.error("[Authorization] Failed to load org units context:", err);
    return { allOrgUnits: [] };
  }
}
