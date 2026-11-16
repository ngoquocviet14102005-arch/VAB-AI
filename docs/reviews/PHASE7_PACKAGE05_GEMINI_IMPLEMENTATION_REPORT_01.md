# Phase 7 · Gói 5 — Báo cáo Triển khai Hoàn thiện Admin UX, Accessibility và Thuật ngữ Tiếng Việt — 01

**Ngày lập**: 10/11/2026, Asia/Saigon  
**Người thực hiện**: Gemini (Author)  
**Workspace**: `D:\VAB AI`, PowerShell, giữ nguyên dirty tree hiện hành  
**Trạng thái**: Hoàn tất triển khai và kiểm chứng Gói 5; bàn giao cho Codex review độc lập  

---

## 1. Bối cảnh và Thứ tự Ưu tiên

- **Kế thừa trạng thái đã chốt**:
  - Visual Fix07 đã **PASS** trong phạm vi UI/No-DB (`docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_CODEX_VERDICT_08.md`). R07-01 và R07-02 đã **CLOSED**.
  - Không mở lại visual realignment, không tạo Fix08, không sửa bố cục admin đã pass (khung 1120 px, 7 tabs, 4 metrics strip, bảng cuộn nội bộ).
  - Giữ nguyên request ownership, invalidate verdict, xử lý pending đã được nghiệm thu trong Simulator.
  - Giữ nguyên auth, permission guards, audit, API/NDJSON, schema, CSP/nonce, sanitizer, cancellation contracts.
  - Phông chữ Be Vietnam Pro 16px/400/line-height 1.6 chỉ áp dụng reading/composer của chat, không áp đặt toàn app.
- **Ranh giới No-DB**:
  - Không nạp credential/env thật, không chạy server dev/prod kết nối DB 5432/15432 hay cloud database.
  - Không chạy lệnh test toàn cục (`npm test`) do script tự nạp file `.env`.
  - Toàn bộ kiểm chứng runtime được thực hiện trên môi trường isolated JSDOM client components với synthetic fetch allowlist và suite Vitest chọn lọc.

---

## 2. Ma trận Đối chiếu Yêu cầu Gói 5 (Audit Matrix)

