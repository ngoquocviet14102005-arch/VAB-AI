# Codex Verdict07 — Gói3 / Gemini Fix06 Report07

- **04/11/2026, Asia/Saigon**, workspace `D:\VAB AI`.
- **CHANGES REQUIRED — còn F04: điều phối forward trong sản phẩm và chờ destination.**
- `gateEligible=false`; live auth/revoke DB15432 **PENDING**; chưa mở Gói4–6 hoặc đóng Gate/T255/T256.
- Reviewer không sửa source sản phẩm. Chỉ thêm reviewer07 tests/fixtures/scripts/evidence/verdict/prompt.

## Đã xác nhận sửa đạt

Codex tái lập **29/29 browser cases bàn giao PASS**. Việc gỡ override Node.prototype.removeChild và đưa public logout skeleton vào SceneCoordinator được công nhận:

- R06-B01PASS: AppShell cũ được tháo theo vòng đời React khi route đích mount, không giữ DOM phiên cũ trong outgoing overlay.
- R06-B02PASS: bật OS reduce khi destination pending không xóa nhầm AppShell/không làm trắng main.
- Native contract và3 retention unit assertions PASS; không tái mở regression giữ DOM/prototype của Fix05.
- Logout nhanh: R05-T01 có30 frame overlap, start delay114.5ms, outgoing hoàn tất không bị hủy. Overlay công khai được phép thay biểu diễn outgoing AppShell theo yêu cầu bảo toàn dữ liệu.

Source/layout giữ theme/prepaint/nonce. Các lỗi đã đạt ở những đợt trước không bị mở lại.

## F04-C vẫn còn: logic giữ hai màn nằm trong fixture

`src/components/scene-coordinator.tsx` chỉ lắng nghe `vab:logout-transition` và quản lý `outgoingLogout`; không điều phối forward. `LoginForm` vẫn gọi router.replace bằng **fixed timer150ms**. `LoginScene` không đổi so với reviewer06.

Handoff R06-B03PASS, nhưng `work/phase7/package03-gemini-fix06/prepare-app-06.mjs` đã thay router seam bằng **logic chuyển cảnh riêng của fixture**:

- `sceneState: login -> transitioning -> app`.
- Khi transitioning, fixture giữ LoginScene và mount AppShell đồng thời bằng2 nhánh JSX, đặt absolute/z-index.
- Timer750ms trong fixture mới bỏ LoginScene.

Logic này không nằm trong sản phẩm.26 frame overlap được reviewer tái lập trên fixture đó chứng minh fixture giữ được2 màn; chưa chứng minh sản phẩm giữ được2 màn khi navigation thay trang. Cho phép đổi selector/fixture để đo kiến trúc mới không đồng nghĩa cho phép fixture tự cung cấp phần nghiệp vụ mà sản phẩm còn thiếu.

**R07-F01 FAIL** đối chiếu với seam thay trang React thông thường, giữ AppRouterContext/sanitizer/components thật và root SceneCoordinator thật, không thêm state giữ2 màn hoặc timer của fixture:

- Login exit bắt đầu **1793762367731.3ms**.
- Exit bị hủy **1793762367887.8ms**, khoảng156.5ms sau bắt đầu.
- AppShell entry bắt đầu **1793762367897.2ms**, delay165.9ms; LoginScene đã detached, width0.
- **0 frame overlap**, outgoingCancelled=true; incoming có hoàn tất.

Fixture đối chiếu chỉ ở isolated root `/phase7-07-forward`, với returnTo hợp lệ `/app/history?tab=all`; router seam chỉ thay trang, synthetic login200. Không vào protected route, không thay sanitizer/requireUser. Đây là **component/router UI proof**, không phải live auth integration. Live PENDING không ngăn việc chỉ ra phần coordinator sản phẩm vẫn thiếu.

## F04 waiting: overlay chạy hết trước khi destination sẵn sàng

