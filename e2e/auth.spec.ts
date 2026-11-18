import { expect, test } from "@playwright/test";

async function login(page: import("@playwright/test").Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email nội bộ").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("DemoOnly!2026");
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page).toHaveURL(/\/app/);
}

test("basic login reaches the workspace", async ({ page }) => {
  await login(page, "employee@demo.local");
  await expect(page.getByText(/An/).first()).toBeVisible();
});
test("employee cannot open the admin area", async ({ page }) => {
  await login(page, "employee@demo.local");
  await page.goto("/app/admin");
  await expect(page.getByText("Bạn không có quyền truy cập")).toBeVisible();
});
test("admin can open the admin area", async ({ page }) => {
  await login(page, "admin@demo.local");
  await page.goto("/app/admin");
  await expect(page.getByRole("heading", { name: "Quản trị hệ thống" })).toBeVisible();
});
test("pilot user rm.khdn can login and employee.khdn is blocked from admin", async ({ page }) => {
  await login(page, "rm.khdn@demo.local");
  await expect(page.getByText(/Nam Lê Hoàng/).first()).toBeVisible();

  await page.context().clearCookies();
  await login(page, "employee.khdn@demo.local");
  await page.goto("/app/admin");
  await expect(page).toHaveURL(/\/app\/forbidden/);
  await expect(page.getByText("Bạn không có quyền truy cập")).toBeVisible();
});
