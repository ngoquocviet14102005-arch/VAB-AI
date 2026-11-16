import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const baseline = await readFile(new URL('login-centered.html', root), 'utf8');
const refined = baseline
  .replace('</title>', ' · Tinh chỉnh UI</title>')
  .replace('<link rel="stylesheet" href="chat-preview.css">', '<link rel="stylesheet" href="chat-preview.css">\n  <link rel="stylesheet" href="refined-preview.css">\n  <link rel="stylesheet" href="admin-preview.css">')
  .replace('<span class="review-badge">Bản thiết kế</span>', '<span class="review-badge">Bản tinh chỉnh</span>')
  .replace('<small>Tra cứu tri thức · Làm việc cùng tài liệu</small>', '')
  .replace('<textarea id="chat-input" rows="2"', '<textarea id="chat-input" rows="1"')
  .replace('<button type="button" id="reset">', '<button type="button" id="try-admin">Xem quản trị</button><button type="button" id="reset">')
  .replace('</nav><div class="chat-recent"', '<button class="chat-nav-item" data-chat-page="admin" type="button" aria-label="Quản trị"><svg class="admin-nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6Z"/><path d="m8 12 3 3 5-6"/></svg><span class="sidebar-label">Quản trị</span></button></nav><div class="chat-recent"')
  .replace('<script src="chat-preview.js"></script>', '<script src="chat-preview.js"></script>\n  <script src="admin-preview.js"></script>')
  .replace('<a href="motion-preview.html">V-Line & chuyển động ↗</a>', '<a href="login-centered.html">Xem bản đã duyệt</a>');
await writeFile(new URL('login-refined.html', root), refined);
console.log('Generated login-refined.html; approved baseline unchanged.');
