# Prompt Gemini — Gói 3 Fix04: chỉ còn phối hợp timeline600ms

Nhiệm vụ: **VAB-AI-P7-PACKAGE03-GEMINI-FIX04**. Workspace: **D:\VAB AI**.

Khi người dùng giao prompt này, đọc **`docs/reviews/PHASE7_PACKAGE03_CODEX_VERDICT_04.md`**, AGENTS.md và Next docs cục bộ về layout/navigation/client lifecycle trước code. Giữ UI alignment/prompt Gói3 và tất cả sửa đã đạt. Chỉ xử lý finding F04 còn mở và hồ sơ liên quan, không mở Gói4–6 hoặc làm lại login/sidebar/chat/admin.

## Lỗi còn lại có số đo

Reviewer đã tái lập21/21 browser cases bàn giao và3 native motion probes đều PASS. Nhưng ca **R04-T01** đo logout thật ở client (API303 tổng hợp, public LoginPage thật) cho thấy:

- AppShell đi ra600.2ms rồi kết thúc.
- Login chỉ bắt đầu đi vào khoảng694ms sau lúc AppShell bắt đầu.
- Toàn cặp kết thúc khoảng1,333ms, không chồng timeline.

Source vẫn đợi600ms trong AccountMenu/LoginForm rồi mới navigate; màn đích lại chạy entrance600ms khi mount. Hai animation riêng600ms không thỏa yêu cầu **hai màn ra/vào đồng thời trong khoảng600ms** của thiết kế đã duyệt.

## Công việc được giao

1. Dùng cơ chế điều phối scene/navigation phù hợp Next phiên bản đang cài để hai phía có cùng timeline khoảng600ms và đúng chiều: login ra trái/app vào phải; logout ngược lại. Bỏ việc dùng fixed delay600ms trước navigation làm cơ chế nối hai đoạn. Đích thật vẫn giữ sanitizeReturnTo, không ép về /app nếu returnTo hợp lệ khác.
2. Chỉ chạy success transition sau xác nhận auth/revoke hợp lệ. Giữ nguyên auth/session/API/303/cookie/CSP/guard/server boundary. Không app/auth giả trong sản phẩm, không bypass protected route, không snapshot/lưu dữ liệu phiên hoặc giữ nội dung nhạy cảm của phiên cũ để dựng cảnh sau logout. Có thể bổ sung coordinator/mount tối thiểu ở root/layout liên quan nếu cần; giải thích diff và bảo toàn ThemeProvider/prepaint/nonce.
3. Đảm bảo waiting destination/navigation failure, back/refresh, thao tác nhanh/unmount/StrictMode không để stale overlay, animation hoặc focus trap. OS/user reduce0ms, không timer600ms thừa; giữ intent/cleanup vừa sửa ở Fix03, không tái phát motion lỗi cũ.
4. Chứng minh overlap và completion bằng browser timestamps/poses thực. Ca reviewer R04-T01 là counterexample cho cơ chế hiện tại; đọc `work/phase7/codex-review-package03-04/browser-suite.mjs`. Giữ nguyên source/probes/evidence reviewer. Nếu kiến trúc mới đổi loại animation/DOM khiến selector probe cũ không còn phù hợp, giữ raw result, giải thích mapping và viết phép đo mới cùng intent để review; không đổi criterion “đồng thời600ms” thành “600ms cho mỗi màn nối đuôi”.
5. UI test có thể dùng synthetic response/No-DB fixture mount component thật, nhưng không gọi đó là live auth/revoke PASS. Logout có public login để đo client flow. Forward auth route chưa có điều kiện kiểm thật thì ghi PENDING riêng, kèm unit/component evidence cho coordinator; không nới sanitizer hoặc bypass requireUser để ép fixture `/phase7-03-shell` thành protected destination.

## Kiểm chứng và hồ sơ mới

- Giữ21 browser cases cũ và3 native motion checks đã đạt. Thêm phép đo timeline hai chiều phù hợp, reduced0ms, lỗi và cleanup; xem các frame ra/vào và xác nhận hoàn tất. Không chỉ đếm animate calls/class duration.
- Giữ nguyên tests/profiles/reports/evidence Fix01/02/03 và reviewer01–04. Source sản phẩm chỉ sửa nơi cần cho F04. Không viết lại audit/lifecycle/theme để chữa timing.
- Before snapshot ghi trước edit, after/final hashes ghi sau source cuối. `source-hashes-before.json` Fix03 hiện có after hashes cho3file; phát hành đính chính trong Report05 dựa vào inventory-before thật và verdict04, không sửa/ghi đè hồ sơ cũ. Sinh file before bằng write-once và giữ riêng với final để không bị lẫn.
- Reviewer unit có OOM: lượt02 chỉ xác nhận57pass,4pending,19missing; exit1 dù JSONsuccess=true. Không ghi reviewer80/80PASS. Chạy checks tuần tự khi điều kiện đủ, lưu mọi raw OOM/nonzero; không chạy lặp tới khi xanh, tăng retries/timeout/skip hoặc thay hệ thống/pagefile/kill peer app để che lỗi. Nếu chưa đủ điều kiện, hoàn tất phần độc lập và ghi rõ giới hạn.
- Dùng dependency cục bộ, envDir/child env cô lập, không npm scripts tự đọc env; ESLint --max-warnings=0, tsc --noEmit --incremental false, units hồi quy phù hợp. Browser No-DB tuần tự, network/mutation phạm vi hẹp, reuse ownership/isolation/core đã đạt, deadline/count/identities/CSP/teardown/audit nguyên tắc fail-closed.
- Mỗi command/run ghi raw output, exit/duration và summary mới write-once. Report/hash/name/identity lấy từ bytes/manifest thực; index bind source/tests/config/scripts/report/evidence. Không suy toàn bộ coverage hoặc “an toàn100%” từ số cases.

Đầu ra mới: **`docs/reviews/PHASE7_PACKAGE03_GEMINI_IMPLEMENTATION_REPORT_05.md`**, **`docs/reviews/evidence/phase7-package03-gemini-fix04/`**, **`work/phase7/package03-gemini-fix04/`** (collision chọn phiên bản mới). Báo F04 và phần đã/chưa đo rõ ràng, kèm timeline ms, ảnh/frame/poses, reduced motion và regression.

Giữ dirty tree, frozen6/CURRENT_STATE/EXECUTION_BACKLOG/Gate, canonical/R08/prototypes/baseline ảnh, auth/authorization/API/schema/CSP/backend, các sửa2A/2B và toàn bộ phần Gói3 đã đạt. Không commit/push/reset/clean/stash, cài dependency/phần mềm, spawn subagents, đổi settings hệ thống, đọc env/credentials thật, DB15432/5432/cloud, init/reset/reseed hoặc dừng process không owned. `gateEligible=false`, auth live PENDING, chưa mở Gói4–6; hoàn tất report rồi dừng cho Codex review.
