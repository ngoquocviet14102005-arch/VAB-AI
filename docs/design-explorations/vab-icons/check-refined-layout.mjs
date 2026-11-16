import { chromium, expect } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
const checks = [];
const errors = [];
page.on('pageerror', error => errors.push(error.message));
async function settle() {
  await page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await Promise.all(document.getAnimations()
      .filter(animation => !animation.effect?.target?.closest('.ambient'))
      .map(animation => animation.finished.catch(() => {})));
  });
}
try {
  for (const theme of ['light', 'dark']) {
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: width < 500 ? 844 : 1000 });
      await page.goto(pathToFileURL(path.join(root, 'login-refined.html')).href);
      await page.locator('#theme').selectOption(theme);
      await settle();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect(page.locator('.secure-note')).toHaveCSS('font-size', '12px');
      if (width === 1440 || width === 390) {
        await page.screenshot({ path: path.join(root, `refined-login-${theme}${width < 500 ? '-mobile' : ''}.png`), fullPage: true });
      }
      await page.locator('#try-transition').click();
      await expect(page.locator('body')).toHaveClass(/chat-open/);
      await settle();
      const geometry = await page.evaluate(() => {
        const welcome = document.querySelector('.chat-welcome').getBoundingClientRect();
        const composer = document.querySelector('.chat-composer').getBoundingClientRect();
        const scroll = document.querySelector('#chat-scroll').getBoundingClientRect();
        return { leftDifference: Math.abs(welcome.left - composer.left), gap: composer.top - Math.min(welcome.bottom, scroll.bottom), width: composer.width, right: composer.right };
      });
      expect(geometry.leftDifference).toBeLessThan(1);
      expect(geometry.gap).toBeGreaterThanOrEqual(16);
      expect(geometry.gap).toBeLessThanOrEqual(24);
      expect(geometry.right).toBeLessThanOrEqual(width);
      await expect(page.locator('.chat-task small').first()).toHaveCSS('font-size', '12px');
      // A small viewport may scroll the task area; the final action remains reachable.
      await page.locator('.chat-task').last().scrollIntoViewIfNeeded();
      await expect(page.locator('.chat-task').last()).toBeInViewport();
      await page.locator('#chat-scroll').evaluate(element => { element.scrollTop = 0; });
      if (width === 1440 || width === 390) {
        await page.screenshot({ path: path.join(root, `refined-chat-${theme}${width < 500 ? '-mobile' : ''}.png`) });
      }
      checks.push(`${theme}, ${width}px: readable supporting text, aligned input and tasks, no horizontal overflow, all tasks reachable`);
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.locator('#chat-input').fill('Tìm quy trình xác minh thông tin');
  await page.locator('#chat-input').press('Enter');
  await expect(page.locator('.chat-bubble.assistant')).toBeVisible();
  const bottomGap = await page.evaluate(() => document.querySelector('#chat-main').getBoundingClientRect().bottom - document.querySelector('.chat-composer').getBoundingClientRect().bottom);
  expect(bottomGap).toBeLessThanOrEqual(24);
  checks.push('After sending a message, composer returns to bottom of conversation');
  await page.setViewportSize({ width: 320, height: 568 });
  await page.locator('#reset').click();
  await page.locator('#try-transition').click();
  await expect(page.locator('body')).toHaveClass(/chat-open/);
  await page.locator('.chat-task').last().scrollIntoViewIfNeeded();
  await expect(page.locator('.chat-task').last()).toBeInViewport();
  await expect(page.locator('#chat-send')).toBeInViewport();
  checks.push('320x568: tasks scroll independently and send action remains reachable');
  expect(errors).toEqual([]);
  await writeFile(path.join(root, 'refined-layout-checks.json'), JSON.stringify({ checks }, null, 2));
  console.log(checks.join('\n'));
} finally {
  await browser.close();
}
