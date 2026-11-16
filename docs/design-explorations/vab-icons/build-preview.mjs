import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const labels = ['Trợ lý VAB', 'Tra cứu quy trình', 'Tóm tắt tài liệu', 'Phân tích tình huống', 'So sánh văn bản'];
const names = ['assistant', 'procedure', 'summary', 'case-analysis', 'compare'];
const variants = [
  {
    id: 'a', name: 'V-Line', tagline: 'Chính xác · gọn · rõ ở cỡ nhỏ',
    note: 'Nét hình học, góc cắt nhẹ và chi tiết V làm điểm nhận diện.',
    use: 'Phương án đã chọn cho VAB AI.',
    icons: [
      '<path d="M5 8h7l4 9 4-9h7l-11 19Z"/><path class="accent" d="m5 8 11 19M20 8h7l-5 9"/>',
      '<path d="M6 27V5h13l5 5v5M19 5v6h5M10 12h5M10 17h5M10 22h3"/><path class="accent" d="m19 22 3 3 6-8"/>',
      '<path d="M6 27V5h14l5 5v17ZM20 5v6h5M10 14h11M10 18h8"/><path class="accent" d="m11 22 3 3 7-5"/>',
      '<path d="M5 7h7v6H5ZM20 7h7v6h-7ZM12 22h8v6h-8ZM8.5 13v5h15v-5M16 18v4"/><path class="accent" d="m13.5 8.5 2.5 5 2.5-5"/>',
      '<path d="M3 24V5h10l3 3M19 8V5h7l3 3v19H19M7 11h5M7 15h5M23 12h2M23 16h2"/><path class="accent" d="m11 23 5 5 5-5M16 17v11"/>'
    ]
  },
  {
    id: 'b', name: 'V-Soft', tagline: 'Thân thiện · nhẹ · dễ tiếp cận',
    note: 'Hình bo mềm, nền hai tông và dấu V được đặt trong chi tiết chính.',
    use: 'Phù hợp khu vực chào và các tác vụ được gợi ý.',
    icons: [
      '<rect class="wash" x="2" y="2" width="28" height="28" rx="10"/><path d="m8 11 8 14 8-14" stroke-width="3.5"/><path class="accent" d="m16 18 4-7h4" stroke-width="3.5"/>',
      '<rect class="wash" x="4" y="3" width="21" height="26" rx="5"/><path d="M16 5H9a3 3 0 0 0-3 3v16a3 3 0 0 0 3 3h8M11 11h7M11 16h5M11 21h3"/><circle class="paper" cx="23" cy="22" r="7"/><path class="accent" d="m19.5 21.5 2.5 3 4.5-5.5"/>',
      '<rect class="wash" x="4" y="3" width="24" height="26" rx="6"/><path d="M10 10h12M10 15h9M10 20h4"/><path class="accent" d="m19 21 2 3 4-6"/>',
      '<path class="wash" d="M3 10a6 6 0 0 1 6-6h14a6 6 0 0 1 6 6v9a6 6 0 0 1-6 6h-8l-7 4v-5a6 6 0 0 1-5-5Z"/><circle cx="9" cy="12" r="2"/><circle cx="23" cy="12" r="2"/><path d="M11 12h3M18 12h3M16 15v5"/><path class="accent" d="m13 18 3 4 3-4"/>',
      '<rect class="wash" x="2" y="5" width="12" height="22" rx="4"/><rect class="wash" x="18" y="5" width="12" height="22" rx="4"/><path d="M6 11h4M6 16h3M22 11h4M22 16h3"/><path class="accent" d="m11 23 5 5 5-5M16 18v10"/>'
    ]
  },
  {
    id: 'c', name: 'V-Fold', tagline: 'Đậm nét · có cấu trúc · dễ nhận diện',
    note: 'Mảng đặc và các nếp gấp tạo hình V; ưu tiên cỡ vừa và lớn.',
    use: 'Phù hợp biểu tượng trợ lý và điểm nhấn nhận diện.',
    icons: [
      '<path class="solid" d="M3 6h9l9 16-5 9Z"/><path class="accent-fill" d="M21 6h8L16 31l-4-8Z"/><path class="fold" d="m16 15 5 7-5 9-4-8Z"/>',
      '<path class="solid" d="M5 3h15l6 6v9l-7 12H5Z"/><path class="accent-fill" d="M20 3v7h6ZM16 19h5l3 5 5-9h3L24 30Z"/><path class="light" d="M9 11h7M9 16h8M9 21h4"/>',
      '<path class="solid" d="M5 3h15l7 7v19H5Z"/><path class="accent-fill" d="M20 3v8h7M14 20h5l2 4 6-10v8l-6 10Z"/><path class="light" d="M9 10h6M9 15h10M9 20h3"/>',
      '<path class="solid" d="M3 4h10v9H3ZM19 4h10v9H19ZM11 22h10v8H11Z"/><path class="accent" d="m8 15 8 7 8-7" stroke-width="3"/><path class="fold" d="M13 7h6v3h-6Z"/>',
      '<path class="solid" d="M2 4h12v19H2ZM18 4h12v19H18Z"/><path class="light" d="M6 10h4M6 15h4M22 10h4M22 15h4"/><path class="accent-fill" d="M8 22h6l2 4 2-4h6l-8 10Z"/>'
    ]
  }
];

