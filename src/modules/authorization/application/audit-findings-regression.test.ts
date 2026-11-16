// @vitest-environment node
import { describe, expect, it, vi, afterEach, beforeEach } from "vitest";

const state = vi.hoisted(() => ({
  execute: vi.fn(),
  select: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  insert: vi.fn(),
  transaction: vi.fn()
}));

vi.mock("@/modules/database/client", () => ({ getDb: () => state }));
vi.mock("@/modules/audit/application/audit-service", () => ({
  auditService: { record: vi.fn(async () => {}) }
}));

import { evaluateAuthorizationV2, type AuthorizationContext } from "@/modules/authorization/domain/engine-v2";
import { authorizeCandidates, resolveAndEvaluate } from "@/modules/authorization/application/compatibility-adapter";
import * as policyLoader from "@/modules/authorization/application/policy-loader";
import {
  loadDocumentAccessPolicies,
  loadUserAccessPrincipalV2
} from "@/modules/authorization/application/policy-loader";
import { revalidateSources } from "@/modules/rag/application/retrieval";
import { listAuthorizedDocuments, isDocumentAuthorized } from "@/modules/documents/application/document-repository";
import { searchKnowledge } from "@/modules/knowledge/application/search";
import { DevelopmentFileScanner } from "@/modules/security/infrastructure/dev-file-scanner";
import { getFileScanner } from "@/modules/security/infrastructure/file-scanner-factory";
import type { ObjectStorage } from "@/modules/files/application/contracts";
import { adminService } from "@/modules/admin/application/admin-service";
import { validateSessionUser, revokeUserSessions } from "@/modules/auth/application/session";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import type { Source } from "@/modules/rag/application/answer";
import type {
  DocumentAccessPolicyV2,
  DocumentLifecycleSnapshot,
  UserAccessPrincipalV2
} from "@/modules/authorization/domain/types";

const user: AuthenticatedUser = {
  id: "40000000-0000-4000-8000-000000000001",
  email: "synthetic@example.test",
  firstName: "Test",
  lastName: "User",
  roles: ["EMPLOYEE"],
  departmentIds: ["10000000-0000-4000-8000-000000000001"],
  departmentCodes: ["TEST"]
};

const docId = "50000000-0000-4000-8000-000000000001";

const source: Source = {
  id: "60000000-0000-4000-8000-000000000001",
  documentId: docId,
  documentVersionId: "70000000-0000-4000-8000-000000000001",
  title: "Synthetic audit secret",
  version: 1,
  content: "synthetic policy text",
  classification: "INTERNAL",
  documentType: "SOP",
  status: "ACTIVE",
  versionStatus: "ACTIVE",
  processingStatus: "INDEX_READY",
  ownerId: "other-user",
  departmentId: user.departmentIds[0],
  effectiveAt: null,
  pageNumber: null,
  sheetName: null,
  section: null,
  heading: null,
  externalAllowed: false,
  score: 1,
  label: "Synthetic audit secret"
};

const lifecycle: DocumentLifecycleSnapshot = {
  status: "ACTIVE",
  processingStatus: "INDEX_READY",
  aiProcessingAllowed: true,
  effectiveAt: null,
  expiresAt: null
};

const principal: UserAccessPrincipalV2 = {
  userId: user.id,
  orgAssignments: [
    {
      orgUnitId: "org-b",
      positionCode: null,
      clearance: "INTERNAL",
      accessScope: "ORG_UNIT",
      isPrimary: true
    }
  ],
  functionalRoleCodes: [],
  restrictedGroupCodes: [],
  effectiveClearance: "INTERNAL",
  engineVersion: "v2"
};

const policy: DocumentAccessPolicyV2 = {
  policyId: "80000000-0000-4000-8000-000000000001",
  documentId: docId,
  ownerOrgUnitId: null,
  minimumClearance: "INTERNAL",
  includeDescendants: false,
  allowedOrgUnitIds: [],
  deniedOrgUnitIds: [],
  allowedPositionCodes: [],
  allowedFunctionalRoleCodes: [],
  requiredRestrictedGroupCodes: ["AUDIT_ONLY"],
  explicitUserGrants: [],
  explicitUserDenies: []
};

