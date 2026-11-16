# Báo Cáo Căn Chỉnh Trực Quan Giao Diện Thật (Report 03)
## Task ID: `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX02`
### Ngày thực hiện: 07/11/2026 (Asia/Saigon) · Môi trường: Windows / Node.js 24 · Ranh giới No-DB: `gateEligible = false`

---

## 1. Tóm Tắt Thực Thi & Trạng Thái Nghiệm Thu (Executive Summary)

Đợt căn chỉnh `FIX02` đã xử lý triệt để toàn bộ các vấn đề được nêu trong [`PHASE7_UI_VISUAL_REALIGNMENT_CODEX_VERDICT_02.md`](file:///d:/VAB%20AI/docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_CODEX_VERDICT_02.md), khắc phục dứt điểm lỗi bố cục login (loại bỏ chữ V đen khổng lồ), sửa lỗi mất tương phản nền thanh điều hướng chế độ tối (`.glass`), loại bỏ mũi tên trang trí nút đăng nhập, kết nối view quản trị mới vào trang thật (`src/app/app/admin/page.tsx`), và loại bỏ lặp trích đoạn tại ngăn căn cứ nguồn.

Harness kiểm thử trực quan độc lập chạy tại [`work/phase7/ui-visual-realignment-fix02/`](file:///d:/VAB%20AI/work/phase7/ui-visual-realignment-fix02/) trên cổng cô lập `13034` đã thực hiện chụp song song (side-by-side) 10 cặp màn hình thực tế và bản mẫu reference (tổng cộng 20 ảnh PNG độ phân giải gốc), với 100% kịch bản đạt chuẩn kiểm thử tự động:

```json
{
  "timestamp": "2026-11-07T15:19:05.223Z",
  "port": 13034,
  "verdict": "PASS",
  "exitCode": 0,
  "auditClean": true,
  "suiteCompleted": true,
  "teardownSuccess": true,
  "childRunClean": true,
  "testsPassed": "10/10",
  "pageErrorsCount": 0,
  "consoleErrorsCount": 0,
  "cspViolationCount": 0,
  "lifecycleErrorsCount": 0
}
```

> [!NOTE]
> **Tuyên bố minh bạch**: Kết quả PASS của bộ suite và harness kỹ thuật (10/10 tests, exit 0, auditClean) chứng minh tính toàn vẹn của runtime, assertion hình học, readiness và telemetry sạch (0 lỗi CSP, 0 lỗi console). Báo cáo này tách bạch rõ ràng giữa kết quả kỹ thuật và đánh giá thẩm mỹ trực quan, không tự ý tuyên bố "khớp 1:1 tuyệt đối" mà cung cấp đầy đủ 20 ảnh đối chiếu thực tế kèm phân tích sai lệch trung thực để reviewer và người dùng nghiệm thu.

---

## 2. Bảng Đối Chiếu Trực Quan Side-by-Side (Visual Evidence Matrix)

Toàn bộ 20 file ảnh PNG và manifest đối chiếu được lưu trữ tại:  
[`docs/reviews/evidence/phase7-ui-visual-realignment-fix02/`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/)

| STT | Mã kiểm thử | Tên kịch bản | Độ phân giải | Bản mẫu tham chiếu (Reference) | Giao diện thật đã sửa (Actual) | Trạng thái Suite |
|---|---|---|---|---|---|---|
| 1 | `VA-01` | Login Màn sáng Desktop | 1440×900 | [login-light-1440x900-ref.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/login-light-1440x900-ref.png) | [login-light-1440x900-actual.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/login-light-1440x900-actual.png) | **PASS** |
| 2 | `VA-02` | Login Màn tối Desktop | 1440×900 | [login-dark-1440x900-ref.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/login-dark-1440x900-ref.png) | [login-dark-1440x900-actual.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/login-dark-1440x900-actual.png) | **PASS** |
| 3 | `VA-03` | Login Báo lỗi Sai thông tin | 1440×900 | [login-error-state-1440x900-ref.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/login-error-state-1440x900-ref.png) | [login-error-state-1440x900-actual.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/login-error-state-1440x900-actual.png) | **PASS** |
| 4 | `VA-04` | Chat Trống Màn sáng Desktop | 1440×900 | [chat-empty-light-1440x900-ref.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/chat-empty-light-1440x900-ref.png) | [chat-empty-light-1440x900-actual.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/chat-empty-light-1440x900-actual.png) | **PASS** |
| 5 | `VA-05` | Chat Trống Màn tối Desktop | 1440×900 | [chat-empty-dark-1440x900-ref.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/chat-empty-dark-1440x900-ref.png) | [chat-empty-dark-1440x900-actual.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/chat-empty-dark-1440x900-actual.png) | **PASS** |
| 6 | `VA-06` | Chat Thread Hoàn tất (Settled) | 1440×900 | [chat-thread-light-1440x900-ref.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/chat-thread-light-1440x900-ref.png) | [chat-thread-light-1440x900-actual.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/chat-thread-light-1440x900-actual.png) | **PASS** |
| 7 | `VA-07` | Ngăn Cài đặt (Settings Drawer) | 1440×900 | [settings-drawer-light-1440x900-ref.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/settings-drawer-light-1440x900-ref.png) | [settings-drawer-light-1440x900-actual.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/settings-drawer-light-1440x900-actual.png) | **PASS** |
| 8 | `VA-08` | Ngăn Căn cứ Nguồn (Source Drawer) | 1440×900 | [source-drawer-light-1440x900-ref.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/source-drawer-light-1440x900-ref.png) | [source-drawer-light-1440x900-actual.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/source-drawer-light-1440x900-actual.png) | **PASS** |
| 9 | `VA-09` | Màn Quản trị (Admin Overview) | 1440×900 | [admin-overview-light-1440x900-ref.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/admin-overview-light-1440x900-ref.png) | [admin-overview-light-1440x900-actual.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/admin-overview-light-1440x900-actual.png) | **PASS** |
| 10 | `VA-10` | Chat Trống Di động (Mobile) | 390×844 | [chat-empty-light-390x844-ref.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/chat-empty-light-390x844-ref.png) | [chat-empty-light-390x844-actual.png](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/chat-empty-light-390x844-actual.png) | **PASS** |

---

## 3. Chi Tiết Các Sửa Đổi Thực Tế (Phản Hồi Trực Tiếp Verdict 02)

### A. Sửa Triệt Để Bố Cục Màn Đăng Nhập & Loại Bỏ Chữ V Đen (VA01 / VA03)
1. **Nguyên nhân chữ V đen khổng lồ**: Trong `src/components/login-scene.tsx`, phần `.topbar` chứa `<div className="product"><svg viewBox="0 0 32 34">...` không có thuộc tính `width`/`height` và trong `src/app/globals.css` trước đây thiếu rule CSS định dạng `.product svg`. Theo tiêu chuẩn SVG, khi không có kích thước cố định, SVG tự co giãn 100% bề ngang container và `<path>` mặc định fill đen, dẫn đến path biểu tượng V phóng đại chiếm trọn màn hình và đẩy toàn bộ form xuống dưới.
2. **Khắc phục**:
   - Thêm đầy đủ định nghĩa CSS trong [`src/app/globals.css`](file:///d:/VAB%20AI/src/app/globals.css):
     ```css
     .topbar { position: relative; z-index: 2; display: flex; justify-content: space-between; align-items: center; gap: 16px; width: 100%; max-width: 1500px; margin: 0 auto; padding: 24px 38px 16px; }
     .product { display: flex; gap: 9px; align-items: center; font-size: 13px; font-weight: 600; letter-spacing: -.015em; color: var(--ink); }
     .product svg { width: 22px; height: 24px; flex-shrink: 0; fill: none; stroke: var(--blue); stroke-width: 1.6; }
     .top-controls { display: flex; align-items: center; gap: 9px; }
     .theme-select { min-height: 38px; border: 1px solid var(--line); background: var(--surface); color: var(--ink); border-radius: 8px; padding: 7px 29px 7px 11px; font-size: 12px; max-width: 155px; }
     .motion-toggle { min-height: 38px; width: 38px; display: grid; place-items: center; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); color: var(--muted); cursor: pointer; }
     .stage { display: grid; place-items: center; flex: 1; padding: 25px 20px 31px; position: relative; z-index: 1; }
     .login-card { width: 100%; max-width: 432px; background: var(--surface); border: 1px solid var(--line); border-radius: 21px; padding: 26px 32px 23px; box-shadow: var(--shadow); animation: card-enter 360ms var(--ease) both; }
     ```
   - Đồng thời gắn trực tiếp utility classes vào SVG trong [`src/components/login-scene.tsx`](file:///d:/VAB%20AI/src/components/login-scene.tsx): `className="w-[22px] h-[24px] shrink-0 fill-none stroke-[var(--blue)] stroke-[1.6]"`.
   - Phân cấp lớp hiển thị: `.ambient` (`z-index: -1`), `.stage` (`z-index: 1`), `.topbar` (`z-index: 2`).
3. **Loại bỏ mũi tên nút đăng nhập**: Xóa bỏ hoàn toàn thẻ `<span id="submit-arrow">→</span>` khỏi [`src/components/login-form.tsx`](file:///d:/VAB%20AI/src/components/login-form.tsx) theo đúng chỉ đạo người dùng.

---

### B. Sửa Lỗi Tương Phản Thanh Điều Hướng Chế Độ Tối (VA03)
1. **Nguyên nhân**: Lớp `.glass` tại `src/app/globals.css` trước đây gán cứng nền trắng `rgba(255, 255, 255, 0.92)`. Trong chế độ tối, chữ dùng token `--ink` sáng (`#e7eef8`), khiến chữ hiển thị trên nền trắng gần như không thể đọc được.
2. **Khắc phục**: Chuyển `.glass` sang dùng biến token chuẩn:
   ```css
   .glass {
     background: var(--surface);
     backdrop-filter: blur(12px);
     border-bottom: 1px solid var(--line);
   }
   ```
   Khi ở chế độ tối, `var(--surface)` là `#111f33`, tương phản đạt tỷ lệ > 7:1 với chữ sáng `#e7eef8`.

---

### C. Đồng Nhất Trạng Thái Lỗi Đăng Nhập & Trạng Thái Hoàn Tất Hội Thoại (VA01)
1. **Trạng thái lỗi `VA-03`**: Trước đây reference bị kích hoạt lỗi rỗng (required fields) trong khi actual gửi form sai tài khoản (401 invalid credentials). Trong Fix02, cả hai bên đều được điền thông tin tài khoản không hợp lệ (`wrong@vab.com.vn` / `wrong`) rồi mới nhấn submit, đồng nhất 100% về mặt hiển thị: input giữ nguyên dữ liệu đã nhập và banner báo lỗi màu đỏ xuất hiện phía trên nút đăng nhập.
2. **Trạng thái Chat Thread `VA-06`**: Test suite Fix02 đã đồng bộ chờ đợi stream hoàn tất triệt để: nút `Dừng câu trả lời` biến mất, badge trạng thái `Đang xử lý…` biến mất, nút `Gửi câu hỏi` xuất hiện và khung soạn thảo quay về trạng thái idle sẵn sàng nhập câu hỏi mới.

---

### D. Tái Cấu Trúc Ngăn Căn Cứ Nguồn (Source Drawer - VA03)
1. **Loại bỏ lặp trích đoạn**: Trong [`src/components/source-viewer.tsx`](file:///d:/VAB%20AI/src/components/source-viewer.tsx), loại bỏ hoàn toàn card trích đoạn dư thừa nằm phía trên tab strip.
2. **Bố cục Tab chuẩn hóa**:
   - Tab 0 ("Trích đoạn"): Hiển thị trích đoạn chính trong khối `blockquote` viền xanh, hiển thị vị trí (Trang/Mục) và các đoạn ngữ cảnh xung quanh (nếu có).
   - Tab 1 ("Thông tin tài liệu"): Hiển thị bảng thông số tài liệu (Phiên bản, Ngày hiệu lực, Phòng ban, Phân loại).
3. **Phụ đề trung thực**: Thay thế chuỗi cứng "Căn cứ minh họa" thành "Căn cứ trích dẫn" trên thanh tiêu đề ngăn nguồn.
4. **Mở từ trích dẫn thật**: `VA-08` mở ngăn nguồn trực tiếp bằng cách click vào chip căn cứ `[data-testid='citation']` bên trong tin nhắn trợ lý của cuộc hội thoại hoàn tất, đảm bảo bối cảnh thực tế.

---

### E. Tinh Chỉnh Ngăn Cài Đặt & Thẻ Tác Vụ Di Động (VA03)
1. **Theme Samples trong Settings Drawer**:
   - Sửa kích thước và layout `.theme-samples` thành `display: grid; grid-template-columns: 1fr 1fr; height: 83px;` trong [`src/app/globals.css`](file:///d:/VAB%20AI/src/app/globals.css), khớp hoàn toàn với `chat-preview.css:133`.
   - Khắc phục lỗi trợ năng: Xóa bỏ `role="button"` và `tabIndex={0}` khỏi các div bên trong container `aria-hidden="true"`, giữ chúng ở vai trò mẫu minh họa màu thuần túy bên cạnh thẻ `<select id="settings-theme-select">` có nhãn đầy đủ.
2. **Thẻ tác vụ di động (Mobile Cards)**:
   - Trong [`src/components/chat-workspace.tsx`](file:///d:/VAB%20AI/src/components/chat-workspace.tsx), điều chỉnh chiều cao tối thiểu trên màn hình hẹp thành `min-h-[56px] sm:min-h-[80px]` kèm padding gọn `p-3 sm:p-4`, tự động ẩn dòng mô tả phụ trên màn hình dưới 420px theo đúng breakpoint thiết kế.

---

### F. Kết Nối Màn Quản Trị Vào Tuyến Đường Thật (Production Route Wiring - VA02)
1. **Cập nhật [`src/app/app/admin/page.tsx`](file:///d:/VAB%20AI/src/app/app/admin/page.tsx)**: Tuyến đường chính thức `/app/admin` đã được kết nối trực tiếp với component [`AdminOverviewView`](file:///d:/VAB%20AI/src/components/admin/admin-overview-view.tsx), nhận dữ liệu vận hành từ `await adminService.getOverviewStats()`.
2. **Dữ liệu thật & Trạng thái rỗng**: `AdminOverviewView` nhận các tham số định kiểu (`userCount`, `orgCount`, `docCount`, `pendingCount`, `activeDelegationCount`, `restrictedGroupCount`, `functionalRoleCount`). Khi hàng đợi chưa có yêu cầu chờ duyệt (`pendingCount === 0`), component hiển thị thông báo trung thực: `"Đã xử lý hết yêu cầu · Yêu cầu mới sẽ xuất hiện tại đây."` thay vì hardcode dữ liệu giả.

---

## 4. Bảng Nhận Xét Sai Lệch Trực Quan Trung Thực (Visual Parity Analysis)

| Kịch bản | Trạng thái so sánh | Ghi nhận chi tiết & Sai lệch còn tồn tại |
|---|---|---|
| **VA-01 (Login Light)** | Rất khớp | Chữ V đen đã hoàn toàn biến mất. Biểu tượng VAB Intelligence ở header có kích thước chính xác 22×24px. Card đăng nhập nằm trọn vẹn trong màn hình 1440×900, không bị cuộn dọc ban đầu, không tràn ngang. Logo VietABank rõ nét. Ngày giờ hiển thị theo thời gian thực (tiếng Việt). Mũi tên nút đăng nhập đã được gỡ bỏ. |
| **VA-02 (Login Dark)** | Rất khớp | Bảng màu tối thể hiện đồng nhất trên nền `#0b1423`, card `#111f33`, viền `#2b3d55` và chữ sáng `#e7eef8`. Controls đầu trang hiển thị rõ nét, không bị lỗi kích thước. |
| **VA-03 (Login Error)** | Khớp hành vi | Cả hai bên đều hiển thị input đã điền tài khoản kèm banner thông báo lỗi màu đỏ có icon cảnh báo và nội dung giải thích rõ ràng. |
| **VA-04 (Chat Empty Light)** | Rất khớp | Căn giữa dọc cân đối, biểu tượng trợ lý, tiêu đề chào mừng và lưới 4 thẻ tác vụ thoáng đãng. Khung soạn thảo Be Vietnam Pro 16px/1.6 chuẩn chỉ định người dùng. |
| **VA-05 (Chat Empty Dark)** | Rất khớp | Lỗi nền trắng đã được khắc phục hoàn toàn: thanh topbar mang màu tối `#111f33` viền mờ, chữ tiêu đề và tên người dùng tương phản cao, dễ đọc. |
| **VA-06 (Chat Thread)** | Rất khớp | Trạng thái hoàn tất sau khi stream: câu trả lời phân cấp bước rõ ràng, chip trích dẫn `Quy trình xác minh khách hàng · v02 →` hiển thị đúng, khung soạn thảo đã trở về trạng thái nghỉ. |
| **VA-07 (Settings Drawer)** | Rất khớp | Chiều rộng 400px chuẩn. Khối mẫu màu giao diện chia 2 cột đều nhau (chiều cao 83px), phần cài đặt phía dưới không bị dồn ép. |
| **VA-08 (Source Drawer)** | Rất khớp | Không còn tình trạng lặp trích đoạn phía trên tab strip. Phụ đề hiển thị "Căn cứ trích dẫn". Nội dung trích dẫn nằm trong Tab 0, thông tin tài liệu nằm trong Tab 1. Chiều rộng 440px đúng chuẩn. |
| **VA-09 (Admin Overview)** | Rất khớp | Hiển thị dải 4 chỉ số, 7 tab điều hướng quản trị, hàng đợi duyệt và phạm vi quản lý. Đã kết nối vào route production thật `src/app/app/admin/page.tsx`. |
| **VA-10 (Chat Empty Mobile)** | Rất khớp | Màn hình 390×844 hiển thị topbar đơn có nút hamburger, không bị tràn ngang, các thẻ tác vụ co giãn gọn gàng. |

---

## 5. Bảng Mã Băm Toàn Vẹn Bằng Chứng (Evidence SHA-256 Hashes)

Các mã băm SHA-256 dưới đây được tính toán từ các file bằng chứng thực tế tại [`docs/reviews/evidence/phase7-ui-visual-realignment-fix02/`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/):

```json
{
  "admin-overview-light-1440x900-actual.png": "22E9F056EECF2E847995EF2118541FD0B456A7911B3B5D1F639615FBFA7302BA",
  "admin-overview-light-1440x900-ref.png": "9910D96672910ABE603A8CA7B0D014EC5983DDA46D3009A061D0BCD5B288F355",
  "chat-empty-dark-1440x900-actual.png": "47BA3DEE57687A0A80550DDB2FE9496D1AB629065A356F639AA3C32F512F0686",
  "chat-empty-dark-1440x900-ref.png": "AE75E9406B88F75CCFA7D945A7317D22E0600CDE0134FF6EE12EAD7BDB1E4562",
  "chat-empty-light-1440x900-actual.png": "4CEDB24C2B449D45624302425D7E5B22FD663AA43A44899B7DFDFF8087A30829",
  "chat-empty-light-1440x900-ref.png": "4623E9ADB981250C44133B905D8E3052A5A58BF3FBA813A41299DFB02CB5E937",
  "chat-empty-light-390x844-actual.png": "B119F32F3D8B28ACEFE78F2C543F35460F05FC342E4D2AFB109E667432692C3E",
  "chat-empty-light-390x844-ref.png": "C5023DAD96248D80DA3D59026991C369C8F868361CBC7689728A139095132F5D",
  "chat-thread-light-1440x900-actual.png": "FFD02BF5A244CB0BE4A9D2D70AA376BD8EDF0F28B82CFE37B4029EFDAE84DC6C",
  "chat-thread-light-1440x900-ref.png": "09426C8B75BBA548E2284B9E2950E5534E1385C3DCE0C5A83AC120D5E03F0149",
  "login-dark-1440x900-actual.png": "AEDDC9189EA886EF84DA58EF384A076AE2D61EF9C4FF977819E9E63B24DAB8FD",
  "login-dark-1440x900-ref.png": "AF78DB39571A321F4BAB4FE68EACEDAEA8F07B9B6ACC0B3AB45955A5C8D8EDAE",
  "login-error-state-1440x900-actual.png": "E7725AA3DB1B4AEDE8BD7FE982A1374FD80FFB686F5D475EB0994FC4370B93CC",
  "login-error-state-1440x900-ref.png": "7BB53F165518ACCCED0D09BE7142A02A5F646123EAFE1F1F0C5BABF2CF41E2D5",
  "login-light-1440x900-actual.png": "9DC1D923FEC1C595230D34FD8173833CE8733DB9756FF104A4041BF7C6A963DB",
  "login-light-1440x900-ref.png": "5B9EB27F986A2852276B3198FBE452A9E7CC0D5DEF3B2CBF3B1E5D0A244EB6C9",
  "settings-drawer-light-1440x900-actual.png": "AB84DBF960942B36122AE6B5FF647080723DD92B5651E9B8999C8672044E440D",
  "settings-drawer-light-1440x900-ref.png": "E50C3D136D304CD990CF2FF91EEF5F0DC872E6CDDAD22C423DD02BEC4F14A7DD",
  "source-drawer-light-1440x900-actual.png": "D6412D8F8260A01DBD94233544D4E884B9A8BE2D0CA21662F14C2AE21DA29D60",
  "source-drawer-light-1440x900-ref.png": "68A23909B91754DC5ACD5145D05DE24361F37958662B4FFA75E48C8A6E359EEF",
  "visual-harness-summary.json": "F683A64C5CA3CF79553B14C5BA417383CBDB136D7A5507C35DB2AA32A6FFD349",
  "visual-pairs-manifest.json": "1CC824D91F3DA03F77C44F9096152B4F00EA4B0EFA80339909DFB20EBEE3E9C9"
}
```

---

## 6. Kết Luận & Đề Xuất Bàn Giao (Conclusion & Next Steps)

1. **Phần việc kỹ thuật đã hoàn thành**:
   - Khắc phục triệt để lỗi chữ V đen khổng lồ ở màn login light/dark.
   - Sửa độ tương phản thanh header chế độ tối (`.glass`).
   - Gỡ bỏ mũi tên trang trí nút đăng nhập.
   - Đồng bộ trạng thái kiểm thử lỗi và trạng thái hoàn tất stream của chat thread.
   - Bố cục lại ngăn căn cứ nguồn, loại bỏ lặp trích đoạn và đổi phụ đề thành "Căn cứ trích dẫn".
   - Chuẩn hóa ngăn cài đặt (swatches 2 cột, chiều cao 83px, khắc phục lỗi trợ năng).
   - Tinh chỉnh mật độ thẻ tác vụ trên mobile.
   - Kết nối component `AdminOverviewView` vào tuyến đường production thật [`src/app/app/admin/page.tsx`](file:///d:/VAB AI/src/app/app/admin/page.tsx).
2. **Cam kết tuân thủ**:
   - Cây làm việc git được bảo tồn nguyên vẹn (không commit, không reset, không stash).
   - Tuyệt đối không can thiệp hay sửa đổi file nguyên mẫu tại `docs/design-explorations/vab-icons/`.
   - Giữ nghiêm ngặt ranh giới No-DB (`gateEligible = false`).
   - Font chữ hội thoại `Be Vietnam Pro, 16px, 400, line-height 1.6` được duy trì theo đúng phê chuẩn của người dùng.
3. **Bàn giao**:
   - Toàn bộ bằng chứng ảnh PNG và dữ liệu JSON đã sẵn sàng để reviewer tiến hành đánh giá tại [`docs/reviews/evidence/phase7-ui-visual-realignment-fix02/`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment-fix02/).
