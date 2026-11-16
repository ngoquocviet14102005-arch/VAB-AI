# Codex verdict — Phase 7 Gói 3 Gemini, vòng 01

Ngày **03/11/2026**, Asia/Saigon. Review `VAB-AI-P7-PACKAGE03-GEMINI-IMPL01` theo prompt Gói 3, báo cáo triển khai và attachment bàn giao.

**Verdict: CHANGES REQUIRED — chưa nghiệm thu Gói 3.** Login đã chuyển sang card căn giữa 432 px và shell/menu/settings đã được triển khai, nhưng một số yêu cầu hành vi, bàn phím, motion và bảo toàn bằng chứng chưa đạt. Không có căn cứ mở Gói 4–6. `gateEligible=false`; không đóng T255/T256, Gate hoặc production readiness.

## Findings cần sửa

### P7-03-F01 — [P2] Menu avatar bị cắt khi sidebar thu gọn

`src/components/app-sidebar.tsx:171`, `:324–333`: aside có `overflow-hidden`, trong khi popup rộng 240 px được render bên trong aside 76 px. `R03-B01` tái hiện: tâm nút Cài đặt ở x=128 trúng `MAIN`, không trúng nút; ảnh cho thấy menu bị cắt ngang ở mép sidebar. Phần chữ/hit area Cài đặt và Đăng xuất bị mất dù yêu cầu dùng được khi thu gọn. Render popup ở lớp không bị ancestor clip hoặc tổ chức lại vùng scroll/overflow, giữ anchor và bàn phím. Không chỉ tăng z-index.

### P7-03-F02 — [P2] Drawer điều hướng mobile không quản lý focus ở cả trạng thái đóng và mở

`src/components/app-sidebar.tsx:104–123`, `:167–174`: chỉ dịch aside ra ngoài viewport và khóa body; không vô hiệu hóa tab stops khi đóng, không chuyển/bẫy focus khi mở và không trả focus khi đóng. `R03-B02`: Tab thứ hai đi vào link trang chủ ở aside có right=0, ngoài màn hình. `R03-B03`: sau mở drawer, Tab sang “Mở tìm kiếm tri thức” ở header nền; Escape vẫn để focus ở đó. Sửa modal semantics/inert/focus containment/return; kiểm resize sang desktop, đổi route và Settings mở từ drawer, không để hai focus trap hoặc hai khóa cuộn xung đột.

### P7-03-F03 — [P2] Đóng Settings làm mất focus

`src/components/settings-drawer.tsx:42–48`, `:87–96`; `src/components/app-shell.tsx:77–81`: shell không truyền triggerRef. Drawer ghi nhớ menuitem Cài đặt, nhưng menuitem đã bị unmount khi mở drawer. Nút đóng/backdrop chỉ trả focus qua triggerRef không tồn tại; cleanup cũng không khôi phục opener. `R03-B04` xác nhận sau click Đóng cài đặt, activeElement là BODY. Lưu avatar opener còn tồn tại và khôi phục khi đóng theo các cách; không dựa vào menuitem đã bị xóa. Probe OS reduced-motion `R03-B05` chỉ xác nhận focus còn trong dialog; không chứng nhận toàn bộ thứ tự Tab/Shift+Tab, đặc biệt selector hiện còn lấy checkbox disabled.

### P7-03-F04 — [P2] Chuyển cảnh chưa có nửa đi vào của màn đích

`src/components/login-form.tsx:104–120`, `src/components/login-scene.tsx:17–26`, `src/components/app-shell.tsx:21–34`: login trượt ra, đợi timer 600 ms rồi mới `router.replace`; AppShell chỉ có state trượt ra khi logout, mặc định mount tại translate 0. LoginScene cũng không có trạng thái đi vào từ trái sau logout. Vì vậy chưa thực hiện cặp màn ra/vào hai chiều theo yêu cầu. `R03-B06` quan sát AppShell thật trong fixture mount ở translate=0, transform=none, animations=[]. Đây là kiểm mount cộng với đọc source, **không** là bằng chứng đã chạy auth/route transition thật. Cần cơ chế phối hợp lifecycle/navigation, tín hiệu kết thúc/cancel và kiểm timeline vào/ra; không giữ dữ liệu phiên đã logout để chạy hiệu ứng, không sửa auth contract/guards.

