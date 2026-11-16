// @vitest-environment node
/**
 * ĐỢT 03 — PII, Quét Tệp và Telemetry: Kiểm Tra Ranh Giới và Lỗi Dịch Vụ
 *
 * Canonical Task Mapping:
 * - T232: Mở rộng corpus PII synthetic (Việt/Anh, đa định dạng, ca âm tính chống false positive).
 * - T233: Benchmark Presidio & fail-closed boundary (tách biệt local Python engine thật vs unavailable vs mock).
 * - T234: Scanner availability, ClamAV status & fail-closed quarantine boundary.
 * - T235: Rà soát outbound payload trên luồng production với provider GIẢ external=true (0 rò rỉ PII, bất biến canonical source, bảo vệ attachment evidence).
 * - T236: Ca quét bổ sung (EICAR, macro, oversize >25MB, MIME mismatch, clean files).
 * - T238: Observability & telemetry sanitizer guard (loại bỏ dữ liệu nhạy cảm, giữ metadata hợp lệ, failure isolation).
 */

import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

// ── Mock DB and Audit Sinks ───────────────────────────────────────────────────
interface RecordedCall {
  action: "select" | "insert" | "update" | "delete";
  table?: unknown;
  payload?: unknown;
}

const recordedDbCalls: RecordedCall[] = [];

interface MockQueryChain {
  [key: string]: unknown;
  then: <TResult1 = unknown, TResult2 = never>(
    onfulfilled?: ((value: unknown) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ) => Promise<TResult1 | TResult2>;
  from: (table: unknown) => MockQueryChain;
  set: (payload: unknown) => MockQueryChain;
  values: (payload: unknown) => MockQueryChain;
  where: (clause: unknown) => MockQueryChain;
  leftJoin: () => MockQueryChain;
  innerJoin: () => MockQueryChain;
  limit: () => MockQueryChain;
  orderBy: () => MockQueryChain;
  returning: () => MockQueryChain;
}

function mockChain<T>(
  rows: T[] = [],
  action: "select" | "insert" | "update" | "delete" = "select",
  initialTable?: unknown
): MockQueryChain {
  let currentTable = initialTable;
  recordedDbCalls.push({ action, table: initialTable, payload: rows });

  const result: MockQueryChain = {
    then: (resolve, reject) => Promise.resolve(rows).then(resolve, reject),
    from: (table: unknown) => {
      currentTable = table;
      return result;
    },
    set: (payload: unknown) => {
      recordedDbCalls.push({ action: "update", table: currentTable, payload });
      return result;
    },
    values: (payload: unknown) => {
      recordedDbCalls.push({ action: "insert", table: currentTable, payload });
      return result;
    },
    where: () => result,
    leftJoin: () => result,
    innerJoin: () => result,
    limit: () => result,
    orderBy: () => result,
    returning: () => result
  };

  return result;
}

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

import { ask } from "@/modules/conversations/application/service";
import type { LlmProvider } from "@/modules/ai/application/contracts";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import type { Source } from "@/modules/rag/application/answer";
import {
  type DocumentAccessPolicyV2,
  type UserAccessPrincipalV2
} from "@/modules/authorization/domain/types";
import { type AuthorizationContext } from "@/modules/authorization/domain/engine-v2";
import * as policyLoader from "@/modules/authorization/application/policy-loader";
import { retrieve } from "@/modules/rag/application/retrieval";
import {
  conversations,
  messages,
  cases,
  messageAttachments
} from "@/modules/database/schema";
import {
  NoopPiiGuardAdapter,
  PresidioPiiGuardAdapter,
  PiiGuardError,
  getPiiGuardAdapter,
  isPresidioAvailable
} from "../infrastructure/presidio-guard";
import {
  ClamAvFileScanner,
  ScannerSecurityError,
  validateClamAvReportMetadata,
  type ClamAvValidationMetadata
} from "../infrastructure/clamav-scanner";
import { DevelopmentFileScanner } from "../infrastructure/dev-file-scanner";
import { getFileScanner } from "../infrastructure/file-scanner-factory";
import type { ObjectStorage, StoredObject } from "@/modules/files/application/contracts";
import { objectStorage } from "@/modules/files/infrastructure/local-object-storage";
import {
  sanitizeTelemetryMetadata,
  pseudonymizeId
} from "@/modules/observability/infrastructure/sanitizer";
import {
  InMemoryObservabilityAdapter,
  type ObservabilityAdapter,
  type ObservabilityTraceContext
} from "@/modules/observability";
import { presidioBenchmarkDataset } from "../../../../evaluation/presidio-benchmark/benchmark-dataset";
import {
  clamavBenchmarkDataset,
  EICAR_TEST_STRING
} from "../../../../evaluation/clamav-benchmark/benchmark-dataset";

// ── In-Memory Object Storage for Quarantine Testing ───────────────────────────
class MemoryStorage implements ObjectStorage {
  readonly store = new Map<string, { bytes: Uint8Array; contentType: string }>();

  async put(key: string, content: Uint8Array, contentType: string): Promise<StoredObject> {
    this.store.set(key, { bytes: content, contentType });
    return { key, size: content.byteLength, contentType, checksum: "chk" };
  }

  async read(key: string): Promise<Uint8Array> {
    const item = this.store.get(key);
    if (!item) throw new Error(`Not found: ${key}`);
    return item.bytes;
  }

