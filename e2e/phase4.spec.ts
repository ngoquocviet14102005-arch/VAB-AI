import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import postgres from "postgres";

async function login(page: import("@playwright/test").Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email nội bộ").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("DemoOnly!2026");
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).click();
  await expect(page).toHaveURL(/\/app/);
}

test("Phase 4 source reauthorization, case workflow, files and knowledge search", async ({
  page,
  browser
}) => {
  test.setTimeout(300_000);
  test.skip(!process.env.DATABASE_URL, "Requires the Phase 4 migration and synthetic database.");
  await login(page, "employee@demo.local");
  await page.getByLabel("Câu hỏi", { exact: true }).fill("How do I verify identity evidence?");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  const citation = page.getByTestId("citation").first();
  await expect(citation).toBeVisible({ timeout: 120_000 });
  const citationId = await citation.getAttribute("data-citation-id");
  expect(citationId).toBeTruthy();
  const selectedCitation = page
    .locator(`[data-testid="citation"][data-citation-id="${citationId}"]`)
    .first();
  await citation.click();
  await expect(page.getByTestId("source-viewer")).toContainText(
    "Customer identity verification SOP",
    { timeout: 30_000 }
  );
  const sourceDownloadUrl = await page
    .getByRole("link", { name: "Tải đúng phiên bản nguồn" })
    .getAttribute("href");
  expect(sourceDownloadUrl).toBeTruthy();
  expect((await page.request.get(sourceDownloadUrl!)).status()).toBe(200);
  await page
    .getByRole("dialog", { name: "Nguồn tham khảo" })
    .getByRole("button", { name: "Đóng nguồn", exact: true })
    .click();

  const db = postgres(process.env.DATABASE_URL!, { max: 1 });
  const permissionId = randomUUID();
  try {
    await db`insert into document_permissions(id,document_id,user_id,effect,created_by_id)
      values(${permissionId},'30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001','DENY','00000000-0000-4000-8000-000000000003')`;
    await selectedCitation.click();
    await expect(page.getByTestId("source-viewer")).toContainText("Nguồn không khả dụng");
    expect((await page.request.get(sourceDownloadUrl!)).status()).toBe(404);
    await page
      .getByRole("dialog", { name: "Nguồn tham khảo" })
      .getByRole("button", { name: "Đóng nguồn", exact: true })
      .click();
  } finally {
    await db`delete from document_permissions where id=${permissionId}`;
    await db.end();
  }

  await page.getByRole("button", { name: "Thêm thao tác", exact: true }).last().click();
  await page.getByRole("menuitem", { name: "Tạo tình huống", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Tạo tình huống từ hội thoại" });
  await dialog.getByLabel("Tiêu đề tình huống").fill("E2E identity review");
  await dialog.getByLabel("Mô tả tình huống").fill("Synthetic Phase 4 evidence review");
  await dialog.getByRole("button", { name: "Tạo tình huống", exact: true }).click();
  await expect(page).toHaveURL(/\/app\/cases\?case=/, { timeout: 30_000 });
  await expect(
    page
      .getByRole("dialog", { name: "Chi tiết tình huống: E2E identity review" })
      .getByRole("heading", { name: "E2E identity review" })
  ).toBeVisible();
  const caseId = new URL(page.url()).searchParams.get("case")!;
  await page.getByLabel("Tải tệp").setInputFiles({
    name: "phase4-evidence.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("synthetic evidence")
  });
  await expect(page.getByText(/phase4-evidence\.txt/)).toBeVisible();
  const caseFileUrl = await page.getByRole("link", { name: "Tải xuống" }).getAttribute("href");
  expect(caseFileUrl).toBeTruthy();
  expect((await page.request.get(caseFileUrl!)).status()).toBe(200);
  expect((await page.request.get(`/api/cases/${caseId}/files/${randomUUID()}`)).status()).toBe(404);

  await page.getByLabel("Tải tệp").setInputFiles({
    name: "phase4-remove.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("synthetic removable evidence")
  });
  const removableFile = page.getByText(/phase4-remove\.txt/);
  await expect(removableFile).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await removableFile.locator("..").getByRole("button", { name: "Gỡ" }).click();
  await expect(page.getByText("Đã gỡ tệp bằng chứng.")).toBeVisible();
  await expect(removableFile).toHaveCount(0);

  await page.getByPlaceholder("Lý do chuyển cấp").fill("Synthetic specialist review");
  await page.getByRole("button", { name: "Chuyển cấp", exact: true }).click();
  await expect(page.getByTestId("case-current-status")).toHaveText("Đã chuyển cấp");
  await page
    .getByPlaceholder("Tóm tắt phương án giải quyết")
    .fill("Synthetic resolution completed");
  await page.getByRole("button", { name: "Đánh dấu đã giải quyết" }).click();
  await expect(page.getByTestId("case-current-status")).toHaveText("Đã giải quyết");

  await page.goto("/app/knowledge");
  await page.getByLabel("Từ khóa tìm kiếm").fill("identity evidence");
  await page.getByRole("button", { name: "Tìm kiếm" }).click();
  await page
    .getByRole("button", { name: /Customer identity verification SOP/ })
    .first()
    .click();
  await expect(
    page.getByTestId("source-viewer").getByRole("tab", { name: "Trích đoạn", exact: true })
  ).toBeVisible();

  const other = await browser.newContext();
  const creditPage = await other.newPage();
  await login(creditPage, "credit.employee@demo.local");
  const response = await creditPage.request.get(`/api/cases/${caseId}`);
  expect(response.status()).toBe(404);
  expect((await creditPage.request.get(caseFileUrl!)).status()).toBe(404);
  const sourceResponse = await creditPage.request.get(`/api/sources/citations/${citationId}`);
  expect(sourceResponse.status()).toBe(404);
  await other.close();

  await page.goto(`/app/cases?case=${caseId}`);
  const reopenedCase = page.getByRole("dialog", {
    name: "Chi tiết tình huống: E2E identity review"
  });
  await expect(reopenedCase.getByRole("heading", { name: "E2E identity review" })).toBeVisible();
  await reopenedCase.getByRole("link", { name: "Mở cuộc hội thoại liên quan" }).click();
  await expect(page).toHaveURL(/\/app\?conversation=/);
});