function svg(v, i, decorative = false) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 34" fill="none" stroke="var(--icon-ink, #102d5c)" stroke-width="1.65" stroke-linecap="${v.id === 'a' ? 'square' : 'round'}" stroke-linejoin="${v.id === 'a' ? 'miter' : 'round'}" ${decorative ? 'aria-hidden="true"' : `role="img" aria-label="${labels[i]} — ${v.name}"`}><style>.accent{stroke:var(--icon-accent,#2588e8)}.wash{fill:var(--icon-wash,#e7f1fc);stroke:none}.paper{fill:var(--icon-paper,#fff);stroke:none}.solid{fill:var(--icon-ink,#102d5c);stroke:none}.accent-fill{fill:var(--icon-accent,#2588e8);stroke:none}.fold{fill:var(--icon-fold,#1756a9);stroke:none}.light{stroke:var(--icon-paper,#fff);stroke-width:1.5}</style>${v.icons[i]}</svg>`;
}

await mkdir(path.join(root, 'assets'), { recursive: true });
for (const v of variants) {
  for (let i = 0; i < names.length; i++) {
    await writeFile(path.join(root, 'assets', `${v.id}-${names[i]}.svg`), svg(v, i));
  }
}

const cards = variants.map(v => `<article class="direction" data-direction="${v.id}">
  <div class="direction-heading"><span class="letter">${v.id.toUpperCase()}</span><span>${v.tagline}</span></div>
  <div class="brand-sample"><span class="brand-symbol">${svg(v, 0)}</span><div><h2>${v.name}</h2><p>VAB Intelligence</p></div></div>
  <p class="description">${v.note}</p>
  <div class="icon-family">${names.slice(1).map((_, i) => `<div><span class="specimen">${svg(v, i + 1)}</span><span>${['Tra cứu', 'Tóm tắt', 'Phân tích', 'So sánh'][i]}</span></div>`).join('')}</div>
  <div class="size-test"><span class="size-label">Cỡ thực tế</span>${[16,20,24,32].map(size => `<span class="size-item"><span style="width:${size}px;height:${size}px">${svg(v,1,true)}</span><small>${size}</small></span>`).join('')}<span class="on-navy">${svg(v,0,true)}</span></div>
  <p class="use">${v.use}</p><button type="button" class="pick" data-pick="${v.id}" aria-pressed="${v.id === 'a'}">Xem hướng ${v.id.toUpperCase()} trong giao diện <span aria-hidden="true">↗</span></button>
</article>`).join('');

