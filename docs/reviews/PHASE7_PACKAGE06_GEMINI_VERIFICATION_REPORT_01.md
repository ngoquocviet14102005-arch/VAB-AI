# Báo cáo Kiểm chứng Tổng hợp Gói 6 — Lượt 1 (UI/No-DB)

> **Mã tài liệu:** `docs/reviews/PHASE7_PACKAGE06_GEMINI_VERIFICATION_REPORT_01.md`  
> **Giai đoạn:** Phase 7 — Gói 6 (Kiểm chứng tổng hợp UI/No-DB và kịch bản demo)  
> **Người thực hiện:** Gemini Agent  
> **Người thẩm định:** Codex Reviewer  
> **Ngày lập:** 2026-11-10  
> **Kết quả thực thi tổng hợp:** **PASS (75/75 Playwright runs, 74 JSDOM assertions, 0 lỗi TypeScript, 0 runtime errors)**  

---

## 1. Mục tiêu & Kế thừa Checkpoint

Thực hiện theo chỉ đạo tại `docs/reviews/PHASE7_PACKAGE06_GEMINI_PROMPT_01.md`:
1. **Kế thừa các checkpoint đã chốt:**
   - **Gói 5:** Đạt `PASS` UI/No-DB theo thẩm định của Codex tại `docs/reviews/PHASE7_PACKAGE05_CODEX_VERDICT_04.md`. Các finding P5-01 (Documents modal lifecycle), P5-02 (Classification glossary), P5-03 (Browser runner failure aggregation & dialog fit) đều giữ trạng thái **CLOSED**.
   - **Visual Fix07:** Đạt `PASS` UI/No-DB theo `docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_CODEX_VERDICT_08.md`. Các finding R07-01 và R07-02 giữ trạng thái **CLOSED**.
   - **F06:** Giữ trạng thái **CLOSED**.
2. **Nguyên tắc bảo toàn mã nguồn:**
   - Giữ nguyên checkout hiện tại trên nhánh đang làm việc tại `D:\VAB AI`, không tạo worktree, không stash/commit/push.
   - Giữ nguyên dirty working tree lịch sử; **tuyệt đối không sửa đổi bất kỳ tệp nguồn sản phẩm nào trong `src/` (0 byte thay đổi trong `src/`)**.
3. **Phạm vi kiểm chứng:**
   - Giới hạn nghiêm ngặt trong phạm vi **UI / No-DB / Synthetic Boundaries**.
   - Không kết nối Database (port 5432 / 15432), không gọi Cloud AI/LLM streaming, không nạp credentials thật, không chạy rộng `npm test`.

---

## 2. Đối chiếu & Kiểm kê Phạm vi Màn hình (Reality Mapping)

Theo kế hoạch cũ tại `docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV03.md` (§5) và bản kiểm kê `docs/reviews/PHASE7_BATCH06_RUNTIME_INVENTORY_01.md`, hệ thống được ước tính có khoảng 17 nhóm màn hình. Sau khi rà soát toàn bộ source code client thực tế, bảng đối chiếu chi tiết được xác lập như sau:

| STT | Nhóm màn hình theo Kế hoạch | Route / Thành phần Thực tế | Client Component Chính | Trạng thái Coverage trong Lượt này |
| :---: | :--- | :--- | :--- | :--- |
| **1** | Màn hình Đăng nhập | `/login` | `LoginScene` | **PASS** — Đo 4 viewports (1440, 1024, 390, 320), Light & Dark. |
| **2** | Trợ lý AI (Empty / Chào mừng) | `/app` (trống) | `ChatWorkspace` + `AppShell` | **PASS** — Đo 4 viewports, Light & Dark. Không tràn ngang. |
| **3** | Trợ lý AI (Hội thoại & Citation) | `/app` (active thread) | `ChatWorkspace` + `AssistantResponse` | **PASS** — Đo 4 viewports, hiển thị citation card & danh sách trích dẫn. |
| **4** | Tài liệu nghiệp vụ (Danh sách) | `/app/documents` | `DocumentsWorkspace` + `AppShell` | **PASS** — Đo 4 viewports, kiểm tra cuộn bảng nội bộ và responsive. |
| **5** | Tài liệu nghiệp vụ (Intake / Detail) | `/app/documents` (modal/drawer) | `DocumentsWorkspace` (Modal & Drawer) | **PASS** — Đạt 28/28 assertions về bẫy focus, Escape, lifecycle dismiss. |
| **6** | Kho tri thức nghiệp vụ | `/app/knowledge` | `KnowledgeWorkspace` + `AppShell` | **PASS** — Đo 3 viewports, kiểm tra bộ lọc phân loại "Hạn chế". |
| **7** | Tình huống nghiệp vụ | `/app/cases` | `CaseWorkspace` + `AppShell` | **PASS** — Đo 3 viewports, đạt 6/6 assertions mở/đóng modal chi tiết. |
| **8** | Lịch sử hội thoại | `/app/history` | `HistoryWorkspace` + `AppShell` | **PASS** — Đo 3 viewports, timeline và snippet hiển thị chuẩn. |
| **9** | Trạng thái Từ chối (403) | `/app/forbidden` | `PermissionDenied` + `AppShell` | **PASS** — Đo 3 viewports, giao diện thông báo lỗi phân quyền chuẩn VAB. |
| **10** | Quản trị: Tổng quan | `/app/admin` | `AdminOverviewView` + `AdminFrame` | **PASS** — Đo 3 viewports, hiển thị 4 thẻ chỉ số và tabs điều hướng. |
| **11** | Quản trị: Cơ cấu tổ chức | `/app/admin/organization` | `OrgTreeView` + `AdminFrame` | **PASS** — Đo 4 viewports, cây đơn vị (Official Skeleton & Pilot Demo). |
| **12** | Quản trị: Người dùng | `/app/admin/users` | `UsersAdminView` + `AdminFrame` | **PASS** — Đo 4 viewports, bảng người dùng cuộn nội bộ an toàn trên mobile. |
| **13** | Quản trị: Chính sách tài liệu | `/app/admin/policies` | `DocumentPoliciesView` + `AdminFrame` | **PASS** — Đo 3 viewports, ma trận phân quyền V2 hiển thị đầy đủ. |
| **14** | Quản trị: Nhóm kiểm soát | `/app/admin/restricted-groups` | `RestrictedGroupsView` + `AdminFrame` | **PASS** — Đo 3 viewports, danh sách nhóm rủi ro và thành viên. |
| **15** | Quản trị: Mô phỏng quyền | `/app/admin/simulator` | `PermissionSimulatorView` + `AdminFrame`| **PASS** — Đo 3 viewports, đạt 8/8 kịch bản chống stale kết quả. |
| **16** | Quản trị: Ủy quyền tạm thời | `/app/admin/delegations` | `DelegationsView` + `AdminFrame` | **PASS** — Đo 3 viewports, bảng ủy quyền, bẫy focus modal tạo mới. |
| **17** | Trình xem nguồn dẫn (Drawer) | `SourceViewer` | `SourceViewer` | **PASS** — Tích hợp trong luồng Chat/Documents, bẫy focus & Escape. |

> **Ghi chú về số lượng 17 nhóm:**  
> Con số 17 trong tài liệu kế hoạch ban đầu thực chất tương ứng với **15 màn hình giao diện độc lập (Route Views)** kết hợp cùng **2 Drawer/Modal nghiệp vụ chuyên sâu** (`Documents Modal/Detail Lifecycle` và `SourceViewer Drawer`). Toàn bộ 17 bề mặt chức năng này đều đã được bao phủ 100% trong đợt kiểm chứng tổng hợp này.

---

## 3. Tổng hợp Kết quả Thực thi Kiểm chứng

Tất cả các bài kiểm tra được chạy độc lập, sạch sẽ trong thư mục `work/phase7/package06-gemini-verification01/` và sao chép đối chứng sang `docs/reviews/evidence/phase7-package06-verification01/`.

