// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/modules/database/client";
import {
  documentAccessPolicies,
  documentPolicyPositions,
  documents,
  orgUnits,
  positions,
  userOrgAssignments,
  users
} from "@/modules/database/schema";
import {
  loadAuthorizationContext,
  loadDocumentAccessPolicies,
  loadUserAccessPrincipalV2
} from "./policy-loader";

const suite = process.env.DATABASE_URL ? describe : describe.skip;

suite("Phase 5A PostgreSQL Policy Loader Integration", () => {
  const testOrgUnitId = "20000000-0000-4000-8000-000000000077";
  const testPositionId = "30000000-0000-4000-8000-000000000077";
  const testUserId = "40000000-0000-4000-8000-000000000077";
  const testDocId = "50000000-0000-4000-8000-000000000077";
  const testPolicyId = "60000000-0000-4000-8000-000000000077";

  beforeAll(async () => {
    const db = getDb();

    // Clean up any stale test rows first
    await db
      .delete(documentPolicyPositions)
      .where(eq(documentPolicyPositions.policyId, testPolicyId));
    await db.delete(documentAccessPolicies).where(eq(documentAccessPolicies.id, testPolicyId));
    await db.delete(userOrgAssignments).where(eq(userOrgAssignments.userId, testUserId));
    await db.delete(documents).where(eq(documents.id, testDocId));
    await db.delete(users).where(eq(users.id, testUserId));
    await db.delete(positions).where(eq(positions.id, testPositionId));
    await db.delete(orgUnits).where(eq(orgUnits.id, testOrgUnitId));

    // 1. Insert Org Unit
    await db.insert(orgUnits).values({
      id: testOrgUnitId,
      code: "TEST_KHDN_PILOT_UNIT",
      name: "Phòng Khách hàng Doanh nghiệp Test",
      type: "DEPARTMENT",
      level: 2,
      active: true
    });

    // 2. Insert Position
    await db.insert(positions).values({
      id: testPositionId,
      code: "TEST_CREDIT_ANALYST",
      name: "Chuyên viên phân tích tín dụng Test",
      level: 1,
      active: true
    });

    // 3. Insert User
    await db.insert(users).values({
      id: testUserId,
      email: "test.analyst@vab.demo",
      firstName: "Tuấn",
      lastName: "Lê",
      passwordHash: "test-hash",
      active: true
    });

    // 4. Insert User Org Assignment
    await db.insert(userOrgAssignments).values({
      userId: testUserId,
      orgUnitId: testOrgUnitId,
      positionId: testPositionId,
      clearance: "CONFIDENTIAL",
      accessScope: "ORG_UNIT",
      isPrimary: true
    });

    // 5. Insert Document
    await db.insert(documents).values({
      id: testDocId,
      slug: "test-v2-credit-regulation-document",
      title: "Test V2 Credit Regulation Document",
      type: "REGULATION",
      classification: "CONFIDENTIAL",
      status: "ACTIVE",
      ownerId: testUserId
    });

    // 6. Insert Document Access Policy
    await db.insert(documentAccessPolicies).values({
      id: testPolicyId,
      documentId: testDocId,
      ownerOrgUnitId: testOrgUnitId,
      minimumClearance: "CONFIDENTIAL",
      includeDescendants: false,
      createdById: testUserId
    });

    // 7. Insert Policy Position Requirement
    await db.insert(documentPolicyPositions).values({
      policyId: testPolicyId,
      positionId: testPositionId,
      effect: "ALLOW"
    });
  });

  afterAll(async () => {
    const db = getDb();
    await db
      .delete(documentPolicyPositions)
      .where(eq(documentPolicyPositions.policyId, testPolicyId));
    await db.delete(documentAccessPolicies).where(eq(documentAccessPolicies.id, testPolicyId));
    await db.delete(userOrgAssignments).where(eq(userOrgAssignments.userId, testUserId));
    await db.delete(documents).where(eq(documents.id, testDocId));
    await db.delete(users).where(eq(users.id, testUserId));
    await db.delete(positions).where(eq(positions.id, testPositionId));
    await db.delete(orgUnits).where(eq(orgUnits.id, testOrgUnitId));
  });

  it("loads active organization units context from PostgreSQL", async () => {
    const context = await loadAuthorizationContext();
    expect(context.allOrgUnits.length).toBeGreaterThan(0);
    const unit = context.allOrgUnits.find((u) => u.id === testOrgUnitId);
    expect(unit).toBeDefined();
    expect(unit?.code).toBe("TEST_KHDN_PILOT_UNIT");
    expect(unit?.type).toBe("DEPARTMENT");
  });

  it("loads user access principal V2 from PostgreSQL", async () => {
    const principal = await loadUserAccessPrincipalV2(testUserId);
    expect(principal).not.toBeNull();
    expect(principal?.userId).toBe(testUserId);
    expect(principal?.effectiveClearance).toBe("CONFIDENTIAL");
    expect(principal?.orgAssignments).toHaveLength(1);
    expect(principal?.orgAssignments[0].orgUnitId).toBe(testOrgUnitId);
    expect(principal?.orgAssignments[0].positionCode).toBe("TEST_CREDIT_ANALYST");
  });

  it("loads document access policies V2 from PostgreSQL", async () => {
    const policyMap = await loadDocumentAccessPolicies([testDocId, "non-existent-doc-id"]);
    expect(policyMap.size).toBe(1);
    const policy = policyMap.get(testDocId);
    expect(policy).toBeDefined();
    expect(policy?.policyId).toBe(testPolicyId);
    expect(policy?.ownerOrgUnitId).toBe(testOrgUnitId);
    expect(policy?.minimumClearance).toBe("CONFIDENTIAL");
    expect(policy?.allowedPositionCodes).toContain("TEST_CREDIT_ANALYST");
  });
});
