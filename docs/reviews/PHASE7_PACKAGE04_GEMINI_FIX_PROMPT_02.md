# Gemini Fix02 — Hoàn tất lifecycle drawer và kiểm chứng Gói 4

Task ID: `VAB-AI-P7-PACKAGE04-GEMINI-FIX02`  
Workspace: `D:\VAB AI`.

Đọc `docs/reviews/PHASE7_PACKAGE04_CODEX_VERDICT_02.md`. Gói 4 **chưa accepted**. Triển khai sửa các phần F01/F02/F05/F06/F07 còn mở, kiểm chứng và bàn giao **Report03**. Kế thừa prompt gốc/Fix01, AGENTS.md và hướng dẫn Next cài trong `node_modules/next/dist/docs/` trước khi sửa code.

## Phần đã đạt cần bảo toàn

- Giữ wrapper entry riêng/button hover riêng,4nhãn/icon V-Line và cột760px/composer khoảng102px/nút gửi40px.
- Giữ Be Vietnam Pro16px/400/line-height1.6, font tự host/license.
- Giữ data-reduced-motion ở root chat, tab pattern/Arrow/Home/End và foreground token đúng trên nút gửi.
- Giữ isolated appRoot/no-env/child allowlist/ownership audit từ Fix01. Chỉ fixture trong isolated root; không thêm route test vào source sản phẩm.
- Giữ Gói 3, API/backend/auth/guards/CSP/schema, NDJSON, attachment/abort/copy/feedback/case/history/source contracts. Không đổi AppShell/LoginScene/SceneCoordinator/sidebar/Settings/AccountMenu để sửa Gói 4. Gói5–6/live auth/DB/Gate chưa mở; `gateEligible=false`.

## 1. Sửa lifecycle SourceViewer — F01/F02

Đọc `work/phase7/package04-codex-review02/source-lifecycle.test.tsx`, `unit-result.json`, các browser-summary và details của reviewer. Không sửa tests/evidence reviewer. Chạy lại bản sao hoặc thêm regression của Gói 4 với assertions tương đương; giữ raw FAIL hiện tại.

Hợp đồng cần đạt:

1. Source đã có ở lần mount vẫn mở và focus đúng. SSR và client render đầu phải khớp; portal chỉ được đưa vào đúng lifecycle sau mount. Không dùng suppressHydrationWarning hoặc tắt SSR toàn ứng dụng để che lệch.
2. Source bị xóa trước frame entry: không mở lại, không giữ modal/backdrop/focus trap/scroll lock hoặc fetch/callback của source cũ. Hủy queued rAF và microtask stale bằng identity/generation/cancellation phù hợp, cả khi unmount.
3. Close/reopen/đổi A→B nhanh: timer/callback của A không đóng hay thay dữ liệu B; old response không cập nhật source mới. Xử lý cả parent clear và thao tác close nội bộ, callback close đúng một lần.
4. Bình thường entry/exit thực320ms; bật OS **hoặc** Settings reduced motion giữa entry/exit thì kết thúc ngay ở trạng thái đúng, dọn pending timer/rAF, trả focus và bỏ lock đúng lúc. Đổi CSS duration về0 nhưng giữ timer320ms chưa đạt.
5. Focus restore từ citation thực khi trigger còn; fallback có thể focus thật khi trigger mất. Tôn trọng loading/unavailable và shared callers Case/Knowledge, không redesign những workspace đó.

Dùng lifecycle thống nhất và cleanup có thể kiểm chứng. Không thêm từng nhánh nhận diện fixture/probe, monkeypatch scheduler/browser/Node/fs, hoặc gọi API giả từ production. Giữ cảnh báo lịch sử rõ ràng và metadata trung thực; không tự gán v1/loại DOC khi API chưa cung cấp.

## 2. Sửa tương phản link tải nguồn — F05

Đọc `work/phase7/package04-codex-review02/download-contrast.json`. Nút gửi đã đạt, link tải nguồn chưa đạt vì `.btn-primary` unlayered giữ `color:#fff`, thắng utility `text-[var(--on-blue)]`.

Sửa scoped cho link/drawer để computed color thực phù hợp background, gồm light/dark/system và hover/focus. Không đổi hệ nút toàn ứng dụng đã chốt. Đo link tải nguồn thật bằng semantic selector/href/tên truy cập; bắt buộc tìm thấy nó. Không thêm attribute download chỉ nhằm khớp selector test cũ.

