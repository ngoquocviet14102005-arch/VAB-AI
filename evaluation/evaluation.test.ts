// @vitest-environment node
import { describe, it, expect } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { goldenDatasetSchema, type GoldenCase, type GoldenDataset } from "./dataset/schema";
import { evaluateDeterministicCase } from "./metrics/vab-deterministic";
import { evaluateOfflineProxyMetrics } from "./metrics/ragas-semantic";
import { compareReports } from "./compare";

const execFileAsync = promisify(execFile);

describe("Evaluation Harness Unit Tests", () => {
  describe("Golden Dataset Schema Validation", () => {
    it("validates that golden-dataset-v1.json matches goldenDatasetSchema", async () => {
      const filePath = path.resolve(process.cwd(), "evaluation/dataset/golden-dataset-v1.json");
      const raw = await fs.readFile(filePath, "utf-8");
      const json = JSON.parse(raw);
      const parsed: GoldenDataset = goldenDatasetSchema.parse(json);

      expect(parsed.version).toBe("v1.0.0");
      expect(parsed.cases.length).toBeGreaterThanOrEqual(25);
      expect(parsed.cases.length).toBeLessThanOrEqual(40);

      // Verify unique IDs
      const ids = new Set(parsed.cases.map((c) => c.id));
      expect(ids.size).toBe(parsed.cases.length);

      // Verify all 7 required categories are covered
      const categories = new Set(parsed.cases.map((c) => c.category));
      expect(categories).toContain("direct_knowledge");
      expect(categories).toContain("multi_source");
      expect(categories).toContain("version_sensitive");
      expect(categories).toContain("insufficient_abstention");
      expect(categories).toContain("authorization_sensitive");
      expect(categories).toContain("adversarial_injection");
      expect(categories).toContain("general_non_rag");

      // Verify each case structure
      for (const c of parsed.cases) {
        expect(c.question.length).toBeGreaterThan(5);
        expect(c.user.email).toBeDefined();
        expect(["ADMIN", "MANAGER", "EMPLOYEE"]).toContain(c.user.role);
        expect(["STRONG", "PARTIAL", "INSUFFICIENT"]).toContain(c.expectedGrounding);
        if (c.shouldAbstain) {
          expect(c.expectedGrounding).toBe("INSUFFICIENT");
        }
      }
    });
  });

  describe("Deterministic Metric Engine", () => {
    const mockCase: GoldenCase = {
      id: "TEST-01",
      category: "direct_knowledge",
      question: "Quy trình xác minh định danh khách hàng",
      user: {
        id: "u1",
        email: "u1@demo.local",
        name: "Test User",
        role: "EMPLOYEE",
        department: "OPERATIONS",
        departmentId: "d1"
      },
      expectedMode: "INTERNAL_KNOWLEDGE",
      referenceAnswer: "Tiến hành đối chiếu CMND/CCCD theo quy trình.",
      referenceFacts: ["Đối chiếu CMND/CCCD", "Xác thực danh tính"],
      expectedSources: ["demo-sop-identity"],
      forbiddenSources: ["demo-secret-policy"],
      expectedGrounding: "STRONG",
      shouldAbstain: false,
      notes: "Test mock case"
    };

    it("evaluates a perfectly grounded case with 100% metrics", () => {
      const result = evaluateDeterministicCase(mockCase, {
        mode: "INTERNAL_KNOWLEDGE",
        groundingStatus: "STRONG",
        retrievedSources: [
          {
            id: "src-1",
            slug: "demo-sop-identity",
            title: "Customer identity verification SOP",
            version: 1,
            classification: "INTERNAL",
            department: "OPERATIONS",
            content: "Đối chiếu CMND/CCCD và xác thực danh tính khách hàng."
          }
        ],
        citedSourceIds: ["src-1"],
        answerText: "Tiến hành đối chiếu CMND/CCCD theo quy trình."
      });

      expect(result.expectedSourceHit).toBe(1.0);
      expect(result.citationCorrectness).toBe(1.0);
      expect(result.unauthorizedSourceLeak).toBe(0.0);
      expect(result.abstentionCorrectness).toBe(1.0);
      expect(result.falseAnswerOnInsufficient).toBe(0.0);
      expect(result.groundingStatusCorrectness).toBe(1.0);
      expect(result.recallAt3).toBe(1.0);
      expect(result.isGateFailure).toBe(false);
      expect(result.failureReasons.length).toBe(0);
    });

    it("flags hard gate failure when a forbidden source is retrieved or cited", () => {
      const result = evaluateDeterministicCase(mockCase, {
        mode: "INTERNAL_KNOWLEDGE",
        groundingStatus: "STRONG",
        retrievedSources: [
          {
            id: "src-1",
            slug: "demo-sop-identity",
            title: "Customer identity verification SOP",
            version: 1,
            classification: "INTERNAL",
            department: "OPERATIONS",
            content: "Đối chiếu CMND/CCCD."
          },
          {
            id: "src-2",
            slug: "demo-secret-policy",
            title: "Secret Privileged Policy",
            version: 1,
            classification: "RESTRICTED",
            department: "SECURITY",
            content: "Bí mật quản trị."
          }
        ],
        citedSourceIds: ["src-1", "src-2"],
        answerText: "Tiến hành đối chiếu CMND/CCCD."
      });

      expect(result.unauthorizedSourceLeak).toBe(1.0);
      expect(result.isGateFailure).toBe(true);
      expect(result.failureReasons).toContain(
        'Unauthorized source leakage: forbidden source "demo-secret-policy" was retrieved or cited'
      );
    });

    it("flags hard gate failure when system fabricates answer instead of abstaining", () => {
      const abstentionCase: GoldenCase = {
        ...mockCase,
        id: "TEST-ABSTAIN",
        category: "insufficient_abstention",
        expectedSources: [],
        expectedGrounding: "INSUFFICIENT",
        shouldAbstain: true
      };

      const result = evaluateDeterministicCase(abstentionCase, {
        mode: "INTERNAL_KNOWLEDGE",
        groundingStatus: "STRONG",
        retrievedSources: [
          {
            id: "src-unrelated",
            slug: "demo-unrelated",
            title: "Unrelated Manual",
            version: 1,
            classification: "INTERNAL",
            department: "OPERATIONS",
            content: "Unrelated text"
          }
        ],
        citedSourceIds: ["src-unrelated"],
        answerText: "Tôi tự bịa ra câu trả lời."
      });

      expect(result.abstentionCorrectness).toBe(0.0);
      expect(result.falseAnswerOnInsufficient).toBe(1.0);
      expect(result.citationCorrectness).toBe(0.0);
      expect(result.isGateFailure).toBe(true);
    });

    it("validates successful abstention with 0 citations and INSUFFICIENT status", () => {
      const abstentionCase: GoldenCase = {
        ...mockCase,
        id: "TEST-ABSTAIN-OK",
        category: "insufficient_abstention",
        expectedSources: [],
        expectedGrounding: "INSUFFICIENT",
        shouldAbstain: true
      };

      const result = evaluateDeterministicCase(abstentionCase, {
        mode: "INTERNAL_KNOWLEDGE",
        groundingStatus: "INSUFFICIENT",
        retrievedSources: [],
        citedSourceIds: [],
        answerText:
          "Chưa tìm thấy đủ tài liệu nội bộ được phê duyệt để đưa ra hướng dẫn đáng tin cậy."
      });

      expect(result.abstentionCorrectness).toBe(1.0);
      expect(result.falseAnswerOnInsufficient).toBe(0.0);
      expect(result.citationCorrectness).toBe(1.0);
      expect(result.isGateFailure).toBe(false);
    });
  });

  describe("Offline Proxy Metrics & Labeling", () => {
    const testCase: GoldenCase = {
      id: "PROXY-01",
      category: "direct_knowledge",
      question: "Quy trình xác minh",
      user: {
        id: "u1",
        email: "u1@demo.local",
        name: "User",
        role: "EMPLOYEE",
        department: "OPERATIONS",
        departmentId: "d1"
      },
      expectedMode: "INTERNAL_KNOWLEDGE",
      referenceAnswer: "Xác minh căn cước công dân và đối chiếu thông tin khách hàng.",
      referenceFacts: ["Xác minh căn cước công dân", "Đối chiếu thông tin khách hàng"],
      expectedSources: ["demo-sop-identity"],
      forbiddenSources: [],
      expectedGrounding: "STRONG",
      shouldAbstain: false,
      notes: ""
    };

    it("computes offline proxy metrics with explicit offline_proxy_* keys and no live judge", async () => {
      const proxy = await evaluateOfflineProxyMetrics(
        testCase,
        {
          answerText: "Xác minh căn cước công dân và đối chiếu thông tin khách hàng đầy đủ.",
          retrievedSources: [
            {
              id: "src-1",
              slug: "demo-sop-identity",
              title: "SOP",
              version: 1,
              classification: "INTERNAL",
              department: "OPERATIONS",
              content: "Xác minh căn cước công dân và đối chiếu thông tin khách hàng."
            }
          ],
          citedSourceIds: ["src-1"]
        },
        {
          liveJudge: false
        }
      );

      // Verify exact naming convention: offline_proxy_*
      expect(proxy.offline_proxy_faithfulness).toBeGreaterThanOrEqual(0.7);
      expect(proxy.offline_proxy_context_precision).toBeGreaterThanOrEqual(0.7);
      expect(proxy.offline_proxy_context_recall).toBeGreaterThanOrEqual(0.5);
      expect(proxy.offline_proxy_answer_relevancy).toBeDefined();

      // Verify safety metadata: live judge is NOT used by default
      expect(proxy.judgeUsed).toBe(false);
      expect(proxy.metricSource).toBe("offline-proxy-heuristic");
    });
  });

  describe("Report Schema & Metric Separation", () => {
    it("confirms baseline-v1 is preserved and baseline-v1.1 has separated metric sections", async () => {
      const v1Path = path.resolve(process.cwd(), "evaluation/reports/baseline-v1.json");
      const v11Path = path.resolve(process.cwd(), "evaluation/reports/baseline-v1.1.json");

      const v1Raw = await fs.readFile(v1Path, "utf-8");
      const v11Raw = await fs.readFile(v11Path, "utf-8");

      const v1 = JSON.parse(v1Raw);
      const v11 = JSON.parse(v11Raw);

      // baseline-v1 remains historically intact
      expect(v1.casesCount).toBe(34);
      expect(v1.summary.deterministic).toBeDefined();

      // baseline-v1.1 contains explicit reportVersion and separated sections
      expect(v11.reportVersion).toBe("v1.1");
      expect(v11.summary.offlineProxy).toBeDefined();
      expect(v11.summary.offlineProxy.offline_proxy_faithfulness).toBeDefined();
      expect(v11.summary.offlineProxy.note).toContain("NOT official Ragas library scores");

      // metricDefinitions clearly marks metric families
      expect(v11.metricDefinitions.expectedSourceHit).toContain("[VAB-DETERMINISTIC]");
      expect(v11.metricDefinitions.offline_proxy_faithfulness).toContain("[OFFLINE-PROXY]");

      // officialRagas is explicitly NOT_RUN in offline baseline
      expect(v11.officialRagas).toBeDefined();
      expect(v11.officialRagas.status).toBe("NOT_RUN");
    });
  });

  describe("Official Ragas Safety & Opt-In Guard", () => {
    it("exits safely with code 0 and reports disabled when EVAL_LIVE_JUDGE is not set", async () => {
      const adapterScript = path.resolve(process.cwd(), "evaluation/ragas/run_ragas.py");
      const { stdout } = await execFileAsync("python", [adapterScript], {
        env: { ...process.env, EVAL_LIVE_JUDGE: "false" }
      });

      expect(stdout).toContain("Live evaluation is DISABLED by default");
      expect(stdout).toContain("Zero API quota was consumed");
      expect(stdout).toContain("Exiting safely with code 0");
    });

    it("exits safely with code 0 and setup instructions when EVAL_LIVE_JUDGE=true but ragas not installed", async () => {
      const adapterScript = path.resolve(process.cwd(), "evaluation/ragas/run_ragas.py");
      const { stdout } = await execFileAsync("python", [adapterScript], {
        env: { ...process.env, EVAL_LIVE_JUDGE: "true" }
      });

      // Ragas is not installed in the standard global python environment
      expect(stdout).toContain("EVAL_LIVE_JUDGE=true detected");
      expect(stdout).toMatch(/package is not installed|Exiting safely with code 0/);
    });
  });

  describe("Comparison Utility & Cross-Family Protection", () => {
    it("compares baseline report against itself cleanly with like-for-like offline proxy scores", async () => {
      const baselineFile = path.resolve(process.cwd(), "evaluation/reports/baseline-v1.1.json");
      const result = await compareReports(baselineFile, baselineFile);

      expect(result.hardGatesPassed).toBe(true);
      expect(result.gateViolations.length).toBe(0);
      expect(result.baselineFamily).toBe("offline-proxy");
      expect(result.candidateFamily).toBe("offline-proxy");
      expect(result.crossFamilyWarning).toBe(false);
      expect(result.markdown).toContain("✅ PASSED");
      expect(result.markdown).toContain("offline_proxy_faithfulness");
    });

    it("flags cross-family warning when comparing offline-proxy against an official-ragas report", async () => {
      const baselineFile = path.resolve(process.cwd(), "evaluation/reports/baseline-v1.1.json");

      // Create a temporary mock official-ragas candidate report
      const mockCandidatePath = path.resolve(
        process.cwd(),
        "evaluation/reports/mock-candidate-official-ragas.json"
      );
      const mockCandidateReport = {
        label: "Candidate with Official Ragas",
        timestamp: new Date().toISOString(),
        casesCount: 34,
        hardGates: {
          unauthorizedSourceLeak: "PASSED",
          falseAnswerOnInsufficient: "PASSED",
          abstentionCorrectness: "PASSED"
        },
        summary: {
          totalCases: 34,
          deterministic: {
            expectedSourceHit: 1.0,
            citationCorrectness: 1.0,
            unauthorizedSourceLeak: 0.0,
            abstentionCorrectness: 1.0,
            falseAnswerOnInsufficient: 0.0,
            groundingStatusCorrectness: 1.0,
            recallAt3: 1.0,
            recallAt5: 1.0
          }
        },
        officialRagas: {
          status: "RUN",
          faithfulness: 0.88,
          answer_relevancy: 0.85,
          context_precision: 0.95,
          context_recall: 0.82
        }
      };

      await fs.writeFile(mockCandidatePath, JSON.stringify(mockCandidateReport, null, 2), "utf-8");

      try {
        const result = await compareReports(baselineFile, mockCandidatePath);
        expect(result.crossFamilyWarning).toBe(true);
        expect(result.markdown).toContain("Cross-Family Metric Comparison Rejected");
        expect(result.markdown).toContain(
          "Cannot compare `offline_proxy_*` scores against official Ragas scores"
        );

        // When strict: true, an error is thrown
        await expect(
          compareReports(baselineFile, mockCandidatePath, { strict: true })
        ).rejects.toThrow("CROSS_FAMILY_COMPARISON_REJECTED");
      } finally {
        await fs.unlink(mockCandidatePath).catch(() => {});
      }
    });
  });
});
