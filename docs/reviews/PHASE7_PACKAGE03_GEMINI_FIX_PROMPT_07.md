# Prompt Gemini — Gói3 Fix07: coordinator sản phẩm và destination-ready

Nhiệm vụ **VAB-AI-P7-PACKAGE03-GEMINI-FIX07**, workspace **D:\VAB AI**. Đọc AGENTS.md, Next docs cục bộ liên quan layout/navigation/client lifecycle/view transitions, **PHASE7_PACKAGE03_CODEX_VERDICT_07.md** cùng design alignment/yêu cầu Gói3. Chỉ sửa phần F04 còn mở; không làm lại UI hoặc mở Gói4–6.

## Giữ các phần đã đạt

Codex đã tái lập29/29 browser baseline PASS, nativeDOM/data-retention/reduced-motion regression của Fix05 đã sửa. Giữ public logout skeleton không chứa dữ liệu phiên, vòng đời React chuẩn, auth/session/sanitizer/returnTo/nativePOST/303/cookie/guards/CSP/nonce/ThemeProvider/prepaint/server boundary. Không tái dùng Node.prototype/removeChild hacks hoặc giữ/snapshot dữ liệu phiên cũ để dựng cảnh sau revoke.

## Hai vấn đề phải giải quyết

1. **Forward chưa có coordinator trong sản phẩm.** SceneCoordinator chỉ xử lý logout; LoginForm vẫn timer150ms. R06-B03PASS do ForwardFixture tự giữ cả2 scene, thêm state transitioning/absolute wrappers/timer750ms. Logic đó không có trong sản phẩm. Probe **R07-F01** dùng seam thay trang React bình thường: exit bị hủy~156.5ms, entry~165.9ms,0 frame overlap.
2. **Logout route chậm mất overlap.** SceneCoordinator chạy exit ngay và tự dọn trước khi route đích sẵn sàng. Probe **R07-L01** giữ response navigation thêm850ms (API logout303 vẫn trả bình thường): incoming bắt đầu988.6ms sau exit start,343.2ms sau exit hoàn tất. Chưa tách waiting destination khỏi timeline animation.

## Công việc trong mã sản phẩm

- Triển khai coordinator hai chiều ở tầng root/layout/context phù hợp phiên bản Next đang cài, dùng trạng thái/sự kiện navigation/destination-ready thật. Có thể sửa tối thiểu SceneCoordinator/LoginForm/LoginScene/AppShell/AccountMenu/layout liên quan. Không chỉ đổi150 thành một delay khác hoặc tiếp tục dùng độc lập600ms khi mỗi màn mount.
- Waiting route có trạng thái công khai/an toàn; **khi destination sẵn sàng, hai biểu diễn ra/vào cùng timeline khoảng600ms/shared easing và hoàn tất**, login ra trái/app vào phải; logout ngược lại. Thời gian mạng không bị tính vào600ms chuyển động. Không bắt buộc user chờ timer trước router để tạo illusion overlap.
- Phần điều phối/giữ biểu diễn cảnh phải do **component sản phẩm** quản lý. Nếu dùng snapshot/scene surrogate, không chứa dữ liệu phiên đã logout; giải thích ranh giới rõ. Không duplicate implementation trong fixture để các assertion PASS.
- Giữ success transition chỉ sau xác nhận auth/revoke hợp lệ, returnTo được sanitize và đích hợp lệ khác/app. Không sửa API/backend/guard hoặc giả auth/app trong sản phẩm. Không dùng ViewTransition snapshot của nội dung phiên cũ nếu vi phạm ràng buộc dữ liệu logout.
- OS/user reduce0ms kể cả đang chờ/đang chuyển; không timer thừa, blank page, stale overlay/focus trap. Cleanup khi unmount/StrictMode/back/refresh/navigation failure/nhấn nhanh. Giữ toàn bộ sửa đã đạt.

## Bằng chứng phải phản ánh sản phẩm

- Đọc `work/phase7/codex-review-package03-07/browser-suite.mjs`, `prepare-app.mjs` và raw details R07-F01/R07-L01. Giữ reviewer01–07/Fix01–06 nguyên vẹn, kể cả FAIL. Không sửa probe cũ hoặc nới criterion để xanh.
- Fixture có thể giả lập auth response/router commit/network latency, dùng components/coordinator sản phẩm thật; **không tự thêm sceneState giữ2 màn/timer phối hợp nếu logic tương ứng không nằm trong sản phẩm**. Một seam thay trang bình thường hoặc seam chỉ cấp tín hiệu readiness cho API coordinator sản phẩm là phù hợp. Giải thích mapping khi DOM/animation đổi và giữ raw kết quả probe cũ.
- Chứng minh cả hai chiều: thời điểm ready, exit/entry start/finish/cancel, poses/frame giữa chuyển động, overlap thực và completion; normal và destination chậm hơn600ms. Nếu dùng public surrogate, đo surrogate và xác nhận data cũ vắng mặt. Không chỉ đếm animate calls, CSS duration hoặc router được gọi trước599ms.
- Live auth/revoke DB15432 giữPENDING; No-DB component/router seams được phép và phải ghi rõ giới hạn. Không sửa sanitizer/requireUser để ép `/phase7-06-forward` hay `/phase7-07-forward` thành protected destination.
- Giữ29 browser baseline và84 unit assertions, thêm probes phù hợp. Dùng dependencies cục bộ, envDir/childenv cô lập, mỗi test file trong tiến trình riêng khi cần, checks tuần tự. Lưu raw/actualexit/duration mọi runFAIL/OOM; không retry đến xanh hoặc nới timeout/retry/skip, không đổi heap/settings/pagefile/kill peer apps để che lỗi.
- Reuse harness/isolation/lifecycle/ownership/audit fail-closed; exact identities/count/CSP/teardown. Không sửa core/audit để chữa UI. Không monkeypatch fs.writeFileSync nhằm đổi write-once thành overwrite; copy tests vào thư mục mới chỉ đổi output path nếu cần, giữ assertions và ghi mapping/hash.

## Bàn giao

- Snapshotbefore write-once trước edit; final sau source cuối. Index bind **source/tests/config/scripts/report/evidence**, không chỉ evidence. Report lấy số cases/hashes/name/timeline từ bytes/manifest thật; nêu rõ các phần đã/chưa đo và livePENDING. Không ghi tất cả F04 hoàn tất chỉ vì fixture riêng có overlap.
- Xuất mới: `docs/reviews/PHASE7_PACKAGE03_GEMINI_IMPLEMENTATION_REPORT_08.md`, `work/phase7/package03-gemini-fix07/`, `docs/reviews/evidence/phase7-package03-gemini-fix07/`; collision chọn phiên bản mới. Report giải thích coordinator sản phẩm và fixture responsibilities, waiting timeline, no-sensitive-data/logout boundary, before/after hashes. Dừng cho Codex review sau bàn giao.
- Giữ dirty tree/frozen6/CURRENT_STATE/EXECUTION_BACKLOG/Gate/canonical/R08/prototypes/baseline ảnh/auth/schema/backend/CSP/2A/2B và phần Gói3 đã đạt. Không commit/push/reset/clean/stash/install/spawn subagents, đổi settings, kill nonownedprocess, đọc env/credentials thật hoặc dùng DB15432/5432/cloud/init/reset/reseed. `gateEligible=false`; chưa mở Gói4–6.
- Chat typography người dùng đã chốt: Be Vietnam Pro,16px,400,line-height1.6; ghi nhận riêng, không ghép thay font vào Fix07.
