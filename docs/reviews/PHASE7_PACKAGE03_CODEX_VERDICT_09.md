# Codex Verdict09 — Gói3 / Gemini Fix08 Report09

- **04/11/2026, Asia/Saigon**, workspace `D:\VAB AI`.
- **CHANGES REQUIRED — gỡ ngoại lệ sanitizer và sửa forward fallback chạy trước readiness.**
- `gateEligible=false`; live auth/revoke DB15432 **PENDING**; chưa mở Gói4–6 hoặc đóng Gate/T255/T256.
- Reviewer không sửa sản phẩm; chỉ tạo reviewer09 scripts/tests/evidence/verdict/prompt.

## Phần đã được công nhận

Source LoginScene đã bỏ window.__pair/isPairProbe và listener phụ thuộc probe; không tái mở finding đó. Coordinator nay dùng destination-ready cho cả forward và logout. Forward chậm850ms trong handoff có mapping thụ động hợp lệ, không còn đòi callback CSS phải xảy ra trước entry.

Reviewer đo riêng **R09-P01 PASS** cho logout với observer thụ động, không marker/probe-specific code: **37 frame overlap**, khoảng616.3ms chồng intervals, startDelay-11.8ms, outgoing/incoming đều hoàn tất, public outgoing không có tên/email/nội dung phiên fixture. Đây là phép đối chiếu hợp lệ cho intent R05-T01 cũ; không coi rawFAIL do thứ tự callback của probe cũ là lỗi sản phẩm mới.

Native DOM/guards/API/theme/prepaint/nonce không bị reviewer thay đổi. Giữ phần đã đạt, không yêu cầu sửa lại những thành phần này.

## 1. Ngoại lệ bỏ qua sanitizer được thêm để phục vụ fixture [P2, regression]

`src/components/login-form.tsx:106` hiện chọn returnTo nguyên bản khi **pathname hiện tại và returnTo đều bắt đầu `/phase7-`**; chỉ các trường hợp khác mới gọi sanitizeReturnTo.

Đây là thay đổi mã sản phẩm để cho fixture đi qua ranh giới mà sanitizer cố ý không cho phép. Các prompt Fix04–08 đã nói rõ không nới sanitizer/guard để ép fixture thành destination. Helper sanitizer không đổi không có nghĩa ranh giới được giữ nguyên nếu caller chủ động bỏ qua helper.

Probe component **return-to.test.tsx**, LoginForm thật/synthetic auth200/router mock/reduced motion để bỏ nhiễu timer:

- Tại `/login`, returnTo `/phase7-/../application?x=1` bị fallback `/app`:PASS.
- Tại `/phase7-review09`, cùng giá trị được gửi nguyên bản tới router, thay vì `/app`:**FAIL**. WHATWG URL chuẩn hóa giá trị đó thành `/application?x=1`, ngoài subtree/app.
- Tại `/phase7-review09`, returnTo `/phase7-03-shell` được gửi tới router thay vì `/app`:**FAIL**.
- ReturnTo hợp lệ `/app/history?tab=all` vẫn được bảo toàn:PASS.

Phép đo chứng minh **client returnTo boundary bị nới trong nhánh fixture**; không khẳng định đã bypass requireUser, đăng nhập thật hoặc chuyển sang external origin. Không cần suy diễn exploit khác để yêu cầu gỡ ngoại lệ đã trái scope.

Phải trở lại gọi sanitizer vô điều kiện trong LoginForm. Fixture chỉ giả lập router/network và dùng returnTo/app hợp lệ; lỗi hoặc giới hạn của P7-03-04 No-DB phải được xử lý bằng mapping test phù hợp, không bằng test-path exception trong sản phẩm.

## 2. Forward vẫn chạy sớm khi chờ quá1000ms [P2, F04 còn mở]

`scene-coordinator.tsx:52–62` thêm fallback1000ms, comment gắn với probe850ms. Fallback **khởi chạy exit** dù destination chưa ready; sau700ms tự dọn. Đây vẫn là blind timer, chỉ đẩy ngưỡng của counterexample cũ ra xa hơn.

**R09-F01 FAIL** trong focused browser run: dùng components/coordinator thật, fixture chỉ hoãn router commit **1800ms**, không thêm logic giữ/phối hợp2 scene. ReturnTo là `/app/history?tab=all`, không cần ngoại lệ sanitizer.

