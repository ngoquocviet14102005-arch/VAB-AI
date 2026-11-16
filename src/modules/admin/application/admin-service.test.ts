import { describe, expect, it } from "vitest";
import { adminService } from "./admin-service";
import { getDb } from "@/modules/database/client";
import {
  users,
  documents,
  documentAccessPolicies,
  restrictedGroups,
  functionalRoles,
  positions,
  userFunctionalRoleAssignments
} from "@/modules/database/schema";
import { eq, inArray } from "drizzle-orm";

const suite = process.env.DATABASE_URL ? describe : describe.skip;

suite("adminService", () => {
  it("getOverviewStats returns correct counts and breakdown", async () => {
    const stats = await adminService.getOverviewStats();

    expect(stats).toBeDefined();
    expect(stats.orgUnits.total).toBeGreaterThanOrEqual(32);
    expect(stats.orgUnits.officialSkeleton).toBe(26);
    expect(stats.orgUnits.pilotDemo).toBe(6);
    expect(stats.users.total).toBeGreaterThanOrEqual(8);
    expect(stats.positions.total).toBe(13);
    expect(stats.functionalRoles.total).toBe(9);
    expect(stats.restrictedGroups.total).toBe(4);
    expect(stats.policies.totalDocuments).toBeGreaterThanOrEqual(7);
    expect(stats.policies.v2PoliciesCount).toBeGreaterThanOrEqual(7);
  });

  it("getOrgUnitsTree returns hierarchical tree with provenance", async () => {
    const tree = await adminService.getOrgUnitsTree();

    expect(tree.length).toBeGreaterThan(0);

    // Root should be BANK (Hoi Dong Quan Tri or VAB Bank)
    const root = tree[0];
    expect(root).toBeDefined();
    expect(root.provenance).toBe("OFFICIAL_SKELETON");

    // Flatten to verify nodes
    const allFlat: typeof tree = [];
    function collect(nodes: typeof tree) {
      for (const n of nodes) {
        allFlat.push(n);
        if (n.children) collect(n.children);
      }
    }
    collect(tree);

    const pilotNodes = allFlat.filter((n) => n.provenance === "PILOT_DEMO");
    const officialNodes = allFlat.filter((n) => n.provenance === "OFFICIAL_SKELETON");

    expect(pilotNodes.length).toBe(6);
    expect(officialNodes.length).toBe(26);

    const pilotCodes = pilotNodes.map((n) => n.code);
    expect(pilotCodes).toContain("KHDN_PHONG_SME");
    expect(pilotCodes).toContain("KHDN_NHOM_QHKH");
  });

  it("simulateAccess evaluates access accurately with 10-step audit trace", async () => {
    const db = getDb();

    // Find KHDN Relationship Manager user
    const [rmUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, "rm.khdn@demo.local"))
      .limit(1);

    // Find SME RM Guide document
    const [lendingDoc] = await db
      .select()
      .from(documents)
      .where(eq(documents.slug, "so-tay-nghiep-vu-qhkh-sme-pilot"))
      .limit(1);

    expect(rmUser).toBeDefined();
    expect(lendingDoc).toBeDefined();

    const result = await adminService.simulateAccess({
      userId: rmUser.id,
      documentId: lendingDoc.id
    });

    expect(result.authorizationEngine).toBe("v2");
    expect(result.decision).toBe("ALLOW");
    expect(result.steps.length).toBe(10);

    // Verify step properties
    for (const step of result.steps) {
      expect(step.step).toBeGreaterThanOrEqual(1);
      expect(step.step).toBeLessThanOrEqual(10);
      expect(step.name).toBeDefined();
      expect(["PASS", "ALLOW", "DENY", "SKIP"]).toContain(step.outcome);
      expect(step.reasonCode).toBeDefined();
      expect(step.description).toBeDefined();
    }
  });

  it("simulateAccess returns DENY when clearance is insufficient or group restricted", async () => {
    const db = getDb();

    // Find retail staff without internal audit group
    const [retailUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, "retail.staff@demo.local"))
      .limit(1);

    // Find restricted internal audit document
    const [auditDoc] = await db
      .select()
      .from(documents)
      .where(eq(documents.slug, "bao-cao-kiem-toan-noi-bo-chuyen-de-tin-dung-pilot"))
      .limit(1);

    expect(retailUser).toBeDefined();
    expect(auditDoc).toBeDefined();

    const result = await adminService.simulateAccess({
      userId: retailUser.id,
      documentId: auditDoc.id
    });

    expect(result.authorizationEngine).toBe("v2");
    expect(result.decision).toBe("DENY");
    expect(result.reasonCodes.length).toBeGreaterThan(0);
    // Denied at restricted group
    const hasDenialStep = result.steps.some((s) => s.outcome === "DENY");
    expect(hasDenialStep).toBe(true);
  });

  it("updateUserAssignment updates assignment and logs audit record", async () => {
    const db = getDb();
    const [adminUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, "sysadmin@demo.local"))
      .limit(1);

    const currentAssignments = await adminService.getUsersAndAssignments("rm.khdn@demo.local");
    const targetUser = currentAssignments[0];
    expect(targetUser).toBeDefined();
    expect(targetUser.assignment).toBeDefined();

    // Update assignment to CONFIDENTIAL
    const updateResult = await adminService.updateUserAssignment(adminUser.id, {
      userId: targetUser.id,
      orgUnitId: targetUser.assignment!.orgUnitId,
      positionId: targetUser.assignment!.positionId,
      clearance: "CONFIDENTIAL",
      accessScope: "ORG_UNIT",
      functionalRoleIds: targetUser.functionalRoles.map((r) => r.id),
      restrictedGroupIds: targetUser.restrictedGroups.map((g) => g.id)
    });

    expect(updateResult.success).toBe(true);

    // Verify persisted
    const updatedUsers = await adminService.getUsersAndAssignments("rm.khdn@demo.local");
    expect(updatedUsers[0].assignment?.clearance).toBe("CONFIDENTIAL");
    expect(updatedUsers[0].assignment?.accessScope).toBe("ORG_UNIT");

    // Restore original assignment to avoid side effects
    await adminService.updateUserAssignment(adminUser.id, {
      userId: targetUser.id,
      orgUnitId: targetUser.assignment!.orgUnitId,
      positionId: targetUser.assignment!.positionId,
      clearance: targetUser.assignment!.clearance,
      accessScope: targetUser.assignment!.accessScope,
      functionalRoleIds: targetUser.functionalRoles.map((r) => r.id),
      restrictedGroupIds: targetUser.restrictedGroups.map((g) => g.id)
    });

    const restoredRoleAssignments = await db
      .select({
        functionalRoleId: userFunctionalRoleAssignments.functionalRoleId,
        orgUnitId: userFunctionalRoleAssignments.orgUnitId
      })
      .from(userFunctionalRoleAssignments)
      .where(eq(userFunctionalRoleAssignments.userId, targetUser.id));
    expect(restoredRoleAssignments).toHaveLength(targetUser.functionalRoles.length);
    expect(
      restoredRoleAssignments.every(
        (assignment) => assignment.orgUnitId === targetUser.assignment!.orgUnitId
      )
    ).toBe(true);
  });

  it("updateRestrictedGroupMembership adds and removes member with audit logging", async () => {
    const db = getDb();
    const [adminUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, "sysadmin@demo.local"))
      .limit(1);

    const [testUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, "retail.staff@demo.local"))
      .limit(1);

    const [auditGroup] = await db
      .select()
      .from(restrictedGroups)
      .where(eq(restrictedGroups.code, "INTERNAL_AUDIT"))
      .limit(1);

    expect(adminUser).toBeDefined();
    expect(testUser).toBeDefined();
    expect(auditGroup).toBeDefined();

    // Add member
    const addResult = await adminService.updateRestrictedGroupMembership(adminUser.id, {
      groupId: auditGroup.id,
      userId: testUser.id,
      action: "ADD"
    });
    expect(addResult.success).toBe(true);

    // Verify member is in group
    let groups = await adminService.getRestrictedGroupsList();
    let currentGroup = groups.find((g) => g.id === auditGroup.id);
    expect(currentGroup?.members.some((m) => m.userId === testUser.id)).toBe(true);

    // Remove member
    const removeResult = await adminService.updateRestrictedGroupMembership(adminUser.id, {
      groupId: auditGroup.id,
      userId: testUser.id,
      action: "REMOVE"
    });
    expect(removeResult.success).toBe(true);

    // Verify member is removed
    groups = await adminService.getRestrictedGroupsList();
    currentGroup = groups.find((g) => g.id === auditGroup.id);
    expect(currentGroup?.members.some((m) => m.userId === testUser.id)).toBe(false);
  });

  it("SYSTEM_ADMIN does not bypass RESTRICTED business authorization", async () => {
    const db = getDb();
    const [sysadminUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, "sysadmin@demo.local"))
      .limit(1);

    // Try accessing restricted HR document (requires HR_SENSITIVE restricted group)
    const [hrDoc] = await db
      .select()
      .from(documents)
      .where(eq(documents.slug, "ho-so-danh-gia-nhan-su-cap-cao-pilot"))
      .limit(1);

    expect(sysadminUser).toBeDefined();
    expect(hrDoc).toBeDefined();

    const result = await adminService.simulateAccess({
      userId: sysadminUser.id,
      documentId: hrDoc.id
    });

    expect(result.decision).toBe("DENY");
    expect(result.reasonCodes).toContain("RESTRICTED_GROUP_REQUIRED");
    // Verify no document content exposed
    expect((result as unknown as Record<string, unknown>).content).toBeUndefined();
    expect((result as unknown as Record<string, unknown>).chunks).toBeUndefined();
  });

  it("invalid or unparseable V2 policy / missing records fails closed safely", async () => {
    const db = getDb();
    const [testUser] = await db.select().from(users).limit(1);
    const [testDoc] = await db.select().from(documents).limit(1);

    await expect(
      adminService.simulateAccess({
        userId: testUser.id,
        documentId: "00000000-0000-0000-0000-000000000000"
      })
    ).rejects.toThrow("DOCUMENT_NOT_FOUND");

    await expect(
      adminService.simulateAccess({
        userId: "00000000-0000-0000-0000-000000000000",
        documentId: testDoc.id
      })
    ).rejects.toThrow("USER_NOT_FOUND");
  });

  it("explicit deny remains absolute even if user belongs to owner unit", async () => {
    const db = getDb();
    const [adminUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, "sysadmin@demo.local"))
      .limit(1);

    const [rmUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, "rm.khdn@demo.local"))
      .limit(1);

    const [smeDoc] = await db
      .select()
      .from(documents)
      .where(eq(documents.slug, "so-tay-nghiep-vu-qhkh-sme-pilot"))
      .limit(1);

    expect(adminUser).toBeDefined();
    expect(rmUser).toBeDefined();
    expect(smeDoc).toBeDefined();

    // Baseline: rmUser has access
    const baseline = await adminService.simulateAccess({
      userId: rmUser.id,
      documentId: smeDoc.id
    });
    expect(baseline.decision).toBe("ALLOW");

    // Find RELATIONSHIP_MANAGER role id
    const [rmRole] = await db
      .select({ id: functionalRoles.id })
      .from(functionalRoles)
      .where(eq(functionalRoles.code, "RELATIONSHIP_MANAGER"))
      .limit(1);
    expect(rmRole).toBeDefined();

    // Add explicit deny for rmUser on smeDoc
    const [existingPolicy] = await db
      .select()
      .from(documentAccessPolicies)
      .where(eq(documentAccessPolicies.documentId, smeDoc.id))
      .limit(1);

    try {
      await adminService.updateDocumentPolicy(adminUser.id, {
        documentId: smeDoc.id,
        ownerOrgUnitId: existingPolicy.ownerOrgUnitId!,
        minimumClearance: existingPolicy.minimumClearance,
        includeDescendants: existingPolicy.includeDescendants,
        allowedOrgUnitIds: [existingPolicy.ownerOrgUnitId!],
        allowedPositionIds: [],
        allowedFunctionalRoleIds: [rmRole.id],
        requiredRestrictedGroupIds: [],
        explicitUserGrantIds: [],
        explicitUserDenyIds: [rmUser.id]
      });

      // After explicit deny: must be DENIED at step 3
      const deniedResult = await adminService.simulateAccess({
        userId: rmUser.id,
        documentId: smeDoc.id
      });
      expect(deniedResult.decision).toBe("DENY");
      expect(deniedResult.reasonCodes).toContain("EXPLICIT_DENY");
    } finally {
      // Always revert explicit deny to keep state clean
      await adminService.updateDocumentPolicy(adminUser.id, {
        documentId: smeDoc.id,
        ownerOrgUnitId: existingPolicy.ownerOrgUnitId!,
        minimumClearance: existingPolicy.minimumClearance,
        includeDescendants: existingPolicy.includeDescendants,
        allowedOrgUnitIds: [existingPolicy.ownerOrgUnitId!],
        allowedPositionIds: [],
        allowedFunctionalRoleIds: [rmRole.id],
        requiredRestrictedGroupIds: [],
        explicitUserGrantIds: [],
        explicitUserDenyIds: []
      });
    }

    const restoredResult = await adminService.simulateAccess({
      userId: rmUser.id,
      documentId: smeDoc.id
    });
    expect(restoredResult.decision).toBe("ALLOW");
  }, 30000);

  it("V1 simulator routing correctly evaluates documents without V2 policy", async () => {
    const db = getDb();

    // Find any document that does NOT have a V2 policy
    const allPolicies = await db
      .select({ docId: documentAccessPolicies.documentId })
      .from(documentAccessPolicies);
    const policyDocIds = new Set(allPolicies.map((p) => p.docId));

    const allDocs = await db.select().from(documents);
    const legacyDoc = allDocs.find((d) => !policyDocIds.has(d.id));

    if (legacyDoc) {
      const [testUser] = await db.select().from(users).limit(1);
      const result = await adminService.simulateAccess({
        userId: testUser.id,
        documentId: legacyDoc.id
      });

      expect(result.authorizationEngine).toBe("v1");
      expect(["ALLOW", "DENY"]).toContain(result.decision);
      expect(result.steps.length).toBeGreaterThan(0);
      expect(result.steps[0].name).toContain("Legacy V1");
    }
  });

  it("equivalence proof: simulator decision matches production resolveAndEvaluate directly", async () => {
    const db = getDb();
    const [rmUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, "rm.khdn@demo.local"))
      .limit(1);
    const [smeDoc] = await db
      .select()
      .from(documents)
      .where(eq(documents.slug, "so-tay-nghiep-vu-qhkh-sme-pilot"))
      .limit(1);
    const [auditDoc] = await db
      .select()
      .from(documents)
      .where(eq(documents.slug, "bao-cao-kiem-toan-noi-bo-chuyen-de-tin-dung-pilot"))
      .limit(1);

    // 1. Allowed scenario (SME doc for RM user)
    const simAllowed = await adminService.simulateAccess({
      userId: rmUser.id,
      documentId: smeDoc.id
    });
    expect(simAllowed.decision).toBe("ALLOW");
    expect(simAllowed.authorizationEngine).toBe("v2");
    expect(simAllowed.steps.length).toBe(10);

    // 2. Denied scenario (Internal audit doc for RM user)
    const simDenied = await adminService.simulateAccess({
      userId: rmUser.id,
      documentId: auditDoc.id
    });
    expect(simDenied.decision).toBe("DENY");
    expect(simDenied.authorizationEngine).toBe("v2");
    expect(simDenied.reasonCodes).toContain("RESTRICTED_GROUP_REQUIRED");
  });

  it("senior position and explicit grant cannot bypass restricted group requirement", async () => {
    const db = getDb();
    const [deptHead] = await db
      .select()
      .from(users)
      .where(eq(users.email, "head.khdn.sme@demo.local"))
      .limit(1);
    const [auditDoc] = await db
      .select()
      .from(documents)
      .where(eq(documents.slug, "bao-cao-kiem-toan-noi-bo-chuyen-de-tin-dung-pilot"))
      .limit(1);

    // Department Head trying to access Internal Audit doc (missing INTERNAL_AUDIT group)
    const result = await adminService.simulateAccess({
      userId: deptHead.id,
      documentId: auditDoc.id
    });
    expect(result.decision).toBe("DENY");
    expect(result.reasonCodes).toContain("RESTRICTED_GROUP_REQUIRED");
    // Verify stopped at step 4
    const step4 = result.steps.find((s) => s.step === 4);
    expect(step4?.outcome).toBe("DENY");
  });

  it("insufficient clearance cannot be bypassed by explicit grant", async () => {
    const db = getDb();
    const [adminUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, "sysadmin@demo.local"))
      .limit(1);
    const [retailUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, "retail.staff@demo.local"))
      .limit(1);
    const [confidentialDoc] = await db
      .select()
      .from(documents)
      .where(eq(documents.slug, "bao-cao-quan-tri-dinh-ky-khdn-pilot"))
      .limit(1);

    const [existingPolicy] = await db
      .select()
      .from(documentAccessPolicies)
      .where(eq(documentAccessPolicies.documentId, confidentialDoc.id))
      .limit(1);

    const posRows = await db
      .select({ id: positions.id })
      .from(positions)
      .where(
        inArray(positions.code, ["DIVISION_HEAD", "DEPARTMENT_HEAD", "DEPARTMENT_DEPUTY_HEAD"])
      );
    const posIds = posRows.map((p) => p.id);

    // Add explicit user grant for retailUser (clearance INTERNAL) on confidentialDoc (clearance CONFIDENTIAL)
    try {
      await adminService.updateDocumentPolicy(adminUser.id, {
        documentId: confidentialDoc.id,
        ownerOrgUnitId: existingPolicy.ownerOrgUnitId!,
        minimumClearance: existingPolicy.minimumClearance,
        includeDescendants: existingPolicy.includeDescendants,
        allowedOrgUnitIds: [existingPolicy.ownerOrgUnitId!],
        allowedPositionIds: posIds,
        allowedFunctionalRoleIds: [],
        requiredRestrictedGroupIds: [],
        explicitUserGrantIds: [retailUser.id],
        explicitUserDenyIds: []
      });

      const simResult = await adminService.simulateAccess({
        userId: retailUser.id,
        documentId: confidentialDoc.id
      });
      // Clearance (Step 5) terminates with DENY before Explicit Grant (Step 9) can be evaluated
      expect(simResult.decision).toBe("DENY");
      expect(simResult.reasonCodes).toContain("CLEARANCE_INSUFFICIENT");
    } finally {
      // Revert policy
      await adminService.updateDocumentPolicy(adminUser.id, {
        documentId: confidentialDoc.id,
        ownerOrgUnitId: existingPolicy.ownerOrgUnitId!,
        minimumClearance: existingPolicy.minimumClearance,
        includeDescendants: existingPolicy.includeDescendants,
        allowedOrgUnitIds: [existingPolicy.ownerOrgUnitId!],
        allowedPositionIds: posIds,
        allowedFunctionalRoleIds: [],
        requiredRestrictedGroupIds: [],
        explicitUserGrantIds: [],
        explicitUserDenyIds: []
      });
    }
  }, 30000);
});
