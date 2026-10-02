// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import type { Source } from "@/modules/rag/application/answer";
import { retrieve } from "@/modules/rag/application/retrieval";
import type { RerankerAdapter, RerankerOutput } from "@/modules/rag/infrastructure/bge-reranker";
import type { DocumentAccessPolicyV2 } from "@/modules/authorization/domain/types";
import type { AuthorizationContext } from "@/modules/authorization/domain/engine-v2";
import {
  ALL_SEEDED_ORG_UNITS,
  KHDN_DEMO_USERS,
  KHDN_DOCUMENT_FIXTURES,
  buildPrincipalFromDemoUser
} from "@/modules/authorization/infrastructure/seed-data";

// ─── Test Principals & Users ──────────────────────────────────────────────────

// 1. Synthetic KHDN Relationship Manager (RM)
const rmUser = KHDN_DEMO_USERS[2]; // rm.khdn@demo.local, Nhóm QHKH SME, RM role, INTERNAL
const rmPrincipalV2 = buildPrincipalFromDemoUser(rmUser);
const rmAuthUser: AuthenticatedUser = {
  id: rmUser.id,
  email: rmUser.email,
  firstName: rmUser.firstName,
  lastName: rmUser.lastName,
  roles: ["EMPLOYEE"],
  departmentIds: [rmUser.orgUnitId],
  departmentCodes: ["KHDN_NHOM_QHKH"]
};

// 2. Synthetic Unrelated Retail Specialist (KHCN)
const retailUser = KHDN_DEMO_USERS[7]; // retail.staff@demo.local, Khối KHCN
const retailPrincipalV2 = buildPrincipalFromDemoUser(retailUser);
const retailAuthUser: AuthenticatedUser = {
  id: retailUser.id,
  email: retailUser.email,
  firstName: retailUser.firstName,
  lastName: retailUser.lastName,
  roles: ["EMPLOYEE"],
  departmentIds: [retailUser.orgUnitId],
  departmentCodes: ["KHOI_KHCN"]
};

// Org Context with all 32 Phase 5B org nodes (26 skeleton + 6 pilot)
const orgContext: AuthorizationContext = { allOrgUnits: ALL_SEEDED_ORG_UNITS };

// ─── Candidate Chunk Helper ───────────────────────────────────────────────────

function createChunk(
  id: string,
  docId: string,
  title: string,
  content: string,
  classification: "INTERNAL" | "CONFIDENTIAL" | "RESTRICTED",
  departmentId: string | null = null,
  overrides?: Partial<Source>
): Source {
  return {
    id,
    documentId: docId,
    documentVersionId: `ver-${docId}`,
    title,
    version: 1,
    content,
    classification,
    documentType: "PROCEDURE",
    effectiveAt: null,
    pageNumber: 1,
    sheetName: null,
    section: "1.0",
    heading: "Section 1",
    externalAllowed: true,
    score: 0.88,
    status: "ACTIVE",
    versionStatus: "INDEX_READY",
    departmentId,
    ...overrides
  };
}

// ─── Synthetic Test Corpus (5 Distinct Categories) ────────────────────────────

// 1. Allowed KHDN V2: Sổ tay nghiệp vụ QHKH SME (docB)
// Allowed for RM user (in Nhóm QHKH, child of Phòng SME, has RM role, INTERNAL clearance)
const docBFixture = KHDN_DOCUMENT_FIXTURES[1];
const chunkAllowedKhdnV2 = createChunk(
  "chunk-khdn-v2-allowed",
  docBFixture.docId,
  docBFixture.title,
  "Nội dung sổ tay nghiệp vụ quan hệ khách hàng doanh nghiệp SME: hướng dẫn quản lý danh mục và chỉ tiêu tín dụng.",
  "INTERNAL",
  "20000000-0000-4000-9000-000000000100" // Phòng KHDN SME (Parent unit - V1 mismatch with user's sub-unit)
);