| # | Yêu cầu Gói 5 | Hiện trạng trước lượt này | Hành động thực hiện trong lượt này | Bằng chứng & File liên quan |
|---|---|---|---|---|
| **1** | **P7-G1-01**: History Error State | Đã có từ Gói 2B / Fix06: phân định loading/empty/error rõ ràng với `ErrorState` và nút Thử lại, không nuốt lỗi 503 thành "Chưa có lịch sử". | Ghi nhận và giữ nguyên trạng. Kiểm chứng hồi quy. | `src/components/history-workspace.tsx`<br>Evidence: `src/components/history-workspace.test.tsx` (23 tests PASS). |
| **2** | **P7-G1-02**: Accessible names cho input/select/combobox và nút biểu tượng | - Simulator: 2 select chưa có `id` và liên kết `htmlFor`.<br>- Admin Users: search và filter thiếu `htmlFor`; 4 select trong drawer thiếu `id`/`htmlFor`.<br>- Delegations: 6 trường trong create modal thiếu `id`/`htmlFor`.<br>- Document Policies: search và filter thiếu `htmlFor`; 3 select trong drawer thiếu `id`/`htmlFor`.<br>- Restricted Groups: add user select thiếu `id`/`htmlFor`; nút xóa thiếu accessible name rõ ràng.<br>- Org Tree: ô tìm kiếm thiếu accessible label.<br>- Knowledge: search và các filter select thiếu `htmlFor`/`id`. | Đã bổ sung liên kết `htmlFor`/`id` cho toàn bộ input, select, textarea liên quan; bổ sung `aria-label` mô tả rõ ràng cho nút đóng và nút xóa thành viên. | `src/components/admin/permission-simulator-view.tsx`<br>`src/components/admin/users-admin-view.tsx`<br>`src/components/admin/delegations-view.tsx`<br>`src/components/admin/document-policies-view.tsx`<br>`src/components/admin/restricted-groups-view.tsx`<br>`src/components/admin/org-tree-view.tsx`<br>`src/components/knowledge-workspace.tsx`<br>Evidence: `work/phase7/package05-gemini-impl01/verify-package05.mjs` (T02, T03, T04, T05, T06, T07, T08 PASS). |
| **3** | **P7-G1-03**: Drawer/dialog semantics, focus entry/trap, Escape và restore focus | Các drawer/dialog đã có bẫy Tab, phím Escape và restore focus (hoàn thiện từ Fix06/Fix07), nhưng thiếu liên kết `aria-labelledby` tới tiêu đề `<h3>` theo chuẩn finding; `DetailDrawer` của Documents thiếu `role="dialog"`. | - Bổ sung `aria-labelledby` và `id` tiêu đề cho tất cả drawer/dialog admin (`users`, `delegations`, `policies`, `restricted-groups`).<br>- Bổ sung `role="dialog"`, `aria-modal="true"`, `aria-labelledby` cho `DetailDrawer` và `controlled intake` dialog trong Documents. | `src/components/admin/users-admin-view.tsx`<br>`src/components/admin/delegations-view.tsx`<br>`src/components/admin/document-policies-view.tsx`<br>`src/components/admin/restricted-groups-view.tsx`<br>`src/components/documents/documents-workspace.tsx`<br>Evidence: `verify-package05.mjs` (T03, T04, T05, T06, T09 PASS). |
| **4** | **P7-G1-04**: Token màu và độ tương phản chữ/trạng thái admin light/dark | Literal `#98A2B3` đã được loại bỏ sạch trong mã nguồn `src/`. CSS variables `--muted: #61718a` (light: 4.956:1 trên trắng, 4.570:1 trên canvas $\ge 4.5:1$) và `--muted: #acbdd5` (dark) đã được thiết lập. Các token trạng thái `--admin-good`, `--admin-warn`, `--error` đã có biến thể dark mode. | Giữ nguyên và kiểm chứng tự động CSS tokens, xác nhận không có `#98A2B3` xuất hiện lại. | `src/app/globals.css`<br>Evidence: `verify-package05.mjs` (T10 PASS). |
| **5** | **P7-G1-05**: Thuật ngữ tiếng Việt nhất quán, giữ provenance, không đổi enum API/DB | - `OrgTreeView`: còn badge tiếng Anh thô `PILOT` và `SKELETON`; mô tả provenance thô `OFFICIAL_SKELETON` và `PILOT_DEMO`.<br>- `KnowledgeWorkspace`: dropdown loại tài liệu và phân loại còn hiện enum tiếng Anh thô (`REGULATION`, `PUBLIC`, v.v.). | - Chuẩn hóa badge trong `OrgTreeView` thành "Thí điểm" và "Tham chiếu" (giữ nguyên `data-testid="badge-pilot-*"` và `data-testid="badge-official-*"`).<br>- Chuẩn hóa văn bản provenance thành "Khung cơ cấu tham chiếu" và "Cơ cấu thí điểm", giữ mã kỹ thuật trong ngoặc đơn để bảo toàn provenance.<br>- Bổ sung từ điển nhãn tiếng Việt cho dropdown loại tài liệu và phân loại trong Knowledge Workspace; bảo toàn giá trị `value` gửi lên API. | `src/components/admin/org-tree-view.tsx`<br>`src/components/knowledge-workspace.tsx`<br>Evidence: `verify-package05.mjs` (T07, T08 PASS). |
| **6** | Bảng admin cuộn nội bộ, không gây overflow ở 390px / 320px | Đã có `.admin-table-wrap` (`overflow-x: auto`) và `.admin-table` (`min-width: 710px`) từ Fix06; `.admin-group-grid` co về 1 cột ở mobile. | Kiểm chứng tự động CSS rules và cấu trúc wrapper trong JSX. | `src/app/globals.css`<br>Evidence: `verify-package05.mjs` (T10 PASS). |
| **7** | Liên kết quay về an toàn ở trang Forbidden | `PermissionDenied` trong `src/components/states.tsx` hiển thị thông báo từ chối nhưng không có liên kết quay về, bẫy người dùng tại chỗ. | Bổ sung nút/liên kết an toàn `<Link href="/app">Quay về trang chính</Link>` với kiểu dáng chuẩn design token. | `src/components/states.tsx`<br>`src/components/states.test.tsx`<br>Evidence: `states.test.tsx` (6 tests PASS), `verify-package05.mjs` (T01 PASS). |

---

## 3. Chi tiết Các File Thực sự Thay đổi và Lý do

1. **`src/components/states.tsx`**:
   - *Lý do*: Đáp ứng yêu cầu Gói 5 về "liên kết quay về an toàn ở trang forbidden".
   - *Thay đổi*: Import `Link` từ `next/link`, bổ sung liên kết an toàn trỏ về `/app` với nhãn "Quay về trang chính" trong component `PermissionDenied`. Giữ nguyên tiêu đề và mô tả sẵn có.
