# Codex verdict — Phase 7 Gói 3 Gemini, vòng 02

Ngày **03/11/2026**, Asia/Saigon. Review Report02 / `VAB-AI-P7-PACKAGE03-GEMINI-FIX01` và attachment bàn giao. Đối chiếu Verdict01, prompt sửa01, mã nguồn thật và bằng chứng mới; không sửa sản phẩm trong lượt review.

**Verdict: CHANGES REQUIRED — Gói 3 chưa được nghiệm thu.** Xác nhận nhiều lỗi của vòng01 đã được sửa. **68/68 unit cases và 16/16 browser cases bàn giao đều tái lập PASS**, nhưng các luồng kết hợp và counterexamples bổ sung còn lỗi: **4 unit probes, 5 browser probes, 2 process-audit probes FAIL**. Lint/typecheck PASS; teardown/isolation thực của lượt browser reviewer đạt. Chưa mở Gói4–6; `gateEligible=false`; không đóng T255/T256/Gate hoặc production readiness.

## Những phần đã đạt

- **F01:** popup sidebar 76px không còn bị overflow clip; hit-test nhận đúng nút. Logo wordmark đã truyền typeColor trắng. Menu container có ID theo sidebar/topbar; tên truy cập icon + text không còn lặp ở hai menuitems.
- **F03:** mở Settings từ topbar độc lập và đóng trả avatar focus đã PASS. Trường hợp Settings mở từ mobile sidebar còn lỗi phối hợp ở F02 bên dưới.
- **F05:** đã có Web Animation entrance 320ms và nhánh close trước unmount; probe cơ chế entrance PASS. Không coi một animation object là chứng nhận toàn lifecycle/cancel/reduced-motion, xem F13.
- **F06:** map lỗi login/logout sang thông điệp cục bộ; ba sentinel counterexamples cũ không còn lọt ra alert.
- **F08:** probe logout unmount trước timer601ms không còn gây navigation. Source có guard response sau unmount và clear timer. Không phát hiện lại lỗi này trong trường hợp đã kiểm.
- **E02:** inventory helper mới lọc env trước đọc; `inventory-snapshot.json` mới có 4,166 entries, không có `.env*`. Không thay kết luận về helper cũ đã đọc bytes `.env.local` để băm ở vòng triển khai01.

## Findings còn mở / phát sinh

### P7-03-F02 — [P2] Hai focus trap xung đột khi mở Settings từ sidebar mobile

`src/components/app-sidebar.tsx:116–179`, `:423–425`; `src/components/app-shell.tsx:48–55`; `src/components/settings-drawer.tsx:95–153`.

Callback mở Settings không đóng/suspend navigation drawer. Cả sidebar và Settings tiếp tục giữ focus và khóa body. `R02-B01` tái hiện mobile390: mở hamburger → avatar sidebar → Cài đặt → Tab. Focus bị listener sidebar lấy về link “VAB Intelligence - Về trang chủ”, ngoài Settings. Escape xử lý cả hai drawer; sau khi chúng đóng, body overflow vẫn `hidden`, focus không về opener hữu dụng. Đây là lỗi luồng kết hợp, dù probe mở/đóng từng drawer riêng đã xanh. Chỉ một modal sở hữu focus/scroll tại một thời điểm; quản lý stack hoặc đóng navigation trước khi mở Settings, trả focus về control còn nhìn thấy và phục hồi overflow đúng.

### P7-03-F04 — [P2] Nhánh login đi vào sau logout chưa được nối với luồng logout

`src/components/login-scene.tsx:20–37` chỉ animate khi query có `transition=logout` hoặc `logout=1`; `src/components/account-menu.tsx:143–152` luôn replace `/login` không có tín hiệu đó; endpoint thật cũng redirect `/login`.

