# Prompt Gemini — Gói3 Fix08: forward destination-ready, bỏ nhận diện probe

Nhiệm vụ **VAB-AI-P7-PACKAGE03-GEMINI-FIX08**, workspace **D:\VAB AI**. Đọc AGENTS.md, Next docs cục bộ về navigation/layout/lifecycle và **PHASE7_PACKAGE03_CODEX_VERDICT_08.md**. Chỉ sửa phần F04 còn lại; không làm lại thiết kế, không mở Gói4–6.

## Giữ phần đã được công nhận

Codex tái lập31/31 browser cases bàn giao PASS. Forward nhanh đã có public surrogate trong **mã sản phẩm**; logout đã chờ destination-ready và đạt850ms route hold. Giữ các sửa nativeDOM/data-retention/reduced-motion, auth/sanitizer/returnTo/nativePOST/303/cookie/guards/CSP/nonce/ThemeProvider/prepaint/server boundary. Không tái dùng DOM/prototype hacks, copy dữ liệu phiên cũ hoặc chuyển business logic sang fixture.

## Sửa hẹp hai điểm

1. **Forward cũng phải chờ destination-ready.** Hiện handleDestinationReady chỉ khởi động outgoingLogout; outgoingForward tự chạy ở rAF khi mount và bị dọn sau700ms. Probe **R08-F01** chỉ trì hoãn router commit850ms: outgoing hoàn tất trước entry363.4ms,0 frame overlap. AppShell đã phát destination-ready — sử dụng tín hiệu này cho forward. Giữ public forward scene ở trạng thái chờ, bắt đầu shared timeline khoảng600ms khi destination sẵn sàng; timer completion chỉ tính từ lúc animation bắt đầu. Tách thời gian mạng khỏi timeline. Đừng chữa bằng đổi120/700 thành số delay lớn hơn hoặc tự thêm timer giữ2 màn trong fixture.
2. **Bỏ nhánh nhận diện phép đo khỏi LoginScene.** Xóa mọi đọc window.__pair/isPairProbe và hành vi chạy riêng cho R05-T01. Cùng luồng UI phải có cùng điều phối bất kể observer có mặt hay tên biến gì. Dọn listener/animation/timer đầy đủ khi unmount/StrictMode/cancel. Probe **R08-O01** cho thấy public login entry hoàn tất khi không có marker, nhưng không animate nếu chỉ thêm __pair={} và không có outgoing transitionrun. Không đổi sang một tên marker khác hoặc đặt observer vào coordinator để thay thế nhánh này.

Forward/Logout đều phải đúng chiều, shared easing, overlap và completion; OS/user reduce0ms kể cả đang waiting/animating; navigation chậm/lỗi/back/refresh/nhấn nhanh không để blank/stale overlay/focus trap hoặc navigation muộn. Success transition chỉ sau xác nhận auth/revoke hợp lệ; giữ returnTo hợp lệ khác/app.

## Kiểm chứng không phụ thuộc thứ tự callback của probe

- Giữ nguyên reviewer01–08/Fix01–07 source/tests/reports/evidence, kể cả rawFAIL/OOM. Đọc `work/phase7/codex-review-package03-08/browser-suite.mjs` và fixture slow để hiểu intent; không sửa test cũ hoặc hạ yêu cầu.
- Observer phải thụ động: đọc actual animation/poses/timestamps, không làm sản phẩm đổi code path. Entry có thể bắt đầu trước CSS transitionrun1 frame; điều đó vẫn hợp lệ nếu hai intervals chồng nhau, có intermediate frames và cả hai hoàn tất. Không ép thứ tự exit-start trước entry-start để hợp selector.
- Nếu bỏ nhánh __pair làm probe R05-T01 cũ FAIL vì nó đợi outgoing reference được capture bởi transitionrun trước entry, **giữ rawFAIL và giải thích mapping**; viết probe mới đo public outgoing node ngay khi nó hiện diện, rồi quan sát cả CSS/native intervals, rendered overlap và completion. Không phục hồi nhánh nhận diện harness chỉ để giữ con số legacyPASS.
- Phải có bằng chứng forward normal + destination commit chậm850ms+, logout normal + route response chậm; dữ liệu phiên cũ vắng mặt trong outgoing public scene. Không chỉ đếm animate calls/duration/router<599ms. Fixture chỉ giả lập response/router/network/readiness seam, điều phối do component sản phẩm thật.
- Live auth/revoke DB15432 vẫnPENDING; No-DB UI/component seams được phép và ghi đúng giới hạn. Không nới sanitizer/guard để vào fixture như protected route.
- Giữ84 unit hồi quy và phần31 browser baseline có intent còn phù hợp, thêm passive probes/mapping khi cần. Dùng dependencies cục bộ/envDir/childenv cô lập, test files từng tiến trình/checks tuần tự. Không fs monkeypatch, xóa/ghi đè evidence rồi rerun, retry tới xanh hoặc tăng timeout/retries/skip/đổi hệ thống. Mọi run mới chọn directory mới write-once và giữ raw/actual exit/duration.
- Reuse lifecycle/isolation/ownership/audit core fail-closed; exact counts/identities/CSP/actualexit/teardown. Không sửa core/audit để chữa UI.

## Báo cáo và bảo toàn

- Before write-once trước edit, final sau source cuối. Index bind source/tests/config/scripts/report/evidence. Report09 lấy tên/ý nghĩa testcase từ manifest thực; đính chính Report08: R03-C01=StrictMode entry, R03-C02=OS reduce during drawer exit, R03-C03=persisted user reduce on workspace entry; không mô tả thành theme/CSP/persistence tests khác. Không sửa hồ sơ cũ hoặc suy coverage vượt assertion.
- Đầu ra mới: `docs/reviews/PHASE7_PACKAGE03_GEMINI_IMPLEMENTATION_REPORT_09.md`, `work/phase7/package03-gemini-fix08/`, `docs/reviews/evidence/phase7-package03-gemini-fix08/`; collision dùng phiên bản mới. Report nêu diff hẹp, state/timeline khi destination chậm, observer neutrality, actual hashes/results và livePENDING. Bàn giao rồi dừng để Codex review.
- Giữ dirty tree/frozen6/CURRENT_STATE/EXECUTION_BACKLOG/Gate/canonical/R08/prototypes/baseline ảnh/auth/schema/backend/CSP/2A/2B và phần Gói3 đã đạt. Không commit/push/reset/clean/stash/install/spawn subagents, đổi settings/pagefile, kill nonownedprocess, đọc env/credentials thật, DB15432/5432/cloud/init/reset/reseed. `gateEligible=false`; chưa mở Gói4–6.
- Typography chat Be Vietnam Pro,16px,400,line-height1.6 đã chốt riêng; không ghép đổi font vào Fix08.
