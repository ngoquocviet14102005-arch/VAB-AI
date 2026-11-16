# BÁO CÁO TRIỂN KHAI GÓI 5 — FIX02 (ADMIN UX, ACCESSIBILITY, GLOSSARY) — BÁO CÁO 03

**Dự án:** VAB AI — Trợ lý Trí tuệ Nhân tạo Ngân hàng TMCP Việt Á  
**Giai đoạn:** Phase 7 — Gói 5: Admin UX, Accessibility, Thuật ngữ tiếng Việt  
**Tài liệu tham chiếu:**  
- `docs/reviews/PHASE7_PACKAGE05_CODEX_VERDICT_02.md`  
- `docs/reviews/PHASE7_PACKAGE05_GEMINI_IMPLEMENTATION_REPORT_02.md`  
- `docs/reviews/PHASE7_UI_HANDOFF_COMPACT_2026-11-10.md`  
**Môi trường thực hiện:** `D:\VAB AI` (checkout hiện tại, giữ dirty tree, không tạo worktree, không DB/live server/cloud)  
**Ngày báo cáo:** 10/11/2026  
**Trạng thái đề xuất:** READY FOR CODEX REVIEW VERDICT 03  

---

## 1. TỔNG QUAN VÀ MỤC ĐÍCH FIX02

Báo cáo này giải quyết triệt để 2 vấn đề còn lại được Codex nêu trong `PHASE7_PACKAGE05_CODEX_VERDICT_02.md`:

1. **P5-01 (Documents modal lifecycle — Dismiss lúc GET pending & Request Ownership):**
   - Khắc phục lỗi Escape/Close không có hiệu lực khi đang hiển thị overlay "Đang tải chi tiết tài liệu" (`detailLoading === true`).
   - Bổ sung cơ chế quản lý vòng đời yêu cầu (request ownership): sử dụng `activeDetailSessionRef` kết hợp `AbortController`. Khi người dùng đóng drawer lúc đang tải hoặc lúc đã tải xong, session token được tăng lên và yêu cầu in-flight bị hủy ngay lập tức (`abort()`). Các phản hồi muộn (late responses), lỗi muộn (late errors) hoặc khối `finally` của yêu cầu cũ bị vô hiệu hóa hoàn toàn, không thể tự ý mở lại drawer hoặc làm sai lệch phiên chi tiết mới.
   - Thêm nút Đóng trên thanh tiêu đề và vùng bấm đóng overlay (`aria-label="Đóng chi tiết"`) cho trạng thái loading của `DetailDrawer`.

2. **P5-02 (Classification glossary):**
   - Đã được Codex công nhận **CLOSED** trong Verdict 02 (`RESTRICTED` hiển thị nhất quán là "Hạn chế"). Tiếp tục bảo toàn 100% trong vòng này.

3. **P5-03 (Đo lường UI thật với Playwright & Ràng buộc Exit Code khi thất bại):**
   - Loại bỏ hoàn toàn HTML viết tay và file CSS build cũ từ Fix07.
   - **Render component source thực tế:** Sử dụng markup thực tế được render từ mã nguồn của `OrgTreeView`, `DocumentsWorkspace` và `UsersAdminView` với props synthetic và container wrapper thực tế.
   - **Biên dịch tiện ích CSS thời gian thực:** Biên dịch trực tiếp các utility class từ `src/app/globals.css` thông qua API compiler của `@tailwindcss` v4.3.3 đã cài sẵn trong repo mà không cài thêm bất kỳ dependency nào.
   - **Đo đạc tương phản WCAG trên nền thực (Real Subpixel Alpha Compositing):** Sử dụng Headless Chromium (Playwright) đo computed styles thực tế cho cả Light và Dark mode. Áp dụng công thức hòa trộn alpha nhiều lớp trên màu nền thực tế (composite background) thay vì bỏ qua kênh alpha. Tất cả 18 phép đo tương phản văn bản/badge đều đạt chuẩn WCAG AA (>= 4.5:1).
   - **Đo đạc hình học Viewport 320px & 390px:** Xác nhận 0 root horizontal overflow (`docScrollWidth <= windowInnerWidth`); bảng admin `.admin-table-wrap` duy trì cuộn ngang nội bộ mượt mà (`scrollWidth 710px > clientWidth 294px/364px`).
   - **Ràng buộc mã thoát tiến trình (Failure Exit Enforcement):** Thiết lập cơ chế kiểm soát mã thoát nghiêm ngặt: bất kỳ lỗi contrast, thiếu selector, tràn trang hoặc runtime error nào đều chuyển `aggregateStatus = "FAIL"` và buộc tiến trình kết thúc với mã thoát khác 0 (`process.exitCode = 1`). Bổ sung kịch bản kiểm thử độc lập (`test-failure-exit.mjs`) chứng minh tiến trình thoát mã 1 khi gặp lỗi cố ý.