`R02-B05` dùng POST303 tổng hợp ở browser và public LoginPage thật, không bypass auth: đích là `/login`, native animation trace của `#login-screen` rỗng và getAnimations()=[]. Có code branch không chứng minh branch được sử dụng. AppShell entrance từ phải hiện đã có, nhưng chuyển cảnh hai chiều chưa đầy đủ. Ngoài ra login-form vẫn đợi600ms rồi mới navigate, AppShell mới mount lại animate600ms; chưa có bằng chứng cặp màn ra/vào cùng timeline600ms theo thiết kế. Cần nối tín hiệu/lifecycle an toàn, dọn stale state, giữ returnTo/guards và ghi đúng phần integration chưa kiểm. Probe này là **UI với redirect tổng hợp**, không chứng nhận thu hồi phiên thật.

### P7-03-F07 — [P2] Điều kiện xác nhận logout vẫn nhận các response sai contract

`src/components/account-menu.tsx:138–141` dùng:

`response.ok && (response.redirected || response.url.includes('/login'))`

OR cho phép mọi redirect thành công tới trang khác; includes chấp nhận cả `/login-diagnostic`. Hai unit probes mới đều phát callback chuyển cảnh thành công cho các response này. Đây là các counterexamples synthetic về contract, không khẳng định endpoint thật hiện trả chúng. Xác định/kiểm tín hiệu hợp lệ bằng URL đã parse, origin/path chính xác và loại redirect phù hợp; không coi substring hoặc redirected đơn lẻ là bằng chứng thu hồi phiên. Giữ endpoint/303/cookie/guard; nếu contract hiện có không quan sát đủ, dùng native flow an toàn và ghi giới hạn motion.

### P7-03-F09 — [P2] Native logout vẫn không dùng được trên mobile khi JS tắt

`src/components/app-sidebar.tsx:228–231`, `:395–413`: form `hidden` chỉ thỏa kiểm “có form”; noscript form nhìn được trên desktop nhưng nằm trong aside `invisible` / translate ra ngoài màn hình trên mobile. Không có JS để mở aside.

`R02-B04` dùng viewport390, JavaScript disabled: 2 forms tồn tại nhưng 0 nút Đăng xuất trong accessible tree; nút noscript ở x=-248/right=-9, visibility=hidden. Cần native logout POST thực sự nhìn thấy và dùng bàn phím được ở mobile lẫn desktop, không chỉ tăng số DOM nodes. Probe cũ R03-B07 chỉ đếm form nên không chứng minh usability.

### P7-03-F10 — [P2] Fallback motion trong bộ nhớ chặn đồng bộ tab khi storage đang hoạt động

`src/lib/use-reduced-motion.ts:17–24`, `:43–49`, `:73–81`: memory được gán cho mọi lựa chọn và ưu tiên vĩnh viễn hơn localStorage; storage listener chỉ phát callback, không cập nhật/clear memory. Probe mới: chọn false ở tab hiện tại, tab khác ghi true/phát storage event, component vẫn false. Fallback khi storage bị chặn đã đạt, nhưng đồng bộ tab đã hỏng sau lần lựa chọn cục bộ. Dùng memory làm fallback đúng điều kiện và xử lý storage event/current subscribers; OS reduce luôn thắng.

### P7-03-F11 — [P2] Hồi quy cập nhật hội thoại gần đây của sidebar

`src/components/app-sidebar.tsx:98–105` thay listeners `app:conversations-updated` / `app:new-conversation` và refresh theo pathname bằng một listener `app:conversation-created`. Trong source sản phẩm, ChatWorkspace thực tế phát **`app:conversations-updated`** tại `src/components/chat-workspace.tsx:128`; không có publisher của event mới.

Unit probe mount sidebar, GET đầu xong, phát đúng event sản phẩm: fetch vẫn 1 lần thay vì2. Sau tạo/cập nhật hội thoại trong chat, list gần đây có thể giữ dữ liệu cũ đến reload. Khôi phục hợp đồng sự kiện hiện hữu và xử lý route/lifecycle phù hợp, không sửa ChatWorkspace/backend để khớp listener tự đặt trong lượt sửa UI này.

### P7-03-F12 — [P2] Sidebar làm lại các lựa chọn UI ngoài phần sửa được giao

