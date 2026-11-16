# BÁO CÁO TRIỂN KHAI GÓI 5 — FIX03 (FAILURE AGGREGATION & TELEMETRY HARDENING) — BÁO CÁO 04

**Dự án:** VAB AI — Trợ lý Trí tuệ Nhân tạo Ngân hàng TMCP Việt Á  
**Giai đoạn:** Phase 7 — Gói 5: Admin UX, Accessibility, Thuật ngữ tiếng Việt  
**Tài liệu tham chiếu:**  
- `docs/reviews/PHASE7_PACKAGE05_CODEX_VERDICT_03.md`  
- `docs/reviews/PHASE7_PACKAGE05_GEMINI_IMPLEMENTATION_REPORT_03.md`  
- `docs/reviews/PHASE7_UI_HANDOFF_COMPACT_2026-11-10.md`  
**Môi trường thực hiện:** `D:\VAB AI` (checkout hiện tại, giữ dirty tree, không sửa sản phẩm, không tạo worktree, không DB/live server/cloud)  
**Ngày báo cáo:** 10/11/2026  
**Trạng thái đề xuất:** READY FOR CODEX REVIEW VERDICT 04  

---

## 1. TỔNG QUAN VÀ MỤC ĐÍCH FIX03

Theo `PHASE7_PACKAGE05_CODEX_VERDICT_03.md`:
- **P5-01** đã được công nhận **CLOSED** (xử lý triệt để pending dismissal, request ownership, hủy in-flight fetch bằng `AbortController`, vô hiệu hóa response/error muộn).
- **P5-02** tiếp tục giữ **CLOSED** (thuật ngữ phân loại `RESTRICTED` hiển thị nhất quán là "Hạn chế").
- **P5-03** đã đạt phần đo đạc trên UI thật (18/18 contrast PASS, 2/2 viewport PASS trên control run, alpha compositing đa lớp, biên dịch Tailwind CSS v4 thật), nhưng còn 2 lỗ hổng trong cơ chế tổng hợp lỗi (failure aggregation) của browser test runner:
  1. *Lỗi runtime trình duyệt (`pageerror` và `console.error`) chưa tham gia vào kết quả đánh giá (verdict).*
  2. *Kiểm tra kích thước dialog (`dialogFitsInViewport`) và thiếu dialog chưa được đưa vào đánh giá trạng thái viewport.*

Lượt triển khai **Fix03** này tập trung hoàn thiện chính xác hai lỗ hổng trên trực tiếp trong bộ runner chính, **hoàn toàn không thay đổi bất kỳ dòng mã nguồn sản phẩm nào trong `src/`**, bảo toàn 100% các checkpoint đã đóng.

---

## 2. CHI TIẾT KHẮC PHỤC HAI LỖ HỔNG FAILURE AGGREGATION

Toàn bộ các cải tiến được triển khai trực tiếp trong `work/phase7/package05-gemini-fix03/browser-scoped-measurements.mjs` và được kiểm chứng qua `safe-run.mjs` cùng `run-all-seams.mjs`.

### 2.1. Thu thập và Tổng hợp Lỗi Runtime Trình duyệt (`pageerror` & `console.error`)

- **Hiện trạng trước Fix03:**  
  Runner chỉ bắt lỗi từ rejection của lời gọi `page.evaluate(...)`. Khi mã script chạy ngầm trong page phát sinh ngoại lệ không bắt được (unhandled exception / `pageerror`) hoặc gọi `console.error(...)`, trình duyệt phát sinh sự kiện nhưng runner không lắng nghe, dẫn đến việc script gặp lỗi runtime mà test vẫn báo `PASS` và kết thúc với mã thoát `exit 0`.
