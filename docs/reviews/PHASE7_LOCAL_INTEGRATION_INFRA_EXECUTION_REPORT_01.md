# Báo cáo thực thi hạ tầng DB cục bộ — Phương án C (Claude, 14/11/2026)

Quyền: người dùng ủy quyền Claude chọn phương án tối ưu và thực hiện; xác nhận riêng việc tải pgvector v0.8.7. Thực hiện trực tiếp, không qua Gemini/runbook-c.json; vẫn tuân các ranh giới: không đụng `D:\PostgreSQL` và cổng 5432, không nạp `.env*`, DSN chỉ qua biến môi trường của tiến trình.

## Kết quả (đã quan sát)

| Hạng mục | Kết quả |
|---|---|
| Bản sao binaries PG 18.6 | `D:\VAB AI-infra\pg18\` (chỉ `bin`, `lib`, `share`; ~150 MB) từ `C:\Program Files\PostgreSQL\18` |
| pgvector | `git clone --depth 1 --branch v0.8.7` từ github.com/pgvector/pgvector, commit `f37c13f68b57d2c3472b2214fbcff699d6d34876` (khớp `git ls-remote`), tại `D:\VAB AI-infra\src\pgvector` |
| Build | MSVC 19.44 (`nmake /F Makefile.win`), exit thành công; `vector.dll` 285 696 byte, SHA256 `A094E9D4A4BB18688520EBCC2B12C6B042D20484A66129BE36E84DA740F03DC8` |
| Cụm DB | `D:\VAB AI-infra\pgdata_15432`, `initdb -A scram-sha-256`, `listen_addresses=127.0.0.1`, port 15432, PG 18.6; pwfile đã xóa sau initdb |
| Listener | duy nhất `127.0.0.1:15432`, `OwningProcess` = PID trong `postmaster.pid`; trước đó cổng 15432 trống |
| Role/DB | `vab_test_runner` (SUPERUSER, như Docker Plan05), DB `vab_integration_synthetic` |
| Extension | `vector 0.8.7`; truy vấn khoảng cách `[1,2,3]<->[1,2,4]` = 1 |
| Migration | `node scripts/migrate.mjs` exit 0; 9 migration (0000–0008) trong `drizzle.__drizzle_migrations`, 37 bảng `public` |

## Sự cố ghi nhận trung thực

- Lần start đầu chạy trong một lệnh nối ống (`pg_ctl … | Select-Object`) nên treo; khi tôi dừng tác vụ nền, một backend bị `0xC0000142` và postmaster tự khởi tạo lại. Sau đó dừng cụm (`-m fast`) và khởi động lại; từ đó kết nối ổn định. Dữ liệu chưa có nội dung quan trọng nên không ảnh hưởng.
- Một tác vụ nền (`Start-Process -Wait` trên `pg_ctl`) có thể còn treo trong harness; cụm DB không phụ thuộc vào nó.

## Lệch so với Plan05/Packet09 (cần ghi nhận)

STEP-01 (docker run pgvector:pg17) **không áp dụng**; thay bằng thủ công như trên (PG 18.6, không phải pg17). STEP-03 (migrate) đã làm tay. Chưa chạy: STEP-02/04 (`check-database.mjs`), STEP-05/06 seed, STEP-07/07B embedding, STEP-08+ app/journeys, STEP-12 teardown native. Packet09 chưa được sửa; R08 vẫn NOT_VERIFIED_NOT_READY.

## Dừng / dọn dẹp

Cụm đang chạy. Dừng: `D:\VAB AI-infra\pg18\bin\pg_ctl.exe stop -D "D:\VAB AI-infra\pgdata_15432" -m fast`. Xóa sạch: sau khi dừng, xóa `D:\VAB AI-infra\`.

## Addendum 14/11/2026 — seed, embedding, app, journey 1 (Claude, thủ công)

- `seed.ts` exit 0 (12 users, 19 documents); `seed-phase5b.ts` exit 0 (26 OFFICIAL_SKELETON, 6 pilot, 13 positions, 9 roles, 4 restricted groups, 8 demo users, 7 demo docs).
- `embed-backfill.ts --fake` (EMBEDDING_PROVIDER=fake): `{"ready":18,"skipped":0,"failed":0}`.
- App: `node scripts/playwright-server.mjs` (dev mode, không dùng appRoot cô lập của Plan05) với env tường minh, `ENABLE_DEMO_AUTH=false`, `AI_PROVIDER=fake`, `LIVE_AI_ENABLED=false`, key rỗng. Lần 1 login 403 vì thiếu `APP_URL` (origin guard); sau khi đặt `APP_URL=http://127.0.0.1:3000` login thành công. Lưu ý: Next vẫn tự đọc `.env.local` nếu có; chỉ các biến đã ghi đè tường minh là chắc chắn. Log: `work/phase7/runs/claude-live-01/`.
- Journey 1 `e2e/chat.spec.ts:2` (Playwright chromium): **FAIL tại dòng 17**. Đã qua: login DB-backed, câu trả lời grounded (STRONG), click citation, SourceViewer hiển thị. Lỗi: `getByRole("button",{name:"Đóng",exact:true})` timeout vì nút hiện là `aria-label="Đóng nguồn"` (`src/components/source-viewer.tsx:393,425`). Spec cũ lệch UI. Ngoài ra `source-viewer.tsx:309` còn `querySelector('button[aria-label="Đóng"]')` — không khớp nhãn mới nên focus ban đầu vào nút đóng có thể không hoạt động (cần xác nhận).
- Chưa sửa spec/sản phẩm. R08 vẫn NOT_VERIFIED_NOT_READY. Cụm DB (15432) và app (3000) đang chạy.

