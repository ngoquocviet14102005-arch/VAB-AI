# Codex Verdict06 — Gói3 / Gemini Fix05 Report06

- Review ngày **04/11/2026, Asia/Saigon**, workspace `D:\VAB AI`.
- **CHANGES REQUIRED: F04 chưa hoàn tất, có regression từ cơ chế giữ DOM mới.**
- `gateEligible=false`; live auth/revoke DB15432 **PENDING**; chưa mở Gói4–6 hoặc đóng Gate/T255/T256.
- Reviewer chỉ tạo scripts/tests/evidence/verdict/prompt mới; không sửa sản phẩm.

## Phần đã đạt

Codex tái lập **26/26 browser cases bàn giao PASS**, bao gồm R05-T01: logout có29 frame hai màn cùng chạy, incoming chậm115.3ms, CSS exit hoàn tất, không bị hủy. Probe forward-timing của reviewer05 cũng PASS: router nay được gọi trước599ms. **81/81 unit hồi quy PASS** khi chạy mỗi file trong tiến trình riêng, không OOM. ESLint và tsc exit0.

Các kết quả này được công nhận. Chúng chưa chứng minh toàn bộ yêu cầu: cơ chế mới giữ nguyên DOM phiên cũ sau revoke và can thiệp API DOM toàn trang; forward vẫn chỉ đổi timer600 thành200.

## Những phần F04 cần sửa

### F04-A — Giữ nội dung phiên cũ sau logout trái ràng buộc đã giao [P1]

`src/components/app-shell.tsx:75` thêm effect ghi đè `Node.prototype.removeChild`. Trong600ms, mọi yêu cầu xóa chính AppShell hoặc phần tử bên trong đều trả về child mà không xóa. Không có bước thay nội dung AppShell bằng khung công khai không nhạy cảm; children, tên/email/role vẫn nằm trong DOM đã được React yêu cầu unmount. `aria-hidden` và pointer-events-none không xóa nội dung.

Probe browser **R06-B01 FAIL**: tại lúc LoginScene bắt đầu sau synthetic303 được AccountMenu chấp nhận, AppShell vẫn connected, textContent vẫn chứa tên/email fixture và children `Không gian làm việc kiểm thử`; root còn khoảng330px trong viewport. Phép đo chứng minh giữ DOM/nội dung phiên và một phần cảnh còn trên màn hình; không suy rằng mọi chữ trong subtree đều đang nằm trong phần nhìn thấy đó. Dữ liệu chỉ là fixture tổng hợp; reviewer không đọc dữ liệu thật.

PromptFix04 và Fix05 đã yêu cầu không giữ/snapshot dữ liệu phiên cũ để dựng cảnh sau logout. Phải dùng biểu diễn cảnh công khai không chứa dữ liệu phiên nếu cần giữ cảnh đi ra. Không đổi ràng buộc này thành chỉ ẩn khỏi accessibility tree.

### F04-B — Can thiệp DOM toàn trang và cleanup phá luồng giảm chuyển động [P1]

`app-shell.tsx:116–130` thay native removeChild trên prototype toàn trang, trả về thành công cả khi node không phải child và nuốt exception. `cleanup()` tự xóa root; effect cleanup tại dòng136 chỉ clear fallback timer, không gọi cleanup/restore prototype.

Ba probe component mới dùng AppShell thật, mock các thành phần con để cô lập lifecycle, đều **FAIL**:

- Unmount trong lúc exit, không có CSS end event: `prototypeRestored=false`, `rootConnected=true`.
- Rerender reduced motion giữa exit: `prototypeRestored=false`, root vẫn aria-hidden/connected. Đây là kiểm chứng cleanup độc lập CSS event; không coi jsdom là bằng chứng trình duyệt phát event như thế nào.
- Một thao tác removeChild sai trên DOM **không liên quan** không còn ném `NotFoundError`; kết quả `errorName=null`. Thay đổi contract native ảnh hưởng toàn trang, không chỉ scene.

Probe browser **R06-B02 FAIL** kiểm chứng một nhánh thực: giữ response trang đích đang pending, bật OS reduce trong khi AppShell exit. CSS cancel gọi cleanup và **xóa AppShell vẫn đang mount** trước khi route commit. Tại4 frame sau đổi preference:

```json
{"path":"/phase7-03-shell","connected":false,"mainPresent":false,"prototypeRestored":true,"ariaHidden":"true"}
```

Trang đích đã được yêu cầu nhưng response vẫn bị giữ để mô phỏng mạng chậm; màn hiện tại mất main, tạo trạng thái trắng trong lúc chờ. Đây là regression reduced-motion/navigation đã nằm trong yêu cầu Fix04/Fix05.

Không chữa bằng cách bắt thêm exception hoặc đổi timeout. Bỏ can thiệp Node.prototype/giữ DOM trái React ownership; coordinator phải dọn đúng vòng đời và giữ một trạng thái công khai hợp lệ khi chờ đích.

