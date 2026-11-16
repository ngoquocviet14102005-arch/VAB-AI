// @vitest-environment node
/**
 * ĐỢT 05 — T244: Smoke Tải Nhẹ và Phục Hồi RAG / Phân Quyền Cục Bộ (Application Entry Point)
 *
 * Yêu cầu B05-R02-A & B05-R02-B:
 * 1. Chạy 4 yêu cầu đồng thời (Promise.all) qua production application entry point `retrieve`.
 * 2. Phân định rõ ca ALLOW và DENY theo đúng hợp đồng phân quyền thực tế:
 *    - Allowed chunks đi tới seam `rerankerAdapter.rerank`.
 *    - Forbidden / unauthorized chunks bị loại bỏ trước seam (empty candidate array passed to reranker).
 * 3. Dùng barrier deterministic để chứng minh có ít nhất 2 requests đồng thời in-flight (`maxInFlight >= 2`).
 * 4. Safety timer (300ms) được hủy sạch sẽ trong khối finally, không để timer residue.
 * 5. Tiêm simulated dependency rejection tại dependency seam thật của luồng ứng dụng (`RerankerAdapter.rerank`),
 *    xác nhận fail-closed (1 attempt), không rò rỉ dữ liệu, và call kế tiếp phục hồi sạch sẽ.
 * 6. Giữ adapter timeout test là adapter-level harness proof.
 * 7. Kiểm tra dọn dẹp trạng thái bằng deep snapshot trước/sau, xác nhận fixtures bất biến và inFlight = 0.
 * 8. Ghi nhận số đo latency thực tế (min/max/mean) qua suite collector; chỉ xuất artifact khi opt-in (BATCH05_RECORD_METRICS=true).
 * 9. Không tự gán cờ true/passed cho các test chưa chạy hoặc bị skip; normal unit test run không ghi đè published evidence.
 */

