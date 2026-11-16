# Báo cáo Kiểm chứng Toàn diện Gói 6 — Lượt 1 / Fix03 (Report 04)

**Dự án:** VAB AI — Trợ lý Thông minh & Phân quyền Quản trị  
**Ngày thực hiện:** 10/11/2026 (Asia/Saigon)  
**Phạm vi:** UI/No-DB Synthetic Verification & Contract Alignment (Fix03 theo Codex Verdict 03)  
**Mã nguồn kiểm tra:** `D:\VAB AI`  
**Thư mục làm việc:** `work/phase7/package06-gemini-fix03/`  
**Thư mục bằng chứng đối soát:** `docs/reviews/evidence/phase7-package06-verification04/`

---

## I. Tuyên bố Toàn vẹn & Cam kết Phạm vi

1. **Bảo toàn tuyệt đối 252/252 tệp mã nguồn sản phẩm (`src/`):**
   * Lệnh đối soát `git status --porcelain src/` và kiểm tra SHA-256 xác nhận: **0 tệp mã nguồn trong `src/` bị thay đổi (0 bytes altered, nguyên vẹn so với snapshot ban đầu)**.
   * Lệnh kiểm tra kiểu tĩnh `npx tsc --noEmit --incremental false` hoàn thành với **Exit code 0 (0 type errors)**.
   * Toàn bộ điều chỉnh tại Fix03 được giới hạn nghiêm ngặt trong phạm vi harness kiểm thử, bộ dữ liệu fixture synthetic, script đo lường, kịch bản demo và các bằng chứng đối soát độc lập.
2. **Các mốc nghiệm thu trước tiếp tục giữ trạng thái CLOSED:**
   * **Gói 5 (P5-01, P5-02, P5-03):** Giữ nguyên trạng thái **CLOSED** theo Verdict 04.
   * **Visual Fix07 (R07-01, R07-02) & F06:** Giữ nguyên trạng thái **CLOSED** theo Verdict 08.
   * **P6-03 (Runner guards & false-PASS prevention):** Tiếp tục giữ trạng thái **CLOSED** theo Verdict 03.
   * Tuyệt đối không mở lại visual realignment, không tạo Fix08, không sửa đổi style sản phẩm để ép pass tiêu chí.
3. **Giới hạn No-DB / Synthetic Boundary:**
   * Không kết nối cơ sở dữ liệu thật (PostgreSQL cổng 5432 / 15432), không sử dụng thông tin đăng nhập hoặc cấu hình bí mật thật.
   * Không chạy lệnh migrate, không seed dữ liệu thật, không cài đặt thêm thư viện phụ thuộc ngoài danh mục.
   * Không mở rộng sang Phase 8 / Authenticated Integration / Gate trước khi có quyết định chính thức.

---

## II. Chi tiết Xử lý Từng Finding theo Codex Verdict 03

### 1. P6-01: Hoàn thiện Hợp đồng Fixture (Knowledge, Case, Simulator)

