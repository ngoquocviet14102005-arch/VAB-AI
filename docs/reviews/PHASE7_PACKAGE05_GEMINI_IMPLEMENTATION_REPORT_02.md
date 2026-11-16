# BÁO CÁO TRIỂN KHAI GÓI 5 — FIX01 (ADMIN UX, ACCESSIBILITY, GLOSSARY) — BÁO CÁO 02

**Dự án:** VAB AI — Trợ lý Trí tuệ Nhân tạo Ngân hàng TMCP Việt Á  
**Giai đoạn:** Phase 7 — Gói 5: Admin UX, Accessibility, Thuật ngữ tiếng Việt  
**Tài liệu tham chiếu:** `docs/reviews/PHASE7_PACKAGE05_CODEX_VERDICT_01.md`, `docs/reviews/PHASE7_UI_HANDOFF_COMPACT_2026-11-10.md`  
**Môi trường thực hiện:** `D:\VAB AI` (checkout hiện tại, giữ dirty tree, không tạo worktree, không DB/live server/cloud)  
**Ngày báo cáo:** 10/11/2026  
**Trạng thái đề xuất:** READY FOR CODEX REVIEW VERDICT 02  

---

## 1. TỔNG QUAN VÀ MỤC ĐÍCH FIX01

Báo cáo này trình bày kết quả giải quyết toàn diện 3 vấn đề (findings) được Codex nêu trong `PHASE7_PACKAGE05_CODEX_VERDICT_01.md`:
1. **P5-01 (Documents modal lifecycle):** Hoàn thiện lifecycle cho `Modal` (Intake/Upload) và `DetailDrawer` trong `src/components/documents/documents-workspace.tsx`: focus entry tự động, bẫy focus hai chiều Tab/Shift+Tab, trả focus về trigger opener khi đóng, và xử lý phân cấp Escape lồng nhau (Escape 1 đóng Modal con và trả focus về trigger "Phiên bản mới"; Escape 2 đóng DetailDrawer và trả focus về card/nút tài liệu gốc).
2. **P5-02 (Classification glossary):** Khắc phục sai lệch nhãn phân loại tài liệu `RESTRICTED` trong `src/components/knowledge-workspace.tsx`: đổi từ "Tuyệt mật" thành "Hạn chế" để nhất quán với shared `ClassificationBadge` (`src/components/badges.tsx`) và `DocumentsWorkspace`, giữ nguyên enum API/DB `RESTRICTED`.
3. **P5-03 (Bằng chứng thực thi và đo đạc đúng phạm vi):** Thay thế toàn bộ kiểm tra chuỗi (substring) bằng các interaction assertions thực tế; đo đạc độ tương phản computed styles trên nền thực (light/dark) và hình học viewport (320px, 390px) qua Playwright Chromium (No-DB, synthetic page fixture); bảo toàn ma trận hồi quy Fix07 (8 kịch bản / 27 assertions).

---

## 2. MA TRẬN ĐỐI CHIẾU VÀ KẾT QUẢ GIẢI QUYẾT FINDINGS

| Mã Finding | Yêu cầu từ Codex Verdict 01 | Hiện trạng trước Fix01 | Triển khai & Khắc phục trong Fix01 | Kết quả kiểm chứng độc lập |
| :--- | :--- | :--- | :--- | :--- |
| **P5-01** | Focus entry, focus trap hai chiều Tab/Shift+Tab, focus restore cho Modal và DetailDrawer. Xử lý Escape lồng nhau: Escape 1 chỉ đóng Modal trên, giữ Detail; Escape 2 đóng Detail. | Thiếu focus entry; không trap Tab; listener Escape gắn ngang hàng trên window làm đóng cả 2 dialog cùng lúc; không restore focus về opener. | Thêm `getFocusableElements`, `openerRef`, `modalRef`, `drawerRef`; trap Tab/Shift+Tab giữa phần tử đầu và cuối; điều phối cờ `hasNestedModal` và đếm `role="dialog"` để Escape chỉ đóng modal lớp trên cùng. | **18/18 PASS** (`verify-package05-fix01.mjs`). Tái lập counterexample của Codex: tất cả 11 lỗi trước đây đều đã PASS. |
| **P5-02** | Thống nhất thuật ngữ phân loại tài liệu `RESTRICTED` thành "Hạn chế" giữa Knowledge filter và shared `ClassificationBadge`. Không đổi enum API. | Knowledge filter hiển thị "Tuyệt mật" cho option `RESTRICTED`, trong khi badge hiển thị "Hạn chế". | Sửa label của `RESTRICTED` tại `src/components/knowledge-workspace.tsx:49` thành `"Hạn chế"`. Giữ nguyên value enum `"RESTRICTED"`. | **PASS** (`restricted-classification-glossary-consistent`). `option.textContent === badge.textContent === "Hạn chế"`. |
| **P5-03** | Thay kiểm tra substring bằng interaction test thật; đo computed contrast light/dark; kiểm tra document overflow và scroll nội bộ tại 320/390px; phân loại rành mạch phương pháp kiểm thử. | Báo cáo 01 dựa một phần vào kiểm tra tĩnh; coi việc thiếu `htmlFor`/`id` là tên rỗng (bỏ qua implicit label); chưa đo contrast bằng browser engine. | Chạy interaction tests trong JSDOM; chạy đo computed contrast và geometry viewport 320px/390px bằng Playwright Chromium 153; ghi nhận chính xác accessible name theo ARIA spec. | **PASS** (18 interaction tests PASS; layout 320/390px 0 overflow root; table wrap cuộn nội bộ; contrast AA đạt chuẩn). |

