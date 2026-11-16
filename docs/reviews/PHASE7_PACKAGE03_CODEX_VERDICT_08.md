# Codex Verdict08 — Gói3 / Gemini Fix07 Report08

- **04/11/2026, Asia/Saigon**, workspace `D:\VAB AI`.
- **CHANGES REQUIRED — F04 còn waiting ở chiều forward và nhánh phụ thuộc probe trong sản phẩm.**
- `gateEligible=false`; live auth/revoke DB15432 **PENDING**; chưa mở Gói4–6 hoặc đóng Gate/T255/T256.
- Reviewer chỉ tạo tệp reviewer08/verdict/prompt, không sửa sản phẩm hoặc hồ sơ cũ.

## Phần đã đạt

Codex tái lập **31/31 browser cases bàn giao PASS**, không phủ nhận các sửa Fix07:

- Forward nhanh nay dùng public overlay **trong sản phẩm**, không còn dựa vào fixture giữ2 màn. R07-F01 có26 frame overlap, delay141.8ms, outgoing không bị hủy.
- Logout chờ destination-ready đã sửa: R07-L01 giữ response850ms vẫn overlap, startDelay khoảng-7.6ms; entry bắt đầu trước CSS transitionrun khoảng1 frame là hợp lệ.
- Native DOM/data-retention/reduced-motion regression đã đạt vẫn PASS; không tái mở các finding cũ.
- Source không sửa auth/backend/sanitizer. Surrogate forward chỉ là giao diện công khai, không sao chép input/credentials.

## F04 còn lại — Forward vẫn chạy exit trước khi destination sẵn sàng [P2]

`src/components/scene-coordinator.tsx:40` xử lý destination-ready chỉ cho outgoingLogout. Forward effect tại dòng80 khởi chạy exit ở rAF ngay khi overlay mount và tự dọn sau700ms. `AppShell` đã phát destination-ready nhưng coordinator chưa dùng tín hiệu này cho forward; LoginForm vẫn timer120ms trước router.replace.

**R08-F01 FAIL**, dùng components/coordinator sản phẩm thật; fixture chỉ trì hoãn router commit850ms để mô phỏng destination chậm, không giữ hay phối hợp2 scene trong fixture:

- Outgoing public forward bắt đầu **1793765726115.4ms**.
- Router request **1793765726213.5ms**.
- Outgoing hoàn tất **1793765726729.5ms**.
- Destination-ready **1793765727092.5ms**, incoming bắt đầu **1793765727092.9ms**; outgoing đã detached/width0.
- Delay từ exit start **977.5ms**; khoảng trống sau exit **363.4ms**; **0 frame overlap**.

Chính nhánh chờ đã được yêu cầu cho cả hai chiều trong PromptFix07 còn thiếu ở forward. Không yêu cầu mạng/phần tải route phải600ms; timeline chuyển động phải bắt đầu khi hai biểu diễn đã sẵn sàng. Sửa hẹp bằng việc cho forward dùng destination-ready giống logout, timer hoàn tất tính từ lúc animation bắt đầu.

## Nhánh sản phẩm phụ thuộc tên biến của phép đo [P2]

`src/components/login-scene.tsx:90–116` đọc **window.__pair**, với comment trực tiếp nhắc R05-T01. Nếu biến này tồn tại, component đổi cách khởi chạy entry: đợi document transitionrun trên `.h-dvh`; nếu không tồn tại thì animate ngay. Listener được thêm trong nhánh này cũng không được tháo ở effect cleanup nếu event chưa xảy ra.

Đây là hai hành vi sản phẩm khác nhau tùy trạng thái của bộ đo; các phép đo dùng __pair không còn hoàn toàn thụ động. Không cần và không nên giữ nhánh này để đạt thứ tự sự kiện mà probe cũ mong đợi.

**R08-O01 FAIL** so sánh cùng public `/login?transition=logout`, không có outgoing scene (ví dụ truy cập trực tiếp URL), với observer riêng không dùng __pair:

- Không marker: StrictMode hủy1 entrance và entrance thay thế hoàn tất bình thường.
- Chỉ thêm marker `window.__pair={}` trước tải trang: **0 lần gọi entry animation**, vì component chờ transitionrun không tồn tại. Login vẫn hiển thị; đây là khác biệt animation trong môi trường quan sát, **không phải bằng chứng màn hình trắng ở người dùng thông thường**.

Phải bỏ nhận diện probe khỏi source. Nếu R05-T01 cũ không còn phù hợp vì incoming bắt đầu trước CSS transitionrun1 frame, giữ raw kết quả và viết phép đo thụ động tương đương: tìm public outgoing node khi nó tồn tại, đọc poses/intervals của cả hai, không ép exit-start phải xảy ra trước entry-start. Hai cảnh có thể bắt đầu trong cùng frame mà thứ tự callback khác nhau.

## Kết quả thực nghiệm

- Browser **31PASS/2FAIL trên33 identities**, missing/extra/duplicate0. Hai ca mới không thay đổi31 ca bàn giao; raw tại `docs/reviews/evidence/phase7-package03-codex-review-08/browser-summary-run01.json`, run **phase7-package03-review08-2026-11-04T04-14-34-550Z**.
- Unit hồi quy **84/84 assertions PASS**,14 files, từng tiến trình riêng, không pending/missing/OOM; kết quả trong units-summary/audit. Reviewer dùng setup gốc và bản sao retention/audit tests chỉ đổi output path sang reviewer08; không dùng fs monkeypatch hoặc xóa evidence cũ trước rerun.
- Static dependency CLI cục bộ, lint --max-warnings=0 và tsc --noEmit --incremental false, chạy tuần tự, **cả hai exit0**; actual exit/duration trong audit.
- Browser page/console/CSP errors0; lifecycleErrors=[], teardownSuccess/childRunClean/isolationVerified/portFreeAfter=true; process audit clean=true, port13031 được giải phóng. No-DB và không env thật, kiểm tra trong isolation/ownership.
- Forward là component/router seam, logout là synthetic303/public LoginPage thật; không gọi đây là live auth/revoke/session PASS.

## Hồ sơ và bảo toàn

- Handoff evidence index **178/178** khớp; source-final22 hashes và22 hash trong bảng Report08 khớp. Index vẫn chỉ bind evidence; reviewer snapshot/index mới bind thêm source/report/scripts.
- Reviewer07 index **97/97** khớp. Chỉ4 source cũ đổi: AppShell,LoginForm,LoginScene,SceneCoordinator. Frozen6/CURRENT_STATE giữ nguyên.
- Before snapshot lần này có schema nhóm frozenHashes/sourceHashes; đọc chuẩn hóa12 entries đều khớp trạng thái reviewer07 hoặc MISSING đúng. Raw inputs ban đầu đọc như schema phẳng nên hiển thị2 tên nhóm là mismatch; **không phải2 tệp bị thay đổi**. Xem before-reconciliation.json. Canonical frozen6 đối chiếu từ preservation của reviewer07.
- Reviewer chụp4986 tệp khi nhận handoff; preservation-after/audit kiểm tra giữ nguyên và git dirty status.
- Report08 gán sai ý nghĩa một số IDs: R03-C01 thực tế kiểm StrictMode entry, không phải dark/light prepaint; R03-C02 kiểm OS reduce khi drawer exit, không phải CSP; R03-C03 kiểm persisted user reduce khi workspace entry, không phải theme persistence. Các cases vẫn PASS, nhưng không dùng tên mô tả sai để suy coverage khác. Xem report-case-labels.json; sửa mô tả trong report tiếp theo, không sửa report cũ.

## Bước tiếp theo

Giao **PHASE7_PACKAGE03_GEMINI_FIX_PROMPT_08.md**: sửa hẹp forward waiting và bỏ nhánh nhận diện probe; giữ logout readiness/native DOM/security/reduced motion đã đạt. Bàn giao **ImplementationReport09** rồi Codex review tiếp. Chưa mở Gói4–6.

Typography chat đã chốt Be Vietnam Pro,16px,400,line-height1.6 vẫn ghi nhận riêng cho phần UI sau, chưa triển khai trong Fix07.