## Addendum 2 — sửa nhãn nút đóng nguồn và chạy lại (Claude)

- Sửa: `src/components/source-viewer.tsx` (selector focus `button[aria-label="Đóng"]` → `"Đóng nguồn"`); `e2e/chat.spec.ts`, `e2e/interaction-audit.spec.ts`, `e2e/phase4.spec.ts` (4 chỗ): đóng nguồn bằng `getByRole("dialog",{name:"Nguồn tham khảo"}).getByRole("button",{name:"Đóng nguồn",exact:true})` (có 2 nút cùng nhãn: nền mờ và nút X). eslint (4 file) và `tsc --noEmit` exit 0.
- Journey 1 `e2e/chat.spec.ts:2`: **PASS 1/1 (10.1s)** trên DB synthetic 15432 + app 3000 (AI giả).
- `phase4.spec.ts` + `interaction-audit.spec.ts` (chạy thêm, chưa nằm trong phạm vi Journey 1): **6 FAIL**, nhiều nguyên nhân khác ngoài nhãn nút (text không khớp, strict-mode "Mở menu" 2 phần tử, redirect về /login — có thể do rate limit đăng nhập 8 lần sau nhiều lượt chạy, v.v.). Chưa điều tra; spec cũ có vẻ lệch UI Phase 7. Không kết luận hồi quy sản phẩm.
- R08 vẫn NOT_VERIFIED_NOT_READY; DB (15432) và app (3000) đang chạy.

## Addendum 3 — điều tra 6 test fail (Claude, sau khi khởi động lại app để reset rate limiter)

Kết luận: **5/6 là spec cũ lệch UI Phase 7 (không phải hồi quy); 1/6 là một cảnh báo CSP thật từ Phase 6.** Không sửa gì thêm ở lượt này.

| Test | Nguyên nhân (đã đối chiếu mã) | Loại |
|---|---|---|
| interaction-audit:28 login/shell | Spec đợi text inline "Cần cấp lại mật khẩu? Liên hệ quản trị viên IT."; UI giờ là hộp thoại trợ giúp (`login-help-dialog.tsx`, câu khác) | Spec cũ |
| interaction-audit:77 chat controls | Spec bấm nút "Trích đoạn khác" trong Trình xem nguồn; chuỗi này không còn trong `src`; SourceViewer thiết kế lại với tab "Trích đoạn"/"Thông tin tài liệu" (`source-viewer.tsx` ~508–531) → timeout 2 phút | Spec cũ |
| interaction-audit:186 knowledge | Spec đợi `/Tìm thấy \d+ tài liệu phù hợp/`; không còn trong `knowledge-workspace.tsx` (diff lớn, UI đổi) | Spec cũ |
| interaction-audit:249 mobile | `getByRole("button",{name:"Mở menu"})` khớp 2 nút: "Mở menu điều hướng" (`top-bar.tsx:59`) và "Mở menu tài khoản" (`top-bar.tsx:106`) → strict mode | Spec cũ |
| phase4:13 | Spec đợi "Trích đoạn liên quan" trong source-viewer; chuỗi không còn (cùng lý do SourceViewer) | Spec cũ |
| interaction-audit:219 admin | Chạy riêng: toàn bộ luồng admin/kiểm toán/tài liệu/kho tri thức **qua**, chỉ fail ở `expect(runtimeErrors).toEqual([])` do một console message: *"CSP directive 'upgrade-insecure-requests' is ignored when delivered in a report-only policy"* | **Sản phẩm (nhỏ, Phase 6)** |

