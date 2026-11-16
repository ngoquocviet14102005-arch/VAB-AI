import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { delegationService, type CreateDelegationInput } from "./delegation-service";
import { adminService } from "@/modules/admin/application/admin-service";
import { getDb } from "@/modules/database/client";
import {
  temporaryDelegations,
  userOrgAssignments,
  userFunctionalRoleAssignments,
  restrictedGroupMemberships,
  documentPolicyUserOverrides,
  auditLogs,
  functionalRoles,
  positions,
  users
} from "@/modules/database/schema";
import { and, eq } from "drizzle-orm";
import { KHDN_DEMO_USERS, KHDN_DOCUMENT_FIXTURES } from "../infrastructure/seed-data";
import { authorizeCandidates } from "./compatibility-adapter";
import { loadUserAccessPrincipalV2 } from "./policy-loader";
import type { Source } from "@/modules/rag/application/answer";
import { retrieve } from "@/modules/rag/application/retrieval";
import type { RerankerAdapter, RerankerOutput } from "@/modules/rag/infrastructure/bge-reranker";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";

const suite = process.env.DATABASE_URL ? describe : describe.skip;

suite(
  "Phase 5D — Temporary Delegation & Enterprise Operations Workflows",
  { timeout: 30000 },
  () => {
    const db = new Proxy({} as ReturnType<typeof getDb>, {
      get(_target, prop) {
        return Reflect.get(getDb(), prop);
      }
    });

    // Test Users from KHDN Pilot
    const headUser = KHDN_DEMO_USERS.find((u) => u.email === "head.khdn.sme@demo.local")!;
    const rmUser = KHDN_DEMO_USERS.find((u) => u.email === "rm.khdn@demo.local")!;
    const employeeUser = KHDN_DEMO_USERS.find((u) => u.email === "employee.khdn@demo.local")!;
    const sysadminUser = KHDN_DEMO_USERS.find((u) => u.email === "sysadmin@demo.local")!;
    const auditorUser = KHDN_DEMO_USERS.find((u) => u.email === "auditor@demo.local")!;
    const retailUser = KHDN_DEMO_USERS.find((u) => u.email === "retail.staff@demo.local")!;
    const createdDelegationIds = new Set<string>();

    async function createTestDelegation(input: CreateDelegationInput) {
      const delegation = await delegationService.createDelegation(sysadminUser.id, input);
      createdDelegationIds.add(delegation.id);
      return delegation;
    }

    // Test Documents
    // Doc A: General KHDN (INTERNAL, owner KHDN)
    const docA = KHDN_DOCUMENT_FIXTURES[0];
    // Doc B: SME RM Guide (INTERNAL, functionalRole: RELATIONSHIP_MANAGER)
    const docB = KHDN_DOCUMENT_FIXTURES[1];
    // Doc C: SME Credit Approval Framework (CONFIDENTIAL, functionalRole: CREDIT_APPROVER)
    const docC = KHDN_DOCUMENT_FIXTURES[2];
    // Doc G: Internal Audit Restricted Document (RESTRICTED, requiredRestrictedGroup: INTERNAL_AUDIT)
    const docG = KHDN_DOCUMENT_FIXTURES[6];

    beforeEach(async () => {
      createdDelegationIds.clear();
      // Remove only the known synthetic override that this suite owns. Never
      // truncate delegation fixtures from the shared local database.
      await db
        .delete(documentPolicyUserOverrides)
        .where(
          and(
            eq(documentPolicyUserOverrides.policyId, docB.policy.policyId),
            eq(documentPolicyUserOverrides.userId, employeeUser.id)
          )
        );
    });

    afterEach(async () => {
      for (const delegationId of createdDelegationIds) {
        await db.delete(temporaryDelegations).where(eq(temporaryDelegations.id, delegationId));
      }
    });

    it("1. Active valid delegation within delegator authority grants ALLOW", async () => {
      // employeeUser initially lacks RELATIONSHIP_MANAGER role -> DENIED Doc B
      const beforeSim = await adminService.simulateAccess({
        userId: employeeUser.id,
        documentId: docB.docId
      });
      expect(beforeSim.decision).toBe("DENY");
      expect(beforeSim.reasonCodes).toContain("FUNCTIONAL_ROLE_DENIED");

      // rmUser has RELATIONSHIP_MANAGER role -> delegates it to employeeUser
      const now = new Date();
      const validFrom = new Date(now.getTime() - 60000); // 1 minute ago
      const validUntil = new Date(now.getTime() + 3600000); // 1 hour from now

      const delegation = await createTestDelegation({
        fromUserId: rmUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: rmUser.orgUnitId,
          functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
          maximumClearance: "INTERNAL",
          accessScope: "ORG_UNIT"
        },
        validFrom,
        validUntil,
        reason: "Hỗ trợ phụ trách danh mục SME trong thời gian RM đi công tác"
      });

      // Simulator now evaluates employeeUser as ALLOW for Doc B
      const afterSim = await adminService.simulateAccess({
        userId: employeeUser.id,
        documentId: docB.docId
      });
      expect(afterSim.decision).toBe("ALLOW");
      expect(afterSim.activeDelegations).toBeDefined();
      expect(afterSim.activeDelegations!.length).toBeGreaterThan(0);
      expect(afterSim.activeDelegations![0].id).toBe(delegation.id);
    });

    it("2. Delegation before validFrom grants ZERO access (not yet active)", async () => {
      const now = new Date();
      const futureFrom = new Date(now.getTime() + 3600000); // starts in 1 hour
      const futureUntil = new Date(now.getTime() + 7200000); // ends in 2 hours

      await createTestDelegation({
        fromUserId: rmUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: rmUser.orgUnitId,
          functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
          maximumClearance: "INTERNAL"
        },
        validFrom: futureFrom,
        validUntil: futureUntil,
        reason: "Ủy quyền trước cho tuần sau"
      });

      // When evaluated NOW, future delegation contributes zero access
      const sim = await adminService.simulateAccess({
        userId: employeeUser.id,
        documentId: docB.docId,
        asOf: now
      });
      expect(sim.decision).toBe("DENY");
      expect(sim.reasonCodes).toContain("FUNCTIONAL_ROLE_DENIED");
    });

    it("3. Delegation after validUntil grants ZERO access (expired)", async () => {
      const now = new Date();
      const pastFrom = new Date(now.getTime() - 7200000); // 2 hours ago
      const pastUntil = new Date(now.getTime() + 3600000); // valid for 1 more hour

      await createTestDelegation({
        fromUserId: rmUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: rmUser.orgUnitId,
          functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
          maximumClearance: "INTERNAL"
        },
        validFrom: pastFrom,
        validUntil: pastUntil,
        reason: "Ủy quyền tạm thời chuẩn bị hết hạn"
      });

      // Simulated at future date after expiry
      const futureDate = new Date(now.getTime() + 86400000); // tomorrow
      const sim = await adminService.simulateAccess({
        userId: employeeUser.id,
        documentId: docB.docId,
        asOf: futureDate
      });
      expect(sim.decision).toBe("DENY");
      expect(sim.reasonCodes).toContain("FUNCTIONAL_ROLE_DENIED");
    });

    it("4. Revoked delegation grants ZERO access immediately", async () => {
      const now = new Date();
      const delegation = await createTestDelegation({
        fromUserId: rmUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: rmUser.orgUnitId,
          functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
          maximumClearance: "INTERNAL"
        },
        validFrom: new Date(now.getTime() - 60000),
        validUntil: new Date(now.getTime() + 3600000),
        reason: "Ủy quyền để kiểm tra thu hồi"
      });

      // Active check
      let sim = await adminService.simulateAccess({
        userId: employeeUser.id,
        documentId: docB.docId
      });
      expect(sim.decision).toBe("ALLOW");

      // Revoke
      await delegationService.revokeDelegation(
        sysadminUser.id,
        delegation.id,
        "Kết thúc công tác sớm"
      );

      // After revoke check: immediately DENY
      sim = await adminService.simulateAccess({
        userId: employeeUser.id,
        documentId: docB.docId
      });
      expect(sim.decision).toBe("DENY");
      expect(sim.reasonCodes).toContain("FUNCTIONAL_ROLE_DENIED");
    });

    it("5. Rejected delegation grants ZERO access", async () => {
      const now = new Date();
      // auditorUser has RESTRICTED clearance -> creates delegation with RESTRICTED clearance
      const delegation = await createTestDelegation({
        fromUserId: auditorUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: auditorUser.orgUnitId,
          functionalRoleCodes: ["AUDITOR"],
          maximumClearance: "RESTRICTED"
        },
        validFrom: new Date(now.getTime() - 60000),
        validUntil: new Date(now.getTime() + 3600000),
        reason: "Yêu cầu ủy quyền kiểm toán cấp cao"
      });

      // Reject delegation
      await delegationService.rejectDelegation(
        sysadminUser.id,
        delegation.id,
        "Không đủ điều kiện thẩm quyền"
      );

      const sim = await adminService.simulateAccess({
        userId: employeeUser.id,
        documentId: docG.docId
      });
      expect(sim.decision).toBe("DENY");
    });

    it("6. Delegator authority validation: cannot delegate authority they do not possess", async () => {
      const now = new Date();
      // employeeUser has NO functional roles. Attempting to delegate RELATIONSHIP_MANAGER fails validation!
      await expect(
        createTestDelegation({
          fromUserId: employeeUser.id,
          toUserId: rmUser.id,
          permissionScope: {
            functionalRoleCodes: ["RELATIONSHIP_MANAGER"]
          },
          validFrom: now,
          validUntil: new Date(now.getTime() + 3600000),
          reason: "Cố tình ủy quyền vai trò không sở hữu"
        })
      ).rejects.toThrow("DELEGATOR_LACKS_ROLE_AUTHORITY");

      // employeeUser has INTERNAL clearance. Attempting to delegate CONFIDENTIAL fails validation!
      await expect(
        createTestDelegation({
          fromUserId: employeeUser.id,
          toUserId: rmUser.id,
          permissionScope: {
            orgUnitId: employeeUser.orgUnitId,
            maximumClearance: "CONFIDENTIAL"
          },
          validFrom: now,
          validUntil: new Date(now.getTime() + 3600000),
          reason: "Cố tình nâng độ mật vượt quá bản thân"
        })
      ).rejects.toThrow("DELEGATOR_LACKS_CLEARANCE");

      // Invariant: restricted groups can NEVER be delegated
      await expect(
        createTestDelegation({
          fromUserId: auditorUser.id,
          toUserId: employeeUser.id,
          permissionScope: {
            restrictedGroupCodes: ["INTERNAL_AUDIT"]
          } as unknown as CreateDelegationInput["permissionScope"],
          validFrom: now,
          validUntil: new Date(now.getTime() + 3600000),
          reason: "Cố tình ủy quyền nhóm giới hạn"
        })
      ).rejects.toThrow("RESTRICTED_GROUPS_NOT_DELEGATABLE");
    });

    it("7. Dynamic authority bounding: if delegator loses authority, delegatee access drops", async () => {
      const now = new Date();
      // Create a temporary delegator user with CREDIT_APPROVER role
      const tempDelegatorId = "77000000-0000-4000-9000-000000000001";
      await db
        .insert(users)
        .values({
          id: tempDelegatorId,
          email: "temp.delegator@demo.local",
          firstName: "Temp",
          lastName: "Delegator",
          active: true
        })
        .onConflictDoNothing();

      const [departmentHeadPosition] = await db
        .select({ id: positions.id })
        .from(positions)
        .where(eq(positions.code, "DEPARTMENT_HEAD"))
        .limit(1);

      await db
        .insert(userOrgAssignments)
        .values({
          id: "77000000-0000-4000-9000-000000000002",
          userId: tempDelegatorId,
          orgUnitId: headUser.orgUnitId,
          positionId: departmentHeadPosition.id,
          clearance: "CONFIDENTIAL",
          accessScope: "SELF_AND_DESCENDANTS",
          isPrimary: true
        })
        .onConflictDoNothing();

      const [roleRow] = await db
        .select({ id: functionalRoles.id })
        .from(functionalRoles)
        .where(eq(functionalRoles.code, "CREDIT_APPROVER"))
        .limit(1);

      await db
        .insert(userFunctionalRoleAssignments)
        .values({
          id: "77000000-0000-4000-9000-000000000003",
          userId: tempDelegatorId,
          functionalRoleId: roleRow.id,
          orgUnitId: headUser.orgUnitId
        })
        .onConflictDoNothing();

      try {
        await createTestDelegation({
          fromUserId: tempDelegatorId,
          toUserId: employeeUser.id,
          permissionScope: {
            orgUnitId: headUser.orgUnitId,
            positionCode: "DEPARTMENT_HEAD",
            functionalRoleCodes: ["CREDIT_APPROVER"],
            maximumClearance: "CONFIDENTIAL",
            accessScope: "SELF_AND_DESCENDANTS"
          },
          validFrom: new Date(now.getTime() - 60000),
          validUntil: new Date(now.getTime() + 3600000),
          reason: "Ủy quyền kiểm tra mất quyền hạn động"
        });

        // Bounded delegation initially allows
        const activeDelegationsBefore = await delegationService.getActiveDelegationsForUser(
          employeeUser.id,
          now
        );
        expect(activeDelegationsBefore.length).toBe(1);
        const allowedBefore = await adminService.simulateAccess({
          userId: employeeUser.id,
          documentId: docC.docId,
          asOf: now
        });
        expect(allowedBefore.decision).toBe("ALLOW");

        // Now remove the delegator's functional role assignment
        await db
          .delete(userFunctionalRoleAssignments)
          .where(eq(userFunctionalRoleAssignments.userId, tempDelegatorId));

        // Bounded delegation now drops the role
        const activeDelegationsAfter = await delegationService.getActiveDelegationsForUser(
          employeeUser.id,
          now
        );
        const roleFound = activeDelegationsAfter.some((d) =>
          d.functionalRoleCodes?.includes("CREDIT_APPROVER")
        );
        expect(roleFound).toBe(false);
        const deniedAfter = await adminService.simulateAccess({
          userId: employeeUser.id,
          documentId: docC.docId,
          asOf: now
        });
        expect(deniedAfter.decision).toBe("DENY");
      } finally {
        // Clean up temp delegator
        await db
          .delete(temporaryDelegations)
          .where(eq(temporaryDelegations.fromUserId, tempDelegatorId));
        await db
          .delete(userFunctionalRoleAssignments)
          .where(eq(userFunctionalRoleAssignments.userId, tempDelegatorId));
        await db.delete(userOrgAssignments).where(eq(userOrgAssignments.userId, tempDelegatorId));
        await db.delete(users).where(eq(users.id, tempDelegatorId));
      }
    });

    it("8. Explicit user deny remains absolute: cannot be bypassed by active delegation", async () => {
      const now = new Date();
      // Delegate RELATIONSHIP_MANAGER to employeeUser
      await createTestDelegation({
        fromUserId: rmUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: rmUser.orgUnitId,
          functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
          maximumClearance: "INTERNAL"
        },
        validFrom: new Date(now.getTime() - 60000),
        validUntil: new Date(now.getTime() + 3600000),
        reason: "Ủy quyền tạm thời"
      });

      // Add explicit user deny on employeeUser directly in documentPolicyUserOverrides
      await db.insert(documentPolicyUserOverrides).values({
        policyId: docB.policy.policyId,
        userId: employeeUser.id,
        effect: "DENY",
        grantedById: sysadminUser.id
      });

      try {
        const sim = await adminService.simulateAccess({
          userId: employeeUser.id,
          documentId: docB.docId
        });
        // MUST BE DENIED: Step 3 Explicit Deny is terminal and absolute
        expect(sim.decision).toBe("DENY");
        expect(sim.reasonCodes).toContain("EXPLICIT_DENY");
      } finally {
        // Clean up override row
        await db
          .delete(documentPolicyUserOverrides)
          .where(
            and(
              eq(documentPolicyUserOverrides.policyId, docB.policy.policyId),
              eq(documentPolicyUserOverrides.userId, employeeUser.id)
            )
          );
      }
    });

    it("9. Restricted group requirements CANNOT be bypassed via delegation", async () => {
      // docG requires restricted group INTERNAL_AUDIT.
      // auditorUser belongs to INTERNAL_AUDIT and has RESTRICTED clearance.
      // Even if auditorUser delegates everything permitted to employeeUser:
      const now = new Date();
      await createTestDelegation({
        fromUserId: auditorUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: auditorUser.orgUnitId,
          functionalRoleCodes: ["AUDITOR"],
          maximumClearance: "RESTRICTED"
        },
        validFrom: new Date(now.getTime() - 60000),
        validUntil: new Date(now.getTime() + 3600000),
        reason: "Ủy quyền phụ trách kiểm toán nội bộ",
        approvedById: sysadminUser.id
      });

      // employeeUser attempts to access Doc G
      const sim = await adminService.simulateAccess({
        userId: employeeUser.id,
        documentId: docG.docId
      });
      // DENIED at Step 4: Restricted Group not satisfied!
      expect(sim.decision).toBe("DENY");
      expect(sim.reasonCodes).toContain("RESTRICTED_GROUP_REQUIRED");
    });

    it("10. Insufficient clearance cannot be elevated beyond delegator authority", async () => {
      // employeeUser only has INTERNAL clearance
      // If employeeUser delegates to someone, or someone with INTERNAL delegates to employeeUser:
      const now = new Date();
      await createTestDelegation({
        fromUserId: rmUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: rmUser.orgUnitId,
          maximumClearance: "INTERNAL"
        },
        validFrom: new Date(now.getTime() - 60000),
        validUntil: new Date(now.getTime() + 3600000),
        reason: "Ủy quyền nội bộ"
      });

      // Attempt to access Doc C (which requires CONFIDENTIAL clearance and CREDIT_APPROVER role)
      const sim = await adminService.simulateAccess({
        userId: employeeUser.id,
        documentId: docC.docId
      });
      expect(sim.decision).toBe("DENY");
      expect(sim.reasonCodes).toContain("CLEARANCE_INSUFFICIENT");
    });

    it("11. RESTRICTED clearance delegation requires approval to grant access", async () => {
      const now = new Date();
      // auditorUser has RESTRICTED clearance.
      // Create RESTRICTED delegation without approvedById -> PENDING state
      const delegation = await createTestDelegation({
        fromUserId: auditorUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: auditorUser.orgUnitId,
          functionalRoleCodes: ["AUDITOR"],
          maximumClearance: "RESTRICTED"
        },
        validFrom: new Date(now.getTime() - 60000),
        validUntil: new Date(now.getTime() + 3600000),
        reason: "Yêu cầu ủy quyền cấp cao cần phê duyệt"
      });

      // While pending approval: grants 0 access -> clearance is not elevated
      let principal = await loadUserAccessPrincipalV2(employeeUser.id, { asOf: now });
      expect(principal?.effectiveClearance).toBe("INTERNAL");

      // Approve delegation
      await delegationService.approveDelegation(sysadminUser.id, delegation.id);

      // Now approved: grants RESTRICTED clearance
      principal = await loadUserAccessPrincipalV2(employeeUser.id, { asOf: now });
      expect(principal?.effectiveClearance).toBe("RESTRICTED");
    });

    it("12. SYSTEM_ADMIN cannot delegate business content access they do not possess", async () => {
      const now = new Date();
      // sysadminUser has no business org unit assignment (only CNNH and SYSTEM_ADMIN role).
      // Attempting to delegate KHDN org unit or CREDIT_REVIEWER role must be rejected!
      await expect(
        createTestDelegation({
          fromUserId: sysadminUser.id,
          toUserId: employeeUser.id,
          permissionScope: {
            orgUnitId: headUser.orgUnitId,
            functionalRoleCodes: ["CREDIT_APPROVER"]
          },
          validFrom: now,
          validUntil: new Date(now.getTime() + 3600000),
          reason: "Admin cố tình ủy quyền nghiệp vụ kinh doanh"
        })
      ).rejects.toThrow("DELEGATOR_LACKS_ORG_AUTHORITY");
    });

    it("13. Delegation must NEVER mutate permanent assignments", async () => {
      // Record permanent counts before
      const beforeOrg = await db.select().from(userOrgAssignments);
      const beforeFunc = await db.select().from(userFunctionalRoleAssignments);
      const beforeGroup = await db.select().from(restrictedGroupMemberships);

      const now = new Date();
      const delegation = await createTestDelegation({
        fromUserId: rmUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: rmUser.orgUnitId,
          functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
          maximumClearance: "INTERNAL"
        },
        validFrom: new Date(now.getTime() - 60000),
        validUntil: new Date(now.getTime() + 3600000),
        reason: "Ủy quyền kiểm tra tính bất biến của bảng phân quyền gốc"
      });

      // Record permanent counts after creation
      const afterOrg = await db.select().from(userOrgAssignments);
      const afterFunc = await db.select().from(userFunctionalRoleAssignments);
      const afterGroup = await db.select().from(restrictedGroupMemberships);

      expect(afterOrg.length).toBe(beforeOrg.length);
      expect(afterFunc.length).toBe(beforeFunc.length);
      expect(afterGroup.length).toBe(beforeGroup.length);

      // Revoke
      await delegationService.revokeDelegation(sysadminUser.id, delegation.id, "Kết thúc kiểm tra");

      // Record permanent counts after revocation
      const finalOrg = await db.select().from(userOrgAssignments);
      const finalFunc = await db.select().from(userFunctionalRoleAssignments);
      const finalGroup = await db.select().from(restrictedGroupMemberships);

      expect(finalOrg.length).toBe(beforeOrg.length);
      expect(finalFunc.length).toBe(beforeFunc.length);
      expect(finalGroup.length).toBe(beforeGroup.length);
    });

    it("14. All delegation lifecycle operations emit audit events", async () => {
      const now = new Date();
      // CREATE
      const delegation = await createTestDelegation({
        fromUserId: auditorUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: auditorUser.orgUnitId,
          functionalRoleCodes: ["AUDITOR"],
          maximumClearance: "RESTRICTED"
        },
        validFrom: new Date(now.getTime() - 60000),
        validUntil: new Date(now.getTime() + 3600000),
        reason: "Ủy quyền kiểm tra nhật ký kiểm toán"
      });

      // APPROVE
      await delegationService.approveDelegation(sysadminUser.id, delegation.id);

      // REVOKE
      await delegationService.revokeDelegation(sysadminUser.id, delegation.id, "Thu hồi kiểm tra");

      // Check audit logs
      const auditRows = await db
        .select()
        .from(auditLogs)
        .where(eq(auditLogs.resourceId, delegation.id));

      expect(auditRows.length).toBeGreaterThanOrEqual(3);
      const actions = auditRows.map((r) => (r.metadata as Record<string, string>).action);
      expect(actions).toContain("CREATE_DELEGATION");
      expect(actions).toContain("APPROVE_DELEGATION");
      expect(actions).toContain("REVOKE_DELEGATION");
    });

    it("15. Retrieval runtime integration: unauthorized delegated chunks are stripped before BGE reranker", async () => {
      // Synthetic candidate chunks discovered by retrieval
      const candidateChunks: Source[] = [
        {
          id: "chunk-doc-a",
          documentId: docA.docId,
          documentVersionId: docA.versionId,
          title: docA.title,
          version: 1,
          content: "Doc A content allowed for all KHDN members",
          classification: "INTERNAL",
          documentType: "POLICY",
          effectiveAt: null,
          pageNumber: 1,
          sheetName: null,
          section: null,
          heading: null,
          externalAllowed: true,
          score: 0.95
        },
        {
          id: "chunk-doc-b",
          documentId: docB.docId,
          documentVersionId: docB.versionId,
          title: docB.title,
          version: 1,
          content: "Doc B content requiring RELATIONSHIP_MANAGER",
          classification: "INTERNAL",
          documentType: "GUIDE",
          effectiveAt: null,
          pageNumber: 1,
          sheetName: null,
          section: null,
          heading: null,
          externalAllowed: true,
          score: 0.92
        },
        {
          id: "chunk-doc-g",
          documentId: docG.docId,
          documentVersionId: docG.versionId,
          title: docG.title,
          version: 1,
          content: "Doc G restricted content requiring INTERNAL_AUDIT group",
          classification: "RESTRICTED",
          documentType: "AUDIT_REPORT",
          effectiveAt: null,
          pageNumber: 1,
          sheetName: null,
          section: null,
          heading: null,
          externalAllowed: false,
          score: 0.99
        }
      ];

      const authUser: AuthenticatedUser = {
        id: employeeUser.id,
        email: employeeUser.email,
        firstName: employeeUser.firstName,
        lastName: employeeUser.lastName,
        roles: ["EMPLOYEE"],
        departmentIds: [employeeUser.orgUnitId],
        departmentCodes: []
      };

      // Before delegation: employeeUser only has access to docA
      const preAuthResult = await authorizeCandidates(candidateChunks, authUser);
      expect(preAuthResult.authorized.map((s) => s.id)).toEqual(["chunk-doc-a"]);
      expect(preAuthResult.denied.map((d) => d.sourceId)).toContain("chunk-doc-b");
      expect(preAuthResult.denied.map((d) => d.sourceId)).toContain("chunk-doc-g");

      // Now activate delegation from rmUser to employeeUser for RELATIONSHIP_MANAGER
      const now = new Date();
      const retrievalDelegation = await createTestDelegation({
        fromUserId: rmUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: rmUser.orgUnitId,
          functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
          maximumClearance: "INTERNAL"
        },
        validFrom: new Date(now.getTime() - 60000),
        validUntil: new Date(now.getTime() + 3600000),
        reason: "Ủy quyền hỗ trợ RAG retrieval"
      });

      // After delegation: employeeUser gets access to docA AND docB
      // BUT docG remains strictly denied (restricted group non-delegatable)!
      const postAuthResult = await authorizeCandidates(candidateChunks, authUser);
      const postAuthorizedIds = postAuthResult.authorized.map((s) => s.id);
      expect(postAuthorizedIds).toContain("chunk-doc-a");
      expect(postAuthorizedIds).toContain("chunk-doc-b");
      expect(postAuthorizedIds).not.toContain("chunk-doc-g");

      // Security Guarantee Check:
      // Unauthorized chunks reaching BGE = 0
      const deniedIds = new Set(postAuthResult.denied.map((d) => d.sourceId));
      expect(deniedIds.has("chunk-doc-g")).toBe(true);
      expect(postAuthorizedIds.includes("chunk-doc-g")).toBe(false);

      const rerankerInput: Source[] = [];
      const reranker: RerankerAdapter = {
        engineName: "bge-reranker-v2-m3",
        rerank: vi.fn(async (_query: string, sources: Source[]) => {
          rerankerInput.push(...sources);
          return {
            rerankerEngine: "bge-reranker-v2-m3",
            modelName: "synthetic-phase-5d",
            fallbackUsed: false,
            results: sources.map((source, index) => ({
              id: source.id,
              originalRank: index + 1,
              originalScore: source.score,
              rerankerScore: source.score,
              finalRank: index + 1
            })),
            latencyMs: 0,
            candidateCount: sources.length,
            finalTopK: sources.length,
            rankedSources: sources
          } satisfies RerankerOutput;
        })
      };
      const retrieval = await retrieve(authUser, "synthetic delegated retrieval", {
        candidates: candidateChunks,
        reranker
      });
      expect(rerankerInput.some((source) => source.id === "chunk-doc-g")).toBe(false);
      expect(retrieval.sources.map((source) => source.content).join(" ")).not.toContain(
        "Doc G restricted content"
      );
      const delegatedUseAudit = await db
        .select({ metadata: auditLogs.metadata })
        .from(auditLogs)
        .where(eq(auditLogs.resourceId, retrievalDelegation.id));
      expect(
        delegatedUseAudit.some(
          (row) => (row.metadata as Record<string, unknown>).action === "DELEGATION_USED"
        )
      ).toBe(true);
    });

    it("16. Delegation does not open unrelated organizational content outside its document scope", async () => {
      const now = new Date();
      await createTestDelegation({
        fromUserId: rmUser.id,
        toUserId: retailUser.id,
        permissionScope: {
          orgUnitId: rmUser.orgUnitId,
          functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
          maximumClearance: "INTERNAL",
          allowedDocumentIds: [docB.docId]
        },
        validFrom: new Date(now.getTime() - 60_000),
        validUntil: new Date(now.getTime() + 3_600_000),
        reason: "Chỉ hỗ trợ tài liệu quan hệ khách hàng được chỉ định"
      });

      const delegatedDocument = await adminService.simulateAccess({
        userId: retailUser.id,
        documentId: docB.docId
      });
      const unrelatedDocument = await adminService.simulateAccess({
        userId: retailUser.id,
        documentId: docA.docId
      });
      expect(delegatedDocument.decision).toBe("ALLOW");
      expect(delegatedDocument.decisionDependsOnDelegation).toBe(true);
      expect(unrelatedDocument.decision).toBe("DENY");
      expect(unrelatedDocument.reasonCodes).toContain("ORG_SCOPE_DENIED");
    });

    it("17. Overlapping delegations produce a stable decision and deterministic dependency set", async () => {
      const now = new Date();
      const first = await createTestDelegation({
        fromUserId: rmUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: rmUser.orgUnitId,
          functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
          maximumClearance: "INTERNAL"
        },
        validFrom: new Date(now.getTime() - 60_000),
        validUntil: new Date(now.getTime() + 3_600_000),
        reason: "Phạm vi chồng lấn thứ nhất"
      });
      const second = await createTestDelegation({
        fromUserId: rmUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: rmUser.orgUnitId,
          functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
          maximumClearance: "INTERNAL"
        },
        validFrom: new Date(now.getTime() - 60_000),
        validUntil: new Date(now.getTime() + 7_200_000),
        reason: "Phạm vi chồng lấn thứ hai"
      });

      const firstRun = await adminService.simulateAccess({
        userId: employeeUser.id,
        documentId: docB.docId,
        asOf: now
      });
      const secondRun = await adminService.simulateAccess({
        userId: employeeUser.id,
        documentId: docB.docId,
        asOf: now
      });
      expect(firstRun.decision).toBe("ALLOW");
      expect(secondRun.decision).toBe("ALLOW");
      expect(firstRun.reasonCodes).toEqual(secondRun.reasonCodes);
      expect(firstRun.decisionDependsOnDelegation).toBe(true);
      expect(new Set(firstRun.activeDelegations?.map((item) => item.id))).toEqual(
        new Set([first.id, second.id])
      );
    });

    it("18. Malformed delegation scope fails closed", async () => {
      const now = new Date();
      const malformedId = "77000000-0000-4000-9000-000000000099";
      createdDelegationIds.add(malformedId);
      await db.insert(temporaryDelegations).values({
        id: malformedId,
        fromUserId: rmUser.id,
        toUserId: employeeUser.id,
        permissionScope: {
          orgUnitId: rmUser.orgUnitId,
          functionalRoleCodes: "RELATIONSHIP_MANAGER",
          accessScope: "BANK_WIDE"
        },
        validFrom: new Date(now.getTime() - 60_000),
        validUntil: new Date(now.getTime() + 3_600_000),
        reason: "Fixture phạm vi sai cấu trúc",
        status: "ACTIVE",
        auditMetadata: { approvalStatus: "APPROVED", fixture: "phase-5d-malformed" }
      });

      const simulation = await adminService.simulateAccess({
        userId: employeeUser.id,
        documentId: docB.docId,
        asOf: now
      });
      expect(simulation.decision).toBe("DENY");
      expect(simulation.activeDelegations).toBeUndefined();
    });
  }
);