- **Triển khai trong Fix03:**  
  1. Khởi tạo cấu trúc dữ liệu telemetry tập trung:
     ```javascript
     const allRuntimeErrors = {
       pageErrors: [],
       consoleErrors: []
     };
     ```
  2. Đăng ký các bộ lắng nghe sự kiện (listeners) **trước khi nạp HTML hoặc thực thi bất kỳ script nào** (`page.setContent`):
     ```javascript
     await page.route('**/*', (route) => route.abort());

     page.on('pageerror', (err) => {
       allRuntimeErrors.pageErrors.push({
         context: `theme:${theme}`, // hoặc `viewport:${vp.label}`
         message: err.message,
         name: err.name,
         stack: err.stack
       });
     });

     page.on('console', (msg) => {
       if (msg.type() === 'error') {
         allRuntimeErrors.consoleErrors.push({
           context: `theme:${theme}`, // hoặc `viewport:${vp.label}`
           text: msg.text(),
           location: msg.location()
         });
       }
     });
     ```
  3. Đưa tổng số lỗi runtime vào điều kiện thất bại chung:
     ```javascript
     const totalRuntimeErrors = allRuntimeErrors.pageErrors.length + allRuntimeErrors.consoleErrors.length;
     if (totalRuntimeErrors > 0) {
       hasAnyFailure = true;
     }
     ```
  4. Nếu có bất kỳ lỗi runtime nào, `aggregateStatus` chuyển thành `"FAIL"`, toàn bộ thông tin chi tiết (witness stack, file/line) được lưu vào `browser-scoped-results.json`, và tiến trình buộc phải kết thúc với mã `process.exitCode = 1` sau khi hoàn tất dọn dẹp browser (`finally { await browser.close(); }`).

### 2.2. Đưa Điều kiện Dialog Fit & Missing Dialog vào Đánh giá Viewport

- **Hiện trạng trước Fix03:**  
  Runner tính toán `dialogFitsInViewport` nhưng chỉ ghi nhận vào kết quả mà không đưa vào biểu thức logic xác định `status` của viewport; khi không tìm thấy dialog thì fallback về `true`. Khi reviewer thử nghiệm ép dialog rộng hơn màn hình 100px và neo phải (`right: 0`), root không tràn trang (`scrollWidth === window.innerWidth`) nhưng dialog thực chất bị tràn về phía trái, runner vẫn báo viewport `PASS` và `exit 0`.
- **Triển khai trong Fix03:**  
  1. Trong `page.evaluate`:
     - Kiểm tra sự tồn tại của dialog: nếu không có, ghi nhận `dialogFound = false`, `dialogFitReason = 'FAIL_MISSING_SELECTOR'`, không fallback về `true`.
     - Nếu có dialog: đo đạc hình học bounding rect thực tế (`rect.left`, `rect.right`, `rect.width`, `dialog.offsetWidth`).
     - Tiêu chuẩn vừa vặn (fit criteria): Chiều rộng dialog không vượt quá chiều rộng viewport (`rect.width <= windowInnerWidth + 1` và `dialog.offsetWidth <= windowInnerWidth`) và tọa độ ngang nằm trọn trong khung nhìn (`rect.left >= -1` và `rect.right <= windowInnerWidth + 1`).
     - Đặt `dialogFitsInViewport = fitsWidth && fitsBounds`, lý do `dialogFitReason = dialogFitsInViewport ? 'PASS' : 'FAIL_OVERFLOW'`.
  2. Ngoài `page.evaluate`:
     ```javascript
     const isPagePass = !metrics.hasPageHorizontalOverflow;
     const isTableScrollPass = metrics.tableWrapHasInternalScroll;
     const isDialogPass = metrics.dialogFound && metrics.dialogFitsInViewport;

     if (!isPagePass || !isTableScrollPass || !isDialogPass) {
       hasAnyFailure = true;
     }

     const dialogFitStatus = !metrics.dialogFound
       ? 'FAIL_MISSING_SELECTOR'
       : (metrics.dialogFitsInViewport ? 'PASS' : 'FAIL');

     viewportMeasurements.push({
       ...metrics,
       pageOverflowStatus: isPagePass ? 'PASS' : 'FAIL',
       tableInternalScrollStatus: isTableScrollPass ? 'PASS' : 'FAIL',
       dialogFitStatus,
       status: isPagePass && isTableScrollPass && isDialogPass ? 'PASS' : 'FAIL'
     });
     ```
  3. Bất kỳ trường hợp dialog bị tràn hoặc thiếu dialog đều khiến `status` của viewport chuyển thành `"FAIL"`, tăng `failedViewportChecks`, chuyển `aggregateStatus = "FAIL"` và đặt `process.exitCode = 1`.

---

## 3. KIỂM CHỨNG TRÊN CHÍNH BỘ RUNNER (8 TEST SEAMS)

