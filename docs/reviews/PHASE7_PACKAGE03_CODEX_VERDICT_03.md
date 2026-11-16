# Codex verdict — Phase 7 Gói 3 Gemini, vòng 03

Ngày **03/11/2026**, Asia/Saigon. Review Report03 / `VAB-AI-P7-PACKAGE03-GEMINI-FIX02`, prompt Fix02 và attachment. Reviewer không sửa sản phẩm.

**Verdict: CHANGES REQUIRED — chưa nghiệm thu Gói 3.** Đã kiểm lại **74/74 cases bàn giao PASS**, ESLint/typecheck PASS. Các sửa sidebar/events, modal phối hợp, native logout mobile và storage sync đã có trong source. Còn lỗi ở vòng đời motion, ràng buộc origin của logout và helper audit; Report03 cũng có hash/coverage sai. Browser độc lập bị lỗi hạ tầng, nên vòng này **không xác nhận độc lập 21/21 browser PASS** của Gemini. Chưa mở Gói4–6; `gateEligible=false`; không đóng T255/T256/Gate hoặc production readiness.

## Phần đã cải thiện và căn cứ

- Sidebar dùng lại A/V-Line, bỏ nav Cài đặt thừa, nút Cuộc hội thoại mới màu xanh đặc, marker dùng translateY. Listener `app:conversations-updated`/`app:new-conversation` được phục hồi; unit event probe reviewer02 PASS (**F11/F12** trong phạm vi source/component đã kiểm).
- `handleOpenSettings` đóng mobileNav trước khi mở Settings; opener ẩn được fallback về topbar; source đã bỏ cạnh tranh hai traps trong luồng được nêu. Report Gemini có browser PASS cho luồng đó; reviewer vòng03 chưa tái lập browser, nên **F02 source sửa đúng hướng, runtime dùng kết quả self-check có giới hạn**, không tuyên bố tái đo độc lập.
- Có noscript logout POST ở TopBar ngoài aside mobile; source giải quyết nguyên nhân form bị invisible (**F09**). Browser usability vòng03 chưa đo lại độc lập.
- Motion hook tách memory fallback khi storage bị chặn và xử lý StorageEvent; cả fallback cũ và sync counterexample reviewer02 đều PASS (**F10**).
- Hai counterexamples logout của review02 (/app redirect, /login-diagnostic direct200) đã PASS. Có guard redirected AND exact pathname; còn thiếu origin ở F07 dưới đây.
- OS reduce được đọc đồng bộ trước animate; AppShell có handle/cancel, marker one-shot và có xử lý StrictMode tốt hơn. Các điểm còn thiếu của LoginScene/exit drawer không được chứng minh chỉ bằng việc những probe cũ xanh.
- Handoff index **70/70 mục khớp**: 50 evidence entries +20 key/frozen files. Source cuối khớp index. Before inventory4,308 / after4,372 entries, không có env; `source-hashes-before.json` khớp mốc reviewer02. Các before/after này hữu ích và đã được reviewer đối chiếu, không dùng git HEAD thay dirty tree.

## Findings còn cần sửa

### P7-03-F04/F13 — [P2] Login entry bị StrictMode hủy và không được tạo lại

`src/components/login-scene.tsx:23–25`, `:46–58`: effect gán `hasAnimatedRef.current=true` ngay trước khi chạy animation; cleanup gọi cancel. Lần effect setup kế tiếp của StrictMode thấy ref=true nên return. Query flag cũng đã bị xóa ngay ở lần đầu. Kết quả có thể là **đã gọi animate, nhưng không còn animation sống để vẽ chuyển cảnh**.

Component probe mới render **LoginScene sản phẩm thật trong React.StrictMode**, chỉ thay WAAPI bằng handle quan sát cancel/finish: đã có handle được tạo nhưng sau effect replay không còn handle active. **FAIL**, không phải lỗi selector hoặc timeout. Đây là kiểm vòng đời React với WAAPI giả lập, chưa là quan sát chuyển động native browser trong lượt này. Next docs cục bộ `reactStrictMode.md` xác nhận App Router mặc định bật StrictMode trong dev.

Giữ intent qua effect replay và chỉ tiêu thụ/đánh dấu hoàn tất theo lifecycle phù hợp, không để cancel làm mất entry vĩnh viễn. Không tắt StrictMode hoặc thay probe thành chỉ đếm animate calls. Cần chứng minh các pose trung gian, hoàn tất và cancel/reduced-motion đúng. LoginForm/AccountMenu vẫn đợi600ms trước navigation, màn đích lại animate600ms khi mount; chưa có bằng chứng đạt cặp ra/vào chung timeline600ms của thiết kế. Không ghi đã đạt đồng thời chỉ vì cả hai bên có duration600.

### P7-03-F13 — [P2] Bật giảm chuyển động trong khi Settings đang đóng không dừng exit animation

