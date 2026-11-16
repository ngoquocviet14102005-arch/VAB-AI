import { chromium, expect } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch({ channel:'chrome', headless:true });
const page = await browser.newPage({ viewport:{width:1440,height:1000} });
const errors = [], requests = [], checks = [];
page.on('pageerror',error=>errors.push(error.message));
page.on('request',request=>{if(/^https?:/.test(request.url())) requests.push(request.url());});
const tab = async id => { await page.locator(`[data-admin-tab="${id}"]`).click(); await expect(page.locator(`#admin-tab-${id}`)).toHaveAttribute('aria-selected','true'); };
const action = (name,id) => page.locator(`[data-admin-action="${name}"]${id ? `[data-id="${id}"]`:''}`).first();
const save = async label => { await page.locator('#admin-drawer').getByRole('button',{name:label,exact:true}).click(); await expect(page.locator('#admin-drawer')).toBeHidden(); };
async function settle() {
  await page.evaluate(async()=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    await Promise.all(document.getAnimations().filter(animation=>!animation.effect?.target?.closest('.ambient')).map(animation=>animation.finished.catch(()=>{})));
  });
}
async function screenshot(name) { await settle(); await page.screenshot({path:path.join(root,name)}); }
try {
  await page.goto(pathToFileURL(path.join(root,'login-refined.html')).href);
  await page.locator('#theme').selectOption('light');
  await page.locator('#try-admin').click();
  await expect(page.locator('#admin-title')).toBeVisible();
  await expect(page.locator('[data-chat-page="admin"]')).toHaveAttribute('aria-current','page');
  await expect(page.locator('#admin-title')).toBeFocused();
  await expect(page.locator('.admin-metric')).toHaveCount(4);
  await screenshot('admin-overview-light.png');
  checks.push('Review toolbar logs into sample admin; navigation, heading focus and four summary metrics work');

  await tab('organization');
  await page.locator('[data-admin-org="service"]').click();
  await expect(page.locator('.admin-org-detail h2')).toHaveText('Phòng Dịch vụ khách hàng');
  await expect(page.locator('.admin-org-detail')).toContainText('Bùi Thanh Thảo');
  await page.locator('[data-admin-tree="ops"]').click();
  await expect(page.locator('[data-admin-org="service"]')).toBeHidden();
  await page.locator('[data-admin-tree="ops"]').click();
  await expect(page.locator('[data-admin-org="service"]')).toBeVisible();
  await screenshot('admin-organization-light.png');
  checks.push('Organization branches collapse/expand and selection shows matching assigned people');

  await tab('users');
  await page.locator('#admin-user-query').fill('minhan');
  await expect(page.locator('#admin-user-rows tr')).toHaveCount(1);
  await page.locator('#admin-user-query').fill('khong-co-nguoi');
  await expect(page.locator('#admin-user-rows')).toContainText('Không tìm thấy');
  await page.locator('#admin-user-query').fill('');
  await page.locator('#admin-user-org').selectOption('ops');
  await expect(page.locator('#admin-user-rows tr')).toHaveCount(2);
  await page.locator('#admin-user-org').selectOption('');
  await screenshot('admin-users-light.png');
  await action('edit-user','u1').click();
  await expect(page.locator('#admin-drawer')).toBeVisible();
  const entry = await page.locator('#admin-drawer').evaluate(element=>element.getAnimations().map(animation=>animation.effect.getKeyframes().map(frame=>frame.transform)));
  expect(entry.flat()).toContain('translateX(100%)');
  await screenshot('admin-user-drawer-light.png');
  await page.locator('#admin-drawer [name="clearance"]').selectOption('2');
  await page.locator('#admin-drawer [name="scope"]').selectOption('2');
  await save('Lưu thay đổi mẫu');
  await expect(action('edit-user','u1')).toBeFocused();
  await expect(page.locator('#admin-user-rows tr').first()).toContainText('Mật');
  await action('edit-user','u1').click();
  await page.locator('#admin-drawer [name="org"]').selectOption('it');
  await page.keyboard.press('Escape');
  await expect(page.locator('#admin-drawer')).toBeHidden();
  await expect(action('edit-user','u1')).toBeFocused();
  await expect(page.locator('#admin-user-rows tr').first()).toContainText('Khối Vận hành');
  checks.push('User text/org filters, empty state, slide drawer, saving, cancel and focus restoration work');

  await tab('delegations');
  await action('delegation-detail','dg1').click();
  await action('decide-active','dg1').click();
  await save('Duyệt ủy quyền mẫu');
  await expect(page.locator('tr').filter({has:action('delegation-detail','dg1')})).toContainText('Đang hiệu lực');
  await action('delegation-detail','dg2').click();
  await action('decide-rejected','dg2').click();
  await page.locator('#admin-drawer [name="reason"]').fill('   ');
  await page.locator('#admin-drawer button[type="submit"]').click();
  await expect(page.locator('#admin-form-error')).toContainText('Nhập lý do');
  await page.locator('#admin-drawer [name="reason"]').fill('Cần xác định lại phạm vi công việc.');
  await save('Từ chối ủy quyền mẫu');
  await action('delegation-detail','dg3').click();
  await action('decide-revoked','dg3').click();
  await page.locator('#admin-drawer [name="reason"]').fill('Đã hoàn tất công việc được giao.');
  await save('Thu hồi ủy quyền mẫu');
  await page.locator('[data-admin-status="ended"]').click();
  await expect(page.locator('.admin-table tbody tr')).toHaveCount(3);
  await action('new-delegation').click();
  await page.locator('#admin-drawer [name="to"]').selectOption('u2');
  await page.locator('#admin-drawer [name="reason"]').fill('Bàn giao công việc mẫu.');
  await page.locator('#admin-drawer button[type="submit"]').click();
  await expect(page.locator('#admin-form-error')).toContainText('khác người ủy quyền');
  await page.locator('#admin-drawer [name="to"]').selectOption('u1');
  await page.locator('#admin-drawer [name="end"]').fill('2026-10-28T08:00');
  await page.locator('#admin-drawer button[type="submit"]').click();
  await expect(page.locator('#admin-form-error')).toContainText('phải sau');
  await page.locator('#admin-drawer [name="end"]').fill('2026-11-05T17:00');
  await save('Tạo yêu cầu mẫu');
  await page.locator('[data-admin-status="pending"]').click();
  await expect(page.locator('.admin-table tbody tr')).toHaveCount(1);
  await screenshot('admin-delegations-light.png');
  checks.push('Delegations support review/approve/reject/revoke, status filters, new request and invalid person/time validation');

  await tab('policies');
  await page.locator('#admin-policy-query').fill('nhan su');
  await expect(page.locator('#admin-policy-rows tr')).toHaveCount(1);
  await page.locator('#admin-policy-query').fill('');
  await page.locator('#admin-policy-level').selectOption('3');
  await expect(page.locator('#admin-policy-rows tr')).toHaveCount(1);
  await action('edit-policy','d4').click();
  await page.locator('#admin-drawer [name="clearance"]').selectOption('2');
  await save('Lưu chính sách mẫu');
  await expect(page.locator('#admin-policy-rows')).toContainText('Không tìm thấy');
  await page.locator('#admin-policy-level').selectOption('');
  await screenshot('admin-policies-light.png');
  checks.push('Policy accent-insensitive search, sensitivity filter and editing update the visible table');

  await tab('groups');
  await action('edit-group','hr').click();
  await page.locator('#admin-drawer input[name="members"][value="u1"]').check();
  await save('Lưu thành viên mẫu');
  await expect(page.locator('.admin-group').filter({has:page.getByRole('heading',{name:'Nhân sự',exact:true})})).toContainText('2 thành viên');
  await screenshot('admin-groups-light.png');
  checks.push('Restricted-group membership editing updates member counts');

  await tab('simulator');
  await page.locator('#admin-simulator-form button[type="submit"]').click();
  await expect(page.locator('.admin-verdict h3')).toHaveText('Được phép truy cập');
  await page.locator('#admin-simulator-form [name="user"]').selectOption('u3');
  await expect(page.locator('.admin-result-empty')).toBeVisible();
  await page.locator('#admin-simulator-form button[type="submit"]').click();
  await expect(page.locator('.admin-verdict h3')).toHaveText('Chưa được phép truy cập');
  await expect(page.locator('.admin-steps .failed')).toHaveCount(2);
  await screenshot('admin-simulator-denied-light.png');
  await page.locator('#admin-simulator-form [name="user"]').selectOption('u1');
  await page.locator('#admin-simulator-form [name="document"]').selectOption('d4');
  await page.locator('#admin-simulator-form button[type="submit"]').click();
  await expect(page.locator('.admin-verdict h3')).toHaveText('Được phép truy cập');
  await screenshot('admin-simulator-light.png');
  checks.push('Illustrative simulator shows allow/deny reasons, clears stale results and reflects edited policy/member data');

  await page.locator('#admin-tab-simulator').focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#admin-tab-overview')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#admin-tab-organization')).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.locator('#admin-tab-simulator')).toBeFocused();
  checks.push('Admin tabs support arrow keys, Home/End and roving focus');

  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('#chat-account-button').click();
  await page.locator('#chat-settings').click();
  await page.locator('#chat-theme').selectOption('dark');
  await page.keyboard.press('Escape');
  await expect(page.locator('#chat-settings-dialog')).toBeHidden();
  for (const id of ['overview','organization','users','delegations','policies','groups','simulator']) {
    await tab(id); await screenshot(`admin-${id}-dark.png`);
  }
  checks.push('All seven admin views render in dark theme');

  for (const width of [768,390,320]) {
    await page.setViewportSize({width,height:844});
    for (const id of ['overview','organization','users','delegations','policies','groups','simulator']) {
      await tab(id);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      expect(await page.locator('#chat-workspace').evaluate(element=>element.scrollWidth<=element.clientWidth+1)).toBe(true);
      if(width===390) await screenshot(`admin-${id}-mobile.png`);
    }
    await tab('users');
    await action('edit-user','u1').click();
    const bounds=await page.locator('#admin-drawer').boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x+bounds.width).toBeLessThanOrEqual(width);
    await page.locator('#admin-drawer button[type="submit"]').scrollIntoViewIfNeeded();
    await expect(page.locator('#admin-drawer button[type="submit"]')).toBeInViewport();
    await page.keyboard.press('Escape');
    await expect(page.locator('#admin-drawer')).toBeHidden();
  }
  checks.push('All views fit 768/390/320px without page overflow; edit drawer and save action remain reachable');

  await page.locator('#chat-account-mobile').click();
  await page.locator('#chat-logout').click();
  await expect(page.locator('#chat-screen')).toBeHidden();
  await expect(page.locator('#admin-drawer')).toBeHidden();
  await page.locator('#try-admin').click();
  await expect(page.locator('#admin-title')).toBeVisible();
  await tab('users');
  await action('edit-user','u1').click();
  await expect(page.locator('#admin-drawer [name="clearance"]')).toHaveValue('1');
  await expect(page.locator('#admin-drawer input[name="groups"][value="hr"]')).not.toBeChecked();
  await page.keyboard.press('Escape');
  await page.locator('#chat-menu-button').click();
  await page.locator('[data-chat-page="assistant"]').click();
  await expect(page.locator('#chat-welcome')).toBeVisible();
  await expect(page.locator('#chat-screen')).not.toHaveClass(/admin-open/);
  await expect(page.locator('.chat-composer')).toBeVisible();
  checks.push('Logout clears sample admin edits; returning to assistant restores the compact chat layout');
  expect(errors).toEqual([]); expect(requests).toEqual([]);
  checks.push('No browser errors, network calls or actual permission changes');
  await writeFile(path.join(root,'admin-preview-checks.json'),JSON.stringify({checks},null,2));
  console.log(checks.join('\n'));
} finally { await browser.close(); }
