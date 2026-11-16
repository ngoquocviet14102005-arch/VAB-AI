import { chromium, expect } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
const requests = [];
const checks = [];
page.on('pageerror', error => errors.push(error.message));
page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
const waitForChat = async () => {
  await expect(page.locator('body')).toHaveClass(/chat-open/);
  await expect(page.locator('#chat-screen')).toBeVisible();
  await expect(page.locator('#login-screen')).toBeHidden();
};
try {
  await page.goto(pathToFileURL(path.join(root, 'login-centered.html')).href);
  await page.locator('#theme').selectOption('dark');
  await page.locator('#try-transition').click();
  await page.waitForFunction(() => document.body.classList.contains('is-transitioning'));
  const mid = await page.evaluate(() => {
    const login = document.getElementById('login-screen');
    const chat = document.getElementById('chat-screen');
    for (const element of [login,chat]) {
      const animation = element.getAnimations()[0];
      animation.pause();
      animation.currentTime = 180;
    }
    const loginBox = login.getBoundingClientRect();
    const chatBox = chat.getBoundingClientRect();
    return { loginX: loginBox.x, chatX: chatBox.x, seam: Math.abs(loginBox.right - chatBox.left), width: innerWidth };
  });
  expect(mid.loginX).toBeLessThan(0);
  expect(mid.chatX).toBeGreaterThan(0);
  expect(mid.chatX).toBeLessThan(mid.width);
  expect(mid.seam).toBeLessThan(2);
  await expect(page.locator('#reset')).toBeDisabled();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.screenshot({ path: path.join(root, 'login-to-chat-mid.png') });
  await page.evaluate(() => ['login-screen','chat-screen'].forEach(id => document.getElementById(id).getAnimations().forEach(animation => animation.play())));
  await waitForChat();
  await expect(page.locator('#chat-title')).toBeFocused();
  await expect(page.locator('#chat-theme')).toHaveValue('dark');
  await expect(page.locator('#password')).toHaveValue('');
  await page.screenshot({ path: path.join(root, 'chat-after-login-desktop.png') });
  checks.push('Login exits left and chat enters from right with a continuous seam; theme and focus carry over');

  await page.locator('[data-chat-query]').first().click();
  await expect(page.locator('#chat-input')).toBeFocused();
  await page.locator('#chat-input').press('Enter');
  await expect(page.locator('.chat-bubble.user')).toBeVisible();
  await expect(page.locator('.chat-bubble.assistant')).toBeVisible();
  await page.locator('#chat-new').click();
  await expect(page.locator('#chat-welcome')).toBeVisible();
  checks.push('Arrived chat supports sample task selection, a sample exchange and a new conversation');

  for (const width of [1024,768,390,320]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 1000 });
    await page.locator('#reset').click();
    await page.locator('#try-transition').click();
    await waitForChat();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    const composer = await page.locator('.chat-composer').boundingBox();
    const review = await page.locator('.review-bar').boundingBox();
    expect(composer.y + composer.height).toBeLessThanOrEqual(review.y + 1);
    if (width === 390) await page.screenshot({ path: path.join(root, 'chat-after-login-mobile.png') });
    checks.push('Transition and composer fit at ' + width + 'px with no horizontal overflow or review-bar overlap');
  }

  await page.locator('#reset').click();
  await page.locator('#try-transition').click();
  await expect(page.locator('#submit-label')).toHaveText('Đang xác thực…');
  await page.locator('#reset').click();
  await page.waitForTimeout(1300);
  await expect(page.locator('#login-screen')).toBeVisible();
  await expect(page.locator('#chat-screen')).toBeHidden();
  checks.push('Reset during authentication cancels the pending transition');

  await page.locator('#try-transition').click();
  await page.waitForFunction(() => document.body.classList.contains('is-transitioning'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await waitForChat();
  await page.locator('#reset').click();
  await page.locator('#try-transition').click();
  await waitForChat();
  expect(await page.locator('#chat-screen').evaluate(element => element.getAnimations().length)).toBe(0);
  checks.push('Reduced motion skips sliding and safely completes an in-progress transition');
  expect(errors).toEqual([]);
  expect(requests).toEqual([]);
  checks.push('No browser exceptions or HTTP requests; actual application authentication remains untouched');
  await writeFile(path.join(root, 'login-transition-checks.json'), JSON.stringify({ checks }, null, 2));
  console.log(checks.join('\n'));
} finally {
  await browser.close();
}
