# Báo cáo Kiểm chứng Toàn diện Gói 6 — Lượt 1 / Fix02 (Report 03)

**Dự án:** VAB AI — Trợ lý Thông minh & Phân quyền Quản trị  
**Ngày thực hiện:** 10/11/2026 (Asia/Saigon)  
**Phạm vi:** UI/No-DB Synthetic Verification & Contract Alignment (Fix02 theo Codex Verdict 02)  
**Mã nguồn kiểm tra:** `D:\VAB AI`  
**Thư mục làm việc:** `work/phase7/package06-gemini-fix02/`  
**Thư mục bằng chứng đối soát:** `docs/reviews/evidence/phase7-package06-verification03/`

---

## I. Tuyên bố Toàn vẹn & Cam kết Phạm vi

1. **Bảo toàn tuyệt đối 252/252 tệp mã nguồn sản phẩm (`src/`):**
   * Đối soát trực tiếp với `snapshot-before.json` từ Reviewer 02 xác nhận: **0 tệp mã nguồn trong `src/` bị thay đổi (0 bytes altered, 100% hash SHA-256 trùng khớp)**.
   * Toàn bộ chỉnh sửa ở lượt Fix02 này chỉ nằm trong phạm vi harness kiểm thử, bộ dữ liệu fixture, script runner, kịch bản demo và các bằng chứng độc lập.
2. **Các mốc nghiệm thu trước tiếp tục giữ trạng thái CLOSED:**
   * **Gói 5 (P5-01, P5-02, P5-03):** Giữ nguyên trạng thái **CLOSED** theo Verdict 04.
   * **Visual Fix07 (R07-01, R07-02) & F06:** Giữ nguyên trạng thái **CLOSED** theo Verdict 08.
   * Không tự ý mở lại visual realignment, không tạo Fix08, không sửa đổi style sản phẩm để ép pass tiêu chí.
3. **Giới hạn No-DB / Synthetic Boundary:**
   * Không kết nối cơ sở dữ liệu thật (cổng 5432 / 15432), không nạp thông tin đăng nhập hoặc biến môi trường thật.
   * Không chạy lệnh di chuyển schema (`migrate`), không seed dữ liệu thật, không cài đặt dependency mới.
   * Không mở rộng sang Phase 8 / Authenticated Integration / Gate trước khi có quyết định chính thức.

---

## II. Chi tiết Xử lý Từng Finding theo Codex Verdict 02

### 1. P6-01: Tải Trang Nguồn Thật & Chuẩn hóa Hợp đồng Schema / Fixture

| Vấn đề Codex Verdict 02 chỉ ra | Giải pháp triển khai tại Fix02 | Bằng chứng thực tế |
| :--- | :--- | :--- |
| **SettingsPage và AuditPlaceholder là bản viết tay (surrogate)**, không render từ `src/app/app/settings/page.tsx` và `src/app/app/audit/page.tsx`. Fixture Settings thiếu 2 ô thông tin; Audit thiếu EmptyState. | Đã loại bỏ hoàn toàn mã viết tay. Runner tải và thực thi trực tiếp hai async server page thật: `RealSettingsPage()` và `RealAuditPage()`. Tại biên kiểm thử, mock hẹp `requireUser()` trả về nhân sự synthetic (An Nguyễn) và `requirePermission()` trả về `true` mà không đụng chạm mã nguồn sản phẩm. | `full-verification-runner.mjs:735-790`, ảnh `settings-*.png` có đủ 4 ô nhân sự + Phiên làm việc; ảnh `audit-*.png` có EmptyState "Chưa tải dữ liệu kiểm toán". |
| **Response fixture không đúng contract:** Thiếu discriminator `kind` (`CHAT`/`GROUNDED`); trích dẫn sai field (`documentTitle`/`excerpt` thay vì `title`/`content` và thiếu các thuộc tính của `type Source`). | Đã cập nhật payload `/api/conversations/conv-fdi` chuẩn hóa 100% theo `assistantResponseSchema` (`kind: "GROUNDED"`, `mode: "INTERNAL_KNOWLEDGE"`, `presentation: "COMPACT"`, `groundingStatus: "STRONG"`). Mảng `sources` cung cấp đầy đủ 12 trường của `type Source` (`src/modules/rag/application/answer.ts`). | `verify-interactions-and-states.mjs` Check 1: `assistantResponseSchema.safeParse().success === true`, `sourceMissingFields.length === 0`. AST check độc lập PASS. |
| **Phân loại tài liệu `review-doc` không nhất quán:** Citation nói `INTERNAL` nhưng detail nói `RESTRICTED`. | Đã chuẩn hóa phân loại của `review-doc` thành **`INTERNAL` 100%** trên toàn bộ các endpoint (`/api/sources/citations/cite-1`, `/api/documents/review-doc`, danh sách tài liệu, chính sách). Tài liệu hạn chế được tách riêng thành **`risk-doc` (`RESTRICTED`)**. | `full-verification-runner.mjs:150-250`, `verify-interactions-and-states.mjs` Check 1: `sameDocumentClassification: { citation: 'INTERNAL', detail: 'INTERNAL' }`. |
| **Fetch allowlist chỉ kiểm pathname:** Chưa kiểm `method` và `body`. Body fixture còn thêm `overflow-x: hidden;` ngoài `globals.css`. | `globalThis.fetch` hiện kiểm tra cặp `${method} ${pathname}` và phân tích body. Yêu cầu ngoài danh mục lập tức ném lỗi `STRICT_ALLOWLIST_REJECTED`. Đã loại bỏ hoàn toàn thuộc tính `overflow-x: hidden;` khỏi thẻ `<style>` của runner fixture. | `full-verification-runner.mjs:260-275, 1290-1305`. |