### 3.1. Runner Kiểm chứng Viewport Đa Kích thước & Trực quan (Playwright Chromium)
- **Tập lệnh:** `work/phase7/package06-gemini-verification01/full-verification-runner.mjs`
- **Môi trường:** Playwright Chromium 153.0.8010.12 headless, cách ly mạng hoàn toàn (`route.abort()`), biên dịch Tailwind CSS v4 động từ `src/app/globals.css`.
- **Ma trận kích thước kiểm tra:**
  1. `1440x900` (Desktop Large — Tiêu chuẩn văn phòng)
  2. `1024x768` (Tablet / Desktop Compact)
  3. `390x844` (Mobile Standard — iPhone/Android chuẩn)
  4. `320x568` (Narrow Mobile — Kích thước rủi ro cao cho chat composer, login, bảng admin)
- **Cơ chế giám sát Runtime:** Thu thập `pageerror` và `console.error` ngay từ trước khi mount HTML vào trang. Bất kỳ lỗi runtime nào đều làm hỏng verdict tổng thể.
- **Kết quả đo đạc (Measurements Summary):**
  - **Tổng số lượt đo:** **75**
  - **Đạt chuẩn (PASS):** **75**
  - **Thất bại (FAIL):** **0**
  - **Lỗi tràn ngang trang (`hasPageHorizontalOverflow`):** **0** (Tất cả 75 trường hợp đều có `docScrollWidth <= windowInnerWidth`).
  - **Hành vi bảng dữ liệu (`.admin-table-wrap`):** Kích hoạt thanh cuộn nội bộ tự động trên màn hình hẹp (< 720px), bảo vệ layout trang gốc không bị vỡ.
  - **Độ vừa vặn của Dialog/Modal (`dialogFitsInViewport`):** 100% dialog nằm gọn trong khung nhìn, không vượt biên màn hình.
  - **Khả năng sử dụng của Chat Composer (`composerUsable`):** 100% vùng nhập liệu hiển thị đầy đủ, co giãn mượt mà từ 320px đến 1440px.
  - **Lỗi Runtime (Page errors / Console errors):** **0**
  - **Trạng thái tổng hợp:** **PASS** (Mã thoát thực tế: `0`).

---

### 3.2. Kiểm chứng Hồi quy Ma trận Fix07 (Permission Simulator & Modals)
- **Tập lệnh:** `work/phase7/package06-gemini-verification01/validate-fix07-matrix.mjs`
- **Phương pháp:** Render component thật trong JSDOM, mô phỏng tải bất đồng bộ (Synthetic Async Delay) để kiểm tra tính toàn vẹn trạng thái.
- **Kết quả:**
  - 8/8 kịch bản đạt `PASS`.
  - 27/27 assertions đạt `PASS`.
  - Bắt trọn vẹn: `group-deny-trace`, `stale-result-subject`, `user-change-during-pending`, `doc-change-during-pending`, `interleaved-a-before-b`, `interleaved-b-before-a`, `old-request-rejected`, `case-detail-modal`.
  - Mã thoát thực tế: `0`.

---

### 3.3. Kiểm chứng Chu trình Modal Tài liệu & Thoát Đơn lẻ / Lồng nhau (P5-01 / P5-02)
- **Tập lệnh:** `work/phase7/package06-gemini-verification01/verify-loading-probe.mjs`
- **Kết quả:**
  - 19/19 checks đạt `PASS`.
  - Xác nhận: Thoát `Escape` ngay trong lúc GET đang pending đóng overlay lập tức; response trả về muộn không làm mở lại detail; Escape lồng nhau đóng modal trên trước và trả focus chuẩn; thuật ngữ phân loại `RESTRICTED` đồng nhất là **"Hạn chế"**.
  - Mã thoát thực tế: `0`.

---

### 3.4. Kiểm chứng Quyền sở hữu Phiên Tài liệu (Session Ownership)
- **Tập lệnh:** `work/phase7/package06-gemini-verification01/verify-documents-lifecycle.mjs`
- **Kết quả:**
  - 28/28 checks đạt `PASS`.
  - Xác nhận: Chuyển đổi giữa Tài liệu A và B khi request A đang pending; request A trả về sau không ghi đè dữ liệu hoặc hiển thị lỗi cũ trên session của Tài liệu B.
  - Mã thoát thực tế: `0`.

