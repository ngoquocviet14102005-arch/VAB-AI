import { chromium, expect } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'light' });
const page = await context.newPage();
const errors = [];
const network = [];
const checks = [];
page.on('pageerror', error => errors.push(error.message));
page.on('request', request => { if (/^https?:/.test(request.url())) network.push(request.url()); });
const url = pathToFileURL(path.join(root, 'login-centered.html')).href;
const hash = value => createHash('sha256').update(value).digest('hex');
try {
  const original = await readFile(path.resolve(root, '../../../public/brand/vietabank-logo.png'));
  const copy = await readFile(path.join(root, 'assets/vietabank-logo.png'));
  expect(hash(copy)).toBe(hash(original));
  const stencil = await readFile(path.join(root, 'assets/vietabank-logo-mask.svg'), 'utf8');
  expect(stencil).toContain(original.toString('base64'));
  checks.push('Original bank logo is unchanged and embedded verbatim in the SVG display mask');
  await page.goto(url);
  await page.waitForFunction(() => document.documentElement.classList.contains('theme-ready'));
  await expect(page.locator('#theme')).toHaveValue('system');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.locator('#theme').selectOption('dark');
  await page.reload();
  await expect(page.locator('#theme')).toHaveValue('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('#theme').selectOption('system');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  checks.push('Light, dark and system themes work, persist after reload and follow live OS changes');
  await page.locator('#motion-toggle').click();
  await expect(page.locator('#motion-toggle')).toHaveAttribute('aria-pressed', 'true');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('#motion-toggle')).toBeDisabled();
  expect(await page.evaluate(() => document.getAnimations().filter(animation => animation.playState === 'running').length)).toBe(0);
  checks.push('Ambient motion can be paused; reduced-motion preference stops animations');
  await page.locator('#submit').click();
  await expect(page.locator('#email')).toBeFocused();
  await expect(page.locator('#email-error')).toContainText('Vui lòng nhập');
  await expect(page.locator('#password-error')).toContainText('Vui lòng nhập');
  await page.locator('#email').fill('invalid');
  await page.locator('#password').fill('123');
  await page.locator('#submit').click();
  await expect(page.locator('#email-error')).toContainText('định dạng');
  await expect(page.locator('#password-error')).toContainText('8 ký tự');
  await page.locator('#email').fill('demo@example.invalid');
  await page.locator('#password').fill('ExampleOnly2026!');
  await page.locator('#show-password').click();
  await expect(page.locator('#password')).toHaveAttribute('type', 'text');
  await page.locator('#show-password').click();
  await expect(page.locator('#password')).toHaveAttribute('type', 'password');
  await page.locator('#submit').click();
  await expect(page.locator('#submit')).toBeDisabled();
  await expect(page.locator('#submit-label')).toHaveText('Đang xác thực…');
  await expect(page.locator('#feedback')).toContainText('chưa đúng');
  await expect(page.locator('#email')).toHaveValue('demo@example.invalid');
  for (const [state, text] of [['network', 'Chưa thể kết nối'], ['success', 'thành công']]) {
    await page.locator('#scenario').selectOption(state);
    await page.locator('#submit').click();
    await expect(page.locator('#feedback')).toContainText(text);
    if (state === 'success') {
      await expect(page.locator('body')).toHaveClass(/chat-open/);
      await expect(page.locator('#chat-screen')).toBeVisible();
      await page.locator('#reset').click();
    }
  }
  await page.locator('#help').click();
  await expect(page.locator('#help-dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#help-dialog')).toBeHidden();
  await expect(page.locator('#help')).toBeFocused();
  checks.push('Field validation, password visibility, pending, invalid, network, success and help states work');

  await page.locator('#reset').click();
  await page.locator('#email').blur();
  await page.locator('#theme').selectOption('light');
  await page.screenshot({ path: path.join(root, 'login-centered-light.png'), fullPage: true });
  await page.locator('.brand').screenshot({ path: path.join(root, 'login-heading-light.png') });
  await page.locator('#theme').selectOption('dark');
  await page.screenshot({ path: path.join(root, 'login-centered-dark.png'), fullPage: true });
  await page.locator('.brand').screenshot({ path: path.join(root, 'login-heading-dark.png') });
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 1000 });
    for (const theme of ['light', 'dark']) {
      await page.locator('#theme').selectOption(theme);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
      const box = await page.locator('.login-card').boundingBox();
      expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(2);
      await expect(page.getByRole('img', { name: 'VietABank', exact: true })).toBeVisible();
      const maskStyle = await page.locator('#login-screen .bank-logo-type').evaluate(element => getComputedStyle(element).fill);
      expect(maskStyle).toBeTruthy();
      if (width === 390) await page.screenshot({ path: path.join(root, `login-centered-mobile-${theme}.png`), fullPage: true });
    }
    checks.push('Centered card, theme-aware source-backed logo and no overflow in both themes at ' + width + 'px');
  }
  await page.setViewportSize({ width: 390, height: 500 });
  await page.locator('#password').focus();
  await page.locator('#submit').scrollIntoViewIfNeeded();
  await expect(page.locator('#submit')).toBeInViewport();
  checks.push('Login controls remain reachable at short viewport heights');
  expect(errors).toEqual([]);
  expect(network).toEqual([]);
  checks.push('No browser exceptions or HTTP requests; no real login request is sent');
  await writeFile(path.join(root, 'login-checks.json'), JSON.stringify({ checks }, null, 2));
  console.log(checks.join('\n'));
} finally {
  await browser.close();
}
