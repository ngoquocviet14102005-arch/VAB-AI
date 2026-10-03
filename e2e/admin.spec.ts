import { expect, test } from "@playwright/test";

async function login(page: import("@playwright/test").Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email nội bộ").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("DemoOnly!2026");
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page).toHaveURL(/\/app/);
}

test.describe("Phase 5C: Enterprise Permission Administration UI", () => {
  test("security boundary: regular employee cannot access admin workspace", async ({ page }) => {
    await login(page, "employee@demo.local");

    // Sidebar should not display admin link
    const adminNavLink = page.getByRole("link", { name: "Quản trị" });
    await expect(adminNavLink).not.toBeVisible();

    // Direct URL navigation should redirect to forbidden
    await page.goto("/app/admin");
    await expect(page).toHaveURL(/\/app\/forbidden/);
    await expect(page.getByText("Bạn không có quyền truy cập")).toBeVisible();

    // Subroutes also blocked
    await page.goto("/app/admin/organization");
    await expect(page).toHaveURL(/\/app\/forbidden/);
    await page.goto("/app/admin/simulator");
    await expect(page).toHaveURL(/\/app\/forbidden/);
    await page.goto("/app/admin/delegations");
    await expect(page).toHaveURL(/\/app\/forbidden/);
  });

  test("admin overview: sysadmin can access and inspect system metrics", async ({ page }) => {
    await login(page, "sysadmin@demo.local");

    await page.goto("/app/admin");
    await expect(page.getByRole("heading", { name: "Quản trị hệ thống" })).toBeVisible();

    // Verify key metrics
    await expect(page.getByRole("link", { name: /Đơn vị tổ chức/ })).toBeVisible();
    await expect(page.getByText("Khung chính thức")).toBeVisible();
    await expect(page.getByText("Thử nghiệm KHDN")).toBeVisible();
    await expect(page.getByText("Chính sách tài liệu V2")).toBeVisible();
  });

  test("organization tree: distinguishes official skeleton from pilot demo", async ({ page }) => {
    await login(page, "sysadmin@demo.local");

    await page.goto("/app/admin/organization");
    await expect(
      page.getByRole("heading", { name: "Sơ đồ Phân cấp Đơn vị Tổ chức" })
    ).toBeVisible();

    // Check provenance isolation disclaimer
    await expect(page.getByText("Quy tắc phân định nguồn gốc cơ cấu tổ chức")).toBeVisible();

    // Check badges
    await expect(page.getByText("OFFICIAL_SKELETON").first()).toBeVisible();
    await expect(page.getByText("PILOT_DEMO").first()).toBeVisible();
  });

  test("users and assignments: inspects users, positions, clearance and scopes", async ({
    page
  }) => {
    await login(page, "sysadmin@demo.local");

    await page.goto("/app/admin/users");
    await expect(
      page.getByRole("heading", { name: "Quản lý Phân quyền Người dùng" })
    ).toBeVisible();

    // Search for KHDN RM
    const searchInput = page.getByPlaceholder("Tìm theo email, tên, phòng ban hoặc chức danh...");
    await searchInput.fill("rm.khdn");
    await expect(page.getByText("rm.khdn@demo.local")).toBeVisible();

    // Open edit modal
    await page.getByRole("button", { name: "Sửa" }).first().click();
    await expect(page.getByText("Phân quyền Người dùng:")).toBeVisible();
    await expect(page.getByText("Đơn vị tổ chức (Org Unit)")).toBeVisible();
    await expect(page.getByText("Mức độ mật (Clearance)")).toBeVisible();

    // A no-op save must preserve the role's org-unit binding instead of
    // recreating it as an unscoped functional-role assignment.
    const [saveResponse] = await Promise.all([
      page.waitForResponse(
        (response) =>
          response.url().includes("/api/admin/users") && response.request().method() === "POST"
      ),
      page.getByRole("button", { name: "Lưu phân quyền" }).click()
    ]);
    expect(saveResponse.status()).toBe(200);
    await expect(
      page.getByText("Đã cập nhật phân quyền và ghi nhận nhật ký kiểm toán.")
    ).toBeVisible();
  });

  test("document policies: displays V2 policies and enforces absolute deny rule", async ({
    page
  }) => {
    await login(page, "sysadmin@demo.local");

    await page.goto("/app/admin/policies");
    await expect(
      page.getByRole("heading", { name: "Quản lý Chính sách Phân quyền Tài liệu" })
    ).toBeVisible();

    // Verify V2_POLICY badge
    await expect(page.getByText("V2_POLICY").first()).toBeVisible();

    // Open policy modal
    await page.getByRole("button", { name: "Cấu hình" }).first().click();
    await expect(page.getByText("Cấu hình Chính sách Bảo mật Tài liệu")).toBeVisible();
    await expect(page.getByText("Explicit Deny là Tuyệt đối (Absolute Deny)")).toBeVisible();

    // Close modal
    await page.getByRole("button", { name: "Hủy" }).click();
  });

  test("restricted groups: renders all 4 groups with anti-bypass security warnings", async ({
    page
  }) => {
    await login(page, "sysadmin@demo.local");

    await page.goto("/app/admin/restricted-groups");
    await expect(
      page.getByRole("heading", { name: "Quản lý Nhóm Giới hạn (Restricted Groups)" })
    ).toBeVisible();

    // Verify anti-bypass banner
    await expect(page.getByText("Quy tắc Miễn nhiễm Vượt cấp & Quản trị")).toBeVisible();
    await expect(page.getByText("No Seniority or Admin Bypass")).toBeVisible();

    // Verify 4 groups
    await expect(page.getByText("INTERNAL_AUDIT")).toBeVisible();
    await expect(page.getByText("HR_SENSITIVE")).toBeVisible();
    await expect(page.getByText("LEGAL_COMPLIANCE")).toBeVisible();
    await expect(page.getByText("BOARD_RESTRICTED")).toBeVisible();
  });

  test("permission simulator: evaluates exact access path and renders 10-step audit trace", async ({
    page
  }) => {
    test.setTimeout(60000);
    await login(page, "sysadmin@demo.local");

    await page.goto("/app/admin/simulator");
    await expect(
      page.getByRole("heading", {
        name: "Trình Mô phỏng Quyết định Phân quyền (Permission Simulator)"
      })
    ).toBeVisible();

    // Click run simulation button and wait for response
    const simulateButton = page.getByRole("button", { name: "Chạy mô phỏng" });
    await expect(simulateButton).toBeVisible();

    const [response] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/admin/simulator")),
      simulateButton.click()
    ]);
    expect(response.status()).toBe(200);

    // Decision Hero appears
    await expect(page.getByTestId("simulation-decision-hero")).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId("simulation-decision-badge")).toBeVisible();
    await expect(page.getByTestId("simulation-engine-badge")).toContainText("V2");

    // 10-Step audit trace table is rendered
    await expect(
      page.getByText("Nhật ký 10 Bước Đánh giá Quyết định (Authorization Audit Trace)")
    ).toBeVisible();
    await expect(page.getByText("#1").first()).toBeVisible();
    await expect(page.getByRole("cell", { name: "Authentication" })).toBeVisible();

    // Verify zero content leakage: actual document text content is never shown
    await expect(
      page.getByText("Tài liệu hướng dẫn quy trình vận hành chung áp dụng")
    ).not.toBeVisible();
  });
});