---

## 3. CHI TIẾT THAY ĐỔI MÃ NGUỒN (SOURCE DELTAS)

### 3.1. `src/components/documents/documents-workspace.tsx`
- **Imports:** Bổ sung `useCallback`.
- **Hàm tiện ích `getFocusableElements`:**
  ```tsx
  function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
    if (!container) return [];
    return Array.from(
      container.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  }
  ```
- **Component `Modal` (Controlled Intake / Upload):**
  - Ghi nhận `openerRef.current = document.activeElement` khi mount.
  - Tự động chuyển focus vào `button[aria-label="Đóng"]` ngay khi hiển thị.
  - Xử lý keydown trên `window`:
    - `Tab` (không Shift): nếu focus ở phần tử cuối, chuyển về phần tử đầu (`preventDefault()`).
    - `Tab` + `Shift`: nếu focus ở phần tử đầu, chuyển về phần tử cuối (`preventDefault()`).
    - `Escape`: ngăn nổi bọt (`stopPropagation()`), gọi `handleClose()`.
  - `handleClose()`: kích hoạt `onClose()` và trả focus về `openerRef.current`.
  - Effect unmount đóng vai trò chốt chặn an toàn trả focus về opener nếu modal bị unmount bất ngờ.
- **Component `DetailDrawer`:**
  - Nhận thêm prop `hasNestedModal?: boolean`.
  - Ghi nhận `openerRef.current = document.activeElement` khi mở drawer từ danh sách tài liệu.
  - Focus entry: khi `!loading && detail` sẵn sàng và chưa từng nhận focus trong phiên, tự động focus vào nút Đóng của drawer.
  - Xử lý phân cấp Escape:
    - Nếu `hasNestedModal` là `true` hoặc `document.querySelectorAll('[role="dialog"]').length > 1`: **bỏ qua Escape**, nhường quyền xử lý cho modal con phía trên.
    - Nếu không có modal con: xử lý Escape, đóng drawer và trả focus về card/nút dòng tài liệu ban đầu.
  - Bẫy focus hai chiều Tab/Shift+Tab trong phạm vi `<aside role="dialog">`.
- **Lời gọi tại `DocumentsWorkspace`:**
  - Truyền `hasNestedModal={Boolean(uploadOpen || newVersionFor)}` vào `<DetailDrawer ... />`.

### 3.2. `src/components/knowledge-workspace.tsx`
- Dòng 49: Sửa đổi từ điển hiển thị phân loại tài liệu:
  ```diff
  - RESTRICTED: "Tuyệt mật",
  + RESTRICTED: "Hạn chế",
  ```
- Giữ nguyên enum backend `RESTRICTED` và value thuộc tính `<option value="RESTRICTED">`.

### 3.3. `src/components/admin/org-tree-view.tsx`
- Bổ sung các lớp tiện ích chế độ tối (dark mode) cho các badge phân định nguồn gốc và banner:
  - Badge Tham chiếu: bổ sung `dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800`.
  - Badge Thí điểm: bổ sung `dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800`.
  - Banner Phân định nguồn gốc: bổ sung `dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200`.

---

## 4. KẾT QUẢ KIỂM CHỨNG CHI TIẾT

Toàn bộ script và kết quả thực thi mới được lưu trữ tại `work/phase7/package05-gemini-fix01/` và nhân bản sang `docs/reviews/evidence/phase7-package05-fix01/`. Không ghi đè bất kỳ file nào của reviewer hoặc các vòng review trước.

