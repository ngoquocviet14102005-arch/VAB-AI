# Codex Verdict02 — Gói 4 / Gemini Fix01 Report02

- 04/11/2026, Asia/Saigon; workspace `D:\VAB AI`.
- **CHƯA CHẤP NHẬN Gói 4.** Bản sửa có tiến bộ thực, nhưng các phản ví dụ độc lập vẫn thất bại trên đúng source bàn giao.
- F03 đã xử lý; F04 đã bổ sung tab pattern. F01/F02/F05/F06/F07 còn phần cần sửa hoặc kiểm chứng, nêu dưới đây.
- `gateEligible=false`; Gói 3 giữ nguyên, Gói 5–6/live integration/Gate chưa mở. Reviewer chỉ thêm tests/scripts/evidence/verdict/prompt, không sửa sản phẩm.

## Đối chiếu bàn giao

- **32/32 source-final hashes khớp**, **20/20 evidence hashes/kích thước khớp**. Source/asset trong isolated app-root của lượt Gemini cuối khớp bản hiện tại với các file đã đối chiếu.
- So với before Fix01, 3 file được theo dõi thay đổi: ChatWorkspace, SourceViewer, globals.css. 29 file còn lại trong danh sách 32 khớp before, gồm font, AppShell/LoginScene, bộ frozen tài liệu/schema/CURRENT_STATE gốc và các file auth được theo dõi. Test chat cũng có sửa, được report nói tới nhưng không nằm trong danh sách 32.
- 9 tệp evidence của Implementation01 vẫn khớp index cũ. Route `src/app/(test)/phase7-chat-fixture` đã được gỡ. Fixture Gói 3 vẫn có thể tồn tại; không yêu cầu xóa nó.
- Handoff browser có **8/8 PASS** trong run `phase7-package04-fix01-2026-11-04T08-46-35-466Z`, duration33740ms, isolation/ownership/teardown audit sạch, không env file được load, không DB thật. Ghi nhận đây là kết quả tác giả cho đúng các assertions đã chạy, không phải reviewer đã tái lập toàn bộ 8 ca.
- F03: wrapper entry riêng và button hover riêng đã giải quyết xung đột transform; handoff đo hover Y=-3px/icon X=2px. F02 phần task cards đã nối data attribute vào root. F04 có tablist/tab/tabpanel, roving focus và handlers Arrow/Home/End; unit ArrowLeft/Right đạt. Không yêu cầu viết lại các phần này.
- F05: nút gửi đã dùng foreground token đúng; handoff đo light7.14:1/dark7.61:1 cho nút gửi. Kết quả đó không áp dụng cho link tải nguồn.

## F01 còn mở — lifecycle drawer chưa xử lý đủ trạng thái

**Có source ngay lúc mount:** `source-viewer.tsx:52–61` khởi tạo renderedSource/prevSourceRef bằng source, nhưng isOpen=false. Effect dòng109 chỉ xử lý khi source khác prevSourceRef nên bỏ qua lần mở đầu. DOM drawer ở ngoài màn hình, khóa cuộn mà không nhận focus.

- Unit `R02-INITIAL` FAIL.
- Browser `R02-B01-INITIAL-SOURCE` đo left1440/right1920 ở viewport1440, body overflow hidden, closeFocused=false sau400ms.
- SSR với source ban đầu còn gây hydration mismatch: server trả null do không có document, client render portal ngay. Server log của reviewer chỉ rõ thêm `<aside>` tại SourceViewer. Đây là điều kiện khác với cảnh báo Grammarly người dùng gửi trước đó, không quy hai log về cùng nguyên nhân.

**Xóa source trước frame mở:** dòng132 requestAnimationFrame không có cancel/generation guard; nhánh external close dòng140 lại yêu cầu isOpen=true. Nếu parent xóa source khi frame còn pending, callback vẫn mở drawer sau đó và modal có thể giữ vô hạn.

- Unit `R02-CANCEL` FAIL.
- Browser có hydration handshake `R02-B02-CANCEL-BEFORE-ENTRY` FAIL: parent source=`none`, modalPresent=true, left960, body overflow hidden sau400ms.
- Fixture dùng cập nhật source và microtask từ effect của parent như một controlled-component caller, không thay scheduler/browser API hoặc thêm nhánh vào sản phẩm.

Sửa lifecycle thống nhất cho initial/mount, đổi nguồn, pending entry, external clear, close/reopen và unmount; cancel mọi callback stale. Không che hydration bằng suppressHydrationWarning hoặc thay guard/auth để qua test.

## F02 còn mở — bật reduced motion giữa exit không kết thúc timer

`handleClose` dòng99 lập timer320ms. Khi OS/user reduced motion thay đổi, duration CSS được giảm, nhưng timer đang chạy không được kết thúc; effect vẫn bị chặn bởi equality source/prevSourceRef.

- Unit `R02-REDUCE` FAIL.
- Browser `R02-B03-REDUCE-DURING-EXIT` FAIL: sau bật OS reduce và chờ50ms, duration còn0.00001s do media query, nhưng modalPresent=true, closeCount=0, body overflow hidden. Panel đã rời vị trí hiển thị mà focus trap/scroll lock vẫn còn chờ timer cũ.

Giữ phần giảm motion tác vụ đã đạt; hoàn tất entry/exit đang chạy ngay khi reduce bật, dọn timer/raf/lock/focus và gọi callback đúng một lần.

## F05 còn mở — link tải nguồn dark mode vẫn2.15:1

