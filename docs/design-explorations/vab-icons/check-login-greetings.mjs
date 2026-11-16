import { chromium, expect } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/New_York' });
const page = await context.newPage();
const checks = [];
const errors = [];
page.on('pageerror', error => errors.push(error.message));
try {
  await page.addInitScript(() => { const choice = Number(sessionStorage.getItem('qa-greeting-choice') || 0); Math.random = () => choice; });
  await page.clock.install({ time: new Date('2026-10-28T02:00:00Z') });
  await page.goto(pathToFileURL(path.join(root, 'login-centered.html')).href);
  const greeting = page.locator('#login-title');
  await expect(greeting).toHaveText('Chào buổi sáng');
  await expect(page.locator('#greeting-date')).toContainText('Thứ Tư, 28/10/2026');
  expect(await page.locator('#greeting-pause').count()).toBe(0);
  await page.clock.fastForward(60000);
  await expect(greeting).toHaveText('Chào buổi sáng');
  checks.push('Vietnam-local greeting is selected once per visit and the pause button is removed');

  await page.locator('#email').fill('demo@example.invalid');
  await page.clock.fastForward(24000);
  await expect(greeting).toHaveText('Chào buổi sáng');
  await expect(page.locator('#email')).toBeFocused();
  await expect(page.locator('#email')).toHaveValue('demo@example.invalid');
  await page.clock.setSystemTime(new Date('2026-10-28T08:00:00Z'));
  await page.clock.fastForward(61000);
  await expect(greeting).toHaveText('Chào buổi sáng');
  await page.reload();
  await expect(greeting).toHaveText('Chào buổi chiều');
  checks.push('Greeting stays fixed while typing and across time changes; a new visit uses the new period');

  await page.evaluate(() => sessionStorage.setItem('qa-greeting-choice', '0.5'));
  await page.reload();
  await expect(greeting).toHaveText('Thứ tư vui vẻ');
  await page.clock.setSystemTime(new Date('2026-10-28T17:05:00Z'));
  await page.clock.fastForward(61000);
  await expect(page.locator('#greeting-date')).toContainText('Thứ Năm, 29/10/2026');
  await expect(greeting).toHaveText('Thứ tư vui vẻ');
  await page.reload();
  await expect(greeting).toHaveText('Thứ năm vui vẻ');
  checks.push('Selection can choose the current weekday; the date updates without rotating the greeting');

  for (const [theme, expected] of [['light', 'rgb(20, 43, 77)'], ['dark', 'rgb(231, 238, 248)']]) {
    await page.locator('#theme').selectOption(theme);
    expect(await page.locator('#login-screen .bank-logo-type').evaluate(element => getComputedStyle(element).fill)).toBe(expected);
    expect(await page.locator('#login-screen .bank-logo-mark').evaluate(element => getComputedStyle(element).fill)).toBe('rgb(236, 32, 39)');
  }
  const alpha = await page.locator('#login-screen .bank-logo').evaluate(async element => {
    const logo = element.cloneNode(true);
    logo.setAttribute('width', '404');
    logo.setAttribute('height', '284');
    logo.style.setProperty('--ink', '#142b4d');
    const image = new Image();
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(logo));
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 404;
    canvas.height = 284;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const pixel = (x, y) => Array.from(ctx.getImageData(x - 100, y - 134, 1, 1).data);
    return { background: [[110,145],[490,145],[110,300],[490,300],[200,180]].map(([x,y]) => pixel(x,y)[3]), symbol: pixel(300,200) };
  });
  expect(alpha.background).toEqual([0,0,0,0,0]);
  expect(alpha.symbol).toEqual([236,32,39,255]);
  checks.push('Logo background samples have zero alpha; the red symbol remains fully opaque and wordmark follows theme');

  await page.setViewportSize({ width: 320, height: 844 });
  await page.evaluate(() => sessionStorage.setItem('qa-greeting-choice', '0.75'));
  await page.reload();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('.login-card').evaluate(element => element.getAnimations().forEach(animation => animation.finish()));
  const before = await page.locator('#password').boundingBox();
  const text = await greeting.textContent();
  await page.clock.fastForward(120000);
  await expect(greeting).toHaveText(text);
  const after = await page.locator('#password').boundingBox();
  expect(Math.abs(after.y - before.y)).toBeLessThan(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  expect(errors).toEqual([]);
  checks.push('Fixed greeting fits at 320px with no form shift or horizontal overflow');
  await writeFile(path.join(root, 'login-greeting-checks.json'), JSON.stringify({ checks }, null, 2));
  console.log(checks.join('\n'));
} finally {
  await browser.close();
}