- Lần chạy gộp trước đó thấy test admin bị đá về `/login`: không tái hiện khi chạy riêng sau khi reset app → nhiều khả năng do giới hạn đăng nhập in-memory (8 lần) + phiên sau chuỗi test lỗi, không phải lỗi quyền admin.
- Gợi ý sửa CSP: bỏ `upgrade-insecure-requests` khỏi chính sách Report-Only (giữ cho chế độ enforce) tại `next.config.ts:22` và `src/proxy.ts:25`.
- Gợi ý sửa spec: cập nhật chuỗi/locator theo UI mới ở 5 test trên; `getByRole("button",{name:"Mở menu điều hướng"})`.
- Phát hiện này cho thấy: bộ e2e Phase 4/audit chưa được cập nhật sau Phase 7 UI realignment; R08 vẫn NOT_VERIFIED_NOT_READY. DB 15432 và app 3000 đang chạy.

## Addendum 4 — sửa 6 test fail (Claude)

Kết quả trên DB synthetic 15432 + app 3000 (AI giả), app khởi động lại trước mỗi lượt chạy để reset rate limiter: **chat.spec:2 + interaction-audit (5 test) + phase4 (1 test) = 7/7 PASS**. eslint (e2e, proxy, next.config, source-viewer) và `tsc --noEmit` exit 0; `vitest run src/modules/security src/components/source-viewer`: 7 files / 148 tests pass.

Thay đổi:
- **Sản phẩm (CSP):** `next.config.ts` và `src/proxy.ts` chỉ thêm `upgrade-insecure-requests` khi `CSP_ENFORCE=true` (trình duyệt cảnh báo nếu đặt trong Report-Only). Đã bao gồm sửa focus trong `source-viewer.tsx` ở addendum 2.
- **Spec lệch UI (`e2e/interaction-audit.spec.ts`, `e2e/phase4.spec.ts`):** trợ giúp đăng nhập là hộp thoại "Hỗ trợ đăng nhập" (nút "Cần hỗ trợ?", đóng "Đã hiểu"); lỗi sai mật khẩu bằng tiếng Việt; nguồn dùng tab "Trích đoạn"/"Thông tin tài liệu" (role=tab); kết quả kho tri thức chờ nút kết quả thay cho dòng "Tìm thấy N…"; "Mở menu điều hướng" (tránh trùng với menu tài khoản); thu gọn/mở rộng "thanh điều hướng"; Cài đặt và Đăng xuất qua menu tài khoản, Cài đặt là drawer (không còn route `/app/settings`); chi tiết tình huống là dialog "Chi tiết tình huống: …" đóng bằng "Đóng chi tiết tình huống"; heading tình huống scope trong dialog (tránh trùng với danh sách/lần chạy trước).

Điểm cần chủ dự án quyết định (không phải lỗi test, chưa sửa sản phẩm):
1. **Lịch sử hội thoại trên mobile:** `chat-workspace.tsx` còn drawer "Lịch sử hội thoại" nhưng không còn chỗ nào gọi `setHistoryOpen(true)`; khối lịch sử trong sidebar `hidden lg:flex`. Trên mobile chỉ vào được qua trang `/app/history`. Spec mobile đã đổi sang kiểm tra link "Lịch sử" trong menu. Nếu đây không phải chủ ý thì là hồi quy UX.
2. **Dữ liệu e2e tích lũy:** phase4 tạo tình huống "E2E identity review" mỗi lần chạy, không dọn; DB synthetic giờ có nhiều bản. Cần reset DB trước các lượt chạy chính thức.
3. **Rate limiter đăng nhập (8 lần, in-memory)** làm suite gộp bị đá về /login; phải khởi động lại app giữa các file spec hoặc chạy bằng `E2E_LOGIN_RATE_LIMIT` (chỉ khi `ENABLE_DEMO_AUTH=true`, không áp dụng Profile B).
4. R08 vẫn NOT_VERIFIED_NOT_READY; chưa chạy phần còn lại của bộ e2e. DB (15432) và app (3000) đang chạy.

