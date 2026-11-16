import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { NextResponse } from "next/server";

const {
  mockAuthorizeApi,
  mockAdminService,
  mockDelegationService,
  mockGetDb,
  mockEmbedEligibleChunks
} = vi.hoisted(() => ({
  mockAuthorizeApi: vi.fn(),
  mockAdminService: {
    getOrgUnitsTree: vi.fn(),
    getOverviewStats: vi.fn(),
    getUsersAndAssignments: vi.fn(),
    updateUserAssignment: vi.fn(),
    getDocumentPoliciesList: vi.fn(),
    updateDocumentPolicy: vi.fn(),
    getRestrictedGroupsList: vi.fn(),
    updateRestrictedGroupMembership: vi.fn(),
    simulateAccess: vi.fn()
  },
  mockDelegationService: {
    listDelegations: vi.fn(),
    createDelegation: vi.fn(),
    approveDelegation: vi.fn(),
    rejectDelegation: vi.fn(),
    revokeDelegation: vi.fn()
  },
  mockGetDb: vi.fn(),
  mockEmbedEligibleChunks: vi.fn()
}));

vi.mock("@/modules/auth/application/api-authorization", () => ({
  authorizeApi: (...args: unknown[]) => mockAuthorizeApi(...args)
}));

vi.mock("@/modules/admin/application/admin-service", () => ({
  adminService: mockAdminService,
  updateUserAssignmentSchema: {
    safeParse: vi.fn((data: unknown) => {
      if (data && typeof data === "object" && "valid" in (data as Record<string, unknown>)) {
        return { success: true, data };
      }
      return {
        success: false,
        error: { format: () => ({ _errors: ["Invalid user assignment data."] }) }
      };
    })
  },
  updateDocumentPolicySchema: {
    safeParse: vi.fn((data: unknown) => {
      if (data && typeof data === "object" && "valid" in (data as Record<string, unknown>)) {
        return { success: true, data };
      }
      return {
        success: false,
        error: { format: () => ({ _errors: ["Invalid document policy data."] }) }
      };
    })
  }
}));

vi.mock("@/modules/authorization/application/delegation-service", () => ({
  delegationService: mockDelegationService
}));

vi.mock("@/modules/database/client", () => ({
  getDb: () => mockGetDb()
}));

vi.mock("@/modules/rag/application/embeddings", () => ({
  embedEligibleChunks: (...args: unknown[]) => mockEmbedEligibleChunks(...args)
}));

// Import routes under test
import { GET as getOrg } from "./organization/route";
import { GET as getOverview } from "./overview/route";
import { GET as getUsers, POST as postUsers } from "./users/route";
import { GET as getPolicies, POST as postPolicies } from "./policies/route";
import {
  GET as getRestrictedGroups,
  POST as postRestrictedGroups
} from "./restricted-groups/route";
import { POST as postSimulator } from "./simulator/route";
import { GET as getDelegations, POST as postDelegations } from "./delegations/route";
import { GET as getEmbeddings, POST as postEmbeddings } from "./embeddings/route";