`src/components/settings-drawer.tsx:64–88` tạo biến local `anim` cho exit, không lưu vào ref. Các cleanup/reduce handlers ở `:120–131` chỉ cancel `drawerAnimRef` của entrance. Khi OS/user reduce chuyển sang true trong320ms đóng, exit cũ vẫn chạy và onClose vẫn phụ thuộc onfinish của nó.

Component probe: mở drawer → click Đóng → phát OS reduce=true trước exit finish. Handle exit vẫn active và onClose chưa gọi: **FAIL**. Cần quản lý riêng hoặc chung tất cả handle entrance/exit, cancel/finish đúng khi reduce/unmount, hoàn tất close/focus/scroll an toàn. Không thêm delay để chờ animation cũ dù user đã yêu cầu giảm chuyển động.

### P7-03-F07 — [P2] Final URL logout chưa được giới hạn origin

`src/components/account-menu.tsx:138–151` parse URL và kiểm redirected + pathname nhưng không so parsed.origin. Counterexample unit mới: `ok=true, redirected=true, url=https://review-synthetic.invalid/login` vẫn phát callback chuyển cảnh thành công. Đây là response tổng hợp để kiểm contract; không phải bằng chứng browser đã truy cập origin ngoài hoặc đã khai thác auth, và không thay đánh giá CSP/backend hiện có.

Prompt Fix02 yêu cầu parse origin/path chính xác. Ràng buộc final origin theo origin/canonical contract hợp lệ, giữ xử lý URL lỗi và các lỗi HTTP/network. Không sửa endpoint/cookie/303/guard để làm animation PASS. Auth thu hồi phiên thật vẫn PENDING.

## E01/E03 và tính toàn vẹn hồ sơ

**E01: hash nguồn trong Report03 sai, index nguồn cuối đúng.** Cả **7/7 hash ở §4.2 Report03** không khớp bytes hiện tại hoặc key source hashes trong index cùng lượt. Các giá trị đúng từ đọc bytes:

- app-shell: `B97239B0C04128F8B23056D65918A4EA9BC9253F2CABDF6583BE23E879B4574A`.
- app-sidebar: `E1AB9E5F398537578CDDB84D933BC464A5C792D422542479E554565B3CB0E364`.
- top-bar: `3F9159C0066E08B40C789B29D4E837BA0150F0197F8737FD8398711A8E94A3CF`.
- account-menu: `238648FA4786A834044B46C0AB3E13F0E0346C1279BE9C8A7D19132DACBBFE60`.
- settings-drawer: `9D7E7D6E71790459C407A24C9C47A46A58AC4FD32BC1DB043C5287D1AE09FA6F`.
- login-scene: `FB46E7CB5E132AEC1847EAC9601971FAC427E55439EB99515B86EA623E996330`.
- use-reduced-motion: `98B9A4BA22D8BB7676FB592F3E38895BA9A5E30FC650FA0625CD3EB585A7D89B`.

Không suy đoán nguyên nhân sai hash và không xem là bằng chứng source bị tráo: index70/70 vẫn khớp. Đính chính bằng report mới sinh từ dữ liệu hash thực, không ghi đè Report03. Đính chính bảy hash cột Report01 trong Report02 của vòng trước vẫn chưa được trình bày rõ ở Report03.

**Coverage bảng browser Report03 không khớp tests thực.** Ví dụ P7-03-03 trong manifest là login mobile/401/503/password toggle, nhưng report ghi Help Shift+Tab; P7-03-04 là login outgoing class, report ghi Help contrast; R03-B04 là Settings focus restore, report ghi logout500. P7-03-05 kiểm width256 chứ không phải260 như report. Chi tiết đối chiếu nằm trong `report-test-names.json`. Số21 PASS của manifest Gemini không tự chứng minh những nội dung tên ca được viết khác trong report. Lấy title/identity từ manifest thật và ghi riêng assertions thực đã chạy.

**E03 chưa fail-closed đầy đủ.** Hai fault probes mới import trực tiếp **Fix02/process-audit.mjs**, không dùng helper cũ: ownership có `finalCheck.verified=true` nhưng không records, hoặc có root record lỗi/confirmed=false/missing PID, đều trả `clean=true` (**0/2 PASS**). Audit cần validate records/shape/identity/outcomes/actual exits và các proof bắt buộc; không chỉ tin verified flag. Wrapper Fix02 vẫn tính verdict/exit trước audit, không dùng `audit.clean`; summaries/audit ở root vẫn ghi flag w. Điều này chưa đáp ứng yêu cầu mỗi run write-once và audit lỗi phải làm FAIL.

