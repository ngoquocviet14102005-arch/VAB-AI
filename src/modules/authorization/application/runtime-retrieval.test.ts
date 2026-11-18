// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import type { Source } from "@/modules/rag/application/answer";
import { retrieve } from "@/modules/rag/application/retrieval";
import type { RerankerAdapter, RerankerOutput } from "@/modules/rag/infrastructure/bge-reranker";
import type {
  DocumentAccessPolicyV2,
  OrgUnitNode,
  UserAccessPrincipalV2
} from "@/modules/authorization/domain/types";
import {
  resolveAndEvaluate,
  authorizeCandidates
} from "@/modules/authorization/application/compatibility-adapter";
import type { AuthorizationContext } from "@/modules/authorization/domain/engine-v2";

// ─── Test Fixtures ────────────────────────────────────────────────────────────

const testUser: AuthenticatedUser = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "specialist@vab.demo",
  firstName: "Linh",
  lastName: "Trần",
  roles: ["EMPLOYEE"],
  departmentIds: ["10000000-0000-4000-8000-000000000001"],
  departmentCodes: ["OPERATIONS"]
};

const testPrincipalV2: UserAccessPrincipalV2 = {
  userId: testUser.id,
  orgAssignments: [
    {
      orgUnitId: "20000000-0000-4000-8000-000000000001",
      positionCode: "SPECIALIST",
      clearance: "INTERNAL",
      accessScope: "ORG_UNIT",
      isPrimary: true
    }
  ],
  functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
  restrictedGroupCodes: [],
  effectiveClearance: "INTERNAL",
  engineVersion: "v2"
};

const orgTree: OrgUnitNode[] = [
  {
    id: "20000000-0000-4000-8000-000000000000",
    code: "BANK",
    type: "BANK",
    parentId: null,
    level: 0,
    active: true
  },
  {
    id: "20000000-0000-4000-8000-000000000001",
    code: "RETAIL_DEPT",
    type: "DEPARTMENT",
    parentId: "20000000-0000-4000-8000-000000000000",
    level: 1,
    active: true
  }
];

const orgContext: AuthorizationContext = { allOrgUnits: orgTree };

function makeCandidate(
  id: string,
  docId: string,
  content: string,
  overrides?: Partial<Source>
): Source {
  return {
    id,
    documentId: docId,
    documentVersionId: `ver-${docId}`,
    title: `Document ${docId}`,
    version: 1,
    content,
    classification: "INTERNAL",
    documentType: "SOP",
    effectiveAt: null,
    pageNumber: 1,
    sheetName: null,
    section: "1.0",
    heading: "Section 1",
    externalAllowed: true,
    score: 0.85,
    status: "ACTIVE",
    versionStatus: "INDEX_READY",
    departmentId: "10000000-0000-4000-8000-000000000001",
    ...overrides
  };
}

// 4 Document Candidates:
// 1. Legacy V1 Allowed: matching dept, no V2 policy
const chunkV1Allowed = makeCandidate(
  "chunk-v1-allowed",
  "doc-v1-allowed",
  "Approved legacy operational guidance for customer verification."
);

// 2. V2 Allowed: has V2 policy matching user org unit and position
const chunkV2Allowed = makeCandidate(
  "chunk-v2-allowed",
  "doc-v2-allowed",
  "Approved enterprise policy for credit file assembly."
);

const policyV2Allowed: DocumentAccessPolicyV2 = {
  policyId: "pol-v2-allowed",
  documentId: "doc-v2-allowed",
  ownerOrgUnitId: "20000000-0000-4000-8000-000000000001",
  minimumClearance: "INTERNAL",
  includeDescendants: false,
  allowedOrgUnitIds: ["20000000-0000-4000-8000-000000000001"],
  deniedOrgUnitIds: [],
  allowedPositionCodes: ["SPECIALIST"],
  allowedFunctionalRoleCodes: ["RELATIONSHIP_MANAGER"],
  requiredRestrictedGroupCodes: [],
  explicitUserGrants: [],
  explicitUserDenies: []
};

