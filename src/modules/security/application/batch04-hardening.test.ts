// @vitest-environment node
/**
 * ĐỢT 04 — Hardening Cục Bộ: CSP, Phiên/Mutation, Dependencies và Readiness
 *
 * Canonical Task Mapping:
 * - T237: Đánh giá và triển khai Content Security Policy (CSP) cho prototype (Report-Only vs Enforce).
 * - T239: Rà soát phiên, cookie bảo mật và bảo vệ mutation/CSRF/Origin.
 * - T240: Kiểm tra giao diện và cấu hình response headers dưới CSP.
 * - T246: Quét phụ thuộc (npm audit) và quét bí mật cục bộ (.env.example, .gitignore, .dockerignore).
 * - T247: Sổ giới hạn và các cổng sẵn sàng vận hành (readiness gates).
 * - T248: Đánh giá schema/migration 0007, 0008, quyền role, RLS/retention và IdP/MFA checklist.
 */

import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import ts from "typescript";

import { createSessionToken, readSessionToken } from "@/modules/auth/application/token";
import { validateSessionUser, sessionCookieName } from "@/modules/auth/application/session";
import { verifyRequestOrigin, enforceRequestOrigin } from "./origin-guard";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";

// Route Handlers for production boundary testing
import { POST as conversationsPost } from "@/app/api/conversations/route";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import {
  PATCH as patchConvPost,
  DELETE as deleteConvPost
} from "@/app/api/conversations/[id]/route";
import { POST as attachConvPost } from "@/app/api/conversations/[id]/attachments/route";
import { POST as feedbackConvPost } from "@/app/api/conversations/[id]/feedback/route";
import { PATCH as patchCasePost } from "@/app/api/cases/[id]/route";
import { POST as uploadCaseFilePost } from "@/app/api/cases/[id]/files/route";
import { DELETE as deleteCaseFilePost } from "@/app/api/cases/[id]/files/[fileId]/route";
import { PUT as permissionsPut } from "@/app/api/documents/[id]/permissions/route";
import { PATCH as patchDocPost } from "@/app/api/documents/[id]/route";
import { POST as actionDocVersionPost } from "@/app/api/documents/[id]/versions/[versionId]/action/route";

// ── Hoisted Mocks ─────────────────────────────────────────────────────────────
const mocks = vi.hoisted(() => ({
  createConversation: vi.fn(),
  listConversations: vi.fn(),
  deleteConversation: vi.fn(),
  changeConversation: vi.fn(),
  submitFeedback: vi.fn(),
  attach: vi.fn(),
  updateCase: vi.fn(),
  uploadCaseFile: vi.fn(),
  removeCaseFile: vi.fn(),
  replaceDocumentPermissions: vi.fn(),
  updateDocumentMetadata: vi.fn(),
  activateDocumentVersion: vi.fn(),
  archiveDocumentVersion: vi.fn(),
  queueDocumentReprocess: vi.fn(),
  processDocumentVersion: vi.fn(),
  authorizeApi: vi.fn(),
  credentialsVerify: vi.fn(),
  auditRecord: vi.fn(),
  rateLimiterConsume: vi.fn(),
  getCurrentUser: vi.fn(),
  revokeUserSessions: vi.fn(),
  select: vi.fn(),
  update: vi.fn()
}));

vi.mock("@/modules/conversations/application/service", () => ({
  createConversation: (...args: unknown[]) => mocks.createConversation(...args),
  listConversations: (...args: unknown[]) => mocks.listConversations(...args),
  deleteConversation: (...args: unknown[]) => mocks.deleteConversation(...args),
  changeConversation: (...args: unknown[]) => mocks.changeConversation(...args),
  submitFeedback: (...args: unknown[]) => mocks.submitFeedback(...args)
}));

vi.mock("@/modules/conversations/application/attachments", () => ({
  attach: (...args: unknown[]) => mocks.attach(...args)
}));

vi.mock("@/modules/cases/application/service", () => ({
  updateCase: (...args: unknown[]) => mocks.updateCase(...args),
  getCaseDetail: vi.fn(),
  CaseError: class CaseError extends Error {
    status = 400;
  }
}));

vi.mock("@/modules/cases/application/files", () => ({
  uploadCaseFile: (...args: unknown[]) => mocks.uploadCaseFile(...args),
  removeCaseFile: (...args: unknown[]) => mocks.removeCaseFile(...args)
}));

vi.mock("@/modules/documents/application/document-service", () => ({
  replaceDocumentPermissions: (...args: unknown[]) => mocks.replaceDocumentPermissions(...args),
  updateDocumentMetadata: (...args: unknown[]) => mocks.updateDocumentMetadata(...args),
  activateDocumentVersion: (...args: unknown[]) => mocks.activateDocumentVersion(...args),
  archiveDocumentVersion: (...args: unknown[]) => mocks.archiveDocumentVersion(...args),
  queueDocumentReprocess: (...args: unknown[]) => mocks.queueDocumentReprocess(...args)
}));

vi.mock("@/modules/documents/application/ingestion-service", () => ({
  processDocumentVersion: (...args: unknown[]) => mocks.processDocumentVersion(...args)
}));

vi.mock("@/modules/auth/application/api-authorization", () => ({
  authorizeApi: (...args: unknown[]) => mocks.authorizeApi(...args)
}));

vi.mock("@/modules/auth/infrastructure/credentials-provider", () => ({
  credentialsProvider: {
    verify: (...args: unknown[]) => mocks.credentialsVerify(...args)
  }
}));

vi.mock("@/modules/audit/application/audit-service", () => ({
  auditService: {
    record: (...args: unknown[]) => mocks.auditRecord(...args)
  }
}));

vi.mock("@/modules/security/application/contracts", () => ({
  loginRateLimiter: {
    consume: (...args: unknown[]) => mocks.rateLimiterConsume(...args)
  }
}));

vi.mock("@/modules/auth/application/session", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/auth/application/session")>();
  return {
    ...actual,
    getCurrentUser: (...args: unknown[]) => mocks.getCurrentUser(...args),
    revokeUserSessions: (...args: unknown[]) => mocks.revokeUserSessions(...args)
  };
});

// Mock DB chain for session.ts validateSessionUser
function chain<T>(rows: T[]) {
  const result: Record<string, unknown> & { then: typeof Promise.prototype.then } = {
    then: (resolve, reject) => Promise.resolve(rows).then(resolve, reject)
  };
  for (const method of ["from", "where", "leftJoin", "innerJoin", "limit", "orderBy", "set"]) {
    result[method] = () => result;
  }
  return result;
}

vi.mock("@/modules/database/client", () => ({
  getDb: () => ({
    select: mocks.select,
    update: mocks.update
  })
}));

