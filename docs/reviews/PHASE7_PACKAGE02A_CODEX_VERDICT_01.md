# Codex verdict — Phase 7 Gói 2A, vòng 01

Ngày: 30/10/2026. Nhiệm vụ: review độc lập bàn giao `VAB-AI-P7-PACKAGE02A-IMPLEMENT-81746`.

**Verdict: BLOCKED.** Hướng thiết kế và ranh giới nền tảng phù hợp, nhưng còn lỗi preference, bootstrap và harness, cùng kiểm tra lint chưa đạt. Chưa nghiệm thu Gói 2A; chưa mở Gói 2B.

## Đầu vào và bảo toàn

- Report 01 SHA256: `11B5560B722CDB3BDAD3820CA2F9A9CAD2C7CA184FD41C17A81EA658E0D0D98E`, khớp bàn giao.
- Đã đọc code theme/root/CSS/brand/icon/tests và toàn bộ harness 723 dòng. Kiểm tra 10 hash đầu vào (9 file triển khai/test/harness và report), tất cả khớp; 10 file trong SHA256SUMS evidence của Anti cũng khớp. Chi tiết tại [audit.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-01/audit.json>).
- Đã chạy test độc lập và targeted ESLint. Không chạy harness bàn giao vì source chưa bảo đảm lifecycle/isolation theo điều kiện đã duyệt. Không mở server/browser/DB hoặc chạy build trong lượt review này.
- Không sửa app, test của Anti, evidence cũ, baseline, R08, Gate/backlog hay frozen files. Chỉ thêm probe/config/evidence/review riêng. Hash đầu vào sau probe vẫn khớp. Không có snapshot trước lượt Anti để tự chứng nhận toàn bộ dirty tree hoặc frozen files đã được Anti giữ nguyên.

## Finding

### P7-2A-R01-01 — P1 — Harness có thể treo hoặc báo PASS khi teardown thất bại

Vị trí: [verify-package02a.mjs:73](<D:/VAB AI/work/phase7/verify-package02a.mjs:73>), [139](<D:/VAB AI/work/phase7/verify-package02a.mjs:139>), [631](<D:/VAB AI/work/phase7/verify-package02a.mjs:631>), [640](<D:/VAB AI/work/phase7/verify-package02a.mjs:640>), [659](<D:/VAB AI/work/phase7/verify-package02a.mjs:659>), [673](<D:/VAB AI/work/phase7/verify-package02a.mjs:673>).

- `overallPromise` chỉ được race khi startup; các bước launch/browser/tests sau đó không chịu deadline tổng này.
- Khi `serverProcess.killed===true`, code đặt `teardownSuccess=true` mà không đọc exit. Khi đã exit trước khi gắn listener nhưng killed=false, code lại chờ event không phát lại. Sau SIGKILL, `await exitPromise` không có deadline cuối.
- `browser.close()` lỗi chỉ được log; `portFreeAfter=false` không tham gia `allPassed`. IPC callback/stream errors không được thu đầy đủ, log stream end không await finish trước khi hash. Không có TreeTracker như kế hoạch/bàn giao yêu cầu và không có xác nhận browser process tree.

Probe độc lập dùng nguyên thân `finally` trích từ file thật, thay I/O/process bằng fake trong bộ nhớ: killed nhưng exitCode=null vẫn ghi PASS; browser close lỗi với child đã exit code 0 vẫn PASS; port còn bận với child đã exit code 0 vẫn PASS; child không exit sau SIGKILL còn pending sau watchdog 60 ms dù deadline thử là 2 ms. Không tạo/kill process thật trong các probe này.

Yêu cầu: reuse helper R08 đã review như library hoặc cơ chế tương đương có probe; không sửa R08. Deadline cả thao tác và tổng lượt, actual exit + owned descendants, thu IPC/child/stream/browser errors và đưa vào verdict/exit code. Nếu không xác nhận gone, kết luận FAIL với journal/evidence, không treo hoặc báo sạch. Hash log sau finish. Chọn app/cache/runtime root cô lập, không chỉ kiểm một port; env allowlist và các biện pháp của SPEC phải được thực hiện, không chỉ nêu trong báo cáo.

### P7-2A-R01-02 — P2 — Cookie hợp lệ `system` bị localStorage ghi đè