  async move(sourceKey: string, destinationKey: string): Promise<StoredObject> {
    const item = this.store.get(sourceKey);
    if (!item) throw new Error(`Not found: ${sourceKey}`);
    this.store.set(destinationKey, item);
    this.store.delete(sourceKey);
    return { key: destinationKey, size: item.bytes.byteLength, contentType: item.contentType, checksum: "chk" };
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  async exists(key: string): Promise<boolean> {
    return this.store.has(key);
  }

  async getSignedReadUrl(key: string): Promise<string> {
    return `memory://${key}`;
  }
}

// ── Synthetic Fixtures ────────────────────────────────────────────────────────
const USER_ID = "20000000-0000-4000-8000-000000000001";
const ORG_ID = "10000000-0000-4000-8000-000000000002";
const CONV_ID = "30000000-0000-4000-8000-000000000001";
const ATTACH_ID = "50000000-0000-4000-8000-000000000001";
const DOC_SME_ID = "40000000-0000-4000-8000-000000000001";

// Synthetic PII Sentinels for Outbound Masking & Telemetry Audits
const RAW_SENTINEL_PHONE = "0912.345.678";
const RAW_SENTINEL_CARD = "9704-1234-5678-9012";
const RAW_SENTINEL_EMAIL = "customer.vip@vietabank.com.vn";
const RAW_SENTINEL_ACCOUNT = "1029384756";
const RAW_SENTINEL_CCCD = "001099012345";
const RAW_SENTINEL_TAX_ID = "0101234567";
const PRIOR_SENTINEL_PHONE = "0987654321";
const PRIOR_SENTINEL_CCCD = "001099998877";

const userEmployee: AuthenticatedUser = {
  id: USER_ID,
  email: "employee.khdn@vietabank.demo.local",
  firstName: "Văn",
  lastName: "Hùng",
  roles: ["EMPLOYEE"],
  departmentIds: [ORG_ID],
  departmentCodes: ["KHDN_SME"]
};

const syntheticPrincipal: UserAccessPrincipalV2 = {
  userId: USER_ID,
  orgAssignments: [
    {
      orgUnitId: ORG_ID,
      positionCode: "OFFICER",
      clearance: "INTERNAL",
      accessScope: "ORG_UNIT",
      isPrimary: true
    }
  ],
  functionalRoleCodes: ["CREDIT_OFFICER"],
  functionalRoles: [{ roleCode: "CREDIT_OFFICER", orgUnitId: ORG_ID }],
  restrictedGroupCodes: [],
  effectiveClearance: "INTERNAL",
  engineVersion: "v2"
};

const syntheticContext: AuthorizationContext = {
  allOrgUnits: [
    { id: ORG_ID, code: "KHDN_SME", type: "DIVISION", parentId: null, level: 1, active: true }
  ],
  asOf: new Date("2026-10-28T08:00:00Z")
};

const policySme: DocumentAccessPolicyV2 = {
  policyId: "pol-sme",
  documentId: DOC_SME_ID,
  ownerOrgUnitId: ORG_ID,
  minimumClearance: "INTERNAL",
  includeDescendants: false,
  allowedOrgUnitIds: [ORG_ID],
  deniedOrgUnitIds: [],
  allowedPositionCodes: ["OFFICER"],
  allowedFunctionalRoleCodes: ["CREDIT_OFFICER"],
  requiredRestrictedGroupCodes: [],
  explicitUserGrants: [],
  explicitUserDenies: []
};

const sourceWithPii: Source = {
  id: "chunk-sme-001",
  documentId: DOC_SME_ID,
  documentVersionId: "ver-sme-001",
  title: `Quy trình xác minh STK ${RAW_SENTINEL_ACCOUNT}`,
  version: 1,
  classification: "INTERNAL",
  documentType: "SOP",
  content: `Chuyên viên đối chiếu số CCCD ${RAW_SENTINEL_CCCD} và tài khoản ${RAW_SENTINEL_ACCOUNT} trước khi phê duyệt.`,
  pageNumber: 1,
  heading: `Hướng dẫn liên hệ qua email ${RAW_SENTINEL_EMAIL}`,
  effectiveAt: "2026-01-01T00:00:00Z",
  sheetName: null,
  section: "1.1",
  externalAllowed: true,
  score: 0.95
};

export function computeEntityTypeMultisetMetrics(
  expected: Array<{ entityType: string }>,
  detected: Array<{ entityType: string }>
) {
  const matchedDetectedIndices = new Set<number>();
  let matchedCount = 0;

  for (const exp of expected) {
    for (let d = 0; d < detected.length; d++) {
      if (!matchedDetectedIndices.has(d) && detected[d].entityType === exp.entityType) {
        matchedDetectedIndices.add(d);
        matchedCount++;
        break;
      }
    }
  }

  const truePositives = matchedCount;
  const falsePositives = detected.length - matchedCount;
  const falseNegatives = expected.length - matchedCount;
  const precision = truePositives / (truePositives + falsePositives || 1);
  const recall = truePositives / (truePositives + falseNegatives || 1);
  const f1 = (2 * precision * recall) / (precision + recall || 1);

  return { truePositives, falsePositives, falseNegatives, precision, recall, f1 };
}

function setupKnowledgeMock(options: { externalAllowed?: boolean } = {}) {
  const externalAllowed = options.externalAllowed ?? true;
  state.execute.mockResolvedValue([
    {
      id: sourceWithPii.id,
      documentId: sourceWithPii.documentId,
      content: sourceWithPii.content,
      documentVersionId: sourceWithPii.documentVersionId,
      title: sourceWithPii.title,
      version: sourceWithPii.version,
      classification: sourceWithPii.classification,
      documentType: sourceWithPii.documentType,
      status: "ACTIVE",
      versionStatus: "ACTIVE",
      processingStatus: "INDEX_READY",
      ownerId: USER_ID,
      departmentId: ORG_ID,
      effectiveAt: "2026-01-01T00:00:00Z",
      pageNumber: 1,
      sheetName: null,
      section: "1.1",
      heading: sourceWithPii.heading,
      externalAllowed
    }
  ]);

  const policyMap = new Map([[DOC_SME_ID, policySme]]);
  vi.spyOn(policyLoader, "loadDocumentAccessPolicies").mockResolvedValue(policyMap);
  vi.spyOn(policyLoader, "loadUserAccessPrincipalV2").mockResolvedValue(syntheticPrincipal);
  vi.spyOn(policyLoader, "loadAuthorizationContext").mockResolvedValue(syntheticContext);

  state.select.mockImplementation(() => {
    let currentTable: unknown = undefined;
    const chain = mockChain([], "select");
    const origFrom = chain.from;
    chain.from = (table: unknown) => {
      currentTable = table;
      return origFrom(table);
    };
    chain.then = ((resolve, reject) => {
      let rows: unknown[] = [];
      if (currentTable === conversations) {
        rows = [{ id: CONV_ID, userId: userEmployee.id, status: "ACTIVE" }];
      } else if (currentTable === messages || currentTable === cases) {
        rows = [];
      }
      return Promise.resolve(rows).then(resolve, reject);
    }) as typeof chain.then;
    return chain;
  });

  state.insert.mockImplementation(() => mockChain([{ id: "msg-trace-mock" }], "insert"));
  state.update.mockImplementation(() => mockChain([], "update"));
  state.delete.mockImplementation(() => mockChain([], "delete"));

  const retrieverMock = async (user: AuthenticatedUser, query: string) =>
    retrieve(user, query, {
      candidates: [sourceWithPii],
      reranker: { rerank: vi.fn(async (_q, s) => ({ rankedSources: s })) } as unknown as Parameters<
        typeof retrieve
      >[2] extends { reranker?: infer R }
        ? R
        : never,
      authorizationOptions: {
        policyMap,
        principalV2: syntheticPrincipal,
        orgContext: syntheticContext
      }
    });

  return { retrieverMock, policyMap };
}

function createValidAnswer(text: string, citationIds: string[] = []) {
  return JSON.stringify({
    issueIdentified: "Xử lý yêu cầu",
    assessment: { text, citationIds },
    recommendedHandling: citationIds.length ? [{ text: "Xử lý hồ sơ tín dụng", citationIds }] : [],
    missingInformation: [],
    warnings: [],
    escalation: null,
    groundingStatus: "STRONG",
    citations: citationIds,
    conflictState: { detected: false, citationIds: [], reason: "" }
  });
}

// ── Test Suite: Đợt 03 ────────────────────────────────────────────────────────
describe("Đợt 03 — PII, Quét Tệp và Telemetry: Ranh Giới và Lỗi Dịch Vụ", { timeout: 60000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    recordedDbCalls.length = 0;
    state.execute.mockReset();
    state.select.mockReset();
    state.update.mockReset();
    state.delete.mockReset();
    state.insert.mockReset();
    state.transaction.mockReset();

    state.select.mockImplementation(() => mockChain([]));
    state.update.mockImplementation((table) => mockChain([], "update", table));
    state.delete.mockImplementation((table) => mockChain([], "delete", table));
    state.insert.mockImplementation((table) => mockChain([{ id: "msg-synthetic-001" }], "insert", table));
    state.execute.mockResolvedValue([]);
    state.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      return await callback(state);
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. T232: Mở Rộng Corpus PII Synthetic (Việt & Anh, Đa Định Dạng, Âm Tính)
  // ═══════════════════════════════════════════════════════════════════════════
  describe("1. T232 — Expanded Vietnamese & English PII Corpus Benchmark", () => {
    const adapter = new PresidioPiiGuardAdapter();

    it("evaluates complete 24-case benchmark dataset: 24/24 exact-mask accuracy & entity-type multiset frequency metrics", async () => {
      let totalTruePositives = 0;
      let totalFalsePositives = 0;
      let totalFalseNegatives = 0;
      let exactMaskMatches = 0;

      const batchResults = await adapter.maskBatch(presidioBenchmarkDataset.map((tc) => tc.input));

      for (let i = 0; i < presidioBenchmarkDataset.length; i++) {
        const testCase = presidioBenchmarkDataset[i];
        const result = batchResults[i];

        // 1. Exact full-sentence masking match (case accuracy)
        if (result.maskedText === testCase.expectedMaskedText) {
          exactMaskMatches++;
        }

        // 2. Entity-Type Multiset Matching using shared helper (type-level count, NOT span localization)
        const metrics = computeEntityTypeMultisetMetrics(testCase.expectedEntities, result.detectedEntities);
        totalTruePositives += metrics.truePositives;
        totalFalsePositives += metrics.falsePositives;
        totalFalseNegatives += metrics.falseNegatives;
      }

      const overallPrecision = totalTruePositives / (totalTruePositives + totalFalsePositives || 1);
      const overallRecall = totalTruePositives / (totalTruePositives + totalFalseNegatives || 1);
      const overallF1 = (2 * overallPrecision * overallRecall) / (overallPrecision + overallRecall || 1);

      // Primary benchmark gate: Exact-mask case accuracy is 24/24 (100%) on synthetic banking dataset
      expect(presidioBenchmarkDataset.length).toBe(24);
      expect(exactMaskMatches).toBe(24);

      // Secondary benchmark metrics: Entity-type multiset frequency metrics (type-level, non-span)
      // Note: This metric measures entity-type frequency multiset alignment; it does NOT measure token/span localization [start, end].
      expect(overallPrecision).toBe(1.0);
      expect(overallRecall).toBe(1.0);
      expect(overallF1).toBe(1.0);
    });

    it("verifies shared entity-type multiset scorer resists overcounting using same helper (counterexample probe)", () => {
      // Counterexample from B03-03: 1 ground truth entity + 2 detections of same type
      const testCase = {
        expectedEntities: [{ entityType: "VN_PHONE" }]
      };
      const result = {
        detectedEntities: [
          { entityType: "VN_PHONE", start: 0, end: 10 },
          { entityType: "VN_PHONE", start: 30, end: 40 }
        ]
      };

      const metrics = computeEntityTypeMultisetMetrics(testCase.expectedEntities, result.detectedEntities);

      // Scorer must compute TP=1, FP=1, FN=0, Precision=0.5 (demonstrating 1-to-1 matching resistance to overcounting bug)
      expect(metrics.truePositives).toBe(1);
      expect(metrics.falsePositives).toBe(1);
      expect(metrics.falseNegatives).toBe(0);
      expect(metrics.precision).toBe(0.5);
    });

    it("verifies negative false-positive resistance on currencies, dates, contract numbers and regulation codes", async () => {
      const negativeSamples = [
        "Hạn mức thấu chi 500,000,000 VND và mức phí 100000 VND.",
        "Quyết định có hiệu lực từ ngày 17/04/2023 đến 01/07/2023.",
        "Căn cứ Quyết định QD-1234/NHNN và thông tư TT-01/2024/TT-NHNN.",
        "Hợp đồng tín dụng số HD-TD-2026/01 và phụ lục 20240930."
      ];

      const batchResults = await adapter.maskBatch(negativeSamples);
      for (let i = 0; i < negativeSamples.length; i++) {
        expect(batchResults[i].maskedText).toBe(negativeSamples[i]);
        expect(batchResults[i].detectedEntities).toHaveLength(0);
      }
    });

    it("verifies multi-entity banking strings mask all entity spans accurately without mangling surrounding text", async () => {
      const complexText =
        "Khách hàng Nguyễn Văn A, CCCD: 001099012345, SĐT: 0912.345.678, email: support@vietabank.com.vn, chuyển 50,000,000 VND vào STK: 1029384756 qua thẻ Napas: 9704-1234-5678-9012.";
      const [res] = await adapter.maskBatch([complexText]);

      expect(res.maskedText).toBe(
        "Khách hàng Nguyễn Văn A, CCCD: <PII_CCCD>, SĐT: <PII_PHONE>, email: <PII_EMAIL>, chuyển 50,000,000 VND vào STK: <PII_ACCOUNT> qua thẻ Napas: <PII_CARD>."
      );
      expect(res.detectedEntities.length).toBe(5);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. T233: Benchmark Presidio, Runtime Availability & Fail-Closed Boundary
  // ═══════════════════════════════════════════════════════════════════════════
  describe("2. T233 — Presidio Runtime Availability & Fail-Closed Guard", () => {
    it("detects real local Python Presidio environment as available (REAL-RUNTIME-VALIDATED)", async () => {
      const status = await isPresidioAvailable();
      expect(status.available).toBe(true);
      expect(status.analyzerVersion).toBeDefined();
      expect(status.anonymizerVersion).toBeDefined();
    });

    it("fails closed with PREVENTED_PII_LEAK_ON_GUARD_FAILURE when Python binary fails; raw text NEVER leaked in error", async () => {
      const failingAdapter = new PresidioPiiGuardAdapter({
        pythonExecutable: "non-existent-python-binary-fail"
      });

      const rawPiiText = "Khách hàng SĐT 0912.345.678 và CCCD 001099012345";
      await expect(failingAdapter.mask(rawPiiText)).rejects.toThrow(PiiGuardError);

      try {
        await failingAdapter.mask(rawPiiText);
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(PiiGuardError);
        const piiErr = err as PiiGuardError;
        expect(piiErr.code).toBe("PREVENTED_PII_LEAK_ON_GUARD_FAILURE");
        expect(piiErr.message).not.toContain("0912.345.678");
        expect(piiErr.message).not.toContain("001099012345");
      }
    });

    it("fails closed with PII_GUARD_TIMEOUT on process timeout; raw text NEVER leaked in error", async () => {
      const timeoutAdapter = new PresidioPiiGuardAdapter({
        timeoutMs: 1
      });

      const rawPiiText = "Khách hàng STK 1029384756 yêu cầu khóa thẻ 9704-1234-5678-9012";
      await expect(timeoutAdapter.mask(rawPiiText)).rejects.toThrow(PiiGuardError);

      try {
        await timeoutAdapter.mask(rawPiiText);
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(PiiGuardError);
        const piiErr = err as PiiGuardError;
        expect(piiErr.code).toBe("PII_GUARD_TIMEOUT");
        expect(piiErr.message).not.toContain("1029384756");
        expect(piiErr.message).not.toContain("9704-1234-5678-9012");
      }
    });

    it("ensures NoopPiiGuardAdapter is strictly restricted to PII_GUARD=off and never used as fallback for Presidio failures", () => {
      const offAdapter = getPiiGuardAdapter("off");
      expect(offAdapter).toBeInstanceOf(NoopPiiGuardAdapter);
      expect(offAdapter.engineName).toBe("off");

      const presidioAdapter = getPiiGuardAdapter("presidio");
      expect(presidioAdapter).toBeInstanceOf(PresidioPiiGuardAdapter);
      expect(presidioAdapter.engineName).toBe("presidio");
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. T234: Scanner Availability, ClamAV Daemon Status & Fail-Closed Quarantine
  // ═══════════════════════════════════════════════════════════════════════════
  describe("3. T234 — Scanner Availability, Status & Fail-Closed Quarantine", () => {
    it("truthfully identifies ClamAV daemon status metadata as UNMEASURED / NOT-LIVE-VALIDATED", () => {
      const metadata: ClamAvValidationMetadata = {
        scannerEngine: "clamav",
        realClamAvValidated: false,
        actualClamAvVersion: null,
        daemonOrCliMode: "offline",
        cleanRealScanPassed: false,
        eicarRealScanPassed: false,
        detectedSignature: null,
        realAverageLatencyMs: null,
        fallbackUsed: false,
        validationEnvironment: "Windows 11 (UNMEASURED / NOT-LIVE-VALIDATED; native host clamd unverified; simulated via deterministic harness)"
      };

      const validation = validateClamAvReportMetadata(metadata);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it("rejects falsely claiming real ClamAV validation when engine is offline", () => {
      const falseClaimMetadata: ClamAvValidationMetadata = {
        scannerEngine: "clamav",
        realClamAvValidated: true, // FALSE CLAIM
        actualClamAvVersion: "ClamAV 1.0.0 (simulated)",
        daemonOrCliMode: "offline",
        cleanRealScanPassed: true,
        eicarRealScanPassed: true,
        detectedSignature: "EICAR-TEST",
        realAverageLatencyMs: 0,
        fallbackUsed: false,
        validationEnvironment: "Simulated"
      };

      const validation = validateClamAvReportMetadata(falseClaimMetadata);
      expect(validation.valid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
      expect(validation.errors.some((e) => e.includes("daemonOrCliMode='offline'"))).toBe(true);
    });

    it("fails closed on daemon unavailable: file remains quarantined and ScannerSecurityError is thrown", async () => {
      const storage = new MemoryStorage();
      const quarantineKey = "quarantine/test-uuid/document.pdf";
      await storage.put(quarantineKey, new TextEncoder().encode("Test content"), "application/pdf");

      const offlineScanner = new ClamAvFileScanner(storage, {
        host: "127.0.0.1",
        port: 39999, // Unused port simulating daemon outage
        timeoutMs: 500
      });

      await expect(
        offlineScanner.scan({
          storageKey: quarantineKey,
          mimeType: "application/pdf",
          fileName: "document.pdf"
        })
      ).rejects.toThrow(ScannerSecurityError);

      try {
        await offlineScanner.scan({
          storageKey: quarantineKey,
          mimeType: "application/pdf",
          fileName: "document.pdf"
        });
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(ScannerSecurityError);
        const scanErr = err as ScannerSecurityError;
        expect(["SCANNER_UNAVAILABLE", "SCANNER_TIMEOUT", "SCANNER_ERROR"]).toContain(scanErr.code);
      }

      // Assert: File was NOT moved to approved storage; it remains in quarantine
      expect(await storage.exists(quarantineKey)).toBe(true);
      expect(await storage.exists("approved/originals/document.pdf")).toBe(false);
    });

    it("distinguishes INFECTED (safe=false) from SCANNER_ERROR/UNAVAILABLE fail-closed handling", async () => {
      const storage = new MemoryStorage();

      // Custom scanner simulating INFECTED
      const infectedScanner = new ClamAvFileScanner(storage, {
        customScanner: async () => ({
          status: "INFECTED",
          signature: "Win.Test.EICAR_HDB-1_FOUND"
        })
      });

      const qKeyInfected = "quarantine/test/eicar.txt";
      await storage.put(qKeyInfected, new TextEncoder().encode(EICAR_TEST_STRING), "text/plain");

      const infectedResult = await infectedScanner.scan({
        storageKey: qKeyInfected,
        mimeType: "text/plain",
        fileName: "eicar.txt"
      });

      expect(infectedResult.status).toBe("INFECTED");
      expect(infectedResult.safe).toBe(false);
      expect(infectedResult.signature).toBe("Win.Test.EICAR_HDB-1_FOUND");

      // Custom scanner simulating ERROR
      const errorScanner = new ClamAvFileScanner(storage, {
        customScanner: async () => ({
          status: "ERROR",
          reason: "Engine parse error"
        })
      });

      const qKeyError = "quarantine/test/error.txt";
      await storage.put(qKeyError, new TextEncoder().encode("Corrupt"), "text/plain");

      await expect(
        errorScanner.scan({
          storageKey: qKeyError,
          mimeType: "text/plain",
          fileName: "error.txt"
        })
      ).rejects.toThrow(ScannerSecurityError);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. T235: Rà Soát Outbound Payload Với Provider Giả external=true
  // ═══════════════════════════════════════════════════════════════════════════
  describe("4. T235 — Outbound Production Path With External=true Provider Boundary", () => {
    const originalEnvPiiGuard = process.env.PII_GUARD;

    beforeEach(() => {
      process.env.PII_GUARD = "presidio";
    });

    afterEach(() => {
      process.env.PII_GUARD = originalEnvPiiGuard;
    });

    it("verifies full outbound payload masking with fake LLM external=true: zero raw PII transmitted, canonical source intact, attachment evidence verified", async () => {
      vi.stubEnv("PII_GUARD", "presidio");

      const llmCompleteSpy = vi.fn().mockImplementation(async () => {
        return {
          text: JSON.stringify({
            issueIdentified: "Quy trình đối chiếu hồ sơ tín dụng",
            assessment: { text: "Đã hoàn tất kiểm tra hồ sơ khách hàng.", citationIds: [sourceWithPii.id] },
            recommendedHandling: [{ text: "Kiểm tra định danh", citationIds: [sourceWithPii.id] }],
            missingInformation: [],
            warnings: [],
            escalation: null,
            groundingStatus: "STRONG",
            citations: [sourceWithPii.id],
            conflictState: { detected: false, citationIds: [], reason: "" }
          }),
          model: "fake-external-llm-v1"
        };
      });

      const fakeExternalLlm: LlmProvider = {
        name: "fake-external-provider",
        external: true, // CRITICAL FOR T235
        complete: llmCompleteSpy
      };

      const syntheticAttachmentText = `Hồ sơ đính kèm: Doanh nghiệp đăng ký MST: ${RAW_SENTINEL_TAX_ID} xin nâng hạn mức.`;

      // Mock DB boundaries with conversation containing prior user turn
      state.select.mockImplementation(() => {
        let currentTable: unknown = undefined;
        const chain = mockChain([], "select");
        const origFrom = chain.from;
        chain.from = (table: unknown) => {
          currentTable = table;
          return origFrom(table);
        };
        chain.then = ((resolve, reject) => {
          let rows: unknown[] = [];
          if (currentTable === conversations) {
            rows = [{ id: CONV_ID, userId: userEmployee.id, status: "ACTIVE" }];
          } else if (currentTable === messageAttachments) {
            rows = [
              {
                id: ATTACH_ID,
                messageId: "msg-001",
                text: syntheticAttachmentText,
                status: "READY",
                scanStatus: "COMPLETED",
                mimeType: "text/plain",
                storageKey: "storage/clean/attachment.txt"
              }
            ];
          } else if (currentTable === messages) {
            rows = [
              {
                id: "msg-prior-001",
                conversationId: CONV_ID,
                userId: userEmployee.id,
                role: "USER",
                content: `Trước đó khách hàng hỏi về số CCCD ${PRIOR_SENTINEL_CCCD} và SĐT ${PRIOR_SENTINEL_PHONE}`,
                createdAt: new Date("2026-10-28T07:55:00Z"),
                status: "COMPLETED"
              }
            ];
          } else if (currentTable === cases) {
            rows = [];
          }
          return Promise.resolve(rows).then(resolve, reject);
        }) as typeof chain.then;
        return chain;
      });

      state.insert.mockImplementation(() => mockChain([{ id: "msg-resp-001" }], "insert"));
      state.update.mockImplementation(() => mockChain([], "update"));
      state.delete.mockImplementation(() => mockChain([], "delete"));

      state.execute.mockResolvedValue([
        {
          id: sourceWithPii.id,
          documentId: sourceWithPii.documentId,
          content: sourceWithPii.content,
          documentVersionId: sourceWithPii.documentVersionId,
          title: sourceWithPii.title,
          version: sourceWithPii.version,
          classification: sourceWithPii.classification,
          documentType: sourceWithPii.documentType,
          status: "ACTIVE",
          versionStatus: "ACTIVE",
          processingStatus: "INDEX_READY",
          ownerId: USER_ID,
          departmentId: ORG_ID,
          effectiveAt: "2026-01-01T00:00:00Z",
          pageNumber: 1,
          sheetName: null,
          section: "1.1",
          heading: sourceWithPii.heading,
          externalAllowed: true
        }
      ]);

      const policyMap = new Map([[DOC_SME_ID, policySme]]);
      vi.spyOn(policyLoader, "loadDocumentAccessPolicies").mockResolvedValue(policyMap);
      vi.spyOn(policyLoader, "loadUserAccessPrincipalV2").mockResolvedValue(syntheticPrincipal);
      vi.spyOn(policyLoader, "loadAuthorizationContext").mockResolvedValue(syntheticContext);

      const userPrompt = `Quy trình kiểm tra số điện thoại ${RAW_SENTINEL_PHONE} và thẻ ${RAW_SENTINEL_CARD} của khách hàng`;

      // Execute conversation ask orchestration with external: true provider
      await ask(userEmployee, CONV_ID, userPrompt, {
        llm: fakeExternalLlm,
        rateLimitReserved: true,
        attachmentIds: [ATTACH_ID],
        retriever: async (user, query) =>
          retrieve(user, query, {
            candidates: [sourceWithPii],
            reranker: { rerank: vi.fn(async (_q, s) => ({ rankedSources: s })) } as unknown as Parameters<
              typeof retrieve
            >[2] extends { reranker?: infer R }
              ? R
              : never,
            authorizationOptions: {
              policyMap,
              principalV2: syntheticPrincipal,
              orgContext: syntheticContext
            }
          })
      });

      // 1. Assert external provider was invoked
      expect(llmCompleteSpy).toHaveBeenCalledOnce();

      // 2. Extract captured payload sent to external provider
      const sentMessages = llmCompleteSpy.mock.calls[0][0].messages;

      // MANDATORY AUDIT ASSERTION: ZERO raw PII sentinels transmitted in ANY message turn (B03-03)
      for (const msg of sentMessages) {
        expect(msg.content).not.toContain(RAW_SENTINEL_PHONE);
        expect(msg.content).not.toContain(RAW_SENTINEL_CARD);
        expect(msg.content).not.toContain(RAW_SENTINEL_EMAIL);
        expect(msg.content).not.toContain(RAW_SENTINEL_ACCOUNT);
        expect(msg.content).not.toContain(RAW_SENTINEL_CCCD);
        expect(msg.content).not.toContain(RAW_SENTINEL_TAX_ID);
        expect(msg.content).not.toContain(PRIOR_SENTINEL_PHONE);
        expect(msg.content).not.toContain(PRIOR_SENTINEL_CCCD);
      }

      // Check current user payload
      const userPayloadStr = sentMessages[1].content;
      const parsedPayload = JSON.parse(userPayloadStr);

      // MANDATORY PLACEHOLDER ASSERTIONS (Presidio <PII_*> or redactor [REDACTED_*])
      expect(userPayloadStr).toMatch(/(<PII_PHONE>|\[SDT_VN\]|\[REDACTED_PHONE\])/);
      expect(userPayloadStr).toMatch(/(<PII_CARD>|\[THE_THANH_TOAN\]|\[REDACTED_NUMBER\])/);
      expect(userPayloadStr).toMatch(/(<PII_ACCOUNT>|\[SO_TK_NH\]|\[REDACTED_ACCOUNT\])/);
      expect(userPayloadStr).toMatch(/(<PII_TAX_ID>|\[MA_SO_THUE\]|\[REDACTED_TAX_ID\])/);
      expect(userPayloadStr).toMatch(/(<PII_EMAIL>|\[EMAIL_ID\]|\[REDACTED_EMAIL\])/);

      // Verify prior user history is sanitized in outbound payload
      expect(parsedPayload.history).toBeDefined();
      const historyStr = JSON.stringify(parsedPayload.history);
      expect(historyStr).not.toContain(PRIOR_SENTINEL_PHONE);
      expect(historyStr).not.toContain(PRIOR_SENTINEL_CCCD);
      expect(historyStr).toMatch(/(<PII_CCCD>|\[SO_CCCD\]|\[REDACTED_CCCD\])/);
      expect(historyStr).toMatch(/(<PII_PHONE>|\[SDT_VN\]|\[REDACTED_PHONE\])/);

      // Assert attachment evidence was actually processed, included in payload and masked
      expect(parsedPayload.attachments).toHaveLength(1);
      expect(parsedPayload.attachments[0]).toMatch(/(<PII_TAX_ID>|\[MA_SO_THUE\]|\[REDACTED_TAX_ID\])/);
      expect(parsedPayload.attachments[0]).not.toContain(RAW_SENTINEL_TAX_ID);

      // Assert canonical source chunk in memory was NOT mutated by masking
      expect(sourceWithPii.content).toContain(RAW_SENTINEL_ACCOUNT);
      expect(sourceWithPii.content).toContain(RAW_SENTINEL_CCCD);
      expect(sourceWithPii.title).toContain(RAW_SENTINEL_ACCOUNT);
      expect(sourceWithPii.id).toBe("chunk-sme-001");
      expect(sourceWithPii.documentId).toBe(DOC_SME_ID);
      expect(sourceWithPii.documentVersionId).toBe("ver-sme-001");
      expect(sourceWithPii.version).toBe(1);
    });

    it("fails closed when source has externalAllowed=false in database: provider is NEVER invoked", async () => {
      const llmSpy = vi.fn();
      const fakeExternalLlm: LlmProvider = {
        name: "fake-external-provider",
        external: true,
        complete: llmSpy
      };

      const sourceExternalBlocked: Source = {
        ...sourceWithPii,
        id: "chunk-blocked-001",
        externalAllowed: true // Candidate claims externalAllowed: true
      };

      state.select.mockImplementation(() => {
        let currentTable: unknown = undefined;
        const chain = mockChain([], "select");
        const origFrom = chain.from;
        chain.from = (table: unknown) => {
          currentTable = table;
          return origFrom(table);
        };
        chain.then = ((resolve, reject) => {
          let rows: unknown[] = [];
          if (currentTable === conversations) {
            rows = [{ id: CONV_ID, userId: userEmployee.id, status: "ACTIVE" }];
          } else if (currentTable === messages || currentTable === cases) {
            rows = [];
          }
          return Promise.resolve(rows).then(resolve, reject);
        }) as typeof chain.then;
        return chain;
      });

      // B03-04 fix: DB query returns existing document chunk row, but with externalAllowed: false!
      // This separates missing row from explicit permission-based refusal in revalidateSources.
      state.execute.mockResolvedValue([
        {
          id: sourceExternalBlocked.id,
          documentId: sourceExternalBlocked.documentId,
          content: sourceExternalBlocked.content,
          documentVersionId: sourceExternalBlocked.documentVersionId,
          title: sourceExternalBlocked.title,
          version: sourceExternalBlocked.version,
          classification: sourceExternalBlocked.classification,
          documentType: sourceExternalBlocked.documentType,
          status: "ACTIVE",
          versionStatus: "ACTIVE",
          processingStatus: "INDEX_READY",
          ownerId: USER_ID,
          departmentId: ORG_ID,
          effectiveAt: "2026-01-01T00:00:00Z",
          pageNumber: 1,
          sheetName: null,
          section: "1.1",
          heading: sourceExternalBlocked.heading,
          externalAllowed: false // DB explicitly forbids external processing
        }
      ]);

      const policyMap = new Map([[DOC_SME_ID, policySme]]);
      vi.spyOn(policyLoader, "loadDocumentAccessPolicies").mockResolvedValue(policyMap);
      vi.spyOn(policyLoader, "loadUserAccessPrincipalV2").mockResolvedValue(syntheticPrincipal);
      vi.spyOn(policyLoader, "loadAuthorizationContext").mockResolvedValue(syntheticContext);

      const askResult = await ask(userEmployee, CONV_ID, "Quy trình kiểm tra hồ sơ", {
        llm: fakeExternalLlm,
        rateLimitReserved: true,
        retriever: async (user, query) =>
          retrieve(user, query, {
            candidates: [sourceExternalBlocked],
            authorizationOptions: {
              policyMap,
              principalV2: syntheticPrincipal,
              orgContext: syntheticContext
            }
          })
      });

      // Fail-closed verification: returns FAILED status and external provider receives ZERO calls
      expect(askResult.status).toBe("FAILED");
      expect(llmSpy).not.toHaveBeenCalled();
    });

    it("verifies vision/image gate: omits image with safe warning when consent absent, and executes analysis when consent granted", async () => {
      const describeImageSpy = vi.fn().mockResolvedValue({
        observation: "Hóa đơn VAT synthetic số 0012345 tổng thanh toán 15.000.000 VND.",
        model: "synthetic-vision-model",
        usage: { prompt_tokens: 120, completion_tokens: 60 }
      });

      const fakeVisionLlm: LlmProvider = {
        name: "fake-vision-provider",
        external: true,
        externalImageAllowed: true, // Provider supports vision
        describeImage: describeImageSpy,
        complete: vi.fn().mockResolvedValue({
          text: createValidAnswer("Đã phân tích hóa đơn thành công.")
        })
      };

      const mockImageBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
      vi.spyOn(objectStorage, "read").mockResolvedValue(mockImageBytes);

      state.select.mockImplementation(() => {
        let currentTable: unknown = undefined;
        const chain = mockChain([], "select");
        const origFrom = chain.from;
        chain.from = (table: unknown) => {
          currentTable = table;
          return origFrom(table);
        };
        chain.then = ((resolve, reject) => {
          let rows: unknown[] = [];
          if (currentTable === conversations) {
            rows = [{ id: CONV_ID, userId: userEmployee.id, status: "ACTIVE" }];
          } else if (currentTable === messageAttachments) {
            rows = [
              {
                id: ATTACH_ID,
                messageId: "msg-001",
                text: null, // Image has no extracted text
                status: "READY",
                scanStatus: "COMPLETED",
                mimeType: "image/png",
                storageKey: "storage/clean/invoice.png"
              }
            ];
          } else if (currentTable === messages || currentTable === cases) {
            rows = [];
          }
          return Promise.resolve(rows).then(resolve, reject);
        }) as typeof chain.then;
        return chain;
      });

      state.insert.mockImplementation(() => mockChain([{ id: "msg-img-001" }], "insert"));

      // ── Sub-case A: WITHOUT consent (allowExternalSyntheticImage: false) ──
      const resultWithoutConsent = await ask(userEmployee, CONV_ID, "Phân tích hình ảnh hóa đơn đính kèm", {
        llm: fakeVisionLlm,
        rateLimitReserved: true,
        attachmentIds: [ATTACH_ID],
        allowExternalSyntheticImage: false
      });

      // Prove image was NOT sent to describeImage
      expect(describeImageSpy).not.toHaveBeenCalled();
      // Prove user received safe warning about retained but unanalyzed image
      const feedbackWithoutConsent = [
        ...((resultWithoutConsent.response as { warnings?: string[] })?.warnings ?? []),
        (resultWithoutConsent.response as { notice?: string })?.notice ?? "",
        resultWithoutConsent.content ?? ""
      ].join(" ");
      expect(feedbackWithoutConsent).toMatch(/Ảnh được giữ lại; chưa thể phân tích|Image retained/i);

      // ── Sub-case B: WITH explicit consent (allowExternalSyntheticImage: true) ──
      describeImageSpy.mockClear();
      const resultWithConsent = await ask(userEmployee, CONV_ID, "Phân tích hình ảnh hóa đơn đính kèm", {
        llm: fakeVisionLlm,
        rateLimitReserved: true,
        attachmentIds: [ATTACH_ID],
        allowExternalSyntheticImage: true
      });

      // Prove describeImage WAS called once with image bytes and mimeType
      expect(describeImageSpy).toHaveBeenCalledOnce();
      expect(describeImageSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          bytes: mockImageBytes,
          mimeType: "image/png"
        })
      );
      // Prove warning was NOT generated since image was analyzed
      const feedbackWithConsent = [
        ...((resultWithConsent.response as { warnings?: string[] })?.warnings ?? []),
        (resultWithConsent.response as { notice?: string })?.notice ?? ""
      ].join(" ");
      expect(feedbackWithConsent).not.toMatch(/Ảnh được giữ lại; chưa thể phân tích|Image retained/i);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. T236: Ca Quét Bổ Sung (EICAR, Macro, Oversize, MIME Mismatch, Clean)
  // ═══════════════════════════════════════════════════════════════════════════
  describe("5. T236 — Extended Malware & File Upload Boundary Cases", () => {
    it("evaluates complete 14-case ClamAV benchmark dataset across clean, infected, false-positive and error categories", async () => {
      const storage = new MemoryStorage();

      const scanner = new ClamAvFileScanner(storage, {
        customScanner: async (bytes) => {
          const latin1 = Buffer.from(bytes).toString("latin1");
          if (latin1.includes("EICAR")) {
            return { status: "INFECTED", signature: "Win.Test.EICAR_HDB-1_FOUND" };
          }
          if (latin1.includes("vbaProject.bin") || latin1.includes("Sub AutoOpen")) {
            return { status: "INFECTED", signature: "Doc.Macro.VBA_FOUND (OFFICE_MACRO)" };
          }
          return { status: "CLEAN" };
        }
      });

      for (const testCase of clamavBenchmarkDataset) {
        const fileBytes = testCase.generateBytes();
        const key = `quarantine/benchmark/${testCase.fileName}`;
        await storage.put(key, fileBytes, testCase.mimeType);

        if (testCase.category === "scanner_error") {
          // Scanner errors simulate error/unavailable
          const errScanner = new ClamAvFileScanner(storage, {
            customScanner: async () => ({
              status: testCase.expectedStatus === "UNAVAILABLE" ? "UNAVAILABLE" : "ERROR",
              reason: "Simulated scanner failure"
            })
          });

          await expect(
            errScanner.scan({
              storageKey: key,
              mimeType: testCase.mimeType,
              fileName: testCase.fileName
            })
          ).rejects.toThrow(ScannerSecurityError);
        } else {
          const res = await scanner.scan({
            storageKey: key,
            mimeType: testCase.mimeType,
            fileName: testCase.fileName
          });

          expect(res.status).toBe(testCase.expectedStatus);
          expect(res.safe).toBe(testCase.expectedSafe);
          if (testCase.expectedSignature) {
            expect(res.signature).toContain(testCase.expectedSignature);
          }
        }
      }
    });

    it("verifies DevelopmentFileScanner detects EICAR and macro signatures without daemon dependency", async () => {
      const storage = new MemoryStorage();
      const devScanner = new DevelopmentFileScanner(storage);

      // 1. EICAR detection
      const eicarKey = "quarantine/test/eicar.txt";
      await storage.put(eicarKey, new TextEncoder().encode(EICAR_TEST_STRING), "text/plain");

      const eicarResult = await devScanner.scan({
        storageKey: eicarKey,
        mimeType: "text/plain",
        fileName: "eicar.txt"
      });
      expect(eicarResult.status).toBe("INFECTED");
      expect(eicarResult.safe).toBe(false);

      // 2. Macro detection
      const macroKey = "quarantine/test/macro.docm";
      await storage.put(
        macroKey,
        new Uint8Array([0x50, 0x4b, 0x03, 0x04, ...new TextEncoder().encode("vbaProject.bin malicious macro code")]),
        "application/vnd.ms-word.document.macroEnabled.12"
      );

      const macroResult = await devScanner.scan({
        storageKey: macroKey,
        mimeType: "application/vnd.ms-word.document.macroEnabled.12",
        fileName: "macro.docm"
      });
      expect(macroResult.status).toBe("INFECTED");
      expect(macroResult.safe).toBe(false);

      // 3. Clean file
      const cleanKey = "quarantine/test/clean.txt";
      await storage.put(cleanKey, new TextEncoder().encode("Hồ sơ sạch 100%"), "text/plain");

      const cleanResult = await devScanner.scan({
        storageKey: cleanKey,
        mimeType: "text/plain",
        fileName: "clean.txt"
      });
      expect(cleanResult.status).toBe("CLEAN");
      expect(cleanResult.safe).toBe(true);
    });

    it("rejects files exceeding default 25MB safety bound (26,214,401 bytes)", async () => {
      const storage = new MemoryStorage();
      // Default ClamAvFileScanner uses DEFAULT_MAX_FILE_SIZE = 25 * 1024 * 1024 (26,214,400 bytes)
      const scanner = new ClamAvFileScanner(storage);

      const largeKey = "quarantine/test/oversize-25mb.pdf";
      const largeBytes = new Uint8Array(25 * 1024 * 1024 + 1); // 25MB + 1 byte
      await storage.put(largeKey, largeBytes, "application/pdf");

      const res = await scanner.scan({
        storageKey: largeKey,
        mimeType: "application/pdf",
        fileName: "oversize-25mb.pdf"
      });

      expect(res.safe).toBe(false);
      expect(res.status).toBe("ERROR");
      expect(res.failureReason).toBe("FILE_TOO_LARGE_FOR_SCANNER");
      expect(res.reason).toContain("exceeds maximum allowed scan size");
    });

    it("rejects files exceeding configurable max file size bound (e.g. 1MB custom limit)", async () => {
      const storage = new MemoryStorage();
      const scanner = new ClamAvFileScanner(storage, {
        maxFileSize: 1024 * 1024 // Custom 1MB limit for verification
      });

      const largeKey = "quarantine/test/oversize-1mb.pdf";
      const largeBytes = new Uint8Array(2 * 1024 * 1024); // 2MB
      await storage.put(largeKey, largeBytes, "application/pdf");

      const res = await scanner.scan({
        storageKey: largeKey,
        mimeType: "application/pdf",
        fileName: "oversize-1mb.pdf"
      });

      expect(res.safe).toBe(false);
      expect(res.status).toBe("ERROR");
      expect(res.failureReason).toBe("FILE_TOO_LARGE_FOR_SCANNER");
      expect(res.reason).toContain("exceeds maximum allowed scan size");
    });

    it("factory validates environment configuration and enforces engine selection rules", () => {
      const storage = new MemoryStorage();

      // Explicit clamav mode returns ClamAvFileScanner
      const clamavScanner = getFileScanner(storage, "clamav");
      expect(clamavScanner).toBeInstanceOf(ClamAvFileScanner);

      // Explicit dev mode returns DevelopmentFileScanner
      const devScanner = getFileScanner(storage, "dev");
      expect(devScanner).toBeInstanceOf(DevelopmentFileScanner);

      // Invalid mode throws error
      expect(() =>
        getFileScanner(storage, "invalid_mode" as unknown as Parameters<typeof getFileScanner>[1])
      ).toThrow("Invalid scanner configuration");
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. T238: Observability, Telemetry Allowlist & Failure Isolation
  // ═══════════════════════════════════════════════════════════════════════════
  describe("6. T238 — Telemetry Sanitization, Allowlist Guard & Failure Isolation", () => {
    it("scrubs dirty telemetry payloads: drops unallowed keys, scrubs PII/secrets, and keeps allowed metadata", () => {
      const dirtyPayload: Record<string, unknown> = {
        // Legitimate allowlisted keys
        traceId: "tr-001",
        candidateCount: 5,
        totalLatencyMs: 120,
        provider: "mock-llm",
        model: "vab-ai-v1",
        status: "SUCCESS",
        piiEntityTypes: ["VN_PHONE", "EMAIL_ADDRESS"],

        // Unallowed keys that must be dropped
        rawPrompt: "Khách hàng SĐT 0912345678 yêu cầu tra soát STK 1029384756",
        rawResponse: "Câu trả lời chi tiết chứa dữ liệu ngân hàng nội bộ...",
        sqlQuery: "SELECT * FROM user_org_assignments WHERE user_id = 'xxx'",
        unauthorizedInternalTrace: { debugMemory: [1, 2, 3] },

        // Allowed key containing sensitive secret / PII string that must be scrubbed
        routingReason: "Authorization failure for email user@vietabank.com.vn with key sk-live-1234567890123456",

        // Long string exceeding 200 chars that must be dropped
        classification: "INTERNAL_SOP_".repeat(20)
      };

      const result = sanitizeTelemetryMetadata(dirtyPayload);

      // 1. Unallowed keys must be DROPPED
      expect(result.sanitized.rawPrompt).toBeUndefined();
      expect(result.sanitized.rawResponse).toBeUndefined();
      expect(result.sanitized.sqlQuery).toBeUndefined();
      expect(result.sanitized.unauthorizedInternalTrace).toBeUndefined();
      expect(result.droppedCount).toBeGreaterThanOrEqual(4);

      // 2. Sensitive values in allowed keys must be SCRUBBED to [SCRUBBED_SENSITIVE]
      expect(result.sanitized.routingReason).toBe("[SCRUBBED_SENSITIVE]");
      expect(result.sensitiveScrubbedCount).toBeGreaterThanOrEqual(1);

      // 3. String exceeding 200 chars dropped
      expect(result.sanitized.classification).toBeUndefined();

      // 4. Permitted safe metadata keys are preserved
      expect(result.sanitized.traceId).toBe("tr-001");
      expect(result.sanitized.candidateCount).toBe(5);
      expect(result.sanitized.totalLatencyMs).toBe(120);
      expect(result.sanitized.provider).toBe("mock-llm");
      expect(result.sanitized.model).toBe("vab-ai-v1");
      expect(result.sanitized.status).toBe("SUCCESS");
      expect(result.sanitized.piiEntityTypes).toEqual(["VN_PHONE", "EMAIL_ADDRESS"]);
    });

    it("verifies pseudonymizeId creates stable one-way cryptographic pseudonyms without exposing internal UUIDs", () => {
      const rawUserId = "20000000-0000-4000-8000-000000000001";
      const pseudonym1 = pseudonymizeId(rawUserId, "u");
      const pseudonym2 = pseudonymizeId(rawUserId, "u");

      // Stable determinism
      expect(pseudonym1).toBe(pseudonym2);

      // Prefix and format
      expect(pseudonym1.startsWith("u_")).toBe(true);

      // Does NOT reveal raw UUID
      expect(pseudonym1).not.toContain(rawUserId);
      expect(pseudonym1).toHaveLength(14); // "u_" + 12 hex chars
    });

    it("verifies failure isolation on startTrace error: fallback to Noop adapter, startTrace called, ask() completes", async () => {
      const startTraceSpy = vi.fn().mockImplementation(() => {
        throw new Error("Telemetry service startTrace connection timeout");
      });

      const faultyAdapter: ObservabilityAdapter = {
        name: "faulty-start-trace",
        startTrace: startTraceSpy,
        flush: vi.fn(),
        shutdown: vi.fn()
      };

      state.select.mockImplementation(() => {
        let currentTable: unknown = undefined;
        const chain = mockChain([], "select");
        const origFrom = chain.from;
        chain.from = (table: unknown) => {
          currentTable = table;
          return origFrom(table);
        };
        chain.then = ((resolve, reject) => {
          let rows: unknown[] = [];
          if (currentTable === conversations) {
            rows = [{ id: CONV_ID, userId: userEmployee.id, status: "ACTIVE" }];
          } else if (currentTable === messages || currentTable === cases) {
            rows = [];
          }
          return Promise.resolve(rows).then(resolve, reject);
        }) as typeof chain.then;
        return chain;
      });

      state.insert.mockImplementation(() => mockChain([{ id: "msg-trace-001" }], "insert"));

      const fakeLlm: LlmProvider = {
        name: "fake-local",
        external: false,
        complete: vi.fn().mockResolvedValue({
          text: createValidAnswer("Phản hồi bình thường khi telemetry lỗi.")
        })
      };

      const result = await ask(userEmployee, CONV_ID, "Câu hỏi kiểm tra", {
        llm: fakeLlm,
        rateLimitReserved: true,
        observability: faultyAdapter,
        retriever: vi.fn().mockResolvedValue({ sources: [], vectorFailed: false, embeddingTokens: 0 })
      });

      expect(startTraceSpy).toHaveBeenCalledOnce();
      expect(result.status).toBe("COMPLETE");
      expect(result.content).toBeDefined();
    });

    it("verifies failure isolation on synchronous trace methods across the complete internal knowledge pipeline (all 6 methods called & thrown)", async () => {
      vi.stubEnv("PII_GUARD", "presidio");
      const { retrieverMock } = setupKnowledgeMock();

      const recordRetrievalSpy = vi.fn().mockImplementation(() => {
        throw new Error("Sink error on recordRetrieval");
      });
      const recordAuthorizationSpy = vi.fn().mockImplementation(() => {
        throw new Error("Sink error on recordAuthorization");
      });
      const recordRerankingSpy = vi.fn().mockImplementation(() => {
        throw new Error("Sink error on recordReranking");
      });
      const recordPiiGuardSpy = vi.fn().mockImplementation(() => {
        throw new Error("Sink error on recordPiiGuard");
      });
      const recordProviderCallSpy = vi.fn().mockImplementation(() => {
        throw new Error("Sink error on recordProviderCall");
      });
      const recordGroundingSpy = vi.fn().mockImplementation(() => {
        throw new Error("Sink error on recordGrounding");
      });
      const completeSpy = vi.fn().mockResolvedValue(undefined);
      const failSpy = vi.fn().mockResolvedValue(undefined);

      const throwingTraceContext: ObservabilityTraceContext = {
        traceId: "tr-faulty-sync-all",
        recordRetrieval: recordRetrievalSpy,
        recordAuthorization: recordAuthorizationSpy,
        recordReranking: recordRerankingSpy,
        recordPiiGuard: recordPiiGuardSpy,
        recordProviderCall: recordProviderCallSpy,
        recordGrounding: recordGroundingSpy,
        complete: completeSpy,
        fail: failSpy
      };

      const faultyAdapter: ObservabilityAdapter = {
        name: "faulty-sync-methods",
        startTrace: vi.fn().mockReturnValue(throwingTraceContext),
        flush: vi.fn(),
        shutdown: vi.fn()
      };

      const fakeLlm: LlmProvider = {
        name: "fake-local",
        external: false,
        complete: vi.fn().mockResolvedValue({
          text: createValidAnswer("Phản hồi an toàn khi sync trace ném lỗi.", [sourceWithPii.id])
        })
      };

      const result = await ask(
        userEmployee,
        CONV_ID,
        "Quy trình xác minh hồ sơ tín dụng doanh nghiệp SME",
        {
          llm: fakeLlm,
          rateLimitReserved: true,
          observability: faultyAdapter,
          retriever: retrieverMock
        }
      );

      // Verify that EVERY synchronous telemetry method was actually called in production
      expect(recordRetrievalSpy).toHaveBeenCalledOnce();
      expect(recordAuthorizationSpy).toHaveBeenCalledOnce();
      expect(recordRerankingSpy).toHaveBeenCalledOnce();
      expect(recordPiiGuardSpy).toHaveBeenCalledOnce();
      expect(recordProviderCallSpy).toHaveBeenCalledOnce();
      expect(recordGroundingSpy).toHaveBeenCalledOnce();

      // Verify completion succeeded and failure was NOT called
      expect(completeSpy).toHaveBeenCalledOnce();
      expect(failSpy).not.toHaveBeenCalled();

      // Verify the business response was NOT disrupted by telemetry failures
      expect(result.status).toBe("COMPLETE");
      expect(result.content).toBeDefined();
    });

    it("verifies failure isolation on asynchronous complete() rejection on success path: ask() completes cleanly without unhandled rejection", async () => {
      vi.stubEnv("PII_GUARD", "presidio");
      const { retrieverMock } = setupKnowledgeMock();

      const completeSpy = vi.fn().mockRejectedValue(new Error("Async ingestion pipeline connection dropped"));
      const failSpy = vi.fn().mockResolvedValue(undefined);

      const rejectingTraceContext: ObservabilityTraceContext = {
        traceId: "tr-faulty-async-complete",
        recordRetrieval: vi.fn(),
        recordAuthorization: vi.fn(),
        recordReranking: vi.fn(),
        recordPiiGuard: vi.fn(),
        recordProviderCall: vi.fn(),
        recordGrounding: vi.fn(),
        complete: completeSpy,
        fail: failSpy
      };

      const faultyAdapter: ObservabilityAdapter = {
        name: "faulty-async-complete",
        startTrace: vi.fn().mockReturnValue(rejectingTraceContext),
        flush: vi.fn(),
        shutdown: vi.fn()
      };

      const fakeLlm: LlmProvider = {
        name: "fake-local",
        external: false,
        complete: vi.fn().mockResolvedValue({
          text: createValidAnswer("Phản hồi an toàn khi async complete reject.", [sourceWithPii.id])
        })
      };

      const result = await ask(
        userEmployee,
        CONV_ID,
        "Quy trình xác minh hồ sơ tín dụng doanh nghiệp SME",
        {
          llm: fakeLlm,
          rateLimitReserved: true,
          observability: faultyAdapter,
          retriever: retrieverMock
        }
      );

      expect(completeSpy).toHaveBeenCalledOnce();
      expect(failSpy).not.toHaveBeenCalled();
      expect(result.status).toBe("COMPLETE");
      expect(result.content).toBeDefined();
    });

    it("verifies failure isolation on asynchronous fail() rejection on business/provider failure path: original FAILED status preserved, fail called, error not swallowed into false success", async () => {
      vi.stubEnv("PII_GUARD", "presidio");
      const { retrieverMock } = setupKnowledgeMock();

      const failSpy = vi.fn().mockRejectedValue(new Error("Async fail report endpoint unreachable"));
      const completeSpy = vi.fn().mockResolvedValue(undefined);

      const rejectingTraceContext: ObservabilityTraceContext = {
        traceId: "tr-faulty-async-fail",
        recordRetrieval: vi.fn(),
        recordAuthorization: vi.fn(),
        recordReranking: vi.fn(),
        recordPiiGuard: vi.fn(),
        recordProviderCall: vi.fn(),
        recordGrounding: vi.fn(),
        complete: completeSpy,
        fail: failSpy
      };

      const faultyAdapter: ObservabilityAdapter = {
        name: "faulty-async-fail",
        startTrace: vi.fn().mockReturnValue(rejectingTraceContext),
        flush: vi.fn(),
        shutdown: vi.fn()
      };

      // Injected business failure: LLM provider throws error
      const injectedProviderError = new Error("LLM provider timeout or 503 Service Unavailable");
      const fakeFailingLlm: LlmProvider = {
        name: "fake-failing-llm",
        external: false,
        complete: vi.fn().mockRejectedValue(injectedProviderError)
      };

      const result = await ask(
        userEmployee,
        CONV_ID,
        "Quy trình xác minh hồ sơ tín dụng doanh nghiệp SME",
        {
          llm: fakeFailingLlm,
          rateLimitReserved: true,
          observability: faultyAdapter,
          retriever: retrieverMock
        }
      );

      // 1. Assert trace.fail() was genuinely invoked with original business error & latency
      expect(failSpy).toHaveBeenCalledOnce();
      expect(failSpy).toHaveBeenCalledWith(injectedProviderError, expect.any(Number));

      // 2. Assert trace.complete() was invoked recording the FAILED status
      expect(completeSpy).toHaveBeenCalledOnce();
      expect(completeSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "FAILED",
          totalLatencyMs: expect.any(Number)
        })
      );

      // 3. CRITICAL CONTRACT: Telemetry rejection does NOT convert a business failure into a success
      expect(result.status).toBe("FAILED");
      expect(result.content).toBe("Chưa tìm thấy đủ tài liệu nội bộ được phê duyệt để đưa ra hướng dẫn đáng tin cậy.");
      if (result.response && result.response.kind === "GROUNDED") {
        expect(result.response.warnings).toContain("Yêu cầu chưa thể hoàn tất an toàn. Vui lòng thử lại.");
      }
    });

    it("verifies InMemoryObservabilityAdapter sinks zero sentinels across prompt, canonical sources, LLM response & secret keys while preserving safe telemetry metadata", async () => {
      vi.stubEnv("PII_GUARD", "presidio");
      const { retrieverMock } = setupKnowledgeMock();
      const memoryCollector = new InMemoryObservabilityAdapter();

      const FAKE_SECRET_API_KEY = "vab-sec-key-998877665544";

      // LLM response contains PII card, tax id, and cites canonical source
      const fakeLlm: LlmProvider = {
        name: "fake-knowledge-llm",
        external: false,
        complete: vi.fn().mockResolvedValue({
          text: createValidAnswer(
            `Xác nhận thẻ ${RAW_SENTINEL_CARD} và MST ${RAW_SENTINEL_TAX_ID} đã được đối chiếu an toàn.`,
            [sourceWithPii.id]
          ),
          routingReason: `Authorized via key ${FAKE_SECRET_API_KEY}`
        })
      };

      // Prompt contains phone and CCCD sentinels
      const sensitivePrompt = `Quy trình kiểm tra số điện thoại ${RAW_SENTINEL_PHONE} và CCCD ${RAW_SENTINEL_CCCD}`;

      const askResult = await ask(userEmployee, CONV_ID, sensitivePrompt, {
        llm: fakeLlm,
        rateLimitReserved: true,
        observability: memoryCollector,
        retriever: retrieverMock
      });

      expect(askResult.status).toBe("COMPLETE");

      const traces = memoryCollector.getTraces();
      expect(traces.length).toBeGreaterThanOrEqual(1);

      const capturedTrace = traces[0];
      const traceDump = JSON.stringify(capturedTrace);

      // 1. PRECONDITION VERIFICATION: Pipeline components were actually executed
      expect(capturedTrace.spans.some((s) => s.name === "retrieval")).toBe(true);
      expect(capturedTrace.spans.some((s) => s.name === "authorization")).toBe(true);
      expect(capturedTrace.spans.some((s) => s.name === "reranking")).toBe(true);
      expect(capturedTrace.spans.some((s) => s.name === "pii_guard")).toBe(true);
      expect(capturedTrace.spans.some((s) => s.name === "grounding")).toBe(true);
      expect(capturedTrace.generations.some((g) => g.name === "provider_call")).toBe(true);

      // 2. MANDATORY PRIVACY AUDIT: ZERO sentinels reach the telemetry sink
      // From user prompt:
      expect(traceDump).not.toContain(RAW_SENTINEL_PHONE);
      expect(traceDump).not.toContain(RAW_SENTINEL_CCCD);
      // From canonical source chunk:
      expect(traceDump).not.toContain(RAW_SENTINEL_ACCOUNT);
      expect(traceDump).not.toContain(RAW_SENTINEL_EMAIL);
      // From provider response:
      expect(traceDump).not.toContain(RAW_SENTINEL_CARD);
      expect(traceDump).not.toContain(RAW_SENTINEL_TAX_ID);
      // From secret API key:
      expect(traceDump).not.toContain(FAKE_SECRET_API_KEY);
      // Raw user UUID:
      expect(traceDump).not.toContain(USER_ID);

      // 3. SAFE METADATA AUDIT: Valid non-sensitive telemetry is preserved
      expect(capturedTrace.name).toBe("vab_ai_chat_request");
      expect(capturedTrace.status).toBe("COMPLETE");
      expect(capturedTrace.userPseudonym.startsWith("u_")).toBe(true);
      expect(capturedTrace.userPseudonym).toHaveLength(14);
      expect(capturedTrace.metadata.totalLatencyMs).toBeDefined();
    });
  });
});
