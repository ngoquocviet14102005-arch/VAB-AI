# Kịch bản Demo Tác vụ Nghiệp vụ VAB Intelligence — Bản thảo 03 (Draft 03)

**Dự án:** VAB AI — Trợ lý Thông minh & Phân quyền Quản trị  
**Ngày lập:** 10/11/2026  
**Phạm vi:** UI/No-DB Synthetic Verification & Authenticated Integration Blueprint  
**Bản ghi đối soát:** `work/phase7/package06-gemini-fix02/`, `docs/reviews/evidence/phase7-package06-verification03/`

---

## I. Nguyên tắc và Quy ước Gắn nhãn Trạng thái

Tất cả các bước và nội dung trong kịch bản demo đều được phân định rành mạch bằng 4 nhãn chuẩn mực:

1. `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]`: Bề mặt giao diện đã được render từ mã nguồn thật, biên dịch CSS qua Playwright Chromium headless, chụp ảnh màn hình và kiểm tra không vỡ layout / không tràn ngang (96/104 snapshots trên Desktop, Laptop, Mobile).
2. `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]`: Hành vi tương tác (mở dialog, bẫy focus, đóng bằng Escape, phục hồi tiêu điểm về trigger gốc, bật tắt nút gửi) đã được thực thi và xác nhận pass 100% bằng DOM assertions độc lập (`verify-interactions-and-states.mjs`).
3. `[CHỈ SOẠN KỊCH BẢN DEMO]`: Lời thoại trình diễn, kịch bản dẫn chuyện hoặc luồng nghiệp vụ giả lập nhằm minh họa cho người dùng; không coi đây là kết quả kiểm thử tự động độc lập.
4. `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]`: Các tác vụ liên quan đến cơ sở dữ liệu thật (PostgreSQL), cookie phiên làm việc (`iron-session`), cơ chế streaming token SSE hoặc giải pháp lưu trữ đối tượng khi triển khai môi trường tích hợp đầy đủ.

> [!NOTE]
> Toàn bộ dữ liệu về ngân hàng, tên quy trình, khách hàng FDI, quy chế rủi ro trong tài liệu này là **dữ liệu tổng hợp thử nghiệm (synthetic)** nhằm mục đích kiểm chứng kỹ thuật và giao diện, không phải thông tin hay quy định pháp lý chính thức của Ngân hàng TMCP Việt Á.

---

## II. Persona và Bộ Dữ liệu Thử nghiệm Nhất quán

* **Nhân sự thực hiện:** Chuyên viên Nguyễn Văn An (Mã: `u1`, Email: `vana@vietabank.com.vn`).
* **Đơn vị trực thuộc:** Hội sở chính VAB (`VAB_HQ`), Khối Khách hàng Doanh nghiệp (`KHDN`).
* **Mức độ bảo mật (Clearance):** `INTERNAL` (Nội bộ).
* **Tài liệu nghiệp vụ tiêu chuẩn:**
  * `review-doc`: "Quy trình Mở tài khoản Doanh nghiệp" (Mã: `review-doc`, Phân loại: `INTERNAL`, Loại: `SOP`, Phiên bản: `1.0`). Nhất quán phân loại `INTERNAL` ở tất cả các endpoint (Citation, Document Detail, Policy, Danh mục).
* **Tài liệu kiểm soát rủi ro hạn chế:**
  * `risk-doc`: "Quy chế Quản lý Rủi ro Tín dụng Đặc thù" (Mã: `risk-doc`, Phân loại: `RESTRICTED`, Loại: `POLICY`, Phiên bản: `1.0`). Yêu cầu clearance tối thiểu: `RESTRICTED`.

---

## III. Chi tiết Kịch bản Thực hiện

### Hành trình 1: Tra cứu Quy trình FDI, Kiểm tra Trích dẫn & Trình xem Nguồn dẫn

*Mục tiêu:* Thể hiện khả năng hỗ trợ chuyên viên tra cứu quy định nội bộ, đối chiếu căn cứ trích dẫn và tương tác an toàn trên giao diện hội thoại.