// 3. V2 Denied: requires BOARD_RESTRICTED restricted group (user lacks this group)
const chunkV2Denied = makeCandidate(
  "chunk-v2-denied",
  "doc-v2-denied",
  "CONFIDENTIAL_BOARD_SECRET_RESTRICTED_DATA_88776655: M&A strategy details.",
  { classification: "INTERNAL" }
);

const policyV2Denied: DocumentAccessPolicyV2 = {
  policyId: "pol-v2-denied",
  documentId: "doc-v2-denied",
  ownerOrgUnitId: "20000000-0000-4000-8000-000000000001",
  minimumClearance: "INTERNAL",
  includeDescendants: false,
  allowedOrgUnitIds: [],
  deniedOrgUnitIds: [],
  allowedPositionCodes: [],
  allowedFunctionalRoleCodes: [],
  requiredRestrictedGroupCodes: ["BOARD_RESTRICTED"], // NOT held by test user
  explicitUserGrants: [],
  explicitUserDenies: []
};

// 4. Legacy V1 Denied: wrong department, no permissions (Phase 4 isolation)
const chunkV1Denied = makeCandidate(
  "chunk-v1-denied",
  "doc-v1-denied",
  "Restricted internal audit legacy findings.",
  { departmentId: "99999999-9999-4000-8000-000000000099" } // non-matching department
);

const policyMap = new Map<string, DocumentAccessPolicyV2 | "INVALID">([
  ["doc-v2-allowed", policyV2Allowed],
  ["doc-v2-denied", policyV2Denied]
]);

// ─── Test Suites ──────────────────────────────────────────────────────────────