---

### 2. P6-03: Bảo vệ Runner Khỏi False-PASS & Chứng minh 5 Failure Witnesses

Reviewer 02 đã chỉ ra hai lỗ hổng bảo vệ trong runner cũ: (1) `missing-send` (xóa nút gửi ở chat thread nhưng runner vẫn pass) và (2) `duplicate-identities` (nhân bản bản ghi nhưng chỉ kiểm tra `.length` nên vẫn pass).

**Các cải tiến bảo vệ đã triển khai trên chính runner:**
1. **Kiểm tra Exact-Set & Multiplicity:**
   * So sánh tập danh tính thực thi (`executedIds`) với danh tính công bố trước (`EXPECTED_MANIFEST`): Bất kỳ danh tính nào bị thiếu, bị thừa, hoặc xuất hiện lặp lại (duplicate) đều lập tức kích hoạt `hasAnyFailure = true` và in log `[GUARD FAIL]`.
   * So sánh danh tính ảnh chụp (`screenshotIndex`) và tệp thực tế trên đĩa: Phát hiện trùng lặp tên tệp hoặc thiếu tệp ảnh.
2. **Kiểm tra Bắt buộc Nút Gửi (`Send Button Usability & Existence`):**
   * Đưa `'button.chat-send, button[aria-label="Gửi câu hỏi"]'` vào `requiredTargets` của tất cả các bề mặt chat (`chat-welcome`, `chat-thread`, `chat-composer-active`).
   * Trong hàm đánh giá browser: Cả `composer` và `sendBtn` bắt buộc phải tồn tại, hiển thị (`display !== 'none'`, `visibility !== 'hidden'`), nằm trọn trong viewport và thỏa mãn logic nghiệp vụ:
     * Ô nhập trống (`chat-welcome`, `chat-thread`) $\rightarrow$ nút gửi bị vô hiệu hóa (`disabled === true`).
     * Ô nhập có dữ liệu (`chat-composer-active`) $\rightarrow$ nút gửi được kích hoạt (`disabled === false`).
     * Thiếu hoặc sai lệch bất kỳ điều kiện nào $\rightarrow$ `composerPass = false` $\rightarrow$ Record FAIL $\rightarrow$ Aggregate FAIL $\rightarrow$ Exit 1.

**Bằng chứng Thực thi trên cùng Một Triển khai Runner (`safe-run.mjs`):**

| Kịch bản Thực thi | Tham số / Cơ chế Seam | Kết quả Đo lường | Trạng thái Tổng hợp | Exit Code Thực tế | Tệp Bằng chứng |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Control Run (Chính thức)** | Không seam, chạy toàn bộ ma trận | **104/104 PASS**, 0 runtime errors | **PASS** | **0** | `control.exit.json`, `control.stdout.log`, `control.stderr.log` |
| **Missing Send Button** | `--seam=missing-send` (xóa nút gửi trên chat) | **80 PASS / 24 FAIL** (toàn bộ 24 chat records fail) | **FAIL** | **1** | `missing-send.exit.json`, `missing-send.stdout.log`, `missing-send.stderr.log` |
| **Duplicate Identities** | `--seam=duplicate-identities` (nhân bản bản ghi 0 vào 1) | **5 Guard FAILs** (phát hiện duplicate ID, duplicate screenshot, missing expected ID) | **FAIL** | **1** | `duplicate-identities.exit.json`, `duplicate-identities.stdout.log`, `duplicate-identities.stderr.log` |
| **Missing Composer** | `--seam=missing-composer` (xóa textarea) | **80 PASS / 24 FAIL** (toàn bộ 24 chat records fail) | **FAIL** | **1** | `missing-composer.exit.json`, `missing-composer.stdout.log`, `missing-composer.stderr.log` |
| **Offscreen Composer** | `--seam=offscreen-composer` (đặt textarea `top: -2000px`) | **80 PASS / 24 FAIL** (toàn bộ 24 chat records fail) | **FAIL** | **1** | `offscreen-composer.exit.json`, `offscreen-composer.stdout.log`, `offscreen-composer.stderr.log` |
| **Empty Matrix** | `--seam=empty-matrix` (ma trận thực thi 0 phần tử) | **3 Guard FAILs** (Executed count 0 !== 104, thiếu 104 ảnh) | **FAIL** | **1** | `empty-matrix.exit.json`, `empty-matrix.stdout.log`, `empty-matrix.stderr.log` |

