import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  handleAdminApiError,
  parseDomainError,
  KNOWN_ADMIN_DOMAIN_ERRORS,
  DEFAULT_SAFE_ERROR_MESSAGE,
  DEFAULT_SAFE_UNAVAILABLE_MESSAGE
} from "./api-errors";

describe("Admin API Error Handler & Sanitization", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("parseDomainError", () => {
    it("correctly identifies known delegation domain error codes", () => {
      const error = new Error("CANNOT_DELEGATE_TO_SELF: Người ủy quyền không thể tự ủy quyền");
      const parsed = parseDomainError(error);
      expect(parsed).not.toBeNull();
      expect(parsed?.code).toBe("CANNOT_DELEGATE_TO_SELF");
      expect(parsed?.status).toBe(400);
      expect(parsed?.message).toBe(KNOWN_ADMIN_DOMAIN_ERRORS.CANNOT_DELEGATE_TO_SELF.message);
    });

    it("identifies DELEGATION_NOT_FOUND as 404 status", () => {
      const error = new Error("DELEGATION_NOT_FOUND: Không tìm thấy bản ghi");
      const parsed = parseDomainError(error);
      expect(parsed).not.toBeNull();
      expect(parsed?.code).toBe("DELEGATION_NOT_FOUND");
      expect(parsed?.status).toBe(404);
    });

    it("identifies admin entity lookups (USER_NOT_FOUND, DOCUMENT_NOT_FOUND) as 404", () => {
      const userErr = parseDomainError(new Error("USER_NOT_FOUND"));
      expect(userErr).not.toBeNull();
      expect(userErr?.status).toBe(404);
      expect(userErr?.code).toBe("USER_NOT_FOUND");

      const docErr = parseDomainError(new Error("DOCUMENT_NOT_FOUND"));
      expect(docErr).not.toBeNull();
      expect(docErr?.status).toBe(404);
      expect(docErr?.code).toBe("DOCUMENT_NOT_FOUND");
    });

    it("identifies delegation scope errors as 400", () => {
      const scopeErr = parseDomainError(
        new Error("DELEGATOR_LACKS_ACCESS_SCOPE: Phạm vi vượt quá thẩm quyền")
      );
      expect(scopeErr).not.toBeNull();
      expect(scopeErr?.status).toBe(400);
      expect(scopeErr?.code).toBe("DELEGATOR_LACKS_ACCESS_SCOPE");
      expect(scopeErr?.message).toBe(
        KNOWN_ADMIN_DOMAIN_ERRORS.DELEGATOR_LACKS_ACCESS_SCOPE.message
      );
    });

    it("returns null for non-domain errors and arbitrary system exceptions", () => {
      const error = new Error("connect ECONNREFUSED 127.0.0.1:5432");
      expect(parseDomainError(error)).toBeNull();
    });

    it("returns null for non-Error types", () => {
      expect(parseDomainError("some string")).toBeNull();
      expect(parseDomainError(null)).toBeNull();
      expect(parseDomainError(undefined)).toBeNull();
    });
  });

  describe("handleAdminApiError", () => {
    const SYNTHETIC_SENTINEL_SQL =
      "SELECT * FROM secret_vab_credentials WHERE secret_key = 'sk_test_12345'";
    const SYNTHETIC_SENTINEL_HOST =
      "postgresql://admin:super_secret_pw@production-core.vab.internal:5432/db";
    const SYNTHETIC_SENTINEL_STACK = "Error: at Database.connect (D:\\VAB AI\\src\\db.ts:42:15)";

    it("handles known domain errors with safe client messages and 4xx status", async () => {
      const domainErr = new Error("RESTRICTED_GROUPS_NOT_DELEGATABLE: Raw internal details");
      const res = handleAdminApiError(domainErr, "delegation:create");

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.code).toBe("RESTRICTED_GROUPS_NOT_DELEGATABLE");
      expect(data.error).toBe(KNOWN_ADMIN_DOMAIN_ERRORS.RESTRICTED_GROUPS_NOT_DELEGATABLE.message);
      expect(data.message).toBe(
        KNOWN_ADMIN_DOMAIN_ERRORS.RESTRICTED_GROUPS_NOT_DELEGATABLE.message
      );
      expect(data.error).not.toContain("Raw internal details");
      expect(consoleWarnSpy).toHaveBeenCalled();
    });

    it("masks unexpected database failures and NEVER leaks SQL, host, or stack trace sentinels to the client", async () => {
      const complexSentinelError = new Error(
        `Database query failed: ${SYNTHETIC_SENTINEL_SQL} on ${SYNTHETIC_SENTINEL_HOST}\n${SYNTHETIC_SENTINEL_STACK}`
      );

      const res = handleAdminApiError(complexSentinelError, "users:update");

      expect(res.status).toBe(500);
      const data = await res.json();

      // Assert safe generic response
      expect(data.code).toBe("INTERNAL_SERVER_ERROR");
      expect(data.error).toBe(DEFAULT_SAFE_ERROR_MESSAGE);
      expect(data.message).toBe(DEFAULT_SAFE_ERROR_MESSAGE);

      // Strict assertions: Sentinels MUST NOT leak
      const rawResponseText = JSON.stringify(data);
      expect(rawResponseText).not.toContain("secret_vab_credentials");
      expect(rawResponseText).not.toContain("super_secret_pw");
      expect(rawResponseText).not.toContain("production-core.vab.internal");
      expect(rawResponseText).not.toContain("sk_test_12345");
      expect(rawResponseText).not.toContain("Database query failed");
      expect(rawResponseText).not.toContain("Database.connect");
    });

    it("sanitizes console.error and does NOT print the raw error message or connection strings to server log", () => {
      const rawLeakingError = new Error(
        `Connection to ${SYNTHETIC_SENTINEL_HOST} failed with ${SYNTHETIC_SENTINEL_SQL}`
      );

      handleAdminApiError(rawLeakingError, "organization:get");

      expect(consoleErrorSpy).toHaveBeenCalledOnce();
      const loggedMessage = consoleErrorSpy.mock.calls[0][0];

      expect(loggedMessage).toContain("[AdminApi:organization:get] INTERNAL_SERVER_ERROR");
      expect(loggedMessage).not.toContain(SYNTHETIC_SENTINEL_HOST);
      expect(loggedMessage).not.toContain(SYNTHETIC_SENTINEL_SQL);
      expect(loggedMessage).not.toContain("super_secret_pw");
    });

    it("supports custom status 503 and service unavailable messages", async () => {
      const serviceError = new Error("Redis connection dropped");
      const res = handleAdminApiError(serviceError, "embeddings:get", { status: 503 });

      expect(res.status).toBe(503);
      const data = await res.json();
      expect(data.code).toBe("SERVICE_UNAVAILABLE");
      expect(data.error).toBe(DEFAULT_SAFE_UNAVAILABLE_MESSAGE);
    });
  });

  // Dedicated describe block integrating Codex B01-1 to B01-3 independent reproduction tests
  describe("Independent batch01 API error contracts (Codex B01-1 to B01-3 reproduction)", () => {
    it("maps actual missing-user error emitted by admin-service to 404 (B01-1)", async () => {
      const response = handleAdminApiError(new Error("USER_NOT_FOUND"), "simulator:simulate");
      expect(response.status).toBe(404);
      const data = await response.json();
      expect(data.code).toBe("USER_NOT_FOUND");
      expect(data.error).not.toBe("USER_NOT_FOUND");
      expect(data.error).toBe("Không tìm thấy người dùng.");
    });

    it("maps actual insufficient-delegator-scope error to safe domain 400 (B01-1)", async () => {
      const response = handleAdminApiError(
        new Error("DELEGATOR_LACKS_ACCESS_SCOPE: synthetic scope detail"),
        "delegations:post"
      );
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.code).toBe("DELEGATOR_LACKS_ACCESS_SCOPE");
      expect(JSON.stringify(data)).not.toContain("synthetic scope detail");
      expect(data.error).toBe("Phạm vi được ủy quyền vượt quá phạm vi của người ủy quyền.");
    });

    it.each(["constructor", "toString", "__proto__"])(
      "treats inherited Object key %s as an unexpected error (B01-2)",
      async (name) => {
        const response = handleAdminApiError(new Error(name), "users:get");
        expect(response.status).toBe(500);
        expect(parseDomainError(new Error(name))).toBeNull();
        expect((await response.json()).code).toBe("INTERNAL_SERVER_ERROR");
      }
    );

    it("does not copy arbitrary error.name into sanitized server logs (B01-3)", () => {
      const error = new Error("synthetic unexpected failure");
      error.name =
        "SYNTHETIC_SECRET_IN_ERROR_NAME postgres://demo:fake-secret@internal.invalid/db\nSELECT synthetic_private_table";
      handleAdminApiError(error, "users:get");
      const logged = JSON.stringify(consoleErrorSpy.mock.calls);
      expect(logged).not.toContain("SYNTHETIC_SECRET_IN_ERROR_NAME");
      expect(logged).not.toContain("fake-secret");
      expect(logged).not.toContain("synthetic_private_table");
      expect(logged).toContain("CustomError");
    });

    it("keeps ordinary unexpected query errors generic", async () => {
      const response = handleAdminApiError(
        new Error("SYNTHETIC_SQL_SENTINEL SELECT private_table"),
        "organization:get"
      );
      expect(response.status).toBe(500);
      expect(JSON.stringify(await response.json())).not.toContain("SYNTHETIC_SQL_SENTINEL");
    });

    it("keeps existing delegation not-found mapping safe", async () => {
      const response = handleAdminApiError(
        new Error("DELEGATION_NOT_FOUND: SYNTHETIC_PRIVATE_DETAIL"),
        "delegations:post"
      );
      expect(response.status).toBe(404);
      const data = await response.json();
      expect(JSON.stringify(data)).not.toContain("SYNTHETIC_PRIVATE_DETAIL");
      expect(data.code).toBe("DELEGATION_NOT_FOUND");
    });
  });
});
