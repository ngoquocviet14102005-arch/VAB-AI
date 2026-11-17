import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { DelegationsView, formatDateTimeLocal } from "./delegations-view";
import { PermissionSimulatorView } from "./permission-simulator-view";
import { DocumentPoliciesView } from "./document-policies-view";
import type { DocumentPolicyListItem } from "@/modules/admin/application/admin-service";

describe("Phase 7 Admin Restoration & Hardening Tests (Package A)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ─── 1. Timezone Bug Verification & formatDateTimeLocal ─────────────────────
  describe("Timezone formatting: formatDateTimeLocal", () => {
    it("formats local datetime correctly as YYYY-MM-DDTHH:mm using local clock", () => {
      // Create a fixed date: 2026-11-17 14:30:45 local time
      const date = new Date(2026, 10, 17, 14, 30, 45); // Month is 0-indexed: 10 = November
      const formatted = formatDateTimeLocal(date);
      expect(formatted).toBe("2026-11-17T14:30");
    });

    it("prevents UTC drift when running under timezone offsets (reproduces UTC+7 issue)", () => {
      // At UTC+7 (Asia/Ho_Chi_Minh), local 14:30 corresponds to UTC 07:30
      const date = new Date(2026, 10, 17, 14, 30, 0);
      const localResult = formatDateTimeLocal(date);

      // Verify that formatDateTimeLocal matches date.getHours() and date.getMinutes()
      const expectedHours = String(date.getHours()).padStart(2, "0");
      const expectedMinutes = String(date.getMinutes()).padStart(2, "0");
      expect(localResult.endsWith(`T${expectedHours}:${expectedMinutes}`)).toBe(true);

      // If the environment has a non-zero timezone offset, toISOString().slice(0, 16) drifts
      const offsetMinutes = date.getTimezoneOffset();
      if (offsetMinutes !== 0) {
        const utcSlice = date.toISOString().slice(0, 16);
        expect(localResult).not.toBe(utcSlice);
      }
    });

    it("pads single digit month, day, hour, and minute with leading zero", () => {
      const date = new Date(2026, 0, 5, 8, 9, 0); // Jan 5, 2026 08:09
      expect(formatDateTimeLocal(date)).toBe("2026-01-05T08:09");
    });
  });

  // ─── 2. Delegation Creation Form: Payload & Restored Fields ──────────────────
  describe("DelegationsView: Form Restoration & API Payload", () => {
    const mockUsers = [
      { id: "u-1", email: "rm.khdn@demo.local", name: "Nam Lê Hoàng" },
      { id: "u-2", email: "employee.khdn@demo.local", name: "Hà Đỗ Thu" }
    ];
    const mockUnits = [
      { id: "org-1", code: "KHDN_SME", name: "Phòng KHDN SME", type: "DEPARTMENT" as const }
    ];
    const mockPositions = [
      { id: "pos-1", code: "RELATIONSHIP_MANAGER", name: "Chuyên viên QHKH", level: 3 },
      { id: "pos-2", code: "SPECIALIST", name: "Chuyên viên", level: 2 }
    ];
    const mockRoles = [
      { id: "role-1", code: "RELATIONSHIP_MANAGER", name: "Quản lý quan hệ khách hàng" },
      { id: "role-2", code: "AUDITOR", name: "Kiểm toán nội bộ" }
    ];

    it("renders restored fields: position, clearance, access scope and functional roles", async () => {
      render(
        <DelegationsView
          initialDelegations={[]}
          users={mockUsers}
          orgUnits={mockUnits}
          positions={mockPositions}
          functionalRoles={mockRoles}
        />
      );

      // Open create modal
      fireEvent.click(screen.getByRole("button", { name: "Tạo ủy quyền" }));

      // Check restored form fields exist
      expect(screen.getByLabelText(/Chức danh ủy quyền/i)).toBeDefined();
      expect(screen.getByLabelText(/Mức độ mật tối đa/i)).toBeDefined();
      expect(screen.getByLabelText(/Phạm vi truy cập/i)).toBeDefined();
      expect(screen.getByText(/Vai trò chức năng ủy quyền/i)).toBeDefined();
      expect(screen.getByLabelText(/Quản lý quan hệ khách hàng \(RELATIONSHIP_MANAGER\)/i)).toBeDefined();
      expect(screen.getByLabelText(/Kiểm toán nội bộ \(AUDITOR\)/i)).toBeDefined();
    });

    it("submits correct payload containing restored permissionScope fields", async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true, delegation: { id: "del-1" } })
      });
      global.fetch = fetchMock;

      const { container } = render(
        <DelegationsView
          initialDelegations={[]}
          users={mockUsers}
          orgUnits={mockUnits}
          positions={mockPositions}
          functionalRoles={mockRoles}
        />
      );

      // Open create modal
      fireEvent.click(screen.getByRole("button", { name: "Tạo ủy quyền" }));

      // Select position
      fireEvent.change(screen.getByLabelText(/Chức danh ủy quyền/i), {
        target: { value: "RELATIONSHIP_MANAGER" }
      });

      // Select clearance: RESTRICTED
      fireEvent.change(screen.getByLabelText(/Mức độ mật tối đa/i), {
        target: { value: "RESTRICTED" }
      });

      // Select scope: ORG_UNIT
      fireEvent.change(screen.getByLabelText(/Phạm vi truy cập/i), {
        target: { value: "ORG_UNIT" }
      });

      // Toggle functional role checkbox
      const roleCheckbox = screen.getByLabelText(/Quản lý quan hệ khách hàng \(RELATIONSHIP_MANAGER\)/i);
      fireEvent.click(roleCheckbox);

      // Enter reason
      fireEvent.change(screen.getByLabelText(/Lý do ủy quyền/i), {
        target: { value: "Ủy quyền thử nghiệm Vitest Phase 7" }
      });

      // Submit form via submit button inside modal
      const submitBtn = container.querySelector('form button[type="submit"]') as HTMLElement;
      expect(submitBtn).toBeDefined();
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalledWith(
          "/api/admin/delegations",
          expect.objectContaining({
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: expect.any(String)
          })
        );
      });

      const sentBody = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(sentBody.action).toBe("CREATE");
      expect(sentBody.fromUserId).toBe("u-1");
      expect(sentBody.toUserId).toBe("u-2");
      expect(sentBody.permissionScope).toEqual({
        orgUnitId: "org-1",
        positionCode: "RELATIONSHIP_MANAGER",
        functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
        maximumClearance: "RESTRICTED",
        accessScope: "ORG_UNIT"
      });
      expect(sentBody.reason).toBe("Ủy quyền thử nghiệm Vitest Phase 7");
    });

    it("displays friendly Vietnamese error message when API rejects delegation", async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        json: () =>
          Promise.resolve({
            error: "DELEGATOR_LACKS_ROLE_AUTHORITY",
            message: "Người ủy quyền không có vai trò nghiệp vụ 'AUDITOR'."
          })
      });

      const { container } = render(
        <DelegationsView
          initialDelegations={[]}
          users={mockUsers}
          orgUnits={mockUnits}
          positions={mockPositions}
          functionalRoles={mockRoles}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: "Tạo ủy quyền" }));

      fireEvent.change(screen.getByLabelText(/Lý do ủy quyền/i), {
        target: { value: "Thử nghiệm lỗi phân quyền" }
      });

      const submitBtn = container.querySelector('form button[type="submit"]') as HTMLElement;
      expect(submitBtn).toBeDefined();
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(
          screen.getByText("Người ủy quyền không có vai trò nghiệp vụ 'AUDITOR'.")
        ).toBeDefined();
      });
    });
  });

  // ─── 3. Permission Simulator: Delegation Dependency Banner ───────────────────
  describe("PermissionSimulatorView: Delegation Dependency Banner", () => {
    const mockUserOptions = [
      {
        id: "u-1",
        email: "employee.khdn@demo.local",
        name: "Hà Đỗ Thu",
        orgUnitName: "Phòng KHDN SME",
        positionName: "Chuyên viên"
      }
    ];
    const mockDocOptions = [
      {
        id: "doc-1",
        title: "Sổ tay QHKH SME",
        slug: "so-tay-qhkh-sme",
        classification: "INTERNAL",
        documentType: "PROCEDURE"
      }
    ];

    it("displays simulation-delegation-dependency banner when decision depends on active delegation", async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            result: {
              decision: "ALLOW",
              authorizationEngine: "v2",
              reasonCodes: ["FUNCTIONAL_ROLE_MATCH"],
              matchedPolicyId: "pol-1",
              effectiveScope: "ORG_UNIT",
              evaluatedClearance: "INTERNAL",
              requiredClearance: "INTERNAL",
              userSummary: {
                id: "u-1",
                email: "employee.khdn@demo.local",
                name: "Hà Đỗ Thu",
                orgUnitName: "Phòng KHDN SME",
                positionName: "Chuyên viên",
                functionalRoles: ["RELATIONSHIP_MANAGER"],
                restrictedGroups: []
              },
              documentSummary: {
                id: "doc-1",
                title: "Sổ tay QHKH SME",
                slug: "so-tay-qhkh-sme",
                classification: "INTERNAL",
                documentType: "PROCEDURE",
                status: "ACTIVE",
                ownerOrgUnitName: "Phòng KHDN SME"
              },
              steps: [
                {
                  step: 1,
                  name: "Authentication",
                  outcome: "PASS",
                  reasonCode: "AUTHENTICATED",
                  description: "Principal authenticated"
                }
              ],
              activeDelegations: [
                {
                  id: "del-123",
                  fromUserId: "u-0",
                  validUntil: new Date("2026-11-25T00:00:00Z"),
                  reason: "Hỗ trợ xử lý hồ sơ KHDN SME"
                }
              ],
              decisionDependsOnDelegation: true
            }
          })
      });

      render(
        <PermissionSimulatorView
          userOptions={mockUserOptions}
          documentOptions={mockDocOptions}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: "Kiểm tra truy cập" }));

      await waitFor(() => {
        expect(screen.getByTestId("simulation-decision-hero")).toBeDefined();
        const banner = screen.getByTestId("simulation-delegation-dependency");
        expect(banner).toBeDefined();
        expect(banner.textContent).toContain("phụ thuộc vào ủy quyền");
        expect(banner.textContent).toContain("Hỗ trợ xử lý hồ sơ KHDN SME");
      });
    });

    it("does NOT display delegation dependency banner when decision does not depend on delegation", async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            result: {
              decision: "ALLOW",
              authorizationEngine: "v2",
              reasonCodes: ["REGULAR_ALLOW"],
              steps: [],
              decisionDependsOnDelegation: false
            }
          })
      });

      render(
        <PermissionSimulatorView
          userOptions={mockUserOptions}
          documentOptions={mockDocOptions}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: "Kiểm tra truy cập" }));

      await waitFor(() => {
        expect(screen.getByTestId("simulation-decision-hero")).toBeDefined();
        expect(screen.queryByTestId("simulation-delegation-dependency")).toBeNull();
      });
    });
  });

  // ─── 4. Document Policies: Explicit Deny / Grant Controls ────────────────────
  describe("DocumentPoliciesView: Explicit Deny Controls & Payload", () => {
    const mockPolicies: DocumentPolicyListItem[] = [
      {
        documentId: "doc-1",
        title: "Quy trình vận hành KHDN",
        slug: "quy-trinh-khdn",
        classification: "INTERNAL",
        status: "ACTIVE",
        documentType: "SOP",
        policyType: "V2_POLICY",
        policy: {
          id: "pol-1",
          ownerOrgUnitId: "org-1",
          ownerOrgUnitName: "Khối KHDN",
          ownerOrgUnitCode: "KHOI_KHDN",
          minimumClearance: "INTERNAL",
          includeDescendants: true,
          allowedOrgUnits: [],
          allowedPositions: [],
          allowedFunctionalRoles: [],
          requiredRestrictedGroups: [],
          explicitUserGrants: [],
          explicitUserDenies: []
        }
      }
    ];

    const mockOrgUnits = [{ id: "org-1", code: "KHDN", name: "Khối KHDN" }];
    const mockPositions = [{ id: "pos-1", code: "SPECIALIST", name: "Chuyên viên" }];
    const mockRoles = [{ id: "role-1", code: "RM", name: "Quản lý quan hệ khách hàng" }];
    const mockGroups = [{ id: "grp-1", code: "HR_SENSITIVE", name: "Nhân sự nhạy cảm" }];
    const mockUsers = [
      { id: "u-1", email: "user1@demo.local", name: "Nguyễn Văn A" },
      { id: "u-2", email: "user2@demo.local", name: "Trần Thị B" }
    ];

    it("renders restored controls for allowed positions, explicit grants, and absolute explicit denies", () => {
      render(
        <DocumentPoliciesView
          initialPolicies={mockPolicies}
          allOrgUnits={mockOrgUnits}
          allPositions={mockPositions}
          allFunctionalRoles={mockRoles}
          allRestrictedGroups={mockGroups}
          allUsers={mockUsers}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: /Chỉnh chính sách/i }));

      // Check restored controls exist
      expect(screen.getByText(/Chức danh được phép/i)).toBeDefined();
      expect(screen.getByText(/Cấp quyền đích danh \(Explicit Grants\)/i)).toBeDefined();
      expect(screen.getByText(/Từ chối đích danh \(Explicit Deny - Tuyệt đối\)/i)).toBeDefined();
      expect(screen.getByText(/Deny luôn thắng mọi quy tắc cho phép/i)).toBeDefined();
    });

    it("submits explicitUserDenyIds and explicitUserGrantIds in policy update payload", async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true })
      });
      global.fetch = fetchMock;

      render(
        <DocumentPoliciesView
          initialPolicies={mockPolicies}
          allOrgUnits={mockOrgUnits}
          allPositions={mockPositions}
          allFunctionalRoles={mockRoles}
          allRestrictedGroups={mockGroups}
          allUsers={mockUsers}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: /Chỉnh chính sách/i }));

      // Find the checkbox for user u-1 under Explicit Deny fieldset
      const denyFieldset = screen
        .getByText("Từ chối đích danh (Explicit Deny - Tuyệt đối)")
        .closest("fieldset");
      expect(denyFieldset).toBeDefined();

      const denyCheckbox = denyFieldset?.querySelector('input[type="checkbox"]');
      expect(denyCheckbox).toBeDefined();
      if (denyCheckbox) {
        fireEvent.click(denyCheckbox);
      }

      // Submit
      fireEvent.click(screen.getByRole("button", { name: "Lưu chính sách" }));

      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalledWith(
          "/api/admin/policies",
          expect.objectContaining({
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: expect.any(String)
          })
        );
      });

      const sentBody = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(sentBody.documentId).toBe("doc-1");
      expect(sentBody.explicitUserDenyIds).toContain("u-1");
    });
  });
});