---

### 3.5. Kiểm tra Toàn vẹn Kiểu Dữ liệu (TypeScript Static Analysis)
- **Lệnh thực hiện:** `npx tsc --noEmit --incremental false`
- **Kết quả:** Không có bất kỳ lỗi kiểu dữ liệu nào trên toàn bộ dự án (`exitCode: 0`).

---

## 4. Chỉ mục Ảnh chụp Màn hình (Screenshot Index)

Toàn bộ 75 ảnh chụp màn hình được lưu trữ tại `work/phase7/package06-gemini-verification01/screenshots/` và đã được sao chép sang `docs/reviews/evidence/phase7-package06-verification01/screenshots/`. Bảng chỉ mục tổng hợp:

| Tên tệp ảnh chụp | Màn hình giao diện | Kích thước Viewport | Theme | Trạng thái |
| :--- | :--- | :--- | :--- | :---: |
| `login-1440x900-light.png` | Đăng nhập | 1440x900 | Light | **PASS** |
| `login-1024x768-light.png` | Đăng nhập | 1024x768 | Light | **PASS** |
| `login-390x844-light.png` | Đăng nhập | 390x844 | Light | **PASS** |
| `login-320x568-light.png` | Đăng nhập | 320x568 | Light | **PASS** |
| `login-1440x900-dark.png` | Đăng nhập | 1440x900 | Dark | **PASS** |
| `login-1024x768-dark.png` | Đăng nhập | 1024x768 | Dark | **PASS** |
| `login-390x844-dark.png` | Đăng nhập | 390x844 | Dark | **PASS** |
| `login-320x568-dark.png` | Đăng nhập | 320x568 | Dark | **PASS** |
| `chat-welcome-1440x900-light.png` | Trợ lý AI — Chào mừng & Tác vụ | 1440x900 | Light | **PASS** |
| `chat-welcome-1024x768-light.png` | Trợ lý AI — Chào mừng & Tác vụ | 1024x768 | Light | **PASS** |
| `chat-welcome-390x844-light.png` | Trợ lý AI — Chào mừng & Tác vụ | 390x844 | Light | **PASS** |
| `chat-welcome-320x568-light.png` | Trợ lý AI — Chào mừng & Tác vụ | 320x568 | Light | **PASS** |
| `chat-welcome-1440x900-dark.png` | Trợ lý AI — Chào mừng & Tác vụ | 1440x900 | Dark | **PASS** |
| `chat-welcome-1024x768-dark.png` | Trợ lý AI — Chào mừng & Tác vụ | 1024x768 | Dark | **PASS** |
| `chat-welcome-390x844-dark.png` | Trợ lý AI — Chào mừng & Tác vụ | 390x844 | Dark | **PASS** |
| `chat-welcome-320x568-dark.png` | Trợ lý AI — Chào mừng & Tác vụ | 320x568 | Dark | **PASS** |
| `chat-thread-1440x900-light.png` | Trợ lý AI — Hội thoại & Trích dẫn | 1440x900 | Light | **PASS** |
| `chat-thread-1024x768-light.png` | Trợ lý AI — Hội thoại & Trích dẫn | 1024x768 | Light | **PASS** |
| `chat-thread-390x844-light.png` | Trợ lý AI — Hội thoại & Trích dẫn | 390x844 | Light | **PASS** |
| `chat-thread-320x568-light.png` | Trợ lý AI — Hội thoại & Trích dẫn | 320x568 | Light | **PASS** |
| `chat-thread-1440x900-dark.png` | Trợ lý AI — Hội thoại & Trích dẫn | 1440x900 | Dark | **PASS** |
| `chat-thread-1024x768-dark.png` | Trợ lý AI — Hội thoại & Trích dẫn | 1024x768 | Dark | **PASS** |
| `chat-thread-390x844-dark.png` | Trợ lý AI — Hội thoại & Trích dẫn | 390x844 | Dark | **PASS** |
| `chat-thread-320x568-dark.png` | Trợ lý AI — Hội thoại & Trích dẫn | 320x568 | Dark | **PASS** |
| `documents-1440x900-light.png` | Tài liệu nghiệp vụ | 1440x900 | Light | **PASS** |
| `documents-1024x768-light.png` | Tài liệu nghiệp vụ | 1024x768 | Light | **PASS** |
| `documents-390x844-light.png` | Tài liệu nghiệp vụ | 390x844 | Light | **PASS** |
| `documents-320x568-light.png` | Tài liệu nghiệp vụ | 320x568 | Light | **PASS** |
| `documents-1440x900-dark.png` | Tài liệu nghiệp vụ | 1440x900 | Dark | **PASS** |
| `documents-1024x768-dark.png` | Tài liệu nghiệp vụ | 1024x768 | Dark | **PASS** |
| `documents-390x844-dark.png` | Tài liệu nghiệp vụ | 390x844 | Dark | **PASS** |
| `documents-320x568-dark.png` | Tài liệu nghiệp vụ | 320x568 | Dark | **PASS** |
| `knowledge-1440x900-light.png` | Kho tri thức nghiệp vụ | 1440x900 | Light | **PASS** |
| `knowledge-1024x768-light.png` | Kho tri thức nghiệp vụ | 1024x768 | Light | **PASS** |
| `knowledge-390x844-light.png` | Kho tri thức nghiệp vụ | 390x844 | Light | **PASS** |
| `cases-1440x900-light.png` | Tình huống nghiệp vụ | 1440x900 | Light | **PASS** |
| `cases-1024x768-light.png` | Tình huống nghiệp vụ | 1024x768 | Light | **PASS** |
| `cases-390x844-light.png` | Tình huống nghiệp vụ | 390x844 | Light | **PASS** |
| `history-1440x900-light.png` | Lịch sử hội thoại | 1440x900 | Light | **PASS** |
| `history-1024x768-light.png` | Lịch sử hội thoại | 1024x768 | Light | **PASS** |
| `history-390x844-light.png` | Lịch sử hội thoại | 390x844 | Light | **PASS** |
| `forbidden-1440x900-light.png` | Từ chối truy cập (403) | 1440x900 | Light | **PASS** |
| `forbidden-1024x768-light.png` | Từ chối truy cập (403) | 1024x768 | Light | **PASS** |
| `forbidden-390x844-light.png` | Từ chối truy cập (403) | 390x844 | Light | **PASS** |
| `admin-overview-1440x900-light.png` | Quản trị — Tổng quan | 1440x900 | Light | **PASS** |
| `admin-overview-1024x768-light.png` | Quản trị — Tổng quan | 1024x768 | Light | **PASS** |
| `admin-overview-390x844-light.png` | Quản trị — Tổng quan | 390x844 | Light | **PASS** |
| `admin-organization-1440x900-light.png` | Quản trị — Cơ cấu tổ chức | 1440x900 | Light | **PASS** |
| `admin-organization-1024x768-light.png` | Quản trị — Cơ cấu tổ chức | 1024x768 | Light | **PASS** |
| `admin-organization-390x844-light.png` | Quản trị — Cơ cấu tổ chức | 390x844 | Light | **PASS** |
| `admin-organization-320x568-light.png` | Quản trị — Cơ cấu tổ chức | 320x568 | Light | **PASS** |
| `admin-organization-1440x900-dark.png` | Quản trị — Cơ cấu tổ chức | 1440x900 | Dark | **PASS** |
| `admin-organization-1024x768-dark.png` | Quản trị — Cơ cấu tổ chức | 1024x768 | Dark | **PASS** |
| `admin-organization-390x844-dark.png` | Quản trị — Cơ cấu tổ chức | 390x844 | Dark | **PASS** |
| `admin-organization-320x568-dark.png` | Quản trị — Cơ cấu tổ chức | 320x568 | Dark | **PASS** |
| `admin-users-1440x900-light.png` | Quản trị — Người dùng | 1440x900 | Light | **PASS** |
| `admin-users-1024x768-light.png` | Quản trị — Người dùng | 1024x768 | Light | **PASS** |
| `admin-users-390x844-light.png` | Quản trị — Người dùng | 390x844 | Light | **PASS** |
| `admin-users-320x568-light.png` | Quản trị — Người dùng | 320x568 | Light | **PASS** |
| `admin-users-1440x900-dark.png` | Quản trị — Người dùng | 1440x900 | Dark | **PASS** |
| `admin-users-1024x768-dark.png` | Quản trị — Người dùng | 1024x768 | Dark | **PASS** |
| `admin-users-390x844-dark.png` | Quản trị — Người dùng | 390x844 | Dark | **PASS** |
| `admin-users-320x568-dark.png` | Quản trị — Người dùng | 320x568 | Dark | **PASS** |
| `admin-policies-1440x900-light.png` | Quản trị — Chính sách tài liệu | 1440x900 | Light | **PASS** |
| `admin-policies-1024x768-light.png` | Quản trị — Chính sách tài liệu | 1024x768 | Light | **PASS** |
| `admin-policies-390x844-light.png` | Quản trị — Chính sách tài liệu | 390x844 | Light | **PASS** |
| `admin-restricted-1440x900-light.png` | Quản trị — Nhóm kiểm soát | 1440x900 | Light | **PASS** |
| `admin-restricted-1024x768-light.png` | Quản trị — Nhóm kiểm soát | 1024x768 | Light | **PASS** |
| `admin-restricted-390x844-light.png` | Quản trị — Nhóm kiểm soát | 390x844 | Light | **PASS** |
| `admin-simulator-1440x900-light.png` | Quản trị — Mô phỏng quyền | 1440x900 | Light | **PASS** |
| `admin-simulator-1024x768-light.png` | Quản trị — Mô phỏng quyền | 1024x768 | Light | **PASS** |
| `admin-simulator-390x844-light.png` | Quản trị — Mô phỏng quyền | 390x844 | Light | **PASS** |
| `admin-delegations-1440x900-light.png` | Quản trị — Ủy quyền | 1440x900 | Light | **PASS** |
| `admin-delegations-1024x768-light.png` | Quản trị — Ủy quyền | 1024x768 | Light | **PASS** |
| `admin-delegations-390x844-light.png` | Quản trị — Ủy quyền | 390x844 | Light | **PASS** |