#### Bước 1.1: Đăng nhập & Tiếp cận Không gian Trợ lý AI
* **Thao tác:** Chuyên viên An truy cập hệ thống tại `/login`. Màn hình đăng nhập hiển thị trường nhập email, mật khẩu và nút đăng nhập.
* **Trạng thái:**
  * Giao diện: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`login-1440x900-light.png`, `login-320x568-light.png`).
  * Cơ chế xác thực: `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]` (Môi trường UI/No-DB nạp thẳng persona An vào Shell).

#### Bước 1.2: Màn hình Chào mừng & Soạn thảo Câu hỏi (Kích hoạt Nút gửi)
* **Thao tác:** An chuyển vào trang chủ `/app`. Hệ thống hiển thị khối chào mừng `#chat-welcome`, 4 thẻ gợi ý tác vụ (`.chat-task`) và ô soạn thảo câu hỏi.
* **Kiểm chứng:**
  * Khi ô nhập trống: Nút gửi `.chat-send` ở trạng thái vô hiệu hóa (`disabled: true`).
  * An chọn thẻ tác vụ "Tra cứu quy trình" hoặc nhập câu hỏi: Ô nhập nhận nội dung `"Quy trình mở tài khoản thanh toán cho doanh nghiệp FDI cần những hồ sơ gì?"`, nút gửi tự động chuyển sang kích hoạt (`disabled: false`, không còn thuộc tính `disabled`).
* **Trạng thái:**
  * `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`chat-welcome-*.png`, `chat-composer-active-*.png`).
  * `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 4: Test empty vs nonempty query).

#### Bước 1.3: Nhận Câu trả lời Căn cứ (Grounded Response) & Trích dẫn Nguồn
* **Thao tác:** Trợ lý AI phản hồi nội dung đã được đối chiếu nguồn nội bộ (`conv-fdi`), hiển thị huy hiệu "Đã đối chiếu nguồn nội bộ" và nút chip trích dẫn `Quy trình Mở tài khoản Doanh nghiệp` (`cite-1`).
* **Hợp đồng dữ liệu:** Nội dung phản hồi tuân thủ nghiêm ngặt cấu trúc `assistantResponseSchema` (với `kind: "GROUNDED"`, `groundingStatus: "STRONG"`, đầy đủ 12 trường của `type Source` gồm `documentId`, `title`, `version`, `content`, `classification: "INTERNAL"`, `effectiveAt`, `pageNumber`, `section`, `heading`).
* **Trạng thái:**
  * `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`chat-thread-1440x900-light.png`, `chat-thread-320x568-dark.png`).
  * `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 1: `assistantResponseSchema accepted`).

#### Bước 1.4: Mở Trình xem Nguồn dẫn (SourceViewer) & Khôi phục Tiêu điểm qua Phím Escape
* **Thao tác:** An nhấp vào chip nguồn dẫn `.source-chip`. Ngăn kéo `SourceViewer` trượt vào từ cạnh phải, hiển thị trích đoạn Mục 3.2 của Quy trình SOP và ngữ cảnh xung quanh. Sau khi tham khảo, An nhấn phím `Escape`. Ngăn kéo đóng lại ngay lập tức và tiêu điểm bàn phím được khôi phục chính xác về chip nguồn dẫn ban đầu.
* **Trạng thái:**
  * `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`source-viewer-1440x900-light.png`).
  * `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 5: Open drawer -> press Escape -> focus restores to `.source-chip`).

---

### Hành trình 2: Quản trị Phân quyền, Mô phỏng Quyền (Simulator) & Hồ sơ Ủy quyền (Delegation)

*Mục tiêu:* Kiểm tra nguyên tắc Least Privilege, cơ chế từ chối phân cấp và khả năng thiết lập ủy quyền công việc.

#### Bước 2.1: Mô phỏng Kiểm tra Quyền Truy cập (Quy trình 2 bước)
* **Thao tác:**
  * An truy cập `/app/admin/simulator`. Giao diện hiển thị form chọn Người dùng (`userOptions`) và Tài liệu (`documentOptions`).
  * An chọn đối tượng: Chuyên viên An (`u1`), chọn tài liệu `risk-doc` ("Quy chế Quản lý Rủi ro Tín dụng Đặc thù", phân loại `RESTRICTED`).
  * An nhấp nút "Kiểm tra truy cập": Hệ thống kích hoạt bộ máy đánh giá chính sách RBAC/ABAC Engine V2.