### 4.1. Bộ kiểm chứng tương tác độc lập (`verify-package05-fix01.mjs`)
*Lệnh:* `node work/phase7/package05-gemini-fix01/verify-package05-fix01.mjs`  
*Mã thoát (Exit code):* **0**  
*Môi trường:* JSDOM, React 19 testing-library, synthetic network boundaries (No-DB, No-Auth).  
*Kết quả:* **18 PASS / 0 FAIL**

| ID Kiểm tra | Hành vi được kiểm chứng | Kết quả kỳ vọng | Kết quả thực tế | Trạng thái |
| :--- | :--- | :--- | :--- | :---: |
| `intake-name` | Accessible name của Modal tải lên từ tiêu đề | `length > 0` | `true` | **PASS** |
| `intake-focus-entry` | Focus tự động đi vào Modal khi mở | Focus nằm trong dialog | `true` (Active: `BUTTON "Đóng"`) | **PASS** |
| `intake-tab-trap` | Nhấn Tab tại phần tử cuối modal | `preventDefault()`, focus về phần tử đầu | `true` (Active: `BUTTON "Đóng"`) | **PASS** |
| `intake-shift-tab-trap` | Nhấn Shift+Tab tại phần tử đầu modal | `preventDefault()`, focus về phần tử cuối | `true` (Active: submit button) | **PASS** |
| `intake-escape-close` | Nhấn Escape khi đang ở trong Modal | Modal đóng, không còn dialog | `true` (`dialog === null`) | **PASS** |
| `intake-focus-restore` | Trả focus về nút trigger sau khi đóng | `document.activeElement === uploadBtn` | `true` | **PASS** |
| `detail-name` | Accessible name của DetailDrawer từ tên tài liệu | `"Reviewer synthetic document"` | `"Reviewer synthetic document"` | **PASS** |
| `detail-focus-entry` | Focus tự động đi vào DetailDrawer khi tải xong | Focus nằm trong dialog | `true` (Active: `BUTTON "Đóng"`) | **PASS** |
| `detail-tab-trap` | Nhấn Tab tại phần tử cuối drawer | `preventDefault()`, focus về phần tử đầu | `true` | **PASS** |
| `detail-shift-tab-trap` | Nhấn Shift+Tab tại phần tử đầu drawer | `preventDefault()`, focus về phần tử cuối | `true` | **PASS** |
| `detail-escape-close` | Nhấn Escape khi đang ở trong DetailDrawer | Drawer đóng, không còn dialog | `true` (`dialog === null`) | **PASS** |
| `detail-focus-restore` | Trả focus về nút mở dòng tài liệu sau khi đóng | `document.activeElement === opener` | `true` | **PASS** |
| `nested-two-dialogs-before-escape` | Trạng thái 2 dialog lồng nhau (Detail + Intake) | Có đúng 2 dialog trong DOM | `2` | **PASS** |
| `nested-detail-survives-first-escape` | **Escape 1:** Đóng Intake, DetailDrawer vẫn tồn tại | DetailDrawer vẫn mounted trong DOM | `true` | **PASS** |
| `nested-focus-restored-to-version-trigger` | **Escape 1:** Trả focus về nút trigger phiên bản mới | `document.activeElement === newVersionBtn` | `true` | **PASS** |
| `nested-detail-closed-by-second-escape` | **Escape 2:** Đóng tiếp DetailDrawer cha | Cả 2 dialog đều đã đóng | `true` (`dialog === null`) | **PASS** |
| `nested-focus-restored-to-opener-after-second-escape` | **Escape 2:** Trả focus về nút dòng tài liệu ban đầu | `document.activeElement === opener` | `true` | **PASS** |
| `restricted-classification-glossary-consistent` | Đồng nhất nhãn "Hạn chế" giữa Knowledge filter và Badge | `option.textContent === badge.textContent` | `"Hạn chế"` | **PASS** |

### 4.2. Bảo toàn hồi quy ma trận Fix07 (`validate-fix07-matrix.mjs`)
*Lệnh:* `node work/phase7/package05-gemini-fix01/validate-fix07-matrix.mjs`  
*Mã thoát:* **0**  
*Kết quả:* **8 kịch bản / 27 assertions PASS**
1. `group-deny-trace`: 2 assertions PASS (không báo sai group required, clearance không bị đánh dấu pass giả mạo).
2. `stale-result-subject`: 2 assertions PASS (verdict bị xóa ngay khi đổi người dùng/tài liệu).
3. `user-change-during-pending`: 5 assertions PASS (hồi phục nút ngay lập tức, không hiển thị verdict cũ khi response cũ trả về muộn).
4. `doc-change-during-pending`: 3 assertions PASS (đổi tài liệu khi đang chờ hủy quyền sở hữu verdict cũ).
5. `interleaved-a-before-b`: 4 assertions PASS (yêu cầu A trả về trước không ghi đè yêu cầu B).
6. `interleaved-b-before-a`: 3 assertions PASS (yêu cầu B trả về trước không bị yêu cầu A đến muộn ghi đè).
7. `old-request-rejected`: 2 assertions PASS (lỗi mạng của yêu cầu cũ không hiển thị thông báo lỗi lên màn hình).
8. `case-detail-modal`: 6 assertions PASS (focus entry vào drawer case, mở nested SourceViewer, Escape 1 đóng SourceViewer trả focus về citation, Escape 2 đóng case drawer trả focus về card).