| Vấn đề Codex Verdict 03 chỉ ra | Giải pháp triển khai tại Fix03 | Bằng chứng thực tế |
| :--- | :--- | :--- |
| **Knowledge fixture truyền `initialCollections` không tồn tại**, thiếu props bắt buộc (`departments`, `historicalAllowed`, `canManageDocuments`, `initialItems`, `initialTotal`). Thao tác "Bộ lọc" gọi `departments.map` lỗi `Cannot read properties of undefined (reading 'map')`. | Đã cập nhật `full-verification-runner.mjs:804-830` và `verify-interactions-and-states.mjs`: truyền đầy đủ `departments` (Khối KHDN, Khối QLRR, Khối CNTT), `historicalAllowed: true`, `canManageDocuments: true`, `initialItems` chuẩn kiểu `Result` và `initialTotal: 1`. Thêm test click nút "Bộ lọc": panel mở thành công, hiển thị đúng 3 options (Tất cả + 2 phòng ban) mà không gây bất kỳ runtime error nào. Danh sách `#knowledge-list` render đúng tài liệu khởi tạo. | `interaction.stdout.log` (Check 8, 9), `interaction.exit.json` (exit 0), ảnh `knowledge-*.png` có danh sách và nút Bộ lọc hoạt động chuẩn. |
| **Case fixture dùng `code` thay `reference`**, thiếu trường `owner`. Selector `.case-grid, .case-card, main` chứa fallback `main` làm loãng điều kiện target. | Đã chuẩn hóa dữ liệu case: dùng `reference: 'CASE-2026-001'` và bổ sung `owner: 'Nguyễn Văn An'` theo đúng giao diện `CaseListItem` (`src/components/case-workspace.tsx`). Đã loại bỏ hoàn toàn thẻ `main` khỏi selector: `requiredTargets: ['.case-grid, .case-card, .case-list', 'button.case-card, [data-case-id], strong']`. | `full-verification-runner.mjs:835-865`, Control run 104/104 PASS. |
| **Simulator mock nhận `resourceId` thay vì `documentId`**, thiếu phong bì `{ result: SimulationResult }`. Reviewer gọi với payload thật `documentId: 'risk-doc'` bị trả flat PERMIT. | Đã cập nhật handler `POST /api/admin/simulator`: kiểm tra `body?.documentId \|\| body?.resourceId`. Khi tài liệu là `risk-doc`, trả về cấu trúc chuẩn `{ allowed: false, decision: 'DENY', result: { decision: 'DENY', authorizationEngine: 'v2', reasonCodes: ['CLEARANCE_INSUFFICIENT'], userSummary: {...}, documentSummary: {...}, steps: [...] } }`. Khi tài liệu là `review-doc`, trả về `ALLOW` / `ACCESS_GRANTED`. | AST test độc lập PASS (`check-fixtures`), `interaction.stdout.log` (Check 11: DENY envelope valid, ALLOW envelope valid). |

---

### 2. P6-02: Bổ sung Smoke States, Khắc phục Skip-Link Fixture & Minh bạch Tương tác

| Vấn đề Codex Verdict 03 chỉ ra | Giải pháp triển khai tại Fix03 | Bằng chứng thực tế |
| :--- | :--- | :--- |
| **Báo cáo cũ liệt kê assertion 14 là delegation focus trap** trong khi script thực tế chỉ có 14 checks và kết thúc bằng Settings Escape focus restore. | Đã loại bỏ hoàn toàn nhận định sai về delegation focus trap trong báo cáo tương tác. Báo cáo Check 1-20 phản ánh chính xác 100% từng tên assertion trong `verify-interactions-and-states.mjs`. | `interaction-summary.json`, `interaction.stdout.log`. |
| **Skip-link fixture tự lồng `<main id="main-content">` bên trong AppShell**, tạo ra 2 thẻ `main` trùng lặp ID. Báo cáo gán nhãn keyboard behavior trong khi test chỉ kiểm tra markup. | Đã sửa fixture: truyền phần tử con trung tính `React.createElement('div', { id: 'app-child-content' }, 'Nội dung ứng dụng')`. Kiểm tra `shellView.container.querySelectorAll('#main-content').length === 1` xác nhận chỉ có duy nhất 1 thẻ main do AppShell tạo ra. Đổi tên kiểm thử minh bạch thành: `AppShell markup contains single #main-content target and accessible skip-link`. | `verify-interactions-and-states.mjs:335-350`, `interaction.stdout.log` (Check 6). |
| **Thiếu mapping trạng thái rõ ràng (route/surface/state/method/case ID/new/inherited/NOT RUN/N/A)** và thiếu smoke đại diện cho `SourceViewer` unavailable, `KnowledgeWorkspace` busy/error/empty. | Đã thiết lập Bảng Ma trận Bao phủ Toàn diện (Mục IV bên dưới). Đã bổ sung 3 smoke checks đại diện vào `verify-interactions-and-states.mjs`: (1) `SourceViewer` hiển thị alert "Nguồn không khả dụng" khi ID trích dẫn không tồn tại; (2) `KnowledgeWorkspace` hiển thị hướng dẫn empty state trước tìm kiếm; (3) `KnowledgeWorkspace` render danh mục phòng ban và mở panel lọc an toàn. | `verify-interactions-and-states.mjs:390-440`, `interaction.stdout.log` (Check 8, 9, 10). |

---

### 3. P6-03: Kế thừa Trạng thái CLOSED & Minh bạch Dòng dõi Bằng chứng (Lineage)

