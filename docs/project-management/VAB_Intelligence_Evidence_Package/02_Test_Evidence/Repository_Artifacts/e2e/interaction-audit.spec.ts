import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

const password = "DemoOnly!2026";

function watchRuntimeErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

async function hideNextDevTools(page: Page) {
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
}

async function login(page: Page, email = "employee@demo.local") {
  await page.goto("/login");
  await hideNextDevTools(page);
  await page.getByLabel("Email nội bộ").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page).toHaveURL(/\/app/);
}

test("login, shell navigation, disabled-feature cleanup and logout", async ({ page }) => {
  const runtimeErrors = watchRuntimeErrors(page);
  await page.goto("/login");
  await hideNextDevTools(page);

  const passwordInput = page.getByLabel("Mật khẩu", { exact: true });
  await expect(passwordInput).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Hiện mật khẩu" }).focus();
  await page.keyboard.press("Enter");
  await expect(passwordInput).toHaveAttribute("type", "text");
  await expect(page.getByText("Cần cấp lại mật khẩu? Liên hệ quản trị viên IT.")).toBeVisible();
  await expect(page.getByText("Ghi nhớ đăng nhập")).toHaveCount(0);

  await page.getByLabel("Email nội bộ").fill("employee@demo.local");
  await passwordInput.fill("Incorrect!2026");
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
  runtimeErrors.length = 0; // The expected 401 is intentionally exercised above.
  await passwordInput.fill(password);
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page).toHaveURL(/\/app/);

  await expect(page.getByRole("link", { name: "Quản trị" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Kiểm toán" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Thông báo" })).toHaveCount(0);

  await page.getByRole("button", { name: "Thu gọn sidebar" }).click();
  await expect(page.getByRole("button", { name: "Mở rộng sidebar" })).toBeVisible();
  await page.getByRole("button", { name: "Mở rộng sidebar" }).click();

  await page.getByRole("link", { name: "Tình huống" }).click();
  await expect(page).toHaveURL(/\/app\/cases/);
  await page.getByRole("link", { name: "Tài liệu" }).click();
  await expect(page).toHaveURL(/\/app\/documents/);
  await expect(page.getByRole("button", { name: "Tải tài liệu lên" })).toHaveCount(0);
  await page.getByRole("link", { name: "Lịch sử" }).click();
  await expect(page).toHaveURL(/\/app\/history/);
  await page.getByRole("link", { name: "Mở tìm kiếm tri thức" }).click();
  await expect(page).toHaveURL(/\/app\/knowledge/);
  await page.getByRole("link", { name: "Cài đặt" }).click();
  await expect(page).toHaveURL(/\/app\/settings/);
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login\?from=/);

  expect(runtimeErrors).toEqual([]);
});