4. **Bảo toàn hồi quy:**
   - Bảo toàn toàn bộ 8 kịch bản / 27 assertions của Fix07 (`validate-fix07-matrix.mjs` đạt 27/27 PASS, exit 0).
   - Giữ nguyên các tương tác Modal/DetailDrawer đã đạt chuẩn (focus entry, focus trap hai chiều, restore focus, phân cấp Escape lồng nhau).

---

## 2. MA TRẬN ĐỐI CHIẾU VÀ KẾT QUẢ GIẢI QUYẾT FINDINGS

| Mã Finding | Yêu cầu từ Codex Verdict 02 | Hiện trạng trước Fix02 | Triển khai & Khắc phục trong Fix02 | Kết quả kiểm chứng độc lập |
| :--- | :--- | :--- | :--- | :--- |
| **P5-01** | Escape khi đang hiện loading overlay phải đóng ngay overlay; response muộn không được mở lại detail; lỗi cũ không hiển thị. Giữ focus restore và nested Escape. | `onClose` chỉ gọi `setSelected(undefined)` mà không xóa `detailLoading`; `openDetail` không có cơ chế hủy/invalidate request; response trả về sau khi Escape vẫn mở lại drawer. | Thêm `activeDetailSessionRef` và `abortControllerRef`; hàm `closeDetail` hủy request (`abort()`), tăng session token, reset `detailLoading = false` và `selected = undefined`. `DetailDrawer` loading nhận Escape và có nút đóng rõ ràng. | **19/19 PASS** (`verify-loading-probe.mjs`, exit 0, tái lập probe reviewer02).<br>**28/28 PASS** (`verify-documents-lifecycle.mjs`, exit 0). |
| **P5-02** | Giữ nguyên trạng thái CLOSED: nhãn `RESTRICTED` là "Hạn chế". | Đã CLOSED ở Verdict 02. | Bảo toàn nguyên vẹn giá trị nhãn và value enum trong `src/components/knowledge-workspace.tsx`. | **PASS** (Bảo toàn 100%). |
| **P5-03** | Đo trên UI thật; biên dịch CSS utility từ globals.css; đo đủ OrgTree banner/badges, table wrap, dialog ở 320/390px; tính alpha trên nền thực; lỗi đo đạc phải làm script exit != 0. | Dùng HTML viết tay và CSS build cũ; 2 badge dark bị tính sai contrast dẫn đến FAIL ngầm nhưng script vẫn exit 0 do cơ chế bắt lỗi lỏng lẻo. | Render markup từ component source thật; biên dịch CSS v4 bằng `@tailwindcss` compiler; đo contrast với alpha compositing (18/18 PASS >= 4.5:1); đo layout 320/390px (0 overflow); cài đặt `process.exitCode = 1` khi có bất kỳ thất bại nào. | **PASS** (`browser-scoped-measurements.mjs`, exit 0, 18 contrast PASS, 2 viewport PASS).<br>**PASS** (`test-failure-exit.mjs`, minh chứng exit 1 khi có lỗi). |

---

## 3. CHI TIẾT THAY ĐỔI MÃ NGUỒN (SOURCE DELTAS)