Vị trí: [theme-script.ts:7](<D:/VAB AI/src/components/theme-script.ts:7>), [theme-provider.tsx:93](<D:/VAB AI/src/components/theme-provider.tsx:93>), [104](<D:/VAB AI/src/components/theme-provider.tsx:104>).

Quy ước đã chốt là cookie hợp lệ có ưu tiên, gồm cả `system`. Hiện bootstrap/provider chỉ ưu tiên cookie light/dark. Kịch bản cookie=system, localStorage=dark, OS=light: bootstrap cho dark/dark; provider cho dark:dark và persist dark thay system. Hai probe độc lập đều tái hiện.

Yêu cầu: phân biệt cookie thiếu/không hợp lệ với cookie hợp lệ system ở SSR, bootstrap và provider. Dùng cùng quy tắc ưu tiên cho cả ba giá trị. Bổ sung ma trận xung đột system/light/dark, reload và OS change sau chọn system; kiểm không tự ghi đè lựa chọn hợp lệ.

### P7-2A-R01-03 — P2 — Cookie lỗi làm bootstrap trước paint bỏ dở

Vị trí: [theme-script.ts:7](<D:/VAB AI/src/components/theme-script.ts:7>).

Đọc `document.cookie` và `decodeURIComponent` nằm trong try chung bao toàn script. Khi cookie getter ném SecurityError hoặc cookie chứa `%` không giải mã được, code nhảy thẳng ra catch ngoài, không đọc localStorage hoặc áp dụng resolved theme. Probe với localStorage hợp lệ dark/light cho thấy `data-theme` vẫn undefined. Đây là lỗi bootstrap độc lập với việc provider có thể sửa trạng thái sau mount; không đủ để kết luận đã loại bỏ FOUC.

Yêu cầu: xử lý lỗi đọc/parse cookie riêng, tiếp tục tới storage/OS fallback; lỗi của một nguồn không vô hiệu nguồn khác. Kiểm cookie bị chặn, storage bị chặn độc lập/cùng lúc và cookie sai định dạng; chứng minh trước paint, không chỉ trạng thái cuối.

### P7-2A-R01-04 — P2 — Evidence 8/8 không kiểm đủ các cam kết nghiệm thu

Vị trí: [verify-package02a.mjs:153](<D:/VAB AI/work/phase7/verify-package02a.mjs:153>), [292](<D:/VAB AI/work/phase7/verify-package02a.mjs:292>), [313](<D:/VAB AI/work/phase7/verify-package02a.mjs:313>), [468](<D:/VAB AI/work/phase7/verify-package02a.mjs:468>), [509](<D:/VAB AI/work/phase7/verify-package02a.mjs:509>), [546](<D:/VAB AI/work/phase7/verify-package02a.mjs:546>).

- Bài manual theme tự ghi cookie/localStorage/class/attributes rồi reload, không gọi `useTheme().setTheme`; chưa chứng minh thao tác manual của provider hoặc đồng bộ nhiều tab thật.
- Quan sát sau networkidle không phải bằng chứng first paint. Các test chưa kiểm các nhánh cookie system, cookie bị chặn, hydration với consumer theme hoặc đầy đủ error signals của mỗi page.
- Bài CSP chỉ kiểm attribute nonce tồn tại và header có script-src, không so `.nonce` với token trong header. Manifest có `nonceVal=""` do cách đọc attribute; không được mô tả là đã chứng minh nonce khớp. Cần assertion script đã thực thi trước paint cùng listener vi phạm, không chỉ console rỗng.
- Comment nói inject logo/icon fixture nhưng không có thao tác render component mới. Bài 8 chỉ tính cặp custom properties trên html, còn có fallback màu hardcoded khi token thiếu. Không chứng minh logo sạch nền/ID/crop và icon hiện đúng trên browser, hoặc contrast của fixture chữ/nền đã render.

Yêu cầu: dùng fixture test riêng render chính component/provider (không thêm route/toolbar debug công khai), gọi API context thật; kiểm nhiều tab, first paint, nonce/header, logo/icon sáng/tối và computed foreground/background của fixture. Missing token/component phải FAIL. Giữ evidence cũ, xuất lượt mới; đính chính phạm vi của báo cáo 8/8, không gọi đó là kiểm chứng toàn diện.