Để chứng minh tính nhất quán và loại bỏ rủi ro "chương trình kiểm thử riêng có logic riêng", toàn bộ 8 kịch bản (1 Control Run + 7 Failure Injections) đều được thực thi thông qua **chính bộ runner duy nhất** `browser-scoped-measurements.mjs` sử dụng các điểm tiêm thử nghiệm (test seams) chuẩn mực. Mỗi kịch bản được chạy độc lập trong tiến trình con thông qua `safe-run.mjs`, ghi nhận đầy đủ `*.stdout.log`, `*.stderr.log`, `*.exit.json` và `browser-scoped-results.json` vào từng thư mục riêng biệt.

### Bảng Kết Quả Thực Nghiệm Tổng Hợp (`seams-summary.json`)

| Tên Kịch Bản | Điểm Tiêm (Seam) | Hành Vi Kiểm Chứng / Tiêm Lỗi | Số Phép Đo Contrast (P/F) | Số Phép Đo Viewport (P/F) | Lỗi Runtime (Page/Console) | Aggregate Status | Mã Thoát Thực Tế (OS Exit) | Kết Quả Đối Chiếu Kỳ Vọng |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **browser-control** | `control` | Chạy chuẩn: UI thật, compiled CSS v4, alpha compositing | **18 / 0** | **2 / 0** | **0 / 0** | **PASS** | **0** | **KHỚP 100% (PASS)** |
| **browser-pageerror** | `pageerror` | Tiêm script ném ngoại lệ: `throw new Error(...)` | 18 / 0 | 2 / 0 | **2 / 0** | **FAIL** | **1** | **KHỚP 100% (PASS)** |
| **browser-console-error** | `console-error` | Tiêm script gọi: `console.error(...)` | 18 / 0 | 2 / 0 | **0 / 2** | **FAIL** | **1** | **KHỚP 100% (PASS)** |
| **browser-dialog-overflow** | `dialog-overflow` | Tiêm CSS dialog rộng hơn màn hình 100px neo phải | 18 / 0 | **0 / 2** | 0 / 0 | **FAIL** | **1** | **KHỚP 100% (PASS)** |
| **browser-dialog-missing** | `dialog-missing` | Xóa phần tử dialog khỏi DOM | 18 / 0 | **0 / 2** | 0 / 0 | **FAIL** | **1** | **KHỚP 100% (PASS)** |
| **browser-low-contrast** | `low-contrast` | Tiêm CSS màu chữ và nền xám `#888` (tỷ lệ 1:1) | **16 / 2** | 2 / 0 | 0 / 0 | **FAIL** | **1** | **KHỚP 100% (PASS)** |
| **browser-missing-selector** | `missing-selector` | Sử dụng selector không tồn tại cho badge | **16 / 2** | 2 / 0 | 0 / 0 | **FAIL** | **1** | **KHỚP 100% (PASS)** |
| **browser-root-overflow** | `root-overflow` | Tiêm phần tử giả rộng 900px gây tràn trang root | 18 / 0 | **0 / 2** | 0 / 0 | **FAIL** | **1** | **KHỚP 100% (PASS)** |

**Ghi nhận kỹ thuật:**
1. Tất cả 7 kịch bản tiêm lỗi đều chuyển `aggregateStatus: "FAIL"` và kết thúc với `actualExit: 1`.
2. Duy nhất `browser-control` chuyển `aggregateStatus: "PASS"` và kết thúc với `actualExit: 0`.
3. Toàn bộ các lượt chạy đều hoàn tất khối `finally { await browser.close(); }`, không rò rỉ tiến trình Chromium.

---

## 4. CHI TIẾT SỐ LIỆU ĐO ĐẠC CONTROL RUN (CHUẨN HÓA THEO RAW JSON)

Các giá trị số trích xuất trực tiếp từ file kết quả chuẩn `work/phase7/package05-gemini-fix03/browser-scoped-results.json`:

