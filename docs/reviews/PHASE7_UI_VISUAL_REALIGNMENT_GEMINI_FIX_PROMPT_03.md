# Gemini — Visual Fix03: Hoàn thiện admin thật, geometry và phạm vi còn mở

Task ID `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX03`. Workspace `D:\VAB AI`.

Đọc Verdict03, prompt realignment gốc và Fix02. **Có tiến bộ được xác nhận; chưa đóng toàn bộ realignment.** Giữ các sửa đúng: login không V đen, dark header đọc được, bỏ mũi tên login, settled thread, source mở từ citation, drawers400/440 và samples83px thuần trang trí. Không làm lại các phần này từ đầu.

## 1. Sửa admin production trước

Xem `work/phase7/ui-visual-realignment-codex-review03/admin-render-probe.json` và3HTML tái hiện. Script dùng source layout/page/view/nav thật, thay service/session/audit bằng synthetic; không cần DB. Có thể chạy lại `node work/phase7/ui-visual-realignment-codex-review03/admin-render-probe.mjs` để xem hiện trạng, nhưng không ghi đè artifacts review khi dùng làm bằng chứng mới: copy/adapt sang thư mục Fix03 của bạn.

### Một shared frame/nav đúng cây route

Production `src/app/app/admin/layout.tsx` đã render AdminNavTabs, view overview thêm lần2. Chọn một nơi sở hữu nav, giữ heading→tabs đúng mẫu và dùng nhất quán cho7route admin. Không chỉ bỏ nav khỏi fixture để đếm được7. Giữ requirePermission('admin:access'), audit ADMIN_ACCESS và quyền/link thật; không nới guard hoặc gọi DB để test.

Fixture phải compose **cùng presentation tree với nested production layout**, dưới boundary auth/audit/service synthetic cách ly. Nếu cần tách pure shared frame, production layout dùng frame đó, fixture cũng dùng đúng frame. Route context phải khiến Tổng quan active trên `/app/admin`, subtab tương ứng active khi đổi route; currentPath của AppShell không tự đổi usePathname trong AdminNavTabs. Không thêm nhánh fixture vào production/auth.

### Không có request giả hoặc dead button

View hiện hardcode Phạm Tuấn/Lê Hoàng/tài liệu/ngày khi pendingCount>0; isDemo=false không chặn. Production không truyền onNavigateTab nên2nút Xem yêu cầu không làm gì.

- Xóa request demo khỏi production view/default data. Nếu có rows thật sẵn trong contract hiện hữu, truyền typed props vào view. Nếu overview chỉ có tổng pending, hiển thị con số/summary trung thực và Link hoạt động tới `/app/admin/delegations`; không giả danh tên/ngày/tài liệu.
- Không thêm backend nghiệp vụ để lấp mockup. Empty state chỉ khi pending thật0; pending>0 nhưng chưa có row detail không được nói “Đã xử lý hết”.
- Fixture tự cấp synthetic rows/data, report ghi synthetic; không lấy default demo props làm dữ liệu thật. Những props số bắt buộc hoặc nullable phải có ý nghĩa rõ.
- Giữ ý nghĩa thống kê: users.total là tổng người dùng, users.withV2Assignments là số đã gán. Nhãn/chú thích phải phản ánh đúng, không ghi toàn bộ đã gán nếu hai số khác nhau.
- Action điều hướng cần href/route thật và keyboard behavior, không chỉ console.log hay optional callback vắng mặt.

## 2. Sửa geometry thực và trạng thái error

### Login

Ảnh1440×900: reference card432px; actual chỉ khoảng332px, input/button hẹp theo. `max-width:432px` chưa bảo đảm width thật. Đo browser box cảreference/actual, inspect `.stage` grid với utilities `flex items-center justify-center` còn trên main, sửa shrink/align constraints đúng. Khớp card width/padding/spacing/hierarchy; first-load không scroll trên desktop thường, mobile/short-height cuộn hợp lý. Không nới assertion hoặc sửa reference để chấp nhận332px.

Greeting/date có thể khác theo giờ và phải hydration-safe; không cần đồng nhất lời chào bằng cách thay logic thật. Không thêm lại submit arrow.

### Error parity — dùng input vượt qua validation

Password `wrong` chỉ5ký tự nên prototype dừng ở lỗi min8. Dùng `wrong@vab.com.vn` và **`WrongPass!23`** hoặc giá trị đạt policy cả hai bên; giữ scenario invalid và mock401 theo email cố ý sai. Await/assert **reference feedback “Email hoặc mật khẩu chưa đúng. Vui lòng thử lại.”** cùng actual invalid-credentials feedback. Kiểm không còn field-error min-length/required trước khi chụp auth error. Required/short-password không thay auth-invalid. Không sửa schema/native validation để ép khớp.

### Mobile + drawers