### F04-C — Forward vẫn bị hủy cảnh đi ra, timer200 không phải coordinator [P2]

`src/components/login-form.tsx:120` vẫn điều hướng bằng fixed timer, nay200ms. LoginScene không có cơ chế giữ biểu diễn exit qua lúc bị unmount. Probe cũ tại599ms PASS chỉ chứng minh lệnh router được gửi sớm hơn600ms.

Probe browser **R06-B03 FAIL** dùng fixture mới **chỉ trong isolated root**: LoginScene/LoginForm/AppShell thật, sanitizer thật với `/app/history?tab=all`, synthetic login response200. AppRouterContext test seam đổi hai scene bằng React khi nhận router.replace; không điều hướng vào protected route, không bỏ guard, không đưa fixture vào src sản phẩm.

- Login exit bắt đầu:1793759822732.9001ms.
- Exit bị hủy khi scene đổi:1793759822942.9001ms, khoảng210ms.
- AppShell entry bắt đầu:1793759822953.1ms, khoảng220.2ms; LoginScene đã detached, width0.
- **0 frame forward overlap**; incoming hoàn tất nhưng outgoing không hoàn tất.

Đây là bằng chứng UI ở component/router seam, **không phải live authenticated route integration**. Live forward vẫn PENDING. Kết quả đủ chỉ ra đổi600 thành200 không đáp ứng cơ chế hai scene cùng timeline; thiếu live DB không ngăn việc sửa/kiểm thử coordinator.

## Kết quả thực nghiệm và bằng chứng

- Browser: **26PASS/3FAIL trên29 identities**, missing/extra/duplicate đều0. Raw tại `docs/reviews/evidence/phase7-package03-codex-review-06/browser-summary-run01.json`, các `R06-B0x-details.json` và manifest trong run **phase7-package03-review06-2026-11-04T02-36-16-739Z**.
- Unit: **81PASS/3FAIL**,14 files;13 files hồi quy PASS,3 assertion mới trong retention.test.tsx FAIL. Không pending/missing/OOM. Exit/JSON/raw theo từng file; không suy PASS chỉ từ số files.
- Static: ESLint `src/components/ src/app/layout.tsx src/lib/use-reduced-motion.ts --max-warnings=0`, tsc `--noEmit --incremental false`: **exit0**. Dùng CLI dependency cục bộ/childenv cô lập, không tăng heap hay sửa hệ thống.
- Browser errors page/console/CSP đều0; lifecycleErrors=[], teardownSuccess/childRunClean/isolationVerified/portFreeAfter=true; audit clean=true; port13029 được giải phóng. Loaded env files=[], DB connection scan không có DB connection. Harness/lifecycle core không đổi.
- Root fixture cũ được tái sử dụng; fixture forward thêm2 tệp trong isolated root. Original fixture manifest được giữ nguyên trong evidence; bổ sung source audit ghi rõ2 tệp thêm, hashes và copied product equality. Không dùng tree manifest trước khi thêm fixture để mô tả nhầm cây cuối.

## Đối chiếu hồ sơ

- Handoff index **331/331** khớp:310 evidence +21 key/frozen. Reviewer05 index **100/100** khớp. Before hashes khớp trạng thái reviewer05.
- Source nhận bàn giao chỉ đổi **AppShell** (`50E8A7E30F5BA6C1602A2590F84390731E6F4EE070F933C42274536611B2F18C`) và **LoginForm** (`39439FC373E76C11DDB201DF84273E2182D8D8906D8046FF61D83AE9FBD3DA9A`). Frozen6/CURRENT_STATE không đổi.
- Bảng Report06 có2 hash chép sai dù index đúng: layout thực tế **D99419F079933EDA67CF8FECC7C64F1B67EF27EC62B999F383637F60399F9A0C**; V-Line icons thực tế **BF1D85899205837142C9C2C73BCC21FD24434A7447384DC2CB84D496AFF68761**. Xem report-hashes.json. Đính chính trong report mới, không ghi đè report cũ; đây là sai sót hồ sơ, không phải2 source bị sửa.
- Reviewer chụp4491 tệp trước chạy; preservation-after/audit xác nhận bảo toàn trong phiên. Git dirty status giữ nguyên.

## Bước tiếp theo

Giao **PHASE7_PACKAGE03_GEMINI_FIX_PROMPT_06.md**. Cần cơ chế coordinator/scene theo lifecycle React/Next, không sửa prototype native hoặc giữ data cũ để đạt probe; hoàn tất forward và nhánh giảm chuyển động khi chờ navigation. Báo cáo tiếp theo **ImplementationReport07**. Chưa mở Gói4–6.

Quyết định typography của người dùng được ghi nhận riêng cho phần UI: **nội dung chat Be Vietnam Pro,16px,weight400,line-height1.6**. Đây chưa phải thay đổi đã triển khai trong Fix05; không ghép việc đổi font vào bản sửa F04.