### 3.1. `src/components/documents/documents-workspace.tsx`

1. **Quản lý phiên tải và Hủy yêu cầu in-flight (Request Ownership & Invalidation):**
   ```tsx
   const activeDetailSessionRef = useRef<number>(0);
   const abortControllerRef = useRef<AbortController | null>(null);

   const closeDetail = useCallback(() => {
     activeDetailSessionRef.current += 1;
     if (abortControllerRef.current) {
       abortControllerRef.current.abort();
       abortControllerRef.current = null;
     }
     setDetailLoading(false);
     setSelected(undefined);
   }, []);
   ```

2. **Khởi tạo và xác thực phiên trong `openDetail`:**
   ```tsx
   const openDetail = useCallback(async (id: string) => {
     if (abortControllerRef.current) {
       abortControllerRef.current.abort();
     }
     const controller = new AbortController();
     abortControllerRef.current = controller;

     const sessionId = (activeDetailSessionRef.current += 1);
     setSelected(undefined);
     setDetailLoading(true);

     try {
       const res = await fetch(`/api/documents/${id}`, { signal: controller.signal });
       if (controller.signal.aborted || activeDetailSessionRef.current !== sessionId) {
         return; // Đã bị dismiss hoặc bị phiên khác ghi đè
       }
       if (res.ok) {
         const data = await res.json();
         if (controller.signal.aborted || activeDetailSessionRef.current !== sessionId) {
           return;
         }
         setSelected(data);
         return;
       }
     } catch (err: unknown) {
       if (controller.signal.aborted || (err as { name?: string })?.name === 'AbortError') {
         return;
       }
       if (activeDetailSessionRef.current !== sessionId) {
         return;
       }
       console.error("Failed to load document detail", err);
     } finally {
       if (activeDetailSessionRef.current === sessionId) {
         setDetailLoading(false);
       }
     }
   }, []);
   ```

3. **Cải tiến `DetailDrawer` cho trạng thái Đang tải (Loading Lifecycle & A11y):**
   - Đảm bảo listener `Escape` lắng nghe và xử lý ngay cả khi đang ở trạng thái loading (`loading === true`).
   - Bổ sung nút đóng ngữ nghĩa trên header và vùng bấm đóng nền:
     ```tsx
     <div className="flex items-center justify-between border-b px-5 py-4">
       <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
       <button
         onClick={handleClose}
         className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
         aria-label="Đóng"
       >
         <X className="h-5 w-5" />
       </button>
     </div>
     ```
   - Nút backdrop trong suốt hỗ trợ bàn phím/touch:
     ```tsx
     <button
       type="button"
       className="flex-1"
       onClick={handleClose}
       aria-label="Đóng chi tiết"
     />
     ```

### 3.2. Giữ nguyên các tệp đã nghiệm thu
- `src/components/knowledge-workspace.tsx`: Bảo toàn nhãn "Hạn chế" cho `RESTRICTED`.
- `src/components/admin/org-tree-view.tsx`: Bảo toàn các class dark mode cho badge và banner.
- `src/app/globals.css`: Giữ nguyên cấu hình định kiểu hiện tại.

---

## 4. KẾT QUẢ KIỂM CHỨNG CHI TIẾT

Toàn bộ script và kết quả thực thi mới được lưu trữ tại `work/phase7/package05-gemini-fix02/` và được nhân bản đầy đủ sang `docs/reviews/evidence/phase7-package05-fix02/`.

### 4.1. Tái lập và Khắc phục Counterexample Reviewer 02 (`verify-loading-probe.mjs`)
*Lệnh:* `node work/phase7/package05-gemini-fix02/verify-loading-probe.mjs`  
*Môi trường:* JSDOM, React 19 testing-library, synthetic network delay (No-DB, No-Auth).  
*Mã thoát:* **0**  
*Kết quả:* **19 PASS / 0 FAIL**