* **Kết quả đánh giá từ Engine:**
  * Kết quả trả về: **`DENY`**.
  * Mã lý do (Denial Code): **`CLEARANCE_INSUFFICIENT`** (Mã chuẩn tại `src/modules/authorization/domain/engine-v2.ts:336` và `types.ts:289`).
  * Vết đánh giá (Evaluation Trace): Bước 5 (Clearance Evaluation) xác định clearance của An (`INTERNAL`) không đạt mức tối thiểu theo chính sách (`RESTRICTED`).
* **Trạng thái:**
  * Giao diện trước khi submit: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`admin-simulator-1440x900-light.png`).
  * Logic Engine & Mã từ chối: `[CHỈ SOẠN KỊCH BẢN DEMO / MÃ ENGINE THỰC TẾ: CLEARANCE_INSUFFICIENT]`. (Đã có test suite engine độc lập `engine-v2.test.ts:336`).

#### Bước 2.2: Xem Bảng Ủy quyền & Mở Hộp thoại Tạo Ủy quyền Mới
* **Thao tác:**
  * An chuyển sang trang Quản trị Ủy quyền `/app/admin/delegations`. Bảng ủy quyền hiển thị danh sách các hồ sơ ủy quyền đang hoạt động.
  * An nhấp nút "Tạo ủy quyền": Hộp thoại modal thiết lập ủy quyền mới xuất hiện với tiêu đề "Thiết lập ủy quyền mới", tiêu điểm bàn phím chuyển vào trong modal.
  * An nhấn `Escape` (hoặc nút đóng): Hộp thoại đóng và tiêu điểm phục hồi về nút "Tạo ủy quyền".
* **Ghi chú về Hiệu lực Ủy quyền:** Việc tạo ủy quyền trên giao diện là thiết lập hồ sơ ủy quyền dạng dự thảo/tích hợp (`draft/integration`). Trong cơ chế kiểm soát truy cập, ủy quyền chỉ có hiệu lực chuyển giao vai trò cụ thể khi người ủy quyền có thẩm quyền hợp lệ và không tự động miễn trừ yêu cầu clearance hay nhóm kiểm soát rủi ro.
* **Trạng thái:**
  * Bảng ủy quyền: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`admin-delegations-1440x900-light.png`).
  * Modal tạo mới: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`admin-delegations-create-1440x900-light.png`).
  * Tương tác mở/đóng: `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (Modal lifecycle & escape handling).

---

### Hành trình 3: Khám phá Trợ năng Shell, Menu Tài khoản & Ngăn Cài đặt

*Mục tiêu:* Chứng minh tiêu chuẩn trợ năng (Accessibility), liên kết nhảy vùng (Skip-Link) và luồng cài đặt cá nhân.

#### Bước 3.1: Liên kết Chuyển nhanh đến Nội dung Chính (Skip-Link)
* **Thao tác:** Người dùng sử dụng bàn phím nhấn phím `Tab` ngay khi tải trang AppShell.
* **Kết quả:** Thẻ liên kết trợ năng `Chuyển đến nội dung chính` (`a[href="#main-content"]`) xuất hiện ở góc trên bên trái, cho phép bỏ qua thanh điều hướng để nhảy thẳng vào `<main id="main-content">`.
* **Trạng thái:** `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 6).

#### Bước 3.2: Mở Menu Tài khoản & Điều hướng đến Cài đặt
* **Thao tác:**
  * An nhấp vào nút tài khoản tại thanh trên `#topbar-account-btn`. Menu thả xuống `AccountMenu` hiển thị thông tin chức danh và các tùy chọn.
  * An nhấp "Cài đặt tài khoản": Ngăn kéo `SettingsDrawer` trượt ra, cho phép tùy chỉnh chủ đề (Sáng/Tối) và xem phiên làm việc an toàn.
  * An nhấn `Escape`: `SettingsDrawer` đóng lại, tiêu điểm phục hồi về `#topbar-account-btn`.