SourceViewer dòng562 đã thêm `text-[var(--on-blue)]`, nhưng vẫn có `.btn-primary`. `globals.css:307–311` định nghĩa class này ngoài layer với `color:#ffffff`; rule đó thắng utility nằm trong Tailwind layer.

Probe browser với **đúng CSS đã compile từ isolated app và đúng class link hiện tại** đo:

- background=`rgb(115,181,255)`.
- text=`rgb(255,255,255)`, dù `--on-blue=#0a203c`.
- Contrast=**2.1466867963:1**, không đạt4.5:1 cho chữ thường.

Ảnh handoff `desktop-dark-source-drawer-1440x900.png` cũng thể hiện chữ trắng trên nền xanh nhạt. Sửa cục bộ link/drawer và cascade thực; không sửa hệ nút toàn app đã chốt chỉ để xử lý Gói 4.

## F06/F07 còn mở — false skip và kết luận rộng hơn kiểm chứng

Isolation browser đã sửa đạt; không còn finding chạy Next trên checkout chính của lượt Fix01. Tuy nhiên `browser-suite.mjs` tìm `a.btn-primary[download]`, còn link thật không có attribute download. Khi selector trả null, test bỏ qua assertion contrast và vẫn PASS. Điều kiện nút bắt buộc thiếu phải FAIL. Không thêm download attribute chỉ để làm khớp selector nếu hợp đồng tải hiện tại không yêu cầu.

Nhiều tên ca còn mô tả rộng hơn assertions: T02 không emulate OS; T04 chỉ bấm ArrowLeft/Right, chưa Home/End; T03 không thực sự kiểm Tab containment; T01 chỉ click tác vụ đầu, chưa đo press. T08 selector `.font-chat-reading` có thể khớp textarea/tin người dùng, không chứng minh đã chờ assistant; fixture GET conversation trả[] sau complete. Chưa có streaming state/error/abort, attachment, user/OS mid-flight hoặc source response đảo thứ tự thật. Không biến tên ca thành coverage.

**Unit độc lập trên 3 file có liên quan:14 tests,13PASS/1FAIL,exit1.** AssistantResponse3/3, AssistantFeedback2/2PASS; ChatWorkspace8/9PASS. Test `aborts in-flight request when source changes rapidly` tại `chat-workspace.test.tsx:307` thất bại vì assert ngay sau rerender, trước khi renderedSource cập nhật qua microtask và effect cleanup abort request A.

FAIL này cần phân biệt với product race ở F01. Sửa test Gói 4 theo lifecycle có quan sát: chờ request B/commit thật, kiểm signal A bị abort và response A đến muộn không thể ghi đè B; không chỉ thêm sleep hoặc sửa production cho assertion quá sớm. Giữ raw FAIL và chạy lại có log. Reviewer chưa chạy đủ99 tests và không suy thành98/99; **không tái lập được tuyên bố99/99PASS của report**.

Thư mục work/evidence bàn giao không chứa raw lint/typecheck/Vitest stdout+stderr+exit như report hứa; raw browser logs/manifest có. Report02 còn mô tả JSON metrics và một số prompt/icon không trùng source/metrics thực. Report mới cần trích đúng run/selector/dữ liệu, liệt kê phần chưa kiểm; không sửa Report02.

## Kiểm chứng reviewer, raw failures và giới hạn

- Unit lifecycle mới:4 tests,1PASS/3FAIL,exit1; control mở sau initial-empty PASS. Dùng actual SourceViewer, mock motion state và queued rAF trong **unit**; không sửa scheduler trong browser.
- Browser lượt đầu sandbox: `phase7-package04-review02-2026-11-04T08-56-22-635Z` chặn ở ownership snapshot, không spawn child, không có3case; childRunClean=false/audit.clean=false. Giữ raw, không công bố sạch/PASS.
- Browser lượt tiếp: `...08-57-03-504Z`,3identities, initial-source FAIL có bằng chứng offscreen/hydration; cancel ghi PASS và reduce timeout do fixture thiếu readiness handshake. Giữ raw và không dùng hai kết quả sau làm kết luận sản phẩm. Isolation và teardown audit sạch;1page/1console error từ initial hydration được giữ nguyên.
- Lượt focused `...08-59-25-612Z`: thêm handshake mount trong **fixture**, giữ assertions, chỉ2case cancel/reduce. **2/2FAIL** đúng sản phẩm;0page/console/CSP errors, isolationVerified=true, teardownSuccess/childRunClean/portFreeAfter=true, audit.clean=true,0leak. Có CSP enforcement header. Cổng13016 đã giải phóng. Không đổi timeout/retry/heap/harness core.
- Contrast probe exit0 là minimal DOM với exact compiled CSS/class, không phải thêm một full app acceptance run. Browser được đóng trong finally, không Next server/env/DB cho probe này.
- Không tái chạy lint/typecheck hoặc full99 unit tests,8 browser tests của Gemini, R08 hay authenticated routes. Không cập nhật baselines/CURRENT_STATE/backlog/Gate.

Evidence reviewer nằm ở `work/phase7/package04-codex-review02/` và `docs/reviews/evidence/phase7-package04-codex-review02/browser-runs/`; các summary, JSON test results, logs, screenshot và hash index được giữ riêng. Bản sửa tiếp theo chỉ cần tập trung các phần còn mở, bảo toàn F03/F04 và phần F02/F05/F06 đã đạt.

**Gửi Gemini Fix02, yêu cầu Report03 và evidence mới; Gói 4 chưa accepted.**