---

### 3. P6-02: Ma trận Phủ Toàn diện 23 Bề mặt & Bằng chứng Tương tác JSDOM Độc lập

* Không phình ma trận không kiểm soát: Thiết lập chính xác **23 nhóm bề mặt** (bao trùm 16 nhóm route inventory + AppShell + các modal/drawer overlays + trạng thái composer kích hoạt).
* Tổng cộng **104 bản ghi đo lường** và **104 tệp ảnh màn hình** (`.png`), phân bổ theo tiêu chí rủi ro:
  * 7 bề mặt có nguy cơ tràn màn hình / responsive cao (`login`, `chat-welcome`, `chat-thread`, `chat-composer-active`, `documents`, `admin-organization`, `admin-users`): Đo trên 4 viewports (1440×900, 1024×768, 390×844, 320×568) $\times$ 2 chủ đề (Sáng, Tối) = 56 bản ghi.
  * 16 bề mặt chuẩn còn lại: Đo trên 3 viewports (1440×900, 1024×768, 390×844) $\times$ 1 chủ đề (Sáng) = 48 bản ghi.
* **Bộ Kiểm chứng Tương tác JSDOM Độc lập (`verify-interactions-and-states.mjs`):**
  Thực thi 7 nhóm kiểm thử với **14/14 assertions PASS (exit 0)**:
  1. `assistantResponseSchema` accepted: PASS.
  2. `type Source` đầy đủ 12 trường nghiệp vụ: PASS.
  3. `review-doc` nhất quán phân loại `INTERNAL` ở mọi endpoint: PASS.
  4. `SettingsPage` tải và thực thi mã nguồn thật với H1 "Cài đặt" và đủ 4 thẻ nhân sự: PASS.
  5. `AuditPage` tải và thực thi mã nguồn thật với H1 "Nhật ký kiểm toán" và EmptyState: PASS.
  6. Nút gửi vô hiệu hóa khi ô nhập trống: PASS.
  7. Chọn thẻ tác vụ điền câu hỏi và kích hoạt nút gửi (`disabled: false`): PASS.
  8. Nhấp chip trích dẫn `.source-chip` mở ngăn `SourceViewer`: PASS.
  9. Nhấn phím `Escape` đóng `SourceViewer` và phục hồi tiêu điểm về `.source-chip`: PASS.
  10. AppShell chứa thẻ Skip-Link trợ năng trỏ đến `#main-content`: PASS.
  11. Nhấp `#topbar-account-btn` mở menu tài khoản: PASS.
  12. Nhấp mục "Cài đặt tài khoản" mở ngăn kéo `SettingsDrawer`: PASS.
  13. Nhấn phím `Escape` đóng `SettingsDrawer` và phục hồi tiêu điểm về `#topbar-account-btn`: PASS.
  14. Bảng ủy quyền và modal tạo ủy quyền bẫy tiêu điểm: PASS.

---

### 4. P6-04: Chuẩn hóa Kịch bản Demo (Draft 03) & Xóa bỏ Xác nhận Chưa Đo