### 4.3. Đo đạc hình học viewport và độ tương phản thực tế (`browser-scoped-measurements.mjs`)
*Lệnh:* `node work/phase7/package05-gemini-fix01/browser-scoped-measurements.mjs`  
*Mã thoát:* **0**  
*Môi trường:* Headless Chromium 153.0.8010.12 (Playwright), No-DB, isolated synthetic page fixtures.

#### A. Kiểm tra hình học Viewport và Cuộn nội bộ (320px & 390px):
- **Tại Viewport 320px (Small Mobile):**
  - `docScrollWidth = 320px`, `windowInnerWidth = 320px` -> **`hasPageHorizontalOverflow: false`** (**PASS**). Toàn trang không có hiện tượng vỡ khung ngang hay xuất hiện thanh cuộn ngang ngoài ý muốn.
  - `.admin-table-wrap`: `clientWidth = 294px`, `scrollWidth = 710px` -> **`tableWrapHasInternalScroll: true`** (**PASS**). Bảng admin cuộn nội bộ trơn tru trong container, giữ vững min-width 710px để dữ liệu không bị bóp nghẹt.
  - OrgTree và Dialog container: `scrollWidth <= clientWidth` (**PASS**).
- **Tại Viewport 390px (Standard Mobile):**
  - `docScrollWidth = 390px`, `windowInnerWidth = 390px` -> **`hasPageHorizontalOverflow: false`** (**PASS**).
  - `.admin-table-wrap`: `clientWidth = 364px`, `scrollWidth = 710px` -> **`tableWrapHasInternalScroll: true`** (**PASS**).

#### B. Đo đạc tỷ lệ tương phản WCAG 2.1 (Computed Styles trên nền thực tế):
*Lưu ý phương pháp:* Các giá trị màu sắc được trích xuất trực tiếp từ computed styles và chuyển đổi sang không gian màu chuẩn sRGB qua 2D Canvas context, sau đó áp dụng công thức tính độ chói tương đối (relative luminance) theo WCAG 2.1.
- **Chế độ sáng (Light Theme):**
  - `OrgTree Provenance Banner Text`: rgb(123, 51, 6) trên rgb(242, 246, 252) -> **8.35:1** (**PASS WCAG AA**, chuẩn >= 4.5:1).
  - `OrgTree Official Badge`: rgb(25, 60, 184) trên rgb(242, 246, 252) -> **8.14:1** (**PASS WCAG AA**).
  - `OrgTree Pilot Badge`: rgb(151, 60, 0) trên rgb(254, 243, 198) -> **6.36:1** (**PASS WCAG AA**).
  - `Admin Table Header Text`: rgb(97, 113, 138) trên rgb(247, 249, 253) -> **4.70:1** (**PASS WCAG AA**).
  - `Admin Table Cell Primary Text`: rgb(20, 43, 77) trên rgb(255, 255, 255) -> **14.17:1** (**PASS WCAG AAA**).
  - `Controlled Intake Dialog Title`: rgb(16, 45, 92) trên rgb(255, 255, 255) -> **13.53:1** (**PASS WCAG AAA**).
  - `Controlled Intake Field Label`: rgb(51, 70, 93) trên rgb(255, 255, 255) -> **9.66:1** (**PASS WCAG AAA**).
- **Chế độ tối (Dark Theme):**
  - `Admin Table Header Text`: rgb(172, 189, 213) trên rgb(21, 37, 60) -> **8.07:1** (**PASS WCAG AA**).
  - `Admin Table Cell Primary Text`: rgb(231, 238, 248) trên rgb(17, 31, 51) -> **14.19:1** (**PASS WCAG AAA**).
  - `Controlled Intake Dialog Title`: rgb(16, 45, 92) trên rgb(255, 255, 255) -> **13.53:1** (**PASS WCAG AAA**).

### 4.4. Kiểm tra TypeScript và Unit Tests chọn lọc
- **TypeScript Typecheck:**
  `npx tsc --noEmit --incremental false`  
  *Mã thoát:* **0** (0 lỗi type).
