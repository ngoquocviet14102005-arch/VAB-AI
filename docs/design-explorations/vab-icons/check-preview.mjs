import { chromium } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { writeFile } from 'node:fs/promises';

const root = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1160 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const network = [];
page.on('request', request => { if (/^https?:/.test(request.url())) network.push(request.url()); });
const checks = [];
try {
  await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
  for (const direction of ['a', 'b', 'c']) {
    await page.locator(`[data-pick="${direction}"]`).click();
    if (await page.locator(`[data-pick="${direction}"]`).getAttribute('aria-pressed') !== 'true') throw new Error('Direction did not select: ' + direction);
    if (!(await page.locator('#selected-label').textContent()).startsWith(direction.toUpperCase())) throw new Error('Label did not update');
    if (await page.locator('[data-icon] svg').count() !== 11) throw new Error('Missing workspace icons');
    checks.push('Direction ' + direction.toUpperCase() + ': control, label and 11 icons updated');
  }
  await page.locator('[data-pick="a"]').click();
  await page.screenshot({ path: path.join(root, 'preview-desktop.png'), fullPage: true });
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (overflow) throw new Error('Horizontal overflow at ' + width);
    checks.push('No horizontal overflow at ' + width + 'px');
    if (width === 390) await page.screenshot({ path: path.join(root, 'preview-mobile.png'), fullPage: true });
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('[data-pick="b"]').focus();
  await page.keyboard.press('Enter');
  if (await page.locator('[data-pick="b"]').getAttribute('aria-pressed') !== 'true') throw new Error('Keyboard selection failed');
  checks.push('Keyboard Enter selection works with reduced motion');
  if (errors.length || network.length) throw new Error(JSON.stringify({ errors, network }));
  checks.push('No browser exceptions or HTTP requests');
  await writeFile(path.join(root, 'preview-checks.json'), JSON.stringify({ checks }, null, 2));
  console.log(checks.join('\n'));
} finally {
  await browser.close();
}