`src/components/app-sidebar.tsx:6–20`, `:44–52`, `:277–287`, `:302–311`: đã thay nav A/V-Line bằng Sparkles/BriefcaseBusiness/BookOpen/... của Lucide và thêm lại Cài đặt ở primary nav, đổi nút Cuộc hội thoại mới thành gradient. Vòng trước và alignment yêu cầu giữ hệ icon A/V-Line, đưa Cài đặt qua avatar và bảo toàn những phần đã đạt. Đây là thay đổi thiết kế ngoài các sửa overflow/focus; không phải yêu cầu mới từ người dùng.

Marker cũng đổi vị trí qua **top**, nhưng chỉ `transition-transform`; vì top không nằm trong transition-property nên không có slide240ms theo route như khai báo. Khôi phục mapping/icon và cấu trúc điều hướng đã chốt, giữ các sửa focus/overflow mới; sửa marker trên thuộc tính thực sự animate. Dùng source reviewed vòng01 để đối chiếu, không git HEAD của dirty tree và không rollback cả component làm mất các sửa vừa đạt.

### P7-03-F13 — [P2] Animation chạy dù OS reduce và bị phát lại khi đổi preference

`src/components/app-shell.tsx:31–46`, `src/components/settings-drawer.tsx:76–93`, `src/components/login-scene.tsx:20–37`.

Effects tạo WAAPI animation nhưng không giữ handle/cancel; AppShell và drawer phát lại entrance mỗi lần isReducedMotion chuyển về false. Snapshot SSR của motion hook là false; lúc hydrate với OS reduce, effect có thể khởi chạy animation trước cập nhật snapshot, lần effect sau không hủy nó.

- `R02-B02`: native animate observer ghi **hai lần duration600ms trong khi matchMedia reduce=true**. Không dùng cảnh báo/class sau hydration làm chứng cứ thay thế; đây là lời gọi animation thật.
- `R02-B03`: mở Settings, bật rồi tắt Giảm chuyển động → tạo mới animation drawer320ms và **toàn AppShell600ms**, làm cả workspace trượt lại khi người dùng chỉ đổi cài đặt.

Cần preference readiness/guard thích hợp, animation handles và cleanup/cancel, xử lý StrictMode, không replay scene theo thay đổi setting. Khi reduce bật, dừng animation đang chạy và hoàn tất ở trạng thái đúng. Không nới tests hoặc tắt reduced-motion của context.

## Evidence còn cần đính chính

**E01 PARTIAL:** bốn hash mốc2B đã sửa đúng. Nhưng cột **“SHA256 Lượt Report01”** ở Report02 §E01 sai đối với bảy file: login-form, login-scene, app-sidebar, top-bar, account-menu, settings-drawer, use-reduced-motion. Không khớp index bàn giao01 hoặc source reviewer01 đã kiểm. Hash source cuối Fix01 và index mới đều khớp; không có bằng chứng source cuối bị tráo. Giá trị đúng và từng mismatch nằm trong `inputs.json` của reviewer02. Không bịa inventory-before của Fix01: snapshot mới được ghi lúc07:15Z sau nhiều source edits; hồ sơ chưa có before/after đầy đủ của lượt sửa. Phát hành đính chính mới, giữ Report01/02 nguyên bytes.

**E03 PARTIAL:** đã bỏ count0 cố định và đọc ownership, nhưng audit mới vẫn fail-open. Hai process-audit probes: (1) không có ownership proof, (2) childRunClean=false/lifecycle error — cả hai vẫn `clean=true`. Script không yêu cầu ownership.finalCheck.verified/records hợp lệ, không đưa child errors vào clean; `process.kill(pid,0)` không đối chiếu creation identity nên không chứng minh PID còn sống là process cũ. Wrapper tính verdict trước audit và không dùng audit.clean để quyết exit. Sửa kiểm unknown/malformed/missing/child errors, dẫn finalCheck/actual exits đã verified; không tự signal PID theo tên hoặc PID đơn lẻ.

Đây là lỗi helper/kết luận audit; **không** phải bằng chứng có process leak ở lượt thực đã kiểm. Ownership của browser reviewer02 thật xác nhận verified=true và aliveAfterTeardown=[].