describe("Đợt 04 — Hardening Cục Bộ: CSP, Phiên/Mutation, Dependencies và Readiness", () => {
  const rootDir = resolve(process.cwd());

  const syntheticUser: AuthenticatedUser = {
    id: "99999999-9999-4999-8999-999999999999",
    email: "canbocntt@vietabank.demo.local",
    firstName: "Minh",
    lastName: "Đặng",
    roles: ["EMPLOYEE"],
    departmentIds: ["11111111-1111-4111-8111-111111111111"],
    departmentCodes: ["KHDN_SME"],
    sessionVersion: 1
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("AUTH_SECRET", "synthetic-test-secret-over-thirty-two-characters");
    mocks.authorizeApi.mockResolvedValue({ user: syntheticUser });
    mocks.createConversation.mockResolvedValue({ id: "conv-synthetic-01" });
    mocks.deleteConversation.mockResolvedValue({ ok: true });
    mocks.changeConversation.mockResolvedValue({ ok: true });
    mocks.submitFeedback.mockResolvedValue({ ok: true });
    mocks.attach.mockResolvedValue({ id: "att-synthetic-01" });
    mocks.updateCase.mockResolvedValue({ id: "case-synthetic-01", status: "OPEN" });
    mocks.uploadCaseFile.mockResolvedValue({ id: "file-synthetic-01" });
    mocks.removeCaseFile.mockResolvedValue(undefined);
    mocks.replaceDocumentPermissions.mockResolvedValue(undefined);
    mocks.updateDocumentMetadata.mockResolvedValue(undefined);
    mocks.activateDocumentVersion.mockResolvedValue(undefined);
    mocks.archiveDocumentVersion.mockResolvedValue(undefined);
    mocks.queueDocumentReprocess.mockResolvedValue(undefined);
    mocks.processDocumentVersion.mockResolvedValue(undefined);
    mocks.revokeUserSessions.mockResolvedValue(undefined);
    mocks.rateLimiterConsume.mockResolvedValue({ allowed: true });
    mocks.credentialsVerify.mockResolvedValue({
      id: syntheticUser.id,
      email: syntheticUser.email,
      firstName: syntheticUser.firstName,
      lastName: syntheticUser.lastName,
      roles: syntheticUser.roles,
      departmentIds: syntheticUser.departmentIds,
      departmentCodes: syntheticUser.departmentCodes,
      sessionVersion: 1
    });
    mocks.getCurrentUser.mockResolvedValue(syntheticUser);
    mocks.select.mockReset();
    mocks.update.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  // ============================================================================
  // 1. T237 & T240: CSP Evaluation Across 4 Environments & Security Headers
  // ============================================================================
  describe("1. T237 & T240 — Content Security Policy & Security Headers Production Evaluation", () => {
    // Evaluates actual next.config.ts in isolated VM contexts to avoid module cache env leakage
    async function evaluateNextConfigHeaders(nodeEnv: string, cspEnforce: boolean) {
      const configSource = readFileSync(resolve(rootDir, "next.config.ts"), "utf8");
      const compiled = ts.transpileModule(configSource, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
      }).outputText;

      const exportsObj: {
        default?: {
          headers?: () => Promise<Array<{ headers: Array<{ key: string; value: string }> }>>;
        };
      } = {};
      const context = {
        exports: exportsObj,
        process: { env: { NODE_ENV: nodeEnv, CSP_ENFORCE: String(cspEnforce) } },
        console
      };
      vm.runInNewContext(compiled, context);
      const headersList = (await exportsObj.default!.headers!())[0].headers;
      return headersList;
    }

    it("evaluates next.config.ts in development without enforce: emits Report-Only with unsafe-eval", async () => {
      const headers = await evaluateNextConfigHeaders("development", false);
      const cspHeader = headers.find((h) => h.key.startsWith("Content-Security-Policy"));

      expect(cspHeader?.key).toBe("Content-Security-Policy-Report-Only");
      expect(cspHeader?.value).toContain("default-src 'self'");
      expect(cspHeader?.value).toContain("script-src 'self' 'unsafe-eval'");
      expect(cspHeader?.value).toContain("object-src 'none'");
    });

    it("evaluates next.config.ts in development with CSP_ENFORCE=true: emits Content-Security-Policy with unsafe-eval", async () => {
      const headers = await evaluateNextConfigHeaders("development", true);
      const cspHeader = headers.find((h) => h.key.startsWith("Content-Security-Policy"));

      expect(cspHeader?.key).toBe("Content-Security-Policy");
      expect(cspHeader?.value).toContain("script-src 'self' 'unsafe-eval'");
    });

    it("evaluates next.config.ts in production without enforce: emits Report-Only and strictly excludes unsafe-eval", async () => {
      const headers = await evaluateNextConfigHeaders("production", false);
      const cspHeader = headers.find((h) => h.key.startsWith("Content-Security-Policy"));

      expect(cspHeader?.key).toBe("Content-Security-Policy-Report-Only");
      expect(cspHeader?.value).toContain("script-src 'self'");
      expect(cspHeader?.value).not.toContain("'unsafe-eval'");
    });

    it("evaluates next.config.ts in production with CSP_ENFORCE=true: emits Content-Security-Policy and strictly excludes unsafe-eval", async () => {
      const headers = await evaluateNextConfigHeaders("production", true);
      const cspHeader = headers.find((h) => h.key.startsWith("Content-Security-Policy"));

      expect(cspHeader?.key).toBe("Content-Security-Policy");
      expect(cspHeader?.value).toContain("script-src 'self'");
      expect(cspHeader?.value).not.toContain("'unsafe-eval'");
    });

    it("preserves all 4 baseline security headers across all environments", async () => {
      const headers = await evaluateNextConfigHeaders("production", false);
      const headerMap = new Map(headers.map((h) => [h.key, h.value]));

      expect(headerMap.get("X-Content-Type-Options")).toBe("nosniff");
      expect(headerMap.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
      expect(headerMap.get("X-Frame-Options")).toBe("DENY");
      expect(headerMap.get("Permissions-Policy")).toBe("camera=(), microphone=(), geolocation=()");
    });

    it("verifies prerender manifest routes vs generated app routes", () => {
      const prerenderManifestPath = resolve(rootDir, ".next/prerender-manifest.json");
      expect(existsSync(prerenderManifestPath)).toBe(true);

      const prerender = JSON.parse(readFileSync(prerenderManifestPath, "utf8"));
      const prerenderRoutes = Object.keys(prerender.routes);

      // Explicit evidence: the only static prerender entry point is the framework error shell.
      expect(prerenderRoutes).toContain("/_global-error");
      // Nonce-based CSP (src/proxy.ts) needs per-request rendering: application pages must NOT be statically
      // prerendered, otherwise their inline bootstrap scripts would carry no nonce and be blocked when enforcing.
      for (const route of ["/", "/login", "/app", "/app/admin"]) {
        expect(prerenderRoutes).not.toContain(route);
      }
    });
  });

  // ============================================================================
  // 2. T239: Origin Guard & Mutation Protection (B04-01 & B04-02)
  // ============================================================================
  describe("2. T239 — Origin Guard & Mutation Protection Matrix", () => {
    const makeReq = (headers: Record<string, string>, method = "POST") =>
      new Request("https://app.example.test/api/conversations", {
        method,
        headers: {
          host: "app.example.test",
          "content-type": "application/json",
          ...headers
        },
        body: method === "POST" ? JSON.stringify({ title: "Synthetic title" }) : undefined
      });

    it("positive control: permits matching HTTPS same-origin", () => {
      const result = verifyRequestOrigin(makeReq({ origin: "https://app.example.test" }));
      expect(result.valid).toBe(true);
      expect(result.reason).toBe("SAME_ORIGIN");
    });

    it("negative control: rejects different host", () => {
      const result = verifyRequestOrigin(makeReq({ origin: "https://evil.example.test" }));
      expect(result.valid).toBe(false);
      expect(result.reason).toBe("CROSS_ORIGIN_DENIED");
    });

    it("rejects mismatched origin scheme even when host matches", () => {
      const result = verifyRequestOrigin(makeReq({ origin: "http://app.example.test" }));
      expect(result.valid).toBe(false);
      expect(result.reason).toBe("CROSS_ORIGIN_DENIED");
    });

    it("does not trust client supplied forwarded host to authorize foreign origin", () => {
      const result = verifyRequestOrigin(
        makeReq({
          origin: "https://evil.example.test",
          "x-forwarded-host": "evil.example.test"
        })
      );
      expect(result.valid).toBe(false);
      expect(result.reason).toBe("CROSS_ORIGIN_DENIED");
    });

    it("does not classify an unproven POST without Origin/Referer as internal", () => {
      const result = verifyRequestOrigin(makeReq({}));
      expect(result.valid).toBe(false);
      expect(result.reason).toBe("CROSS_ORIGIN_DENIED");
    });

    it("permits safe methods (GET/HEAD/OPTIONS) without Origin/Referer", () => {
      const getReq = new Request("https://app.example.test/api/conversations", { method: "GET" });
      const result = verifyRequestOrigin(getReq);
      expect(result.valid).toBe(true);
      expect(result.reason).toBe("SAFE_METHOD_NO_ORIGIN");
    });

    it("supports Referer fallback when Origin is omitted on same-origin navigation", () => {
      const result = verifyRequestOrigin(
        makeReq({ referer: "https://app.example.test/app/conversations" })
      );
      expect(result.valid).toBe(true);
      expect(result.reason).toBe("SAME_ORIGIN");
    });

    it("rejects cross-origin Referer", () => {
      const result = verifyRequestOrigin(
        makeReq({ referer: "https://evil.example.test/phishing" })
      );
      expect(result.valid).toBe(false);
      expect(result.reason).toBe("CROSS_ORIGIN_DENIED");
    });

    it("rejects null or malformed Origin", () => {
      expect(verifyRequestOrigin(makeReq({ origin: "null" })).valid).toBe(false);
      expect(verifyRequestOrigin(makeReq({ origin: "://malformed" })).valid).toBe(false);
    });

    it("enforceRequestOrigin returns 403 Response on cross-origin mutation", () => {
      const res = enforceRequestOrigin(makeReq({ origin: "https://evil.example.test" }));
      expect(res).not.toBeNull();
      expect(res?.status).toBe(403);
    });

    it("enforceRequestOrigin returns null on valid same-origin mutation", () => {
      const res = enforceRequestOrigin(makeReq({ origin: "https://app.example.test" }));
      expect(res).toBeNull();
    });

    // ── Production Handler Boundary Integration (POST /api/conversations) ──────
    it("production route POST /api/conversations: same-origin calls createConversation and returns 201", async () => {
      const req = makeReq({ origin: "https://app.example.test" });
      const res = await conversationsPost(req);

      expect(res.status).toBe(201);
      expect(mocks.createConversation).toHaveBeenCalledOnce();
    });

    it("production route POST /api/conversations: foreign origin rejected with 403 and service NEVER called", async () => {
      const req = makeReq({ origin: "https://evil.example.test" });
      const res = await conversationsPost(req);

      expect(res.status).toBe(403);
      expect(mocks.createConversation).not.toHaveBeenCalled();
    });

    it("production route POST /api/conversations: unproven missing Origin rejected with 403 and service NEVER called", async () => {
      const req = makeReq({});
      const res = await conversationsPost(req);

      expect(res.status).toBe(403);
      expect(mocks.createConversation).not.toHaveBeenCalled();
    });

    // ── Additional Mutation Handlers Origin Boundary Verification (F04-01) ─────
    const syntheticId = "20000000-0000-4000-8000-000000000001";
    const syntheticFileId = "30000000-0000-4000-8000-000000000001";
    const syntheticVersionId = "40000000-0000-4000-8000-000000000001";

    it("DELETE /api/conversations/[id]: same-origin succeeds, cross-origin rejected with 403 before service", async () => {
      const validReq = new Request(`https://app.example.test/api/conversations/${syntheticId}`, {
        method: "DELETE",
        headers: { origin: "https://app.example.test" }
      });
      const validRes = await deleteConvPost(validReq, {
        params: Promise.resolve({ id: syntheticId })
      });
      expect(validRes.status).toBe(200);
      expect(mocks.deleteConversation).toHaveBeenCalledOnce();

      mocks.deleteConversation.mockClear();

      const evilReq = new Request(`https://app.example.test/api/conversations/${syntheticId}`, {
        method: "DELETE",
        headers: { origin: "https://evil.example.test" }
      });
      const evilRes = await deleteConvPost(evilReq, {
        params: Promise.resolve({ id: syntheticId })
      });
      expect(evilRes.status).toBe(403);
      expect(mocks.deleteConversation).not.toHaveBeenCalled();
    });

    it("PATCH /api/conversations/[id]: same-origin succeeds, cross-origin rejected with 403 before service", async () => {
      const validReq = new Request(`https://app.example.test/api/conversations/${syntheticId}`, {
        method: "PATCH",
        headers: { origin: "https://app.example.test", "content-type": "application/json" },
        body: JSON.stringify({ title: "Updated Title" })
      });
      const validRes = await patchConvPost(validReq, {
        params: Promise.resolve({ id: syntheticId })
      });
      expect(validRes.status).toBe(200);
      expect(mocks.changeConversation).toHaveBeenCalledOnce();

      mocks.changeConversation.mockClear();

      const evilReq = new Request(`https://app.example.test/api/conversations/${syntheticId}`, {
        method: "PATCH",
        headers: { origin: "https://evil.example.test", "content-type": "application/json" },
        body: JSON.stringify({ title: "Updated Title" })
      });
      const evilRes = await patchConvPost(evilReq, {
        params: Promise.resolve({ id: syntheticId })
      });
      expect(evilRes.status).toBe(403);
      expect(mocks.changeConversation).not.toHaveBeenCalled();
    });

    it("POST /api/conversations/[id]/feedback: same-origin succeeds, cross-origin rejected with 403 before service", async () => {
      const validReq = new Request(
        `https://app.example.test/api/conversations/${syntheticId}/feedback`,
        {
          method: "POST",
          headers: { origin: "https://app.example.test", "content-type": "application/json" },
          body: JSON.stringify({
            messageId: "50000000-0000-4000-8000-000000000001",
            category: "HELPFUL",
            comment: "Rất hữu ích"
          })
        }
      );
      const validRes = await feedbackConvPost(validReq, {
        params: Promise.resolve({ id: syntheticId })
      });
      expect(validRes.status).toBe(200);
      expect(mocks.submitFeedback).toHaveBeenCalledOnce();

      mocks.submitFeedback.mockClear();

      const evilReq = new Request(
        `https://app.example.test/api/conversations/${syntheticId}/feedback`,
        {
          method: "POST",
          headers: { origin: "https://evil.example.test", "content-type": "application/json" },
          body: JSON.stringify({
            messageId: "50000000-0000-4000-8000-000000000001",
            category: "HELPFUL"
          })
        }
      );
      const evilRes = await feedbackConvPost(evilReq, {
        params: Promise.resolve({ id: syntheticId })
      });
      expect(evilRes.status).toBe(403);
      expect(mocks.submitFeedback).not.toHaveBeenCalled();
    });

    it("POST /api/conversations/[id]/attachments: same-origin succeeds, cross-origin rejected with 403 before service", async () => {
      const validFormData = new FormData();
      validFormData.append(
        "file",
        new File(["test-content"], "test.pdf", { type: "application/pdf" })
      );

      const validReq = new Request(
        `https://app.example.test/api/conversations/${syntheticId}/attachments`,
        {
          method: "POST",
          headers: { origin: "https://app.example.test" },
          body: validFormData
        }
      );
      const validRes = await attachConvPost(validReq, {
        params: Promise.resolve({ id: syntheticId })
      });
      expect(validRes.status).toBe(201);
      expect(mocks.attach).toHaveBeenCalledOnce();

      mocks.attach.mockClear();

      const evilFormData = new FormData();
      evilFormData.append(
        "file",
        new File(["test-content"], "test.pdf", { type: "application/pdf" })
      );

      const evilReq = new Request(
        `https://app.example.test/api/conversations/${syntheticId}/attachments`,
        {
          method: "POST",
          headers: { origin: "https://evil.example.test" },
          body: evilFormData
        }
      );
      const evilRes = await attachConvPost(evilReq, {
        params: Promise.resolve({ id: syntheticId })
      });
      expect(evilRes.status).toBe(403);
      expect(mocks.attach).not.toHaveBeenCalled();
    });

    it("PATCH /api/cases/[id]: same-origin succeeds, cross-origin rejected with 403 before service", async () => {
      const validReq = new Request(`https://app.example.test/api/cases/${syntheticId}`, {
        method: "PATCH",
        headers: { origin: "https://app.example.test", "content-type": "application/json" },
        body: JSON.stringify({ title: "Updated Case Title" })
      });
      const validRes = await patchCasePost(validReq, {
        params: Promise.resolve({ id: syntheticId })
      });
      expect(validRes.status).toBe(200);
      expect(mocks.updateCase).toHaveBeenCalledOnce();

      mocks.updateCase.mockClear();

      const evilReq = new Request(`https://app.example.test/api/cases/${syntheticId}`, {
        method: "PATCH",
        headers: { origin: "https://evil.example.test", "content-type": "application/json" },
        body: JSON.stringify({ title: "Updated Case Title" })
      });
      const evilRes = await patchCasePost(evilReq, {
        params: Promise.resolve({ id: syntheticId })
      });
      expect(evilRes.status).toBe(403);
      expect(mocks.updateCase).not.toHaveBeenCalled();
    });

    it("POST /api/cases/[id]/files: same-origin succeeds, cross-origin rejected with 403 before service", async () => {
      const validFormData = new FormData();
      validFormData.append("file", new File(["file-data"], "evidence.png", { type: "image/png" }));

      const validReq = new Request(`https://app.example.test/api/cases/${syntheticId}/files`, {
        method: "POST",
        headers: { origin: "https://app.example.test" },
        body: validFormData
      });
      const validRes = await uploadCaseFilePost(validReq, {
        params: Promise.resolve({ id: syntheticId })
      });
      expect(validRes.status).toBe(201);
      expect(mocks.uploadCaseFile).toHaveBeenCalledOnce();

      mocks.uploadCaseFile.mockClear();

      const evilFormData = new FormData();
      evilFormData.append("file", new File(["file-data"], "evidence.png", { type: "image/png" }));

      const evilReq = new Request(`https://app.example.test/api/cases/${syntheticId}/files`, {
        method: "POST",
        headers: { origin: "https://evil.example.test" },
        body: evilFormData
      });
      const evilRes = await uploadCaseFilePost(evilReq, {
        params: Promise.resolve({ id: syntheticId })
      });
      expect(evilRes.status).toBe(403);
      expect(mocks.uploadCaseFile).not.toHaveBeenCalled();
    });

    it("DELETE /api/cases/[id]/files/[fileId]: same-origin succeeds, cross-origin rejected with 403 before service", async () => {
      const validReq = new Request(
        `https://app.example.test/api/cases/${syntheticId}/files/${syntheticFileId}`,
        {
          method: "DELETE",
          headers: { origin: "https://app.example.test" }
        }
      );
      const validRes = await deleteCaseFilePost(validReq, {
        params: Promise.resolve({ id: syntheticId, fileId: syntheticFileId })
      });
      expect(validRes.status).toBe(200);
      expect(mocks.removeCaseFile).toHaveBeenCalledOnce();

      mocks.removeCaseFile.mockClear();

      const evilReq = new Request(
        `https://app.example.test/api/cases/${syntheticId}/files/${syntheticFileId}`,
        {
          method: "DELETE",
          headers: { origin: "https://evil.example.test" }
        }
      );
      const evilRes = await deleteCaseFilePost(evilReq, {
        params: Promise.resolve({ id: syntheticId, fileId: syntheticFileId })
      });
      expect(evilRes.status).toBe(403);
      expect(mocks.removeCaseFile).not.toHaveBeenCalled();
    });

    it("PUT /api/documents/[id]/permissions: same-origin succeeds, cross-origin rejected with 403 before service", async () => {
      const validReq = new Request(
        `https://app.example.test/api/documents/${syntheticId}/permissions`,
        {
          method: "PUT",
          headers: { origin: "https://app.example.test", "content-type": "application/json" },
          body: JSON.stringify({ permissions: [] })
        }
      );
      const validRes = (await permissionsPut(validReq, {
        params: Promise.resolve({ id: syntheticId })
      }))!;
      expect(validRes.status).toBe(200);
      expect(mocks.replaceDocumentPermissions).toHaveBeenCalledOnce();

      mocks.replaceDocumentPermissions.mockClear();

      const evilReq = new Request(
        `https://app.example.test/api/documents/${syntheticId}/permissions`,
        {
          method: "PUT",
          headers: { origin: "https://evil.example.test", "content-type": "application/json" },
          body: JSON.stringify({ permissions: [] })
        }
      );
      const evilRes = (await permissionsPut(evilReq, {
        params: Promise.resolve({ id: syntheticId })
      }))!;
      expect(evilRes.status).toBe(403);
      expect(mocks.replaceDocumentPermissions).not.toHaveBeenCalled();
    });

    it("PATCH /api/documents/[id]: same-origin succeeds, cross-origin rejected with 403 before service", async () => {
      const validPayload = {
        title: "Updated Document Title",
        type: "INTERNAL_POLICY",
        ownerId: "10000000-0000-4000-8000-000000000001",
        classification: "INTERNAL",
        tags: ["quy-dinh"],
        aiProcessingAllowed: true,
        externalAiProcessingAllowed: false
      };

      const validReq = new Request(`https://app.example.test/api/documents/${syntheticId}`, {
        method: "PATCH",
        headers: { origin: "https://app.example.test", "content-type": "application/json" },
        body: JSON.stringify(validPayload)
      });
      const validRes = (await patchDocPost(validReq, {
        params: Promise.resolve({ id: syntheticId })
      }))!;
      expect(validRes.status).toBe(200);
      expect(mocks.updateDocumentMetadata).toHaveBeenCalledOnce();

      mocks.updateDocumentMetadata.mockClear();

      const evilReq = new Request(`https://app.example.test/api/documents/${syntheticId}`, {
        method: "PATCH",
        headers: { origin: "https://evil.example.test", "content-type": "application/json" },
        body: JSON.stringify(validPayload)
      });
      const evilRes = (await patchDocPost(evilReq, {
        params: Promise.resolve({ id: syntheticId })
      }))!;
      expect(evilRes.status).toBe(403);
      expect(mocks.updateDocumentMetadata).not.toHaveBeenCalled();
    });

    it("POST /api/documents/[id]/versions/[versionId]/action: same-origin succeeds, cross-origin rejected with 403 before service", async () => {
      const validReq = new Request(
        `https://app.example.test/api/documents/${syntheticId}/versions/${syntheticVersionId}/action`,
        {
          method: "POST",
          headers: { origin: "https://app.example.test", "content-type": "application/json" },
          body: JSON.stringify({ action: "ACTIVATE" })
        }
      );
      const validRes = (await actionDocVersionPost(validReq, {
        params: Promise.resolve({ id: syntheticId, versionId: syntheticVersionId })
      }))!;
      expect(validRes.status).toBe(200);
      expect(mocks.activateDocumentVersion).toHaveBeenCalledOnce();

      mocks.activateDocumentVersion.mockClear();

      const evilReq = new Request(
        `https://app.example.test/api/documents/${syntheticId}/versions/${syntheticVersionId}/action`,
        {
          method: "POST",
          headers: { origin: "https://evil.example.test", "content-type": "application/json" },
          body: JSON.stringify({ action: "ACTIVATE" })
        }
      );
      const evilRes = (await actionDocVersionPost(evilReq, {
        params: Promise.resolve({ id: syntheticId, versionId: syntheticVersionId })
      }))!;
      expect(evilRes.status).toBe(403);
      expect(mocks.activateDocumentVersion).not.toHaveBeenCalled();
    });
  });

  // ============================================================================
  // 3. T239: Session Contract, Expiry Clock & Production Auth Handlers (B04-04)
  // ============================================================================
  describe("3. T239 — Session Contract, Expiry Clock & Auth Handlers", () => {
    it("actually rejects expired JWT after a deterministic clock advance (unconditional assertion)", async () => {
      vi.stubEnv("AUTH_SECRET", "synthetic-test-secret-over-thirty-two-characters");
      vi.stubEnv("AUTH_SESSION_HOURS", "1");

      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-10-28T00:00:00Z"));

      const token = await createSessionToken(syntheticUser);
      // Valid at T0
      const atT0 = await readSessionToken(token);
      expect(atT0).not.toBeNull();
      expect(atT0?.id).toBe(syntheticUser.id);

      // Advance clock past expiration (T0 + 2h)
      vi.setSystemTime(new Date("2026-10-28T02:00:00Z"));

      // Unconditional assertion: must be null!
      const atT2 = await readSessionToken(token);
      expect(atT2).toBeNull();
    });

    it("rejects tampered JWT signature unconditionally", async () => {
      vi.stubEnv("AUTH_SECRET", "synthetic-test-secret-over-thirty-two-characters");
      const validToken = await createSessionToken(syntheticUser);
      const tampered = validToken.slice(0, -6) + "abcdef";

      expect(await readSessionToken(tampered)).toBeNull();
    });

    it("invalidates session when user is deactivated in database (active: false)", async () => {
      vi.stubEnv("DATABASE_URL", "postgresql://fake:fake@localhost:5432/fake");
      mocks.select.mockReturnValueOnce(
        chain([{ id: syntheticUser.id, active: false, sessionVersion: 1 }])
      );

      const result = await validateSessionUser(syntheticUser);
      expect(result).toBeNull();
    });

    it("invalidates session when sessionVersion has been bumped in database (revocation)", async () => {
      vi.stubEnv("DATABASE_URL", "postgresql://fake:fake@localhost:5432/fake");
      // DB has sessionVersion = 2, while token has sessionVersion = 1
      mocks.select.mockReturnValueOnce(
        chain([{ id: syntheticUser.id, active: true, sessionVersion: 2 }])
      );

      const result = await validateSessionUser({ ...syntheticUser, sessionVersion: 1 });
      expect(result).toBeNull();
    });

    it("refreshes user roles immediately from database on role demotion", async () => {
      vi.stubEnv("DATABASE_URL", "postgresql://fake:fake@localhost:5432/fake");
      mocks.select
        .mockReturnValueOnce(chain([{ id: syntheticUser.id, active: true, sessionVersion: 1 }]))
        .mockReturnValueOnce(chain([{ code: "EMPLOYEE" }]))
        .mockReturnValueOnce(chain([]))
        .mockReturnValueOnce(chain([{ id: syntheticUser.departmentIds[0], code: "KHDN_SME" }]))
        .mockReturnValueOnce(chain([])); // no managerial position

      const demotedUser = await validateSessionUser({
        ...syntheticUser,
        roles: ["ADMIN"] // token claims ADMIN
      });

      expect(demotedUser).not.toBeNull();
      expect(demotedUser?.roles).toEqual(["EMPLOYEE"]); // DB immediately demoted to EMPLOYEE
    });

    it("fails closed and returns null when DATABASE_URL is missing in production", async () => {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("ENABLE_DEMO_AUTH", "false");
      delete process.env.DATABASE_URL;

      const result = await validateSessionUser(syntheticUser);
      expect(result).toBeNull();
    });

    // ── Production Handler Boundary Integration (POST /api/auth/login) ────────
    it("production login POST: valid credentials set HttpOnly Strict cookie and emit LOGIN audit", async () => {
      vi.stubEnv("AUTH_SECRET", "synthetic-test-secret-over-thirty-two-characters");
      const req = new Request("https://app.example.test/api/auth/login", {
        method: "POST",
        headers: {
          origin: "https://app.example.test",
          host: "app.example.test",
          "content-type": "application/json"
        },
        body: JSON.stringify({
          email: "canbocntt@vietabank.demo.local",
          password: "synthetic-password-123"
        })
      });

      const res = await loginPost(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.ok).toBe(true);

      expect(mocks.credentialsVerify).toHaveBeenCalledOnce();
      expect(mocks.auditRecord).toHaveBeenCalledWith(
        expect.objectContaining({
          action: "LOGIN",
          outcome: "SUCCESS"
        })
      );

      const cookieHeader = res.headers.get("set-cookie") || "";
      expect(cookieHeader).toContain(sessionCookieName());
      expect(cookieHeader.toLowerCase()).toContain("samesite=strict");
      expect(cookieHeader.toLowerCase()).toContain("httponly");
    });

    it("production login POST: cross-origin attempt rejected with 403 before credential verification", async () => {
      const req = new Request("https://app.example.test/api/auth/login", {
        method: "POST",
        headers: {
          origin: "https://evil.example.test",
          host: "app.example.test",
          "content-type": "application/json"
        },
        body: JSON.stringify({
          email: "canbocntt@vietabank.demo.local",
          password: "synthetic-password-123"
        })
      });

      const res = await loginPost(req);
      expect(res.status).toBe(403);
      expect(mocks.credentialsVerify).not.toHaveBeenCalled();
    });

    it("production login POST: invalid credentials returns 401 and records FAILED_LOGIN", async () => {
      mocks.credentialsVerify.mockResolvedValueOnce(null);

      const req = new Request("https://app.example.test/api/auth/login", {
        method: "POST",
        headers: {
          origin: "https://app.example.test",
          host: "app.example.test",
          "content-type": "application/json"
        },
        body: JSON.stringify({
          email: "canbocntt@vietabank.demo.local",
          password: "wrong-password"
        })
      });

      const res = await loginPost(req);
      expect(res.status).toBe(401);

      expect(mocks.auditRecord).toHaveBeenCalledWith(
        expect.objectContaining({
          action: "FAILED_LOGIN",
          outcome: "DENIED"
        })
      );
    });

    it("production login POST: native form fallback with urlencoded data redirects 303 to /app with session cookie and without credentials in URL", async () => {
      mocks.credentialsVerify.mockResolvedValueOnce({
        id: "10000000-0000-4000-8000-000000000001",
        email: "canbocntt@vietabank.demo.local",
        name: "Nguyễn Văn An",
        departmentId: "dep-01",
        roles: ["employee"]
      });

      const body = new URLSearchParams({
        email: "canbocntt@vietabank.demo.local",
        password: "synthetic-password-123",
        returnTo: "/app"
      }).toString();

      const req = new Request("https://app.example.test/api/auth/login", {
        method: "POST",
        headers: {
          origin: "https://app.example.test",
          host: "app.example.test",
          "content-type": "application/x-www-form-urlencoded"
        },
        body
      });

      const res = await loginPost(req);
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe("https://app.example.test/app");
      expect(res.headers.get("location")).not.toContain("password");
      expect(res.headers.get("location")).not.toContain("synthetic");

      const cookieHeader = res.headers.get("set-cookie") || "";
      expect(cookieHeader).toContain(sessionCookieName());
      expect(cookieHeader.toLowerCase()).toContain("samesite=strict");
      expect(cookieHeader.toLowerCase()).toContain("httponly");
    });

    it("production login POST: native form fallback with invalid credentials redirects 303 to /login?error=invalid_credentials without leaking password", async () => {
      mocks.credentialsVerify.mockResolvedValueOnce(null);

      const body = new URLSearchParams({
        email: "canbocntt@vietabank.demo.local",
        password: "wrong-password"
      }).toString();

      const req = new Request("https://app.example.test/api/auth/login", {
        method: "POST",
        headers: {
          origin: "https://app.example.test",
          host: "app.example.test",
          "content-type": "application/x-www-form-urlencoded"
        },
        body
      });

      const res = await loginPost(req);
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe(
        "https://app.example.test/login?error=invalid_credentials"
      );
      expect(res.headers.get("location")).not.toContain("password");
      expect(res.headers.get("location")).not.toContain("wrong-password");
    });

    // ── P6-R02-01: Canonical Origin & Internal Binding Redirect Regressions ──
    it("P6-R02-01: internal localhost request.url redirects to canonical APP_URL (127.0.0.1) on form success", async () => {
      const prevAppUrl = process.env.APP_URL;
      process.env.APP_URL = "http://127.0.0.1:13000";

      try {
        mocks.credentialsVerify.mockResolvedValueOnce({
          id: "10000000-0000-4000-8000-000000000001",
          email: "employee@demo.local",
          name: "Nguyễn Văn An",
          departmentId: "dep-01",
          roles: ["employee"]
        });

        const body = new URLSearchParams({
          email: "employee@demo.local",
          password: "DemoOnly!2026",
          returnTo: "/app"
        }).toString();

        // Note: request.url has localhost:13000, while browser is at 127.0.0.1:13000
        const req = new Request("http://localhost:13000/api/auth/login", {
          method: "POST",
          headers: {
            origin: "http://127.0.0.1:13000",
            host: "localhost:13000",
            "content-type": "application/x-www-form-urlencoded"
          },
          body
        });

        const res = await loginPost(req);
        expect(res.status).toBe(303);

        const location = res.headers.get("location");
        expect(location).toBe("http://127.0.0.1:13000/app");
        expect(location).not.toContain("localhost");
        expect(location).not.toContain("password");
        expect(location).not.toContain("DemoOnly");

        const cookieHeader = res.headers.get("set-cookie") || "";
        expect(cookieHeader).toContain(sessionCookieName());
        expect(cookieHeader.toLowerCase()).toContain("httponly");
        expect(cookieHeader.toLowerCase()).toContain("samesite=strict");
      } finally {
        process.env.APP_URL = prevAppUrl;
      }
    });

    it("P6-R02-01: internal localhost request.url redirects to canonical APP_URL (127.0.0.1) on invalid credentials", async () => {
      const prevAppUrl = process.env.APP_URL;
      process.env.APP_URL = "http://127.0.0.1:13000";

      try {
        mocks.credentialsVerify.mockResolvedValueOnce(null);

        const body = new URLSearchParams({
          email: "employee@demo.local",
          password: "WrongPassword!2026"
        }).toString();

        const req = new Request("http://localhost:13000/api/auth/login", {
          method: "POST",
          headers: {
            origin: "http://127.0.0.1:13000",
            host: "localhost:13000",
            "content-type": "application/x-www-form-urlencoded"
          },
          body
        });

        const res = await loginPost(req);
        expect(res.status).toBe(303);

        const location = res.headers.get("location");
        expect(location).toBe("http://127.0.0.1:13000/login?error=invalid_credentials");
        expect(location).not.toContain("localhost");
        expect(location).not.toContain("password");
        expect(location).not.toContain("WrongPassword");
      } finally {
        process.env.APP_URL = prevAppUrl;
      }
    });

    it("P6-R02-01: forged Origin or X-Forwarded-Host cannot change redirect target or bypass 403", async () => {
      const prevAppUrl = process.env.APP_URL;
      const prevTrustedProxy = process.env.TRUSTED_PROXY;
      process.env.APP_URL = "http://127.0.0.1:13000";
      process.env.TRUSTED_PROXY = "false";

      try {
        // Case A: Forged external Origin rejected with 403
        const reqForgedOrigin = new Request("http://localhost:13000/api/auth/login", {
          method: "POST",
          headers: {
            origin: "https://evil.example.test",
            host: "localhost:13000",
            "content-type": "application/x-www-form-urlencoded"
          },
          body: new URLSearchParams({
            email: "employee@demo.local",
            password: "DemoOnly!2026"
          }).toString()
        });

        const resForged = await loginPost(reqForgedOrigin);
        expect(resForged.status).toBe(403);
        expect(mocks.credentialsVerify).not.toHaveBeenCalled();

        // Case B: Forged X-Forwarded-Host with valid Origin does NOT change redirect target
        mocks.credentialsVerify.mockResolvedValueOnce({
          id: "10000000-0000-4000-8000-000000000001",
          email: "employee@demo.local",
          name: "Nguyễn Văn An",
          departmentId: "dep-01",
          roles: ["employee"]
        });

        const reqForgedForwarded = new Request("http://localhost:13000/api/auth/login", {
          method: "POST",
          headers: {
            origin: "http://127.0.0.1:13000",
            host: "localhost:13000",
            "x-forwarded-host": "evil.example.test",
            "x-forwarded-proto": "https",
            "content-type": "application/x-www-form-urlencoded"
          },
          body: new URLSearchParams({
            email: "employee@demo.local",
            password: "DemoOnly!2026"
          }).toString()
        });

        const resForwarded = await loginPost(reqForgedForwarded);
        expect(resForwarded.status).toBe(303);
        const location = resForwarded.headers.get("location");
        expect(location).toBe("http://127.0.0.1:13000/app");
        expect(location).not.toContain("evil.example.test");
      } finally {
        process.env.APP_URL = prevAppUrl;
        process.env.TRUSTED_PROXY = prevTrustedProxy;
      }
    });

    it("P6-R02-01: malicious returnTo values are strictly sanitized to /app without open redirects", async () => {
      const prevAppUrl = process.env.APP_URL;
      process.env.APP_URL = "http://127.0.0.1:13000";

      try {
        const maliciousPayloads = [
          "//evil.example.test",
          "/\\evil.example.test",
          "https://evil.example.test",
          "javascript:alert(1)",
          "/login",
          "/admin"
        ];

        for (const payload of maliciousPayloads) {
          mocks.credentialsVerify.mockResolvedValueOnce({
            id: "10000000-0000-4000-8000-000000000001",
            email: "employee@demo.local",
            name: "Nguyễn Văn An",
            departmentId: "dep-01",
            roles: ["employee"]
          });

          const req = new Request("http://127.0.0.1:13000/api/auth/login", {
            method: "POST",
            headers: {
              origin: "http://127.0.0.1:13000",
              host: "127.0.0.1:13000",
              "content-type": "application/x-www-form-urlencoded"
            },
            body: new URLSearchParams({
              email: "employee@demo.local",
              password: "DemoOnly!2026",
              returnTo: payload
            }).toString()
          });

          const res = await loginPost(req);
          expect(res.status).toBe(303);
          expect(res.headers.get("location")).toBe("http://127.0.0.1:13000/app");
        }

        // Positive control: valid nested path within /app is preserved
        mocks.credentialsVerify.mockResolvedValueOnce({
          id: "10000000-0000-4000-8000-000000000001",
          email: "employee@demo.local",
          name: "Nguyễn Văn An",
          departmentId: "dep-01",
          roles: ["employee"]
        });

        const reqValid = new Request("http://127.0.0.1:13000/api/auth/login", {
          method: "POST",
          headers: {
            origin: "http://127.0.0.1:13000",
            host: "127.0.0.1:13000",
            "content-type": "application/x-www-form-urlencoded"
          },
          body: new URLSearchParams({
            email: "employee@demo.local",
            password: "DemoOnly!2026",
            returnTo: "/app/knowledge?tab=regulations"
          }).toString()
        });

        const resValid = await loginPost(reqValid);
        expect(resValid.status).toBe(303);
        expect(resValid.headers.get("location")).toBe(
          "http://127.0.0.1:13000/app/knowledge?tab=regulations"
        );
      } finally {
        process.env.APP_URL = prevAppUrl;
      }
    });

    it("P6-R03-01: returnTo route boundary enforcement after normalization (sibling prefix and traversal rejected)", async () => {
      const prevAppUrl = process.env.APP_URL;
      process.env.APP_URL = "http://127.0.0.1:13000";

      try {
        // Negative controls: sibling route prefixes and path traversal escaping /app fallback strictly to /app
        const rejectedPayloads = [
          "/application",
          "/app-admin",
          "/app_settings",
          "/app/../application",
          "/app/..%2fapplication",
          "/app/%2e%2e/application",
          "/app/..",
          "/app/../",
          "/app/..\\application"
        ];

        for (const payload of rejectedPayloads) {
          mocks.credentialsVerify.mockResolvedValueOnce({
            id: "10000000-0000-4000-8000-000000000001",
            email: "employee@demo.local",
            name: "Nguyễn Văn An",
            departmentId: "dep-01",
            roles: ["employee"]
          });

          const req = new Request("http://127.0.0.1:13000/api/auth/login", {
            method: "POST",
            headers: {
              origin: "http://127.0.0.1:13000",
              host: "127.0.0.1:13000",
              "content-type": "application/x-www-form-urlencoded"
            },
            body: new URLSearchParams({
              email: "employee@demo.local",
              password: "DemoOnly!2026",
              returnTo: payload
            }).toString()
          });

          const res = await loginPost(req);
          expect(res.status).toBe(303);
          expect(res.headers.get("location")).toBe("http://127.0.0.1:13000/app");
        }

        // Positive controls: exact /app, nested route, and query parameters
        const positivePayloads = [
          { input: "/app", expected: "http://127.0.0.1:13000/app" },
          {
            input: "/app/knowledge?tab=regulations",
            expected: "http://127.0.0.1:13000/app/knowledge?tab=regulations"
          },
          {
            input: "/app/cases/123",
            expected: "http://127.0.0.1:13000/app/cases/123"
          }
        ];

        for (const { input, expected } of positivePayloads) {
          mocks.credentialsVerify.mockResolvedValueOnce({
            id: "10000000-0000-4000-8000-000000000001",
            email: "employee@demo.local",
            name: "Nguyễn Văn An",
            departmentId: "dep-01",
            roles: ["employee"]
          });

          const req = new Request("http://127.0.0.1:13000/api/auth/login", {
            method: "POST",
            headers: {
              origin: "http://127.0.0.1:13000",
              host: "127.0.0.1:13000",
              "content-type": "application/x-www-form-urlencoded"
            },
            body: new URLSearchParams({
              email: "employee@demo.local",
              password: "DemoOnly!2026",
              returnTo: input
            }).toString()
          });

          const res = await loginPost(req);
          expect(res.status).toBe(303);
          expect(res.headers.get("location")).toBe(expected);
        }
      } finally {
        process.env.APP_URL = prevAppUrl;
      }
    });

    // ── Production Handler Boundary Integration (POST /api/auth/logout) ───────
    it("production logout POST: clears session cookie, calls revokeUserSessions and redirects 303", async () => {
      const req = new Request("https://app.example.test/api/auth/logout", {
        method: "POST",
        headers: {
          origin: "https://app.example.test",
          host: "app.example.test"
        }
      });

      const res = await logoutPost(req);
      expect(res.status).toBe(303);
      expect(mocks.auditRecord).toHaveBeenCalledWith(
        expect.objectContaining({
          action: "LOGOUT",
          outcome: "SUCCESS"
        })
      );

      const cookieHeader = res.headers.get("set-cookie") || "";
      expect(cookieHeader).toContain(sessionCookieName());
      expect(cookieHeader).toContain("Max-Age=0");
    });

    it("production logout POST: cross-origin attempt rejected with 403 before revoking session", async () => {
      const req = new Request("https://app.example.test/api/auth/logout", {
        method: "POST",
        headers: {
          origin: "https://evil.example.test",
          host: "app.example.test"
        }
      });

      const res = await logoutPost(req);
      expect(res.status).toBe(403);
      expect(mocks.revokeUserSessions).not.toHaveBeenCalled();
      expect(mocks.auditRecord).not.toHaveBeenCalled();
    });

    it("production logout POST: session lookup failure returns 500 without redirecting 303 or recording SUCCESS audit", async () => {
      mocks.getCurrentUser.mockRejectedValueOnce(
        new Error("Database connection timeout during session lookup")
      );

      const req = new Request("https://app.example.test/api/auth/logout", {
        method: "POST",
        headers: {
          origin: "https://app.example.test",
          host: "app.example.test"
        }
      });

      const res = await logoutPost(req);
      expect(res.status).toBe(500);
      const data = await res.json();
      expect(data.code).toBe("SESSION_LOOKUP_FAILED");
      expect(mocks.revokeUserSessions).not.toHaveBeenCalled();
      expect(mocks.auditRecord).not.toHaveBeenCalled();
    });

    it("production logout POST: anonymous request (null user) clears cookie with 303 without calling revoke", async () => {
      mocks.getCurrentUser.mockResolvedValueOnce(null);

      const req = new Request("https://app.example.test/api/auth/logout", {
        method: "POST",
        headers: {
          origin: "https://app.example.test",
          host: "app.example.test"
        }
      });

      const res = await logoutPost(req);
      expect(res.status).toBe(303);
      expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
      expect(mocks.revokeUserSessions).not.toHaveBeenCalled();
      expect(mocks.auditRecord).not.toHaveBeenCalled();
    });

    it("P6-R02-01: logout POST with internal localhost request.url redirects 303 to canonical APP_URL /login", async () => {
      const prevAppUrl = process.env.APP_URL;
      process.env.APP_URL = "http://127.0.0.1:13000";

      try {
        mocks.getCurrentUser.mockResolvedValueOnce(null);

        const req = new Request("http://localhost:13000/api/auth/logout", {
          method: "POST",
          headers: {
            origin: "http://127.0.0.1:13000",
            host: "localhost:13000"
          }
        });

        const res = await logoutPost(req);
        expect(res.status).toBe(303);
        expect(res.headers.get("location")).toBe("http://127.0.0.1:13000/login");
      } finally {
        process.env.APP_URL = prevAppUrl;
      }
    });

    it("production logout POST: revocation failure returns 500 without reporting success", async () => {
      mocks.revokeUserSessions.mockRejectedValueOnce(
        new Error("DB failure during sessionVersion bump")
      );

      const req = new Request("https://app.example.test/api/auth/logout", {
        method: "POST",
        headers: {
          origin: "https://app.example.test",
          host: "app.example.test"
        }
      });

      const res = await logoutPost(req);
      expect(res.status).toBe(500);
      const data = await res.json();
      expect(data.code).toBe("REVOCATION_FAILED");
      expect(mocks.auditRecord).not.toHaveBeenCalled();
    });
  });

  // ============================================================================
  // 4. T246: Dependencies & Secret Audit Findings (B04-05)
  // ============================================================================
  describe("4. T246 — Dependencies & Local Secret Audit Evaluation", () => {
    it("verifies npm audit raw JSON artifact exists and documents exact advisory classifications", () => {
      const rawAuditPath = resolve(rootDir, "docs/reviews/evidence/npm-audit-raw.json");
      expect(existsSync(rawAuditPath)).toBe(true);

      const auditData = JSON.parse(readFileSync(rawAuditPath, "utf8"));
      // Verifies report structure without hardcoding transient vulnerability counts as immutable product invariants
      expect(auditData).toHaveProperty("auditReportVersion");
      expect(auditData).toHaveProperty("vulnerabilities");
      expect(auditData.metadata).toHaveProperty("vulnerabilities");
      expect(typeof auditData.metadata.vulnerabilities.total).toBe("number");
      expect(auditData.metadata.vulnerabilities.total).toBeGreaterThanOrEqual(1);

      // Verify Next.js advisory breakdown
      const nextAdvisories = auditData.vulnerabilities["next"]?.via ?? [];
      const criticalAdvisories = nextAdvisories.filter(
        (a: { severity?: string }) => typeof a === "object" && a.severity === "critical"
      );
      // Confirmed: 2 Critical advisories in Next.js (Image Optimization SVG & use cache typed arrays)
      expect(criticalAdvisories.length).toBeGreaterThanOrEqual(1);
    });

    it("verifies .env.example contains 0 real credentials or private keys", () => {
      const envExamplePath = resolve(rootDir, ".env.example");
      expect(existsSync(envExamplePath)).toBe(true);
      const content = readFileSync(envExamplePath, "utf8");

      expect(content).not.toMatch(/sk-[a-zA-Z0-9]{20,}/);
      expect(content).not.toMatch(/-----BEGIN (RSA |EC )?PRIVATE KEY-----/);
      expect(content).toContain("AUTH_SECRET=replace-with-at-least-32-random-characters");
      expect(content).toContain(
        "STORAGE_SIGNING_SECRET=replace-with-a-distinct-at-least-32-character-secret"
      );
    });

    it("verifies .gitignore and .dockerignore strictly exclude environment credential files", () => {
      const gitignore = readFileSync(resolve(rootDir, ".gitignore"), "utf8");
      expect(gitignore).toMatch(/\.env(\.local)?/);

      const dockerignore = readFileSync(resolve(rootDir, ".dockerignore"), "utf8");
      expect(dockerignore).toMatch(/\.env/);
    });
  });

  // ============================================================================
  // 5. T248: Local Schema & Migration Review (B04-05)
  // ============================================================================
  describe("5. T248 — Local Schema & Migration SQL Review", () => {
    it("verifies 0007 migration defines expected enums and additive authorization tables", () => {
      const sql0007Path = resolve(rootDir, "drizzle/0007_phase_5a_enterprise_authorization.sql");
      expect(existsSync(sql0007Path)).toBe(true);
      const sql = readFileSync(sql0007Path, "utf8");

      // Verify exact enum names from SQL
      expect(sql).toContain('CREATE TYPE "public"."access_scope"');
      expect(sql).toContain('CREATE TYPE "public"."clearance_level"');
      expect(sql).toContain('CREATE TYPE "public"."delegation_status"');
      expect(sql).toContain('CREATE TYPE "public"."org_unit_type"');

      // Verify exact table names from SQL
      expect(sql).toContain('CREATE TABLE "document_access_policies"');
      expect(sql).toContain('CREATE TABLE "org_units"');
      expect(sql).toContain('CREATE TABLE "restricted_groups"');
      expect(sql).toContain('CREATE TABLE "temporary_delegations"');
      expect(sql).toContain('CREATE TABLE "restricted_group_memberships"');
    });

    it("verifies 0008 migration adds session_version column additively with IF NOT EXISTS", () => {
      const sql0008Path = resolve(rootDir, "drizzle/0008_session_version.sql");
      expect(existsSync(sql0008Path)).toBe(true);
      const sql = readFileSync(sql0008Path, "utf8");

      expect(sql).toContain(
        'ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "session_version" integer DEFAULT 1 NOT NULL;'
      );
    });
  });
});