### 4.1. Độ tương phản Light Theme (9 phần tử):
1. `OrgTree Official Badge`: rgb(0, 122, 85) trên rgb(236, 253, 245) $\rightarrow$ **5.09:1** (PASS, ngưỡng $\ge 4.5:1$)
2. `OrgTree Pilot Badge`: rgb(151, 60, 0) trên rgb(254, 243, 198) $\rightarrow$ **6.36:1** (PASS, ngưỡng $\ge 4.5:1$)
3. `OrgTree Provenance Banner Body Text`: rgb(123, 51, 6) trên rgb(250, 249, 242) $\rightarrow$ **8.58:1** (PASS)
4. `OrgTree Provenance Banner Official Strong`: rgb(0, 96, 69) trên rgb(250, 249, 242) $\rightarrow$ **7.21:1** (PASS)
5. `OrgTree Provenance Banner Pilot Strong`: rgb(187, 77, 0) trên rgb(250, 249, 242) $\rightarrow$ **4.77:1** (PASS)
6. `OrgTree Unit Name Text`: rgb(23, 86, 169) trên rgb(226, 236, 249) $\rightarrow$ **5.99:1** (PASS)
7. `Admin Table Header Text`: rgb(97, 113, 138) trên rgb(247, 249, 253) $\rightarrow$ **4.70:1** (PASS)
8. `Admin Table Cell Text`: rgb(20, 43, 77) trên rgb(255, 255, 255) $\rightarrow$ **14.17:1** (PASS)
9. `Detail Drawer Document Title`: rgb(16, 45, 92) trên rgb(255, 255, 255) $\rightarrow$ **13.53:1** (PASS)

### 4.2. Độ tương phản Dark Theme (9 phần tử):
10. `OrgTree Official Badge`: rgb(94, 233, 181) trên rgb(5, 38, 30) $\rightarrow$ **11.34:1** (PASS)
11. `OrgTree Pilot Badge`: rgb(255, 210, 48) trên rgb(47, 19, 9) $\rightarrow$ **13.05:1** (PASS)
12. `OrgTree Provenance Banner Body Text`: rgb(255, 210, 48) trên rgb(34, 22, 21) $\rightarrow$ **14.13:1** (PASS)
13. `OrgTree Provenance Banner Official Strong`: rgb(94, 233, 181) trên rgb(34, 22, 21) $\rightarrow$ **11.56:1** (PASS)
14. `OrgTree Provenance Banner Pilot Strong`: rgb(255, 210, 48) trên rgb(34, 22, 21) $\rightarrow$ **12.16:1** (PASS)
15. `OrgTree Unit Name Text`: rgb(115, 181, 255) trên rgb(23, 47, 75) $\rightarrow$ **6.33:1** (PASS)
16. `Admin Table Header Text`: rgb(172, 189, 213) trên rgb(21, 37, 60) $\rightarrow$ **8.07:1** (PASS)
17. `Admin Table Cell Text`: rgb(231, 238, 248) trên rgb(17, 31, 51) $\rightarrow$ **14.19:1** (PASS)
18. `Detail Drawer Document Title`: rgb(16, 45, 92) trên rgb(255, 255, 255) $\rightarrow$ **13.53:1** (PASS)

### 4.3. Hình học Viewport & Cuộn nội bộ (320px & 390px):
- **Tại Viewport 320px:**
  - `docScrollWidth = 320`, `windowInnerWidth = 320` $\rightarrow$ `hasPageHorizontalOverflow: false` (PASS)
  - `tableWrapClientWidth = 294`, `tableWrapScrollWidth = 710` $\rightarrow$ `tableWrapHasInternalScroll: true` (PASS)
  - `dialogBounds = { left: 0, right: 320, width: 320, offsetWidth: 320 }` $\rightarrow$ `dialogFitsInViewport: true`, `dialogFitStatus: 'PASS'` (PASS)
  - `status: 'PASS'`
- **Tại Viewport 390px:**
  - `docScrollWidth = 390`, `windowInnerWidth = 390` $\rightarrow$ `hasPageHorizontalOverflow: false` (PASS)
  - `tableWrapClientWidth = 364`, `tableWrapScrollWidth = 710` $\rightarrow$ `tableWrapHasInternalScroll: true` (PASS)
  - `dialogBounds = { left: 0, right: 390, width: 390, offsetWidth: 390 }` $\rightarrow$ `dialogFitsInViewport: true`, `dialogFitStatus: 'PASS'` (PASS)
  - `status: 'PASS'`

---

## 5. BẢO TOÀN HỒI QUY VÀ ĐỐI CHIẾU MÃ HASH

### 5.1. Bảo toàn hồi quy chức năng và Typecheck
- **Fix07 Matrix (`validate-fix07-matrix.mjs`):** **8 kịch bản / 27 assertions PASS**, actual exit **0**.
- **Loading Probe (`verify-loading-probe.mjs`):** **19 assertions PASS**, actual exit **0**.
- **Documents Lifecycle Probe (`verify-documents-lifecycle.mjs`):** **28 assertions PASS**, actual exit **0**.
- **TypeScript Typecheck:** `npx tsc --noEmit --incremental false` $\rightarrow$ **exit 0** (0 lỗi type).