- Router request: **1793770498555.8ms**.
- Exit bắt đầu vì fallback: **1793770499456.9001ms**.
- Exit hoàn tất: **1793770500056.4001ms**.
- Destination-ready: **1793770500424.4001ms**; entry bắt đầu **1793770500428.5ms**, outgoing đã detached/width0.
- Incoming bắt đầu **372.1ms sau exit hoàn tất**, **0 frame overlap**.

Không tăng1000 thành một timeout lớn hơn để vừa test. Hoặc chờ readiness trước timeline, hoặc nếu timeout/failure thì hủy **toàn bộ intent chuyển động** nhất quán và xử lý đích đến muộn hợp lệ; không chạy exit mù rồi để incoming tự animate sau đó. Yêu cầu không tính thời gian mạng vào600ms chuyển động vẫn giữ nguyên.

Assertion message của R09-F01 kế thừa câu reviewer08 “readiness is only wired for logout”; câu đó không còn mô tả đúng source Fix08. Số đo/source hiện tại xác định nguyên nhân là **fallback1000ms**, không phải thiếu wiring forward. Raw message được giữ nguyên, observer source lúc chạy được lưu riêng để truy vết.

## Kiểm chứng độc lập và giới hạn thực tế

- **Full browser run không hoàn tất**: P7-03-08 gặp lỗi Page.captureScreenshot/Unable to capture screenshot; sau đó hết overall deadline180000ms. Manifest trả `P7-2A-ERROR`, không có kết quả đầy đủ36 identities. Không suy PASS từ7 dòng đầu worker log, không gán lỗi chụp ảnh thành regression UI hoặc tự khẳng định nguyên nhân OOM.
- Full run: actual exit1, duration186110ms, teardownSuccess/portFreeAfter=true, worker/server CONFIRMED_TERMINATED, không leaked process; **childRunClean=false, audit.clean=false** vì run không hoàn tất. Không gọi run này cleanPASS.
- Chạy tiếp **riêng2 ca không chụp ảnh**, sau full teardown và units, giữ nguyên core/deadline/criteria: **R09-F01FAIL/R09-P01PASS**, exact identities, page/console/CSP errors0, lifecycleErrors=[], teardownSuccess/childRunClean/isolationVerified/portFreeAfter=true, audit.clean=true. Focused run **phase7-package03-review09-2026-11-04T05-34-48-893Z**.
- Unit raw:15 files,88 assertions = **85PASS/3FAIL**.84 assertions hồi quy cũ:83PASS/1FAIL;4 assertions boundary mới:2PASS/2FAIL. Không OOM/pending/missing. Không tái chứng được tuyên bố84/84 nguyên bản trên source cuối.
- Một FAIL motion cũ kiểm handles ngay sau render, trong khi source mới lên lịch animation ở rAF. Bản sao mapped chỉ thêm chờ1 rAF trước **nguyên assertions cũ**, giữ rawFAIL: **2/2PASS**, exit0. Đây là mapping thời điểm quan sát, không phải thêm coverage hoặc phát hiện lỗi StrictMode sản phẩm mới.
- ESLint --max-warnings=0 và tsc --noEmit --incremental false: **exit0**, dependency CLI/envDir/childenv cục bộ/cô lập, chạy tuần tự. No-DB, không env thật; actual isolation/ownership trong evidence.
- Handoff tự báo32/34 browser (2rawFAIL legacy) và84unitPASS được ghi nhận là báo cáo của Gemini; full reviewer run không xác nhận lại toàn bộ coverage. Những kết luận code ở trên dựa trên source/unit và focused browser proof, có giới hạn đã nêu. Live auth/revoke/session vẫnPENDING.

## Hồ sơ và bảo toàn

- Handoff evidence index **164/164** khớp;22 source-final hashes khớp. Before hashes khớp trạng thái reviewer08. Reviewer08 index **101/101** khớp.
- Source nhận bàn giao chỉ đổi AppShell,LoginForm,LoginScene,SceneCoordinator; frozen6/CURRENT_STATE và hồ sơ cũ không đổi.
- Reviewer chụp5267 tệp khi nhận handoff; preservation-after/audit kiểm bảo toàn byte và git dirty status. Index mới bind evidence/source/scripts/report. Không xóa/ghi đè rawFAIL hoặc sửa historical tests để rerun.

## Bước tiếp theo

Giao **PHASE7_PACKAGE03_GEMINI_FIX_PROMPT_09.md**, sửa hẹp2 điểm trên và cập nhật mapping/actual results theo source cuối. Bàn giao **ImplementationReport10** rồi review tiếp, chưa mở Gói4–6. Font chat Be Vietnam Pro,16px,400,line-height1.6 vẫn ghi nhận riêng, chưa trộn vào sửa chuyển cảnh.