describe("Phase 5A Runtime Retrieval Integration", () => {
  // This suite uses in-memory fixtures (non-UUID ids). With a real DATABASE_URL the fail-closed V1 ACL
  // loader would query the database for those ids, error, and (correctly) deny everything, so isolate it.
  beforeAll(() => {
    vi.stubEnv("DATABASE_URL", "");
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  // ─── A. Real Mixed V1/V2 Retrieval Path ─────────────────────────────────────
  it("A. filters mixed candidate discovery correctly (allowed V1 + allowed V2 pass; denied V1 + denied V2 are blocked)", async () => {
    const rawCandidates = [chunkV1Allowed, chunkV2Allowed, chunkV2Denied, chunkV1Denied];

    const result = await retrieve(testUser, "guidance for verification and credit assembly", {
      candidates: rawCandidates,
      authorizationOptions: {
        principalV2: testPrincipalV2,
        policyMap,
        orgContext
      }
    });

    const returnedIds = result.sources.map((s) => s.id);

    // Allowed documents are present
    expect(returnedIds).toContain("chunk-v1-allowed");
    expect(returnedIds).toContain("chunk-v2-allowed");

    // Denied documents are ABSENT
    expect(returnedIds).not.toContain("chunk-v2-denied");
    expect(returnedIds).not.toContain("chunk-v1-denied");

    expect(result.sources).toHaveLength(2);
  });

  // ─── B. Mandatory Reranker-Input Boundary Proof ─────────────────────────────
  it("B. MANDATORY PROOF: reranker adapter boundary receives ZERO unauthorized chunks", async () => {
    const rawCandidates = [chunkV1Allowed, chunkV2Allowed, chunkV2Denied, chunkV1Denied];
    const candidateIdsReceivedByReranker: string[] = [];

    const mockReranker: RerankerAdapter = {
      engineName: "bge-reranker-v2-m3",
      rerank: vi.fn().mockImplementation(async (_query: string, sources: Source[]) => {
        candidateIdsReceivedByReranker.push(...sources.map((s) => s.id));
        return {
          rerankerEngine: "bge-reranker-v2-m3",
          modelName: "BAAI/bge-reranker-v2-m3",
          fallbackUsed: false,
          results: sources.map((s, idx) => ({
            id: s.id,
            originalRank: idx + 1,
            originalScore: s.score,
            rerankerScore: 0.99 - idx * 0.1,
            finalRank: idx + 1
          })),
          latencyMs: 15,
          candidateCount: sources.length,
          finalTopK: sources.length,
          rankedSources: sources
        } satisfies RerankerOutput;
      })
    };

    await retrieve(testUser, "verify and assemble", {
      candidates: rawCandidates,
      reranker: mockReranker,
      authorizationOptions: {
        principalV2: testPrincipalV2,
        policyMap,
        orgContext
      }
    });

    // Hard Gate: Exact candidate IDs received by the reranker adapter
    expect(candidateIdsReceivedByReranker).toHaveLength(2);
    expect(candidateIdsReceivedByReranker).toContain("chunk-v1-allowed");
    expect(candidateIdsReceivedByReranker).toContain("chunk-v2-allowed");

    // Hard Gate: unauthorized V2 chunk is ABSENT from reranker input
    expect(candidateIdsReceivedByReranker).not.toContain("chunk-v2-denied");

    // Hard Gate: unauthorized V1 chunk is ABSENT from reranker input
    expect(candidateIdsReceivedByReranker).not.toContain("chunk-v1-denied");
  });

  // ─── C. External Provider Boundary Proof ────────────────────────────────────
  it("C. MANDATORY PROOF: denied V2 sensitive content never reaches provider context", async () => {
    const rawCandidates = [chunkV1Allowed, chunkV2Allowed, chunkV2Denied, chunkV1Denied];

    const result = await retrieve(testUser, "M&A board strategy", {
      candidates: rawCandidates,
      authorizationOptions: {
        principalV2: testPrincipalV2,
        policyMap,
        orgContext
      }
    });

    // Content of chunk-v2-denied MUST NOT be present in any returned source
    const combinedRetrievedText = result.sources.map((s) => s.content).join(" ");
    expect(combinedRetrievedText).not.toContain(
      "CONFIDENTIAL_BOARD_SECRET_RESTRICTED_DATA_88776655"
    );
    expect(combinedRetrievedText).not.toContain("M&A strategy");
  });

  // ─── D. Engine Routing Diagnostics ──────────────────────────────────────────
  it("D. exposes correct authorizationEngine tag without leaking internal policy secrets", async () => {
    const rawCandidates = [chunkV1Allowed, chunkV2Allowed];

    const result = await retrieve(testUser, "verification and credit", {
      candidates: rawCandidates,
      authorizationOptions: {
        principalV2: testPrincipalV2,
        policyMap,
        orgContext
      }
    });

    const v1Source = result.sources.find((s) => s.id === "chunk-v1-allowed");
    const v2Source = result.sources.find((s) => s.id === "chunk-v2-allowed");

    expect(v1Source?.authorizationEngine).toBe("v1");
    expect(v2Source?.authorizationEngine).toBe("v2");

    // User-facing label must NOT expose ACL details or internal reason codes
    expect(v1Source?.label).not.toContain("REASON_CODE");
    expect(v2Source?.label).not.toContain("REASON_CODE");
    expect(v2Source?.label).not.toContain("POL_");
  });

  // ─── E. Invalid V2 Policy Safety (Fail-Closed) ──────────────────────────────
  it("E. fails closed (DENY) when V2 policy is invalid or unparseable — never widens to V1", async () => {
    const chunkInvalidV2 = makeCandidate(
      "chunk-invalid-v2",
      "doc-invalid-v2",
      "Corrupt policy document."
    );

    const corruptPolicyMap = new Map<string, DocumentAccessPolicyV2 | "INVALID">([
      ["doc-invalid-v2", "INVALID"]
    ]);

    // Test directly via resolveAndEvaluate
    const evalResult = resolveAndEvaluate({
      user: testUser,
      v1Resource: {
        classification: "INTERNAL",
        ownerDepartmentId: "10000000-0000-4000-8000-000000000001", // would PASS V1!
        permissions: []
      },
      hasV2Policy: true,
      v2Policy: "INVALID"
    });

    expect(evalResult.allowed).toBe(false);
    expect(evalResult.authorizationEngine).toBe("v2");
    expect(evalResult.v2Result?.decision).toBe("DENY");

    // Test in candidate discovery pipeline
    const { authorized, denied } = await authorizeCandidates([chunkInvalidV2], testUser, {
      policyMap: corruptPolicyMap,
      principalV2: testPrincipalV2,
      orgContext
    });

    expect(authorized).toHaveLength(0);
    expect(denied).toHaveLength(1);
    expect(denied[0].engine).toBe("v2");
  });
});