2. **`src/components/states.test.tsx`**:
   - *Lý do*: Kiểm chứng hồi quy cho liên kết an toàn tại `PermissionDenied`.
   - *Thay đổi*: Bổ sung assertion kiểm tra sự hiện diện của role `link` có tên "Quay về trang chính" và thuộc tính `href="/app"`.
3. **`src/components/admin/org-tree-view.tsx`**:
   - *Lý do*: Khắc phục triệt để P7-G1-05 (thuật ngữ tiếng Anh thô) và bổ sung accessible name cho ô tìm kiếm đơn vị.
   - *Thay đổi*:
     - Thay chữ hiển thị trong badge cây: `PILOT` $\rightarrow$ "Thí điểm", `SKELETON` $\rightarrow$ "Tham chiếu". Giữ nguyên `data-testid` để không gãy test hồi quy.
     - Banner thông tin: chuyển thành "Khung cơ cấu tham chiếu (OFFICIAL_SKELETON)" và "Cơ cấu thí điểm (PILOT_DEMO - Khối KHDN)".
     - Chi tiết đơn vị: chuyển thành "Khung cơ cấu tham chiếu (OFFICIAL_SKELETON)" và "Cơ cấu thí điểm (PILOT_DEMO)".
     - Ô tìm kiếm: bổ sung `id="admin-org-search"`, `<label htmlFor="admin-org-search" className="sr-only">Tìm đơn vị</label>`, và `aria-label="Tìm đơn vị"`.
4. **`src/components/admin/permission-simulator-view.tsx`**:
   - *Lý do*: Khắc phục P7-G1-02 (empty accessible names cho combobox simulator).
   - *Thay đổi*: Gắn `id="admin-simulator-user-select"` và `htmlFor="admin-simulator-user-select"` cho combobox Người dùng; gắn `id="admin-simulator-doc-select"` và `htmlFor="admin-simulator-doc-select"` cho combobox Tài liệu. Giữ 100% logic invalidate verdict và request ownership đã PASS tại Fix07.
5. **`src/components/admin/users-admin-view.tsx`**:
   - *Lý do*: Khắc phục P7-G1-02 và hoàn thiện semantics theo P7-G1-03.
   - *Thay đổi*:
     - Gắn `htmlFor="admin-user-query"` cho nhãn tìm kiếm và `htmlFor="admin-user-org"` cho nhãn lọc đơn vị.
     - Gắn `aria-labelledby="admin-edit-user-title"` cho dialog wrapper và `id="admin-edit-user-title"` cho tiêu đề `<h3>`.
     - Gắn `aria-label="Đóng hộp thoại chỉnh quyền"` cho nút Đóng.
     - Gắn liên kết `htmlFor`/`id` rõ ràng cho 4 select trong drawer chỉnh sửa (`admin-edit-user-org`, `admin-edit-user-position`, `admin-edit-user-clearance`, `admin-edit-user-scope`).
6. **`src/components/admin/delegations-view.tsx`**:
   - *Lý do*: Khắc phục P7-G1-02 và hoàn thiện semantics theo P7-G1-03.
   - *Thay đổi*:
     - Detail drawer: gắn `aria-labelledby="admin-delegation-detail-title"` cho wrapper, `id` cho tiêu đề, và `aria-label="Đóng chi tiết ủy quyền"` cho nút đóng.
     - Create modal: gắn `aria-labelledby="admin-delegation-create-title"` cho wrapper, `id` cho tiêu đề, và `aria-label="Đóng tạo ủy quyền"` cho nút đóng.
     - Form tạo ủy quyền: gắn liên kết `htmlFor`/`id` cho 6 trường nhập liệu (`delegation-create-from-user`, `delegation-create-to-user`, `delegation-create-org-unit`, `delegation-create-valid-from`, `delegation-create-valid-until`, `delegation-create-reason`).
7. **`src/components/admin/document-policies-view.tsx`**:
   - *Lý do*: Khắc phục P7-G1-02 và hoàn thiện semantics theo P7-G1-03.
   - *Thay đổi*:
     - Toolbar: gắn `htmlFor="admin-policy-query"` và `htmlFor="admin-policy-level"`.
     - Edit drawer: gắn `aria-labelledby="admin-policy-edit-title"`, `id` cho tiêu đề, và `aria-label="Đóng chỉnh sửa chính sách"`.
     - Form chính sách: gắn `htmlFor`/`id` cho 3 select (`admin-policy-edit-org`, `admin-policy-edit-clearance`, `admin-policy-edit-descendants`).
