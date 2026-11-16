import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

const databaseConfigured = Boolean(process.env.DATABASE_URL);

async function login(page: import("@playwright/test").Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email nội bộ").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("DemoOnly!2026");
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page).toHaveURL(/\/app/);
}

test("Admin can open the document governance workspace", async ({ page }) => {
  await login(page, "admin@demo.local");
  await page.goto("/app/documents");
  await expect(page.getByRole("heading", { name: "Tài liệu" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Tải tài liệu lên" })).toBeVisible();
});

test.describe("Phase 2 document administration", () => {
  test.skip(!databaseConfigured, "DATABASE_URL and the Phase 2 seed are required");

  test("Admin uploads, creates a version, and activates it", async ({ page }) => {
    test.setTimeout(150_000);
    const marker = randomUUID();
    await login(page, "admin@demo.local");
    await page.goto("/app/documents");
    await page.getByRole("button", { name: "Tải tài liệu lên" }).click();
    await page.locator('input[type="file"]').setInputFiles({
      name: `synthetic-e2e-${marker}.txt`,
      mimeType: "text/plain",
      buffer: Buffer.from(
        `E2E SYNTHETIC PROCEDURE\n\nThis synthetic document validates the secure Phase 2 upload path. ${marker}`
      )
    });
    const title = `Synthetic E2E SOP ${marker}`;
    await page.getByLabel("Tiêu đề").fill(title);
    await page.getByRole("button", { name: "Tải lên an toàn" }).click();
    await expect(page.getByText("Đã xử lý tệp tải lên")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("heading", { name: title })).toBeVisible({ timeout: 10_000 });

    await page.getByRole("button", { name: "Phiên bản", exact: true }).click();
    await page.getByRole("button", { name: "Kích hoạt" }).click();
    await expect(page.getByText("Đã hoàn tất thao tác.")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Đang hiệu lực", { exact: true }).first()).toBeVisible();

    await page.getByRole("button", { name: "Phiên bản mới" }).click();
    await page.locator('input[type="file"]').setInputFiles({
      name: `synthetic-e2e-v2-${marker}.txt`,
      mimeType: "text/plain",
      buffer: Buffer.from(
        `E2E SYNTHETIC PROCEDURE V2\n\nThis is a deliberately revised synthetic version. ${marker}`
      )
    });
    await page.getByLabel("Ghi chú thay đổi").fill("Synthetic E2E revision");
    await page.getByRole("button", { name: "Tạo phiên bản" }).click();
    await expect(page.getByText("Đã xử lý tệp tải lên")).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: "Phiên bản", exact: true }).click();
    await expect(page.getByText("Phiên bản 2", { exact: true })).toBeVisible();

    const documentDetail = page
      .getByRole("heading", { name: title })
      .locator("xpath=ancestor::aside");
    const downloadUrl = await documentDetail
      .getByRole("link", { name: "Tải xuống" })
      .first()
      .getAttribute("href");
    expect(downloadUrl).toBeTruthy();
    expect((await page.request.get(downloadUrl!)).status()).toBe(200);

    await page.getByRole("button", { name: "Kích hoạt" }).click();
    await expect(page.getByText("Đã hoàn tất thao tác.")).toBeVisible({ timeout: 30_000 });
    await expect(documentDetail.getByText("Đang hiệu lực", { exact: true }).first()).toBeVisible();
    await expect(documentDetail.getByText("Đã thay thế", { exact: true })).toBeVisible();
  });

  test("Employee cannot read or download the restricted security document", async ({ page }) => {
    await login(page, "employee@demo.local");
    const list = await page.request.get("/api/documents?page=1&pageSize=100");
    expect(list.ok()).toBe(true);
    const listed = (await list.json()) as { items: { id: string }[] };
    expect(listed.items.map((item) => item.id)).not.toContain(
      "30000000-0000-4000-8000-000000000004"
    );
    const detail = await page.request.get("/api/documents/30000000-0000-4000-8000-000000000004");
    expect(detail.status()).toBe(404);
    const download = await page.request.get(
      "/api/documents/30000000-0000-4000-8000-000000000004/versions/40000000-0000-4000-8000-000000000005/download"
    );
    expect(download.status()).toBe(404);
    const duplicateAttempt = await page.request.post("/api/documents/upload", {
      multipart: {
        file: {
          name: "synthetic-restricted-copy.txt",
          mimeType: "text/plain",
          buffer: Buffer.from("No restricted payload is disclosed to this caller.")
        },
        metadata: JSON.stringify({})
      }
    });
    expect(duplicateAttempt.status()).toBe(403);
    expect(await duplicateAttempt.json()).not.toHaveProperty("duplicate");
  });

  test("Credit employee is isolated from Operations and restricted IT documents", async ({
    page
  }) => {
    await login(page, "credit.employee@demo.local");
    const list = await page.request.get("/api/documents?page=1&pageSize=100");
    expect(list.ok()).toBe(true);
    const listed = (await list.json()) as { items: { id: string }[] };
    expect(listed.items.map((item) => item.id)).not.toContain(
      "30000000-0000-4000-8000-000000000001"
    );
    expect(listed.items.map((item) => item.id)).not.toContain(
      "30000000-0000-4000-8000-000000000004"
    );
    const detail = await page.request.get("/api/documents/30000000-0000-4000-8000-000000000001");
    const download = await page.request.get(
      "/api/documents/30000000-0000-4000-8000-000000000001/versions/40000000-0000-4000-8000-000000000002/download"
    );
    expect(detail.status()).toBe(404);
    expect(download.status()).toBe(404);
  });
});
