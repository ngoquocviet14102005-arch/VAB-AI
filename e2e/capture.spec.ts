import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const finalDir = path.resolve(process.cwd(), "docs/ui-reference/final");

if (!fs.existsSync(finalDir)) {
  fs.mkdirSync(finalDir, { recursive: true });
}

async function stabilize(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addStyleTag({
    content: `
      nextjs-portal { display: none !important; }
      * { animation: none !important; transition: none !important; }
    `
  });
}

async function loginUser(page: Page) {
  await page.goto("/login");
  await stabilize(page);
  await page.locator("#email").fill("employee@demo.local");
  await page.locator("#password").fill("DemoOnly!2026");
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page).toHaveURL(/\/app/);
  await stabilize(page);
}

async function expectLatestAnswerClearOfComposer(page: Page) {
  const actions = page.getByTestId("assistant-actions").last();
  const composer = page.getByTestId("chat-composer");
  await actions.scrollIntoViewIfNeeded();
  const [actionsBox, composerBox] = await Promise.all([
    actions.boundingBox(),
    composer.boundingBox()
  ]);
  expect(actionsBox).not.toBeNull();
  expect(composerBox).not.toBeNull();
  expect(actionsBox!.y + actionsBox!.height).toBeLessThanOrEqual(composerBox!.y);
}