const context: AuthorizationContext = { allOrgUnits: [] };

function chain<T>(rows: T[]) {
  const result: Record<string, unknown> & { then: typeof Promise.prototype.then } = {
    then: (resolve, reject) => Promise.resolve(rows).then(resolve, reject)
  };
  for (const method of ["from", "where", "leftJoin", "innerJoin", "limit", "orderBy", "set", "returning", "values"]) {
    result[method] = () => result;
  }
  return result;
}

beforeEach(() => {
  state.execute.mockReset();
  state.select.mockReset();
  state.update.mockReset();
  state.delete.mockReset();
  state.insert.mockReset();
  state.transaction.mockReset();
  // Safe default: return empty rows instead of undefined
  state.select.mockImplementation(() => chain([]));
  state.execute.mockResolvedValue([]);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("Audit Findings Regression Verification (F01–F11 & Post-Fix Review R1–R5)", () => {
  // ── F01 ───────────────────────────────────────────────────────────────────
  it("F01: search filters out candidate that V2 denies for missing restricted group (with ALLOW counter-case)", async () => {
    // 1. Assert Engine V2 DENY with reason code
    const engineDenial = evaluateAuthorizationV2(principal, lifecycle, policy, context);
    expect(engineDenial.decision).toBe("DENY");
    expect(engineDenial.reasonCodes).toContain("RESTRICTED_GROUP_REQUIRED");

    // 2. DENY case: principal lacks AUDIT_ONLY
    const policyMap = new Map([[docId, policy]]);
    const authResult = await authorizeCandidates([source], user, {
      policyMap,
      principalV2: principal,
      orgContext: context
    });
    expect(authResult.authorized).toHaveLength(0);
    expect(authResult.denied).toHaveLength(1);
    expect(authResult.denied[0].reason).toContain("RESTRICTED_GROUP_REQUIRED");

    // 3. ALLOW counter-case: principal possessing AUDIT_ONLY is granted access
    const auditPrincipal: UserAccessPrincipalV2 = {
      ...principal,
      restrictedGroupCodes: ["AUDIT_ONLY"]
    };
    const allowResult = await authorizeCandidates([source], user, {
      policyMap,
      principalV2: auditPrincipal,
      orgContext: context
    });
    expect(allowResult.authorized).toHaveLength(1);
    expect(allowResult.authorized[0].id).toBe(source.id);

    // 4. Application-level test calling actual searchKnowledge()
    const restrictedPolicy = { ...policy, requiredRestrictedGroupCodes: ["AUDIT_ONLY"] };
    const spyPolicies = vi.spyOn(policyLoader, "loadDocumentAccessPolicies").mockResolvedValue(new Map([[docId, restrictedPolicy]]));
    const spyPrincipal = vi.spyOn(policyLoader, "loadUserAccessPrincipalV2").mockResolvedValue(principal);
    const spyContext = vi.spyOn(policyLoader, "loadAuthorizationContext").mockResolvedValue(context);

    state.execute.mockResolvedValue([source]);
    const input = { mode: "lexical" as const, page: 1, pageSize: 20, filters: {} };

    // When user lacks AUDIT_ONLY: searchKnowledge returns 0 items
    const searchDenied = await searchKnowledge(user, "synthetic policy", input);
    expect(searchDenied.items).toHaveLength(0);
    expect(searchDenied.total).toBe(0);

    // When user has AUDIT_ONLY: searchKnowledge returns the candidate
    spyPrincipal.mockResolvedValueOnce({ ...principal, restrictedGroupCodes: ["AUDIT_ONLY"] });
    const searchAllowed = await searchKnowledge(user, "synthetic policy", input);
    expect(searchAllowed.items.map((x) => x.documentId)).toEqual([docId]);
    expect(searchAllowed.total).toBe(1);

    spyPolicies.mockRestore();
    spyPrincipal.mockRestore();
    spyContext.mockRestore();
  });

  // ── F02 ───────────────────────────────────────────────────────────────────
  it("F02: isDocumentAuthorized / getAuthorizedDocument denies access on explicit deny (with ALLOW counter-case)", async () => {
    const deniedPolicy: DocumentAccessPolicyV2 = {
      ...policy,
      requiredRestrictedGroupCodes: [],
      explicitUserDenies: [user.id]
    };
    const allowedPolicy: DocumentAccessPolicyV2 = {
      ...policy,
      requiredRestrictedGroupCodes: [],
      explicitUserGrants: [user.id]
    };

    const docRecord = {
      id: docId,
      classification: "INTERNAL",
      ownerDepartmentId: user.departmentIds[0],
      ownerId: "other",
      status: "ACTIVE",
      effectiveAt: null,
      expiresAt: null
    };

    // 1. DENY case via explicit user deny
    const deniedRes = await isDocumentAuthorized(user, docRecord, [], {
      policyMap: new Map([[docId, deniedPolicy]]),
      principal,
      context
    });
    expect(deniedRes).toBe(false);

    // 2. ALLOW counter-case via explicit user grant
    const allowedRes = await isDocumentAuthorized(user, docRecord, [], {
      policyMap: new Map([[docId, allowedPolicy]]),
      principal,
      context
    });
    expect(allowedRes).toBe(true);
  });

  // ── F03 ───────────────────────────────────────────────────────────────────
  it("F03: revalidateSources rejects candidate after restricted group is revoked (with ALLOW counter-case)", async () => {
    // When DB returns candidate chunk
    state.execute.mockResolvedValue([source]);

    const policyDbRow = {
      id: policy.policyId,
      documentId: policy.documentId,
      ownerOrgUnitId: policy.ownerOrgUnitId,
      minimumClearance: policy.minimumClearance,
      includeDescendants: policy.includeDescendants
    };

    // 1. DENY case: principal lacks AUDIT_ONLY -> revalidateSources fails
    state.select
      .mockReturnValueOnce(chain([policyDbRow])) // loadDocumentAccessPolicies
      .mockReturnValueOnce(chain([])) // orgUnitsRows
      .mockReturnValueOnce(chain([])) // positionsRows
      .mockReturnValueOnce(chain([])) // rolesRows
      .mockReturnValueOnce(chain([{ policyId: policy.policyId, groupCode: "AUDIT_ONLY" }])) // groupsRows
      .mockReturnValueOnce(chain([])) // overridesRows
      .mockReturnValueOnce(chain([...principal.orgAssignments])) // loadUserAccessPrincipalV2
      .mockReturnValueOnce(chain([])) // funcRoles
      .mockReturnValueOnce(chain([])) // restrictedGroups (empty! Revoked!)
      .mockReturnValueOnce(chain([])); // org context

    const revokedResult = await revalidateSources(user, [source], false);
    expect(revokedResult).toBe(false);

    // 2. ALLOW counter-case: principal HAS AUDIT_ONLY -> revalidateSources passes
    state.select
      .mockReturnValueOnce(chain([policyDbRow]))
      .mockReturnValueOnce(chain([]))
      .mockReturnValueOnce(chain([]))
      .mockReturnValueOnce(chain([]))
      .mockReturnValueOnce(chain([{ policyId: policy.policyId, groupCode: "AUDIT_ONLY" }]))
      .mockReturnValueOnce(chain([]))
      .mockReturnValueOnce(chain([...principal.orgAssignments]))
      .mockReturnValueOnce(chain([]))
      .mockReturnValueOnce(chain([{ groupCode: "AUDIT_ONLY" }])) // principal has restricted group!
      .mockReturnValueOnce(chain([]));

    const validResult = await revalidateSources(user, [source], false);
    expect(validResult).toBe(true);
  });

  // ── F04 ───────────────────────────────────────────────────────────────────
  it("F04: failed V2 policy read throws error and fails closed, never falling back to V1", async () => {
    state.select.mockImplementation(() => {
      throw new Error("synthetic policy read failure");
    });
    vi.spyOn(console, "error").mockImplementation(() => {});

    // loadDocumentAccessPolicies must throw rather than silently returning an empty map
    await expect(loadDocumentAccessPolicies([docId])).rejects.toThrow("FAILED_TO_LOAD_V2_POLICIES");

    // resolveAndEvaluate with loadError must fail closed with engine: "v2", never fallback to V1
    const res = resolveAndEvaluate({
      user,
      v1Resource: {
        classification: "INTERNAL",
        ownerDepartmentId: user.departmentIds[0],
        permissions: []
      },
      loadError: true
    });
    expect(res.allowed).toBe(false);
    expect(res.authorizationEngine).toBe("v2");

    // authorizeCandidates must also fail closed on load error
    const result = await authorizeCandidates([source], user, {
      policyLoader: async () => {
        throw new Error("policy load failure");
      }
    });
    expect(result.authorized).toHaveLength(0);
    expect(result.denied[0].reason).toBe("POLICY_LOAD_ERROR");
  });

  // ── F05 ───────────────────────────────────────────────────────────────────
  it("F05: loader preserves functional-role org scope and engine enforces org boundary", async () => {
    state.select
      .mockReturnValueOnce(chain([...principal.orgAssignments]))
      .mockReturnValueOnce(chain([{ roleCode: "RELATIONSHIP_MANAGER", orgUnitId: "org-a" }]))
      .mockReturnValueOnce(chain([]));

    const loaded = await loadUserAccessPrincipalV2(user.id, { skipDelegations: true });
    expect(loaded?.functionalRoleCodes).toEqual(["RELATIONSHIP_MANAGER"]);
    expect(loaded?.functionalRoles).toEqual([{ roleCode: "RELATIONSHIP_MANAGER", orgUnitId: "org-a" }]);
    expect(loaded?.orgAssignments[0].orgUnitId).toBe("org-b");

    const otherOrgPolicy: DocumentAccessPolicyV2 = {
      ...policy,
      ownerOrgUnitId: "org-b",
      requiredRestrictedGroupCodes: [],
      allowedFunctionalRoleCodes: ["RELATIONSHIP_MANAGER"]
    };

    // Role scoped to org-a must NOT grant access to document owned by org-b
    const resDeny = evaluateAuthorizationV2(loaded, lifecycle, otherOrgPolicy, context);
    expect(resDeny.decision).toBe("DENY");
    expect(resDeny.reasonCodes).toContain("FUNCTIONAL_ROLE_DENIED");

    // When document is owned by org-a (matching the role scope), access is granted
    const matchingPolicy: DocumentAccessPolicyV2 = {
      ...otherOrgPolicy,
      ownerOrgUnitId: "org-a",
      allowedOrgUnitIds: ["org-b"] // user is in org-b so org scope passes
    };
    const resAllow = evaluateAuthorizationV2(loaded, lifecycle, matchingPolicy, context);
    expect(resAllow.decision).toBe("ALLOW");
  });

  // ── F06 ───────────────────────────────────────────────────────────────────
  it("F06: policy update executes inside transaction, validates schema, and propagates mid-transaction faults", async () => {
    state.transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
      return cb(state);
    });

    // 1. Invalid input fails schema validation before DB interaction
    const invalidInput = {
      documentId: "not-a-uuid",
      ownerOrgUnitId: "not-a-uuid",
      minimumClearance: "INVALID"
    };
    await expect(
      adminService.updateDocumentPolicy(
        user.id,
        invalidInput as unknown as Parameters<typeof adminService.updateDocumentPolicy>[1]
      )
    ).rejects.toThrow();

    // 2. Transaction fault injection: error thrown mid-transaction rejects
    state.select
      .mockReturnValueOnce(chain([{ id: docId }])) // doc exists
      .mockReturnValueOnce(chain([{ id: "80000000-0000-4000-8000-000000000002" }])) // owner org exists
      .mockReturnValueOnce(chain([{ id: policy.policyId }])); // existing policy
    state.update.mockImplementationOnce(() => {
      throw new Error("Mid-transaction DB error: foreign key constraint");
    });

    const validInput = {
      documentId: docId,
      ownerOrgUnitId: "80000000-0000-4000-8000-000000000002",
      minimumClearance: "INTERNAL" as const,
      includeDescendants: false,
      allowedOrgUnitIds: [],
      allowedPositionIds: [],
      allowedFunctionalRoleIds: [],
      requiredRestrictedGroupIds: [],
      explicitUserGrantIds: [],
      explicitUserDenyIds: []
    };

    await expect(adminService.updateDocumentPolicy(user.id, validInput)).rejects.toThrow(
      "Mid-transaction DB error: foreign key constraint"
    );
    expect(state.transaction).toHaveBeenCalled();
  });

  // ── F08 ───────────────────────────────────────────────────────────────────
  it("F08: dev scanner is rejected unconditionally in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("FILE_SCANNER", "dev");

    // Factory must throw in production
    expect(() => getFileScanner()).toThrow("DevelopmentFileScanner cannot be used in production");

    // Instantiation must throw in production
    expect(
      () => new DevelopmentFileScanner({ read: async () => new Uint8Array() } as unknown as ObjectStorage)
    ).toThrow("A production malware scanner is required");
  });

  // ── Post-Fix Review R1 ────────────────────────────────────────────────────
  it("R1: listAuthorizedDocuments fails closed and never exposes V1 document when policy load fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const doc = {
      id: docId,
      title: "Synthetic restricted document",
      classification: "INTERNAL",
      ownerId: "other",
      ownerDepartmentId: user.departmentIds[0],
      status: "ACTIVE",
      effectiveAt: null,
      expiresAt: null,
      updatedAt: new Date(),
      department: "TEST",
      ownerFirstName: "Test",
      ownerLastName: "Owner"
    };

    // 1. Policy load failure -> documents are NOT leaked
    const failingCache = {
      policyMap: new Map(),
      policyLoadError: true,
      principal,
      context
    };
    const deniedUnderError = await isDocumentAuthorized(user, doc, [], failingCache);
    expect(deniedUnderError).toBe(false);

    // 2. Counter-case: When policy load succeeds without V2 policy, confirmed absent -> V1 evaluates ALLOW
    const confirmedNoV2Cache = {
      policyMap: new Map(), // loaded successfully, empty map
      policyLoadError: false,
      principal,
      context
    };
    const allowedUnderConfirmedNoV2 = await isDocumentAuthorized(user, doc, [], confirmedNoV2Cache);
    expect(allowedUnderConfirmedNoV2).toBe(true);

    // 3. Application-level test calling actual listAuthorizedDocuments()
    // When policy loading throws, listAuthorizedDocuments fails closed and returns 0 items
    state.select.mockReturnValueOnce(chain([doc])).mockReturnValue(chain([]));
    const spyPolicies = vi.spyOn(policyLoader, "loadDocumentAccessPolicies").mockRejectedValue(new Error("FAILED_TO_LOAD_V2_POLICIES"));
    const spyPrincipal = vi.spyOn(policyLoader, "loadUserAccessPrincipalV2").mockResolvedValue(principal);
    const spyContext = vi.spyOn(policyLoader, "loadAuthorizationContext").mockResolvedValue(context);

    const resultOnError = await listAuthorizedDocuments(user, { page: 1, pageSize: 20 });
    expect(resultOnError.items).toHaveLength(0);
    expect(resultOnError.total).toBe(0);

    // Counter-case: when policy loading succeeds with empty map (confirmed no V2), departmental V1 is returned
    spyPolicies.mockResolvedValueOnce(new Map());
    state.select.mockReturnValueOnce(chain([doc])).mockReturnValue(chain([]));
    const resultAllowed = await listAuthorizedDocuments(user, { page: 1, pageSize: 20 });
    expect(resultAllowed.items).toHaveLength(1);
    expect(resultAllowed.total).toBe(1);

    spyPolicies.mockRestore();
    spyPrincipal.mockRestore();
    spyContext.mockRestore();
  });

  // ── Post-Fix Review R2 ────────────────────────────────────────────────────
  it("R2: V1 source allowed by department preserves departmentId during revalidation and passes", async () => {
    state.execute.mockResolvedValue([source]);

    // authorizeCandidates allows V1 source with matching departmentId
    const result = await authorizeCandidates([source], user, {
      policyMap: new Map(),
      principalV2: principal,
      orgContext: context
    });
    expect(result.authorized).toHaveLength(1);
    expect(result.authorized[0].id).toBe(source.id);

    // revalidateSources preserves departmentId from SQL row -> passes revalidation!
    state.select.mockReturnValue(chain([]));
    const isValid = await revalidateSources(user, [source], false);
    expect(isValid).toBe(true);
  });

  // ── Post-Fix Review R3 ────────────────────────────────────────────────────
  it("R3: real SQL versionStatus ACTIVE is not confused with processingStatus and allows eligible V2 source", async () => {
    // A real SQL row has status: ACTIVE, versionStatus: ACTIVE, processingStatus: INDEX_READY
    const realSqlSource: Source = {
      ...source,
      status: "ACTIVE",
      versionStatus: "ACTIVE",
      processingStatus: "INDEX_READY"
    };

    const permissivePolicy: DocumentAccessPolicyV2 = {
      ...policy,
      requiredRestrictedGroupCodes: [],
      allowedOrgUnitIds: ["org-b"] // user is in org-b
    };

    const options = {
      policyMap: new Map([[docId, permissivePolicy]]),
      principalV2: principal,
      orgContext: context
    };

    const authResult = await authorizeCandidates([realSqlSource], user, options);
    expect(authResult.authorized).toHaveLength(1);
    expect(authResult.authorized[0].id).toBe(source.id);
  });

  // ── Post-Fix Review R4 ────────────────────────────────────────────────────
  it("R4: RESOURCE_ACCESS mode permits admin/manager to manage DRAFT and EXPIRED documents, while RETRIEVAL mode strictly enforces ACTIVE", async () => {
    const admin: AuthenticatedUser = {
      ...user,
      roles: ["ADMIN"]
    };
    const adminPrincipal: UserAccessPrincipalV2 = {
      ...principal,
      effectiveClearance: "RESTRICTED",
      restrictedGroupCodes: ["AUDIT_ONLY"]
    };

    const draftDoc = {
      id: docId,
      classification: "INTERNAL",
      ownerDepartmentId: user.departmentIds[0],
      ownerId: "other",
      status: "DRAFT",
      effectiveAt: null,
      expiresAt: null
    };

    const expiredDoc = {
      ...draftDoc,
      status: "EXPIRED"
    };

    const cache = {
      policyMap: new Map([[docId, policy]]),
      principal: adminPrincipal,
      context
    };

    // 1. In RESOURCE_ACCESS mode (Document Management, activation, view details):
    // Admin with proper clearance & permissions is ALLOWED to manage DRAFT and EXPIRED documents!
    expect(await isDocumentAuthorized(admin, draftDoc, [], cache)).toBe(true);
    expect(await isDocumentAuthorized(admin, expiredDoc, [], cache)).toBe(true);

    // 2. In RETRIEVAL mode (RAG Answer Generation):
    // DRAFT and EXPIRED documents are strictly DENIED!
    const draftLifecycle: DocumentLifecycleSnapshot = {
      ...lifecycle,
      status: "DRAFT"
    };
    const expiredLifecycle: DocumentLifecycleSnapshot = {
      ...lifecycle,
      status: "EXPIRED"
    };
    expect(evaluateAuthorizationV2(adminPrincipal, draftLifecycle, policy, context).decision).toBe("DENY");
    expect(evaluateAuthorizationV2(adminPrincipal, expiredLifecycle, policy, context).decision).toBe("DENY");
  });

  // ── Post-Fix Review R5 ────────────────────────────────────────────────────
  it("R5: production session validation strictly rejects token when DATABASE_URL is missing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ENABLE_DEMO_AUTH", "false");
    vi.stubEnv("DATABASE_URL", "");

    const result = await validateSessionUser(user);
    expect(result).toBeNull();
    expect(state.select).not.toHaveBeenCalled();

    // revokeUserSessions in production must throw if DATABASE_URL is missing
    await expect(revokeUserSessions(user.id)).rejects.toThrow("DATABASE_URL is required");
  });

  // ── Residual Defect N1 (Fail-Closed V1 ACL Loading) ────────────────────────
  describe("Residual Defect N1: Fail-Closed ACL Loading for Non-V2 Documents", () => {
    it("N1.1: ACL read failure strictly denies V1 source with reason ACL_LOAD_ERROR and never falls back to department", async () => {
      vi.stubEnv("DATABASE_URL", "postgresql://synthetic:synthetic@localhost:5432/not-used");
      vi.spyOn(console, "error").mockImplementation(() => {});

      const v1Source: Source = {
        ...source,
        ownerId: "other-user",
        departmentId: user.departmentIds[0] // user matches department
      };

      const options = {
        policyMap: new Map(), // No V2 policy
        principalV2: principal,
        orgContext: context
      };

      // When DB select for ACL throws an unexpected system error:
      state.select.mockImplementation(() => {
        throw new Error("synthetic ACL read failure");
      });

      const result = await authorizeCandidates([v1Source], user, options);

      // Must fail closed! Never grant departmental access when ACL state is unconfirmed!
      expect(result.authorized).toHaveLength(0);
      expect(result.denied).toHaveLength(1);
      expect(result.denied[0].sourceId).toBe(v1Source.id);
      expect(result.denied[0].engine).toBe("v1");
      expect(result.denied[0].reason).toBe("ACL_LOAD_ERROR");
    });

    it("N1.2: Explicit DENY in ACL strictly blocks V1 source even when user belongs to owner department", async () => {
      const v1Source: Source = {
        ...source,
        ownerId: "other-user",
        departmentId: user.departmentIds[0] // user matches department
      };

      const options = {
        policyMap: new Map(), // No V2 policy
        principalV2: principal,
        orgContext: context,
        aclMap: new Map([
          [
            docId,
            [
              {
                documentId: docId,
                effect: "DENY" as const,
                userId: user.id,
                departmentId: null,
                roleCode: null
              }
            ]
          ]
        ])
      };

      const result = await authorizeCandidates([v1Source], user, options);

      expect(result.authorized).toHaveLength(0);
      expect(result.denied).toHaveLength(1);
      expect(result.denied[0].engine).toBe("v1");
      expect(result.denied[0].reason).toBe("V1_DENIED");
    });

    it("N1.3: Explicit ALLOW in ACL grants access to V1 source even when user is outside owner department", async () => {
      const v1SourceOutsideDept: Source = {
        ...source,
        ownerId: "other-user",
        departmentId: "99999999-9999-4999-8999-999999999999" // different department
      };

      const options = {
        policyMap: new Map(),
        principalV2: principal,
        orgContext: context,
        aclMap: new Map([
          [
            docId,
            [
              {
                documentId: docId,
                effect: "ALLOW" as const,
                userId: user.id,
                departmentId: null,
                roleCode: null
              }
            ]
          ]
        ])
      };

      const result = await authorizeCandidates([v1SourceOutsideDept], user, options);

      expect(result.authorized).toHaveLength(1);
      expect(result.authorized[0].id).toBe(v1SourceOutsideDept.id);
      expect(result.denied).toHaveLength(0);
    });

    it("N1.4: Department ownership grants access to V1 source when ACL is confirmed empty", async () => {
      const v1Source: Source = {
        ...source,
        ownerId: "other-user",
        departmentId: user.departmentIds[0] // matching department
      };

      const options = {
        policyMap: new Map(), // confirmed no V2 policy
        principalV2: principal,
        orgContext: context,
        aclMap: new Map([[docId, []]]) // confirmed empty ACL (no DENY exists)
      };

      const result = await authorizeCandidates([v1Source], user, options);

      expect(result.authorized).toHaveLength(1);
      expect(result.authorized[0].id).toBe(v1Source.id);
      expect(result.denied).toHaveLength(0);
    });

    it("N1.5: Right revocation between discovery and revalidation causes revalidateSources to fail closed", async () => {
      vi.stubEnv("DATABASE_URL", "postgresql://synthetic:synthetic@localhost:5432/not-used");
      vi.spyOn(console, "error").mockImplementation(() => {});

      const v1Source: Source = {
        ...source,
        ownerId: "other-user",
        departmentId: user.departmentIds[0]
      };

      // Mock DB chunk returning the source row during revalidation
      state.execute.mockResolvedValue([v1Source]);

      const spyPolicies = vi.spyOn(policyLoader, "loadDocumentAccessPolicies").mockResolvedValue(new Map());
      const spyPrincipal = vi.spyOn(policyLoader, "loadUserAccessPrincipalV2").mockResolvedValue(principal);
      const spyContext = vi.spyOn(policyLoader, "loadAuthorizationContext").mockResolvedValue(context);

      // 1. Initial revalidation succeeds when ACL has no DENY
      state.select.mockReturnValueOnce(chain([])); // ACL query -> empty (no DENY)

      const initialValid = await revalidateSources(user, [v1Source], false);
      expect(initialValid).toBe(true);

      // 2. Permission revoked between discovery and revalidation: an explicit DENY is added to ACL
      state.select.mockReturnValueOnce(
        chain([
          {
            documentId: docId,
            effect: "DENY",
            userId: user.id,
            departmentId: null,
            roleCode: null
          }
        ])
      ); // ACL query -> explicit DENY!

      const postRevocation = await revalidateSources(user, [v1Source], false);
      // Must return false because user's permission was revoked post-discovery!
      expect(postRevocation).toBe(false);

      // 3. System failure during revalidation ACL load also fails closed
      state.select.mockImplementationOnce(() => {
        throw new Error("DB connection dropped during ACL load");
      });

      const onAclLoadError = await revalidateSources(user, [v1Source], false);
      expect(onAclLoadError).toBe(false);

      spyPolicies.mockRestore();
      spyPrincipal.mockRestore();
      spyContext.mockRestore();
    });

    it("N1.6: V2 documents are evaluated under V2 policy and NOT denied by V1 ACL read failure", async () => {
      vi.stubEnv("DATABASE_URL", "postgresql://synthetic:synthetic@localhost:5432/not-used");
      vi.spyOn(console, "error").mockImplementation(() => {});

      const v2DocId = "70000000-0000-4000-8000-000000000001";
      const v2Source: Source = {
        ...source,
        id: "source-v2",
        documentId: v2DocId,
        classification: "INTERNAL"
      };

      const v1Source: Source = {
        ...source,
        id: "source-v1",
        documentId: docId,
        departmentId: user.departmentIds[0]
      };

      const v2Policy: DocumentAccessPolicyV2 = {
        ...policy,
        policyId: "v2-policy-id",
        documentId: v2DocId,
        requiredRestrictedGroupCodes: [],
        allowedOrgUnitIds: ["org-b"] // user is in org-b
      };

      // policyMap has V2 policy for v2DocId, but NOT for v1Source docId
      const options = {
        policyMap: new Map([[v2DocId, v2Policy]]),
        principalV2: principal,
        orgContext: context
      };

      // DB select throws when loading ACL for non-V2 documents
      state.select.mockImplementation(() => {
        throw new Error("synthetic ACL read failure");
      });

      const result = await authorizeCandidates([v2Source, v1Source], user, options);

      // V2 document evaluated cleanly under V2 engine and ALLOWED!
      expect(result.authorized.map((s) => s.id)).toEqual([v2Source.id]);

      // V1 document failed closed with ACL_LOAD_ERROR
      expect(result.denied).toHaveLength(1);
      expect(result.denied[0].sourceId).toBe(v1Source.id);
      expect(result.denied[0].engine).toBe("v1");
      expect(result.denied[0].reason).toBe("ACL_LOAD_ERROR");
    });
  });
});
