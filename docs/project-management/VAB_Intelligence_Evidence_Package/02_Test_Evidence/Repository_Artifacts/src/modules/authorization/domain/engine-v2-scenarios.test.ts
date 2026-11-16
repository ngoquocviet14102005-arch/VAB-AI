// @vitest-environment node
import { describe, expect, it } from "vitest";
import { evaluateAuthorizationV2 } from "./engine-v2";
import type { DocumentLifecycleSnapshot } from "./types";
import {
  ALL_SEEDED_ORG_UNITS,
  buildPrincipalFromDemoUser,
  KHDN_DEMO_USERS,
  KHDN_DOCUMENT_FIXTURES
} from "../infrastructure/seed-data";

describe("Phase 5B Mandatory Authorization Scenarios (T01 - T18)", () => {
  const context = { allOrgUnits: ALL_SEEDED_ORG_UNITS };

  const activeLifecycle: DocumentLifecycleSnapshot = {
    status: "ACTIVE",
    processingStatus: "INDEX_READY",
    aiProcessingAllowed: true,
    effectiveAt: null,
    expiresAt: null
  };

  // Demo user principals
  const headPrincipal = buildPrincipalFromDemoUser(KHDN_DEMO_USERS[0]);
  const deputyPrincipal = buildPrincipalFromDemoUser(KHDN_DEMO_USERS[1]);
  const rmPrincipal = buildPrincipalFromDemoUser(KHDN_DEMO_USERS[2]);
  const analystPrincipal = buildPrincipalFromDemoUser(KHDN_DEMO_USERS[3]);
  const employeePrincipal = buildPrincipalFromDemoUser(KHDN_DEMO_USERS[4]);
  const sysadminPrincipal = buildPrincipalFromDemoUser(KHDN_DEMO_USERS[5]);
  const auditorPrincipal = buildPrincipalFromDemoUser(KHDN_DEMO_USERS[6]);
  const retailStaffPrincipal = buildPrincipalFromDemoUser(KHDN_DEMO_USERS[7]);

  // Document policies
  const docA = KHDN_DOCUMENT_FIXTURES[0].policy; // KHDN General (INTERNAL, broad KHDN staff)
  const docB = KHDN_DOCUMENT_FIXTURES[1].policy; // RM Guide (INTERNAL, role: RELATIONSHIP_MANAGER)
  const docC = KHDN_DOCUMENT_FIXTURES[2].policy; // Credit Analysis Guide (CONFIDENTIAL, roles: CREDIT_ANALYST, etc.)
  const docD = KHDN_DOCUMENT_FIXTURES[3].policy; // KHDN Management Report (CONFIDENTIAL, positions: HEAD, DEPUTY)
  const docE = KHDN_DOCUMENT_FIXTURES[4].policy; // KHDN Restricted Management (RESTRICTED, DIVISION_HEAD only)
  const docF = KHDN_DOCUMENT_FIXTURES[5].policy; // HR Restricted (RESTRICTED, group: HR_SENSITIVE)
  const docG = KHDN_DOCUMENT_FIXTURES[6].policy; // Audit Restricted (RESTRICTED, group: INTERNAL_AUDIT)

  // ─── T01: KHDN employee -> KHDN general INTERNAL document = ALLOW ───────────
  it("T01: KHDN employee -> KHDN general INTERNAL document = ALLOW", () => {
    const res = evaluateAuthorizationV2(employeePrincipal, activeLifecycle, docA, context);
    expect(res.decision).toBe("ALLOW");
    expect(res.reasonCodes).toContain("POLICY_ALLOW");
  });

  // ─── T02: KHDN employee -> KHDN restricted management document = DENY ───────
  it("T02: KHDN employee -> KHDN restricted management document = DENY (clearance & position)", () => {
    const res = evaluateAuthorizationV2(employeePrincipal, activeLifecycle, docE, context);
    expect(res.decision).toBe("DENY");
    // Fails Step 5 (clearance INTERNAL < RESTRICTED)
    expect(res.reasonCodes).toContain("CLEARANCE_INSUFFICIENT");
  });

  // ─── T03: KHDN Department Head -> permitted KHDN confidential document = ALLOW ──
  it("T03: KHDN Department Head & Deputy -> permitted KHDN CONFIDENTIAL management report = ALLOW", () => {
    const resHead = evaluateAuthorizationV2(headPrincipal, activeLifecycle, docD, context);
    expect(resHead.decision).toBe("ALLOW");
    expect(resHead.reasonCodes).toContain("POLICY_ALLOW");

    const resDeputy = evaluateAuthorizationV2(deputyPrincipal, activeLifecycle, docD, context);
    expect(resDeputy.decision).toBe("ALLOW");
    expect(resDeputy.reasonCodes).toContain("POLICY_ALLOW");
  });

  // ─── T04: KHDN Department Head -> HR RESTRICTED document = DENY ─────────────
  it("T04: KHDN Department Head -> HR RESTRICTED document = DENY (missing HR_SENSITIVE restricted group)", () => {
    const res = evaluateAuthorizationV2(headPrincipal, activeLifecycle, docF, context);
    expect(res.decision).toBe("DENY");
    expect(res.reasonCodes).toContain("RESTRICTED_GROUP_REQUIRED");
  });

  // ─── T05: System Admin -> RESTRICTED business document = DENY ───────────────
  it("T05: System Admin -> RESTRICTED business document = DENY (no admin business bypass)", () => {
    const res = evaluateAuthorizationV2(sysadminPrincipal, activeLifecycle, docE, context);
    expect(res.decision).toBe("DENY");
    // System admin does not automatically inherit clearance or bypass business policy
    expect(res.reasonCodes).toContain("CLEARANCE_INSUFFICIENT");
  });

  // ─── T06: Explicit deny + inherited org-scope allow = DENY ──────────────────
  it("T06: Explicit deny + inherited org-scope allow = DENY (explicit deny is absolute)", () => {
    // Modify docA to include explicit user deny for the employee
    const docAWithExplicitDeny = {
      ...docA,
      explicitUserDenies: [employeePrincipal.userId]
    };

    const res = evaluateAuthorizationV2(
      employeePrincipal,
      activeLifecycle,
      docAWithExplicitDeny,
      context
    );
    expect(res.decision).toBe("DENY");
    expect(res.reasonCodes).toContain("EXPLICIT_DENY");
  });

  // ─── T07: User with INTERNAL clearance -> CONFIDENTIAL document = DENY ───────
  it("T07: User with INTERNAL clearance -> CONFIDENTIAL document = DENY (clearance check)", () => {
    // RM has clearance: INTERNAL, docC requires CONFIDENTIAL
    const res = evaluateAuthorizationV2(rmPrincipal, activeLifecycle, docC, context);
    expect(res.decision).toBe("DENY");
    expect(res.reasonCodes).toContain("CLEARANCE_INSUFFICIENT");
  });

  // ─── T08: User with correct clearance + wrong functional role = DENY ─────────
  it("T08: User with correct clearance + wrong functional role = DENY (functional role policy)", () => {
    // Analyst has CONFIDENTIAL clearance and org unit, but docB requires RELATIONSHIP_MANAGER
    const res = evaluateAuthorizationV2(analystPrincipal, activeLifecycle, docB, context);
    expect(res.decision).toBe("DENY");
    expect(res.reasonCodes).toContain("FUNCTIONAL_ROLE_DENIED");
  });

  // ─── T09: Correct position, wrong org scope = DENY ──────────────────────────
  it("T09: Correct position, wrong org scope = DENY (organizational scope)", () => {
    // retailStaff has position SPECIALIST and role RELATIONSHIP_MANAGER, but belongs to Khối KHCN, not KHDN
    const res = evaluateAuthorizationV2(retailStaffPrincipal, activeLifecycle, docB, context);
    expect(res.decision).toBe("DENY");
    expect(res.reasonCodes).toContain("ORG_SCOPE_DENIED");
  });

  // ─── T10: Relationship Manager -> RM guide = ALLOW ──────────────────────────
  it("T10: Relationship Manager -> RM guide = ALLOW", () => {
    const res = evaluateAuthorizationV2(rmPrincipal, activeLifecycle, docB, context);
    expect(res.decision).toBe("ALLOW");
    expect(res.reasonCodes).toContain("POLICY_ALLOW");
  });

  // ─── T11: Relationship Manager -> Credit Analyst guide = DENY ───────────────
  it("T11: Relationship Manager -> Credit Analyst guide = DENY (role & clearance required)", () => {
    const res = evaluateAuthorizationV2(rmPrincipal, activeLifecycle, docC, context);
    expect(res.decision).toBe("DENY");
    expect(res.reasonCodes).toContain("CLEARANCE_INSUFFICIENT");
  });

  // ─── T12: Credit Analyst -> Credit Analysis guide = ALLOW ───────────────────
  it("T12: Credit Analyst -> Credit Analysis guide = ALLOW (sufficient clearance and role)", () => {
    const res = evaluateAuthorizationV2(analystPrincipal, activeLifecycle, docC, context);
    expect(res.decision).toBe("ALLOW");
    expect(res.reasonCodes).toContain("POLICY_ALLOW");
  });

  // ─── T13: Unrelated bank division user -> KHDN scoped document = DENY ───────
  it("T13: Unrelated bank division user -> KHDN scoped document = DENY", () => {
    const res = evaluateAuthorizationV2(retailStaffPrincipal, activeLifecycle, docA, context);
    expect(res.decision).toBe("DENY");
    expect(res.reasonCodes).toContain("ORG_SCOPE_DENIED");
  });

  // ─── T14: Restricted-group member -> matching restricted document = ALLOW ───
  it("T14: Restricted-group member -> matching restricted document = ALLOW", () => {
    // Auditor is a member of INTERNAL_AUDIT group and has RESTRICTED clearance
    const res = evaluateAuthorizationV2(auditorPrincipal, activeLifecycle, docG, context);
    expect(res.decision).toBe("ALLOW");
    expect(res.reasonCodes).toContain("POLICY_ALLOW");
  });

  // ─── T15: Non-member -> restricted-group document = DENY ────────────────────
  it("T15: Non-member -> restricted-group document = DENY (missing restricted group)", () => {
    // Head of KHDN does NOT have INTERNAL_AUDIT group
    const res = evaluateAuthorizationV2(headPrincipal, activeLifecycle, docG, context);
    expect(res.decision).toBe("DENY");
    expect(res.reasonCodes).toContain("RESTRICTED_GROUP_REQUIRED");
  });

  // ─── T16: Seniority alone does NOT grant access to restricted sub-unit document ──
  it("T16: Seniority alone does NOT grant access to restricted sub-unit document", () => {
    // Head has higher position level than Specialist, but docE restricts to DIVISION_HEAD only
    const res = evaluateAuthorizationV2(headPrincipal, activeLifecycle, docE, context);
    expect(res.decision).toBe("DENY");
    // Fails clearance (CONFIDENTIAL < RESTRICTED) and position (DEPARTMENT_HEAD !== DIVISION_HEAD)
    expect(res.reasonCodes).toContain("CLEARANCE_INSUFFICIENT");
  });

  // ─── T17: BANK_WIDE access scope with sufficient clearance = ALLOW ──────────
  it("T17: BANK_WIDE access scope with sufficient clearance = ALLOW", () => {
    const bankWidePrincipal = {
      ...analystPrincipal,
      orgAssignments: [
        {
          ...analystPrincipal.orgAssignments[0],
          accessScope: "BANK_WIDE" as const
        }
      ]
    };

    const res = evaluateAuthorizationV2(bankWidePrincipal, activeLifecycle, docC, context);
    expect(res.decision).toBe("ALLOW");
    expect(res.reasonCodes).toContain("POLICY_ALLOW");
  });

  // ─── T18: ORG_UNIT access scope -> document from different org unit = DENY ───
  it("T18: ORG_UNIT access scope -> document from different org unit = DENY", () => {
    // rmPrincipal has ORG_UNIT scope in Nhóm QHKH, attempting to access document owned exclusively by KTNB
    const res = evaluateAuthorizationV2(rmPrincipal, activeLifecycle, docG, context);
    expect(res.decision).toBe("DENY");
  });
});