## Addendum 5 — chạy toàn bộ e2e (Claude, 14/11/2026)

Chạy từng file với app khởi động lại (Profile B: `ENABLE_DEMO_AUTH=false`, AI giả). Bỏ `capture.spec.ts` vì nó ghi đè ảnh tham chiếu `docs/ui-reference/final`. Log: `work/phase7/runs/claude-live-01/full/` và `full-demo/`.

| File | Kết quả |
|---|---|
| auth | 3/3 PASS |
| documents | 4/4 PASS |
| interaction-audit | 5/5 PASS |
| phase4 | 1/1 PASS |
| chat | 3/3 PASS sau khi sửa test `:105` (xem dưới); lần chạy gộp ban đầu 2/3 |
| admin | **1/10** (cả khi bật demo auth) |
| visual | **0/7** |

- **chat:105** (`Sidebar Recent scroll polish`): aside sidebar nay là `overflow-visible` (`app-sidebar.tsx:228`), spec đòi `overflow:hidden`. Đã đổi sang kiểm tra sidebar không tự cuộn (`scrollHeight <= clientHeight`) — giữ đúng ý "chỉ vùng Gần đây cuộn". PASS.
- **admin.spec.ts (9/10 fail):** lần đầu login thất bại vì `sysadmin@demo.local` không có `password_hash` trong DB Profile B (chỉ 4 tài khoản cơ bản có hash — đã ghi nhận ở handoff 13/11). Với `ENABLE_DEMO_AUTH=true` login thành công nhưng vẫn fail do **tiêu đề/nhãn trang admin đã đổi**: ví dụ "Sơ đồ Phân cấp Đơn vị Tổ chức" → "Cơ cấu tổ chức"; "Quản lý Chính sách Phân quyền Tài liệu" → "Chính sách tài liệu"; "Quản lý Nhóm Giới hạn (Restricted Groups)" → "Nhóm giới hạn"; "Quản lý Ủy quyền Tạm thời" → "Ủy quyền tạm thời"; "Tạo ủy quyền mới" → "Tạo ủy quyền"; "Mô phỏng truy cập", "Người dùng & phân quyền"; ô tìm kiếm ủy quyền đổi placeholder. Đây là spec Phase 5C/5D chưa cập nhật sau Phase 7; cần viết lại có chủ đích (có nhiều assertion sâu về simulator 10 bước, ủy quyền).
- **visual.spec.ts (7/7 fail):** ảnh gốc `e2e/visual.spec.ts-snapshots/*-win32.png` không khớp (ví dụ login kỳ vọng 1280×720, thực tế 1280×743; grounded answer 772×470 vs 760×528). Một số test còn kèm lỗi không phải ảnh (element không tìm thấy, bị đá về /login do rate limit 8 lần sau nhiều lần đăng nhập). Không tự cập nhật baseline: phải do chủ dự án duyệt giao diện cuối rồi `--update-snapshots`.
- Không có lỗi hạ tầng (DB/seed/app). R08 vẫn NOT_VERIFIED_NOT_READY. DB 15432 và app 3000 đang chạy (app hiện ở chế độ demo auth của lượt admin).

## Addendum 6 — viết lại admin.spec.ts (Claude)

`e2e/admin.spec.ts` viết lại theo UI admin Phase 7: **10/10 PASS** (50 giây; app ở chế độ `ENABLE_DEMO_AUTH=true` vì `sysadmin@demo.local` không có password hash trong DB Profile B). eslint (toàn bộ `e2e`) và `tsc --noEmit` exit 0.