8. **`src/components/admin/restricted-groups-view.tsx`**:
   - *Lý do*: Khắc phục P7-G1-02 và hoàn thiện semantics theo P7-G1-03.
   - *Thay đổi*:
     - Member drawer: gắn `aria-labelledby="admin-group-drawer-title"`, `id` cho tiêu đề, và `aria-label="Đóng quản lý nhóm"`.
     - Nút xóa thành viên: bổ sung `aria-label={`Xóa ${m.name} khỏi nhóm`}` mô tả rõ ràng.
     - Form thêm thành viên: gắn `htmlFor="admin-group-add-user"` và `id="admin-group-add-user"` cho select chọn người dùng.
9. **`src/components/knowledge-workspace.tsx`**:
   - *Lý do*: Khắc phục P7-G1-02 và P7-G1-05 (nhãn tiếng Việt cho dropdown Knowledge).
   - *Thay đổi*:
     - Gắn `htmlFor="knowledge-query"` cho nhãn tìm kiếm.
     - Khai báo từ điển `DOCUMENT_TYPE_LABELS` và `CLASSIFICATION_LABELS` hiển thị nhãn tiếng Việt chuẩn ("Quy định", "Chính sách nội bộ", "Quy trình chuẩn (SOP)", "Sổ tay hướng dẫn", "Bảng kiểm (Checklist)", "Tài liệu đào tạo", "Câu hỏi thường gặp (FAQ)"; "Công khai", "Nội bộ", "Mật", "Tuyệt mật").
     - Giữ nguyên các giá trị enum kỹ thuật dưới `value` để bảo toàn hợp đồng API.
     - Gắn `htmlFor`/`id` cho các điều khiển lọc (`filter-dept`, `filter-doc-type`, `filter-classification`, `filter-tag`).
10. **`src/components/documents/documents-workspace.tsx`**:
    - *Lý do*: Hoàn thiện semantics trợ năng theo P7-G1-03 cho Documents.
    - *Thay đổi*:
      - Controlled intake dialog: bổ sung `aria-labelledby="controlled-intake-dialog-title"` và `id` tương ứng cho thẻ `<h2>`.
      - DetailDrawer: bổ sung `role="dialog"`, `aria-modal="true"`, `aria-labelledby="document-detail-drawer-title"` và `id` tương ứng cho thẻ `<h2>`.

---

## 4. Kiểm chứng Đã Chạy và Bằng chứng

### 4.1 Suite Kiểm chứng Chuyên biệt Gói 5 (`verify-package05.mjs`)
- **Script**: `work/phase7/package05-gemini-impl01/verify-package05.mjs`
- **Output JSON**:
  - `work/phase7/package05-gemini-impl01/verification-results.json`
  - `docs/reviews/evidence/phase7-package05/verification-results.json`
- **Môi trường**: Node.js + JSDOM, client components thật, synthetic fetch allowlist, không nạp env thật, không DB.
- **Kết quả**: **10 / 10 TESTS PASSED (exit code 0)**:
  1. `T01-forbidden-safe-return-link`: PASS — `PermissionDenied` render đúng heading và link `href="/app"` có nhãn "Quay về trang chính".
  2. `T02-simulator-accessible-names`: PASS — Combobox Người dùng và Tài liệu có `id` và liên kết `htmlFor` đầy đủ; đổi selection không sinh stale verdict.
  3. `T03-users-admin-a11y-dialog`: PASS — Toolbar gắn `htmlFor`/`id`; drawer có `role="dialog"`, `aria-modal="true"`, `aria-labelledby="admin-edit-user-title"`; 4 select gán quyền có `htmlFor`/`id`; nút đóng có `aria-label`; đóng bằng phím Escape.
  4. `T04-delegations-a11y-dialog`: PASS — Detail drawer có `aria-labelledby="admin-delegation-detail-title"`; Create modal có `aria-labelledby="admin-delegation-create-title"`; 6 trường form tạo ủy quyền có `htmlFor`/`id`; cả 2 đóng bằng phím Escape.
  5. `T05-document-policies-a11y-dialog`: PASS — Toolbar gắn `htmlFor`/`id`; drawer có `aria-labelledby="admin-policy-edit-title"`; 3 select có `htmlFor`/`id`; đóng bằng phím Escape.
  6. `T06-restricted-groups-a11y-dialog`: PASS — Drawer có `aria-labelledby="admin-group-drawer-title"`; nút xóa thành viên có `aria-label` chi tiết; select thêm thành viên có `htmlFor`/`id`; đóng bằng phím Escape.
  7. `T07-org-tree-glossary-provenance`: PASS — Ô tìm kiếm có accessible label; badge cây hiển thị "Tham chiếu" / "Thí điểm", không còn `SKELETON`/`PILOT` thô; bảo toàn `data-testid`; banner và chi tiết giữ mã `OFFICIAL_SKELETON` và `PILOT_DEMO` trong ngoặc đơn để bảo toàn provenance.
  8. `T08-knowledge-glossary-a11y`: PASS — Ô tìm kiếm gắn `htmlFor`/`id`; 7 loại tài liệu và 4 mức phân loại hiển thị tiếng Việt chuẩn hóa, giữ nguyên giá trị enum kỹ thuật.
  9. `T09-documents-dialog-semantics`: PASS — Intake dialog và DetailDrawer có `role="dialog"`, `aria-modal="true"`, `aria-labelledby` hợp lệ.
  10. `T10-css-tokens-contrast-scroll`: PASS — `--muted: #61718a` (light: 4.956:1 trên trắng, 4.570:1 trên canvas) và `--muted: #acbdd5` (dark); `--admin-good`, `--admin-warn`, `--error` đầy đủ; không có `#98A2B3`; bảng admin bọc trong `.admin-table-wrap` (`overflow-x: auto`, `min-width: 710px`); grid nhóm hạn chế co về 1 cột trên mobile.

