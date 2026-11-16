# Codex Verdict 05 — Phase7 Gói3 / Gemini Fix04 Report05

- Ngày review: **04/11/2026, Asia/Saigon**. Workspace: `D:\VAB AI`.
- **Verdict: CHANGES REQUIRED — F04 còn mở, chỉ phạm vi chuyển cảnh hai chiều.**
- `gateEligible=false`; live auth/revoke DB15432 **PENDING**. Chưa mở Gói4–6; không kết luận Gate/production readiness.
- Reviewer không sửa source sản phẩm, API, sanitizer, guards hoặc cấu hình hệ thống.

## Kết quả chính

Gemini đã bỏ fixed delay600ms ở logout, và Codex tái lập **25/25 browser cases bàn giao PASS**. Tuy nhiên, ca R04-T01 chỉ kiểm tra incomingStart sớm hơn outgoingEnd hoặc outgoingStart+600 khi thiếu end event. Khi route unmount màn cũ, document listener không nhận được end/cancel; fallback này vẫn PASS dù màn cũ đã biến mất.

**F04 chưa hoàn tất: logout cắt mất cảnh đi ra; login vẫn giữ cơ chế nối đuôi.** Đây là cùng yêu cầu đã nêu trong Verdict04/PromptFix04, không phải mở rộng thiết kế.

### Logout: timestamp overlap không phải rendered overlap

Probe mới **R05-T01** giữ tham chiếu AppShell, đọc `isConnected`, bounding rect và trạng thái animation qua rAF, đồng thời theo dõi promise của CSS transition đi ra. Run tập trung lọc đúng `CSSTransition` và property, không lẫn entrance animation đã hoàn tất:

- AppShell bắt đầu đi ra: **1793754568658.4001ms**.
- Transition đi ra bị hủy: **1793754568854.7002ms**, khoảng **196.3ms** sau bắt đầu; AppShell đã `isConnected=false`, width0.
- LoginScene bắt đầu đi vào: **1793754568860ms**, khoảng **201.6ms** sau bắt đầu; AppShell vẫn detached, không còn animation.
- LoginScene hoàn tất: **1793754569476.7002ms**. Một entrance bị hủy do StrictMode rồi entrance thay thế hoàn tất; không tái mở lỗi StrictMode đã sửa.
- **0 frame** có cả hai màn còn kết nối và cùng chuyển động; CSS transition đi ra **cancelled=true, completed=false**.

Source: AccountMenu kích hoạt trạng thái đi ra rồi gọi router.replace/refresh ở rAF kế tiếp; AppShell không có cơ chế giữ biểu diễn cảnh đi ra trong khi route đích mount. Đổi timer thành rAF giúp điều hướng sớm hơn nhưng không tạo cặp scene cùng tồn tại đến completion.

Bằng chứng: `docs/reviews/evidence/phase7-package03-codex-review-05/browser-summary-run02.json`, `reviewer05-timeline.json` trong run **phase7-package03-review05-2026-11-04T01-09-16-122Z**. Run đầy đủ trước đó cũng cho0 frame overlap và AppShell detached tại incomingStart; không dùng chỉ số completion của run đầu vì observer còn bắt entrance cũ đã finished.

### Login: fixed delay600ms còn nguyên

`src/components/login-form.tsx:117` vẫn đặt setTimeout600 rồi mới router.replace(safeReturnTo). Source LoginForm/AppShell/LoginScene không thay đổi so với review04.

Probe component mới `work/phase7/codex-review-package03-05/forward-timing.test.tsx` dùng LoginForm thật, mock response auth thành công và router, giữ `sanitizeReturnTo` thật. Sau khi success callback bắt đầu cảnh đi ra, tại **599ms router.replace chưa được gọi**; test FAIL đúng điều kiện cần để incoming có thể bắt đầu trước khi outgoing hoàn tất. Đây là bằng chứng cơ chế điều phối client, không phải live auth integration.

Live DB PENDING cho phép ghi rõ phần chưa tích hợp, nhưng không đóng finding về timer/UI đã biết. Không được nới sanitizer hay bypass guard để ép fixture vào protected destination.

