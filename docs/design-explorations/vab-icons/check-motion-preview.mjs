import { chromium } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { writeFile } from 'node:fs/promises';

const root = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
const externalRequests = [];
const checks = [];
page.on('pageerror', error => errors.push(error.message));
page.on('request', request => { if (/^https?:/.test(request.url())) externalRequests.push(request.url()); });
function assert(value, message) { if (!value) throw new Error(message); }
try {
  await page.goto(pathToFileURL(path.join(root, 'motion-preview.html')).href);
  await page.locator('[data-page="1"]').click();
  assert(await page.locator('#view h2').textContent() === 'Kho tri thức', 'Knowledge page did not render');
  assert(await page.locator('[data-page="1"]').getAttribute('aria-current') === 'page', 'Navigation did not update');
  await page.locator('[data-page="2"]').click();
  assert(await page.locator('.case-item').count() === 2, 'Cases did not render');
  await page.locator('[data-page="0"]').click();
  await page.locator('[data-task="1"]').click();
  assert((await page.locator('.question').textContent()).includes('Tóm tắt tài liệu'), 'Task answer did not update');
  await page.locator('.source-chip').click();
  await page.locator('#source-drawer').waitFor({ state: 'visible' });
  await page.locator('#source-excerpt').click();
  assert(await page.locator('#source-excerpt-panel').isVisible(), 'Excerpt panel missing');
  await page.locator('#source-excerpt').press('ArrowLeft');
  assert(await page.locator('#source-info').evaluate(element => element === document.activeElement), 'Tab arrow navigation failed');
  assert(await page.locator('#source-info-panel').isVisible(), 'Info panel missing');
  await page.keyboard.press('Escape');
  await page.locator('#source-drawer').waitFor({ state: 'hidden' });
  assert(await page.locator('.source-chip').evaluate(element => element === document.activeElement), 'Dialog did not restore focus');
  checks.push('Navigation, task sample, source tabs, arrow keys, Escape and focus restoration work');

  await page.locator('#collapse').click();
  assert(await page.locator('#app').evaluate(element => element.classList.contains('collapsed')), 'Sidebar did not collapse');
  await page.locator('#collapse').click();
  await page.locator('#reduce-motion').check();
  assert(await page.locator('body').getAttribute('data-reduced') === 'true', 'Manual reduction failed');
  await page.locator('[data-page="2"]').click();
  assert(await page.evaluate(() => document.getAnimations().length) === 0, 'Animations remained with motion reduced');
  checks.push('Sidebar collapses; manual motion reduction disables movement');
  await page.locator('#reduce-motion').uncheck();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => document.getElementById('reduce-motion').disabled);
  assert(await page.locator('#reduce-motion').isChecked(), 'OS preference was not followed');
  assert(await page.locator('#reduce-motion').isDisabled(), 'OS preference can be overridden');
  await page.locator('[data-page="0"]').click();
  await page.locator('#show-answer').click();
  await page.locator('.source-chip').click();
  assert(await page.evaluate(() => document.getAnimations().length) === 0, 'Drawer moved under reduced motion');
  await page.keyboard.press('Escape');
  await page.locator('#source-drawer').waitFor({ state: 'hidden' });
  checks.push('Live OS reduced-motion changes disable page, task and drawer animations');

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(() => !document.getElementById('reduce-motion').disabled);
  await page.locator('#replay').click();
  await page.waitForFunction(() => document.getAnimations().every(animation => animation.playState === 'finished'));
  await page.screenshot({ path: path.join(root, 'motion-desktop.png'), fullPage: true });
  for (const width of [1440, 1024, 768, 760, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const target of [0, 1, 2]) {
      await page.locator(`[data-page="${target}"]`).click();
      await page.waitForFunction(() => document.getAnimations().every(animation => animation.playState === 'finished'));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      assert(!overflow, 'Horizontal overflow at ' + width + 'px on page ' + target);
      const imageFailures = await page.locator('img').evaluateAll(images => images.filter(image => !image.complete || image.naturalWidth === 0).length);
      assert(imageFailures === 0, 'Broken SVG assets');
    }
    await page.locator('[data-open-source]').first().click();
    const drawerFits = await page.locator('#source-drawer').evaluate(element => element.scrollWidth <= element.clientWidth);
    assert(drawerFits, 'Drawer overflow at ' + width);
    await page.keyboard.press('Escape');
    await page.locator('#source-drawer').waitFor({ state: 'hidden' });
    checks.push('Three pages and source drawer fit at ' + width + 'px');
    if (width === 390) {
      await page.locator('[data-page="0"]').click();
      await page.waitForFunction(() => document.getAnimations().every(animation => animation.playState === 'finished'));
      await page.screenshot({ path: path.join(root, 'motion-mobile.png'), fullPage: true });
    }
  }
  assert(errors.length === 0, 'Browser exceptions: ' + JSON.stringify(errors));
  assert(externalRequests.length === 0, 'Unexpected external requests');
  checks.push('No browser exceptions, broken icons or external requests');
  await writeFile(path.join(root, 'motion-checks.json'), JSON.stringify({ checks }, null, 2));
  console.log(checks.join('\n'));
} finally {
  await browser.close();
}