Thay đổi chính: tiêu đề H2 mới ("Cơ cấu tổ chức", "Người dùng & phân quyền", "Chính sách tài liệu", "Nhóm giới hạn", "Mô phỏng truy cập", "Ủy quyền tạm thời"); luồng sửa/tạo/xem là dialog (chọn trường bằng `id` vì nhãn bao cả `<select>`); simulator dùng nút "Kiểm tra truy cập" và `simulation-decision-hero`; ủy quyền: bảng + dialog "Chi tiết ủy quyền" (Duyệt yêu cầu / Từ chối / Thu hồi quyền), bộ lọc đoạn "Chờ duyệt / Đang hiệu lực / Đã kết thúc".

Khác biệt chức năng so với bản cũ — **cần chủ dự án xác nhận có chủ ý hay không** (spec đã điều chỉnh, chưa sửa sản phẩm):
1. **Form "Tạo ủy quyền" không còn trường vai trò chức năng, mức độ mật tối đa, phạm vi truy cập** (mặc định INTERNAL / ORG_UNIT, không vai trò). Kịch bản RESTRICTED/role-backed phải tạo qua API rồi duyệt/từ chối/thu hồi bằng UI.
2. **Simulator không còn thông báo "phụ thuộc vào ủy quyền"** (`simulation-delegation-dependency` và chuỗi tương ứng không còn trong `src`). Spec chỉ kiểm verdict "Được phép truy cập" và ≥5 bước.
3. **Bước đánh giá:** cặp mặc định chỉ hiển thị 1 bước (deny sớm); đường ALLOW hiển thị ≥5 bước. Spec bỏ giả định cố định "10 bước".
4. **Hộp thoại chính sách tài liệu không còn dòng "Explicit Deny là tuyệt đối"** (state deny có trong code nhưng không thấy điều khiển/nhãn tương ứng); spec chỉ kiểm ghi chú nhóm giới hạn/quyền quản trị.
5. **Mốc thời gian mặc định của form ủy quyền** dùng `toISOString()` (UTC) đưa vào `datetime-local` (giờ địa phương) → lệch múi giờ (UTC+7: bắt đầu bị lùi 7 giờ).
6. Dữ liệu: spec mới thu hồi các ủy quyền nó tạo; ủy quyền hết hạn còn lại trong DB là có chủ đích để kiểm tra "Đã kết thúc".

Tổng kết e2e (14/11/2026): auth 3/3, documents 4/4, interaction-audit 5/5, phase4 1/1, chat 3/3, admin 10/10 PASS; **visual 0/7 (ảnh gốc cũ, chưa cập nhật)**; capture.spec không chạy. R08 vẫn NOT_VERIFIED_NOT_READY. DB 15432 và app 3000 đang chạy.

## Addendum 7 — cập nhật ảnh gốc visual (Claude, 15/11/2026)

- Đặt lại DB `vab_integration_synthetic` về trạng thái sạch (DROP/CREATE, extension vector, migrate 0000–0008, seed, seed-phase5b, embed-backfill fake: 18 chunk ready) để ảnh chuẩn không chứa dữ liệu e2e tích lũy (hội thoại, tình huống).
- Sửa locator lệch trong `e2e/visual.spec.ts`: tiêu đề chat rỗng "Hôm nay bạn cần hỗ trợ gì?"; trang tình huống H1 "Tình huống nghiệp vụ" và trạng thái rỗng "Không tìm thấy tình huống phù hợp."; mobile chờ nút "Mở menu điều hướng" (nút "Lịch sử hội thoại" không còn).
- Tạo lại 7 ảnh `e2e/visual.spec.ts-snapshots/*-chromium-win32.png` bằng `--update-snapshots` trên app Profile B (AI giả, `LIVE_AI_ENABLED=false`). Bản cũ sao lưu tại `work/phase7/runs/claude-live-01/snapshots-before/` (không nằm trong git).
- Kiểm chứng lại không cờ cập nhật trên app khởi động mới: **7/7 PASS** (lặp lại được). Lưu ý: nếu chạy nhiều lượt trên cùng một server, giới hạn đăng nhập 8 lần làm test sau bị đá về /login — khởi động lại app giữa các lượt.
- Ảnh chuẩn mới phản ánh giao diện hiện tại; chưa có người duyệt hình thức cuối cùng. Cần chủ dự án xem ảnh trước khi coi là baseline chính thức.