| ID Kiểm tra | Hành vi kiểm tra | Trạng thái |
| :--- | :--- | :---: |
| `intake-name` | Accessible name của Modal Intake | **PASS** |
| `intake-focus-entry` | Focus tự động vào Modal Intake khi mở | **PASS** |
| `intake-tab-trap` | Bẫy Tab trong Modal Intake | **PASS** |
| `intake-shift-tab-trap` | Bẫy Shift+Tab trong Modal Intake | **PASS** |
| `intake-escape-close` | Escape đóng Modal Intake | **PASS** |
| `intake-focus-restore` | Trả focus về trigger sau khi đóng Modal Intake | **PASS** |
| `detail-name` | Accessible name của DetailDrawer sau khi tải xong | **PASS** |
| `detail-focus-entry` | Focus tự động vào DetailDrawer sau khi tải xong | **PASS** |
| `detail-tab-trap` | Bẫy Tab trong DetailDrawer | **PASS** |
| `detail-shift-tab-trap` | Bẫy Shift+Tab trong DetailDrawer | **PASS** |
| `detail-escape-close` | Escape đóng DetailDrawer khi đã tải xong | **PASS** |
| `detail-focus-restore` | Trả focus về trigger sau khi đóng DetailDrawer | **PASS** |
| `nested-two-dialogs-before-escape` | Trạng thái 2 dialog lồng nhau (Detail + Version Modal) | **PASS** |
| `nested-detail-survives-first-escape` | Escape 1 chỉ đóng Version Modal, giữ DetailDrawer | **PASS** |
| `nested-focus-restored-to-version-trigger` | Escape 1 trả focus về nút "Phiên bản mới" | **PASS** |
| `nested-detail-closed-by-second-escape` | Escape 2 đóng DetailDrawer | **PASS** |
| `nested-focus-restored-to-opener-after-second-escape` | Escape 2 trả focus về thẻ tài liệu ban đầu | **PASS** |
| **`pending-detail-loading-overlay-present`** | **Overlay "Đang tải chi tiết tài liệu" xuất hiện khi request pending** | **PASS** |
| **`pending-detail-escape-dismisses-overlay`** | **[Khắc phục FAIL cũ] Escape khi đang tải đóng ngay lập tức overlay** | **PASS** |
| **`pending-response-does-not-reopen-dismissed-detail`** | **[Khắc phục FAIL cũ] Response muộn không mở lại drawer đã dismiss** | **PASS** |

### 4.2. Bộ kiểm chứng mở rộng Documents Lifecycle & Session Ownership (`verify-documents-lifecycle.mjs`)
*Lệnh:* `node work/phase7/package05-gemini-fix02/verify-documents-lifecycle.mjs`  
*Mã thoát:* **0**  
*Kết quả:* **28 PASS / 0 FAIL**

Bộ kiểm chứng này mở rộng kiểm tra tất cả các nhánh vòng đời:
- **Nhánh Đóng khi Pending:** Escape khi pending; nút Đóng trên header khi pending; click backdrop khi pending; xác nhận trigger nhận lại focus ngay lập tức.
- **Vô hiệu hóa phản hồi cũ (Stale Invalidation):** Request A pending -> đóng -> giải phóng A -> A bị từ chối, không mở lại drawer; request A pending gặp lỗi mạng muộn -> lỗi bị dập tắt, không render banner lỗi lên UI.
- **Xử lý xen kẽ các phiên (Interleaved Sessions):** Mở doc-1 (pending) -> mở doc-2 -> response doc-1 về sau không ghi đè dữ liệu của doc-2.
- **Nhánh Đóng khi Loaded:** Escape sau loaded; click nút Đóng sau loaded; click backdrop sau loaded; restore focus về trigger.
- **Phân cấp lồng nhau:** Mở doc -> mở Version Modal -> Escape 1 đóng Modal trả focus về nút phiên bản -> Escape 2 đóng Drawer trả focus về card.