test("chat controls work end-to-end with disabled research control", async ({ page, context }) => {
  test.setTimeout(120_000);
  const runtimeErrors = watchRuntimeErrors(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: "http://127.0.0.1:3000"
  });
  await login(page);

  const deepResearch = page.getByRole("button", { name: /Nghiên cứu sâu/ });
  await expect(deepResearch).toBeVisible();
  await expect(deepResearch).toBeDisabled();
  await expect(deepResearch).toHaveAttribute("title", /Chưa khả dụng/);
  await page.getByRole("button", { name: "Tra cứu quy trình" }).click();
  await expect(page.getByLabel("Câu hỏi", { exact: true })).toHaveValue(
    "Tra quy trình xác minh danh tính khách hàng"
  );

  await page.getByLabel("Câu hỏi", { exact: true }).fill("Bạn có thể làm gì?");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(page.getByTestId("chat-response").last()).toBeVisible({ timeout: 60_000 });

  await page.getByRole("button", { name: "Sao chép câu trả lời" }).last().click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("trợ lý công việc nội bộ");

  await page.getByRole("button", { name: "Câu trả lời chưa hữu ích" }).last().click();
  await page.getByRole("button", { name: "Chưa đầy đủ" }).click();
  await page.getByLabel("Nhận xét thêm").fill("Thiếu ví dụ tổng quát từ dữ liệu demo.");
  await page.getByRole("button", { name: "Gửi phản hồi" }).click();
  await expect(page.getByText("Đã ghi nhận phản hồi.")).toBeVisible();

  await page.getByRole("button", { name: "Thêm thao tác" }).last().click();
  await page.getByRole("menuitem", { name: "Tạo tình huống" }).click();
  const caseDialog = page.getByRole("dialog", { name: "Tạo tình huống từ hội thoại" });
  await expect(caseDialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(caseDialog).toHaveCount(0);

  await page.getByRole("button", { name: "Cuộc hội thoại mới" }).click();
  await expect(page.getByTestId("chat-response")).toHaveCount(0);
  await expect(page.getByLabel("Câu hỏi", { exact: true })).toHaveValue("");

  const recent = page
    .locator('aside[aria-label="Thanh điều hướng bên"]')
    .getByRole("button", { name: "Bạn có thể làm gì?" })
    .first();
  await expect(recent).toBeVisible();
  await recent.click();
  await expect(page.getByTestId("chat-response").last()).toBeVisible({ timeout: 30_000 });

  await page.getByRole("button", { name: "Cuộc hội thoại mới" }).click();
  await page.getByLabel("Đính kèm").setInputFiles({
    name: "interaction-audit.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Synthetic attachment for the VAB interaction audit only.")
  });
  await expect(page.getByText("interaction-audit.txt")).toBeVisible({ timeout: 30_000 });

  await page.getByLabel("Câu hỏi", { exact: true }).fill("Hãy hủy yêu cầu thử nghiệm này");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await page.getByRole("button", { name: "Dừng câu trả lời" }).click();
  await expect(page.getByText("Đã hủy yêu cầu.")).toBeVisible({ timeout: 30_000 });

  await page.getByRole("button", { name: "Cuộc hội thoại mới" }).click();
  await page.getByLabel("Câu hỏi", { exact: true }).fill("How do I verify identity evidence?");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(page.getByTestId("grounding").last()).toBeVisible({ timeout: 60_000 });
  await page.getByTestId("citation").last().click();
  const sourceViewer = page.getByRole("complementary", { name: "Trình xem nguồn" });
  await expect(sourceViewer).toBeVisible();
  await expect(sourceViewer.getByRole("button", { name: "Tùy chọn tài liệu" })).toHaveCount(0);
  await sourceViewer.getByRole("button", { name: "Trích đoạn khác" }).click();
  await sourceViewer.getByRole("button", { name: "Thông tin tài liệu" }).click();
  const downloadUrl = await sourceViewer
    .getByRole("link", { name: "Tải đúng phiên bản nguồn" })
    .getAttribute("href");
  expect(downloadUrl).toBeTruthy();
  expect((await page.request.get(downloadUrl!)).status()).toBe(200);
  await page.keyboard.press("Escape");
  await expect(sourceViewer).toHaveCount(0);

  expect(runtimeErrors).toEqual([]);
});

test("knowledge filters, reset and authorized source opening work", async ({ page }) => {
  const runtimeErrors = watchRuntimeErrors(page);
  await login(page);
  await page.getByRole("link", { name: "Kho tri thức" }).click();
  await expect(page).toHaveURL(/\/app\/knowledge/);
  await expect(page.getByRole("link", { name: "Tải tài liệu" })).toHaveCount(0);

  await page.getByRole("button", { name: "Bộ lọc" }).click();
  await page.getByLabel("Phân loại").selectOption("INTERNAL");
  const reset = page.getByRole("button", { name: "Đặt lại bộ lọc" });
  await expect(reset).toBeEnabled();
  await reset.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Phân loại")).toHaveValue("");
  await expect(reset).toBeDisabled();

  await page.getByLabel("Từ khóa tìm kiếm").fill("identity evidence");
  await page.getByRole("button", { name: "Tìm kiếm" }).click();
  await expect(page.getByText(/Tìm thấy \d+ tài liệu phù hợp/)).toBeVisible({ timeout: 30_000 });
  const result = page.locator('button[aria-label="Customer identity verification SOP"]').first();
  await result.click();
  const sourceViewer = page.getByRole("complementary", { name: "Trình xem nguồn" });
  await expect(sourceViewer).toBeVisible();
  await sourceViewer.getByRole("button", { name: "Trích đoạn khác" }).click();
  await expect(sourceViewer.getByText("Nguồn tham khảo")).toBeVisible();
  await sourceViewer.getByRole("button", { name: "Đóng", exact: true }).click();

  expect(runtimeErrors).toEqual([]);
});