Đã biên soạn và xuất bản [`docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_03.md`](file:///d:/VAB%20AI/docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_03.md) với các điều chỉnh chuẩn mực:

1. **Gắn nhãn trạng thái 4 mức minh bạch cho từng bước:** Phân biệt rõ giữa ảnh render viewport, tương tác JSDOM đã kiểm chứng, lời dẫn kịch bản demo và các bước phụ thuộc authenticated integration về sau.
2. **Sử dụng đúng mã Engine thực tế:**
   * Trong tình huống An kiểm tra quyền truy cập tài liệu `risk-doc` trên Permission Simulator, kết quả từ chối mang mã chính xác **`CLEARANCE_INSUFFICIENT`** (khớp với `src/modules/authorization/domain/engine-v2.ts:336` và `types.ts:289`). Không dùng mã sai hoặc kết quả tự bịa.
3. **Phân định rõ hiệu lực của Hồ sơ Ủy quyền (Delegation):**
   * Nêu rõ việc tạo ủy quyền là thiết lập hồ sơ dự thảo/tích hợp (`draft/integration`). Trong cơ chế kiểm soát truy cập, ủy quyền chỉ chuyển giao vai trò cụ thể từ người ủy quyền hợp lệ, không tự ý hủy bỏ clearance hay các quy tắc kiểm soát rủi ro.
4. **Hiệu chỉnh nguồn dẫn bằng chứng:**
   * Khôi phục tiêu điểm của trích dẫn chat dẫn chính xác sang `verify-interactions-and-states.mjs` Check 5 (không dùng probe Documents cho chat).
   * Luồng Account Menu $\rightarrow$ Settings Drawer dẫn sang Check 7.
5. **Loại bỏ xác nhận chưa đo:**
   * Đã loại bỏ hoàn toàn các nhắc đến MinIO, cookie session thật, và streaming SSE khỏi kịch bản.
   * Các tiêu chí độ tương phản màu sắc (contrast) và giảm chuyển động (reduced-motion) được ghi rõ `[NOT MEASURED TRONG RUN GÓI 6 / KẾ THỪA TỪ FIX07/GÓI 5 KHI NÊU RÕ]`, không giữ các câu văn khẳng định 18/18 contrast trong báo cáo Gói 6.

---

## III. Bảng Tổng hợp Kết quả Thực thi

| Tệp Kiểm thử / Bằng chứng | Mục đích / Đối tượng Kiểm chứng | Kết quả Đo lường | Mã thoát (Exit Code) |
| :--- | :--- | :--- | :--- |
| `full-verification-runner.mjs` (Control) | 23 bề mặt, 104 bản ghi layout/targets/font | **104/104 PASS**, 0 runtime errors | **0** |
| `full-verification-runner.mjs` (`--seam=missing-send`) | Kiểm chứng bẫy phát hiện mất nút gửi | **80 PASS / 24 FAIL**, Aggregate FAIL | **1** |
| `full-verification-runner.mjs` (`--seam=duplicate-identities`) | Kiểm chứng bẫy phát hiện trùng lặp danh tính | **5 Guard FAILs**, Aggregate FAIL | **1** |
| `full-verification-runner.mjs` (`--seam=missing-composer`) | Kiểm chứng bẫy phát hiện thiếu composer | **80 PASS / 24 FAIL**, Aggregate FAIL | **1** |
| `full-verification-runner.mjs` (`--seam=offscreen-composer`) | Kiểm chứng bẫy phát hiện composer ngoài màn hình | **80 PASS / 24 FAIL**, Aggregate FAIL | **1** |
| `full-verification-runner.mjs` (`--seam=empty-matrix`) | Kiểm chứng bẫy phát hiện ma trận trống | **3 Guard FAILs**, Aggregate FAIL | **1** |
| `verify-interactions-and-states.mjs` | 7 nhóm tương tác JSDOM & hợp đồng Zod Schema | **14/14 checks PASS** | **0** |
| `validate-fix07-matrix.mjs` | Kế thừa Fix07: 8 kịch bản / 27 assertions | **8/8 cases, 27/27 assertions PASS** | **0** |
| `verify-loading-probe.mjs` | Kế thừa Gói 5 P5-01: Lifecycle Documents Detail | **19/19 checks PASS** | **0** |
| `verify-documents-lifecycle.mjs` | Kế thừa Gói 5 P5-01: Nested modal & Session Ownership | **28/28 checks PASS** | **0** |

---

## IV. Kết luận & Trạng thái Bàn giao

1. Toàn bộ 4 nội dung Finding tại Codex Verdict 02 (**P6-01, P6-02, P6-03, P6-04**) đã được khắc phục triệt để và chứng minh bằng dữ liệu thực thi thực tế.
2. Toàn bộ 544 tệp tài liệu, runner, log thực thi và 104 tệp ảnh màn hình đã được lưu trữ song song tại `work/phase7/package06-gemini-fix02/` và sao chép đối soát 100% byte-match tại `docs/reviews/evidence/phase7-package06-verification03/`.
3. Hồ sơ sẵn sàng để Codex Reviewer thẩm định Verdict 03.
