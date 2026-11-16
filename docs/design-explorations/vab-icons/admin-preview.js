(() => {
  'use strict';
  const root = document.getElementById('chat-screen');
  const workspace = document.getElementById('chat-workspace');
  const e = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const icon = '<svg viewBox="0 0 32 34" aria-hidden="true"><path d="M16 3 5 7v9c0 7 11 14 11 14s11-7 11-14V7Z"/><path d="m10 16 4 4 8-9"/></svg>';
  const tabs = [['overview','Tổng quan'],['organization','Tổ chức'],['users','Người dùng'],['delegations','Ủy quyền'],['policies','Tài liệu'],['groups','Nhóm giới hạn'],['simulator','Mô phỏng']];
  const orgs = [
    {id:'bank',name:'Hội sở',parent:null,description:'Điều phối các khối và đơn vị trong dữ liệu minh họa.'},
    {id:'ops',name:'Khối Vận hành',parent:'bank',description:'Hỗ trợ nghiệp vụ và quy trình vận hành.'},
    {id:'service',name:'Phòng Dịch vụ khách hàng',parent:'ops',description:'Tiếp nhận và phối hợp xử lý yêu cầu khách hàng.'},
    {id:'corp',name:'Khối Khách hàng doanh nghiệp',parent:'bank',description:'Nghiệp vụ khách hàng doanh nghiệp.'},
    {id:'it',name:'Khối Công nghệ thông tin',parent:'bank',description:'Quản trị kỹ thuật và nền tảng nội bộ.'},
    {id:'hr',name:'Phòng Nhân sự',parent:'bank',description:'Quản lý nguồn nhân lực và hồ sơ nhân sự.'},
    {id:'branch',name:'Chi nhánh mẫu',parent:'bank',description:'Đơn vị minh họa cho phân quyền theo chi nhánh.'}
  ];
  const clearances = ['Công khai','Nội bộ','Mật','Hạn chế'];
  const scopes = ['Đơn vị','Đơn vị và cấp dưới','Toàn ngân hàng'];
  const roles = ['Vận hành','Phê duyệt','Quản trị kỹ thuật','Kiểm toán'];
  const groupDefinitions = [
    {id:'hr',name:'Nhân sự',description:'Giới hạn truy cập các tài liệu hồ sơ và chính sách nhân sự.'},
    {id:'audit',name:'Kiểm toán',description:'Nhóm được phân công tiếp cận hồ sơ kiểm toán nội bộ.'},
    {id:'legal',name:'Pháp chế',description:'Giới hạn đối với hồ sơ pháp lý và ý kiến chuyên môn.'},
    {id:'board',name:'Hội đồng quản trị',description:'Tài liệu có phạm vi tiếp cận hạn chế theo nhóm.'}
  ];
  const initialUsers = [
    {id:'u1',name:'Nguyễn Minh An',email:'minhan@example.invalid',org:'ops',position:'Chuyên viên',clearance:1,scope:0,roles:['Vận hành'],groups:[]},
    {id:'u2',name:'Trần Thu Hà',email:'thuha@example.invalid',org:'ops',position:'Trưởng phòng',clearance:2,scope:1,roles:['Vận hành','Phê duyệt'],groups:[]},
    {id:'u3',name:'Lê Quang Huy',email:'quanghuy@example.invalid',org:'it',position:'Chuyên viên',clearance:2,scope:0,roles:['Quản trị kỹ thuật'],groups:[]},
    {id:'u4',name:'Phạm Ngọc Linh',email:'ngoclinh@example.invalid',org:'hr',position:'Trưởng phòng',clearance:3,scope:0,roles:['Vận hành'],groups:['hr']},
    {id:'u5',name:'Vũ Đức Nam',email:'ducnam@example.invalid',org:'corp',position:'Chuyên viên',clearance:1,scope:0,roles:['Vận hành'],groups:[]},
    {id:'u6',name:'Đỗ Mai Anh',email:'maianh@example.invalid',org:'bank',position:'Chuyên viên',clearance:3,scope:2,roles:['Kiểm toán'],groups:['audit']},
    {id:'u7',name:'Hoàng Gia Bảo',email:'giabao@example.invalid',org:'branch',position:'Chuyên viên',clearance:1,scope:0,roles:['Vận hành'],groups:[]},
    {id:'u8',name:'Bùi Thanh Thảo',email:'thanhthao@example.invalid',org:'service',position:'Chuyên viên',clearance:1,scope:0,roles:['Vận hành'],groups:[]}
  ];
  const initialDocs = [
    {id:'d1',title:'Quy trình xác minh khách hàng',org:'ops',clearance:1,scope:0,roles:['Vận hành'],groups:[]},
    {id:'d2',title:'Hướng dẫn hỗ trợ thẻ bị khóa',org:'service',clearance:1,scope:0,roles:['Vận hành'],groups:[]},
    {id:'d3',title:'Quy định đối chiếu thông tin',org:'ops',clearance:1,scope:2,roles:['Vận hành'],groups:[]},
    {id:'d4',title:'Hồ sơ nhân sự mẫu',org:'hr',clearance:3,scope:0,roles:['Vận hành'],groups:['hr']},
    {id:'d5',title:'Hướng dẫn kiểm toán nội bộ',org:'bank',clearance:2,scope:2,roles:['Kiểm toán'],groups:['audit']},
    {id:'d6',title:'Hướng dẫn tiếp nhận hồ sơ doanh nghiệp',org:'corp',clearance:1,scope:0,roles:['Vận hành'],groups:[]}
  ];
  const initialDelegations = [
    {id:'dg1',from:'u2',to:'u1',doc:'d1',start:'2026-10-29T08:00',end:'2026-11-05T17:00',reason:'Hỗ trợ đối chiếu hồ sơ trong thời gian bàn giao công việc.',status:'pending'},
    {id:'dg2',from:'u2',to:'u8',doc:'d2',start:'2026-10-29T08:00',end:'2026-11-06T17:00',reason:'Phối hợp giải quyết yêu cầu tại bộ phận dịch vụ khách hàng.',status:'pending'},
    {id:'dg3',from:'u2',to:'u1',doc:'d3',start:'2026-10-28T08:00',end:'2026-11-04T17:00',reason:'Thực hiện đối chiếu thông tin theo phân công.',status:'active'},
    {id:'dg4',from:'u2',to:'u7',doc:'d1',start:'2026-10-20T08:00',end:'2026-10-25T17:00',reason:'Hỗ trợ chi nhánh trong đợt rà soát trước.',status:'expired'}
  ];
  let users = structuredClone(initialUsers), docs = structuredClone(initialDocs), delegations = structuredClone(initialDelegations);
  let active = false, tab = 'overview', org = 'ops', userQuery = '', userOrg = '', policyQuery = '', policyLevel = '', delegationStatus = 'all';
  let simulatorUser = 'u1', simulatorDoc = 'd1', simulatorRan = false, pendingAdmin = false;
  let drawerContext = null, toastTimer, drawerEpoch = 0;
  const collapsedOrgs = new Set();
  const orgName = id => orgs.find(item => item.id === id)?.name || 'Chưa gán đơn vị';
  const user = id => users.find(item => item.id === id);
  const doc = id => docs.find(item => item.id === id);
  const initials = name => name.split(' ').slice(-2).map(word => word[0]).join('');
  const avatar = person => `<span class="admin-avatar" aria-hidden="true">${e(initials(person.name))}</span>`;
  const badge = (label, tone = '') => `<span class="admin-badge ${tone}">${e(label)}</span>`;
  const button = (label, action, id = '', style = '') => `<button type="button" class="admin-button ${style}" data-admin-action="${action}" data-id="${e(id)}">${e(label)}</button>`;
  const options = (items, selected) => items.map(item => `<option value="${e(item.id)}"${String(item.id) === String(selected) ? ' selected' : ''}>${e(item.name)}</option>`).join('');
  const selectField = (label, name, items, selected) => `<label class="admin-field"><span>${e(label)}</span><select name="${name}" required>${options(items,selected)}</select></label>`;
  const numberOptions = items => items.map((name,id) => ({id,name}));
  const checkGroup = (legend, name, items, selected) => `<fieldset><legend>${e(legend)}</legend><div class="admin-check-list">${items.map(item => `<label class="admin-check"><input type="checkbox" name="${name}" value="${e(item.id)}"${selected.includes(item.id) ? ' checked' : ''}><span>${e(item.name)}</span></label>`).join('')}</div></fieldset>`;
  const statusNames = {pending:'Chờ duyệt',active:'Đang hiệu lực',expired:'Hết hạn',revoked:'Đã thu hồi',rejected:'Đã từ chối'};
  const statusBadge = value => badge(statusNames[value], value === 'pending' ? 'warn' : value === 'active' ? 'good' : '');
  const formatDate = value => new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date(value + '+07:00'));
  const normalized = value => value.toLocaleLowerCase('vi-VN').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
  const reduced = () => document.documentElement.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  function motion(element, from, to, duration) {
    if (reduced()) return null;
    const animation = element.animate([from,to],{duration,easing:'cubic-bezier(.2,.8,.2,1)'});
    animation.finished.catch(() => {});
    return animation;
  }
  const drawer = document.createElement('dialog');
  drawer.id = 'admin-drawer';
  drawer.className = 'workspace-drawer admin-drawer admin-view';
  drawer.setAttribute('aria-labelledby','admin-drawer-title');
  document.body.append(drawer);
  const toast = document.createElement('div');
  toast.className = 'admin-toast'; toast.setAttribute('role','status'); toast.hidden = true;
  document.body.append(toast);
  function notify(text) {
    clearTimeout(toastTimer); toast.textContent = text; toast.hidden = false;
    toastTimer = setTimeout(() => { toast.hidden = true; },4500);
  }
  function hideDrawerImmediately() {
    drawerEpoch++; drawer.getAnimations().forEach(animation => animation.cancel());
    if (drawer.open) drawer.close();
    drawerContext = null;
  }
  async function closeDrawer() {
    const epoch = ++drawerEpoch;
    drawer.getAnimations().forEach(animation => animation.cancel());
    const animation = motion(drawer,{transform:'translateX(0)'},{transform:'translateX(100%)'},180);
    if (animation) await animation.finished.catch(() => {});
    if (epoch !== drawerEpoch) return;
    if (drawer.open) drawer.close();
    drawerContext = null;
  }
  function showDrawer(title, subtitle, body, context) {
    if (drawer.open) hideDrawerImmediately();
    drawerContext = context;
    drawer.innerHTML = `<header class="workspace-drawer-header"><div><h2 id="admin-drawer-title">${e(title)}</h2><p>${e(subtitle)}</p></div><button class="drawer-close" type="button" data-admin-close aria-label="Đóng khung chỉnh sửa">×</button></header><div class="workspace-drawer-body"><span class="admin-demo">Dữ liệu minh họa</span>${body}</div>`;
    drawer.showModal();
    motion(drawer,{transform:'translateX(100%)'},{transform:'translateX(0)'},320);
  }
  const formEnd = label => `<p class="admin-form-error" role="alert" id="admin-form-error"></p><div class="admin-actions"><button class="admin-button" type="button" data-admin-close>Hủy</button><button class="admin-button primary" type="submit">${e(label)}</button></div></form>`;
  function render() {
    if (!active) return;
    workspace.innerHTML = `<section class="admin-view" aria-label="Khu vực quản trị minh họa"><header class="admin-heading"><div><h1 id="admin-title" tabindex="-1">Quản trị hệ thống</h1><p>Quản lý tổ chức, người dùng và quyền truy cập nội bộ.</p></div><span class="admin-demo">Dữ liệu minh họa</span></header><nav class="admin-tabs" role="tablist" aria-label="Các mục quản trị">${tabs.map(([id,label]) => `<button type="button" role="tab" id="admin-tab-${id}" data-admin-tab="${id}" aria-selected="${tab === id}" tabindex="${tab === id ? 0 : -1}" aria-controls="admin-panel">${label}</button>`).join('')}</nav><div class="admin-panel" id="admin-panel" role="tabpanel" aria-labelledby="admin-tab-${tab}"></div></section>`;
    const panel = document.getElementById('admin-panel');
    ({overview:renderOverview,organization:renderOrganization,users:renderUsers,delegations:renderDelegations,policies:renderPolicies,groups:renderGroups,simulator:renderSimulator})[tab](panel);
  }
  function selectTab(next, focus = false) {
    hideDrawerImmediately(); tab = next; render();
    const selected = document.getElementById(`admin-tab-${next}`);
    if (focus) { selected.focus({preventScroll:true}); selected.scrollIntoView({block:'nearest',inline:'nearest'}); }
    const panel = document.getElementById('admin-panel');
    motion(panel,{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'},200);
  }
  function renderOverview(panel) {
    const pending = delegations.filter(item => item.status === 'pending');
    const activeDelegations = delegations.filter(item => item.status === 'active');
    const restricted = docs.filter(item => item.groups.length);
    panel.innerHTML = `<div class="admin-metrics">${[
      ['Người dùng',users.length,'Đã gán đơn vị và vai trò'],['Đơn vị tổ chức',orgs.length,'Trong cơ cấu minh họa'],['Tài liệu',docs.length,`${restricted.length} tài liệu giới hạn theo nhóm`],['Ủy quyền chờ duyệt',pending.length,`${activeDelegations.length} đang hiệu lực`]
    ].map(([label,value,detail]) => `<div class="admin-metric"><span>${label}</span><strong>${value}</strong><small>${detail}</small></div>`).join('')}</div><div class="admin-grid"><section class="admin-surface"><header class="admin-surface-head"><div><h2>Cần xem xét</h2><p>Ủy quyền đang chờ quyết định của quản trị viên.</p></div>${badge(`${pending.length} yêu cầu`,pending.length?'warn':'')}</header>${pending.length ? pending.map(item => `<div class="admin-queue">${avatar(user(item.to))}<div><strong>${e(user(item.to).name)}</strong><p>${e(doc(item.doc).title)}</p><p>Đến ${formatDate(item.end)}</p></div>${button('Xem yêu cầu','delegation-detail',item.id)}</div>`).join('') : '<div class="admin-empty"><strong>Đã xử lý hết yêu cầu</strong>Yêu cầu mới sẽ xuất hiện tại đây.</div>'}</section><section class="admin-surface"><header class="admin-surface-head"><h2>Phạm vi quản lý</h2></header><dl class="admin-facts"><div><dt>Nhóm giới hạn</dt><dd>${groupDefinitions.length} nhóm</dd></div><div><dt>Vai trò chức năng</dt><dd>${roles.length} vai trò mẫu</dd></div><div><dt>Ủy quyền đang hiệu lực</dt><dd>${activeDelegations.length}</dd></div><div><dt>Kiểm tra quyền</dt><dd><button class="admin-link" data-admin-go="simulator" type="button">Mở mô phỏng</button></dd></div></dl></section></div><p class="admin-note">Bản xem thử chỉ dùng dữ liệu minh họa. Các thay đổi được giữ trong phiên xem này và không tác động đến tài khoản hay quyền truy cập thật.</p>`;
  }
  function renderOrganization(panel) {
    function branch(item) {
      const children = orgs.filter(child => child.parent === item.id);
      return `<div><div class="admin-tree-row">${children.length ? `<button class="admin-tree-toggle" type="button" data-admin-tree="${item.id}" aria-expanded="${!collapsedOrgs.has(item.id)}" aria-label="${collapsedOrgs.has(item.id)?'Mở rộng':'Thu gọn'} ${e(item.name)}">${collapsedOrgs.has(item.id)?'›':'⌄'}</button>` : '<span style="width:28px;flex-shrink:0"></span>'}<button class="admin-tree-label" type="button" data-admin-org="${item.id}" aria-current="${item.id === org}">${e(item.name)}</button></div>${children.length ? `<div class="admin-tree-children"${collapsedOrgs.has(item.id)?' hidden':''}>${children.map(branch).join('')}</div>` : ''}</div>`;
    }
    const selected = orgs.find(item => item.id === org);
    const people = users.filter(item => item.org === org);
    panel.innerHTML = `<div class="admin-subhead"><div><h2>Cơ cấu tổ chức</h2><p>Chọn một đơn vị để xem thông tin và nhân sự được gán.</p></div>${badge(`${orgs.length} đơn vị`)}</div><div class="admin-org-grid"><section class="admin-surface admin-tree" aria-label="Cây đơn vị">${branch(orgs[0])}</section><section class="admin-surface admin-org-detail"><h2>${e(selected.name)}</h2><p>${e(selected.description)}</p><dl class="admin-facts"><div><dt>Đơn vị cấp trên</dt><dd>${selected.parent ? e(orgName(selected.parent)):'Không có'}</dd></div><div><dt>Nhân sự được gán</dt><dd>${people.length} người</dd></div></dl><h3>Nhân sự trong đơn vị</h3>${people.length ? people.map(person => `<div class="admin-mini-person">${avatar(person)}<div><strong>${e(person.name)}</strong><small>${e(person.position)}</small></div></div>`).join('') : '<p class="admin-empty">Chưa có nhân sự mẫu trong đơn vị này.</p>'}</section></div>`;
  }
  function renderUsers(panel) {
    panel.innerHTML = `<div class="admin-subhead"><div><h2>Người dùng & phân quyền</h2><p>Đơn vị, vai trò và phạm vi truy cập của từng người.</p></div></div><div class="admin-toolbar"><label class="admin-field admin-search"><span>Tìm người dùng</span><input id="admin-user-query" type="search" placeholder="Tên, email hoặc chức danh" value="${e(userQuery)}"></label><label class="admin-field admin-filter"><span>Đơn vị</span><select id="admin-user-org"><option value="">Tất cả đơn vị</option>${options(orgs,userOrg)}</select></label><span class="admin-count" id="admin-user-count"></span></div><div class="admin-table-wrap" role="region" aria-label="Bảng người dùng" tabindex="0"><table class="admin-table"><thead><tr><th scope="col">Người dùng</th><th scope="col">Đơn vị / chức danh</th><th scope="col">Vai trò</th><th scope="col">Độ mật / phạm vi</th><th scope="col">Thao tác</th></tr></thead><tbody id="admin-user-rows"></tbody></table></div>`;
    renderUserRows();
  }
  function renderUserRows() {
    const filtered = users.filter(person => (!userOrg || person.org === userOrg) && normalized(`${person.name} ${person.email} ${person.position}`).includes(normalized(userQuery)));
    document.getElementById('admin-user-count').textContent = `${filtered.length} / ${users.length} người dùng`;
    document.getElementById('admin-user-rows').innerHTML = filtered.length ? filtered.map(person => `<tr><td><div class="admin-person">${avatar(person)}<div><strong>${e(person.name)}</strong><small>${e(person.email)}</small></div></div></td><td><strong>${e(orgName(person.org))}</strong><small>${e(person.position)}</small></td><td><div class="admin-tags">${person.roles.map(role => badge(role)).join('') || 'Chưa gán vai trò'}</div></td><td>${badge(clearances[person.clearance],person.clearance>=2?'warn':'')}<small>${scopes[person.scope]}</small></td><td><button class="admin-link" type="button" data-admin-action="edit-user" data-id="${person.id}" aria-label="Chỉnh quyền cho ${e(person.name)}">Chỉnh quyền</button></td></tr>`).join('') : '<tr><td colspan="5"><div class="admin-empty"><strong>Không tìm thấy người dùng</strong>Thử tên khác hoặc chọn tất cả đơn vị.</div></td></tr>';
  }
  function editUser(id) {
    const person = user(id);
    showDrawer('Chỉnh quyền người dùng',person.name,`<form class="admin-form" data-admin-form="user"><div class="admin-change-summary">${e(person.email)}<br>Quyền đọc tài liệu còn phụ thuộc vào chính sách và nhóm giới hạn.</div>${selectField('Đơn vị','org',orgs,person.org)}${selectField('Chức danh','position',['Chuyên viên','Trưởng phòng','Giám đốc khối'].map(name=>({id:name,name})),person.position)}<div class="admin-form-grid">${selectField('Mức độ mật','clearance',numberOptions(clearances),person.clearance)}${selectField('Phạm vi truy cập','scope',numberOptions(scopes),person.scope)}</div>${checkGroup('Vai trò chức năng','roles',roles.map(name=>({id:name,name})),person.roles)}${checkGroup('Nhóm giới hạn','groups',groupDefinitions,person.groups)}<p class="admin-note">Vai trò quản trị kỹ thuật không tự cấp quyền đọc tài liệu nghiệp vụ.</p>${formEnd('Lưu thay đổi mẫu')}`,{type:'user',id});
  }
  function renderDelegations(panel) {
    const filtered = delegationStatus === 'all' ? delegations : delegations.filter(item => delegationStatus === 'ended' ? ['expired','revoked','rejected'].includes(item.status) : item.status === delegationStatus);
    panel.innerHTML = `<div class="admin-subhead"><div><h2>Ủy quyền tạm thời</h2><p>Xem phạm vi, thời hạn và quyết định phê duyệt.</p></div>${button('Tạo ủy quyền mẫu','new-delegation','','primary')}</div><div class="admin-segments" role="group" aria-label="Lọc trạng thái ủy quyền">${[['all','Tất cả'],['pending','Chờ duyệt'],['active','Đang hiệu lực'],['ended','Đã kết thúc']].map(([id,label]) => `<button type="button" data-admin-status="${id}" aria-pressed="${delegationStatus === id}">${label}</button>`).join('')}</div><div class="admin-table-wrap" role="region" aria-label="Bảng ủy quyền" tabindex="0"><table class="admin-table"><thead><tr><th scope="col">Người ủy quyền / nhận quyền</th><th scope="col">Phạm vi tài liệu</th><th scope="col">Thời hạn</th><th scope="col">Trạng thái</th><th scope="col">Thao tác</th></tr></thead><tbody>${filtered.map(item => `<tr><td><strong>${e(user(item.from).name)}</strong><small>Nhận: ${e(user(item.to).name)}</small></td><td>${e(doc(item.doc).title)}</td><td>${formatDate(item.start)}<small>đến ${formatDate(item.end)}</small></td><td>${statusBadge(item.status)}</td><td>${button('Xem chi tiết','delegation-detail',item.id)}</td></tr>`).join('') || '<tr><td colspan="5"><div class="admin-empty">Không có ủy quyền ở trạng thái này.</div></td></tr>'}</tbody></table></div>`;
  }
  function delegationDetail(id) {
    const item = delegations.find(entry => entry.id === id);
    const facts = [['Người ủy quyền',user(item.from).name],['Người nhận',user(item.to).name],['Tài liệu',doc(item.doc).title],['Bắt đầu',formatDate(item.start)],['Kết thúc',formatDate(item.end)]];
    const decisions = item.status === 'pending' ? `${button('Từ chối','decide-rejected',id,'danger')}${button('Duyệt yêu cầu','decide-active',id,'primary')}` : item.status === 'active' ? button('Thu hồi quyền','decide-revoked',id,'danger') : '';
    showDrawer('Chi tiết ủy quyền',`${user(item.to).name} · ${statusNames[item.status]}`,`${statusBadge(item.status)}<dl class="admin-facts">${facts.map(([label,value])=>`<div><dt>${label}</dt><dd>${e(value)}</dd></div>`).join('')}</dl><div class="admin-change-summary"><strong>Lý do ủy quyền</strong><br>${e(item.reason)}</div>${item.decisionReason ? `<p class="admin-note">Ghi chú quyết định: ${e(item.decisionReason)}</p>`:''}<div class="admin-actions"><button class="admin-button" type="button" data-admin-close>Đóng</button>${decisions}</div>`,{type:'delegation',id});
  }
  function decideDelegation(id,status) {
    const item = delegations.find(entry=>entry.id===id);
    const labels = {active:'Duyệt ủy quyền',rejected:'Từ chối ủy quyền',revoked:'Thu hồi ủy quyền'};
    showDrawer(labels[status],user(item.to).name,`<form class="admin-form" data-admin-form="decision"><div class="admin-change-summary">${e(doc(item.doc).title)}<br>${formatDate(item.start)} đến ${formatDate(item.end)}<br>Trạng thái sau xác nhận: <strong>${statusNames[status]}</strong></div><label class="admin-field"><span>Ghi chú quyết định${status==='active'?' (không bắt buộc)':''}</span><textarea name="reason" ${status==='active'?'':'required'} maxlength="500" placeholder="Nêu lý do để người liên quan hiểu quyết định"></textarea></label>${formEnd(labels[status]+' mẫu')}`,{type:'decision',id,status});
  }
  function newDelegation() {
    showDrawer('Tạo ủy quyền','Xác định người nhận, tài liệu và thời hạn.',`<form class="admin-form" data-admin-form="new-delegation">${selectField('Người ủy quyền','from',users.map(person=>({id:person.id,name:person.name})),'u2')}${selectField('Người nhận quyền','to',users.map(person=>({id:person.id,name:person.name})),'u1')}${selectField('Tài liệu được ủy quyền','doc',docs.map(item=>({id:item.id,name:item.title})),'d1')}<div class="admin-form-grid"><label class="admin-field"><span>Bắt đầu (giờ Việt Nam)</span><input name="start" type="datetime-local" value="2026-10-29T08:00" required></label><label class="admin-field"><span>Kết thúc (giờ Việt Nam)</span><input name="end" type="datetime-local" value="2026-11-05T17:00" required></label></div><label class="admin-field"><span>Lý do ủy quyền</span><textarea name="reason" required maxlength="500" placeholder="Công việc cần hỗ trợ và lý do ủy quyền"></textarea></label><p class="admin-note">Yêu cầu mẫu được tạo ở trạng thái chờ duyệt. Ủy quyền không bỏ qua yêu cầu thành viên của nhóm giới hạn.</p>${formEnd('Tạo yêu cầu mẫu')}`,{type:'new-delegation'});
  }
  function renderPolicies(panel) {
    panel.innerHTML = `<div class="admin-subhead"><div><h2>Chính sách tài liệu</h2><p>Kiểm soát độ mật, phạm vi đơn vị và nhóm được tiếp cận.</p></div></div><div class="admin-toolbar"><label class="admin-field admin-search"><span>Tìm tài liệu</span><input id="admin-policy-query" type="search" value="${e(policyQuery)}" placeholder="Tên tài liệu hoặc đơn vị chủ quản"></label><label class="admin-field admin-filter"><span>Mức độ mật</span><select id="admin-policy-level"><option value="">Tất cả mức độ</option>${options(numberOptions(clearances),policyLevel)}</select></label><span id="admin-policy-count" class="admin-count"></span></div><div class="admin-table-wrap" role="region" aria-label="Bảng chính sách tài liệu" tabindex="0"><table class="admin-table"><thead><tr><th scope="col">Tài liệu</th><th scope="col">Đơn vị chủ quản</th><th scope="col">Độ mật</th><th scope="col">Nhóm giới hạn</th><th scope="col">Thao tác</th></tr></thead><tbody id="admin-policy-rows"></tbody></table></div>`;
    renderPolicyRows();
  }
  function renderPolicyRows() {
    const filtered = docs.filter(item=>(policyLevel === '' || item.clearance===Number(policyLevel)) && normalized(`${item.title} ${orgName(item.org)}`).includes(normalized(policyQuery)));
    document.getElementById('admin-policy-count').textContent = `${filtered.length} / ${docs.length} tài liệu`;
    document.getElementById('admin-policy-rows').innerHTML = filtered.map(item=>`<tr><td><strong>${e(item.title)}</strong><small>${scopes[item.scope]}</small></td><td>${e(orgName(item.org))}</td><td>${badge(clearances[item.clearance],item.clearance>=2?'warn':'')}</td><td>${item.groups.length ? item.groups.map(id=>badge(groupDefinitions.find(group=>group.id===id).name)).join(' ') : '<small>Không giới hạn theo nhóm</small>'}</td><td><button type="button" class="admin-link" data-admin-action="edit-policy" data-id="${item.id}" aria-label="Chỉnh chính sách ${e(item.title)}">Chỉnh chính sách</button></td></tr>`).join('') || '<tr><td colspan="5"><div class="admin-empty">Không tìm thấy tài liệu. Thử từ khóa hoặc mức độ mật khác.</div></td></tr>';
  }
  function editPolicy(id) {
    const item = doc(id);
    showDrawer('Chính sách truy cập',item.title,`<form class="admin-form" data-admin-form="policy">${selectField('Đơn vị chủ quản','org',orgs,item.org)}<div class="admin-form-grid">${selectField('Độ mật tối thiểu','clearance',numberOptions(clearances),item.clearance)}${selectField('Phạm vi tài liệu','scope',numberOptions(scopes),item.scope)}</div>${checkGroup('Vai trò được phép','roles',roles.map(name=>({id:name,name})),item.roles)}${checkGroup('Nhóm giới hạn bắt buộc','groups',groupDefinitions,item.groups)}<p class="admin-note">Nếu chọn nhiều nhóm giới hạn, bản mô phỏng yêu cầu người dùng thuộc tất cả các nhóm đã chọn. Quyền quản trị không thay thế điều kiện này.</p>${formEnd('Lưu chính sách mẫu')}`,{type:'policy',id});
  }
  function renderGroups(panel) {
    panel.innerHTML = `<div class="admin-subhead"><div><h2>Nhóm giới hạn</h2><p>Quản lý thành viên có thể tiếp cận tài liệu thuộc từng nhóm.</p></div>${badge(`${groupDefinitions.length} nhóm`)}</div><div class="admin-group-grid">${groupDefinitions.map(group=>`<section class="admin-surface admin-group"><h3>${e(group.name)}</h3><p>${e(group.description)}</p><div class="admin-group-foot"><span>${users.filter(person=>person.groups.includes(group.id)).length} thành viên</span>${button('Quản lý thành viên','edit-group',group.id)}</div></section>`).join('')}</div><p class="admin-note">Thành viên nhóm vẫn cần đáp ứng các điều kiện khác của chính sách tài liệu. Nhóm không phải là quyền đọc mọi tài liệu.</p>`;
  }
  function editGroup(id) {
    const group = groupDefinitions.find(item=>item.id===id);
    showDrawer('Thành viên nhóm',group.name,`<form class="admin-form" data-admin-form="group"><p class="admin-change-summary">${e(group.description)}</p>${checkGroup('Người dùng trong nhóm','members',users.map(person=>({id:person.id,name:person.name+' — '+orgName(person.org)})),users.filter(person=>person.groups.includes(id)).map(person=>person.id))}${formEnd('Lưu thành viên mẫu')}`,{type:'group',id});
  }
  function isDescendant(child,parent) {
    let current = orgs.find(item=>item.id===child);
    while (current) { if (current.id===parent) return true; current=orgs.find(item=>item.id===current.parent); }
    return false;
  }
  function simulationSteps(person,item) {
    const allowedOrg = item.scope===2 || person.scope===2 || person.org===item.org || (person.scope===1 && isDescendant(item.org,person.org));
    return [
      {name:'Mức độ mật',pass:person.clearance>=item.clearance,detail:`Người dùng: ${clearances[person.clearance]}. Tài liệu yêu cầu: ${clearances[item.clearance]}.`},
      {name:'Phạm vi đơn vị',pass:allowedOrg,detail:`${orgName(person.org)} / tài liệu thuộc ${orgName(item.org)}.`},
      {name:'Vai trò chức năng',pass:item.roles.some(role=>person.roles.includes(role)),detail:`Vai trò được phép: ${item.roles.join(', ') || 'Chưa cấu hình'}.`},
      {name:'Nhóm giới hạn',pass:item.groups.every(id=>person.groups.includes(id)),detail:item.groups.length ? 'Yêu cầu thành viên: '+item.groups.map(id=>groupDefinitions.find(group=>group.id===id).name).join(', ')+'.' : 'Tài liệu không yêu cầu nhóm giới hạn.'}
    ];
  }
  function renderSimulator(panel) {
    panel.innerHTML = `<div class="admin-subhead"><div><h2>Mô phỏng truy cập</h2><p>Thử một người dùng với một chính sách tài liệu mẫu.</p></div></div><div class="admin-simulator"><form class="admin-surface admin-simulator-form" id="admin-simulator-form">${selectField('Người dùng','user',users.map(person=>({id:person.id,name:person.name})),simulatorUser)}${selectField('Tài liệu','document',docs.map(item=>({id:item.id,name:item.title})),simulatorDoc)}<button class="admin-button primary" type="submit">Kiểm tra truy cập</button><p class="admin-note">Kết quả minh họa dựa trên bốn điều kiện hiển thị bên cạnh. Chưa nối bộ máy phân quyền thật hoặc đánh giá quyền ủy quyền.</p></form><section class="admin-surface admin-simulator-result" id="admin-simulator-result" aria-live="polite"></section></div>`;
    renderSimulationResult();
  }
  function renderSimulationResult() {
    const result = document.getElementById('admin-simulator-result');
    if (!simulatorRan) { result.innerHTML = `<div class="admin-result-empty">${icon}<h3>Kiểm tra trước khi cấp quyền</h3><p>Chọn người dùng và tài liệu để xem những điều kiện đáp ứng hoặc còn thiếu.</p></div>`; return; }
    const person = user(simulatorUser), item = doc(simulatorDoc), steps = simulationSteps(person,item);
    const allowed = steps.every(step=>step.pass);
    result.innerHTML = `<header class="admin-verdict ${allowed?'':'denied'}"><span aria-hidden="true">${allowed?'✓':'×'}</span><div><h3>${allowed?'Được phép truy cập':'Chưa được phép truy cập'}</h3><p>${e(person.name)} · Kết quả minh họa</p></div></header><ol class="admin-steps">${steps.map(step=>`<li class="${step.pass?'':'failed'}"><span aria-hidden="true">${step.pass?'✓':'×'}</span><div><strong>${step.pass?'Đáp ứng':'Chưa đáp ứng'}: ${step.name}</strong><small>${e(step.detail)}</small></div></li>`).join('')}</ol>`;
    motion(result,{opacity:0},{opacity:1},200);
  }
  function refreshAfterSave(message) {
    // Refresh only after closing the native dialog so focus returns to a live opener.
    const context = drawerContext;
    closeDrawer().then(() => {
      if (!active || drawer.open) return;
      render();
      const action = {user:'edit-user',policy:'edit-policy',group:'edit-group',decision:'delegation-detail'}[context?.type];
      const opener = action ? workspace.querySelector(`[data-admin-action="${action}"][data-id="${context.id}"]`) : null;
      (opener || document.getElementById(`admin-tab-${tab}`))?.focus({preventScroll:true});
      notify(message+' · Dữ liệu mẫu');
    });
  }
  function saveForm(form) {
    const data = new FormData(form), context = drawerContext;
    const error = form.querySelector('#admin-form-error');
    if (!context) return;
    if (context.type==='user' || context.type==='policy') {
      const target = context.type==='user' ? user(context.id) : doc(context.id);
      const selectedRoles = data.getAll('roles');
      if (!selectedRoles.length) { error.textContent='Chọn ít nhất một vai trò chức năng.'; return; }
      Object.assign(target,{org:data.get('org'),clearance:Number(data.get('clearance')),scope:Number(data.get('scope')),roles:selectedRoles,groups:data.getAll('groups')});
      if (context.type==='user') target.position=data.get('position');
      refreshAfterSave(context.type==='user'?'Đã cập nhật quyền người dùng':'Đã lưu chính sách tài liệu');
    } else if (context.type==='group') {
      const members = data.getAll('members');
      users.forEach(person=>{ person.groups=person.groups.filter(id=>id!==context.id); if(members.includes(person.id)) person.groups.push(context.id); });
      refreshAfterSave('Đã cập nhật thành viên nhóm');
    } else if (context.type==='decision') {
      if (context.status!=='active' && !String(data.get('reason')).trim()) { error.textContent='Nhập lý do cho quyết định này.'; return; }
      const item = delegations.find(entry=>entry.id===context.id);
      item.status=context.status; item.decisionReason=String(data.get('reason')).trim();
      refreshAfterSave('Đã cập nhật trạng thái ủy quyền');
    } else if (context.type==='new-delegation') {
      if (data.get('from')===data.get('to')) { error.textContent='Người nhận cần khác người ủy quyền.'; return; }
      if (data.get('end')<=data.get('start')) { error.textContent='Thời điểm kết thúc phải sau thời điểm bắt đầu.'; return; }
      if (!String(data.get('reason')).trim()) { error.textContent='Nhập lý do ủy quyền.'; return; }
      delegations.unshift({id:'dg'+Date.now(),from:data.get('from'),to:data.get('to'),doc:data.get('doc'),start:data.get('start'),end:data.get('end'),reason:String(data.get('reason')).trim(),status:'pending'});
      delegationStatus='all'; refreshAfterSave('Đã tạo yêu cầu chờ duyệt');
    }
  }
  document.addEventListener('click',event=>{
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const nextTab = target.closest('[data-admin-tab]'); if(nextTab) selectTab(nextTab.dataset.adminTab,true);
    const go = target.closest('[data-admin-go]'); if(go) selectTab(go.dataset.adminGo,true);
    const orgButton = target.closest('[data-admin-org]'); if(orgButton) { org=orgButton.dataset.adminOrg; render(); workspace.querySelector(`[data-admin-org="${org}"]`)?.focus({preventScroll:true}); }
    const tree = target.closest('[data-admin-tree]'); if(tree) { const id=tree.dataset.adminTree; collapsedOrgs.has(id)?collapsedOrgs.delete(id):collapsedOrgs.add(id); render(); workspace.querySelector(`[data-admin-tree="${id}"]`)?.focus({preventScroll:true}); }
    const status = target.closest('[data-admin-status]'); if(status) { delegationStatus=status.dataset.adminStatus; render(); workspace.querySelector(`[data-admin-status="${delegationStatus}"]`)?.focus({preventScroll:true}); }
    const action = target.closest('[data-admin-action]');
    if(action) {
      const {adminAction:name,id}=action.dataset;
      if(name==='edit-user') editUser(id);
      if(name==='edit-policy') editPolicy(id);
      if(name==='edit-group') editGroup(id);
      if(name==='new-delegation') newDelegation();
      if(name==='delegation-detail') delegationDetail(id);
      if(name.startsWith('decide-')) decideDelegation(id,name.slice(7));
    }
    if(target.closest('[data-admin-close]')) closeDrawer();
  });
  document.addEventListener('input',event=>{
    if(event.target.id==='admin-user-query') {userQuery=event.target.value;renderUserRows();}
    if(event.target.id==='admin-policy-query') {policyQuery=event.target.value;renderPolicyRows();}
  });
  document.addEventListener('change',event=>{
    if(event.target.id==='admin-user-org') {userOrg=event.target.value;renderUserRows();}
    if(event.target.id==='admin-policy-level') {policyLevel=event.target.value;renderPolicyRows();}
    if(event.target.closest('#admin-simulator-form')) {
      const form=event.target.closest('form');simulatorUser=form.elements.user.value;simulatorDoc=form.elements.document.value;simulatorRan=false;renderSimulationResult();
    }
  });
  document.addEventListener('submit',event=>{
    if(event.target.matches('[data-admin-form]')) {event.preventDefault();saveForm(event.target);}
    if(event.target.id==='admin-simulator-form') {event.preventDefault();simulatorRan=true;renderSimulationResult();}
  });
  workspace.addEventListener('keydown',event=>{
    const target=event.target.closest('[data-admin-tab]');
    if(!target || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault(); const index=tabs.findIndex(([id])=>id===tab);
    const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
    selectTab(tabs[next][0],true);
  });
  drawer.addEventListener('cancel',event=>{event.preventDefault();closeDrawer();});
  drawer.addEventListener('click',event=>{
    const box=drawer.getBoundingClientRect();
    if(event.target===drawer && (event.clientX<box.left || event.clientX>box.right || event.clientY<box.top || event.clientY>box.bottom)) closeDrawer();
  });
  window.addEventListener('vab:workspace-change',event=>{
    active=event.detail.page==='admin'; root.classList.toggle('admin-open',active);
    hideDrawerImmediately(); if(active) render();
  });
  window.addEventListener('vab:chat-leave',()=>{hideDrawerImmediately();clearTimeout(toastTimer);toast.hidden=true;});
  window.addEventListener('vab:chat-exit',()=>{
    hideDrawerImmediately(); active=false;root.classList.remove('admin-open');
    users=structuredClone(initialUsers);docs=structuredClone(initialDocs);delegations=structuredClone(initialDelegations);
    tab='overview';userQuery='';userOrg='';policyQuery='';policyLevel='';delegationStatus='all';simulatorRan=false;
    clearTimeout(toastTimer);toast.hidden=true;
  });
  window.addEventListener('vab:motion-change',()=>{if(reduced()) drawer.getAnimations().forEach(animation=>animation.finish());});
  document.getElementById('try-admin')?.addEventListener('click',()=>{
    if(root.hidden) {pendingAdmin=true;document.getElementById('try-transition').click();}
    else document.querySelector('[data-chat-page="admin"]').click();
  });
  window.addEventListener('vab:chat-enter',()=>{
    if(pendingAdmin || location.hash==='#admin') {pendingAdmin=false;document.querySelector('[data-chat-page="admin"]').click();document.getElementById('admin-title').focus({preventScroll:true});}
  });
})();