### P7-2A-R01-05 — P2 — File triển khai mới chưa đạt ESLint hiện hành

Vị trí: [theme-provider.tsx:94](<D:/VAB AI/src/components/theme-provider.tsx:94>), [116](<D:/VAB AI/src/components/theme-provider.tsx:116>).

Targeted ESLint exit 1: error `react-hooks/set-state-in-effect` tại dòng 94; warning `react-hooks/exhaustive-deps` do thiếu theme tại dòng 116. Dự án dùng lint với max-warnings=0. Unit PASS không thay thế check này.

Yêu cầu: sửa kiến trúc đồng bộ state/external store theo lifecycle React để đạt rule hiện hành và hành vi đúng; không disable rule để qua kiểm tra. Chạy targeted lint/typecheck và các test cần thiết; chỉ nêu lỗi có sẵn ngoài phạm vi nếu có bằng chứng.

## Kiểm chứng độc lập và evidence

Lệnh test cuối:

```powershell
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-01/vitest.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-01/unit-results-r03.json
```

Kết quả: **20 tests: 12 PASS / 8 FAIL, exit 1**. Hai suite bàn giao 7+5 đều PASS; tám probe Codex thêm đều FAIL đúng các kỳ vọng bảo vệ. Các FAIL này là lỗi implementation được tái hiện, không phải test mới của sản phẩm hoặc E2E browser.

Probe/config: [reviewer.test.tsx](<D:/VAB AI/work/phase7/codex-review-package02a-01/reviewer.test.tsx>), [vitest.config.mts](<D:/VAB AI/work/phase7/codex-review-package02a-01/vitest.config.mts>). Config dùng envDir riêng rỗng, không loader `.env` của dự án, không import DB.

- [Kết quả cuối](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-01/unit-results-r03.json>) SHA256 `24C3062433E4D4D130812FC6CF6478216D5D72A4F3B72DD5900599AB919D8D08`.
- [Audit](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-01/audit.json>) SHA256 `0AAFA60A16AF22C03F00A4C69BB106AA218ECCD550FD3EDF621E84E04FA04B74`.
- [SHA256SUMS](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-01/SHA256SUMS.json>) ghi hash artifacts/probe/config. Probe SHA256 `0177C22D3664496CC32677913707928D1F7A6B5B9A06BAAEE3D37207C43B9A20`.

Lượt test đầu reviewer thiếu globals=true so với config gốc, khiến auto-cleanup của Testing Library không chạy: bốn test bàn giao fail do config reviewer. Đã sửa config, giữ output cũ, không quy các lỗi đó cho app. Lượt r02 xác nhận 12 PASS/8 FAIL; lượt r03 tách độc lập lỗi browser-close/port bằng child đã exit code 0, vẫn 12 PASS/8 FAIL. Không ghi đè output các lượt.

Lệnh targeted lint:

```powershell
node node_modules/eslint/bin/eslint.js src/app/layout.tsx src/components/theme-provider.tsx src/components/theme-script.ts src/components/brand/vab-logo.tsx src/components/icons/v-line-icons.tsx
```

Exit 1, một error và một warning như finding 05. Kết quả được ghi trong audit.

## Giới hạn và bước sửa tiếp

Chưa chạy browser thực/Next dev, typecheck độc lập, production build, DB, full R08 hoặc screenshot review mới. Bốn probe teardown chạy thân finally thật với dependencies giả, không phải smoke CLI/process tree thật. Chưa xác nhận live no-DB/network/process của lượt Anti; riêng `DATABASE_URL=""` không chứng minh environment isolation. Source server dùng Next prepare với auto env loading từ cwd và harness kế thừa process.env; cần môi trường/root sạch và kiểm network có mục tiêu trước khi chạy lại. Không đọc nội dung `.env` trong review này.

Anti tiếp tục sửa **trong quyền Gói 2A đã cấp**, không cần hỏi lại phạm vi sửa lỗi này. Không làm Gói 2B hoặc thay thiết kế đã chốt. Xuất Report 02/evidence mới với hash, chạy lại các probe chống sai ở trên và browser/harness failure probes phù hợp. Giữ nguyên tất cả báo cáo/evidence/probe reviewer cũ. Codex review lại implementation và evidence mới trước khi nghiệm thu 2A.