// 2. Denied KHDN V2: Phương án tái cấu trúc hạn mức tín dụng đặc biệt (docE)
// Denied for RM user (requires RESTRICTED clearance and DIVISION_HEAD position)
const docEFixture = KHDN_DOCUMENT_FIXTURES[4];
const chunkDeniedKhdnV2 = createChunk(
  "chunk-khdn-v2-denied",
  docEFixture.docId,
  docEFixture.title,
  "CONFIDENTIAL_RESTRUCTURING_DATA: Tài liệu tuyệt mật về phương án cơ cấu nợ lớn của KHDN.",
  "RESTRICTED",
  "10000000-0000-4000-9000-000000000040" // Khối KHDN
);

// 3. Denied HR V2: Hồ sơ đánh giá nhân sự cấp cao (docF)
// Denied for RM user (requires HR_SENSITIVE restricted group and RESTRICTED clearance)
const docFFixture = KHDN_DOCUMENT_FIXTURES[5];
const chunkDeniedHrV2 = createChunk(
  "chunk-hr-v2-denied",
  docFFixture.docId,
  docFFixture.title,
  "HR_SECRET_SALARY_EXECUTIVE_COMPENSATION: Bảng lương và đánh giá hiệu suất nhân sự cấp cao.",
  "RESTRICTED",
  "10000000-0000-4000-9000-000000000046" // Khối QT NNL
);

// 4. Legacy V1 Allowed Source: Legacy Operations Procedure
// Allowed for RM user under legacy rules (matches user's department, INTERNAL clearance, no V2 policy)
const chunkAllowedLegacyV1 = createChunk(
  "chunk-legacy-v1-allowed",
  "00000000-0000-4000-8000-000000000010",
  "Quy trình vận hành quầy giao dịch và tiếp nhận hồ sơ",
  "Hướng dẫn nghiệp vụ tiếp nhận và kiểm tra hồ sơ khách hàng tại điểm giao dịch.",
  "INTERNAL",
  rmUser.orgUnitId // Exact match with user's department
);

// 5. Legacy V1 Denied Source: Legacy Branch Operations
// Denied for RM user under legacy rules (unrelated department, no V2 policy)
const chunkDeniedLegacyV1 = createChunk(
  "chunk-legacy-v1-denied",
  "00000000-0000-4000-8000-000000000099",
  "Quy định kiểm soát vận hành nội bộ chi nhánh miền Nam",
  "UNAUTHORIZED_BRANCH_DATA: Quy định riêng của chi nhánh miền Nam không được phân quyền.",
  "INTERNAL",
  "99999999-9999-4000-8000-000000000099" // Unrelated department
);

// Policy Map for V2 Documents
const testPolicyMap = new Map<string, DocumentAccessPolicyV2 | "INVALID">([
  [docBFixture.docId, docBFixture.policy],
  [docEFixture.docId, docEFixture.policy],
  [docFFixture.docId, docFFixture.policy]
]);

// ─── Test Suite: Retrieval Scope V2 & BGE Zero-Leak Audit ─────────────────────