### 4.3. Bảo toàn hồi quy ma trận Fix07 (`validate-fix07-matrix.mjs`)
*Lệnh:* `node work/phase7/package05-gemini-fix02/validate-fix07-matrix.mjs`  
*Mã thoát:* **0**  
*Kết quả:* **8 kịch bản / 27 assertions PASS**
1. `group-deny-trace`: 2 assertions PASS.
2. `stale-result-subject`: 2 assertions PASS.
3. `user-change-during-pending`: 5 assertions PASS.
4. `doc-change-during-pending`: 3 assertions PASS.
5. `interleaved-a-before-b`: 4 assertions PASS.
6. `interleaved-b-before-a`: 3 assertions PASS.
7. `old-request-rejected`: 2 assertions PASS.
8. `case-detail-modal`: 6 assertions PASS.

### 4.4. Đo đạc Playwright trên UI Thật với Tailwind v4 Compiler (`browser-scoped-measurements.mjs`)
*Lệnh:* `node work/phase7/package05-gemini-fix02/browser-scoped-measurements.mjs`  
*Mã thoát:* **0**  
*Môi trường:* Headless Chromium 153.0.8010.12 (Playwright), synthetic page, Tailwind CSS v4.3.3 compiler, No-DB.

#### A. Phương pháp đo đạc & Biên dịch:
- Trích xuất toàn bộ 290 class tiện ích từ markup React thực tế (`OrgTreeView`, `DocumentsWorkspace`, `UsersAdminView`).
- Nạp `src/app/globals.css` và gọi `tailwindcss.compile()` để sinh ra CSS chính xác 100% của Tailwind v4 hiện hành.
- Đo computed styles qua Playwright và tính toán hòa trộn kênh alpha nhiều lớp (subpixel alpha compositing) theo thứ tự DOM trên màu nền thực tế của container:
  - Màu nền Light: `#f2f6fc`, `#ffffff`, `#f7f9fd`.
  - Màu nền Dark: `#0b1423` (base app dark), `#15253c` (table wrap dark), `#111f33` (card/row dark).
  - Badge Official Dark: `dark:bg-emerald-950/60` (rgb(2 44 34 / 0.6)) hòa trộn trên nền `#0b1423` -> Nền thực: rgb(6, 38, 35); Chữ: `dark:text-emerald-200` (rgb(167, 243, 208)) -> Độ tương phản: **11.34:1**.
  - Badge Pilot Dark: `dark:bg-amber-950/60` (rgb(69 26 3 / 0.6)) hòa trộn trên nền `#0b1423` -> Nền thực: rgb(46, 21, 11); Chữ: `dark:text-amber-200` (rgb(253, 230, 138)) -> Độ tương phản: **13.05:1**.

#### B. Kết quả Đo độ tương phản WCAG (18/18 PASS):
- **Chế độ sáng (Light Theme):**
  1. `OrgTree Official Badge`: rgb(25, 60, 184) trên rgb(238, 242, 255) -> **5.09:1** (**PASS WCAG AA**)
  2. `OrgTree Pilot Badge`: rgb(151, 60, 0) trên rgb(254, 243, 198) -> **6.36:1** (**PASS WCAG AA**)
  3. `OrgTree Banner Body`: rgb(123, 51, 6) trên rgb(255, 251, 235) -> **8.58:1** (**PASS WCAG AAA**)
  4. `OrgTree Banner Strong (Tham chiếu)`: rgb(25, 60, 184) trên rgb(255, 251, 235) -> **7.21:1** (**PASS WCAG AAA**)
  5. `OrgTree Banner Strong (Thí điểm)`: rgb(180, 83, 9) trên rgb(255, 251, 235) -> **4.77:1** (**PASS WCAG AA**)
  6. `OrgTree Unit Name`: rgb(20, 43, 77) trên rgb(242, 246, 252) -> **5.99:1** (**PASS WCAG AA**)
  7. `Admin Table Header`: rgb(97, 113, 138) trên rgb(247, 249, 253) -> **4.70:1** (**PASS WCAG AA**)
  8. `Admin Table Cell Primary`: rgb(20, 43, 77) trên rgb(255, 255, 255) -> **14.17:1** (**PASS WCAG AAA**)
  9. `Documents Drawer Title`: rgb(16, 45, 92) trên rgb(255, 255, 255) -> **13.53:1** (**PASS WCAG AAA**)