### 4.2 Hồi quy Unit Test Suites Hiện có (Vitest / JSDOM)
Chạy an toàn không DB:
- **Lượt 1 (8 suites)**:
  `src/components/states.test.tsx` (6 passed)  
  `src/components/history-workspace.test.tsx` (23 passed)  
  `src/components/theme-provider.test.tsx` (12 passed)  
  `src/components/account-menu.test.tsx` (7 passed)  
  `src/components/settings-drawer.test.tsx` (5 passed)  
  `src/app/app/cases/page.test.tsx` (5 passed)  
  `src/app/app/knowledge/page.test.tsx` (5 passed)  
  `src/components/login-greeting.test.tsx` (5 passed)  
  $\rightarrow$ **8 test files / 68 tests passed (exit code 0)**.
- **Lượt 2 (3 suites)**:
  `src/components/chat-workspace.test.tsx` (9 passed)  
  `src/components/login-form.test.tsx` (13 passed)  
  `src/components/app-sidebar.test.tsx` (3 passed)  
  $\rightarrow$ **3 test files / 25 tests passed (exit code 0)**.
- **Tổng cộng**: 11 suites / 93 component unit tests PASS không hồi quy.

---

## 5. Phân định Mức độ Kiểm chứng

1. **Source review**: Đã rà soát từng dòng mã của 10 file tác động, đối chiếu với từng tiêu chí của Gói 5 trong REV03 và các findings Gói 1 (P7-G1-01 đến P7-G1-05).
2. **Synthetic / Component verification**: Đã chạy fresh qua Vitest JSDOM và script `verify-package05.mjs` trên DOM render thật, xác nhận:
   - Các thuộc tính accessibility (`htmlFor`, `id`, `aria-labelledby`, `role="dialog"`, `aria-modal="true"`, `aria-label`).
   - Các hành vi tương tác: mở drawer, đóng bằng phím Escape, giữ tính toàn vẹn sự kiện và cập nhật trường form.
   - Các nhãn tiếng Việt và provenance tags.
3. **Phần chưa kiểm trong lượt này (Giới hạn kỹ thuật có chủ đích)**:
   - Chưa chạy trình duyệt thật toàn màn hình đa viewport (1440, 1024, 390) bằng Playwright có dev server/database (đây là phạm vi của Gói 6 theo quy hoạch kế hoạch).
   - Không chạy authenticated E2E flows với cơ sở dữ liệu Postgres 15432/5432.
   - Báo cáo này là kết quả tác giả (Gemini) hoàn thành và báo cáo; **chưa phải là nghiệm thu độc lập của Codex**.

---

## 6. Kết luận và Bàn giao

- Toàn bộ các yêu cầu còn thiếu của **Gói 5** (Admin UX, Accessibility, Thuật ngữ tiếng Việt, Token màu tương phản, Bảng cuộn nội bộ, Liên kết an toàn Forbidden) đã được đối chiếu, triển khai trọn vẹn và kiểm chứng xanh trên source hiện tại.
- Giữ nguyên toàn bộ uncommitted changes hiện hữu trên workspace, không tạo worktree, không commit/push.
- Bàn giao báo cáo và bằng chứng tại `docs/reviews/evidence/phase7-package05/verification-results.json` cho Codex thực hiện review độc lập. Chưa mở Gói 6, DB/backend hay Gate.
