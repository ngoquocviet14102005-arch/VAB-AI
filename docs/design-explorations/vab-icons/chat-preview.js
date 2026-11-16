(() => {
  'use strict';
  const root = document.getElementById('chat-screen');
  const sidebar = document.getElementById('chat-sidebar');
  const main = document.getElementById('chat-main');
  const welcome = document.getElementById('chat-welcome');
  const thread = document.getElementById('chat-thread');
  const workspace = document.getElementById('chat-workspace');
  const composer = document.querySelector('.chat-composer-area');
  const input = document.getElementById('chat-input');
  const send = document.getElementById('chat-send');
  const menuButton = document.getElementById('chat-menu-button');
  const backdrop = document.getElementById('chat-menu-backdrop');
  const mobile = matchMedia('(max-width: 680px)');
  const deviceReduced = matchMedia('(prefers-reduced-motion: reduce)');
  const settings = document.getElementById('chat-settings-dialog');
  const source = document.getElementById('chat-source-dialog');
  const motionCheckbox = document.getElementById('chat-motion-reduce');
  const accountMenu = document.getElementById('chat-account-menu');
  const accountButtons = [document.getElementById('chat-account-button'), document.getElementById('chat-account-mobile')];
  const animations = new Set();
  const drawerEpochs = new WeakMap();
  const pageNames = { assistant: 'Hỏi trợ lý', knowledge: 'Kho tri thức', cases: 'Tình huống', history: 'Lịch sử hội thoại' };
  if (document.querySelector('[data-chat-page="admin"]')) pageNames.admin = 'Quản trị';
  const pageOrder = Object.keys(pageNames);
  const documents = ['Quy trình xác minh khách hàng', 'Hướng dẫn hỗ trợ thẻ bị khóa', 'Quy định đối chiếu thông tin'];
  let currentPage = 'assistant';
  let menuOpen = false;
  let sessions = [];
  let sessionNumber = 0;
  let activeSession = null;
  let replyTimer;
  let busy = false;
  let accountOpen = false;
  let accountAnchor = null;
  const reduced = () => document.documentElement.classList.contains('reduce-motion') || deviceReduced.matches;

  function animate(element, frames, duration = 240, delay = 0, fill = 'backwards') {
    if (reduced()) return null;
    element.getAnimations().forEach(animation => animation.cancel());
    const animation = element.animate(frames, { duration, delay, easing: 'cubic-bezier(.2,.8,.2,1)', fill });
    animations.add(animation);
    animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
    return animation;
  }
  function enter(element, x = 0, y = 8, duration = 240, delay = 0) {
    return animate(element, [{ opacity: 0, transform: `translate(${x}px,${y}px)` }, { opacity: 1, transform: 'translate(0,0)' }], duration, delay);
  }
  function syncMotion() {
    motionCheckbox.checked = reduced();
    motionCheckbox.disabled = deviceReduced.matches;
    document.getElementById('motion-setting-note').textContent = deviceReduced.matches
      ? 'Đang theo cài đặt giảm chuyển động của thiết bị.'
      : reduced() ? 'Các chuyển động trượt đã tắt.' : 'Các hiệu ứng trượt và phản hồi nhỏ đang bật.';
    if (reduced()) animations.forEach(animation => {
      if (animation.playState === 'running' || animation.playState === 'paused') animation.finish();
    });
  }
  function updateMarker() {
    const button = document.querySelector(`[data-chat-page="${currentPage}"]`);
    document.getElementById('chat-nav-marker').style.transform = `translateY(${button.offsetTop}px)`;
  }
  function closeAccountMenu(restoreFocus = false) {
    if (!accountOpen) return;
    accountOpen = false;
    accountMenu.hidden = true;
    accountMenu.getAnimations().forEach(animation => animation.cancel());
    accountButtons.forEach(button => button.setAttribute('aria-expanded', 'false'));
    if (restoreFocus && accountAnchor?.getClientRects().length && !accountAnchor.closest('[inert]')) accountAnchor.focus({ preventScroll: true });
  }
  function openAccountMenu(button) {
    let anchor = button;
    if (mobile.matches && menuOpen) {
      setMenu(false, false);
      anchor = accountButtons[1];
    }
    if (accountOpen && accountAnchor === anchor) { closeAccountMenu(true); return; }
    closeAccountMenu();
    accountAnchor = anchor;
    accountOpen = true;
    accountMenu.hidden = false;
    accountButtons.forEach(control => control.setAttribute('aria-expanded', String(control === anchor)));
    const box = anchor.getBoundingClientRect();
    const menuBox = accountMenu.getBoundingClientRect();
    const header = anchor.id === 'chat-account-mobile';
    const collapsed = root.classList.contains('sidebar-collapsed') && !mobile.matches;
    const left = header ? box.right - menuBox.width : collapsed ? sidebar.getBoundingClientRect().right + 10 : sidebar.getBoundingClientRect().left + 12;
    const top = header ? box.bottom + 9 : collapsed ? box.bottom - menuBox.height : box.top - menuBox.height - 9;
    const bottomLimit = Math.min(innerHeight - 12, document.querySelector('.review-bar').getBoundingClientRect().top - 9);
    accountMenu.style.left = Math.max(12, Math.min(left, innerWidth - menuBox.width - 12)) + 'px';
    accountMenu.style.top = Math.max(12, Math.min(top, bottomLimit - menuBox.height)) + 'px';
    enter(accountMenu, 0, header ? -4 : 5, 160);
    document.getElementById('chat-settings').focus({ preventScroll: true });
  }
  function syncMenu() {
    sidebar.inert = mobile.matches && !menuOpen;
    if (mobile.matches && !menuOpen) sidebar.setAttribute('aria-hidden', 'true');
    else sidebar.removeAttribute('aria-hidden');
    main.inert = mobile.matches && menuOpen;
    menuButton.setAttribute('aria-expanded', String(menuOpen));
    if (mobile.matches && menuOpen) {
      sidebar.setAttribute('role', 'dialog');
      sidebar.setAttribute('aria-modal', 'true');
    } else {
      sidebar.removeAttribute('role');
      sidebar.removeAttribute('aria-modal');
    }
    updateMarker();
  }
  function setMenu(open, restoreFocus = true) {
    if (open) closeAccountMenu();
    menuOpen = Boolean(open && mobile.matches);
    root.classList.toggle('mobile-nav-open', menuOpen);
    backdrop.hidden = !menuOpen;
    syncMenu();
    if (menuOpen) {
      enter(backdrop, 0, 0, 160);
      document.getElementById('chat-menu-close').focus();
    } else if (restoreFocus && mobile.matches && !root.hidden && !root.inert) menuButton.focus();
  }
  function closeDrawersImmediately() {
    for (const dialog of [settings, source]) {
      drawerEpochs.set(dialog, (drawerEpochs.get(dialog) || 0) + 1);
      dialog.getAnimations().forEach(animation => animation.cancel());
      if (dialog.open) dialog.close();
    }
  }
  function openDrawer(dialog) {
    if (dialog.open) return;
    closeDrawersImmediately();
    drawerEpochs.set(dialog, (drawerEpochs.get(dialog) || 0) + 1);
    dialog.showModal();
    animate(dialog, [{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], 320);
  }
  async function closeDrawer(dialog) {
    const epoch = (drawerEpochs.get(dialog) || 0) + 1;
    drawerEpochs.set(dialog, epoch);
    const animation = animate(dialog, [{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], 200, 0, 'forwards');
    if (animation) await animation.finished.catch(() => {});
    if (drawerEpochs.get(dialog) !== epoch) return;
    dialog.close();
    if (animation) animation.cancel();
  }
  function selectSourceTab(index, focus = false) {
    document.querySelectorAll('[data-source-tab]').forEach(button => {
      const selected = Number(button.dataset.sourceTab) === index;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      if (selected && focus) button.focus();
    });
    const panels = [document.getElementById('source-excerpt-panel'), document.getElementById('source-info-panel')];
    panels.forEach((panel, i) => { panel.hidden = i !== index; });
    document.getElementById('source-tab-indicator').style.transform = `translateX(${index * 100}%)`;
    enter(panels[index], 8, 0, 200);
  }
  function openSource(title = documents[0]) {
    document.getElementById('source-document-name').textContent = title;
    selectSourceTab(0);
    openDrawer(source);
  }
  function heading(title, description) {
    const header = document.createElement('header');
    header.className = 'workspace-heading';
    const h1 = document.createElement('h1');
    h1.textContent = title;
    const p = document.createElement('p');
    p.textContent = description;
    header.append(h1, p);
    return header;
  }
  function renderDocumentRows(query = '') {
    const list = document.getElementById('knowledge-list');
    list.replaceChildren();
    const matches = documents.filter(title => title.toLocaleLowerCase('vi-VN').includes(query.toLocaleLowerCase('vi-VN')));
    for (const title of matches) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'workspace-row';
      row.dataset.openSource = title;
      row.innerHTML = '<img src="assets/a-procedure.svg" alt=""><span><strong></strong><small>Vận hành · Phiên bản 02 · Tài liệu mẫu</small></span><span class="workspace-arrow" aria-hidden="true">↗</span>';
      row.querySelector('strong').textContent = title;
      list.append(row);
    }
    if (!matches.length) {
      const p = document.createElement('p');
      p.className = 'workspace-empty';
      p.style.padding = '22px';
      p.textContent = 'Chưa có tài liệu mẫu phù hợp. Hãy thử từ khóa khác.';
      list.append(p);
    }
  }
  function renderKnowledge() {
    workspace.replaceChildren(heading('Kho tri thức', 'Tra cứu tài liệu và mở đúng trích đoạn để đối chiếu.'));
    const label = document.createElement('label');
    label.className = 'workspace-search';
    label.innerHTML = 'Tìm trong tài liệu mẫu<input id="knowledge-query" type="search" placeholder="Tên tài liệu hoặc từ khóa…" autocomplete="off">';
    const list = document.createElement('div');
    list.id = 'knowledge-list';
    list.className = 'workspace-list';
    workspace.append(label, list);
    renderDocumentRows();
  }
  function renderCases() {
    workspace.replaceChildren(heading('Tình huống nghiệp vụ', 'Theo dõi thông tin cần bổ sung và căn cứ cho bước xử lý tiếp theo.'));
    const grid = document.createElement('div');
    grid.className = 'case-grid';
    ['Thông tin định danh chưa khớp', 'Yêu cầu hỗ trợ thẻ bị khóa'].forEach((title, index) => {
      const card = document.createElement('article');
      card.className = 'case-card';
      card.innerHTML = '<img src="assets/a-case-analysis.svg" alt=""><h2></h2><p>Tình huống mẫu · Bộ phận vận hành</p><span class="case-status">Cần bổ sung thông tin</span><div><button class="source-chip" type="button">Xem căn cứ liên quan ↗</button></div>';
      card.querySelector('h2').textContent = title;
      card.querySelector('button').dataset.openSource = documents[index];
      grid.append(card);
    });
    workspace.append(grid);
  }
  function renderHistory() {
    workspace.replaceChildren(heading('Lịch sử hội thoại', 'Tiếp tục những trao đổi bạn đã thử trong phiên xem giao diện này.'));
    if (!sessions.length) {
      const p = document.createElement('p');
      p.className = 'workspace-empty';
      p.textContent = 'Chưa có hội thoại. Bắt đầu một câu hỏi ở mục Hỏi trợ lý.';
      workspace.append(p);
      return;
    }
    const list = document.createElement('div');
    list.className = 'workspace-list';
    for (const session of [...sessions].reverse()) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'workspace-row';
      row.dataset.openSession = session.id;
      row.innerHTML = '<img src="assets/a-summary.svg" alt=""><span><strong></strong><small></small></span><span class="workspace-arrow" aria-hidden="true">↗</span>';
      row.querySelector('strong').textContent = session.title;
      row.querySelector('small').textContent = session.time + ' · Hội thoại mẫu';
      list.append(row);
    }
    workspace.append(list);
  }
  function selectPage(next, animatePage = true) {
    const hadMobileMenu = mobile.matches && menuOpen;
    const direction = pageOrder.indexOf(next) < pageOrder.indexOf(currentPage) ? -1 : 1;
    currentPage = next;
    document.querySelectorAll('[data-chat-page]').forEach(button => {
      const active = button.dataset.chatPage === next;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    const assistant = next === 'assistant';
    workspace.hidden = assistant;
    composer.hidden = !assistant;
    welcome.hidden = !assistant || thread.childElementCount > 0;
    thread.hidden = !assistant || thread.childElementCount === 0;
    if (next === 'knowledge') renderKnowledge();
    if (next === 'cases') renderCases();
    if (next === 'history') renderHistory();
    window.dispatchEvent(new CustomEvent('vab:workspace-change', { detail: { page: next } }));
    document.getElementById('chat-page-title').textContent = pageNames[next];
    document.getElementById('chat-scroll').scrollTop = 0;
    updateMarker();
    if (animatePage) {
      const target = assistant ? (thread.hidden ? welcome : thread) : workspace;
      enter(target, direction * 16, 0, 240);
      target.querySelectorAll('.chat-task,.workspace-row,.case-card').forEach((element, index) => enter(element, 0, 8, 200, index * 40));
    }
    if (mobile.matches) setMenu(false, false);
    if (hadMobileMenu) {
      const title = assistant ? document.getElementById('chat-title') : workspace.querySelector('h1');
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
  }
  function updateRecent() {
    const region = document.getElementById('chat-recent');
    const list = document.getElementById('chat-recent-list');
    list.replaceChildren();
    region.hidden = !sessions.length;
    for (const session of sessions.slice(-3).reverse()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.openSession = session.id;
      button.textContent = session.title;
      button.title = session.title;
      list.append(button);
    }
  }
  function cancelReply() {
    clearTimeout(replyTimer);
    document.getElementById('chat-thinking')?.remove();
    busy = false;
    send.disabled = !input.value.trim();
  }
  function newConversation(clearHistory = false) {
    cancelReply();
    if (clearHistory) sessions = [];
    activeSession = null;
    thread.replaceChildren();
    input.value = '';
    send.disabled = true;
    updateRecent();
    selectPage('assistant', !clearHistory);
  }
  function appendBubble(message, animateBubble = true) {
    const element = document.createElement('div');
    element.className = `chat-bubble ${message.role}`;
    if (message.role === 'user') element.textContent = message.text;
    else {
      element.innerHTML = '<strong>Trợ lý VAB</strong><p>Trước khi tiếp tục, hãy đối chiếu thông tin và kiểm tra căn cứ liên quan.</p><ol><li>Kiểm tra thông tin định danh đang có.</li><li>Bổ sung dữ liệu còn thiếu hoặc chưa khớp.</li><li>Chuyển đầu mối có thẩm quyền khi cần xem xét.</li></ol><button class="source-chip" type="button">Quy trình xác minh khách hàng · v02 ↗</button><p class="sample-source-label">Căn cứ minh họa · Nội dung mẫu</p>';
      element.querySelector('button').dataset.openSource = documents[0];
    }
    thread.append(element);
    if (animateBubble) enter(element, 0, 12, 240);
    return element;
  }
  function openSession(id) {
    const session = sessions.find(item => String(item.id) === String(id));
    if (!session) return;
    cancelReply();
    activeSession = session;
    thread.replaceChildren();
    session.messages.forEach(message => appendBubble(message, false));
    selectPage('assistant');
  }
  function submitMessage(event) {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || busy) return;
    if (!activeSession) {
      activeSession = { id: ++sessionNumber, title: text.length > 56 ? text.slice(0,56) + '…' : text, time: new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' }).format(new Date()), messages: [] };
      sessions.push(activeSession);
    }
    const session = activeSession;
    const message = { role: 'user', text };
    session.messages.push(message);
    welcome.hidden = true;
    thread.hidden = false;
    appendBubble(message);
    input.value = '';
    busy = true;
    send.disabled = true;
    updateRecent();
    const thinking = document.createElement('p');
    thinking.id = 'chat-thinking';
    thinking.className = 'chat-thinking';
    thinking.setAttribute('role', 'status');
    thinking.textContent = 'Đang chuẩn bị hướng dẫn mẫu…';
    thread.append(thinking);
    input.focus();
    replyTimer = setTimeout(() => {
      thinking.remove();
      const reply = { role: 'assistant' };
      session.messages.push(reply);
      const answer = appendBubble(reply);
      busy = false;
      send.disabled = !input.value.trim();
      if (currentPage === 'assistant') answer.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'instant' : 'smooth' });
    }, 650);
  }
  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const pageButton = target.closest('[data-chat-page]');
    if (pageButton) selectPage(pageButton.dataset.chatPage);
    const task = target.closest('[data-chat-query]');
    if (task) { input.value = task.dataset.chatQuery; send.disabled = busy; input.focus(); }
    const sourceButton = target.closest('[data-open-source]');
    if (sourceButton) openSource(sourceButton.dataset.openSource);
    const sessionButton = target.closest('[data-open-session]');
    if (sessionButton) openSession(sessionButton.dataset.openSession);
    const close = target.closest('[data-close-drawer]');
    if (close) closeDrawer(close.closest('dialog'));
    const tab = target.closest('[data-source-tab]');
    if (tab) selectSourceTab(Number(tab.dataset.sourceTab));
  });
  document.addEventListener('input', event => {
    if (event.target.id === 'knowledge-query') renderDocumentRows(event.target.value);
  });
  accountButtons.forEach(button => button.addEventListener('click', () => openAccountMenu(button)));
  accountButtons.forEach(button => button.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    if (!accountOpen) openAccountMenu(button);
    document.getElementById(event.key === 'ArrowUp' ? 'chat-logout' : 'chat-settings').focus();
  }));
  document.getElementById('chat-settings').addEventListener('click', () => { closeAccountMenu(true); syncMotion(); openDrawer(settings); });
  document.getElementById('chat-logout').addEventListener('click', () => { closeAccountMenu(); window.dispatchEvent(new Event('vab:logout')); });
  document.addEventListener('pointerdown', event => {
    if (accountOpen && !accountMenu.contains(event.target) && !accountButtons.some(button => button.contains(event.target))) closeAccountMenu();
  });
  accountMenu.addEventListener('keydown', event => {
    const items = [...accountMenu.querySelectorAll('[role="menuitem"]')];
    const index = items.indexOf(document.activeElement);
    if (['ArrowDown','ArrowUp','Home','End'].includes(event.key)) {
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next].focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeAccountMenu(true);
    } else if (event.key === 'Tab') {
      event.preventDefault();
      closeAccountMenu();
      const controls = [...document.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href]')].filter(element => element.getClientRects().length && !element.closest('[inert]'));
      const anchorIndex = controls.indexOf(accountAnchor);
      const next = (anchorIndex + (event.shiftKey ? -1 : 1) + controls.length) % controls.length;
      controls[next]?.focus();
    }
  });
  document.getElementById('chat-new').addEventListener('click', () => { newConversation(); input.focus(); });
  document.getElementById('chat-form').addEventListener('submit', submitMessage);
  input.addEventListener('input', () => { send.disabled = busy || !input.value.trim(); });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (!busy && input.value.trim()) document.getElementById('chat-form').requestSubmit();
    }
  });
  motionCheckbox.addEventListener('change', () => window.dispatchEvent(new CustomEvent('vab:motion-preference', { detail: motionCheckbox.checked })));
  menuButton.addEventListener('click', () => setMenu(!menuOpen));
  backdrop.addEventListener('click', () => setMenu(false));
  document.getElementById('chat-menu-close').addEventListener('click', () => setMenu(false));
  document.getElementById('chat-collapse').addEventListener('click', event => {
    const collapsed = root.classList.toggle('sidebar-collapsed');
    event.currentTarget.setAttribute('aria-expanded', String(!collapsed));
    event.currentTarget.setAttribute('aria-label', collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng');
    event.currentTarget.firstElementChild.textContent = collapsed ? '⇥' : '⇤';
    requestAnimationFrame(updateMarker);
  });
  sidebar.addEventListener('keydown', event => {
    if (!mobile.matches || !menuOpen) return;
    if (event.key === 'Escape') { event.preventDefault(); setMenu(false); }
    if (event.key === 'Tab') {
      const controls = [...sidebar.querySelectorAll('button:not([disabled]),input,select,a[href]')].filter(element => element.getClientRects().length);
      if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1).focus(); }
      else if (!event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0].focus(); }
    }
  });
  for (const dialog of [settings, source]) {
    dialog.addEventListener('cancel', event => { event.preventDefault(); closeDrawer(dialog); });
    dialog.addEventListener('click', event => {
      const bounds = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) closeDrawer(dialog);
    });
  }
  document.querySelector('.source-tabs').addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const current = Number(document.activeElement.dataset.sourceTab || 0);
    selectSourceTab(event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - current, true);
  });
  mobile.addEventListener('change', () => { closeAccountMenu(); setMenu(false, false); syncMenu(); });
  window.addEventListener('resize', () => { closeAccountMenu(); updateMarker(); });
  document.addEventListener('scroll', event => { if (accountOpen && !accountMenu.contains(event.target)) closeAccountMenu(); }, true);
  window.addEventListener('vab:motion-change', syncMotion);
  window.addEventListener('vab:chat-reset', () => newConversation(true));
  window.addEventListener('vab:chat-enter', () => { root.classList.remove('is-leaving'); syncMenu(); selectPage('assistant'); });
  window.addEventListener('vab:chat-leave', () => { closeAccountMenu(); root.classList.add('is-leaving'); cancelReply(); setMenu(false, false); closeDrawersImmediately(); });
  window.addEventListener('vab:chat-exit', () => { closeAccountMenu(); root.classList.remove('is-leaving'); cancelReply(); setMenu(false, false); closeDrawersImmediately(); newConversation(true); });
  newConversation(true);
  syncMenu();
  syncMotion();
})();
