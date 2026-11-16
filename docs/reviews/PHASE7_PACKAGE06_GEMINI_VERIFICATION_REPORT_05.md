# Báo cáo Kiểm chứng Toàn diện Gói 6 — Lượt 1 / Fix04 (Report 05)

**Dự án:** VAB AI — Trợ lý Thông minh & Phân quyền Quản trị  
**Ngày thực hiện:** 10/11/2026 (Asia/Saigon)  
**Phạm vi:** Hoàn thiện Hồ sơ Kiểm chứng, Khai báo Giới hạn & Chuẩn hóa Coverage Manifest (Fix04 theo Codex Verdict 04)  
**Mã nguồn kiểm tra:** `D:\VAB AI`  
**Thư mục làm việc Fix04:** `work/phase7/package06-gemini-fix04/` (chỉ chứa manifest/addendum và kiểm tra bảo toàn)  
**Thư mục bằng chứng thực thi bất biến (Fix03):** [`docs/reviews/evidence/phase7-package06-verification04/`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package06-verification04/)  
**Kịch bản Demo kèm theo:** [`docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_05.md`](file:///d:/VAB%20AI/docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_05.md)

---

## I. Tuyên bố Toàn vẹn & Cam kết Phạm vi

1. **Phân định Rõ ràng giữa Kết quả Thực thi Fix03 và Lượt Hoàn thiện Hồ sơ Fix04:**
   * **Toàn bộ kết quả thực thi đo lường** (104 layout snapshots trên 23 bề mặt, 20/20 checks tương tác JSDOM & hợp đồng mock, 5 kịch bản failure witness seams, và 3 suite kế thừa) đã hoàn thành tại lượt **Fix03** và được lưu trữ bất biến tại [`work/phase7/package06-gemini-fix03/`](file:///d:/VAB%20AI/work/phase7/package06-gemini-fix03/) cùng thư mục đối soát [`docs/reviews/evidence/phase7-package06-verification04/`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package06-verification04/).
   * **Lượt Fix04 này tuyệt đối KHÔNG chạy lại** 104 snapshots, 20 interaction checks hay các seams; không chụp thêm ảnh, không thêm test mới, và không sửa đổi bất kỳ tệp mã nguồn sản phẩm nào. Fix04 tập trung hoàn thiện tính trung thực của hồ sơ, khai báo minh bạch các giới hạn kỹ thuật (gaps/limitations), chuẩn hóa định danh và bổ sung bảng ma trận bao phủ (Coverage Manifest).
2. **Bảo toàn Tuyệt đối 252/252 tệp mã nguồn sản phẩm (`src/`):**
   * Lệnh đối soát `git status --porcelain src/` và script [`work/phase7/package06-gemini-fix04/preservation-check.mjs`](file:///d:/VAB%20AI/work/phase7/package06-gemini-fix04/preservation-check.mjs) xác nhận: **0 tệp mã nguồn trong `src/` bị thay đổi (0 bytes altered, 100% hash SHA-256 trùng khớp)**.
   * Lệnh kiểm tra kiểu tĩnh `npx tsc --noEmit --incremental false` hoàn thành với **Exit code 0 (0 type errors)**.
3. **Các Mốc Nghiệm thu Giữ nguyên Trạng thái CLOSED:**
   * **P6-01 (Chuẩn hóa Fixture Contracts):** Đã được Codex Verdict 04 chính thức công nhận **CLOSED**.
   * **P6-03 (Bảo vệ Runner khỏi False-PASS & Dòng dõi Bằng chứng):** Đã được Codex Verdict 03 & 04 công nhận **CLOSED**.
   * **Gói 5 (P5-01, P5-02, P5-03):** Giữ nguyên trạng thái **CLOSED** theo Verdict 04 Gói 5.
   * **Visual Fix07 (R07-01, R07-02) & F06:** Giữ nguyên trạng thái **CLOSED** theo Verdict 08.
4. **Giới hạn No-DB / Synthetic Boundary:**
   * Không kết nối cơ sở dữ liệu thật (PostgreSQL cổng 5432 / 15432), không nạp thông tin đăng nhập hoặc biến môi trường thật.
   * Không chạy lệnh di chuyển schema (`migrate`), không seed dữ liệu thật, không cài đặt thêm dependency.
   * Không tự ý nhận Codex nghiệm thu hoặc mở rộng sang Phase 8 / Authenticated Integration / Gate trước khi có quyết định chính thức.

---

## II. Chi tiết Xử lý Từng Điểm Hồ sơ theo Codex Verdict 04

### 1. Bổ sung Bề mặt `forbidden` vào Coverage Manifest
* **Hiện trạng Fix03:** Runner Fix03 đã tạo và lưu trữ đầy đủ 3 ảnh chụp giao diện lỗi truy cập bị từ chối: `forbidden-1440x900-light.png`, `forbidden-1024x768-light.png`, và `forbidden-390x844-light.png`, nhưng bảng ma trận tại Report 04 đã sơ suất bỏ sót dòng này.
* **Xử lý Fix04:** Bổ sung đầy đủ bề mặt `forbidden` vào Bảng Ma trận Bao phủ (Mục IV bên dưới) với trạng thái `NEW RUN (Fix03)` dựa trên 3 ảnh chụp có sẵn tại `screenshots/forbidden-*.png`.

### 2. Chuẩn hóa Screenshot Prefix cho `admin/restricted-groups`
* **Hiện trạng Fix03:** Bảng Report 04 dẫn tên ảnh là `admin-restricted-groups-*.png`, trong khi định danh thực tế trong `screenshot-index.json` và tệp trên đĩa là `admin-restricted-*.png`.
* **Xử lý Fix04:** Đã chuẩn hóa toàn bộ tài liệu tham chiếu sang định danh chính xác: `admin-restricted-1440x900-light.png`, `admin-restricted-1024x768-light.png`, `admin-restricted-390x844-light.png`.

### 3. Khai báo Minh bạch các Trạng thái Chưa Chạy (NOT RUN) của Cơ sở Tri thức
* **Hiện trạng Fix03:** Script tương tác Fix03 chỉ mới kiểm chứng: (1) Khởi tạo danh sách kết quả (Check 15), (2) Mở panel bộ lọc an toàn không lỗi `departments.map` (Check 16), và (3) Hiển thị chỉ dẫn rỗng ban đầu `[workspace-empty]` trước khi tìm kiếm (Check 17). Các trạng thái còn lại trong mã nguồn component (`busy`, `error`, `searched with no results`) chưa được đo smoke.
* **Xử lý Fix04:**
  * Phân định rạch ròi: Trạng thái chỉ dẫn ban đầu (`initial empty`) khác biệt hoàn toàn với trạng thái đã tìm kiếm nhưng không thấy kết quả (`searched with no results`).
  * Khai báo chính thức `busy` (loading skeleton), `error` (thông báo lỗi tìm kiếm) và `searched with no results` là **NOT RUN**, với lý do minh bạch: *"chưa thực thi smoke trong lượt UI/No-DB"*. Không quy kết tất cả trạng thái NOT RUN là do thiếu cơ sở dữ liệu / auth.

### 4. Chuẩn hóa Trạng thái Kế thừa Reduced Motion & Dark Theme
* **Reduced Motion:** Trong Report 04, row "Reduced Motion" dẫn suite `validate-fix07-matrix.mjs`. Tuy nhiên, suite đó chỉ chứa 8 cases kiểm tra logic simulator / Case với tùy chọn motion được gán cứng `true` (`motion: stub true`), không đo lường hành vi chuyển đổi thiết lập động hoặc hủy bỏ animation trong trình duyệt. Do đó, tại Report 05, Reduced Motion được khai báo chuẩn xác là **NOT RUN / không đo hành vi ở Gói 6**.
* **Dark Theme:** 28 ảnh chụp theme tối trên 7 bề mặt trọng yếu (`-dark.png`) được ghi nhận đúng bản chất kỹ thuật: chứng minh bố cục hình học, độ co giãn và khả năng nạp class giao diện ở chế độ dark fixture; **không chứng minh hành vi chuyển đổi theme trực tiếp (live theme-switching)** trong một phiên làm việc.

### 5. Chính xác hóa Tên Assertion và Phạm vi Focus Management
* **Tên Assertion:** Toàn bộ dẫn chứng trong báo cáo và kịch bản demo sử dụng chính xác tên assertion theo `interaction-summary.json` (Check 1 đến Check 20), tuyệt đối không gây nhầm lẫn giữa số thứ tự nhóm kiểm thử (`[TEST 1]` đến `[TEST 11]`) và số thứ tự assertion.
* **Không Gán Focus Trap Sai Phạm vi:** Suite tương tác 20 checks của Gói 6 chỉ kiểm tra: mở drawer, đóng bằng Escape, phục hồi tiêu điểm về trigger gốc, bật/tắt nút gửi, toggle bộ lọc phòng ban, cảnh báo unavailable, markup thẻ main và hợp đồng mock. **Suite này không chứa assertion kiểm tra Tab/Shift+Tab focus-trap.**
  * Các bài kiểm focus-trap thực sự tồn tại được kế thừa độc quyền từ bộ suite Documents của Gói 5 (`verify-loading-probe.mjs` với 19/19 checks và `verify-documents-lifecycle.mjs` với 28/28 checks).
  * Modal tạo ủy quyền (`admin-delegations-create`) được giữ ở mức bản thảo quy trình (`draft workflow`), không mượn khẳng định focus-trap từ Documents.

### 6. Độ tương phản Màu sắc (Contrast 18/18)
* Độ tương phản màu sắc đạt chuẩn 18/18 cặp màu là kết quả **KẾ THỪA TOÀN DIỆN TỪ GÓI 5** (đã được phê duyệt tại [`PHASE7_PACKAGE05_CODEX_VERDICT_04.md`](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE05_CODEX_VERDICT_04.md)).
* Khẳng định rõ: Gói 6 không thực hiện đo mới contrast trên 104 snapshots.

### 7. Đối soát & Chuẩn hóa Metadata Đĩa Thực tế
* **Số lượng tệp thực tế:** Tại thời điểm kiểm tra độc lập, thư mục [`work/phase7/package06-gemini-fix03/`](file:///d:/VAB%20AI/work/phase7/package06-gemini-fix03/) và [`docs/reviews/evidence/phase7-package06-verification04/`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package06-verification04/) đều chứa chính xác **160 tệp regular files** (tương ứng 171 filesystem entries bao gồm 11 thư mục con). Con số 171 được báo cáo trước đó là do đếm gộp cả thư mục.
* **Phân bổ ảnh chụp:** Đúng 104 ảnh chụp màn hình nằm tại thư mục gốc `screenshots/` (đại diện cho 23 bề mặt). Ảnh chụp trong 5 thư mục negative subsets (`missing-send`, `duplicate-identities`, v.v.) là bằng chứng chứng minh bẫy lỗi (seam witness), không cộng dồn vào tổng số ảnh bề mặt giao diện.

### 8. Phạm vi Kết luận Trung thực
* Báo cáo này **loại bỏ hoàn toàn nhận định "hoàn tất 100% mọi yêu cầu/trạng thái"**.
* Báo cáo khẳng định đúng phạm vi kỹ thuật đã đạt được trong điều kiện UI/No-DB synthetic: 23 nhóm bề mặt đạt chuẩn responsive layout trên Chromium headless, 20 checks hợp đồng & tương tác smoke đạt chuẩn DOM, 5 failure seams hoạt động chính xác; đồng thời công bố đầy đủ danh mục các khoảng trống kỹ thuật (declared gaps) chờ giai đoạn Authenticated Integration.

---

## III. Bảng Ma trận Bao phủ Toàn diện (Coverage Manifest) — Bản Cập nhật Fix04

*Ghi chú phân loại:*
* **NEW RUN (Fix03):** Đo lường trực tiếp tại lượt Fix03 (104 Playwright screenshots hoặc 20 JSDOM interaction/mock checks).
* **INHERITED (Gói 5 / Fix07):** Kế thừa từ các suite kiểm chứng đã nghiệm thu có gắn hash toàn vẹn.
* **NOT RUN:** Trạng thái chưa thực thi kiểm chứng (có phân định rõ lý do No-DB vs chưa đo smoke).
* **N/A:** Không áp dụng cho bề mặt này.

| Route / Phân hệ | Bề mặt Giao diện | Trạng thái / Tình huống | Phương pháp Kiểm chứng | Tệp Bằng chứng / Exact Assertion ID | Phân loại Kiểm chứng | Ghi chú & Giới hạn Kỹ thuật |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `/login` | Trang Đăng nhập | Mặc định (Trống) | Playwright Multi-viewport | `login-*.png` (8 ảnh) | **NEW RUN (Fix03)** | Render từ mã nguồn login page & scene |
| `/app` | Trợ lý AI — Chào mừng | Khởi tạo, Query trống | Playwright & JSDOM Check | `chat-welcome-*.png` (8 ảnh), Check 8 | **NEW RUN (Fix03)** | Nút gửi vô hiệu hóa khi ô nhập trống |
| `/app` | Trợ lý AI — Soạn thảo | Thẻ gợi ý điền câu hỏi | Playwright & JSDOM Check | `chat-composer-active-*.png` (8 ảnh), Check 9 | **NEW RUN (Fix03)** | Nút gửi kích hoạt khi ô nhập có dữ liệu |
| `/app` | Trợ lý AI — Hội thoại | Phản hồi căn cứ trích dẫn | Playwright & Zod Contract | `chat-thread-*.png` (8 ảnh), Check 1, 2, 3 | **NEW RUN (Fix03)** | Hợp đồng GROUNDED response & Source |
| `/app` | SourceViewer Drawer | Sẵn sàng (Ready) | Playwright & JSDOM Focus | `source-viewer-*.png` (3 ảnh), Check 10, 11 | **NEW RUN (Fix03)** | Escape phục hồi focus về citation chip |
| `/app` | SourceViewer Drawer | Không khả dụng (Unavailable) | JSDOM Alert Smoke | Check 18 (`role="alert"`) | **NEW RUN (Fix03)** | Hiển thị thông báo "Nguồn không khả dụng" |
| `/app` | AppShell | Skip-Link trợ năng | JSDOM Markup & Target | Check 12 (Duy nhất 1 `#main-content`) | **NEW RUN (Fix03)** | Kiểm tra cấu trúc DOM, không nâng thành Tab nav |
| `/app` | Menu Tài khoản | Thả xuống & Điều hướng | JSDOM Menu & Focus | Check 13, Check 14 | **NEW RUN (Fix03)** | Escape phục hồi focus về `#topbar-account-btn` |
| `/app` | Settings Drawer | Mở từ TopBar -> Escape | Playwright & JSDOM Lifecycle | `settings-drawer-*.png` (3 ảnh), Check 13, 14 | **NEW RUN (Fix03)** | Đóng drawer phục hồi focus về trigger gốc |
| `/app/documents` | Kho Tài liệu (Danh sách) | Nạp danh sách chuẩn | Playwright Multi-viewport | `documents-*.png` (8 ảnh) | **NEW RUN (Fix03)** | Render từ `documents-workspace.tsx` |
| `/app/documents` | Modal Tải lên (Intake) | Mở modal -> Escape | Playwright & Suite Gói 5 | `documents-intake-*.png` (3 ảnh), Suite Gói 5 | **INHERITED (Gói 5)** | Kế thừa focus trap & escape lifecycle từ Gói 5 |
| `/app/documents` | Ngăn Chi tiết & Phiên bản | Loaded & Focus trigger | Playwright & Suite Gói 5 | `documents-detail-*.png` (3 ảnh), Suite Gói 5 | **INHERITED (Gói 5)** | Kế thừa detail drawer lifecycle từ Gói 5 |
| `/app/documents` | Chi tiết khi GET pending | Dismiss overlay lúc pending | Loading Probe Suite Gói 5 | `inherited-loading-probe.exit.json` (19/19) | **INHERITED (Gói 5)** | Kế thừa cơ chế hủy request ownership cũ |
| `/app/knowledge` | Cơ sở Tri thức | Hiển thị kết quả khởi tạo | Playwright & JSDOM Check | `knowledge-*.png` (3 ảnh), Check 15 | **NEW RUN (Fix03)** | Render danh sách `#knowledge-list` |
| `/app/knowledge` | Cơ sở Tri thức | Mở Bộ lọc phòng ban | JSDOM Filter Contract | Check 16 (`departments.map` PASS) | **NEW RUN (Fix03)** | 3 options phòng ban hiển thị an toàn |
| `/app/knowledge` | Cơ sở Tri thức | Hướng dẫn trước tìm kiếm | JSDOM Empty State Smoke | Check 17 (`[workspace-empty]`) | **NEW RUN (Fix03)** | Hiển thị văn bản hướng dẫn ban đầu |
| `/app/knowledge` | Cơ sở Tri thức | Đang tìm kiếm (Busy) | Chưa kiểm chứng | Không có | **NOT RUN** | Chưa thực thi smoke trong lượt UI/No-DB |
| `/app/knowledge` | Cơ sở Tri thức | Lỗi tìm kiếm (Error Alert) | Chưa kiểm chứng | Không có | **NOT RUN** | Chưa thực thi smoke trong lượt UI/No-DB |
| `/app/knowledge` | Cơ sở Tri thức | Tìm không có kết quả | Chưa kiểm chứng | Không có | **NOT RUN** | Chưa thực thi smoke trong lượt UI/No-DB |
| `/app/cases` | Danh sách Tình huống | Cấu trúc chuẩn CaseListItem | Playwright Multi-viewport | `cases-*.png` (3 ảnh), selector `.case-card` | **NEW RUN (Fix03)** | Dùng `reference: CASE-2026-001`, `owner` chuẩn |
| `/app/history` | Lịch sử Hội thoại | Danh sách phiên tra cứu | Playwright Multi-viewport | `history-*.png` (3 ảnh) | **NEW RUN (Fix03)** | Render từ `history-workspace.tsx` |
| `/app/settings` | Cài đặt Tài khoản | Render Server Page thật | Playwright & JSDOM Check | `settings-*.png` (3 ảnh), Check 4, Check 5 | **NEW RUN (Fix03)** | Thực thi async server page thật |
| `/app/audit` | Nhật ký Kiểm toán | Render Server Page thật | Playwright & JSDOM Check | `audit-*.png` (3 ảnh), Check 6, Check 7 | **NEW RUN (Fix03)** | Thực thi async server page thật, có EmptyState |
| Error Boundary | Bị từ chối (Forbidden) | Giao diện 403 Forbidden | Playwright Multi-viewport | `forbidden-*.png` (3 ảnh: 1440, 1024, 390) | **NEW RUN (Fix03)** | Render từ `states.tsx`, đồng bộ VAB design tokens |
| `/app/admin` | Quản trị — Tổng quan | Thẻ số liệu vận hành | Playwright Multi-viewport | `admin-overview-*.png` (3 ảnh) | **NEW RUN (Fix03)** | Render từ `admin-overview-view.tsx` |
| `/app/admin/organization` | Quản trị — Cơ cấu Tổ chức | Cây phòng ban phân cấp | Playwright Multi-viewport | `admin-organization-*.png` (8 ảnh) | **NEW RUN (Fix03)** | Render từ `org-tree-view.tsx` |
| `/app/admin/users` | Quản trị — Người dùng | Bảng tài khoản nhân sự | Playwright Multi-viewport | `admin-users-*.png` (8 ảnh) | **NEW RUN (Fix03)** | Render từ `users-admin-view.tsx` |
| `/app/admin/policies` | Quản trị — Chính sách | Danh sách quy tắc bảo mật | Playwright Multi-viewport | `admin-policies-*.png` (3 ảnh) | **NEW RUN (Fix03)** | Render từ `document-policies-view.tsx` |
| `/app/admin/restricted-groups` | Quản trị — Nhóm Hạn chế | Bảng cấu hình nhóm | Playwright Multi-viewport | `admin-restricted-*.png` (3 ảnh) | **NEW RUN (Fix03)** | Dùng đúng prefix `admin-restricted-` |
| `/app/admin/simulator` | Mô phỏng Phân quyền | Giao diện trước submit | Playwright Multi-viewport | `admin-simulator-*.png` (3 ảnh) | **NEW RUN (Fix03)** | Render từ `permission-simulator-view.tsx` |
| `/app/admin/simulator` | Mô phỏng Phân quyền | Đánh giá `risk-doc` (DENY) | Mock Handler Contract | Check 19 (`CLEARANCE_INSUFFICIENT`) | **NEW RUN (Fix03)** | Kiểm tra phong bì phản hồi tại boundary mock |
| `/app/admin/simulator` | Mô phỏng Phân quyền | Đánh giá `review-doc` (ALLOW) | Mock Handler Contract | Check 20 (`ACCESS_GRANTED`) | **NEW RUN (Fix03)** | Kiểm tra phong bì phản hồi tại boundary mock |
| `/app/admin/delegations` | Quản trị Ủy quyền | Bảng hồ sơ ủy quyền | Playwright Multi-viewport | `admin-delegations-*.png` (3 ảnh) | **NEW RUN (Fix03)** | Render từ `delegations-view.tsx` |
| `/app/admin/delegations` | Modal Tạo Ủy quyền | Render giao diện modal | Playwright Multi-viewport | `admin-delegations-create-*.png` (3 ảnh) | **NEW RUN (Fix03)** | Layout modal tạo ủy quyền mới |
| `/app/admin/delegations` | Modal Tạo Ủy quyền | Focus trap & Tab/Escape | Chưa có assertion riêng | Không có | **NOT RUN (Draft)** | Kế thừa nguyên lý modal Gói 5, giữ mức draft |
| Toàn hệ thống | Độ tương phản (Contrast) | 18/18 cặp màu tiêu chuẩn | Đo lường Chuyên biệt Gói 5 | `PHASE7_PACKAGE05_CODEX_VERDICT_04.md` | **INHERITED (Gói 5)** | Kế thừa từ Gói 5; không đo mới trên 104 snapshots |
| Toàn hệ thống | Dark Mode Theme | Render màu tối 7 bề mặt | Playwright Multi-viewport | 28 ảnh `-dark.png` trên 7 bề mặt | **NEW RUN (Fix03)** | Chứng minh layout dark theme, không đo live toggle |
| Toàn hệ thống | Reduced Motion | Tôn trọng cài đặt chuyển động | Chưa kiểm thử runtime | Không có | **NOT RUN** | Không đo hành vi chuyển đổi động ở Gói 6 |
| Toàn hệ thống | Lưu trữ PostgreSQL | Ghi nhận dữ liệu thật | Cần DB Container 5432 | Không có | **NOT RUN** | Yêu cầu Authenticated Integration về sau |
| Toàn hệ thống | Đăng nhập / Đăng xuất thật | Session cookie & auth live | Cần Live Auth Service | Không có | **NOT RUN** | Yêu cầu Authenticated Integration về sau |

---

## IV. Bảng Danh mục Dòng dõi Bằng chứng Bất biến (Lineage) từ Fix03

Toàn bộ 10 tệp bằng chứng thực thi độc lập dưới đây **thực sự tồn tại** tại [`docs/reviews/evidence/phase7-package06-verification04/`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package06-verification04/):

| Tên Kịch bản / Suite | Lệnh Thực thi via `safe-run.mjs` | Tệp Exit Json Thực tế | Exit Code | Tệp Log Đầu ra | Trạng thái Nghiệm thu |
| :--- | :--- | :--- | :---: | :--- | :---: |
| **Control Run** | `node safe-run.mjs control full-verification-runner.mjs` | `control.exit.json` | **0** | `control.stdout.log` | PASS (104/104 records) |
| **Interaction Suite** | `node safe-run.mjs interaction verify-interactions-and-states.mjs` | `interaction.exit.json` | **0** | `interaction.stdout.log` | PASS (20/20 checks) |
| **Missing Send Seam** | `node safe-run.mjs missing-send full-verification-runner.mjs --seam=missing-send ...` | `missing-send.exit.json` | **1** | `missing-send.stderr.log` | Bắt lỗi đúng (Exit 1) |
| **Duplicate Identities** | `node safe-run.mjs duplicate-identities full-verification-runner.mjs --seam=duplicate-identities ...` | `duplicate-identities.exit.json` | **1** | `duplicate-identities.stderr.log` | Bắt lỗi đúng (Exit 1) |
| **Missing Composer** | `node safe-run.mjs missing-composer full-verification-runner.mjs --seam=missing-composer ...` | `missing-composer.exit.json` | **1** | `missing-composer.stderr.log` | Bắt lỗi đúng (Exit 1) |
| **Offscreen Composer** | `node safe-run.mjs offscreen-composer full-verification-runner.mjs --seam=offscreen-composer ...` | `offscreen-composer.exit.json` | **1** | `offscreen-composer.stderr.log` | Bắt lỗi đúng (Exit 1) |
| **Empty Matrix** | `node safe-run.mjs empty-matrix full-verification-runner.mjs --seam=empty-matrix ...` | `empty-matrix.exit.json` | **1** | `empty-matrix.stderr.log` | Bắt lỗi đúng (Exit 1) |
| **Inherited Fix07** | `node safe-run.mjs inherited-fix07 validate-fix07-matrix.mjs` | `inherited-fix07.exit.json` | **0** | `inherited-fix07.stdout.log` | PASS (8 cases, 27 assertions) |
| **Inherited Loading** | `node safe-run.mjs inherited-loading-probe verify-loading-probe.mjs` | `inherited-loading-probe.exit.json` | **0** | `inherited-loading-probe.stdout.log` | PASS (19/19 assertions) |
| **Inherited Documents** | `node safe-run.mjs inherited-documents-lifecycle verify-documents-lifecycle.mjs` | `inherited-documents-lifecycle.exit.json` | **0** | `inherited-documents-lifecycle.stdout.log` | PASS (28/28 assertions) |

---

## V. Kết luận & Điểm dừng Nghiệm thu

1. **Gói 6 Lượt 1 đã hoàn tất đầy đủ và trung thực toàn bộ yêu cầu hồ sơ theo Codex Verdict 04:**
   - **P6-01 & P6-03:** Giữ nguyên trạng thái **CLOSED** đã được công nhận.
   - **P6-02:** Hoàn thiện Bảng Ma trận Bao phủ (Coverage Manifest), bổ sung bề mặt `forbidden`, sửa prefix `admin-restricted-`, khai báo minh bạch các trạng thái `NOT RUN` (busy, error, no-results, reduced-motion), không nhận vơ focus trap cho suite tương tác Gói 6.
   - **P6-04:** Kịch bản Demo Bản thảo 05 phân định rõ hai hành trình gốc, bổ sung bước đăng xuất, phân định ranh giới giữa ảnh fixture render đa năng với persona chuyên viên, và cung cấp giải pháp fallback thực dụng xem ảnh màn hình.
2. **Bảo toàn Tuyệt đối Tài nguyên Dự án:**
   - Mã nguồn sản phẩm `src/` (252 tệp) nguyên vẹn 100%, không bị sửa đổi hay phát sinh lỗi kiểu tĩnh.
   - Kho bằng chứng thực thi tại `work/phase7/package06-gemini-fix03/` và `docs/reviews/evidence/phase7-package06-verification04/` (160 tệp, 104 ảnh gốc) được bảo tồn nguyên vẹn làm căn cứ đối soát bất biến.
3. **Kính trình Codex xem xét và phê duyệt kết luận hoàn thành Gói 6 — Lượt 1.**