Index mới có **61 evidence entries**; workspaceRelative là cùng61 files với đường dẫn đầy đủ, không phải thêm61 artifacts độc lập. Có20 key/frozen hashes và tất cả khớp. Report02, scripts/tests/config mới chưa được bind trong chỉ mục key đó. Evidence directory không có raw unit/profile/static results hoặc inventory/diff Fix01 như prompt yêu cầu; reviewer đã chạy lại độc lập để kiểm source hiện tại, nhưng không dùng kết quả này để chứng nhận các lượt FAIL ban đầu hoặc phục hồi logs lịch sử bị thiếu. Lượt sửa tiếp phải ghi raw commands/exits/durations và before/after mới từ đầu, không ghi đè summaries cố định bằng flag w qua các runs.

## Kết quả kiểm độc lập

- **81/81 hash bàn giao khớp** (61 evidence +20 key/frozen). Hash report/index mới được ghi nhận trong `inputs.json`; attachment không có hash để đối chiếu riêng hai anchors này.
- **88/88 mục index reviewer01 và84/84 evidence triển khai01 giữ nguyên**. Các harness files Gói3 cũ được đối chiếu với inventory-after triển khai01 không đổi. Trong3,510 entries của preservation reviewer01, chỉ10 source/test files của Gói3 đã đổi; không phát hiện sửa auth/API/frozen/Gate/backlog trong inventory đó. Không chứng nhận toàn bộ lịch sử ngoài snapshot.
- Unit: **72 total =68 PASS +4 FAIL**. 68 ca bàn giao gồm cả6 probes reviewer01 đều PASS; bốn probe reviewer02 FAIL đúng F07(2), F10(1), F11(1). Raw exit1 được giữ.
- Profile identities: **4/4 PASS**, raw exit0. Config reviewer đầu chỉ sai glob, no tests/exit1; config/output đầu giữ nguyên, v2 dùng đúng tests/*.test.mjs. Đây là setup reviewer, không là lỗi product/profile.
- Process audit fault probes: **0/2 PASS, 2 FAIL**, raw exit1, đều synthetic, không mở DB hoặc enumerate/kill processes trong hai probes.
- Browser: **21 identities đầy đủ, 16 PASS +5 FAIL, exit1**, duration42,121ms. 16 ca bàn giao PASS; R02-B01..05 FAIL như mô tả. Không missing/extra/duplicate, không cộng reruns thành ca mới.
- Browser thật: teardownSuccess/childRunClean/isolationVerified/portFreeAfter=true; page/console/CSP errors=0; lifecycleErrors=[]; 17PIDs được TCP scan, dbConnections=[]; @next/env loadedEnvFiles=[]. Không đọc env thật hoặc kết nối DB5432/15432/cloud. POST logout trong R02-B05 chỉ là redirect tổng hợp; trang login đích là public route thật.
- ESLint toàn src/components + hook motion: **exit0**. Repository tsc --noEmit --incremental false: **exit0**. `.mjs` không được typecheck bao phủ; kiểm qua đọc source/runtime/probes.
- Không chạy lại lifecycle fault/aggregate/anti-flash đã giữ source. Auth live integration vẫn **PENDING** theo phạm vi đã cho phép; không ép DB hay sửa guard để có PASS.

Evidence: `docs/reviews/evidence/phase7-package03-codex-review-02/`. Lượt browser: `browser-runs/phase7-package03-review02-2026-11-03T07-40-35-804Z/`. Scripts/probes: `work/phase7/codex-review-package03-02/`. `audit.json` ghi preservation3,756 files trước/sau lượt reviewer; `SHA256SUMS.json` phân biệt evidence-relative và workspace-relative paths.

## Bàn giao

Đã chuẩn bị `docs/reviews/PHASE7_PACKAGE03_GEMINI_FIX_PROMPT_02.md`. Chỉ sửa những finding còn mở và hồi quy trong Gói3, xuất Report03/evidence mới rồi dừng cho Codex review. Không sửa app trong lượt review này; không commit/reset/clean/stash, cài dependency, spawn subagents hoặc đổi hệ thống. Chưa mở Gói4–6.