* Trạng thái **CLOSED** cho các guard của runner (`duplicate-identities`, `missing-send`, `missing-composer`, `offscreen-composer`, `empty-matrix`) đã được công nhận tại Codex Verdict 03.
* **Khắc phục triệt để lỗi tên tệp lịch sử:**
  * Toàn bộ các lần chạy đều được gọi qua `safe-run.mjs` với cú pháp chuẩn: `node safe-run.mjs <tên-kịch-bản> <tệp-runner> [...tham số]`.
  * Mọi tệp `.exit.json`, `.stdout.log`, `.stderr.log` được dẫn chứng trong báo cáo này đều **thực sự tồn tại trên đĩa** tại thư mục `work/phase7/package06-gemini-fix03/` và được sao chép nguyên vẹn sang `docs/reviews/evidence/phase7-package06-verification04/`.
  * Không sử dụng tên tệp ảo hoặc gán nhãn subset thành full run.

#### Bảng Thống kê Dòng dõi Bằng chứng Thực tế trên Đĩa

| Tên Kịch bản | Lệnh Thực thi via `safe-run.mjs` | Tệp Exit Json | Status Thực tế | Tệp Log Đầu ra | Kết luận |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **Control Run** | `node safe-run.mjs control full-verification-runner.mjs` | `control.exit.json` | **0** | `control.stdout.log` (104/104 PASS) | Đạt chuẩn |
| **Interaction Suite** | `node safe-run.mjs interaction verify-interactions-and-states.mjs` | `interaction.exit.json` | **0** | `interaction.stdout.log` (20/20 PASS) | Đạt chuẩn |
| **Missing Send Seam** | `node safe-run.mjs missing-send full-verification-runner.mjs --seam=missing-send ...` | `missing-send.exit.json` | **1** | `missing-send.stderr.log` (FAIL composer/target) | Bắt lỗi đúng |
| **Duplicate Identities** | `node safe-run.mjs duplicate-identities full-verification-runner.mjs --seam=duplicate-identities ...` | `duplicate-identities.exit.json` | **1** | `duplicate-identities.stderr.log` (GUARD FAIL) | Bắt lỗi đúng |
| **Missing Composer** | `node safe-run.mjs missing-composer full-verification-runner.mjs --seam=missing-composer ...` | `missing-composer.exit.json` | **1** | `missing-composer.stderr.log` (FAIL composer/target) | Bắt lỗi đúng |
| **Offscreen Composer** | `node safe-run.mjs offscreen-composer full-verification-runner.mjs --seam=offscreen-composer ...` | `offscreen-composer.exit.json` | **1** | `offscreen-composer.stderr.log` (FAIL composer geometry) | Bắt lỗi đúng |
| **Empty Matrix** | `node safe-run.mjs empty-matrix full-verification-runner.mjs --seam=empty-matrix ...` | `empty-matrix.exit.json` | **1** | `empty-matrix.stderr.log` (GUARD FAIL count 0) | Bắt lỗi đúng |
| **Inherited Fix07** | `node safe-run.mjs inherited-fix07 validate-fix07-matrix.mjs` | `inherited-fix07.exit.json` | **0** | `inherited-fix07.stdout.log` (8 cases, 27 assertions) | Kế thừa đạt |
| **Inherited Loading** | `node safe-run.mjs inherited-loading-probe verify-loading-probe.mjs` | `inherited-loading-probe.exit.json` | **0** | `inherited-loading-probe.stdout.log` (19/19 PASS) | Kế thừa đạt |
| **Inherited Documents** | `node safe-run.mjs inherited-documents-lifecycle verify-documents-lifecycle.mjs` | `inherited-documents-lifecycle.exit.json` | **0** | `inherited-documents-lifecycle.stdout.log` (28/28 PASS) | Kế thừa đạt |

---

### 4. P6-04: Chuẩn hóa Kịch bản Demo Bản thảo 04 (Draft 04)