SceneCoordinator bắt đầu logout overlay ngay khi nhận event, dọn khi transition kết thúc hoặc timer700ms; không có tín hiệu destination ready. LoginScene lại tự chạy entry600ms khi mount. Vì thế mạng chậm vẫn biến hai animation thành nối đuôi.

**R07-L01 FAIL** dùng synthetic logout303 và public LoginPage thật; chỉ giữ response navigation đến `/login?transition=logout` thêm850ms, không làm chậm API xác nhận logout:

- Public outgoing bắt đầu **1793762369847.5999ms**.
- Public outgoing hoàn tất **1793762370493ms**.
- Login entry bắt đầu **1793762370836.2ms**: delay988.6ms từ exit start, **343.2ms sau exit đã xong**.
- Incoming hoàn tất **1793762371464.0999ms**; không có overlap.

Đây là nhánh waiting destination đã yêu cầu ở Fix04–06. Không yêu cầu tổng navigation kể cả thời gian mạng phải600ms; cần **tách thời gian chờ route khỏi timeline chuyển động chung khoảng600ms**. Việc giữ scene an toàn trong lúc chờ không đồng nghĩa chạy exit hết trước khi incoming tồn tại.

## Kiểm chứng độc lập

- Browser **29PASS/2FAIL trên31 identities**, missing/extra/duplicate0. Hai fail mới là counterexample trên; không phủ nhận29 ca bàn giao đã đạt. Raw tại `docs/reviews/evidence/phase7-package03-codex-review-07/browser-summary-run01.json` và details trong run **phase7-package03-review07-2026-11-04T03-18-39-976Z**.
- Unit hồi quy **84/84 assertions PASS**,14 files riêng từng tiến trình, không pending/missing/OOM; kết quả trong `units-summary.json`/audit. Reviewer dùng setup gốc và bản sao retention/audit test chỉ đổi output directory sang reviewer07, giữ assertions; không dùng monkeypatch fs.writeFileSync trong setup của Gemini và không ghi vào reviewer06.
- Static: dependency CLI cục bộ, ESLint --max-warnings=0 và tsc --noEmit --incremental false, chạy tuần tự, **cả hai exit0**; actual exit/duration trong audit.
- Browser page/console/CSP errors0, lifecycleErrors=[], teardownSuccess/childRunClean/isolationVerified/portFreeAfter=true, process audit clean=true. Port13030 giải phóng. No-DB, không env thật; xem isolation và ownership.
- Chỉ No-DB UI/component proof; không công bố live login/revoke/session PASS, không thay đổi auth boundary.

## Hồ sơ và bảo toàn

- Handoff evidence index **94/94** khớp; index này chỉ bind evidence, chưa bind source/scripts/report. Reviewer kiểm tra source-final riêng và bind toàn bộ đầu vào ở snapshot/index mới. **22 source/frozen hashes final và22 hash trong Report07 khớp**, before hashes khớp review06.
- Reviewer06 index **95/95** khớp. Từ trạng thái review06:4 tệp cũ sửa (layout,AccountMenu,AppShell,LoginForm), thêm SceneCoordinator; đúng phạm vi được cho phép. Frozen6/CURRENT_STATE giữ nguyên.
- Reviewer chụp4696 tệp khi nhận handoff; kết quả bảo toàn và git status trong audit/preservation-after. Không sửa historical files hoặc dùng fixture sản phẩm để bypass guard.

## Bước tiếp theo

Giao **PHASE7_PACKAGE03_GEMINI_FIX_PROMPT_07.md**: đưa điều phối forward vào mã sản phẩm, fixture chỉ giả lập router/network; nối hai cảnh theo tín hiệu destination ready thay vì hai timer độc lập. Giữ các sửa native DOM/data/reduced motion vừa đạt. Bàn giao **ImplementationReport08** rồi review tiếp; chưa mở Gói4–6.

Typography đã chốt riêng cho nội dung chat: Be Vietnam Pro,16px,weight400,line-height1.6. Chưa triển khai trong Fix06; giữ cho phần UI khi mở đúng gói, không ghép vào sửa F04.
