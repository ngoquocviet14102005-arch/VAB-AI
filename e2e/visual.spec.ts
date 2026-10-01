import { expect, test, type Page } from "@playwright/test";

async function stabilize(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addStyleTag({
    content: `
      nextjs-portal { display: none !important; }
    `
  });
}

async function login(page: Page) {
  await page.goto("/login");
  await stabilize(page);
  await page.locator("#email").fill("employee@demo.local");
  await page.locator("#password").fill("DemoOnly!2026");
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page).toHaveURL(/\/app/);
  await stabilize(page);
}

test("visual · login", async ({ page }) => {
  await page.goto("/login");
  await stabilize(page);
  await expect(page).toHaveScreenshot("login.png", { animations: "disabled", fullPage: true });
});

test("visual · empty chat", async ({ page }) => {
  test.skip(!process.env.DATABASE_URL, "Requires the synthetic database.");
  await login(page);
  await expect(page.getByRole("heading", { name: /An/ })).toBeVisible();
  await expect(page).toHaveScreenshot("chat-empty.png", {
    animations: "disabled",
    mask: [
      page.locator('aside[aria-label="Thanh điều hướng bên"] [aria-label="Lịch sử hội thoại"]')
    ],
    maskColor: "#102D5C"
  });
});

test("visual · conversational answer", async ({ page }) => {
  test.skip(!process.env.DATABASE_URL, "Requires the synthetic database.");
  await login(page);
  await page.getByLabel("Câu hỏi", { exact: true }).fill("Bạn có thể làm gì?");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  const response = page.getByTestId("chat-response").last();
  await expect(response).toBeVisible({ timeout: 60_000 });
  await expect(response).toHaveScreenshot("chat-conversational-answer.png", {
    animations: "disabled",
    mask: [response.getByTestId("message-timestamp")]
  });
});

test("visual · grounded answer", async ({ page }) => {
  test.setTimeout(120_000);
  test.skip(!process.env.DATABASE_URL, "Requires the synthetic database.");
  await login(page);
  await page.getByLabel("Câu hỏi", { exact: true }).fill("How do I verify identity evidence?");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(page.getByTestId("grounding").last()).toBeVisible({ timeout: 60_000 });
  const response = page.locator('article[aria-label="Câu trả lời"]').last();
  await expect(response).toHaveScreenshot("chat-grounded-answer.png", {
    animations: "disabled",
    mask: [response.getByTestId("message-timestamp")]
  });
});

test("visual · knowledge", async ({ page }) => {
  test.skip(!process.env.DATABASE_URL, "Requires the synthetic database.");
  await login(page);
  await page.goto("/app/knowledge");
  await stabilize(page);
  await expect(page.getByRole("heading", { name: "Kho tri thức" })).toBeVisible();
  await expect(page).toHaveScreenshot("knowledge.png", { animations: "disabled" });
});

test("visual · cases", async ({ page }) => {
  test.skip(!process.env.DATABASE_URL, "Requires the synthetic database.");
  await login(page);
  await page.goto("/app/cases");
  await stabilize(page);
  await expect(page.getByRole("heading", { name: "Tình huống", exact: true })).toBeVisible();
  await expect(page.getByText("Chọn hoặc tạo một tình huống")).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveScreenshot("cases.png", {
    animations: "disabled",
    mask: [
      page.locator('aside[aria-label="Danh sách tình huống"]'),
      page.locator('aside[aria-label="Thanh điều hướng bên"] [aria-label="Lịch sử hội thoại"]')
    ]
  });
});

test("visual · mobile chat", async ({ page }) => {
  test.skip(!process.env.DATABASE_URL, "Requires the synthetic database.");
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await expect(page.getByRole("button", { name: "Lịch sử hội thoại" })).toBeVisible();
  await expect(page).toHaveScreenshot("chat-mobile.png", { animations: "disabled" });
});