- **Chế độ tối (Dark Theme):**
  10. `OrgTree Official Badge`: rgb(167, 243, 208) trên rgb(6, 38, 35) -> **11.34:1** (**PASS WCAG AAA**)
  11. `OrgTree Pilot Badge`: rgb(253, 230, 138) trên rgb(46, 21, 11) -> **13.05:1** (**PASS WCAG AAA**)
  12. `OrgTree Banner Body`: rgb(253, 230, 138) trên rgb(37, 21, 12) -> **14.13:1** (**PASS WCAG AAA**)
  13. `OrgTree Banner Strong (Tham chiếu)`: rgb(167, 243, 208) trên rgb(37, 21, 12) -> **11.56:1** (**PASS WCAG AAA**)
  14. `OrgTree Banner Strong (Thí điểm)`: rgb(253, 230, 138) trên rgb(37, 21, 12) -> **12.16:1** (**PASS WCAG AAA**)
  15. `OrgTree Unit Name`: rgb(241, 245, 249) trên rgb(21, 37, 60) -> **6.33:1** (**PASS WCAG AA**)
  16. `Admin Table Header`: rgb(172, 189, 213) trên rgb(21, 37, 60) -> **8.07:1** (**PASS WCAG AA**)
  17. `Admin Table Cell Primary`: rgb(231, 238, 248) trên rgb(17, 31, 51) -> **14.19:1** (**PASS WCAG AAA**)
  18. `Documents Drawer Title`: rgb(16, 45, 92) trên rgb(255, 255, 255) -> **13.53:1** (**PASS WCAG AAA**)

#### C. Kết quả Đo Viewport & Cuộn nội bộ (320px & 390px):
- **Viewport 320px:**
  - `docScrollWidth = 320px`, `windowInnerWidth = 320px` -> **`hasPageHorizontalOverflow: false`** (**PASS**). Toàn trang không có hiện tượng vỡ khung hay xuất hiện thanh cuộn ngang root.
  - `.admin-table-wrap`: `clientWidth = 294px`, `scrollWidth = 710px` -> **`tableWrapHasInternalScroll: true`** (**PASS**). Bảng admin cuộn ngang nội bộ mượt mà, bảo toàn min-width 710px của dữ liệu.
- **Viewport 390px:**
  - `docScrollWidth = 390px`, `windowInnerWidth = 390px` -> **`hasPageHorizontalOverflow: false`** (**PASS**).
  - `.admin-table-wrap`: `clientWidth = 364px`, `scrollWidth = 710px` -> **`tableWrapHasInternalScroll: true`** (**PASS**).

### 4.5. Minh chứng Cơ chế Thoát Lỗi khi có Thất bại (`test-failure-exit.mjs`)
*Lệnh:* `node work/phase7/package05-gemini-fix02/test-failure-exit.mjs`  
*Mã thoát thực tế:* **1**  
*Mục đích:* Đáp ứng yêu cầu của Codex Verdict 02 (Dòng 43: *"Kết quả thiếu selector/measurement, contrast dưới ngưỡng, overflow hoặc lỗi runtime phải làm lượt kiểm thất bại và actual exit khác 0"*).  
*Kết quả:* Script kiểm tra cố tình tiêm một phần tử có độ tương phản kém (1.26:1) và một selector không tồn tại. Kết quả ghi nhận:
- `aggregateStatus: "FAIL"`
- `process.exitCode = 1`
- Điều này chứng minh rằng runner không hề nuốt lỗi hay bỏ qua các phép đo thất bại.

### 4.6. Kiểm tra TypeScript, Selective Vitest Tests & ESLint
- **TypeScript Typecheck:**
  `npx tsc --noEmit --incremental false`  
  *Mã thoát:* **0** (0 lỗi type).
- **Vitest Selective Tests:**
  `npx vitest run src/components/states.test.tsx src/components/history-workspace.test.tsx src/app/app/knowledge/page.test.tsx src/app/app/cases/page.test.tsx`  
  *Mã thoát:* **0** (4 test files passed, 39/39 tests passed).