### P7-03-F05 — [P2] Settings Drawer chưa thực sự trượt mở/đóng

`src/components/settings-drawer.tsx:99–120`: khi đóng trả null, khi mở mount thẳng ở vị trí cuối; class transition không tạo chuyển động nếu không có trạng thái transform ban đầu/kết thúc. `R03-B08`: animations=[], transform=none, translate=none. Cần vào/ra khoảng 320 ms, hỗ trợ cancel/unmount và reduced motion 0 ms, đồng thời giữ focus và scroll lock đúng trong lifecycle.

### P7-03-F06 — [P2] Các nhánh lỗi còn đưa thông điệp backend thô ra UI

`src/components/login-form.tsx:81–99` lấy `body.error` cho 403/500 và các status không map; `src/components/account-menu.tsx:135–143` lấy trực tiếp `body.error` cho logout. Ba probe độc lập gửi sentinel tổng hợp qua login 403, login 500, logout 500 đều thấy sentinel trong alert. Không phải XSS vì React escape text; vấn đề là vi phạm thông điệp tiếng Việt an toàn và có thể hiển thị chi tiết backend không dành cho người dùng. Map status/code vào thông điệp cục bộ, có fallback an toàn với non-JSON/sai hình dạng; không hiển thị raw body/stack.

### P7-03-F07 — [P2] Logout chỉ dùng response.ok làm tín hiệu thu hồi phiên

`src/components/account-menu.tsx:121–134`: mọi HTTP thành công đều kích hoạt chuyển cảnh, không kiểm contract redirect của logout. Probe direct200, redirected=false vẫn gọi callback thành công. Đây là counterexample synthetic cho thiếu kiểm contract; không khẳng định handler thật hiện trả direct200. Prompt đã yêu cầu không xem response.ok/URL/status0 riêng lẻ là đủ. Xác định và kiểm tín hiệu phù hợp với 303-follow/native flow thực tế; nếu không thể chứng minh trong contract hiện có, dùng native fallback an toàn và ghi giới hạn motion. Không sửa endpoint hoặc dùng `redirect: manual` rồi coi opaque status0 là thành công.

### P7-03-F08 — [P2] Timer logout tiếp tục điều hướng sau khi component unmount

`src/components/account-menu.tsx:130–133`: timeout không có handle/cleanup hoặc bảo vệ async result sau unmount. Probe mock thành công, unmount rồi advance clock 601 ms vẫn thấy `router.replace('/login')`. Điều hướng cũ có thể can thiệp lượt navigation mới. Dọn timer/listeners và bỏ response cũ phù hợp; kiểm cả request resolve muộn và unmount, không chỉ timer đã tạo. Không đổi thời hạn để làm test xanh.

### P7-03-F09 — [P2] Mất khả năng logout khi JavaScript không hoạt động

`src/components/account-menu.tsx:152`, `:213–225`: fallback form nằm trong menu chỉ mở bằng React; isOpen=false khiến toàn menu không có trong SSR. Form sr-only/aria-hidden cũng không phải đường fallback người dùng truy cập được. `R03-B07` tải AppShell fixture với JavaScript tắt: 0 form logout. Sidebar trước thay đổi có native logout POST. Giữ đường logout native sử dụng được, cùng guard/cookie/303 hiện có; không thêm GET mutation.

### P7-03-F10 — [P2] Bật giảm chuyển động không có tác dụng khi storage bị chặn

`src/lib/use-reduced-motion.ts:17–24`, `:66–76`: giá trị user chỉ đọc từ localStorage; setter catch lỗi ghi nhưng không giữ preference trong bộ nhớ. Probe chặn getItem/setItem, bật tùy chọn, hook vẫn trả false. Đây là lỗi áp dụng lựa chọn trong lượt hiện tại, không chỉ mất persistence giữa các lượt. Giữ fallback trong bộ nhớ và đồng bộ subscriber hiện tại; OS reduce vẫn luôn thắng, không sửa ThemeProvider/prepaint đã đạt.

