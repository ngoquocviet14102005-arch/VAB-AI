# Prompt Gemini — Gói 3 Fix05: hoàn tất chuyển cảnh thực ở cả hai chiều

Nhiệm vụ **VAB-AI-P7-PACKAGE03-GEMINI-FIX05**, workspace **D:\VAB AI**. Đọc AGENTS.md, `docs/reviews/PHASE7_PACKAGE03_CODEX_VERDICT_05.md`, prompt Fix04 và Next docs cục bộ về layout/navigation/view transitions trước khi sửa. Chỉ xử lý F04 còn mở; không làm lại thiết kế, không mở Gói4–6.

## Kết quả độc lập cần sửa

Fix04 chỉ sửa AccountMenu, bỏ timer600 trước logout navigation. Codex đã tái lập25/25 ca bàn giao PASS và80/80 unit hồi quy PASS, lint/typecheck exit0. Tuy nhiên:

1. **Logout chưa có overlap hiển thị.** `R04-T01` PASS chỉ vì incomingStart < outgoingStart+600 khi không nhận được transitionend/cancel qua document. Đây là điều kiện cần, không đủ. Probe `R05-T01` giữ tham chiếu màn đi ra và đọc isConnected/getBoundingClientRect/getAnimations mỗi frame: AppShell bị tháo khỏi DOM, transition đi ra bị hủy trước lúc LoginScene bắt đầu; số frame hai màn cùng kết nối và chuyển động bằng0. Không được dùng133–150ms start delay hoặc tổng750ms làm bằng chứng hai màn cùng trượt.
2. **Login vẫn đợi đủ600ms.** `LoginForm` dòng117–121 vẫn setTimeout600 trước router.replace(sanitizeReturnTo). Probe `forward-timing.test.tsx` xác nhận router chưa được gọi ở599ms. Live auth DB PENDING không phải lý do giữ nguyên cơ chế UI đã biết chạy nối đuôi.

Giữ nguyên các test/source/evidence reviewer01–05 và Fix01–04. Đọc `work/phase7/codex-review-package03-05/browser-suite.mjs` và `forward-timing.test.tsx` để hiểu tiêu chí. Không sửa test cũ cho xanh.

## Công việc

- Xây dựng cơ chế phối hợp scene/navigation thực ở tầng phù hợp với Next đang cài; có thể thêm coordinator/mount tối thiểu ở root/layout nếu cần. Cả hai phía phải có biểu diễn thực trong cùng timeline khoảng600ms, shared easing, hoàn tất đúng vị trí: login ra trái/app vào phải; logout ngược lại. Không chỉ thay timer bằng rAF rồi để route unmount cắt mất cảnh đi ra. Không bắt đầu mỗi animation600ms ở hai thời điểm độc lập và gọi đó là timeline chung.
- Chỉ bắt đầu success transition sau xác nhận auth/revoke hợp lệ. Giữ nguyên sanitizer và đích returnTo hợp lệ khác/app; native formPOST, API303/cookie/session/guards/CSP/nonce/theme/prepaint/server boundary. Không app/auth giả trong sản phẩm; không bỏ requireUser hoặc sửa API/backend để phục vụ fixture. Không snapshot/lưu dữ liệu nhạy cảm của phiên cũ hoặc giữ dữ liệu đã logout để dựng cảnh. Nếu dùng lớp khung cảnh công khai/không nhạy cảm, mô tả rõ cách phối hợp và loại bỏ dữ liệu phiên.
- Tách chờ destination khỏi timeline chuyển động; xác định hành vi khi route chậm/lỗi, back/refresh, nhấn nhanh, unmount, StrictMode. Cleanup không để overlay/focus trap hoặc navigation muộn. OS/user reduce0ms, không timer600ms thừa, giữ các sửa motion Fix03.
- No-DB fixture trong isolated root được phép mount components/coordinator thật và synthetic API để kiểm UI. Không sửa sanitizer/guard để cho phép `/phase7-03-shell` làm returnTo. Forward live auth vẫn PENDING khi chưa được cấp môi trường; cung cấp unit/component evidence cho điều phối forward và ghi đúng giới hạn, không đánh đồng với chưa sửa source forward.

## Kiểm chứng và bàn giao

- Giữ25 browser cases cũ cùng80 unit hồi quy. Bổ sung bằng chứng hai chiều: timestamp cùng timebase, poses/frames ở đoạn giữa, màn đi ra còn hiển thị trong lúc màn đi vào chuyển động, đúng chiều, completion và cleanup; reduced0ms. Theo dõi đúng animation đi ra (lọc CSSTransition/property), không nhầm entrance đã finished. Nếu kiến trúc/selector thay đổi, giữ raw kết quả cũ và tạo probe tương đương đo đúng yêu cầu, giải thích mapping; không hạ tiêu chí.
- Dùng harness/isolation/ownership/lifecycle hiện có, count/identities/CSP/actual-exit/teardown fail-closed; không sửa core/audit để chữa timing. Checks và test files chạy tuần tự, từng tiến trình khi cần; dùng dependency cục bộ, envDir/childenv cô lập. Lưu mọi rawFAIL/OOM/run lỗi, không xóa run cũ, không retry đến xanh.
- Snapshot before trước edit, after/final sau source cuối; source/report/test/config/evidence hashes dựa bytes thật. Báo số assertion từ JSON thực, không dùng fallback1/file làm số tests. Tên và số đo từ manifest/frame; nêu rõ phần live PENDING. Chỉ kết luận F04 đạt khi cả cơ chế forward lẫn visual logout thỏa yêu cầu.
- Đầu ra mới write-once: `docs/reviews/PHASE7_PACKAGE03_GEMINI_IMPLEMENTATION_REPORT_06.md`, `work/phase7/package03-gemini-fix05/`, `docs/reviews/evidence/phase7-package03-gemini-fix05/`; collision chọn phiên bản mới. Report có diff rationale, before/after hashes, từng kiểm chứng và giới hạn. Dừng để Codex review sau bàn giao.

Giữ dirty tree; không commit/push/reset/clean/stash, cài dependency/phần mềm, spawn subagents, đổi settings, dừng process không owned, đọc env/credentials thật, dùng DB15432/5432/cloud hoặc init/reset/reseed. Giữ frozen6/CURRENT_STATE/EXECUTION_BACKLOG/Gate, canonical/R08/prototypes/baseline ảnh, auth/backend/schema/CSP,2A/2B và phần Gói3 đã đạt. `gateEligible=false`; chưa mở Gói4–6.