- **Vitest Selective Tests:**
  `npx vitest run src/components/states.test.tsx src/components/history-workspace.test.tsx src/app/app/knowledge/page.test.tsx src/app/app/cases/page.test.tsx`  
  *Mã thoát:* **0** (4 test files passed, 39/39 tests passed).
- **ESLint:**
  `npx eslint src/components/documents/documents-workspace.tsx src/components/knowledge-workspace.tsx`  
  *Mã thoát:* **0** (0 lỗi; 4 warnings nợ cũ về unused imports trong Knowledge).  
  *Lưu ý trung thực:* Như reviewer đã xác nhận trên Fix07, toàn repo có nợ cũ `1 error, 9 warnings` (không sửa lan man trong đợt này và không báo PASS toàn repo khi exit khác 0).

---

## 5. PHÂN LOẠI MINH BẠCH VỀ PHƯƠNG PHÁP KIỂM TRA

Để giải quyết triệt để nhận xét trong Codex Verdict 01 về việc phân tách ranh giới kiểm thử:
1. **Source Inspection & Static Assertions:** Đã kiểm tra trực tiếp AST/source để xác định thuộc tính semantic HTML (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`). Các liên kết nhãn `<label>` bọc ngoài (implicit wrapping) và `aria-label` đều được ghi nhận là tạo accessible name hợp lệ theo ARIA specification; không đánh đồng việc thiếu cặp `id`/`htmlFor` là accessible name rỗng.
2. **JSDOM Component Integration (`verify-package05-fix01.mjs` & `validate-fix07-matrix.mjs`):** Kiểm tra tương tác thực tế với component React được render đầy đủ. Khẳng định focus di chuyển thực sự (`document.activeElement`), sự kiện bàn phím Tab được chặn bằng `preventDefault()`, và các sự kiện Escape lồng nhau được cô lập chính xác giữa các lớp modal.
3. **Headless Browser Measurements (`browser-scoped-measurements.mjs`):** Kiểm tra tính toán computed styles trên engine Chromium thực tế (Playwright) với styling globals.css, đo đạc contrast tỷ lệ chói sRGB và kiểm tra tràn trang viewport 320px/390px.
4. **Giới hạn môi trường (No-DB):** Toàn bộ các kiểm tra trên đều chạy trong môi trường cô lập, hoàn toàn không kết nối cơ sở dữ liệu PostgreSQL (port 5432 / 15432), không tải biến môi trường bí mật, không gọi API trí tuệ nhân tạo bên ngoài.

---

## 6. DANH MỤC HASH TỆP TIN NGUỒN (SOURCE HASHES)

| Đường dẫn tệp tin | SHA-256 Hash |
| :--- | :--- |
| `src/components/documents/documents-workspace.tsx` | `c52cf00103cf80035f4729eab9a935c81c5c09b384a814f356dbabef6318bb0d` |
| `src/components/knowledge-workspace.tsx` | `18d71255d52dc237f05e20d2787066e050f8d25ab96b877caeb77c925fc3d332` |
| `src/components/admin/org-tree-view.tsx` | `e27a51a177cd13bf8cb80fcdc58125f5dca003be431cf38439d383c1468948e9` |
| `src/app/globals.css` | `df6a98b8719baaa2be55ff5b6aee7d46519d04d3f3da8043afeb75af66985c28` |
| `work/phase7/package05-gemini-fix01/verify-package05-fix01.mjs` | `cb0f5a2255e402faccfe580645176c11c6c732d3f3f448b77f0fc699796f8a37` |
| `work/phase7/package05-gemini-fix01/validate-fix07-matrix.mjs` | `f1188b234f193cb292101024c9591596473881967c832f520473aa290015ef2d` |
| `work/phase7/package05-gemini-fix01/browser-scoped-measurements.mjs` | `684aa596c875e7bb54116b7162f0e3932dc9f177edd9dc90abcf13ebee23a795` |

---

## 7. KẾT LUẬN VÀ BÀN GIAO

1. **P5-01, P5-02 và P5-03 đã được khắc phục hoàn chỉnh** với bằng chứng thực nghiệm đầy đủ, lặp lại được, đáp ứng chính xác mọi yêu cầu trong `PHASE7_PACKAGE05_CODEX_VERDICT_01.md`.
2. Toàn bộ dirty tree và các sửa đổi trước đó được bảo toàn nguyên vẹn; không tạo nhánh mới, không tạo worktree, không stash/reset.
3. Kính chuyển Codex xem xét và ban hành `PHASE7_PACKAGE05_CODEX_VERDICT_02.md`.