## Kiểm chứng độc lập

- **105/105 mục hash bàn giao khớp**: 84 evidence files, 19 key/frozen files, report và index. Report/index SHA khớp attachment. Không có bằng chứng mã nguồn cuối hoặc evidence hiện tại bị tráo.
- **62/62 unit cases bàn giao PASS**, gồm 29 history/states hồi quy và 33 cases còn lại; **4/4 profile cases PASS**. Bốn profile tests thực tế chỉ kiểm identities, không kiểm fixture generation như phần mô tả mở rộng trong bàn giao.
- **6/6 probe unit bổ sung FAIL** ở hành vi mô tả F06/F07/F08/F10. Không cộng lần chạy lại thành ca mới. Lượt unit đầu có ba lỗi selector reviewer do tên truy cập thực là “Đăng xuấtĐăng xuất” từ icon + text; sửa locator trong probe, giữ source/log/results trước và kết quả v2. Ba FAIL ban đầu này không dùng làm bằng chứng lỗi logout.
- Browser cuối: **16 identities đủ, 9 PASS / 7 FAIL, exit 1**. Tám ca bàn giao đều PASS; tám probe reviewer có 1 PASS / 7 FAIL. Không đổi aggregate thành PASS vì các ca cũ xanh. Các FAIL mới là R03-B01/B02/B03/B04/B06/B07/B08; B05 chỉ kiểm containment khi OS giảm chuyển động.
- **Lint 12 product files và repository typecheck exit0.** Các `.mjs` profile không được TypeScript bao phủ; đã đọc và thực thi riêng. Không cài dependency hoặc chạy npm scripts tự đọc env.
- Browser cuối: `teardownSuccess=true`, `childRunClean=true`, `isolationVerified=true`, `portFreeAfter=true`; page/console/CSP errors đều 0, lifecycleErrors rỗng. No-DB scan 13 PIDs, dbConnections=[]; `loadedEnvFiles=[]`; browser chặn network ngoài origin và API/mutation không thuộc dữ liệu tổng hợp của kiểm thử.
- Hai phép đo title Settings light/dark tái lập 14.17:1/14.19:1. Không suy từ hai tiêu đề thành tương phản toàn bộ login/sidebar/drawer. Đã xem ảnh login và ảnh menu clipped; chưa có so sánh trước/sau đầy đủ với prototype trên mọi viewport/theme. Wordmark logo trên nền sidebar sáng hiện rất tối trong ảnh; kiểm lại theme-aware typeColor và các chữ phụ trong lượt sửa.

Browser cuối: `docs/reviews/evidence/phase7-package03-codex-review-01/browser-runs/phase7-package03-review-2026-11-03T06-52-09-273Z/`.

Các lượt không dùng để suy lỗi sản phẩm được giữ nguyên:

- Run01 dừng trước spawn vì sandbox không cung cấp snapshot tiến trình Windows. Run02/03 chạy với quyền đọc OS cần cho ownership; không bypass guard hoặc đổi deadlines.
- Run02 giữ raw FAIL: hai ca cũ bị thao tác quá sớm; có cảnh báo hydration do caret style của Playwright xuất hiện trên DOM trước hydration. Run03 bổ sung chờ React gắn handler trước screenshot/click, cảnh báo hết. Không quy các cảnh báo caret đó cho mã nguồn sản phẩm.
- R03-B06 của run02 dùng returnTo fixture `/phase7-03-shell`, bị sanitizer đúng đắn chuyển thành `/app` rồi auth redirect về login. Không coi đây là lỗi sanitizer hay lỗi route sản phẩm. Run03 kiểm mount AppShell thật để xác minh thiếu cơ chế entrance; auth/navigation integration vẫn PENDING.

## Bằng chứng và bảo toàn cần đính chính

