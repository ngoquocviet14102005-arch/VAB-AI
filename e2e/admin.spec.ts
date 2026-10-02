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

    // Close modal
    await page.getByRole("button", { name: "Hủy" }).click();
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