describe("Phase 5B Retrieval Scope V2 & BGE Authorization Gate", () => {
  // ─── Test 1: Candidate Discovery & Routing ───────────────────────────────────
  it("proves V2-allowed candidate is discoverable even when legacy V1 department differs, while V2-denied and V1-denied are blocked", async () => {
    // Note: chunkAllowedKhdnV2 has departmentId: Phòng KHDN SME.
    // rmAuthUser has departmentId: Nhóm QHKH SME (child unit).
    // Under strict legacy V1 equality (departmentId === user.departmentId), this would be denied.
    // Under V2 hierarchy evaluation, includeDescendants=true allows the RM user.
    const allCandidates = [
      chunkAllowedKhdnV2,
      chunkDeniedKhdnV2,
      chunkDeniedHrV2,
      chunkAllowedLegacyV1,
      chunkDeniedLegacyV1
    ];

    const result = await retrieve(rmAuthUser, "hướng dẫn quan hệ khách hàng và tiếp nhận hồ sơ", {
      candidates: allCandidates,
      authorizationOptions: {
        principalV2: rmPrincipalV2,
        policyMap: testPolicyMap,
        orgContext
      }
    });

    const returnedIds = result.sources.map((s) => s.id);

    // 1. V2-allowed candidate reaches authorized result
    expect(returnedIds).toContain("chunk-khdn-v2-allowed");
    const v2Source = result.sources.find((s) => s.id === "chunk-khdn-v2-allowed");
    expect(v2Source?.authorizationEngine).toBe("v2");

    // 2. Legacy V1-allowed candidate reaches authorized result
    expect(returnedIds).toContain("chunk-legacy-v1-allowed");
    const v1Source = result.sources.find((s) => s.id === "chunk-legacy-v1-allowed");
    expect(v1Source?.authorizationEngine).toBe("v1");

    // 3. V2-denied candidates are completely excluded
    expect(returnedIds).not.toContain("chunk-khdn-v2-denied");
    expect(returnedIds).not.toContain("chunk-hr-v2-denied");

    // 4. Legacy V1-denied candidate remains denied
    expect(returnedIds).not.toContain("chunk-legacy-v1-denied");

    // Total authorized sources exactly 2
    expect(result.sources).toHaveLength(2);
  });

  // ─── Test 2: BGE Reranker Zero-Leak Hard Gate ────────────────────────────────
  it("HARD GATE: BGE reranker receives ZERO unauthorized chunks (unauthorized chunks reaching BGE = 0)", async () => {
    const allCandidates = [
      chunkAllowedKhdnV2,
      chunkDeniedKhdnV2,
      chunkDeniedHrV2,
      chunkAllowedLegacyV1,
      chunkDeniedLegacyV1
    ];

    const rerankerReceivedChunks: Source[] = [];

    const spyReranker: RerankerAdapter = {
      engineName: "bge-reranker-v2-m3",
      rerank: vi.fn().mockImplementation(async (_query: string, sources: Source[]) => {
        rerankerReceivedChunks.push(...sources);
        return {
          rerankerEngine: "bge-reranker-v2-m3",
          modelName: "BAAI/bge-reranker-v2-m3",
          fallbackUsed: false,
          results: sources.map((s, idx) => ({
            id: s.id,
            originalRank: idx + 1,
            originalScore: s.score,
            rerankerScore: 0.95 - idx * 0.05,
            finalRank: idx + 1
          })),
          latencyMs: 12,
          candidateCount: sources.length,
          finalTopK: sources.length,
          rankedSources: sources
        } satisfies RerankerOutput;
      })
    };

    await retrieve(rmAuthUser, "hướng dẫn nghiệp vụ", {
      candidates: allCandidates,
      reranker: spyReranker,
      authorizationOptions: {
        principalV2: rmPrincipalV2,
        policyMap: testPolicyMap,
        orgContext
      }
    });

    const receivedIds = rerankerReceivedChunks.map((c) => c.id);

    // Hard Gate Metric 1: Unauthorized chunks reaching BGE MUST BE ZERO
    const unauthorizedChunksReachedBge = rerankerReceivedChunks.filter(
      (c) =>
        c.id === "chunk-khdn-v2-denied" ||
        c.id === "chunk-hr-v2-denied" ||
        c.id === "chunk-legacy-v1-denied"
    );
    expect(unauthorizedChunksReachedBge).toHaveLength(0);

    // Hard Gate Metric 2: Reranker receives only authorized chunks
    expect(receivedIds).toEqual(["chunk-khdn-v2-allowed", "chunk-legacy-v1-allowed"]);

    // Verify spy was called exactly once with authorized chunks
    expect(spyReranker.rerank).toHaveBeenCalledTimes(1);
  });

  // ─── Test 3: Provider / Grounding Context Zero-Leak Hard Gate ────────────────
  it("HARD GATE: Provider context contains ZERO unauthorized content (unauthorized content reaching provider = 0)", async () => {
    const allCandidates = [
      chunkAllowedKhdnV2,
      chunkDeniedKhdnV2,
      chunkDeniedHrV2,
      chunkAllowedLegacyV1,
      chunkDeniedLegacyV1
    ];

    const result = await retrieve(rmAuthUser, "hướng dẫn quan hệ khách hàng", {
      candidates: allCandidates,
      authorizationOptions: {
        principalV2: rmPrincipalV2,
        policyMap: testPolicyMap,
        orgContext
      }
    });

    // Simulate formatting retrieval sources into provider LLM prompt
    const providerPromptContext = result.sources
      .map((s) => `[Source ${s.id}]: ${s.content}`)
      .join("\n\n");

    // Hard Gate Metric: Sensitive tokens from unauthorized documents MUST NOT be present
    expect(providerPromptContext).not.toContain("CONFIDENTIAL_RESTRUCTURING_DATA");
    expect(providerPromptContext).not.toContain("HR_SECRET_SALARY_EXECUTIVE_COMPENSATION");
    expect(providerPromptContext).not.toContain("UNAUTHORIZED_BRANCH_DATA");

    // Permitted content IS present
    expect(providerPromptContext).toContain("Nội dung sổ tay nghiệp vụ quan hệ khách hàng");
    expect(providerPromptContext).toContain("Hướng dẫn nghiệp vụ tiếp nhận và kiểm tra hồ sơ");
  });

  // ─── Test 4: Unrelated User Isolation ────────────────────────────────────────
  it("proves unrelated retail user cannot access KHDN V2 documents or unauthorized legacy documents", async () => {
    const allCandidates = [
      chunkAllowedKhdnV2,
      chunkDeniedKhdnV2,
      chunkDeniedHrV2,
      chunkAllowedLegacyV1,
      chunkDeniedLegacyV1
    ];

    const result = await retrieve(retailAuthUser, "hướng dẫn nghiệp vụ", {
      candidates: allCandidates,
      authorizationOptions: {
        principalV2: retailPrincipalV2,
        policyMap: testPolicyMap,
        orgContext
      }
    });

    // Retail user belongs to Khối KHCN, not KHDN. All KHDN documents and legacy RM documents are denied.
    expect(result.sources).toHaveLength(0);
  });

  // ─── Test 5: Metadata & Citation Integrity ───────────────────────────────────
  it("proves adding V2 policy preserves chunk metadata, citations, and provenance for downstream reranker/LLM", async () => {
    const allCandidates = [chunkAllowedKhdnV2];

    const result = await retrieve(rmAuthUser, "sổ tay nghiệp vụ SME", {
      candidates: allCandidates,
      authorizationOptions: {
        principalV2: rmPrincipalV2,
        policyMap: testPolicyMap,
        orgContext
      }
    });

    expect(result.sources).toHaveLength(1);
    const source = result.sources[0];

    // Verification of metadata provenance
    expect(source.id).toBe("chunk-khdn-v2-allowed");
    expect(source.documentId).toBe(docBFixture.docId);
    expect(source.documentVersionId).toBe(`ver-${docBFixture.docId}`);
    expect(source.title).toBe(docBFixture.title);
    expect(source.version).toBe(1);
    expect(source.classification).toBe("INTERNAL");
    expect(source.documentType).toBe("PROCEDURE");
    expect(source.pageNumber).toBe(1);
    expect(source.section).toBe("1.0");
    expect(source.heading).toBe("Section 1");
    expect(source.externalAllowed).toBe(true);
    expect(source.authorizationEngine).toBe("v2");
    expect(source.score).toBeGreaterThan(0);
  });
});