**E01 — Baseline và diff:** bốn hash trước sửa của login/page, login-form, app-sidebar, top-bar trong Report §5.2 trùng git HEAD, nhưng khác source đã review Gói 2B trong dirty tree. Dùng HEAD không chứng minh bảo toàn baseline thực tế. Giá trị trước từ snapshot review 2B lần lượt:

- login/page: `BF0B1792FC86155171C3C54693AC23EB5C995E90A3C81F3EA7C7FD28A582D38D`.
- login-form: `BC55F3A31E68BD42AC1CD9947C13ED87DC1D75BAEE308C1544BE94B7076CDB12`.
- app-sidebar: `891DD12F790C5E94C1B32D83BBBC77DA6E384279CFEAF2639866B67B0A13BC6A`.
- top-bar: `F7173B5FB10786C97E86066D84626DFEF55B51D9E2AB18123D4243D7E021808F`.

Reviewer đối chiếu 3,499 entries của review 2B: chỉ 7 file cũ đổi (6 product files thuộc Gói 3 và login-form.test), không phát hiện đổi khác trong inventory đó. Đây là snapshot mốc 2B, không tự thay thế inventory-before triển khai Gói 3 bị thiếu. Giữ report/diff gốc; phát hành đính chính mới, không bịa snapshot trước. Inventory-after không đủ chứng minh toàn bộ lịch sử dirty tree trước/sau.

**E02 — Env:** inventory-after của Gemini có entry `.env.local`; `work/phase7/package03/inventory.mjs` duyệt repo không loại `.env*`, gọi readFileSync để băm từng file. Vì vậy tuyên bố “không đọc .env” không được hỗ trợ. Không thấy nội dung secret thô trong phần evidence đã kiểm; reviewer không mở env thật. Sửa helper để loại env/credentials trước mọi đọc bytes và sửa câu kết luận; không đưa hash/env contents mới vào evidence.

**E03 — Process audit:** `work/phase7/package03/process-audit.mjs` kiểm bind cổng, nhưng gán `leakedProcessesCount:0`, `clean:true` cố định. Cổng trống không chứng minh hết tiến trình. Dẫn ownership/actual-exit/finalCheck thật từ lifecycle manifest hoặc audit theo đúng PID + creation identity; fail/unknown phải được phản ánh trung thực. Ownership của browser reviewer cuối xác nhận owned processes gone; không dùng giá trị hardcode để chứng nhận lịch sử khác.

Cần bổ sung bằng chứng đúng phạm vi: mobile Settings, OS/user reduce, focus restore/containment, drawer vào/ra, logout lỗi và lifecycle, timeline hai chiều, đối chiếu ảnh thiết kế, raw exits/durations và fixture/source hashes. Tám ca hiện tại chỉ kiểm một phần các nội dung tên ca mô tả (P7-03-04 kiểm class ra; P7-03-08 không bật switch reduce, không logout hoặc đo mobile width). Không cần sửa test bằng skip/tolerance để khớp tuyên bố.

Auth integration DB synthetic15432 vẫn **PENDING** đúng giới hạn đề bài cho phép; không ép mở DB, đọc credentials hoặc fake server success để khép finding. Giữ auth/session/API/returnTo/authorization/CSP/guard và toàn bộ kết quả 2A/2B đã đạt. Reviewer chỉ thêm probes/evidence/verdict/prompt sửa; không sửa app hoặc hồ sơ/evidence cũ. Preservation-before/after và git status đối chiếu trong `audit.json`.

## Bàn giao sửa

Prompt Gemini: `docs/reviews/PHASE7_PACKAGE03_GEMINI_FIX_PROMPT_01.md`. Sửa trong Gói 3, tạo Report02/evidence mới rồi dừng cho Codex review vòng tiếp theo. Không mở Gói 4–6.

Evidence reviewer: `docs/reviews/evidence/phase7-package03-codex-review-01/`; scripts/probes/config: `work/phase7/codex-review-package03-01/`. Chỉ mục `SHA256SUMS.json` ghi riêng evidence-relative và workspace-relative paths để kiểm lại được.