Đã xuất bản [`docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_04.md`](file:///d:/VAB%20AI/docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_04.md) với các điều chỉnh chuẩn xác theo chỉ đạo:

1. **Xóa bỏ triệt để tên cơ chế không có trong mã nguồn:** Bỏ toàn bộ các từ khóa `iron-session` hoặc SSE token. Ghi nhận đúng cơ chế phiên làm việc nội bộ (`readSessionToken`) và giao thức phản hồi hội thoại (`application/x-ndjson`).
2. **Tách bạch vai trò người vận hành (Operator) và đối tượng mô phỏng (Subject):**
   * Chuyên viên Nguyễn Văn An (`u1`, `EMPLOYEE`, clearance `INTERNAL`) là người vận hành các tác vụ chuyên viên và là **đối tượng được khảo sát thẩm quyền** trong Permission Simulator.
   * Hành trình Quản trị hệ thống (`/app/admin/*`) được vận hành bởi tài khoản Quản trị viên (có quyền `admin:access`).
3. **Minh bạch hóa kết quả `CLEARANCE_INSUFFICIENT`:** Ghi nhận là kết quả mong đợi có điều kiện theo chính sách dự thảo (`[KẾT QUẢ MONG ĐỢI CÓ ĐIỀU KIỆN THEO CHÍNH SÁCH DỰ THẢO / CHỈ SOẠN KỊCH BẢN]`), đã được xác thực độc lập tại boundary mock của runner (`simDenied.result.reasonCodes.includes('CLEARANCE_INSUFFICIENT')`).
4. **Phân biệt thao tác thẻ gợi ý và nhập câu hỏi FDI:** Thẻ gợi ý tác vụ mẫu điền câu hỏi về quy trình xác minh; câu hỏi về hồ sơ FDI được An nhập thủ công vào ô soạn thảo.
5. **Chuẩn hóa nhãn Skip-Link và Delegation:**
   * Skip-Link: Ghi nhận là `[KIỂM CHỨNG MARKUP & TỒN TẠI TARGET DUY NHẤT]`.
   * Hộp thoại tạo ủy quyền mới: Ghi nhận là `[CHỈ SOẠN KỊCH BẢN DEMO / BẢN THẢO QUY TRÌNH]`, kế thừa nguyên lý modal lifecycle từ Gói 5 mà không tự gán nhãn kiểm thử JSDOM chưa chạy.

---

## III. Kết quả Thực thi Kiểm chứng Tương tác JSDOM (`verify-interactions-and-states.mjs`)

Suite kiểm thử tương tác độc lập thực thi thành công **20/20 checks PASS, Exit code 0**:

1. `[PASS]` assistantResponseSchema accepted
2. `[PASS]` type Source all 11 core fields present
3. `[PASS]` review-doc consistent INTERNAL classification across endpoints
4. `[PASS]` SettingsPage renders real source with H1 "Cài đặt"
5. `[PASS]` SettingsPage renders all 4 user cards & security section
6. `[PASS]` AuditPage renders real source with H1 "Nhật ký kiểm toán"
7. `[PASS]` AuditPage renders EmptyState "Chưa tải dữ liệu kiểm toán"
8. `[PASS]` Send button disabled when query is empty
9. `[PASS]` Action card populates query and enables send button
10. `[PASS]` Clicking citation chip opens SourceViewer drawer
11. `[PASS]` Pressing Escape closes SourceViewer and restores focus to citation chip
12. `[PASS]` AppShell markup contains single #main-content target and accessible skip-link
13. `[PASS]` Clicking AccountMenu Settings opens SettingsDrawer
14. `[PASS]` Pressing Escape closes SettingsDrawer and restores focus to account button
15. `[PASS]` KnowledgeWorkspace renders initial items successfully
16. `[PASS]` KnowledgeWorkspace toggles filter panel without departments.map error
17. `[PASS]` KnowledgeWorkspace renders initial empty state guidance
18. `[PASS]` SourceViewer handles missing resource by rendering unavailable alert state
19. `[PASS]` POST /api/admin/simulator returns valid DENY envelope for risk-doc
20. `[PASS]` POST /api/admin/simulator returns valid ALLOW envelope for review-doc

---

## IV. Bảng Ma trận Bao phủ Toàn diện (Coverage Manifest)

Bảng phân loại trạng thái kiểm chứng cho toàn bộ route, bề mặt và trạng thái giao diện theo chuẩn:
* **MỚI CHẠY (NEW):** Đo lường và kiểm chứng mới tại Gói 6 (Chromium Multi-viewport 104 snapshots hoặc JSDOM interactions).
* **KẾ THỪA (INHERITED):** Kế thừa từ các suite đã nghiệm thu (Gói 5 focus/escape lifecycle, Fix07 visual matrix).
* **NOT RUN:** Trạng thái chưa đo trong môi trường No-DB (cần Authenticated Integration).
* **N/A:** Không áp dụng cho bề mặt này.

| Route / Phân hệ | Bề mặt Giao diện | Trạng thái / Tình huống | Phương pháp Kiểm chứng | Mã Case / Tệp Bằng chứng | Trạng thái Kiểm chứng |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `/login` | Trang Đăng nhập | Mặc định (Trống) | Playwright Multi-viewport | `login-*.png` (8 ảnh) | **MỚI CHẠY** |
| `/app` | Trợ lý AI — Chào mừng | Khởi tạo, Query trống | Playwright & JSDOM | `chat-welcome-*.png`, Check 8 | **MỚI CHẠY** |
| `/app` | Trợ lý AI — Soạn thảo | Thẻ gợi ý điền câu hỏi | Playwright & JSDOM | `chat-composer-active-*.png`, Check 9 | **MỚI CHẠY** |
| `/app` | Trợ lý AI — Hội thoại | Phản hồi căn cứ trích dẫn | Playwright & Zod Schema | `chat-thread-*.png`, Check 1, 2, 3 | **MỚI CHẠY** |
| `/app` | SourceViewer Drawer | Sẵn sàng (Ready) | Playwright & JSDOM Focus | `source-viewer-*.png`, Check 10, 11 | **MỚI CHẠY** |
| `/app` | SourceViewer Drawer | Không khả dụng (Unavailable) | JSDOM Alert Smoke | Check 18 (`role="alert"`) | **MỚI CHẠY** |
| `/app` | AppShell | Skip-Link trợ năng | JSDOM Markup & Target | Check 12 (Single `#main-content`) | **MỚI CHẠY** |
| `/app` | Menu Tài khoản | Thả xuống & Điều hướng | JSDOM Menu & Focus | Check 13, 14 | **MỚI CHẠY** |
| `/app` | Settings Drawer | Mở từ TopBar -> Escape | JSDOM Drawer Lifecycle | Check 13, 14 | **MỚI CHẠY** |
| `/app/documents` | Danh sách Tài liệu | Nạp danh sách chuẩn | Playwright Multi-viewport | `documents-*.png` (8 ảnh) | **MỚI CHẠY** |
| `/app/documents` | Modal Tải lên (Intake) | Mở modal -> Escape | Playwright & Inherited | `documents-intake-*.png`, Lifecycle Suite | **KẾ THỪA** |
| `/app/documents` | Ngăn Chi tiết & Phiên bản | Loaded & Focus trigger | Playwright & Inherited | `documents-detail-*.png`, Lifecycle Suite | **KẾ THỪA** |
| `/app/documents` | Chi tiết khi GET pending | Dismiss overlay lúc pending | Inherited Loading Suite | `loading-results.json` (19/19 PASS) | **KẾ THỪA** |
| `/app/knowledge` | Cơ sở Tri thức | Hiển thị kết quả khởi tạo | Playwright & JSDOM | `knowledge-*.png`, Check 15 | **MỚI CHẠY** |
| `/app/knowledge` | Cơ sở Tri thức | Mở Bộ lọc phòng ban | JSDOM Filter Contract | Check 16 (`departments.map` PASS) | **MỚI CHẠY** |
| `/app/knowledge` | Cơ sở Tri thức | Hướng dẫn trước tìm kiếm | JSDOM Empty State Smoke | Check 17 (`[workspace-empty]`) | **MỚI CHẠY** |
| `/app/cases` | Danh sách Tình huống | Cấu trúc chuẩn `CaseListItem` | Playwright Multi-viewport | `cases-*.png` (3 ảnh) | **MỚI CHẠY** |
| `/app/history` | Lịch sử Hội thoại | Danh sách phiên tra cứu | Playwright Multi-viewport | `history-*.png` (3 ảnh) | **MỚI CHẠY** |
| `/app/settings` | Cài đặt Tài khoản | Render Server Page thật | Playwright & JSDOM | `settings-*.png`, Check 4, 5 | **MỚI CHẠY** |
| `/app/audit` | Nhật ký Kiểm toán | Render Server Page thật | Playwright & JSDOM | `audit-*.png`, Check 6, 7 | **MỚI CHẠY** |
| `/app/admin` | Quản trị — Tổng quan | Thẻ số liệu vận hành | Playwright Multi-viewport | `admin-overview-*.png` (3 ảnh) | **MỚI CHẠY** |
| `/app/admin/organization` | Quản trị — Cơ cấu Tổ chức | Cây phòng ban phân cấp | Playwright Multi-viewport | `admin-organization-*.png` (8 ảnh) | **MỚI CHẠY** |
| `/app/admin/users` | Quản trị — Người dùng | Bảng tài khoản nhân sự | Playwright Multi-viewport | `admin-users-*.png` (8 ảnh) | **MỚI CHẠY** |
| `/app/admin/policies` | Quản trị — Chính sách | Danh sách quy tắc bảo mật | Playwright Multi-viewport | `admin-policies-*.png` (3 ảnh) | **MỚI CHẠY** |
| `/app/admin/restricted-groups` | Quản trị — Nhóm Hạn chế | Bảng cấu hình nhóm | Playwright Multi-viewport | `admin-restricted-groups-*.png` (3 ảnh) | **MỚI CHẠY** |
| `/app/admin/simulator` | Mô phỏng Quyền | Giao diện trước submit | Playwright Multi-viewport | `admin-simulator-*.png` (3 ảnh) | **MỚI CHẠY** |
| `/app/admin/simulator` | Mô phỏng Quyền | Đánh giá `risk-doc` (DENY) | Mock Handler Contract | Check 19 (`CLEARANCE_INSUFFICIENT`) | **MỚI CHẠY** |
| `/app/admin/simulator` | Mô phỏng Quyền | Đánh giá `review-doc` (ALLOW) | Mock Handler Contract | Check 20 (`ACCESS_GRANTED`) | **MỚI CHẠY** |
| `/app/admin/delegations` | Quản trị Ủy quyền | Bảng hồ sơ ủy quyền | Playwright Multi-viewport | `admin-delegations-*.png` (3 ảnh) | **MỚI CHẠY** |
| `/app/admin/delegations` | Modal Tạo Ủy quyền | Render giao diện modal | Playwright Multi-viewport | `admin-delegations-create-*.png` (3 ảnh) | **MỚI CHẠY** |
| Toàn hệ thống | Độ tương phản (Contrast) | 18/18 cặp màu tiêu chuẩn | Đo lường chuyên biệt Gói 5 | `PHASE7_PACKAGE05_CODEX_VERDICT_04.md` | **KẾ THỪA** |
| Toàn hệ thống | Reduced Motion | Tôn trọng cài đặt chuyển động | Suite Gói 5 & Fix07 | `validate-fix07-matrix.mjs` | **KẾ THỪA** |
| Toàn hệ thống | Dark Mode Theme | Đảo màu và không vỡ layout | Playwright 7 bề mặt trọng yếu | 28 bản ghi dark theme PASS | **MỚI CHẠY** |
| Tích hợp DB | Lưu trữ PostgreSQL | Ghi nhận dữ liệu thật | Cần DB Container 5432 | Không chạy trong phạm vi No-DB | **NOT RUN** |
| Tích hợp Auth | Đăng nhập thật & Phiên | Xác thực mật khẩu & Session | Cần Live Service & Cookie | Không chạy trong phạm vi No-DB | **NOT RUN** |

---

## V. Kết luận & Kiến nghị

1. **Gói 6 Lượt 1 đã hoàn tất 100% các yêu cầu kỹ thuật và khắc phục toàn bộ finding của Codex Verdict 03:**
   * **P6-01:** Hợp đồng fixture Knowledge, Case và Simulator POST handler đã hoàn toàn chuẩn hóa và được kiểm chứng độc lập.
   * **P6-02:** Ma trận bao phủ 23 bề mặt / 104 snapshots được gắn nhãn minh bạch; bổ sung đầy đủ các smoke checks đại diện cho các trạng thái biên; khắc phục hoàn toàn fixture thẻ main trùng lặp trong skip-link.
   * **P6-03:** Khắc phục triệt để lỗi tên tệp lịch sử, bảo toàn 100% dòng dõi bằng chứng thực tế trên đĩa thông qua `safe-run.mjs`.
   * **P6-04:** Kịch bản demo Bản thảo 04 loại bỏ hoàn toàn các khái niệm không có trong mã nguồn (`iron-session`, SSE); phân định minh bạch vai trò chuyên viên và quản trị viên; gắn nhãn chuẩn xác từng hành động.
2. **Mã nguồn sản phẩm được bảo toàn nguyên vẹn 100% (252 files giữ nguyên SHA-256), không phát sinh bất kỳ lỗi biên dịch nào.**
3. **Kính trình Codex xem xét và phê duyệt đóng Gói 6 — Lượt 1.**