## Kiểm chứng độc lập và giới hạn

- **Unit hồi quy:80/80 PASS**,12 test files, mỗi file chạy trong tiến trình riêng; không OOM. Probe forward mới1FAIL, tổng **80PASS/1FAIL**, không pending/missing trong các assertion đã thu. Các kết quả JSON/raw/exit theo từng file ở evidence review05.
- **Browser full run:25PASS/1FAIL** trên26 identities, thiếu/thừa/trùng đều0.25 ca bàn giao PASS; R05-T01FAIL. Run tập trung sau khi sửa observer chỉ theo dõi CSS transition đi ra: **R05-T01FAIL** cùng nguyên nhân. Không cộng lượt chạy lặp thành coverage mới.
- Cả hai browser runs: page/console/CSP errors0, lifecycleErrors=[], teardownSuccess/childRunClean/isolationVerified/portFreeAfter=true, process audit clean=true, validationErrors=[], port13028 được giải phóng. Chỉ synthetic logout response303 và public LoginPage thật, No-DB. Không gọi đây là revoke/session live PASS.
- ESLint `--max-warnings=0` và tsc `--noEmit --incremental false`: **exit0**, chạy tuần tự sau unit. Dependency và childenv cục bộ/cô lập, không đọc env thật.
- Review không yêu cầu750ms hay một con số tổng cố định trên môi trường dev. Điểm chặn là **không có overlap hiển thị và không hoàn tất cảnh đi ra**, cộng với timer nối đuôi ở forward; yêu cầu thiết kế vẫn timeline chung khoảng600ms, đúng chiều/shared easing.

## Đối chiếu và bảo toàn

- Handoff index: **44/44** kiểm tra khớp (24 evidence +20 key/frozen); before hashes khớp review04. Index reviewer04: **45/45** khớp.
- Trong4064 tệp đã chụp trước review05, chỉ AccountMenu thay đổi từ trạng thái reviewer04 khi nhận handoff; trong phiên review05 toàn bộ tệp này phải giữ nguyên (xem audit/preservation-after).
- AccountMenu hiện tại SHA256: `57A4626B6F2AE8440A1D12E020CBCD4432C267AD001493ED12AE5E5E865BFE84`. LoginForm giữ `0C11783BA5860E9C89398FC81BFD9C938C74F6FEB7658271F34D5ED6F3A89159`.
- Frozen6/CURRENT_STATE khớp index. Không sửa historical source/tests/evidence; reviewer chỉ tạo tệp review05/verdict/prompt mới. Giữ dirty tree.

### Sự cố đường dẫn ở launcher reviewer, không che rawFAIL

Launcher full run được sao chép còn trỏ output root review04. Core vẫn chạy26 ca và teardown xong; sau đó write-once summary bị **EEXIST**, launcher exit1, không ghi đè summary cũ. Reviewer giữ raw output và snapshot launcher/suite lần đầu, di chuyển **duy nhất thư mục run review05 vừa tạo** sang evidence review05, byte-for-byte; manifest giữ đường dẫn gốc để không sửa raw. `collect-browser.mjs` thu summary từ manifest và kiểm tra audit. Không chạy lại25 baseline để đổi kết quả.

Run tập trung mới dùng đúng output root, chỉ sửa phép quan sát để lọc CSS exit và tái đo R05-T01; exit1 là assertion FAIL, teardown sạch. Chi tiết ở hai summaries và audit. Đây là lỗi hạ tầng reviewer được ghi rõ, không phải finding sản phẩm mới.

## Bước tiếp theo

Giao Gemini **`docs/reviews/PHASE7_PACKAGE03_GEMINI_FIX_PROMPT_05.md`**: sửa cơ chế scene/navigation thực ở cả hai chiều, chứng minh rendered overlap và completion, giữ bảo toàn auth/reduced motion và mọi phần đã đạt. Bàn giao **Implementation Report06** rồi Codex review tiếp. Chưa chuyển sang Gói4–6.
