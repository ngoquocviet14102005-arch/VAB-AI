# Prompt Gemini — Gói3 Fix10: chỉ còn hủy rAF trước entrance

Nhiệm vụ **VAB-AI-P7-PACKAGE03-GEMINI-FIX10**, workspace **D:\VAB AI**. Đọc AGENTS.md, Next docs cục bộ liên quan client lifecycle/navigation và **PHASE7_PACKAGE03_CODEX_VERDICT_10.md**. Chỉ sửa một race còn lại, không viết lại coordinator/thiết kế hoặc mở Gói4–6.

## Hai finding trước đã đóng

Sanitizer vô điều kiện4/4PASS; forward1800ms35frame overlap; logout36frame overlap; P7-03-04-MAPPEDPASS; timeout10s/late destination không animate orphanPASS. Giữ các sửa này, nativeDOM/data/session/guards/API/returnTo/CSP/theme/nonce, không tái thêm fixture exceptions/probe detection/blind timers.

## Một lỗi còn lại có bằng chứng

Trong AppShell và LoginScene, effect kiểm canceled rồi lên lịch requestAnimationFrame. Nếu cancellation đến **sau effect nhưng trước callback**, handler chỉ cancel animRef còn null, không chặn rAF. Callback sau đó vẫn gọi animate.

- Unit `work/phase7/codex-review-package03-10/cancel-raf.test.tsx`: cả app/login cancelled=true nhưng queuedAfterCancel1 và entrancesStartedAfterCancel1;2FAIL.
- Browser R10-C02: cancellation1793772465990.5ms, native entry1793772465993.7ms khi canceled=true;FAIL. Test phát popstate trong microtask trước frame kế tiếp, không monkeypatch bộ lập lịch browser hoặc đổi hành vi sản phẩm theo observer.
- Đây là phần no-orphan entrance khi hủy intent đã yêu cầu, không phải lỗi theme/auth mới.

## Thay đổi hẹp cần làm

1. Quản lý rAF pending trong **cả2 incoming effects** bằng handle/ref hoặc trạng thái local phù hợp. Khi transition-cancelled, hủy frame nếu đã được lên lịch và đánh dấu canceled ngay cả khi handle chưa được gán.
2. Callback phải kiểm lại cancellation/intent/mount trước khi animate; không để cancellation đến giữa readiness và scheduling bị bỏ qua. Cleanup/remove listener/cancel frame/animation đúng StrictMode/unmount, không replay entrance đã hủy. Không chỉ kiểm một lần đầu effect hoặc đổi delay.
3. Giữ normal entry/forward/logout timeline~600ms và shared easing, waiting readiness,10s cancellation vàlate-ready, OS/user reduce0ms. Không thay đổi sanitizer, auth/session/server boundary hoặc coordinator lifecycle đã đạt trừ tối thiểu thật sự cần cho cùng lỗi; giải thích diff.

## Kiểm chứng

- Giữ nguyên reviewer01–10/Fix01–09 reports/source/tests/evidence, kể cảFAIL. Đọc probe mới và raw detail; tạo bản test/output path mới nếu cần, giữ assertions/intent. Không sửa test cũ để xanh.
- Tái lập cancellation trước frame đầu ởAppShell vàLoginScene, cả deterministic unit và browser scheduler thật; đồng thời giữ3 focused cases R09-F01/R09-P01/P7-03-04-MAPPED và timeout10s/late-ready R10-C01 đã đạt. Kiểm rAFkhông được gọi lại sau cancel, không stale listener/overlay/focus trap.
- Legacy motion probe synchronous có rawFAIL do rAF; mapped probe chỉ chờ1frame và giữ assertions là hợp lệ. Không đưa animation về synchronous hoặc nhận diện tên probe để ép rawPASS. Các rawFAIL lịch sử khác giữ mapping sanitizer/passive observer phù hợp.
- No-DB fixtures chỉ giả lập router/network/authresponse/readiness, không business logic giữ2 màn, không nới returnTo/requireUser hoặc gọi mapped seam là live authPASS. DB15432 vẫnPENDING.
- Dùng dependency/childenv/envDir cục bộ, mỗi test file từng tiến trình, checks tuần tự. Reuse harness/lifecycle/isolation/ownership/audit fail-closed, exactIDs/count/CSP/actualexit/teardown; không sửa core/deadline/retry/skip/heap/settings hoặc kill peer apps. Không cần full screenshot rerun chỉ để có số liệu đẹp; nếu chạy có infraFAIL phải giữ raw và giới hạn coverage rõ.
- Mỗi run/output directory mới write-once. Không xóa/overwrite raw trước rerun, không fs monkeypatch. JSON assertions theo từng file/output path riêng, đọc actual results/exit sau source cuối.

## Bàn giao

- Xuất mới `docs/reviews/PHASE7_PACKAGE03_GEMINI_IMPLEMENTATION_REPORT_11.md`, `work/phase7/package03-gemini-fix10/`, `docs/reviews/evidence/phase7-package03-gemini-fix10/`; collision chọn phiên bản mới. Before trước edit, final sau source cuối; index bind source/tests/config/scripts/report/evidence.
- Report11 nêu diff hẹp, cancellation order, tests/mapping/actual counts và livePENDING. Đính chính Report10: raw unit thực87PASS/1FAIL/88 (motion timing), không85/88; runner counts=null không đủ để công bố số assertions, không dùng .vitest sharedJSON bị ghi đè làm kết quả từng file. Không sửa hồ sơ cũ. Bàn giao rồi dừng Codex review.
- Giữ dirty tree/frozen6/CURRENT_STATE/EXECUTION_BACKLOG/Gate/canonical/R08/prototypes/baseline ảnh/auth/schema/backend/CSP/2A/2B và phần Gói3 đã đạt. Không commit/push/reset/clean/stash/install/spawn subagents/đổi settings/pagefile/kill nonownedprocess/đọc env hoặc credentials thật/DB15432 hoặc5432/cloud/init/reset/reseed. `gateEligible=false`; chưa mở Gói4–6. Font chat Be Vietnam Pro,16px,400,line-height1.6 đã chốt riêng, không ghép đổi font vào Fix10.