import { describe, expect, it, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { ChildProcess } from "node:child_process";
import { EventEmitter } from "node:events";
import { retrieve } from "@/modules/rag/application/retrieval";
import type { Source } from "@/modules/rag/application/answer";
import type { RerankerAdapter } from "@/modules/rag/infrastructure/bge-reranker";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import type { DocumentAccessPolicyV2 } from "@/modules/authorization/domain/types";
import {
  ALL_SEEDED_ORG_UNITS,
  buildPrincipalFromDemoUser,
  KHDN_DEMO_USERS,
  KHDN_DOCUMENT_FIXTURES
} from "@/modules/authorization/infrastructure/seed-data";
import {
  PresidioPiiGuardAdapter,
  PiiGuardError
} from "@/modules/security/infrastructure/presidio-guard";

// ─── Helpers to convert fixtures to production objects ────────────────────────

function toAuthUser(demoUser: (typeof KHDN_DEMO_USERS)[number]): AuthenticatedUser {
  return {
    id: demoUser.id,
    email: demoUser.email,
    firstName: demoUser.firstName,
    lastName: demoUser.lastName,
    roles: demoUser.functionalRoleCodes.includes("SYSTEM_ADMIN") ? ["ADMIN"] : ["EMPLOYEE"],
    departmentIds: [demoUser.orgUnitId],
    departmentCodes: [demoUser.positionCode]
  };
}

function toCandidate(fix: (typeof KHDN_DOCUMENT_FIXTURES)[number]): Source {
  return {
    id: fix.chunkId,
    documentId: fix.docId,
    documentVersionId: fix.versionId,
    title: fix.title,
    version: 1,
    content: fix.content,
    classification: fix.classification as Source["classification"],
    documentType: "SOP",
    effectiveAt: null,
    pageNumber: 1,
    sheetName: null,
    section: "1.0",
    heading: "Section 1",
    externalAllowed: true,
    score: 0.9,
    status: "ACTIVE",
    versionStatus: "INDEX_READY",
    departmentId: fix.ownerOrgUnitId
  };
}

// ─── Suite-Level Observation Collector ────────────────────────────────────────

interface ConcurrencyResultData {
  timestamp: string;
  completedAt: string;
  totalWallClockMs: number;
  concurrency: number;
  maxInFlightObserved: number;
  inFlightTrace: Array<{
    event: "start" | "seam_enter" | "seam_release" | "end";
    requestId: string;
    inFlight: number;
    timestampMs: number;
  }>;
  requests: Array<{
    id: string;
    label: string;
    startTimeIso: string;
    endTimeIso: string;
    startMs: number;
    endMs: number;
    latencyMs: number;
    decision: "ALLOW" | "DENY";
    expectedDecision: "ALLOW" | "DENY";
    sourcesCount: number;
    receivedChunksAtSeam: string[];
    matchedExpected: boolean;
  }>;
  aggregatedLatencyMs: {
    min: number;
    max: number;
    mean: number;
    sampleCount: number;
  };
}

interface SuiteCollector {
  concurrency: {
    status: "NOT_RUN" | "PASSED" | "FAILED";
    failureReason?: string;
    data?: ConcurrencyResultData;
  };
  faultInjection: {
    applicationSeam: {
      status: "NOT_RUN" | "PASSED" | "FAILED";
      failureReason?: string;
      data?: {
        seam: string;
        faultType: string;
        attemptsBeforeClear: number;
        attemptsAfterClear: number;
        failClosedVerified: boolean;
        cleanRecoveryVerified: boolean;
        recoveredSourcesCount: number;
        recoveredSourceId?: string;
      };
    };
    adapterHarnessProof: {
      status: "NOT_RUN" | "PASSED" | "FAILED";
      failureReason?: string;
      data?: {
        target: string;
        faultType: string;
        errorCode: string;
        attempts: number;
        failClosedVerified: boolean;
        cleanRecoveryVerified: boolean;
      };
    };
  };
  cleanup: {
    status: "NOT_RUN" | "PASSED" | "FAILED";
    failureReason?: string;
    data?: {
      fixturesDeepEqual: boolean;
      realDatabaseStatus: string;
      zeroStateResidue: boolean;
      residualInFlight: number;
    };
  };
}

const suiteCollector: SuiteCollector = {
  concurrency: { status: "NOT_RUN" },
  faultInjection: {
    applicationSeam: { status: "NOT_RUN" },
    adapterHarnessProof: { status: "NOT_RUN" }
  },
  cleanup: { status: "NOT_RUN" }
};

let activeInFlightTracker = 0;

describe("Đợt 05 — T244: Smoke Concurrency & Fault Recovery (Application Flow)", () => {
  const context = { allOrgUnits: ALL_SEEDED_ORG_UNITS };

  // Deep snapshot before any execution to prove immutability and zero state residue
  const beforeSnapshot = JSON.parse(
    JSON.stringify({
      users: KHDN_DEMO_USERS,
      docs: KHDN_DOCUMENT_FIXTURES,
      orgs: ALL_SEEDED_ORG_UNITS
    })
  );

  // Users
  const employeeUser = toAuthUser(KHDN_DEMO_USERS[4]); // Hà (General employee)
  const employeePrincipal = buildPrincipalFromDemoUser(KHDN_DEMO_USERS[4]);

  const rmUser = toAuthUser(KHDN_DEMO_USERS[2]); // Nam (Relationship Manager)
  const rmPrincipal = buildPrincipalFromDemoUser(KHDN_DEMO_USERS[2]);

  const sysadminUser = toAuthUser(KHDN_DEMO_USERS[5]); // Admin (System Administrator)
  const sysadminPrincipal = buildPrincipalFromDemoUser(KHDN_DEMO_USERS[5]);

  // Documents
  const candidateDocA = toCandidate(KHDN_DOCUMENT_FIXTURES[0]); // General SOP (INTERNAL)
  const candidateDocB = toCandidate(KHDN_DOCUMENT_FIXTURES[1]); // RM Guide (INTERNAL, RM role required)
  const candidateDocE = toCandidate(KHDN_DOCUMENT_FIXTURES[4]); // Restricted Management (RESTRICTED, Division Head only)

  // Policy map
  const policyMap = new Map<string, DocumentAccessPolicyV2 | "INVALID">([
    [KHDN_DOCUMENT_FIXTURES[0].docId, KHDN_DOCUMENT_FIXTURES[0].policy],
    [KHDN_DOCUMENT_FIXTURES[1].docId, KHDN_DOCUMENT_FIXTURES[1].policy],
    [KHDN_DOCUMENT_FIXTURES[4].docId, KHDN_DOCUMENT_FIXTURES[4].policy]
  ]);

  it("1. Application Concurrency Smoke: 4 concurrent production requests via retrieve() with deterministic barrier", async () => {
    try {
      let activeInFlight = 0;
      let maxInFlight = 0;
      const inFlightTrace: Array<{
        event: "start" | "seam_enter" | "seam_release" | "end";
        requestId: string;
        inFlight: number;
        timestampMs: number;
      }> = [];

      const receivedChunksAtSeam = new Map<string, string[]>();

      let barrierRelease: (() => void) | null = null;
      const barrierPromise = new Promise<void>((resolve) => {
        barrierRelease = resolve;
      });

      function createRerankerForRequest(requestId: string): RerankerAdapter {
        return {
          engineName: "bge-reranker-v2-m3",
          rerank: async (_query: string, sources: Source[]) => {
            receivedChunksAtSeam.set(
              requestId,
              sources.map((s) => s.id)
            );
            activeInFlight++;
            activeInFlightTracker = activeInFlight;
            maxInFlight = Math.max(maxInFlight, activeInFlight);
            inFlightTrace.push({
              event: "seam_enter",
              requestId,
              inFlight: activeInFlight,
              timestampMs: Number(performance.now().toFixed(3))
            });

            // Concurrency barrier: If 2 requests are concurrently in-flight at the seam, release barrier
            let safetyTimer: NodeJS.Timeout | null = null;
            try {
              if (activeInFlight >= 2 && barrierRelease) {
                barrierRelease();
              } else {
                // First arriving request waits for second concurrent request (or safety timeout)
                await Promise.race([
                  barrierPromise,
                  new Promise((resolve) => {
                    safetyTimer = setTimeout(resolve, 300);
                  })
                ]);
              }
            } finally {
              // Guarantee cancellation of 300ms safety timer: zero timer residue
              if (safetyTimer) {
                clearTimeout(safetyTimer);
                safetyTimer = null;
              }
            }

            activeInFlight--;
            activeInFlightTracker = activeInFlight;
            inFlightTrace.push({
              event: "seam_release",
              requestId,
              inFlight: activeInFlight,
              timestampMs: Number(performance.now().toFixed(3))
            });

            return {
              rerankerEngine: "bge-reranker-v2-m3",
              modelName: "BAAI/bge-reranker-v2-m3",
              fallbackUsed: false,
              results: sources.map((s, idx) => ({
                id: s.id,
                originalRank: idx + 1,
                originalScore: s.score,
                rerankerScore: 0.95 - idx * 0.1,
                finalRank: idx + 1
              })),
              latencyMs: 5,
              candidateCount: sources.length,
              finalTopK: sources.length,
              rankedSources: sources.map((s, idx) => ({ ...s, score: 0.95 - idx * 0.1 }))
            };
          }
        };
      }

      const testCases = [
        {
          id: "T244-REQ-01",
          label: "KHDN Employee accessing General KHDN SOP",
          user: employeeUser,
          principal: employeePrincipal,
          candidate: candidateDocA,
          query: "hướng dẫn vận hành chung KHDN",
          expectedDecision: "ALLOW" as const,
          expectedSourcesCount: 1
        },
        {
          id: "T244-REQ-02",
          label: "KHDN Employee accessing RESTRICTED Management Report (Denial)",
          user: employeeUser,
          principal: employeePrincipal,
          candidate: candidateDocE,
          query: "báo cáo quản trị phân loại RESTRICTED",
          expectedDecision: "DENY" as const,
          expectedSourcesCount: 0
        },
        {
          id: "T244-REQ-03",
          label: "Relationship Manager accessing RM Guide",
          user: rmUser,
          principal: rmPrincipal,
          candidate: candidateDocB,
          query: "sổ tay nghiệp vụ quan hệ khách hàng SME",
          expectedDecision: "ALLOW" as const,
          expectedSourcesCount: 1
        },
        {
          id: "T244-REQ-04",
          label: "System Admin accessing Business Document (No Admin Bypass Denial)",
          user: sysadminUser,
          principal: sysadminPrincipal,
          candidate: candidateDocE,
          query: "tài liệu kinh doanh bảo mật cao",
          expectedDecision: "DENY" as const,
          expectedSourcesCount: 0
        }
      ];

      const wallClockStart = performance.now();
      const startTimeIso = new Date().toISOString();

      // Dispatch all 4 requests concurrently via Promise.all
      const promises = testCases.map(async (tc) => {
        const startMs = Number(performance.now().toFixed(3));
        inFlightTrace.push({
          event: "start",
          requestId: tc.id,
          inFlight: activeInFlight,
          timestampMs: startMs
        });

        const startTime = new Date().toISOString();
        const reranker = createRerankerForRequest(tc.id);

        const res = await retrieve(tc.user, tc.query, {
          candidates: [tc.candidate],
          reranker,
          authorizationOptions: {
            principalV2: tc.principal,
            policyMap,
            orgContext: context
          }
        });

        const endMs = Number(performance.now().toFixed(3));
        const endTime = new Date().toISOString();
        const latencyMs = Number((endMs - startMs).toFixed(3));

        inFlightTrace.push({
          event: "end",
          requestId: tc.id,
          inFlight: activeInFlight,
          timestampMs: endMs
        });

        const decision: "ALLOW" | "DENY" = res.sources.length > 0 ? "ALLOW" : "DENY";

        return {
          id: tc.id,
          label: tc.label,
          startTimeIso: startTime,
          endTimeIso: endTime,
          startMs,
          endMs,
          latencyMs,
          decision,
          expectedDecision: tc.expectedDecision,
          sourcesCount: res.sources.length,
          receivedChunksAtSeam: receivedChunksAtSeam.get(tc.id) ?? [],
          matchedExpected:
            decision === tc.expectedDecision && res.sources.length === tc.expectedSourcesCount
        };
      });

      const results = await Promise.all(promises);
      const wallClockEnd = performance.now();
      const totalWallClockMs = Number((wallClockEnd - wallClockStart).toFixed(3));
      const endTimeIso = new Date().toISOString();

      // Assert all 4 requests matched expected ALLOW/DENY decisions
      for (const r of results) {
        expect(r.matchedExpected).toBe(true);
        expect(r.decision).toBe(r.expectedDecision);
        expect(r.sourcesCount).toBe(r.expectedDecision === "ALLOW" ? 1 : 0);
      }

      // Assert deterministic concurrency: at least 2 requests were concurrent in-flight at the seam
      expect(maxInFlight).toBeGreaterThanOrEqual(2);

      // Verify all in-flight counters returned cleanly to 0
      expect(activeInFlight).toBe(0);
      expect(activeInFlightTracker).toBe(0);

      // Verify boundary invariant: unauthorized chunks are removed before seam (empty candidate array passed to reranker)
      expect(receivedChunksAtSeam.get("T244-REQ-02") ?? []).toHaveLength(0);
      expect(receivedChunksAtSeam.get("T244-REQ-04") ?? []).toHaveLength(0);

      // Verify allowed chunks did reach the reranker seam
      expect(receivedChunksAtSeam.get("T244-REQ-01")).toContain(candidateDocA.id);
      expect(receivedChunksAtSeam.get("T244-REQ-03")).toContain(candidateDocB.id);

      // Calculate aggregated metrics from actual measured samples
      const latencies = results.map((r) => r.latencyMs);
      const minLatency = Math.min(...latencies);
      const maxLatency = Math.max(...latencies);
      const meanLatency = Number(
        (latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(3)
      );

      // Record verified observations into collector (only after all assertions pass)
      suiteCollector.concurrency = {
        status: "PASSED",
        data: {
          timestamp: startTimeIso,
          completedAt: endTimeIso,
          totalWallClockMs,
          concurrency: 4,
          maxInFlightObserved: maxInFlight,
          inFlightTrace,
          requests: results,
          aggregatedLatencyMs: {
            min: minLatency,
            max: maxLatency,
            mean: meanLatency,
            sampleCount: results.length
          }
        }
      };
    } catch (err) {
      suiteCollector.concurrency = {
        status: "FAILED",
        failureReason: "ASSERTION_OR_EXECUTION_FAILURE"
      };
      throw err;
    }
  });

  it("2. Application Seam Fault Injection & Recovery: Injects simulated dependency rejection at reranker seam, verifies fail-closed and clean recovery", async () => {
    try {
      let faultCallCount = 0;
      let faultActive = true;

      const faultyReranker: RerankerAdapter = {
        engineName: "bge-reranker-v2-m3",
        rerank: async (_query: string, sources: Source[]) => {
          faultCallCount++;
          if (faultActive) {
            throw new Error(
              "RERANKER_DEPENDENCY_REJECTION: Simulated dependency failure at application seam"
            );
          }
          return {
            rerankerEngine: "bge-reranker-v2-m3",
            modelName: "BAAI/bge-reranker-v2-m3",
            fallbackUsed: false,
            results: sources.map((s, idx) => ({
              id: s.id,
              originalRank: idx + 1,
              originalScore: s.score,
              rerankerScore: 0.95 - idx * 0.1,
              finalRank: idx + 1
            })),
            latencyMs: 5,
            candidateCount: sources.length,
            finalTopK: sources.length,
            rankedSources: sources.map((s, idx) => ({ ...s, score: 0.95 - idx * 0.1 }))
          };
        }
      };

      // 1. First execution: Fault is active -> must fail closed
      await expect(
        retrieve(employeeUser, "hướng dẫn quy trình chung", {
          candidates: [candidateDocA],
          reranker: faultyReranker,
          authorizationOptions: {
            principalV2: employeePrincipal,
            policyMap,
            orgContext: context
          }
        })
      ).rejects.toThrow("RERANKER_DEPENDENCY_REJECTION");

      expect(faultCallCount).toBe(1);

      // 2. Clear fault on seam
      faultActive = false;

      // 3. Second execution: Clean recovery on subsequent call
      const recoveredResult = await retrieve(employeeUser, "hướng dẫn quy trình chung", {
        candidates: [candidateDocA],
        reranker: faultyReranker,
        authorizationOptions: {
          principalV2: employeePrincipal,
          policyMap,
          orgContext: context
        }
      });

      expect(faultCallCount).toBe(2);
      expect(recoveredResult.sources).toHaveLength(1);
      expect(recoveredResult.sources[0].id).toBe(candidateDocA.id);

      // Record verified observations into collector (only after assertions pass)
      suiteCollector.faultInjection.applicationSeam = {
        status: "PASSED",
        data: {
          seam: "RerankerAdapter.rerank (Application dependency seam)",
          faultType: "SIMULATED_DEPENDENCY_REJECTION",
          attemptsBeforeClear: 1,
          attemptsAfterClear: 2,
          failClosedVerified: true,
          cleanRecoveryVerified: true,
          recoveredSourcesCount: recoveredResult.sources.length,
          recoveredSourceId: recoveredResult.sources[0]?.id
        }
      };
    } catch (err) {
      suiteCollector.faultInjection.applicationSeam = {
        status: "FAILED",
        failureReason: "ASSERTION_OR_EXECUTION_FAILURE"
      };
      throw err;
    }
  });

  it("3. Adapter Harness Proof: PresidioPiiGuardAdapter timeout fails closed in 1 attempt and subsequent call recovers", async () => {
    try {
      interface MockChildProcess extends EventEmitter {
        stdout: EventEmitter;
        stderr: EventEmitter;
        stdin: {
          on: () => void;
          write: (d: string, enc: unknown, cb?: () => void) => void;
          end: () => void;
        };
        kill: () => void;
      }

      function createMockChild(behavior: (child: MockChildProcess) => void) {
        const child = new EventEmitter() as MockChildProcess;
        child.stdout = new EventEmitter();
        child.stderr = new EventEmitter();
        child.stdin = {
          on: () => {},
          write: (_d, _enc, cb) => cb?.(),
          end: () => {
            queueMicrotask(() => {
              behavior(child);
            });
          }
        };
        child.kill = () => {};
        return child as unknown as ChildProcess;
      }

      let faultInjected = false;
      let faultCallCount = 0;

      const spawnProcess = () => {
        if (faultInjected) {
          faultCallCount++;
          // INJECT FAULT: Child never responds -> triggers timeout fail-closed
          return createMockChild(() => {
            // Do nothing: simulate hang / connection drop
          });
        }

        // NORMAL PATH: Returns valid masked PII output
        return createMockChild((child) => {
          child.stdout.emit(
            "data",
            Buffer.from(
              JSON.stringify({
                maskedText: "Khách hàng SĐT <PII_PHONE>",
                detectedEntities: [{ entityType: "VN_PHONE", start: 15, end: 25, score: 0.95 }],
                guardEngine: "presidio",
                fallbackUsed: false,
                processingLatencyMs: 12
              })
            )
          );
          child.emit("close", 0);
        });
      };

      const adapter = new PresidioPiiGuardAdapter({
        pythonExecutable: "python",
        scriptPath: "scripts/presidio/guard.py",
        timeoutMs: 50,
        spawnProcess
      });

      // 1. Execute normal request before fault
      const preResult = await adapter.mask("Khách hàng SĐT 0912345678");
      expect(preResult.maskedText).toBe("Khách hàng SĐT <PII_PHONE>");
      expect(faultCallCount).toBe(0);

      // 2. Inject fault -> verify fail-closed on timeout (1 attempt, no infinite retry)
      faultInjected = true;
      let errorCaught: PiiGuardError | null = null;
      try {
        await adapter.mask("Khách hàng SĐT 0912345678");
      } catch (err) {
        errorCaught = err as PiiGuardError;
      }

      expect(errorCaught).toBeInstanceOf(PiiGuardError);
      expect(errorCaught?.code).toBe("PII_GUARD_TIMEOUT");
      expect(errorCaught?.message).toContain("exceeded timeout");
      expect(faultCallCount).toBe(1);

      // 3. Clear fault -> verify immediate clean recovery
      faultInjected = false;
      const postResult = await adapter.mask("Khách hàng SĐT 0912345678");
      expect(postResult.maskedText).toBe("Khách hàng SĐT <PII_PHONE>");

      // Record verified observations into collector (only after assertions pass)
      suiteCollector.faultInjection.adapterHarnessProof = {
        status: "PASSED",
        data: {
          target: "PresidioPiiGuardAdapter subprocess channel",
          faultType: "ADAPTER_TIMEOUT_SIMULATION_HARNESS_PROOF",
          errorCode: "PII_GUARD_TIMEOUT",
          attempts: 1,
          failClosedVerified: true,
          cleanRecoveryVerified: true
        }
      };
    } catch (err) {
      suiteCollector.faultInjection.adapterHarnessProof = {
        status: "FAILED",
        failureReason: "ASSERTION_OR_EXECUTION_FAILURE"
      };
      throw err;
    }
  });

  it("4. Deep State Cleanup: Proves zero fixture mutation and zero synthetic state residue", () => {
    try {
      // Assert fixtures are strictly deeply equal to initial snapshot
      const afterSnapshot = JSON.parse(
        JSON.stringify({
          users: KHDN_DEMO_USERS,
          docs: KHDN_DOCUMENT_FIXTURES,
          orgs: ALL_SEEDED_ORG_UNITS
        })
      );
      expect(afterSnapshot).toStrictEqual(beforeSnapshot);

      // Assert zero residual in-flight requests remain
      expect(activeInFlightTracker).toBe(0);

      // Record verified cleanup observations into collector
      suiteCollector.cleanup = {
        status: "PASSED",
        data: {
          fixturesDeepEqual: true,
          realDatabaseStatus: "NOT RUN / N/A (Offline harness; DATABASE_URL unmapped)",
          zeroStateResidue: true,
          residualInFlight: activeInFlightTracker
        }
      };
    } catch (err) {
      suiteCollector.cleanup = {
        status: "FAILED",
        failureReason: "ASSERTION_OR_EXECUTION_FAILURE"
      };
      throw err;
    }
  });

  afterAll(() => {
    const shouldRecord =
      process.env.BATCH05_RECORD_METRICS === "true" ||
      process.env.RECORD_BATCH05_METRICS === "true";

    if (!shouldRecord) {
      // Normal unit test run: do NOT touch or mutate published evidence files
      return;
    }

    const runId = process.env.BATCH05_RUN_ID || "batch05-r03";
    const evidenceDir =
      process.env.BATCH05_METRICS_DIR || path.resolve(process.cwd(), "docs/reviews/evidence");

    if (!fs.existsSync(evidenceDir)) {
      fs.mkdirSync(evidenceDir, { recursive: true });
    }

    const outPath = path.join(evidenceDir, `${runId}-concurrency-metrics.json`);

    // Strictly write-once guarantee: Check-exists + exclusive write flag ("wx").
    // Never overwrite, truncate, or bypass via environment flags (e.g. BATCH05_ALLOW_OVERWRITE is ignored).
    if (fs.existsSync(outPath)) {
      throw new Error(
        `[T244 Metrics] Write collision: Evidence file ${outPath} already exists. Published evidence is strictly write-once; choose a unique BATCH05_RUN_ID.`
      );
    }

    const report = {
      workload: "T244 Concurrency Smoke & Fault Recovery (Application Flow)",
      runId,
      timestamp: suiteCollector.concurrency.data?.timestamp || new Date().toISOString(),
      completedAt: suiteCollector.concurrency.data?.completedAt || new Date().toISOString(),
      totalWallClockMs: suiteCollector.concurrency.data?.totalWallClockMs || 0,
      environment: "Node v24.15.0, Windows 11, Offline Sanitized Harness",
      concurrency: suiteCollector.concurrency.data?.concurrency || 0,
      maxInFlightObserved: suiteCollector.concurrency.data?.maxInFlightObserved || 0,
      inFlightTrace: suiteCollector.concurrency.data?.inFlightTrace || [],
      requests: suiteCollector.concurrency.data?.requests || [],
      aggregatedLatencyMs: suiteCollector.concurrency.data?.aggregatedLatencyMs || {
        min: 0,
        max: 0,
        mean: 0,
        sampleCount: 0
      },
      concurrencyStatus: suiteCollector.concurrency.status,
      faultInjection: {
        applicationSeam: suiteCollector.faultInjection.applicationSeam,
        adapterHarnessProof: suiteCollector.faultInjection.adapterHarnessProof
      },
      cleanupObservations: suiteCollector.cleanup
    };

    try {
      fs.writeFileSync(outPath, JSON.stringify(report, null, 2), {
        flag: "wx",
        encoding: "utf-8"
      });
    } catch (writeErr: unknown) {
      const err = writeErr as { code?: string; message?: string };
      if (err?.code === "EEXIST") {
        throw new Error(
          `[T244 Metrics] Exclusive write collision: Evidence file ${outPath} already exists (EEXIST). Choose a unique BATCH05_RUN_ID.`
        );
      }
      throw writeErr;
    }
  });
});