test("admin, audit, document refresh and settings controls are functional", async ({ page }) => {
  const runtimeErrors = watchRuntimeErrors(page);
  await login(page, "admin@demo.local");

  await page.getByRole("link", { name: "Quản trị" }).click();
  await expect(page.getByRole("heading", { name: "Quản trị hệ thống" })).toBeVisible();
  await page.getByRole("button", { name: "Kiểm tra trạng thái" }).click();
  await expect(page.getByRole("status")).toContainText("Đã tải trạng thái", {
    timeout: 30_000
  });
  await page.getByRole("button", { name: "Xử lý tối đa 50 đoạn đủ điều kiện" }).click();
  await expect(page.getByRole("status")).toContainText("Ready:", { timeout: 60_000 });

  await page.getByRole("link", { name: "Kiểm toán" }).click();
  await expect(page.getByRole("heading", { name: "Nhật ký kiểm toán" })).toBeVisible();
  await page.getByRole("link", { name: "Tài liệu" }).click();
  await expect(page.getByRole("button", { name: "Tải tài liệu lên" })).toBeVisible();
  await page.getByRole("button", { name: "Làm mới danh sách tài liệu" }).click();
  await expect(page.getByRole("status")).toContainText("Danh sách tài liệu đã được cập nhật", {
    timeout: 30_000
  });

  await page.getByRole("link", { name: "Kho tri thức" }).click();
  await expect(page.getByRole("link", { name: "Tải tài liệu" })).toBeVisible();
  await page.getByRole("link", { name: "Tải tài liệu" }).click();
  await expect(page).toHaveURL(/\/app\/documents/);

  expect(runtimeErrors).toEqual([]);
});

test("mobile navigation, chat history and case detail drawers support touch and keyboard", async ({
  page
}) => {
  test.setTimeout(90_000);
  const runtimeErrors = watchRuntimeErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);

  await page.getByRole("button", { name: "Mở menu" }).click();
  const appSidebar = page.getByRole("complementary", { name: "Thanh điều hướng bên" });
  await expect(appSidebar).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(appSidebar).not.toBeInViewport();

  await page.getByRole("button", { name: "Lịch sử hội thoại" }).click();
  const historyDrawer = page.getByRole("complementary", { name: "Lịch sử hội thoại" });
  await expect(historyDrawer).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(historyDrawer).not.toBeInViewport();

  await page.getByRole("button", { name: "Mở menu" }).click();
  await appSidebar.getByRole("link", { name: "Tình huống" }).click();
  await page.getByRole("button", { name: "Tạo case" }).click();
  const marker = randomUUID().slice(0, 8);
  const dialog = page.getByRole("dialog", { name: "Tạo tình huống" });
  await dialog.getByLabel("Tiêu đề tình huống").fill(`Mobile audit ${marker}`);
  await dialog.getByLabel("Mô tả chi tiết").fill("Synthetic mobile interaction audit.");
  await dialog.getByRole("button", { name: "Tạo tình huống" }).click();
  await expect(page.getByRole("button", { name: "Quay lại danh sách" })).toBeVisible({
    timeout: 30_000
  });
  await page.getByLabel("Độ ưu tiên tình huống").selectOption("HIGH");
  await expect(page.getByRole("status").filter({ hasText: "Đã cập nhật tình huống" })).toBeVisible({
    timeout: 30_000
  });
  await expect(
    page.getByLabel("Trạng thái tình huống").locator('option[value="RESOLVED"]')
  ).toHaveCount(0);
  await expect(
    page.getByLabel("Trạng thái tình huống").locator('option[value="ESCALATED"]')
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Quay lại danh sách" }).click();
  await expect(page.getByRole("complementary", { name: "Danh sách tình huống" })).toBeVisible();

  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/app");
  await expect(page.getByRole("button", { name: "Mở menu" })).toHaveCount(0);
  await expect(page.getByRole("complementary", { name: "Thanh điều hướng bên" })).toBeInViewport();

  expect(runtimeErrors).toEqual([]);
});