### 5.2. Danh mục Hash SHA-256 các Tệp Nguồn và Bằng chứng

| Đường dẫn tệp tin | SHA-256 Hash | Trạng thái đối chiếu |
| :--- | :--- | :--- |
| `src/components/documents/documents-workspace.tsx` | `C122DAE42DCBE84E02982AE72A4E9A016B2340F2E192F45BB62D5560F0CFA39D` | **Khớp 100% Report03/Verdict03** |
| `src/components/knowledge-workspace.tsx` | `18D71255D52DC237F05E20D2787066E050F8D25AB96B877CAEB77C925FC3D332` | **Khớp 100% Report03/Verdict03** |
| `src/components/admin/org-tree-view.tsx` | `E27A51A177CD13BF8CB80FCDC58125F5DCA003BE431CF38439D383C1468948E9` | **Khớp 100% Report03/Verdict03** |
| `src/app/globals.css` | `DF6A98B8719BAAA2BE55FF5B6AEE7D46519D04D3F3DA8043AFEB75AF66985C28` | **Khớp 100% Report03/Verdict03** |
| `work/phase7/package05-gemini-fix03/browser-scoped-measurements.mjs` | `DD78764E3A8566FD6EAFD23A5D22FF4E8BE038BA02EFEFE92CE4A6210455F9A3` | File runner hoàn thiện |
| `work/phase7/package05-gemini-fix03/safe-run.mjs` | `D0A77A00404FD4B8BB948F6700D012B5AD1DC812309567ABED40A8AFF1D086C9` | Harness cô lập tiến trình |
| `work/phase7/package05-gemini-fix03/run-all-seams.mjs` | `6A08513282F3B77361134269B9E89A781B5A655C61237DBC144DD0A770B31E6E` | Script kiểm chứng 8 seams |
| `work/phase7/package05-gemini-fix03/verify-loading-probe.mjs` | `678CE864CBDED4C5627CACF274FEAC4EDF50F856E5F66202B5B78B95E4BD8484` | Khớp 100% Report03 |
| `work/phase7/package05-gemini-fix03/verify-documents-lifecycle.mjs` | `61546D97673C29CCD2D144E5C9CCEFCB61A28A1EEB11CAD9AA2F9A0F17A67669` | Khớp 100% Report03 |
| `work/phase7/package05-gemini-fix03/validate-fix07-matrix.mjs` | `A74E9C79F1EC740113B4F4CDE1554B8665B25AA5CB6F3596A2C992A39930E901` | Khớp 100% Report03 |

*(Toàn bộ các tệp trên và toàn bộ thư mục `browser/` chứa log stdout, stderr, exit.json của từng seam đã được sao chép nguyên vẹn sang `docs/reviews/evidence/phase7-package05-fix03/`).*

---

## 6. KẾT LUẬN VÀ BÀN GIAO

1. **Hoàn thành triệt để phạm vi Fix03:**
   - Hai lỗ hổng duy nhất được Codex nêu trong Verdict 03 đối với failure aggregation của browser runner đã được giải quyết trọn vẹn:
     - Lỗi runtime trình duyệt (`pageerror`, `console.error`) được thu thập đầy đủ trước khi thực thi script, ghi nhận vào telemetry và buộc runner trả về `exit 1` nếu có lỗi.
     - Kiểm tra dialog fit và missing dialog được tích hợp trực tiếp vào viewport status, failed counts và aggregate status.
   - Kiểm chứng 8 seams thực nghiệm trên cùng một runner implementation chứng minh tính toàn vẹn của cơ chế phát hiện lỗi.
2. **Không sửa đổi mã nguồn sản phẩm:** Toàn bộ 4 file nguồn sản phẩm giữ nguyên mã hash SHA-256 so với vòng review trước.
3. **Bảo toàn toàn diện:** Các kết quả đã đạt của P5-01, P5-02, Fix07, No-DB và synthetic boundary tiếp tục được bảo toàn 100%.
4. Kính chuyển Codex xem xét và ban hành `PHASE7_PACKAGE05_CODEX_VERDICT_04.md`.
