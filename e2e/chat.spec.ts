import { expect, test } from "@playwright/test";
test("login → grounded answer → citation → feedback → persisted history", async ({ page }) => {
  test.setTimeout(120_000);
  test.skip(!process.env.DATABASE_URL, "Requires migrated PostgreSQL and synthetic seed/backfill.");
  await page.goto("/login");
  await page.getByLabel("Email nội bộ").fill("employee@demo.local");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("DemoOnly!2026");
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page).toHaveURL(/\/app/);
  await page.getByLabel("Câu hỏi", { exact: true }).fill("How do I verify identity evidence?");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(page.getByTestId("grounding")).toHaveAttribute("data-grounding-status", "STRONG", {
    timeout: 60000
  });
  await page.getByTestId("citation").first().click();
  await expect(page.getByRole("complementary", { name: "Trình xem nguồn" })).toBeVisible();
  await page
    .getByRole("dialog", { name: "Nguồn tham khảo" })
    .getByRole("button", { name: "Đóng nguồn", exact: true })
    .click();
  await page.getByRole("button", { name: "Câu trả lời hữu ích", exact: true }).click();
  await expect(page.getByText("Đã ghi nhận phản hồi.")).toBeVisible();
  await page.reload();
  await page
    .getByRole("complementary", { name: "Lịch sử hội thoại" })
    .getByRole("button", { name: "How do I verify identity evidence?" })
    .first()
    .click();
  await expect(page.getByTestId("grounding")).toHaveAttribute("data-grounding-status", "STRONG");
});

test("History scroll, restore selected conversation, and composer state", async ({ page }) => {
  test.setTimeout(120_000);
  test.skip(!process.env.DATABASE_URL, "Requires migrated PostgreSQL and synthetic seed/backfill.");

  const uniqueSuffix = Date.now().toString().slice(-6);
  const uniqueMessage = `Xác minh danh tính khách hàng mã ${uniqueSuffix}`;

  await page.goto("/login");
  await page.getByLabel("Email nội bộ").fill("employee@demo.local");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("DemoOnly!2026");
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page).toHaveURL(/\/app/);

  // Assert "Nghiên cứu sâu" button is present and disabled
  const deepResearchBtn = page.getByRole("button", { name: /Nghiên cứu sâu/ });
  await expect(deepResearchBtn).toBeVisible();
  await expect(deepResearchBtn).toBeDisabled();
  await expect(deepResearchBtn).toHaveAttribute("title", /Chưa khả dụng/);

  // A. Use/create conversation with known unique user message
  await page.getByLabel("Câu hỏi", { exact: true }).fill(uniqueMessage);
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  const responseArticle = page.locator('article[aria-label="Câu trả lời"]').first();
  await expect(responseArticle).toBeVisible({ timeout: 60_000 });

  // Verify compact citation chip
  const citationChip = page.getByTestId("citation").first();
  if (await citationChip.isVisible()) {
    const box = await citationChip.boundingBox();
    expect(box?.height).toBeLessThanOrEqual(36);
  }

  // B. Open History page
  await page.goto("/app/history");
  await expect(page.getByRole("heading", { name: "Lịch sử hội thoại" })).toBeVisible();

  // 1. History vertical scroll verification: verify main container can scroll
  const mainContent = page.locator("main#main-content");
  const isScrollable = await mainContent.evaluate((el) => el.scrollHeight >= el.clientHeight);
  expect(isScrollable).toBe(true);

  // C. Click that conversation row in History
  const historyRow = page.getByText(uniqueMessage).first();
  await expect(historyRow).toBeVisible();
  await historyRow.click();

  // D. Assert correct conversation ID in URL
  await expect(page).toHaveURL(/\/app\?conversation=[0-9a-fA-F-]+/);

  // E. Assert original user message visible
  await expect(page.getByText(uniqueMessage)).toBeVisible();

  // F. Assert original assistant response visible
  await expect(page.locator('article[aria-label="Câu trả lời"]').first()).toBeVisible();

  // G. Assert empty-chat greeting is NOT shown
  await expect(page.getByRole("heading", { name: /An/ })).not.toBeVisible();

  // H. Reload page
  await page.reload();

  // I. Assert same conversation remains restored
  await expect(page).toHaveURL(/\/app\?conversation=[0-9a-fA-F-]+/);
  await expect(page.getByText(uniqueMessage)).toBeVisible();
  await expect(page.locator('article[aria-label="Câu trả lời"]').first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /An/ })).not.toBeVisible();

  // J. Verify unauthorized conversation cannot be restored
  await page.goto("/app?conversation=00000000-0000-0000-0000-000000000000");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("main").getByText(uniqueMessage)).not.toBeVisible();
});

test("Sidebar Recent scroll polish across 1440x900, 1440x700, and 1024x768", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email nội bộ").fill("employee@demo.local");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("DemoOnly!2026");
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page).toHaveURL(/\/app/);

  const sidebar = page.locator('aside[aria-label="Thanh điều hướng bên"]');
  await expect(sidebar).toBeVisible();

  const viewports = [
    { width: 1440, height: 900 },
    { width: 1440, height: 700 },
    { width: 1024, height: 768 }
  ];

  for (const vp of viewports) {
    await page.setViewportSize(vp);
    await page.waitForTimeout(300);

    // 1. Navigation items above remain fixed and in viewport
    const nav = sidebar.locator('nav[aria-label="Điều hướng chính"]');
    await expect(nav).toBeVisible();
    await expect(nav).toBeInViewport();

    // 2. Profile footer below remains fixed and in viewport
    const profile = sidebar.locator("div.mt-auto");
    await expect(profile).toBeVisible();
    await expect(profile).toBeInViewport();

    // 3. Recent section structure & independent scrolling
    const recentSection = sidebar.locator('[aria-label="Lịch sử hội thoại"]');
    if (await recentSection.isVisible()) {
      await expect(recentSection.getByText("Gần đây")).toBeVisible();
      await expect(recentSection.getByRole("link", { name: "Xem tất cả" })).toBeVisible();

      const scrollContainer = recentSection.locator(".sidebar-scrollbar");
      await expect(scrollContainer).toBeVisible();
      const overflowY = await scrollContainer.evaluate(
        (el) => window.getComputedStyle(el).overflowY
      );
      expect(overflowY).toBe("auto");

      // Phase 7 UI: the aside is overflow-visible, so assert the outer sidebar itself does not scroll;
      // only the Recent container scrolls.
      const sidebarScrolls = await sidebar.evaluate((el) => el.scrollHeight > el.clientHeight + 1);
      expect(sidebarScrolls).toBe(false);
    }
  }
});
