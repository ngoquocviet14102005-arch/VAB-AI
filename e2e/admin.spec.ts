import { expect, test, type Page } from "@playwright/test";

/**
 * Admin workspace e2e (Phase 5C/5D) — aligned to the Phase 7 admin UI.
 *
 * Notes on the Phase 7 UI:
 * - Admin pages share the H1 "Quản trị hệ thống"; each page has its own H2.
 * - Edit/create/detail flows are modal dialogs (role="dialog"), not inline panels.
 * - The delegation create form exposes users, org unit, position, clearance, access scope,
 *   functional roles, validity window and reason.
 * - sysadmin@demo.local has no password hash in the DB-backed profile; these tests need
 *   ENABLE_DEMO_AUTH=true (as the legacy demo accounts do).
 */

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email nội bộ").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("DemoOnly!2026");
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page).toHaveURL(/\/app/, { timeout: 15000 });
}

let sysadminCookies: Awaited<ReturnType<import("@playwright/test").BrowserContext["cookies"]>> | null = null;

async function loginAsSysadmin(page: Page) {
  if (sysadminCookies) {
    await page.context().addCookies(sysadminCookies);
    return;
  }
  await login(page, "sysadmin@demo.local");
  sysadminCookies = await page.context().cookies();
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
    for (const route of [
      "/app/admin/organization",
      "/app/admin/simulator",
      "/app/admin/delegations"
    ]) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/app\/forbidden/);
    }
  });

  test("admin overview: sysadmin can access and inspect system metrics", async ({ page }) => {
    await loginAsSysadmin(page);

    await page.goto("/app/admin");
    await expect(page.getByRole("heading", { name: "Quản trị hệ thống", level: 1 })).toBeVisible();

    const metrics = page.getByTestId("admin-metrics");
    await expect(metrics).toContainText("Người dùng");
    await expect(metrics).toContainText("Đơn vị tổ chức");
    await expect(metrics).toContainText("Tài liệu");
    await expect(metrics).toContainText("Ủy quyền chờ duyệt");

    // Admin section navigation exposes every administration page
    for (const name of [
      "Cơ cấu tổ chức",
      "Người dùng & Phân quyền",
      "Ủy quyền",
      "Chính sách tài liệu",
      "Nhóm giới hạn",
      "Mô phỏng truy cập"
    ]) {
      await expect(page.getByRole("link", { name, exact: true }).first()).toBeVisible();
    }
  });

  test("organization tree: distinguishes official skeleton from pilot demo", async ({ page }) => {
    await loginAsSysadmin(page);

    await page.goto("/app/admin/organization");
    await expect(page.getByRole("heading", { name: "Cơ cấu tổ chức", level: 2 })).toBeVisible();

    // Provenance isolation note names both origins
    const provenance = page.getByText(/Phân định nguồn gốc/);
    await expect(provenance).toContainText("OFFICIAL_SKELETON");
    await expect(provenance).toContainText("PILOT_DEMO");

    // Official skeleton nodes carry the official badge
    await expect(page.getByTestId("badge-official-VIETABANK")).toBeVisible();

    // Expanding the whole tree reveals the pilot nodes with their own badge
    await page.getByRole("button", { name: "Mở rộng tất cả đơn vị" }).click();
    await expect(page.locator('[data-testid^="badge-pilot-"]').first()).toBeVisible();
  });

  test("users and assignments: inspects users, positions, clearance and scopes", async ({
    page
  }) => {
    await loginAsSysadmin(page);

    await page.goto("/app/admin/users");
    await expect(
      page.getByRole("heading", { name: "Người dùng & phân quyền", level: 2 })
    ).toBeVisible();

    // Search for KHDN RM
    await page.getByPlaceholder("Tên, email hoặc chức danh").fill("rm.khdn");
    await expect(page.getByText("rm.khdn@demo.local")).toBeVisible();

    // Open the edit dialog
    await page
      .getByRole("button", { name: /^Chỉnh quyền cho / })
      .first()
      .click();
    const dialog = page.getByRole("dialog", { name: "Chỉnh quyền người dùng" });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("#admin-edit-user-org")).toBeVisible();
    await expect(dialog.locator("#admin-edit-user-clearance")).toBeVisible();
    await expect(dialog.locator("#admin-edit-user-scope")).toBeVisible();

    // A no-op save must preserve the role's org-unit binding instead of
    // recreating it as an unscoped functional-role assignment.
    const [saveResponse] = await Promise.all([
      page.waitForResponse(
        (response) =>
          response.url().includes("/api/admin/users") && response.request().method() === "POST"
      ),
      dialog.getByRole("button", { name: "Lưu thay đổi" }).click()
    ]);
    expect(saveResponse.status()).toBe(200);
    await expect(
      page.getByText("Đã cập nhật phân quyền và ghi nhận nhật ký kiểm toán.")
    ).toBeVisible();
  });

  test("document policies: lists V2 policies, enforces explicit deny via UI and cleans up", async ({
    page
  }) => {
    test.setTimeout(90_000);
    await loginAsSysadmin(page);

    await page.goto("/app/admin/policies");
    await expect(
      page.getByRole("heading", { name: "Chính sách tài liệu", level: 2 })
    ).toBeVisible();

    // Open the policy dialog for Customer identity verification SOP
    await page
      .getByRole("button", { name: "Chỉnh chính sách Customer identity verification SOP" })
      .click();
    let dialog = page.getByRole("dialog", { name: "Chính sách truy cập" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Customer identity verification SOP");
    await expect(dialog.locator("#admin-policy-edit-clearance")).toBeVisible();
    await expect(dialog).toContainText("Quyền quản trị kỹ thuật không thay thế điều kiện này.");
    await expect(dialog).toContainText("Deny luôn thắng mọi quy tắc cho phép.");
    await dialog.getByRole("button", { name: "Hủy" }).click();
    await expect(dialog).toBeHidden();

    // Explicit Deny via UI on Doc B (Sổ tay nghiệp vụ Quan hệ Khách hàng Doanh nghiệp SME) for Nam Lê Hoàng
    const docBTitle = "Sổ tay nghiệp vụ Quan hệ Khách hàng Doanh nghiệp SME";
    await page.getByRole("button", { name: `Chỉnh chính sách ${docBTitle}` }).click();
    dialog = page.getByRole("dialog", { name: "Chính sách truy cập" });
    await expect(dialog).toBeVisible();

    const denyFieldset = dialog.locator("fieldset", { hasText: "Từ chối đích danh" });
    const rmCheckbox = denyFieldset.getByLabel(/Nam Lê Hoàng \(rm\.khdn@demo\.local\)/);
    await rmCheckbox.check();
    await expect(rmCheckbox).toBeChecked();

    await dialog.getByRole("button", { name: "Lưu chính sách" }).click();
    await expect(dialog).toBeHidden({ timeout: 10_000 });

    // Verify in Simulator that Nam Lê Hoàng is now DENIED on Doc B
    await page.goto("/app/admin/simulator");
    await page
      .locator("#admin-simulator-user-select")
      .selectOption("60000000-0000-4000-9000-000000000003");
    await page
      .locator("#admin-simulator-doc-select")
      .selectOption("80000000-0000-4000-9000-000000000002");
    await page.getByRole("button", { name: "Kiểm tra truy cập" }).click();
    await expect(page.getByTestId("simulation-decision-hero")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("simulation-decision-hero")).toContainText(
      "Chưa được phép truy cập"
    );

    // Cleanup: remove Explicit Deny so DB returns to clean baseline
    await page.goto("/app/admin/policies");
    await page.getByRole("button", { name: `Chỉnh chính sách ${docBTitle}` }).click();
    dialog = page.getByRole("dialog", { name: "Chính sách truy cập" });
    await expect(dialog).toBeVisible();
    const rmCheckboxCleanup = dialog
      .locator("fieldset", { hasText: "Từ chối đích danh" })
      .getByLabel(/Nam Lê Hoàng \(rm\.khdn@demo\.local\)/);
    await rmCheckboxCleanup.uncheck();
    await expect(rmCheckboxCleanup).not.toBeChecked();
    await dialog.getByRole("button", { name: "Lưu chính sách" }).click();
    await expect(dialog).toBeHidden({ timeout: 10_000 });
  });

  test("restricted groups: renders all 4 groups with anti-bypass security warnings", async ({
    page
  }) => {
    await loginAsSysadmin(page);

    await page.goto("/app/admin/restricted-groups");
    await expect(page.getByRole("heading", { name: "Nhóm giới hạn", level: 2 })).toBeVisible();

    // Anti-bypass note: seniority or technical admin never bypasses a restricted group
    await expect(page.getByText(/không tự động bỏ qua nhóm giới hạn/)).toBeVisible();

    // Verify the 4 seeded groups
    for (const name of [
      "Nhóm Tài liệu HĐQT & Chiến lược M&A",
      "Nhóm Dữ liệu nhân sự nhạy cảm",
      "Nhóm Kiểm toán nội bộ đặc biệt",
      "Nhóm Pháp chế & Tuân thủ trọng yếu"
    ]) {
      await expect(page.getByRole("heading", { name, level: 3 })).toBeVisible();
    }
    await expect(page.getByRole("button", { name: "Quản lý thành viên" })).toHaveCount(4);

    // Member management opens as a dialog and closes without changes
    await page.getByRole("button", { name: "Quản lý thành viên" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Thành viên nhóm" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Đóng quản lý nhóm" }).click();
    await expect(dialog).toBeHidden();
  });

  test("permission simulator: evaluates exact access path and renders the audit trace", async ({
    page
  }) => {
    test.setTimeout(60000);
    await loginAsSysadmin(page);

    await page.goto("/app/admin/simulator");
    await expect(page.getByRole("heading", { name: "Mô phỏng truy cập", level: 2 })).toBeVisible();

    // Run the simulation and wait for the response
    const simulateButton = page.getByRole("button", { name: "Kiểm tra truy cập" });
    await expect(simulateButton).toBeVisible();

    const [response] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/admin/simulator")),
      simulateButton.click()
    ]);
    expect(response.status()).toBe(200);

    // Decision verdict appears
    const verdict = page.getByTestId("simulation-decision-hero");
    await expect(verdict).toBeVisible({ timeout: 15000 });
    await expect(verdict.getByRole("heading", { level: 3 })).toHaveText(
      /Được phép truy cập|Chưa được phép truy cập/
    );

    // Step-by-step audit trace is rendered with a pass/fail/skip label per step
    const steps = page.locator("ol.admin-steps > li");
    expect(await steps.count()).toBeGreaterThanOrEqual(1);
    await expect(steps.first()).toContainText(/Đáp ứng|Chưa đáp ứng|Bỏ qua/);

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
  const names = {
    rm: "Nam Lê Hoàng",
    employee: "Hà Đỗ Thu",
    auditor: "Toán Vũ Kiểm",
    retail: "Lẻ Bùi Khách"
  };

  type DelegationInput = {
    fromUserId: string;
    toUserId: string;
    orgUnitId: string;
    roles: string[];
    clearance: "INTERNAL" | "RESTRICTED";
    accessScope: "ORG_UNIT" | "EXPLICIT";
    reason: string;
    validFrom?: Date;
    validUntil?: Date;
  };

  /** Creates a delegation through the admin API (the UI form cannot set roles/clearance/scope). */
  async function createDelegationViaApi(page: Page, input: DelegationInput) {
    const response = await page.request.post("/api/admin/delegations", {
      data: {
        action: "CREATE",
        fromUserId: input.fromUserId,
        toUserId: input.toUserId,
        permissionScope: {
          orgUnitId: input.orgUnitId,
          functionalRoleCodes: input.roles,
          maximumClearance: input.clearance,
          accessScope: input.accessScope
        },
        validFrom: (input.validFrom ?? new Date(Date.now() - 60_000)).toISOString(),
        validUntil: (input.validUntil ?? new Date(Date.now() + 24 * 60 * 60 * 1000)).toISOString(),
        reason: input.reason
      }
    });
    expect(response.status()).toBe(200);
  }

  /** Opens the detail dialog of the first table row matching the given texts. */
  async function openDelegationDetail(page: Page, rowTexts: string[]) {
    let row = page.locator("tbody tr");
    for (const text of rowTexts) row = row.filter({ hasText: text });
    await row.first().getByRole("button", { name: "Xem chi tiết" }).click();
    const dialog = page.getByRole("dialog", { name: "Chi tiết ủy quyền" });
    await expect(dialog).toBeVisible();
    return dialog;
  }

  test("create, simulator dependency, revoke, and employee route protection", async ({ page }) => {
    test.setTimeout(90_000);
    await loginAsSysadmin(page);
    await page.goto("/app/admin/delegations");
    await expect(page.getByRole("heading", { name: "Ủy quyền tạm thời", level: 2 })).toBeVisible();

    // Create role-backed delegation COMPLETELY through the UI form
    const reason = `E2E Phase 5D active delegation ${Date.now()}`;
    await page.getByRole("button", { name: "Tạo ủy quyền", exact: true }).click();
    const form = page.getByRole("dialog", { name: "Tạo ủy quyền" });
    await expect(form).toBeVisible();
    await form.locator("#delegation-create-from-user").selectOption(ids.rm);
    await form.locator("#delegation-create-to-user").selectOption(ids.employee);
    await form.locator("#delegation-create-org-unit").selectOption(ids.rmOrg);
    await form.locator("#delegation-create-clearance").selectOption("INTERNAL");
    await form.locator("#delegation-create-access-scope").selectOption("ORG_UNIT");
    await form.getByLabel(/\(RELATIONSHIP_MANAGER\)/).check();
    await form.locator("#delegation-create-reason").fill(reason);
    await form.getByRole("button", { name: "Tạo ủy quyền", exact: true }).click();
    await expect(page.getByText("Tạo ủy quyền thành công")).toBeVisible();
    await expect(form).toBeHidden({ timeout: 10_000 });

    // The new delegation is listed and its detail shows the reason
    const detail = await openDelegationDetail(page, [names.rm, `Nhận: ${names.employee}`]);
    await expect(detail).toContainText(reason);
    await detail.getByRole("button", { name: "Đóng chi tiết ủy quyền" }).click();
    await expect(detail).toBeHidden();

    // The UI-created role-backed delegation is honoured by the simulator with dependency notice
    await page.goto("/app/admin/simulator");
    await page.locator("#admin-simulator-user-select").selectOption(ids.employee);
    await page.locator("#admin-simulator-doc-select").selectOption(ids.docB);
    await page.getByRole("button", { name: "Kiểm tra truy cập" }).click();
    await expect(page.getByTestId("simulation-decision-hero")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("simulation-decision-hero")).toContainText("Được phép truy cập");
    await expect(page.getByTestId("simulation-delegation-dependency")).toBeVisible();
    await expect(page.getByTestId("simulation-delegation-dependency")).toContainText(
      "phụ thuộc vào ủy quyền"
    );
    expect(await page.locator("ol.admin-steps > li").count()).toBeGreaterThanOrEqual(5);

    // Revoke every active delegation created above through the UI
    await page.goto("/app/admin/delegations");
    await page.getByRole("button", { name: "Đang hiệu lực", exact: true }).click();
    for (let guard = 0; guard < 4; guard += 1) {
      const active = page.locator("tbody tr").filter({ hasText: `Nhận: ${names.employee}` });
      if ((await active.count()) === 0) break;
      await active.first().getByRole("button", { name: "Xem chi tiết" }).click();
      const dialog = page.getByRole("dialog", { name: "Chi tiết ủy quyền" });
      page.once("dialog", (d) => d.accept("E2E Phase 5D revoke"));
      await dialog.getByRole("button", { name: "Thu hồi quyền" }).click();
      await expect(dialog).toBeHidden();
    }
    await expect(
      page.locator("tbody tr").filter({ hasText: `Nhận: ${names.employee}` })
    ).toHaveCount(0);

    // Employee cannot reach the delegation admin route
    await page.context().clearCookies();
    await login(page, "employee@demo.local");
    await page.goto("/app/admin/delegations");
    await expect(page).toHaveURL(/\/app\/forbidden/);
  });

  test("restricted delegation requires approval and supports rejection", async ({ page }) => {
    test.setTimeout(90_000);
    await loginAsSysadmin(page);
    await page.goto("/app/admin/delegations");

    // Create RESTRICTED delegation completely via UI -> goes to pending approval
    const approvedReason = `E2E Phase 5D restricted approval ${Date.now()}`;
    await page.getByRole("button", { name: "Tạo ủy quyền", exact: true }).click();
    const form = page.getByRole("dialog", { name: "Tạo ủy quyền" });
    await expect(form).toBeVisible();
    await form.locator("#delegation-create-from-user").selectOption(ids.auditor);
    await form.locator("#delegation-create-to-user").selectOption(ids.employee);
    await form.locator("#delegation-create-org-unit").selectOption(ids.auditOrg);
    await form.locator("#delegation-create-clearance").selectOption("RESTRICTED");
    await form.locator("#delegation-create-access-scope").selectOption("EXPLICIT");
    await form.getByLabel(/\(AUDITOR\)/).check();
    await form.locator("#delegation-create-reason").fill(approvedReason);
    await form.getByRole("button", { name: "Tạo ủy quyền", exact: true }).click();
    await expect(page.getByText("Tạo ủy quyền thành công")).toBeVisible();
    await expect(form).toBeHidden({ timeout: 10_000 });

    await page.getByRole("button", { name: "Chờ duyệt", exact: true }).click();
    let detail = await openDelegationDetail(page, [names.auditor, `Nhận: ${names.employee}`]);
    await expect(detail).toContainText("PENDING_APPROVAL");
    page.once("dialog", (d) => d.accept());
    await detail.getByRole("button", { name: "Duyệt yêu cầu" }).click();
    await expect(detail).toBeHidden();

    // Approved delegation becomes active; revoke it to leave the data clean
    await page.getByRole("button", { name: "Đang hiệu lực", exact: true }).click();
    detail = await openDelegationDetail(page, [names.auditor, `Nhận: ${names.employee}`]);
    await expect(detail).toContainText("ACTIVE");
    page.once("dialog", (d) => d.accept("E2E Phase 5D cleanup"));
    await detail.getByRole("button", { name: "Thu hồi quyền" }).click();
    await expect(detail).toBeHidden();

    // A second restricted request is rejected
    await createDelegationViaApi(page, {
      fromUserId: ids.auditor,
      toUserId: ids.retail,
      orgUnitId: ids.auditOrg,
      roles: ["AUDITOR"],
      clearance: "RESTRICTED",
      accessScope: "EXPLICIT",
      reason: `E2E Phase 5D restricted rejection ${Date.now()}`
    });
    await page.goto("/app/admin/delegations");
    await page.getByRole("button", { name: "Chờ duyệt", exact: true }).click();
    detail = await openDelegationDetail(page, [names.auditor, `Nhận: ${names.retail}`]);
    page.once("dialog", (d) => d.accept("E2E Phase 5D reject"));
    await detail.getByRole("button", { name: "Từ chối" }).click();
    await expect(detail).toBeHidden();

    // Rejected request leaves the pending queue
    await expect(page.locator("tbody tr").filter({ hasText: `Nhận: ${names.retail}` })).toHaveCount(
      0
    );
    await page.getByRole("button", { name: "Đã kết thúc", exact: true }).click();
    await expect(
      page
        .locator("tbody tr")
        .filter({ hasText: `Nhận: ${names.retail}` })
        .first()
    ).toContainText(/Đã từ chối|Đã thu hồi/);
  });

  test("expired delegation is detected and rendered read-only", async ({ page }) => {
    await loginAsSysadmin(page);
    await createDelegationViaApi(page, {
      fromUserId: ids.rm,
      toUserId: ids.employee,
      orgUnitId: ids.rmOrg,
      roles: ["RELATIONSHIP_MANAGER"],
      clearance: "INTERNAL",
      accessScope: "ORG_UNIT",
      reason: `E2E Phase 5D expiry detection ${Date.now()}`,
      validFrom: new Date(Date.now() - 60_000),
      validUntil: new Date(Date.now() + 2_000)
    });
    await page.waitForTimeout(2_500);
    await page.goto("/app/admin/delegations");
    await page.getByRole("button", { name: "Đã kết thúc", exact: true }).click();

    const expiredRow = page.locator("tbody tr").filter({ hasText: "Đã hết hạn" }).first();
    await expect(expiredRow).toBeVisible();
    await expiredRow.getByRole("button", { name: "Xem chi tiết" }).click();
    const dialog = page.getByRole("dialog", { name: "Chi tiết ủy quyền" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("EXPIRED");
    // Read-only: no revoke / approve / reject actions on an expired delegation
    await expect(
      dialog.getByRole("button", { name: /Thu hồi quyền|Duyệt yêu cầu|Từ chối/ })
    ).toHaveCount(0);
  });
});