- 390px mẫu còn mô tả dưới4task title, card khoảng68px; actual56px ẩn toàn bộ mô tả dưới420. Khôi phục hierarchy/breakpoints đúng reference ở390 và kiểm320 riêng. Chỉ định bỏ tagline không đồng nghĩa bỏ mô tả từng task. Căn lại welcome group và composer, header density theo mẫu; giữ lối vào search/nav thật.
- Settings samples đã sửa đúng, chỉ cân spacing/type/backdrop còn lệch; giữ theme select/OS/user motion/focus/escape/restore.
- Source metadata Trang/Mục còn lặp2dòng; tabs cần hierarchy/width theo mẫu. Giữ context/download/metadata/permission/version/historical warning thật và neutral production labels. Capability thêm so prototype phải được giải thích là adaptation, không xóa để ép ảnh.
- Be Vietnam Pro16px/400/1.6 chỉ vùng reading/composer theo quyết định đã chốt. Không đổi lại font hoặc thêm tagline/mũi tên trang trí bị yêu cầu bỏ.

## 3. Hoàn tất phạm vi UI còn được giao

Knowledge/Cases/History và6admin subpages vẫn thiếu triển khai/ảnh. Tiếp tục áp dụng layouts/rows/filter/tables/detail drawers từ prototype và chức năng thật hiện có, cùng shared frame/style/tokens. Các màn không có mẫu riêng kế thừa hệ thiết kế và nêu adaptation; không bịa chức năng/CRUD/backend từ demo.

Liệt kê rõ từng màn/trạng thái đã làm, chưa làm, chưa kiểm chứng. Không gộp10overview cases thành toàn UI hoàn tất.1024px,320px/short-height, sidebarcollapsed/mobile/account menu cần kiểm có ý nghĩa, không nhân ma trận máy móc. Before đã được yêu cầu nhưng còn thiếu: nếu tái dựng snapshot, hashverify và ghi reconstructed before; không dùng after gắn nhãn before.

## 4. Kiểm chứng tập trung vào các lỗi vừa tái hiện

Không thiết kế lại F06/lifecycle core; nó vẫn CLOSED. Trước bộ lớn, smoke admin production-composition + login width + invalid-error đúng outcome; mở ảnh ngay rồi sửa. Đừng chụp20ảnh rồi tự gắn “Rất khớp” cho mọi case.

- Compose layout+page/view thật: chỉ1admin nav/7links; active tab đúng; không trùng heading/nav.
- Test synthetic pending0/1/3, tổng user khác số assigned. Pending1không được hiện2request demo; pending3không được tự bịa2request. Kiểm action thật có destination và không no-op. Đây là regression test có ý nghĩa; không sửa test/expected để chấp nhận bug.
- Login so width/center/padding với ref trong tolerance nhỏ và card/form trong viewport đúng điều kiện; max-width hoặc count node không thay measurement. Mobile kiểm mô tả/breakpoints/hierarchy, không chỉ hamburger.
- Auth error assert outcome cảhai bên, không chỉ error actual. Completed/streaming/source ready dùng readiness đã sửa đúng.
- Thu initial CSP bằng init script trước navigation hoặc tương đương; listener sau goto networkidle bỏ lỡ load/hydration. Giữ console/pageerror thật, expected401 chỉ đúng request/case. Collection lỗi ghi unverified/fail, không swallow thành0. Nêu phạm vi đo, không nói “full accessibility compliance” sau một assertion swatch.
- Tách execution/geometry/visual verdict; mỗi pair ghi sai lệch/ngoại lệ cụ thể. Không cần pixel0 với dynamic content; không mask component lỗi hoặc thay reference.

Đọc AGENTS.md và guide Next cài trong node_modules liên quan trước code. Giữ auth/session/guards/CSP/nonce/sanitizer/native forms/NDJSON/transition events và cancellation contracts. Chạy lint/typecheck + regression đúng source thực bị đổi, giữ raw logs.

Attachment Fix02 ghi `npm test` exit1; đính raw failure/căn nguyên hoặc ghi chưa xác định, không suy diễn toàn suite xanh. **Không chạy lại npm test rộng:** script tự nạp.env/.env.local và có tests ngoài scope No-DB. Chọn Vitest suites an toàn với env cách ly; không đọc credentials/DB/cloud để làm xanh. Không sửa test lịch sử/timeouts/retries/core/golden/baselines để qua.

## 5. Bàn giao

Tạo mới, nếu đã có dùng suffix; giữ Report03/raw cũ:

- `docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_REPORT_04.md`.
- `work/phase7/ui-visual-realignment-fix03/`.
- `docs/reviews/evidence/phase7-ui-visual-realignment-fix03/`.

Report04 trả lời findings VA01–VA05 của Verdict03 bằng source/render paths, ảnh cùng state, regression results và scope còn mở. Không nhầm finding IDs với10case IDs. Đường dẫn/hash/source binding/ownership/teardown dùng pipeline sẵn có; không để phần metadata lấn việc sửa UI.

No-DB: isolated appRoot/env allowlist, không env/credentials thật, DB5432/15432/cloud/seed/migrate. Không dependency/system install, subagent, commit/push/reset/clean/stash hoặc dừng process không owned. Không đổi CURRENT_STATE/backlog/Gate; không mở nghiệp vụ Gói5–6.

**Sửa UI sản phẩm và kiểm chứng xong rồi bàn giao để review. Không tự công bố toàn bộ UI đã được người dùng duyệt.**