Chữ thường>=4.5:1; icon/control thiết yếu>=3:1. Đưa screenshot và computed foreground/background/ratio của **cả nút gửi và link tải** vào evidence, với trạng thái default/hover/focus được nêu rõ.

## 3. Sửa tests/harness/report — F06/F07

- `browser-suite.mjs` Fix01 tìm `a.btn-primary[download]` nên luôn bỏ qua link thật, rồi PASS. Thành phần bắt buộc thiếu phải FAIL; không dùng optional-if để bỏ qua acceptance criterion.
- Unit hiện tại `chat-workspace.test.tsx:307` assert abort quá sớm. Reviewer chạy3file liên quan:14tests,13PASS/1FAIL. Chỉnh **test Gói 4** quan sát request B/commit thật rồi kiểm signal A abort và response A đến muộn không ghi đè B. Giữ raw FAIL; không thêm sleep tùy ý/skip hoặc sửa sản phẩm cho assertion sai thời điểm. Không sửa historical tests Gói 3.
- Tên ca phải khớp assertions. Kiểm OS bằng emulateMedia thực, Settings bằng hook/điều khiển thật, cả mid-flight; kiểm Home/End/Tab containment/restore từ citation,4tác vụ không tự POST, press và stagger poses thực. Mỗi điều kiện cần evidence đúng phần tử.
- Đợi assistant response cụ thể và assert nội dung/role/kind, không dùng `.font-chat-reading` vì có thể chọn textarea/tin người dùng. Fixture GET conversation phải trả dữ liệu nhất quán sau complete. Có state/complete/error NDJSON và abort, multiline/reset/IME/singlePOST, attachment và source response đảo thứ tự/close-during-fetch ở mức test phù hợp. Không bịa thêm capability.
- Kiểm layout desktop/tablet/mobile/320/short-height với workspace sau sidebar và thread độc lập; light/dark/system. Không lấy full-viewport fixture thay cho kiểm chứng trục sau sidebar.
- Lint/typecheck/unit liên quan có raw stdout/stderr/actual exit và no-env config/child allowlist. Số test ghi đúng lượt đã chạy, không giữ99/99 từ báo cáo trước khi chưa có kết quả tương ứng. Nếu có giới hạn/hạ tầng lỗi, nêu chính xác; không công bố tất cả đã đạt.

Browser chạy tuần tự, batch nhỏ, expected identities trước execution, thư mục mới theo runID, manifest kể cả lỗi, bind source/config/scripts/tests/font/evidence. Giữ CSP enforcement và kiểm error thật; không lọc rộng mọi “Failed to load resource” rồi gọi console sạch. Chỉ bỏ nhiễu đã xác minh với URL/lý do cụ thể và giữ raw.

Không đọc/hash/load `.env`/credentials; không DB5432/15432/cloud. Không đổi timeout/retry/heap, skip hoặc harness core để đạt màu xanh. Giữ raw các run crash/blocked/FAIL và audit thật; không ghi đè report/script/evidence reviewer hoặc handoff cũ. Không cài package/system settings/subagent, commit/push/reset/clean/stash hay dừng process không owned.

## Bàn giao

Tạo mới:

- `docs/reviews/PHASE7_PACKAGE04_GEMINI_IMPLEMENTATION_REPORT_03.md`.
- `work/phase7/package04-gemini-fix02/`.
- `docs/reviews/evidence/phase7-package04-gemini-fix02/`.

Nếu đã tồn tại, dùng hậu tố mới. Chụp before bytes thực trước khi sửa; bảo toàn dirty tree và7frozen tài liệu/schema/CURRENT_STATE gốc. So hash AppShell/LoginScene theo Verdict11. Index bao gồm source cuối, test sửa, scripts/config/font/report/raw evidence, tránh hash tự tham chiếu.

Report03 nêu từng finding còn mở đã sửa thế nào, case tương ứng, actual outcome và phần chưa kiểm. Dùng số liệu từ đúng manifest/details; không sao JSON/prompt/icon của lượt khác. Tách lỗi sản phẩm, lỗi timing test, lỗi fixture readiness và lỗi hạ tầng.

**Hoàn tất sửa/kiểm chứng/Report03 rồi dừng cho Codex review. Không tự chốt accepted hoặc mở Gói5–6.**