* **Trạng thái:**
  * Bề mặt drawer: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`settings-drawer-1440x900-light.png`).
  * Luồng tương tác menu -> drawer -> escape: `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 7).
  * Trang cài đặt nguồn thật: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`settings-1440x900-light.png`, render từ `src/app/app/settings/page.tsx`).

---

## IV. Bảng Tổng hợp Bằng chứng Đối soát

| Hạng mục / Bề mặt | Tệp Nguồn Sản phẩm (`src/`) | Phương pháp Kiểm chứng | Tệp Bằng chứng Đối soát | Kết quả |
| :--- | :--- | :--- | :--- | :--- |
| **Đăng nhập (`/login`)** | `src/app/login/page.tsx`, `src/components/login-scene.tsx` | Playwright Multi-viewport | `login-*.png` (8 ảnh) | PASS (exit 0) |
| **Trợ lý AI — Chào mừng** | `src/components/chat-workspace.tsx` | Playwright Multi-viewport | `chat-welcome-*.png` (8 ảnh) | PASS (exit 0) |
| **Trợ lý AI — Soạn thảo kích hoạt** | `src/components/chat-workspace.tsx` | Playwright Multi-viewport | `chat-composer-active-*.png` (8 ảnh) | PASS (exit 0) |
| **Trợ lý AI — Hội thoại & Trích dẫn** | `src/components/chat-workspace.tsx`, `src/components/assistant-response.tsx` | Playwright Multi-viewport & Zod Schema | `chat-thread-*.png` (8 ảnh), `interaction.stdout.log` | PASS (exit 0) |
| **Trình xem Nguồn dẫn (SourceViewer)** | `src/components/source-viewer.tsx` | Playwright Snapshot & JSDOM Focus | `source-viewer-*.png` (3 ảnh), `interaction-summary.json` | PASS (exit 0) |
| **Kho Tài liệu (`/app/documents`)** | `src/components/documents/documents-workspace.tsx` | Playwright Multi-viewport | `documents-*.png` (8 ảnh) | PASS (exit 0) |
| **Tài liệu — Modal Tải lên** | `src/components/documents/documents-workspace.tsx` | Playwright Multi-viewport | `documents-intake-*.png` (3 ảnh) | PASS (exit 0) |
| **Tài liệu — Ngăn Chi tiết** | `src/components/documents/documents-workspace.tsx` | Playwright Multi-viewport | `documents-detail-*.png` (3 ảnh) | PASS (exit 0) |
| **Cài đặt Tài khoản (`/app/settings`)** | `src/app/app/settings/page.tsx` (Real Page) | Playwright Multi-viewport | `settings-*.png` (3 ảnh) | PASS (exit 0) |
| **Nhật ký Kiểm toán (`/app/audit`)** | `src/app/app/audit/page.tsx` (Real Page) | Playwright Multi-viewport | `audit-*.png` (3 ảnh) | PASS (exit 0) |
| **Mô phỏng Quyền (`/app/admin/simulator`)**| `src/components/admin/permission-simulator-view.tsx` | Playwright Multi-viewport | `admin-simulator-*.png` (3 ảnh) | PASS (exit 0) |
| **Quản trị Ủy quyền (`/app/admin/delegations`)**| `src/components/admin/delegations-view.tsx` | Playwright Multi-viewport | `admin-delegations-*.png` (3 ảnh) | PASS (exit 0) |
| **Ủy quyền — Modal Tạo mới** | `src/components/admin/delegations-view.tsx` | Playwright Multi-viewport | `admin-delegations-create-*.png` (3 ảnh)| PASS (exit 0) |
| **Độ tương phản màu sắc (Contrast)** | Toàn bộ giao diện | Đo lường chuyên biệt (Fix07 / Gói 5) | `PHASE7_PACKAGE05_CODEX_VERDICT_04.md` | `[NOT MEASURED TRONG RUN GÓI 6 / KẾ THỪA FIX07]` |
| **Bảo toàn Mã nguồn Sản phẩm** | 252 tệp trong `src/` | Hash SHA-256 so sánh tuyệt đối | `snapshot-before.json` | 100% Khớp, 0 tệp đổi |