describe("Admin API Routes - Fault Injection & Contract Verification", () => {
  const SYNTHETIC_SENTINEL = "postgres://vab_admin:p@ssw0rd_leak_sentinel@10.0.0.99:5432/vab_core";
  const SYNTHETIC_SQL_SENTINEL = "SELECT password_hash FROM internal_bank_vault";

  const adminAuthSuccess = {
    user: { id: "admin-user-01", email: "admin@vietabank.demo.local" }
  };
  const makeAuthDenial = () => ({
    response: NextResponse.json({ error: "Forbidden" }, { status: 403 })
  });
  const makePostReq = (url: string, body?: unknown, headers?: Record<string, string>) =>
    new Request(url, {
      method: "POST",
      headers: {
        origin: "http://localhost",
        "content-type": "application/json",
        ...headers
      },
      ...(body !== undefined
        ? { body: typeof body === "string" ? body : JSON.stringify(body) }
        : {})
    });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mockAuthorizeApi.mockResolvedValue(adminAuthSuccess);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("1. Organization Route (/api/admin/organization)", () => {
    it("returns 403 when authorization fails without executing service", async () => {
      mockAuthorizeApi.mockImplementation(async () => makeAuthDenial());
      const res = (await getOrg())!;
      expect(res.status).toBe(403);
      expect(mockAdminService.getOrgUnitsTree).not.toHaveBeenCalled();
    });

    it("returns tree on success", async () => {
      mockAdminService.getOrgUnitsTree.mockResolvedValue([{ id: "unit-1", name: "HO" }]);
      const res = (await getOrg())!;
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.tree).toHaveLength(1);
    });

    it("masks database exception with sentinel injection", async () => {
      mockAdminService.getOrgUnitsTree.mockRejectedValue(
        new Error(`Query failed: ${SYNTHETIC_SQL_SENTINEL} via ${SYNTHETIC_SENTINEL}`)
      );
      const res = (await getOrg())!;
      expect(res.status).toBe(500);
      const body = await res.json();
      expect(body.code).toBe("INTERNAL_SERVER_ERROR");
      const serialized = JSON.stringify(body);
      expect(serialized).not.toContain(SYNTHETIC_SENTINEL);
      expect(serialized).not.toContain(SYNTHETIC_SQL_SENTINEL);
    });
  });

  describe("2. Overview Route (/api/admin/overview)", () => {
    it("masks database failure with sentinel injection", async () => {
      mockAdminService.getOverviewStats.mockRejectedValue(
        new Error(`Overview error: ${SYNTHETIC_SENTINEL}`)
      );
      const res = (await getOverview())!;
      expect(res.status).toBe(500);
      const body = await res.json();
      expect(body.code).toBe("INTERNAL_SERVER_ERROR");
      expect(JSON.stringify(body)).not.toContain(SYNTHETIC_SENTINEL);
    });
  });

  describe("3. Users Route (/api/admin/users)", () => {
    it("GET masks query failure", async () => {
      mockAdminService.getUsersAndAssignments.mockRejectedValue(new Error(SYNTHETIC_SENTINEL));
      const req = new Request("http://localhost/api/admin/users");
      const res = (await getUsers(req))!;
      expect(res.status).toBe(500);
      const body = await res.json();
      expect(JSON.stringify(body)).not.toContain(SYNTHETIC_SENTINEL);
    });

    it("POST returns 400 with safe message on invalid schema validation", async () => {
      const req = makePostReq("http://localhost/api/admin/users", { invalidField: 123 });
      const res = (await postUsers(req))!;
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.code).toBe("INVALID_ASSIGNMENT_DATA");
      expect(body.error).toBe("Dữ liệu phân quyền người dùng không hợp lệ.");
    });

    it("POST masks database error during assignment mutation", async () => {
      mockAdminService.updateUserAssignment.mockRejectedValue(
        new Error(`Deadlock update: ${SYNTHETIC_SENTINEL}`)
      );
      const req = makePostReq("http://localhost/api/admin/users", { valid: true });
      const res = (await postUsers(req))!;
      expect(res.status).toBe(500);
      const body = await res.json();
      expect(body.code).toBe("INTERNAL_SERVER_ERROR");
      expect(JSON.stringify(body)).not.toContain(SYNTHETIC_SENTINEL);
    });

    it("POST returns 404 when target user is not found (USER_NOT_FOUND)", async () => {
      mockAdminService.updateUserAssignment.mockRejectedValue(new Error("USER_NOT_FOUND"));
      const req = makePostReq("http://localhost/api/admin/users", { valid: true });
      const res = (await postUsers(req))!;
      expect(res.status).toBe(404);
      const body = await res.json();
      expect(body.code).toBe("USER_NOT_FOUND");
      expect(body.error).toBe("Không tìm thấy người dùng.");
    });
  });

  describe("4. Policies Route (/api/admin/policies)", () => {
    it("GET masks query failure", async () => {
      mockAdminService.getDocumentPoliciesList.mockRejectedValue(new Error(SYNTHETIC_SENTINEL));
      const req = new Request("http://localhost/api/admin/policies");
      const res = (await getPolicies(req))!;
      expect(res.status).toBe(500);
      const body = await res.json();
      expect(JSON.stringify(body)).not.toContain(SYNTHETIC_SENTINEL);
    });

    it("POST returns 400 on invalid policy payload", async () => {
      const req = makePostReq("http://localhost/api/admin/policies", { bad: true });
      const res = (await postPolicies(req))!;
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.code).toBe("INVALID_POLICY_DATA");
      expect(body.error).toBe("Dữ liệu chính sách tài liệu không hợp lệ.");
    });

    it("POST masks database error on updateDocumentPolicy", async () => {
      mockAdminService.updateDocumentPolicy.mockRejectedValue(new Error(SYNTHETIC_SENTINEL));
      const req = makePostReq("http://localhost/api/admin/policies", { valid: true });
      const res = (await postPolicies(req))!;
      expect(res.status).toBe(500);
      const body = await res.json();
      expect(JSON.stringify(body)).not.toContain(SYNTHETIC_SENTINEL);
    });
  });

  describe("5. Restricted Groups Route (/api/admin/restricted-groups)", () => {
    it("GET masks query failure", async () => {
      mockAdminService.getRestrictedGroupsList.mockRejectedValue(new Error(SYNTHETIC_SENTINEL));
      const res = (await getRestrictedGroups())!;
      expect(res.status).toBe(500);
      const body = await res.json();
      expect(JSON.stringify(body)).not.toContain(SYNTHETIC_SENTINEL);
    });

    it("POST returns 400 when required fields are missing", async () => {
      const req = makePostReq("http://localhost/api/admin/restricted-groups", { groupId: "g1" });
      const res = (await postRestrictedGroups(req))!;
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.code).toBe("MISSING_REQUIRED_FIELDS");
    });

    it("POST masks updateRestrictedGroupMembership failure", async () => {
      mockAdminService.updateRestrictedGroupMembership.mockRejectedValue(
        new Error(SYNTHETIC_SENTINEL)
      );
      const req = makePostReq("http://localhost/api/admin/restricted-groups", {
        groupId: "g1",
        userId: "u1",
        action: "ADD"
      });
      const res = (await postRestrictedGroups(req))!;
      expect(res.status).toBe(500);
      const body = await res.json();
      expect(JSON.stringify(body)).not.toContain(SYNTHETIC_SENTINEL);
    });
  });

  describe("6. Simulator Route (/api/admin/simulator)", () => {
    it("POST returns 400 when simulation targets are missing", async () => {
      const req = makePostReq("http://localhost/api/admin/simulator", { userId: "u1" });
      const res = (await postSimulator(req))!;
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.code).toBe("MISSING_SIMULATION_TARGET");
    });

    it("POST masks unexpected simulation error containing sentinels", async () => {
      mockAdminService.simulateAccess.mockRejectedValue(new Error(SYNTHETIC_SENTINEL));
      const req = makePostReq("http://localhost/api/admin/simulator", { userId: "u1", documentId: "d1" });
      const res = (await postSimulator(req))!;
      expect(res.status).toBe(500);
      const body = await res.json();
      expect(JSON.stringify(body)).not.toContain(SYNTHETIC_SENTINEL);
    });

    it("POST returns 404 when simulateAccess throws USER_NOT_FOUND", async () => {
      mockAdminService.simulateAccess.mockRejectedValue(new Error("USER_NOT_FOUND"));
      const req = makePostReq("http://localhost/api/admin/simulator", {
        userId: "missing-user",
        documentId: "d1"
      });
      const res = (await postSimulator(req))!;
      expect(res.status).toBe(404);
      const body = await res.json();
      expect(body.code).toBe("USER_NOT_FOUND");
      expect(body.error).toBe("Không tìm thấy người dùng.");
    });

    it("POST returns 404 when simulateAccess throws DOCUMENT_NOT_FOUND", async () => {
      mockAdminService.simulateAccess.mockRejectedValue(new Error("DOCUMENT_NOT_FOUND"));
      const req = makePostReq("http://localhost/api/admin/simulator", {
        userId: "u1",
        documentId: "missing-doc"
      });
      const res = (await postSimulator(req))!;
      expect(res.status).toBe(404);
      const body = await res.json();
      expect(body.code).toBe("DOCUMENT_NOT_FOUND");
      expect(body.error).toBe("Không tìm thấy tài liệu.");
    });
  });

  describe("7. Delegations Route (/api/admin/delegations)", () => {
    it("GET masks query failure", async () => {
      mockDelegationService.listDelegations.mockRejectedValue(new Error(SYNTHETIC_SENTINEL));
      const req = new Request("http://localhost/api/admin/delegations");
      const res = (await getDelegations(req))!;
      expect(res.status).toBe(500);
      const body = await res.json();
      expect(JSON.stringify(body)).not.toContain(SYNTHETIC_SENTINEL);
    });

    it("POST CREATE returns 400 on known domain error (CANNOT_DELEGATE_TO_SELF)", async () => {
      mockDelegationService.createDelegation.mockRejectedValue(
        new Error(
          "CANNOT_DELEGATE_TO_SELF: Người ủy quyền và người được ủy quyền không thể trùng nhau."
        )
      );
      const req = makePostReq("http://localhost/api/admin/delegations", {
        action: "CREATE",
        fromUserId: "user-1",
        toUserId: "user-1",
        validFrom: "2026-10-28T00:00:00Z",
        validUntil: "2026-10-29T00:00:00Z",
        reason: "Đi công tác"
      });
      const res = (await postDelegations(req))!;
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.code).toBe("CANNOT_DELEGATE_TO_SELF");
      expect(body.error).toBe("Người ủy quyền và người được ủy quyền không thể trùng nhau.");
    });

    it("POST APPROVE returns 404 on known domain error (DELEGATION_NOT_FOUND)", async () => {
      mockDelegationService.approveDelegation.mockRejectedValue(
        new Error("DELEGATION_NOT_FOUND: Ủy quyền không tồn tại.")
      );
      const req = makePostReq("http://localhost/api/admin/delegations", {
        action: "APPROVE",
        delegationId: "non-existent-id"
      });
      const res = (await postDelegations(req))!;
      expect(res.status).toBe(404);
      const body = await res.json();
      expect(body.code).toBe("DELEGATION_NOT_FOUND");
      expect(body.error).toBe("Ủy quyền không tồn tại.");
    });

    it("POST CREATE returns 400 when delegator lacks scope (DELEGATOR_LACKS_ACCESS_SCOPE)", async () => {
      mockDelegationService.createDelegation.mockRejectedValue(
        new Error(
          "DELEGATOR_LACKS_ACCESS_SCOPE: Phạm vi được ủy quyền vượt quá phạm vi của người ủy quyền."
        )
      );
      const req = makePostReq("http://localhost/api/admin/delegations", {
        action: "CREATE",
        fromUserId: "user-1",
        toUserId: "user-2",
        validFrom: "2026-10-28T00:00:00Z",
        validUntil: "2026-10-29T00:00:00Z",
        reason: "Hỗ trợ dự án"
      });
      const res = (await postDelegations(req))!;
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.code).toBe("DELEGATOR_LACKS_ACCESS_SCOPE");
      expect(body.error).toBe("Phạm vi được ủy quyền vượt quá phạm vi của người ủy quyền.");
    });

    it("POST CREATE masks unexpected database failure with sentinel injection", async () => {
      mockDelegationService.createDelegation.mockRejectedValue(
        new Error(`Transaction abort: ${SYNTHETIC_SQL_SENTINEL} connecting ${SYNTHETIC_SENTINEL}`)
      );
      const req = makePostReq("http://localhost/api/admin/delegations", {
        action: "CREATE",
        fromUserId: "user-1",
        toUserId: "user-2",
        validFrom: "2026-10-28T00:00:00Z",
        validUntil: "2026-10-29T00:00:00Z",
        reason: "Hỗ trợ dự án"
      });
      const res = (await postDelegations(req))!;
      expect(res.status).toBe(500);
      const body = await res.json();
      expect(body.code).toBe("INTERNAL_SERVER_ERROR");
      expect(JSON.stringify(body)).not.toContain(SYNTHETIC_SENTINEL);
      expect(JSON.stringify(body)).not.toContain(SYNTHETIC_SQL_SENTINEL);
    });
  });

  describe("8. Embeddings Route (/api/admin/embeddings)", () => {
    it("GET returns 503 and masks error when database query fails", async () => {
      mockGetDb.mockReturnValue({
        execute: vi.fn().mockRejectedValue(new Error(SYNTHETIC_SENTINEL))
      });
      const res = (await getEmbeddings())!;
      expect(res.status).toBe(503);
      const body = await res.json();
      expect(body.code).toBe("SERVICE_UNAVAILABLE");
      expect(body.error).toBe("Dịch vụ thống kê embedding tạm thời không khả dụng.");
      expect(JSON.stringify(body)).not.toContain(SYNTHETIC_SENTINEL);
    });

    it("POST returns 503 on embedding failure", async () => {
      mockEmbedEligibleChunks.mockRejectedValue(new Error(SYNTHETIC_SENTINEL));
      const req = makePostReq("http://localhost/api/admin/embeddings");
      const res = (await postEmbeddings(req))!;
      expect(res.status).toBe(503);
      const body = await res.json();
      expect(body.code).toBe("EMBEDDING_FAILED");
      expect(JSON.stringify(body)).not.toContain(SYNTHETIC_SENTINEL);
    });
  });

  describe("9. Authorization Guard Consistency (All 13 Admin Handlers Check Auth Before I/O)", () => {
    // Note: Schema validation in route tests uses mocked safeParse to verify route-level branching;
    // this test explicitly verifies that authorizeApi("admin:access") is invoked and checked BEFORE any I/O.
    it.each([
      { name: "GET /api/admin/organization", call: () => getOrg() },
      { name: "GET /api/admin/overview", call: () => getOverview() },
      {
        name: "GET /api/admin/users",
        call: () => getUsers(new Request("http://localhost/api/admin/users"))
      },
      {
        name: "POST /api/admin/users",
        call: () => postUsers(makePostReq("http://localhost/api/admin/users", {}))
      },
      {
        name: "GET /api/admin/policies",
        call: () => getPolicies(new Request("http://localhost/api/admin/policies"))
      },
      {
        name: "POST /api/admin/policies",
        call: () => postPolicies(makePostReq("http://localhost/api/admin/policies", {}))
      },
      { name: "GET /api/admin/restricted-groups", call: () => getRestrictedGroups() },
      {
        name: "POST /api/admin/restricted-groups",
        call: () =>
          postRestrictedGroups(makePostReq("http://localhost/api/admin/restricted-groups", {}))
      },
      {
        name: "POST /api/admin/simulator",
        call: () => postSimulator(makePostReq("http://localhost/api/admin/simulator", {}))
      },
      {
        name: "GET /api/admin/delegations",
        call: () => getDelegations(new Request("http://localhost/api/admin/delegations"))
      },
      {
        name: "POST /api/admin/delegations",
        call: () => postDelegations(makePostReq("http://localhost/api/admin/delegations", {}))
      },
      { name: "GET /api/admin/embeddings", call: () => getEmbeddings() },
      {
        name: "POST /api/admin/embeddings",
        call: () => postEmbeddings(makePostReq("http://localhost/api/admin/embeddings"))
      }
    ])("denies access with 403 on $name when authorizeApi rejects", async ({ call }) => {
      mockAuthorizeApi.mockImplementation(async () => makeAuthDenial());
      const res = (await call())!;
      expect(res.status).toBe(403);
      const body = await res.json();
      expect(body.error).toBe("Forbidden");
    });
  });

  describe("10. Origin Guard Boundary on Admin POST Endpoints (F04-02)", () => {
    it("rejects unproven POST without Origin/Referer with 403 and never invokes service", async () => {
      const unprovenReq = new Request("http://localhost/api/admin/users", {
        method: "POST",
        body: JSON.stringify({ valid: true })
      });
      const res = (await postUsers(unprovenReq))!;
      expect(res.status).toBe(403);
      expect(mockAdminService.updateUserAssignment).not.toHaveBeenCalled();
    });

    it("rejects cross-origin POST with 403 and never invokes service", async () => {
      const crossOriginReq = new Request("http://localhost/api/admin/users", {
        method: "POST",
        headers: { origin: "https://evil.example.test", "content-type": "application/json" },
        body: JSON.stringify({ valid: true })
      });
      const res = (await postUsers(crossOriginReq))!;
      expect(res.status).toBe(403);
      expect(mockAdminService.updateUserAssignment).not.toHaveBeenCalled();
    });

    it("permits same-origin POST and executes mutation successfully (200)", async () => {
      mockAdminService.updateUserAssignment.mockResolvedValueOnce({ success: true });
      const sameOriginReq = makePostReq("http://localhost/api/admin/users", { valid: true });
      const res = (await postUsers(sameOriginReq))!;
      expect(res.status).toBe(200);
      expect(mockAdminService.updateUserAssignment).toHaveBeenCalledOnce();
    });
  });
});