**Helper Fix01 cũ đã bị sửa.** So snapshot reviewer02 và inventory-before/after Fix02, `work/phase7/package03-gemini-fix01/process-audit.mjs` đổi bytes trong lượt này. Hai process-audit tests cũ vẫn import helper Fix01; vì vậy phần74 PASS bao gồm kiểm helper cũ vừa bị sửa, không tự chứng minh helper Fix02. Không sửa probes reviewer01/02, nhưng đã sửa dependency lịch sử của chúng, trái yêu cầu giữ handoff cũ. Ghi rõ đính chính; kiểm helper mới bằng tests/config mới đúng import. Nếu có bản gốc khớp hash reviewer02 thì phục hồi đúng bytes, nếu không có thì ghi thiếu bản gốc và không bịa lịch sử “không thay đổi”.

Không có bằng chứng process leak ở lượt Gemini chỉ từ các fault probes này; đây là counterexamples synthetic của audit. Source/helper/fault result và actual process audit là các loại bằng chứng khác nhau.

Raw unit/static logs, commands/exits/durations của các lượt Gemini ban đầu vẫn không nằm trong50-file evidence index, và report/script/config mới chưa được bind đầy đủ như yêu cầu. Reviewer có raw kiểm chứng riêng cho source hiện tại; không dùng nó để phục hồi hoặc làm PASS lịch sử đã thiếu logs.

## Kiểm chứng reviewer03 và giới hạn browser

- **74/74 cases bàn giao PASS, exit0**. Không cộng thêm2 process cases lần nữa: chúng đã nằm trong74. Các6 unit reviewer01 và4 reviewer02 đều PASS ở phạm vi assertions cũ.
- **2 motion probes mới FAIL, exit1** như hai finding lifecycle trên; **1 origin probe mới FAIL, exit1**; **2 audit shape probes mới FAIL, exit1**. Không cộng các lượt chạy thành cases mới.
- ESLint toàn src/components và hook motion: **exit0**. Repository tsc --noEmit --incremental false: **exit0**. `.mjs` audit/profile được kiểm qua runtime/probes, không coi là được tsc bao phủ.
- Browser đầy đủ dự kiến24 identities **không kiểm được UI**: trang đầu `ERR_INSUFFICIENT_RESOURCES`, sau đó Target crashed/browser closed và Playwright internal unhandled rejection. Raw aggregate **FAIL/exit1**, childRunClean=false; owned teardown của lượt này=true. Các24 FAIL do browser không thực thi không được tính thành24 lỗi sản phẩm. Isolation vẫn đạt và portFreeAfter=true.
- Profile chẩn đoán riêng3 motion cases, giới hạn renderer1/disable GPU nhằm giảm nhu cầu tài nguyên, **dừng trước browser run command vì worker ownership bind unavailable**. Không chạy được3 cases; raw FAIL/exit1, teardownSuccess=false/childRunClean=false. Không nới ownership/deadline/timeout hoặc sửa core để vượt guard. Đây là diagnostic subset, không thay lượt24 identities hoặc lượt21 Gemini.
- Hậu kiểm chỉ đọc lúc08:32:21Z không còn PID21336 worker, PID6872 server, PID22272 descendant của diagnostic. Manifest không có worker-run stage; không có evidence Chromium được launch ở diagnostic. Quan sát PID hiện tại không đổi verdict teardown fail lịch sử thành PASS.
- Snapshot hạ tầng ghi khoảng1.6GB physical/0.93GB virtual free sau diagnostic; browser đã báo thiếu tài nguyên. Đây là quan sát để chẩn đoán, **không chứng minh root cause duy nhất**. Không dừng app/peer processes, sửa pagefile, cài dependency, hoặc thay cấu hình hệ thống.
- @next/env loadedEnvFiles=[] và no-DB isolation theo manifest. Reviewer không đọc env thật, không truy cập DB15432/5432/cloud và không thay guard. Browser mới chưa quan sát các pose, nên kết luận motion ở vòng này dựa trên source + component probes; cần browser lại sau sửa trong điều kiện hạ tầng đủ.
- Hash index reviewer02 **59/59 giữ nguyên**. Trong3,756 files preservation mốc reviewer02,8 product/test files và1 helper Fix01 đổi; không thấy đổi khác trong snapshot. Six frozen/CURRENT_STATE/backlog/auth/API được bảo toàn trong phần đã theo dõi. Reviewer03 chụp preservation3,879 entries trước/sau; kết quả nằm trong audit.json.

Evidence mới: `docs/reviews/evidence/phase7-package03-codex-review-03/`. Scripts/config/probes: `work/phase7/codex-review-package03-03/`. Giữ toàn bộ raw FAIL, source của browser suite run01 và diagnostic metadata. Không sửa app trong lượt review.

## Bàn giao sửa hẹp

Prompt: `docs/reviews/PHASE7_PACKAGE03_GEMINI_FIX_PROMPT_03.md`. Sửa motion/origin/audit và hồ sơ còn mở; giữ các phần đã đạt, xuất Report04/evidence mới rồi dừng. Không mở Gói4–6. Không tự tuyên bố “an toàn100%”, “không rò rỉ bộ nhớ” hoặc hoàn tất toàn bộ Gói3 khi chưa có phép đo/kiểm tương ứng.