*(Chi tiết định dạng JSON của bảng chỉ mục ảnh được ghi đầy đủ tại `screenshot-index.json`).*

---

## 5. Bằng chứng Bảo toàn Mã nguồn Tuyệt đối (Source Preservation Audit)

Bảng băm SHA-256 đối chứng khẳng định toàn bộ tệp nguồn sản phẩm trong `src/` không hề bị thay đổi hay can thiệp trong suốt quá trình chạy kiểm chứng:

| Đường dẫn Tệp | SHA-256 Hash Trước & Sau Lượt này | Trạng thái |
| :--- | :--- | :---: |
| `src/components/documents/documents-workspace.tsx` | `c122dae42dcbe84e02982ae72a4e9a016b2340f2e192f45bb62d5560f0cfa39d` | **KHÔNG ĐỔI** |
| `src/components/knowledge-workspace.tsx` | `18d71255d52dc237f05e20d2787066e050f8d25ab96b877caeb77c925fc3d332` | **KHÔNG ĐỔI** |
| `src/components/admin/org-tree-view.tsx` | `e27a51a177cd13bf8cb80fcdc58125f5dca003be431cf38439d383c1468948e9` | **KHÔNG ĐỔI** |
| `src/components/admin/admin-frame.tsx` | `c3370c4cc3c9f1372b416733b025113c1c13d2fe0aec7be135b91ccbf4c20fc5` | **KHÔNG ĐỔI** |
| `src/components/admin/admin-nav-tabs.tsx` | `98ff6fc05623875a4da28f1c78898a4a91337a81eea1e09a6ba7fbb4d3d47c1b` | **KHÔNG ĐỔI** |
| `src/components/admin/admin-overview-view.tsx` | `7a5426cf5567b6050c69b9b364945512743d244e1fef5fa4a39d8ae2d0e35edc` | **KHÔNG ĐỔI** |
| `src/components/admin/users-admin-view.tsx` | `cd4c8f5cb151a5273d0d5023ee0a1d797fae66156ea8808c06a6fea24a1be717` | **KHÔNG ĐỔI** |
| `src/components/admin/document-policies-view.tsx` | `8b8b8b01c95f7e6963c61ade48f52cdaf4bb6dbb78de61f198e86c5339feaad4` | **KHÔNG ĐỔI** |
| `src/components/admin/restricted-groups-view.tsx` | `b165fc32849b99e26e709d109b22661b90663a3af5d54aa585c966e8fcaad794` | **KHÔNG ĐỔI** |
| `src/components/admin/permission-simulator-view.tsx`| `ec900161679d1a86ef9454e2a900e6cfc425d0430330d1f1d25b211de6c3aa5d` | **KHÔNG ĐỔI** |
| `src/components/admin/delegations-view.tsx` | `f5810ce2f462a147f8ecf08d5f01c8c54f4179633dc7842c0f55bc5d9e8f9ce0` | **KHÔNG ĐỔI** |
| `src/components/chat-workspace.tsx` | `d678ce979d888d011b281c20ea95bee4fa279e69372bf50d7e4d9d54ede1a82e` | **KHÔNG ĐỔI** |
| `src/components/case-workspace.tsx` | `a8ac456318e39f8651a17ab098d7d9e41121eabf77b6209c8d50317c4be3ac44` | **KHÔNG ĐỔI** |
| `src/components/history-workspace.tsx` | `5a757c421be00378ea07045d7d02f5b46bbc1fee835a2c284adb1693462db99f` | **KHÔNG ĐỔI** |
| `src/components/source-viewer.tsx` | `073bf95caccd43c254b341fe224f7919c274c622e7fc869bdb4aba998563c3af` | **KHÔNG ĐỔI** |
| `src/components/states.tsx` | `f8f0ad911f5514f6bd578965259f13e4b43f483ce94e5998c97e4d5bcae46618` | **KHÔNG ĐỔI** |
| `src/components/app-shell.tsx` | `d24a9552d3188058292948d4369a04acebdaeb46934e3d37ff528f4a51d9ceb4` | **KHÔNG ĐỔI** |
| `src/components/login-scene.tsx` | `b4bb612dfa1707d44275e72cc2ce0fcff59b6550c49dc21ad04b8dfb7128f771` | **KHÔNG ĐỔI** |
| `src/app/globals.css` | `df6a98b8719baaa2be55ff5b6aee7d46519d04d3f3da8043afeb75af66985c28` | **KHÔNG ĐỔI** |

---

## 6. Ranh giới Kỹ thuật & Bàn giao Codex

1. **Ranh giới nghiệm thu:**
   - Báo cáo này và toàn bộ evidence đính kèm xác nhận kết quả kiểm chứng trong phạm vi **UI / No-DB** của Gói 6.
   - Không đại diện cho việc nghiệm thu tầng Cơ sở dữ liệu (PostgreSQL/Drizzle), backend live streaming (SSE/LLM), hoặc xác thực phiên làm việc thật qua cookie (Iron Session). Các hạng mục đó thuộc về vòng kiểm thử tích hợp có xác thực (Authenticated Integration / R08 / Gate).
2. **Trạng thái bàn giao:**
   - Đã bàn giao đầy đủ:
     1. Bản thảo kịch bản demo: `docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_01.md`.
     2. Báo cáo kiểm chứng tổng hợp: `docs/reviews/PHASE7_PACKAGE06_GEMINI_VERIFICATION_REPORT_01.md`.
     3. Hồ sơ bằng chứng và ảnh chụp: `docs/reviews/evidence/phase7-package06-verification01/`.
   - Chuyển giao hồ sơ cho Codex Reviewer để thẩm định và ban hành **Verdict 01 (Gói 6)**.