test("capture all final screenshots", async ({ page }) => {
  test.setTimeout(240_000);
  const runtimeErrors: string[] = [];
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") runtimeErrors.push(message.text());
  });

  // 1. login-desktop (1440x900)
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login");
  await stabilize(page);
  await page.screenshot({
    path: path.join(finalDir, "login-desktop.png"),
    fullPage: false
  });

  // 2. chat-empty-desktop (1440x900)
  await loginUser(page);
  await expect(page.getByRole("heading", { name: /An/ })).toBeVisible();
  await page.screenshot({
    path: path.join(finalDir, "chat-empty-desktop.png"),
    fullPage: false
  });

  // 3. chat-active-desktop (1440x900, conversational)
  await page.getByLabel("Câu hỏi", { exact: true }).fill("Bạn có thể làm gì?");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  const chatResponse = page.getByTestId("chat-response").last();
  await expect(chatResponse).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("button", { name: "Dừng câu trả lời" })).toHaveCount(0);
  await expectLatestAnswerClearOfComposer(page);
  await page.waitForTimeout(600);
  await page.screenshot({
    path: path.join(finalDir, "chat-active-desktop.png"),
    fullPage: false
  });

  // 4. chat-grounded-desktop (1440x900, grounded with citation) & chat-thinking-desktop
  await page.getByLabel("Câu hỏi", { exact: true }).fill("How do I verify identity evidence?");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  try {
    await page.locator('div[role="status"]').waitFor({ state: "visible", timeout: 2500 });
    await page.screenshot({
      path: path.join(finalDir, "chat-thinking-desktop.png"),
      fullPage: false
    });
  } catch {}
  await expect(page.getByTestId("grounding").last()).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("button", { name: "Dừng câu trả lời" })).toHaveCount(0, {
    timeout: 30_000
  });
  const citation = page.getByTestId("citation").first();
  await expect(citation).toBeVisible();
  await expectLatestAnswerClearOfComposer(page);
  await page.waitForTimeout(600);
  await page.screenshot({
    path: path.join(finalDir, "chat-grounded-desktop.png"),
    fullPage: false
  });
  const conversationResponse = await page.request.get("/api/conversations");
  expect(conversationResponse.ok()).toBeTruthy();
  const activeConversationId = (await conversationResponse.json())[0].id as string;

  // Short desktop viewport: answer ending, citations and actions remain above composer.
  await page.setViewportSize({ width: 1440, height: 700 });
  await expectLatestAnswerClearOfComposer(page);
  await page.screenshot({
    path: path.join(finalDir, "chat-1440x700.png"),
    fullPage: false
  });
  const sidebarEl = page.locator('aside[aria-label="Thanh điều hướng bên"]');
  if (await sidebarEl.isVisible()) {
    await sidebarEl.screenshot({
      path: path.join(finalDir, "sidebar-recent-1440x700.png")
    });
  }
  await page.setViewportSize({ width: 1440, height: 900 });

  // 5. knowledge-desktop (1440x900)
  await page.goto("/app/knowledge");
  await stabilize(page);
  await expect(page.getByRole("heading", { name: "Kho tri thức" })).toBeVisible();
  // Perform search to show clean table rows
  await page.getByLabel("Từ khóa tìm kiếm").fill("quy trình");
  await page.getByRole("button", { name: "Tìm kiếm" }).click();
  await expect(page.getByText(/tài liệu phù hợp/i)).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    const el = document.getElementById("main-content");
    if (el) {
      el.scrollLeft = 0;
      el.scrollTop = 0;
    }
  });
  await page.waitForTimeout(600);
  await page.screenshot({
    path: path.join(finalDir, "knowledge-desktop.png"),
    fullPage: false
  });

  // 6. cases-desktop (1440x900)
  await page.goto("/app/cases");
  await stabilize(page);
  await expect(page.getByRole("heading", { name: "Tình huống", exact: true })).toBeVisible();
  let firstCase = page.locator('aside[aria-label="Danh sách tình huống"] button').first();
  if (!(await firstCase.isVisible({ timeout: 3_000 }))) {
    await page.getByRole("button", { name: "Tạo case" }).click();
    await page.getByPlaceholder("Tiêu đề tình huống…").fill("Xác minh giao dịch nghi vấn");
    await page
      .getByPlaceholder("Mô tả sự việc, bằng chứng…")
      .fill("Cần tra soát hồ sơ ủy quyền và quy trình xác thực đa yếu tố.");
    await page.getByRole("button", { name: "Tạo tình huống", exact: true }).click();
    await page.waitForTimeout(1000);
  }
  firstCase = page.locator('aside[aria-label="Danh sách tình huống"] button').first();
  if (await firstCase.isVisible({ timeout: 10_000 })) {
    await firstCase.click();
    await expect(page.getByTestId("case-current-status")).toBeVisible({ timeout: 15_000 });
  }
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    const el = document.getElementById("main-content");
    if (el) {
      el.scrollLeft = 0;
      el.scrollTop = 0;
    }
  });
  await expect(page.getByRole("button", { name: "Tạo case" })).toBeInViewport();
  await page.waitForTimeout(600);
  await page.screenshot({
    path: path.join(finalDir, "cases-desktop.png"),
    fullPage: true
  });

  // 6b. history-desktop (1440x900)
  await page.goto("/app/history");
  await stabilize(page);
  await expect(page.getByRole("heading", { name: "Lịch sử hội thoại" })).toBeVisible();
  await page.waitForTimeout(600);
  await page.screenshot({
    path: path.join(finalDir, "history-desktop.png"),
    fullPage: false
  });

  // 7. chat-tablet (1024x768)
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto(`/app?conversation=${activeConversationId}`);
  await stabilize(page);
  await expect(page.getByTestId("grounding").last()).toBeVisible({ timeout: 30_000 });
  await expectLatestAnswerClearOfComposer(page);
  await page.screenshot({
    path: path.join(finalDir, "chat-tablet.png"),
    fullPage: false
  });

  // 8. chat-mobile (390x844)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/app?conversation=${activeConversationId}`);
  await stabilize(page);
  await expect(page.getByRole("button", { name: "Lịch sử hội thoại" })).toBeVisible();
  await expect(page.getByTestId("grounding").last()).toBeVisible({ timeout: 30_000 });
  await expectLatestAnswerClearOfComposer(page);
  await page.waitForTimeout(500);
  await page.screenshot({
    path: path.join(finalDir, "chat-mobile.png"),
    fullPage: false
  });

  expect(runtimeErrors).toEqual([]);
});