const html = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>VAB AI — Icon & element concepts</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f7fa;color:#14213d;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;font-size:14px;line-height:1.55}button{font:inherit;cursor:pointer}button:focus-visible{outline:3px solid #2588e8;outline-offset:4px}svg{display:block;width:100%;height:100%;overflow:visible}p,h1,h2,h3{margin:0}.page{max-width:1320px;margin:auto;padding:40px 40px 32px}.masthead{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-bottom:22px;border-bottom:1px solid #dce3eb}.wordmark{font-weight:700;color:#102d5c;letter-spacing:-.02em}.wordmark small{font-weight:400;font-size:12px;letter-spacing:0;margin-left:12px;color:#667085}.draft{font-size:12px;color:#52627a}.intro{display:flex;justify-content:space-between;align-items:end;gap:32px;margin:32px 0 26px}.eyebrow{font-size:11px;letter-spacing:.15em;text-transform:uppercase;color:#1756a9;font-weight:650;margin-bottom:8px}h1{font-size:32px;line-height:1.2;letter-spacing:-.035em;font-weight:650}.intro p{max-width:345px;color:#52627a;font-size:13px}.directions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.direction{min-width:0;background:#fff;border:1px solid #dce3eb;border-radius:16px;padding:22px 22px 18px;transition:border-color .15s}.direction.chosen{border-color:#1756a9}.direction-heading{display:flex;gap:10px;align-items:center;font-size:11px;color:#667085}.letter{font-size:12px;font-weight:700;color:#102d5c;border:1px solid #dce3eb;width:26px;height:26px;display:grid;place-items:center;border-radius:7px;flex-shrink:0}.brand-sample{display:flex;align-items:center;gap:17px;margin-top:27px}.brand-symbol{display:block;width:48px;height:52px;flex-shrink:0}.brand-sample h2{font-size:25px;font-weight:650;letter-spacing:-.025em}.brand-sample p{color:#667085;font-size:12px}.description{margin-top:17px;font-size:13px;min-height:61px;color:#52627a}.icon-family{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;padding:19px 0 22px;border-bottom:1px solid #e6ebf2}.icon-family>div{display:flex;flex-direction:column;align-items:center;gap:10px;font-size:11px;color:#52627a}.specimen{width:34px;height:36px}.size-test{display:flex;gap:17px;align-items:center;padding:19px 0}.size-label{font-size:11px;color:#667085;max-width:40px;line-height:1.35}.size-item{display:flex;flex-direction:column;align-items:center;gap:4px}.size-item>span{display:block}.size-item small{font-size:10px;color:#667085}.on-navy{margin-left:auto;background:#102d5c;--icon-ink:#fff;--icon-accent:#38c6f4;--icon-wash:#244775;--icon-paper:#102d5c;--icon-fold:#2588e8;width:44px;height:44px;padding:9px;border-radius:8px}.use{font-size:12px;min-height:40px;color:#52627a;margin-top:5px}.pick{margin-top:13px;background:transparent;border:0;border-top:1px solid #e6ebf2;padding:14px 0 0;width:100%;display:flex;justify-content:space-between;gap:8px;align-items:center;text-align:left;font-size:12px;font-weight:600;color:#1756a9;min-height:44px}.pick[aria-pressed=true]{color:#102d5c}.workspace-heading{display:flex;justify-content:space-between;align-items:center;margin:32px 0 13px;gap:15px}.workspace-heading h2{font-size:17px;letter-spacing:-.015em;font-weight:650}.workspace-heading p{font-size:12px;color:#667085}.workspace{display:grid;grid-template-columns:175px minmax(0,1fr) 280px;border:1px solid #dce3eb;border-radius:14px;overflow:hidden;background:#fff}.sidebar{background:#102d5c;color:#fff;padding:23px 17px;--icon-ink:#e7f1fc;--icon-accent:#38c6f4;--icon-wash:#264873;--icon-paper:#102d5c;--icon-fold:#2588e8}.sidebar-brand{display:flex;align-items:center;gap:9px;font-size:12px;font-weight:600;margin-bottom:28px}.sidebar-brand .icon{width:27px;height:29px}.nav-row{display:flex;gap:9px;align-items:center;padding:10px 8px;font-size:11px;color:#c9d6e8}.nav-row.active{background:#294975;border-radius:6px;color:#fff}.icon{display:inline-block;width:23px;height:25px;flex-shrink:0}.sidebar .nav-row .icon{width:19px;height:20px}.main{padding:25px 27px;background:#f8fafc;min-width:0}.main-title{display:flex;align-items:center;gap:10px;margin-bottom:14px;font-size:12px;font-weight:600;color:#1756a9}.main h3{font-size:21px;line-height:1.3;letter-spacing:-.02em;font-weight:600}.main-subtitle{font-size:12px;color:#667085;margin-top:7px}.tasks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:21px}.task{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #e1e7ef;border-radius:10px;padding:12px;min-width:0}.task .icon{width:28px;height:30px}.task span:last-child{font-size:11px;color:#344560}.composer{border:1px solid #ccd9e9;background:#fff;border-radius:11px;margin-top:22px;padding:13px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;color:#75859a;font-size:12px}.send{display:grid;place-items:center;background:#1756a9;color:white;width:28px;height:28px;border-radius:8px;font-size:16px;flex-shrink:0}.evidence{border-left:1px solid #e1e7ef;padding:23px 19px;min-width:0}.evidence-label{color:#667085;font-size:10px;letter-spacing:.1em;text-transform:uppercase;margin-bottom:16px}.evidence-title{display:flex;gap:10px;align-items:center;font-size:12px;font-weight:600}.status{margin:14px 0;font-size:11px;color:#167044;display:flex;align-items:center;gap:6px}.status-dot{width:6px;height:6px;border-radius:50%;background:#167044}.source{padding:12px 0;border-top:1px solid #e6ebf2}.source strong{display:block;font-size:12px;font-weight:600}.source small{display:block;margin-top:5px;font-size:11px;color:#667085}.excerpt{border-left:2px solid #2588e8;padding-left:11px;margin-top:13px;font-size:12px;color:#52627a}.source-link{margin-top:15px;color:#1756a9;font-size:11px;font-weight:600}.caption{display:flex;justify-content:space-between;gap:20px;margin-top:12px;color:#667085;font-size:11px}.footer{display:flex;justify-content:space-between;gap:20px;margin-top:28px;padding-top:15px;border-top:1px solid #dce3eb;color:#667085;font-size:11px}.recommendation{color:#1756a9}.sample-note{color:#667085;font-size:10px;margin-top:14px}@media(max-width:1100px){.page{padding:28px 22px}.direction{padding:17px 15px}.size-test{gap:10px}.workspace{grid-template-columns:150px minmax(0,1fr) 240px}.main{padding:22px 18px}}@media(max-width:860px){.intro{align-items:start;flex-direction:column;gap:12px}.intro p{max-width:600px}.directions{grid-template-columns:1fr}.description,.use{min-height:0}.icon-family{padding-top:24px}.size-test{gap:24px}.brand-sample{margin-top:18px}.workspace{grid-template-columns:140px minmax(0,1fr)}.evidence{grid-column:1/-1;border-left:0;border-top:1px solid #e1e7ef}.direction-heading{font-size:12px}.caption{flex-direction:column;gap:4px}}@media(max-width:500px){.page{padding:22px 16px}.masthead{align-items:start}.wordmark small{display:block;margin:2px 0 0}.draft{max-width:100px;text-align:right}h1{font-size:28px}.workspace{grid-template-columns:minmax(0,1fr)}.sidebar{display:none}.tasks{grid-template-columns:1fr}.main{padding:22px 17px}.workspace-heading{align-items:start;flex-direction:column;gap:4px}.footer{flex-direction:column;gap:5px}.main h3{font-size:20px}.direction-heading{font-size:11px}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style></head><body><main class="page">
<header class="masthead"><div class="wordmark">VAB Intelligence <small>Design exploration / 01</small></div><span class="draft">Bản đề xuất · 28.10.2026</span></header>
<section class="intro"><div><div class="eyebrow">Icon & visual identity</div><h1>Một dấu ấn riêng.<br>Ba cách thể hiện.</h1></div><p>Cùng bốn tác vụ nghiệp vụ, cùng một bảng màu.<br>So sánh nét vẽ, độ rõ và cách xuất hiện trong sản phẩm.</p></section>
<section class="directions" aria-label="Ba phương án thiết kế">${cards}</section>
<section aria-labelledby="preview-heading"><div class="workspace-heading"><h2 id="preview-heading">Đặt vào giao diện VAB AI</h2><p id="selected-label" aria-live="polite">A / V-Line · Phương án đã chọn</p></div>
<div class="workspace"><aside class="sidebar" aria-label="Minh họa điều hướng"><div class="sidebar-brand"><span class="icon" data-icon="0"></span><span>VAB Intelligence</span></div><div class="nav-row active"><span class="icon" data-icon="0"></span>Hỏi trợ lý</div><div class="nav-row"><span class="icon" data-icon="3"></span>Tình huống</div><div class="nav-row"><span class="icon" data-icon="1"></span>Kho tri thức</div><div class="nav-row"><span class="icon" data-icon="2"></span>Tài liệu</div></aside>
<div class="main"><div class="main-title"><span class="icon" data-icon="0"></span>Trợ lý VAB</div><h3>Bạn cần hỗ trợ việc gì hôm nay?</h3><p class="main-subtitle">Tra cứu căn cứ, làm việc với tài liệu và xử lý tình huống.</p><div class="tasks">${labels.slice(1).map((label,i)=>`<div class="task"><span class="icon" data-icon="${i+1}"></span><span>${label}</span></div>`).join('')}</div><div class="composer"><span>Hỏi về quy trình hoặc chọn tài liệu…</span><span class="send" aria-hidden="true">↑</span></div></div>
<aside class="evidence" aria-label="Minh họa thẻ nguồn"><div class="evidence-label">Thành phần đặc trưng</div><div class="evidence-title"><span class="icon" data-icon="1"></span>Căn cứ cho câu trả lời</div><div class="status"><span class="status-dot" aria-hidden="true"></span>Có nguồn nội bộ</div><div class="source"><strong>Quy trình xác minh khách hàng</strong><small>Phiên bản 02 · Trang 04</small><small>Trạng thái: Còn hiệu lực</small></div><div class="excerpt">Đối chiếu thông tin định danh trước khi thực hiện bước tiếp theo.</div><div class="source-link">Xem trích đoạn liên quan ↗</div><p class="sample-note">Nội dung minh họa thiết kế.</p></aside></div>
<div class="caption"><span>Chọn A, B hoặc C để thay bộ icon trong bản xem thử.</span><span>SVG · 16 / 20 / 24 / 32 px · Nền sáng & navy</span></div></section>
<footer class="footer"><a class="recommendation" href="motion-preview.html">Đã chọn A / V-Line · Thử chuyển động trong giao diện →</a><span>Thử nghiệm độc lập · Chưa tích hợp vào ứng dụng</span></footer>
</main><script>
const iconSets = ${JSON.stringify(Object.fromEntries(variants.map(v=>[v.id,names.map((_,i)=>svg(v,i,true))])))};
const directionNames = ${JSON.stringify(Object.fromEntries(variants.map(v=>[v.id,v.name])))};
function selectDirection(id){
 document.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=iconSets[id][Number(el.dataset.icon)]});
 document.querySelectorAll('[data-pick]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.pick===id)));
 document.querySelectorAll('[data-direction]').forEach(el=>el.classList.toggle('chosen',el.dataset.direction===id));
 document.getElementById('selected-label').textContent=id.toUpperCase()+' / '+directionNames[id]+(id==='a'?' · Phương án đã chọn':'');
}
document.querySelectorAll('[data-pick]').forEach(el=>el.addEventListener('click',()=>selectDirection(el.dataset.pick)));
selectDirection('a');
</script></body></html>`;
await writeFile(path.join(root, 'index.html'), html);
console.log('Wrote isolated preview and 15 SVG assets to ' + root);
