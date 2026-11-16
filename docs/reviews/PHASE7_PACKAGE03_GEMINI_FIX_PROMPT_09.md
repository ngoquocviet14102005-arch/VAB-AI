# Prompt Gemini — Gói3 Fix09: khôi phục sanitizer, xử lý waiting vượt fallback

Nhiệm vụ **VAB-AI-P7-PACKAGE03-GEMINI-FIX09**, workspace **D:\VAB AI**. Đọc AGENTS.md, Next docs cục bộ liên quan navigation/layout/lifecycle và **PHASE7_PACKAGE03_CODEX_VERDICT_09.md**. Chỉ sửa2 điểm còn lại; giữ thiết kế và phần đã đạt, không mở Gói4–6.

## Phần đã đạt cần giữ

Nhánh __pair đã bỏ; readiness đã nối cả hai chiều; public surrogates không chứa data phiên; không nativeDOM/prototype hacks. Observer thụ động logout R09-P01 xác nhận37 frame overlap, cả hai hoàn tất. Các rawFAIL legacy do callback ordering được phép giữ kèm mapping đúng intent; không ép source chạy riêng cho probe để xanh.

## Hai thay đổi bắt buộc, phạm vi hẹp

1. **Gỡ ngoại lệ `/phase7-*` trong LoginForm.** Hiện safeReturnTo bỏ qua sanitizer khi current pathname và returnTo đều bắt đầu/phase7-. Phải gọi **sanitizeReturnTo(returnTo) vô điều kiện** cho sản phẩm, giữ destination hợp lệ khác/app. Reviewer return-to.test.tsx chứng minh current/phase7-review09 cho qua `/phase7-/../application?x=1` và/phase7-03-shell, trong khi boundary chuẩn phải fallback/app. Helper không đổi nhưng caller bỏ qua helper vẫn là nới boundary. Không thay bằng env/test flag/route prefix khác, không sửa sanitizer/API/guard để phục vụ fixture.
2. **Bỏ blind exit ở fallback1000ms.** R09-F01 giữ router commit1800ms: fallback bắt đầu exit trước readiness, exit xong rồi entry mới tới372.1ms sau đó,0 frame overlap. Đừng đổi1000 thành2000/3500 hoặc số lớn hơn để vượt case. Chỉ khởi động shared timeline~600ms khi destination sẵn sàng. Nếu có timeout/failure, định nghĩa hủy toàn bộ intent chuyển động nhất quán, cleanup waiting và xử lý late destination mà không chạy hai nửa animation nối đuôi. AppShell/LoginScene không được tự animate một nửa sau khi coordinator đã hủy intent. Giữ hướng/shared easing/OS và user reduce0ms, không stale overlay/focus trap/blank/navigation muộn; cleanup StrictMode/unmount/back/refresh/thao tác nhanh.

## Fixture và phép đo đúng ranh giới

- Fixture chỉ mock auth response/router commit/network, mount components/coordinator sản phẩm thật. Dùng returnTo/app hợp lệ. Không giữ2 scene bằng business logic trong fixture, không đưa fixture vào src sản phẩm, không bypass requireUser.
- **P7-03-04 cũ** dùng LoginScene returnTo/phase7-03-shell mà sanitizer chủ ý không cho phép. Không chữa ca này bằng ngoại lệ sản phẩm. Nếu legacyNo-DB route không còn đo được success transition của kiến trúc mới, giữ raw/giải thích giới hạn và cung cấp case mapped có cùng intent trên component/router seam với sanitizer thật và/app destination hợp lệ. Không gọi mapped seam là authenticated route/live authPASS.
- Đọc `work/phase7/codex-review-package03-09/return-to.test.tsx`, focused-suite.mjs, prepare-app.mjs và details. Các controls ở/login, current/phase7-* và valid/app phải giữ cùng boundary. Kiểm forward normal,850ms và1800ms+, logout normal/slow; timeline chỉ tính phần chuyển động, không tính mạng. Nếu có fallback cancellation, kiểm late-ready không replay orphan entry.
- Giữ nguyên reviewer01–09/Fix01–08 tests/source/evidence/reports kể cảFAIL. R09-F01 raw message còn câu cũ từ reviewer08; cause hiện tại là fallback1000ms. Tạo observer mới đúng tên, không sửa/xóa kết quả cũ. Observer thụ động có thể entry-start trước CSS transitionrun1frame; đo intervals/poses/completion, không ép thứ tự callback.
- Motion unit reviewer03 cũ kiểm ngay sau render; source hiện rAF. Reviewer giữ raw83/84, tạo mapping chỉ chờ1 rAF trước nguyên assertions và đạt2/2. Có thể dùng mapping tương tự, giữ source/raw test cũ; không tuyên bố84/84 rawPASS nếu original command cònFAIL, không đưa animation về synchronous chỉ để vừa probe.

## Kiểm chứng và báo cáo

- Reviewer full browser gặp captureScreenshot error vàdeadline180s; raw được giữ, teardown tiến trình xác nhận nhưng childRunClean/audit.clean=false. Không đổi deadline/retries/skip/core để che lỗi. Có thể chạy targeted UI probes không chụp ảnh trong run mới khi full run không khả thi; ghi coverage chưa tái lập riêng. Không kill peer apps/đổi heap/pagefile/settings. Dùng dependencies/envDir/childenv cô lập, test files từng tiến trình/checks tuần tự.
- Reuse lifecycle/isolation/ownership/audit fail-closed; exact IDs/count/CSP/actualexit/teardown. Lưu raw/exit/duration cho mọi run; không xóa evidence cũ trước rerun hoặc overwrite JSON summary. Tạo directory mới write-once khi collision; không monkeypatch fs hoặc source để phục vụ harness.
- Sau source cuối, chạy kiểm tra phù hợp, hashes final sau đó. Before write-once trước edit. Index bind **source/tests/config/scripts/report/evidence**. Report lấy actual assertion statuses/exit, không trộn kết quả của source cũ thành PASS source cuối; ghi rõ mapping, legacyFAIL, infraFAIL, livePENDING và coverage chưa chạy.
- Đầu ra mới: `docs/reviews/PHASE7_PACKAGE03_GEMINI_IMPLEMENTATION_REPORT_10.md`, `work/phase7/package03-gemini-fix09/`, `docs/reviews/evidence/phase7-package03-gemini-fix09/`; collision chọn phiên bản mới. Report mô tả diff hẹp, boundary restored, readiness/fallback/late-ready và actual results; bàn giao rồi dừng Codex review.

Giữ dirty tree/frozen6/CURRENT_STATE/EXECUTION_BACKLOG/Gate/canonical/R08/prototypes/baseline ảnh/auth/schema/backend/CSP/2A/2B và phần Gói3 đã đạt. Không commit/push/reset/clean/stash/install/spawn subagents/đổi settings/kill nonownedprocess/đọc env hoặc credentials thật/DB15432 hoặc5432/cloud/init/reset/reseed. `gateEligible=false`, live auth/revoke DBPENDING; chưa mở Gói4–6. Chat typography Be Vietnam Pro,16px,400,line-height1.6 đã chốt riêng; không ghép đổi font vào Fix09.