test.describe("Phase 5D: Temporary delegation administration", () => {
  const ids = {
    rm: "60000000-0000-4000-9000-000000000003",
    employee: "60000000-0000-4000-9000-000000000005",
    auditor: "60000000-0000-4000-9000-000000000007",
    retail: "60000000-0000-4000-9000-000000000008",
    rmOrg: "20000000-0000-4000-9000-000000000101",
    auditOrg: "10000000-0000-4000-9000-000000000020",
    docB: "80000000-0000-4000-9000-000000000002"
  };

  async function createDelegationThroughUi(
    page: import("@playwright/test").Page,
    input: {
      fromUserId: string;
      toUserId: string;
      orgUnitId: string;
      role: string;
      clearance: "INTERNAL" | "RESTRICTED";
      accessScope: "ORG_UNIT" | "EXPLICIT";
      reason: string;
    }
  ) {
    await page.getByRole("button", { name: "Tạo ủy quyền mới" }).click();
    const form = page.locator("form").filter({ hasText: "Lý do ủy quyền nghiệp vụ" });
    const selects = form.locator("select");
    await selects.nth(0).selectOption(input.fromUserId);
    await selects.nth(1).selectOption(input.toUserId);
    await selects.nth(2).selectOption(input.orgUnitId);
    await selects.nth(4).selectOption(input.clearance);
    await selects.nth(5).selectOption(input.accessScope);
    await form.getByRole("checkbox", { name: input.role }).check();
    await form.locator("textarea").fill(input.reason);
    await form.getByRole("button", { name: "Lưu ủy quyền" }).click();
    await expect(page.getByText("Tạo ủy quyền thành công")).toBeVisible();
    await expect(page.getByText(input.reason)).toBeVisible({ timeout: 15_000 });
  }

  test("create, simulator dependency, revoke, and employee route protection", async ({ page }) => {
    test.setTimeout(90_000);
    await login(page, "sysadmin@demo.local");
    await page.goto("/app/admin/delegations");
    await expect(page.getByRole("heading", { name: /Quản lý Ủy quyền Tạm thời/ })).toBeVisible();

    const reason = "E2E Phase 5D active delegation";
    await createDelegationThroughUi(page, {
      fromUserId: ids.rm,
      toUserId: ids.employee,
      orgUnitId: ids.rmOrg,
      role: "RELATIONSHIP_MANAGER",
      clearance: "INTERNAL",
      accessScope: "ORG_UNIT",
      reason
    });

    await page.goto("/app/admin/simulator");
    const simulatorSelects = page.locator("select");
    await simulatorSelects.nth(0).selectOption(ids.employee);
    await simulatorSelects.nth(1).selectOption(ids.docB);
    await page.getByRole("button", { name: "Chạy mô phỏng" }).click();
    await expect(page.getByTestId("simulation-decision-badge")).toContainText("ALLOW");
    await expect(page.getByTestId("simulation-delegation-dependency")).toContainText(
      "phụ thuộc vào ủy quyền"
    );

    await page.goto("/app/admin/delegations");
    await page.getByPlaceholder("Tìm theo tên người dùng, email, lý do...").fill(reason);
    const row = page.locator("tr").filter({ hasText: reason });
    page.once("dialog", (dialog) => dialog.accept("E2E Phase 5D revoke"));
    await row.getByRole("button", { name: "Thu hồi" }).click();
    await expect(row.getByText("Đã thu hồi", { exact: true })).toBeVisible();

    await page.context().clearCookies();
    await login(page, "employee@demo.local");
    await page.goto("/app/admin/delegations");
    await expect(page).toHaveURL(/\/app\/forbidden/);
  });

  test("restricted delegation requires approval and supports rejection", async ({ page }) => {
    test.setTimeout(90_000);
    await login(page, "sysadmin@demo.local");
    await page.goto("/app/admin/delegations");

    const approvedReason = "E2E Phase 5D restricted approval";
    await createDelegationThroughUi(page, {
      fromUserId: ids.auditor,
      toUserId: ids.employee,
      orgUnitId: ids.auditOrg,
      role: "AUDITOR",
      clearance: "RESTRICTED",
      accessScope: "EXPLICIT",
      reason: approvedReason
    });
    await page.getByPlaceholder("Tìm theo tên người dùng, email, lý do...").fill(approvedReason);
    let row = page.locator("tr").filter({ hasText: approvedReason });
    await expect(row.getByText("Chờ phê duyệt")).toBeVisible();
    page.once("dialog", (dialog) => dialog.accept());
    await row.getByRole("button", { name: "Phê duyệt" }).click();
    await expect(row.getByText("Đang hiệu lực")).toBeVisible();

    await page.getByPlaceholder("Tìm theo tên người dùng, email, lý do...").fill("");
    const rejectedReason = "E2E Phase 5D restricted rejection";
    await createDelegationThroughUi(page, {
      fromUserId: ids.auditor,
      toUserId: ids.retail,
      orgUnitId: ids.auditOrg,
      role: "AUDITOR",
      clearance: "RESTRICTED",
      accessScope: "EXPLICIT",
      reason: rejectedReason
    });
    await page.getByPlaceholder("Tìm theo tên người dùng, email, lý do...").fill(rejectedReason);
    row = page.locator("tr").filter({ hasText: rejectedReason });
    page.once("dialog", (dialog) => dialog.accept("E2E Phase 5D reject"));
    await row.getByRole("button", { name: "Từ chối" }).click();
    await expect(row.getByText("Đã thu hồi")).toBeVisible();
  });

  test("expired delegation is detected and rendered read-only", async ({ page }) => {
    await login(page, "sysadmin@demo.local");
    const reason = "E2E Phase 5D expiry detection";
    const response = await page.request.post("/api/admin/delegations", {
      data: {
        action: "CREATE",
        fromUserId: ids.rm,
        toUserId: ids.employee,
        permissionScope: {
          orgUnitId: ids.rmOrg,
          functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
          maximumClearance: "INTERNAL",
          accessScope: "ORG_UNIT"
        },
        validFrom: new Date(Date.now() - 60_000).toISOString(),
        validUntil: new Date(Date.now() + 2_000).toISOString(),
        reason
      }
    });
    expect(response.status()).toBe(200);
    await page.waitForTimeout(2_500);
    await page.goto("/app/admin/delegations");
    await page.getByPlaceholder("Tìm theo tên người dùng, email, lý do...").fill(reason);
    const row = page.locator("tr").filter({ hasText: reason });
    await expect(row.getByText("Đã hết hạn")).toBeVisible();
    await expect(row.getByRole("button", { name: /Thu hồi|Phê duyệt|Từ chối/ })).toHaveCount(0);
  });
});