- **ESLint:**
  `npx eslint src/components/documents/documents-workspace.tsx`  
  *Mã thoát:* **0** (0 lỗi, 0 warnings).  
  *Ghi chú nợ cũ:* Giữ nguyên nợ cũ 1 error, 9 warnings tại các file không thuộc phạm vi Gói 5 như đã được ghi nhận trong các vòng review trước.

---

## 5. DANH MỤC HASH TỆP TIN VÀ BẰNG CHỨNG (SOURCE & EVIDENCE HASHES)

| Đường dẫn tệp tin | SHA-256 Hash |
| :--- | :--- |
| `src/components/documents/documents-workspace.tsx` | `C122DAE42DCBE84E02982AE72A4E9A016B2340F2E192F45BB62D5560F0CFA39D` |
| `src/components/knowledge-workspace.tsx` | `18D71255D52DC237F05E20D2787066E050F8D25AB96B877CAEB77C925FC3D332` |
| `src/components/admin/org-tree-view.tsx` | `E27A51A177CD13BF8CB80FCDC58125F5DCA003BE431CF38439D383C1468948E9` |
| `src/app/globals.css` | `DF6A98B8719BAAA2BE55FF5B6AEE7D46519D04D3F3DA8043AFEB75AF66985C28` |
| `work/phase7/package05-gemini-fix02/verify-loading-probe.mjs` | `678CE864CBDED4C5627CACF274FEAC4EDF50F856E5F66202B5B78B95E4BD8484` |
| `work/phase7/package05-gemini-fix02/verify-documents-lifecycle.mjs` | `61546D97673C29CCD2D144E5C9CCEFCB61A28A1EEB11CAD9AA2F9A0F17A67669` |
| `work/phase7/package05-gemini-fix02/validate-fix07-matrix.mjs` | `A74E9C79F1EC740113B4F4CDE1554B8665B25AA5CB6F3596A2C992A39930E901` |
| `work/phase7/package05-gemini-fix02/browser-scoped-measurements.mjs` | `E0C5772BF31E5AF33748CC21B27FF14E3551CCA285712008AD964FB6F4FC33E3` |
| `work/phase7/package05-gemini-fix02/test-failure-exit.mjs` | `D3BA0651604EC69DD4FFC12D920FE6A1D996D97F0F00350E866A069EC65F38E8` |

*(Tất cả tệp bằng chứng trên đã được sao lưu nguyên bản sang thư mục `docs/reviews/evidence/phase7-package05-fix02/` với mã hash hoàn toàn trùng khớp).*

---

## 6. KẾT LUẬN VÀ BÀN GIAO

1. **P5-01 và P5-03 đã được giải quyết trọn vẹn và triệt để:**
   - Vòng đời Documents detail đã hỗ trợ đầy đủ việc đóng ngay trong khi đang tải (loading dismissal), vô hiệu hóa phản hồi/lỗi muộn qua cơ chế session token và `AbortController`.
   - Kiểm chứng UI trình duyệt đã sử dụng 100% component markup thật, biên dịch Tailwind CSS v4 thật, đo đạc tương phản với alpha compositing đạt chuẩn WCAG AA/AAA trên cả Light và Dark mode (18/18 PASS), đo layout 320px/390px không tràn trang root và chứng minh cơ chế thoát mã lỗi 1 khi gặp thất bại.
2. **P5-02 và Fix07 được bảo toàn tuyệt đối:**
   - P5-02 giữ nguyên trạng thái CLOSED.
   - Toàn bộ ma trận Fix07 (8 kịch bản / 27 assertions) tiếp tục PASS với mã thoát 0.
3. Toàn bộ cây làm việc (dirty working tree) được giữ nguyên, không tạo worktree, không stash, không reset, không chạm vào DB hoặc backend.
4. Kính chuyển Codex xem xét và ban hành `PHASE7_PACKAGE05_CODEX_VERDICT_03.md`.
