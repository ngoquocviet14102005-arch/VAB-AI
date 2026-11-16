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
  await page.getByRole("button", { name: "Cần hỗ trợ?" }).click();
  const helpDialog = page.getByRole("dialog", { name: "Hỗ trợ đăng nhập" });
  await expect(helpDialog).toContainText("Liên hệ quản trị viên IT");
  await helpDialog.getByRole("button", { name: "Đã hiểu" }).click();
  await expect(helpDialog).toBeHidden();
  await expect(page.getByText("Ghi nhớ đăng nhập")).toHaveCount(0);

  await page.getByLabel("Email nội bộ").fill("employee@demo.local");
  await passwordInput.fill("Incorrect!2026");
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page.getByText("Email hoặc mật khẩu không chính xác.")).toBeVisible();
  runtimeErrors.length = 0; // The expected 401 is intentionally exercised above.
  await passwordInput.fill(password);
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page).toHaveURL(/\/app/);

  await expect(page.getByRole("link", { name: "Quản trị" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Kiểm toán" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Thông báo" })).toHaveCount(0);

  await page.getByRole("button", { name: "Thu gọn thanh điều hướng" }).click();
  await expect(page.getByRole("button", { name: "Mở rộng thanh điều hướng" })).toBeVisible();
  await page.getByRole("button", { name: "Mở rộng thanh điều hướng" }).click();

  await page.getByRole("link", { name: "Tình huống" }).click();
  await expect(page).toHaveURL(/\/app\/cases/);
  await page.getByRole("link", { name: "Tài liệu" }).click();
  await expect(page).toHaveURL(/\/app\/documents/);
  await expect(page.getByRole("button", { name: "Tải tài liệu lên" })).toHaveCount(0);
  await page.getByRole("link", { name: "Lịch sử" }).click();
  await expect(page).toHaveURL(/\/app\/history/);
  await page.getByRole("link", { name: "Kho tri thức" }).click();
  await expect(page).toHaveURL(/\/app\/knowledge/);
  await page.getByRole("button", { name: "Mở menu tài khoản" }).first().click();
  await page.getByRole("menuitem", { name: "Cài đặt" }).click();
  // Phase 7 UI: Settings is a drawer dialog, not a /app/settings route.
  const settingsDrawer = page.getByRole("dialog", { name: /Cài đặt/ });
  await expect(settingsDrawer).toBeVisible();
  await settingsDrawer.getByRole("button", { name: "Đóng cài đặt" }).click();
  await expect(settingsDrawer).toBeHidden();
  await page.getByRole("button", { name: "Mở menu tài khoản" }).first().click();
  await page.getByRole("menuitem", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login\?from=/);

  expect(runtimeErrors).toEqual([]);
});

test("chat controls work end-to-end with disabled research control", async ({ page, context }) => {
  test.setTimeout(120_000);
  const runtimeErrors = watchRuntimeErrors(page);
  const origins = ["http://127.0.0.1:3000"];
  if (process.env.APP_URL && !origins.includes(process.env.APP_URL)) {
    origins.push(process.env.APP_URL);
  }
  for (const origin of origins) {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin });
  }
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

  let releaseAbortStream: (() => void) | null = null;
  const abortBarrier = new Promise<void>((resolve) => {
    releaseAbortStream = resolve;
  });
  let holdNextChat = true;

  await page.route("**/api/chat", async (route) => {
    if (holdNextChat) {
      holdNextChat = false;
      await abortBarrier;
      await route.continue().catch(() => {});
    } else {
      await route.continue();
    }
  });

  await page.getByLabel("Câu hỏi", { exact: true }).fill("Hãy hủy yêu cầu thử nghiệm này");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  const stopButton = page.getByRole("button", { name: "Dừng câu trả lời" });
  await expect(stopButton).toBeVisible({ timeout: 15_000 });
  await stopButton.click();
  releaseAbortStream?.();
  await expect(page.getByText("Đã hủy yêu cầu.")).toBeVisible({ timeout: 30_000 });
  await page.unroute("**/api/chat");

  await page.getByRole("button", { name: "Cuộc hội thoại mới" }).click();
  await page.getByLabel("Câu hỏi", { exact: true }).fill("How do I verify identity evidence?");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(page.getByTestId("grounding").last()).toBeVisible({ timeout: 60_000 });
  await page.getByTestId("citation").last().click();
  const sourceViewer = page.getByRole("complementary", { name: "Trình xem nguồn" });
  await expect(sourceViewer).toBeVisible();
  await expect(sourceViewer.getByRole("button", { name: "Tùy chọn tài liệu" })).toHaveCount(0);
  await sourceViewer.getByRole("tab", { name: "Trích đoạn", exact: true }).click();
  await sourceViewer.getByRole("tab", { name: "Thông tin tài liệu", exact: true }).click();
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
  const result = page.locator('button[aria-label="Customer identity verification SOP"]').first();
  await expect(result).toBeVisible({ timeout: 30_000 });
  await result.click();
  const sourceViewer = page.getByRole("complementary", { name: "Trình xem nguồn" });
  await expect(sourceViewer).toBeVisible();
  await sourceViewer.getByRole("tab", { name: "Trích đoạn", exact: true }).click();
  await expect(sourceViewer.getByText("Nguồn tham khảo")).toBeVisible();
  await sourceViewer
    .getByRole("dialog", { name: "Nguồn tham khảo" })
    .getByRole("button", { name: "Đóng nguồn", exact: true })
    .click();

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

  await page.getByRole("link", { name: "Kiểm toán", exact: true }).click();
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

  await page.getByRole("button", { name: "Mở menu điều hướng" }).click();
  const appSidebar = page.getByRole("complementary", { name: "Thanh điều hướng bên" });
  await expect(appSidebar).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(appSidebar).not.toBeInViewport();

  // Phase 7 UI: the chat history drawer has no opener on mobile; history is reached via the nav link.
  await page.getByRole("button", { name: "Mở menu điều hướng" }).click();
  await appSidebar.getByRole("link", { name: "Lịch sử", exact: true }).click();
  await expect(page).toHaveURL(/\/app\/history/);

  await page.getByRole("button", { name: "Mở menu điều hướng" }).click();
  await appSidebar.getByRole("link", { name: "Tình huống" }).click();
  await page.getByRole("button", { name: "Tạo case" }).click();
  const marker = randomUUID().slice(0, 8);
  const dialog = page.getByRole("dialog", { name: "Tạo tình huống" });
  await dialog.getByLabel("Tiêu đề tình huống").fill(`Mobile audit ${marker}`);
  await dialog.getByLabel("Mô tả chi tiết").fill("Synthetic mobile interaction audit.");
  await dialog.getByRole("button", { name: "Tạo tình huống", exact: true }).click();
  const caseDetail = page.getByRole("dialog", { name: /^Chi tiết tình huống: / });
  await expect(caseDetail).toBeVisible({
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
  await caseDetail.getByRole("button", { name: "Đóng chi tiết tình huống" }).click();
  await expect(caseDetail).toBeHidden();
  await expect(page.getByRole("heading", { name: "Tình huống nghiệp vụ" })).toBeVisible();

  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/app");
  await expect(page.getByRole("button", { name: "Mở menu điều hướng" })).toHaveCount(0);
  await expect(page.getByRole("complementary", { name: "Thanh điều hướng bên" })).toBeInViewport();

  expect(runtimeErrors).toEqual([]);
});
