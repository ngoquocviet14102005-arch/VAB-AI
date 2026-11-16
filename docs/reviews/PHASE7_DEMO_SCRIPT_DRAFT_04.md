# Kịch bản Demo Tác vụ Nghiệp vụ VAB Intelligence — Bản thảo 04 (Draft 04)

**Dự án:** VAB AI — Trợ lý Thông minh & Phân quyền Quản trị  
**Ngày lập:** 10/11/2026  
**Phạm vi:** UI/No-DB Synthetic Verification & Authenticated Integration Blueprint  
**Bản ghi đối soát:** `work/phase7/package06-gemini-fix03/`, `docs/reviews/evidence/phase7-package06-verification04/`

---

## I. Nguyên tắc và Quy ước Gắn nhãn Trạng thái

Tất cả các bước và nội dung trong kịch bản demo đều được phân định rành mạch bằng 4 nhãn chuẩn mực:

1. `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]`: Bề mặt giao diện đã được render từ mã nguồn thật, biên dịch CSS Tailwind v4 qua Playwright Chromium headless, chụp ảnh màn hình và kiểm tra không vỡ layout / không tràn ngang (104 snapshots trên Desktop, Laptop, Mobile).
2. `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]`: Hành vi tương tác (mở drawer, bẫy focus, đóng bằng Escape, phục hồi tiêu điểm về trigger gốc, bật tắt nút gửi, toggle bộ lọc phòng ban) đã được thực thi và xác nhận pass 100% bằng DOM assertions độc lập (`verify-interactions-and-states.mjs`).
3. `[KIỂM CHỨNG MARKUP & TỒN TẠI TARGET DUY NHẤT]`: Kiểm tra cấu trúc HTML hợp chuẩn trợ năng trong DOM thật, xác nhận phần tử liên kết và duy nhất một target tương ứng (ví dụ: Skip-Link trỏ tới duy nhất một `<main id="main-content">`).
4. `[CHỈ SOẠN KỊCH BẢN DEMO / BẢN THẢO QUY TRÌNH]`: Lời thoại trình diễn, kịch bản dẫn chuyện hoặc luồng nghiệp vụ giả lập nhằm minh họa cho người dùng; không suy diễn thành kết quả kiểm thử tự động độc lập nếu chưa có bộ test tương ứng.
5. `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]`: Các tác vụ liên quan đến cơ sở dữ liệu thật (PostgreSQL), cookie phiên làm việc nội bộ (`readSessionToken`), cơ chế streaming phản hồi hội thoại (`application/x-ndjson`) hoặc dịch vụ lưu trữ đối tượng khi triển khai môi trường tích hợp hoàn chỉnh.

> [!NOTE]
> Toàn bộ dữ liệu về ngân hàng, tên quy trình, khách hàng FDI, quy chế rủi ro trong tài liệu này là **dữ liệu tổng hợp thử nghiệm (synthetic)** nhằm mục đích kiểm chứng kỹ thuật và giao diện, không phải thông tin hay quy định pháp lý chính thức của Ngân hàng TMCP Việt Á.

---

## II. Phân định Vai trò (Actor Persona) & Dữ liệu Thử nghiệm Nhất quán

Nhằm đảm bảo tính chuẩn xác về quyền hạn và ranh giới bảo mật, kịch bản phân định rõ hai chủ thể:

1. **Người vận hành hành trình chuyên viên (Operator):** Chuyên viên Nguyễn Văn An (Mã: `u1`, Email: `vana@vietabank.com.vn`), thuộc Khối Khách hàng Doanh nghiệp (`KHDN`), Clearance `INTERNAL`, vai trò `EMPLOYEE`.
2. **Người vận hành hành trình quản trị (Admin Operator):** Quản trị viên hệ thống có quyền `admin:access` (được cấp quyền xem tổng quan tổ chức, quản trị tài khoản, chính sách và công cụ mô phỏng).
3. **Đối tượng được đánh giá trong Mô phỏng (Simulation Subject):** Chuyên viên Nguyễn Văn An (`u1`), được chọn làm đối tượng thụ hưởng để kiểm tra thẩm quyền truy cập đối với các cấp độ tài liệu khác nhau.
4. **Bộ tài liệu thử nghiệm nhất quán:**
   * `review-doc`: "Quy trình Mở tài khoản Doanh nghiệp" (Mã: `review-doc`, Phân loại: `INTERNAL`, Loại: `SOP`, Phiên bản: `1.0`). Nhất quán phân loại `INTERNAL` ở tất cả các endpoint (Citation, Document Detail, Policy, Danh mục).
   * `risk-doc`: "Sổ tay Quản trị Rủi ro Tín dụng & Phê duyệt Đặc biệt" (Mã: `risk-doc`, Phân loại: `RESTRICTED`, Loại: `MANUAL`, Phiên bản: `1.0`). Yêu cầu clearance tối thiểu: `RESTRICTED`.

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
  * Nhấp thẻ tác vụ mẫu: Thẻ gợi ý tác vụ (thẻ đầu tiên về quy trình xác minh) điền nội dung câu hỏi mẫu vào ô soạn thảo, nút gửi chuyển sang kích hoạt (`disabled: false`).
  * Nhập câu hỏi FDI: An có thể nhập câu hỏi cụ thể `"Quy trình mở tài khoản thanh toán cho doanh nghiệp FDI cần những hồ sơ gì?"` vào ô soạn thảo để yêu cầu trợ lý phản hồi chuyên sâu.
* **Trạng thái:**
  * `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`chat-welcome-*.png`, `chat-composer-active-*.png`).
  * `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 4: Test empty vs nonempty query, send button enabled state).

#### Bước 1.3: Nhận Câu trả lời Căn cứ (Grounded Response) & Trích dẫn Nguồn
* **Thao tác:** Trợ lý AI phản hồi nội dung đã được đối chiếu nguồn nội bộ (`conv-fdi`), hiển thị huy hiệu "Đã đối chiếu nguồn nội bộ" và nút chip trích dẫn `Quy trình Mở tài khoản Doanh nghiệp` (`cite-1`).
* **Hợp đồng dữ liệu:** Nội dung phản hồi tuân thủ nghiêm ngặt cấu trúc `assistantResponseSchema` (với `kind: "GROUNDED"`, `groundingStatus: "STRONG"`, đầy đủ các trường của `type Source` gồm `documentId`, `title`, `version`, `content`, `classification: "INTERNAL"`, `effectiveAt`, `pageNumber`, `section`, `heading`).
* **Trạng thái:**
  * `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`chat-thread-1440x900-light.png`, `chat-thread-320x568-dark.png`).
  * `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 1: `assistantResponseSchema accepted`, core Source fields present, consistent `INTERNAL` classification).

#### Bước 1.4: Mở Trình xem Nguồn dẫn (SourceViewer) & Khôi phục Tiêu điểm qua Phím Escape
* **Thao tác:** An nhấp vào chip nguồn dẫn `.source-chip`. Ngăn kéo `SourceViewer` trượt vào từ cạnh phải, hiển thị trích đoạn Mục 3.2 của Quy trình SOP và ngữ cảnh xung quanh. Sau khi tham khảo, An nhấn phím `Escape`. Ngăn kéo đóng lại ngay lập tức và tiêu điểm bàn phím được khôi phục chính xác về chip nguồn dẫn ban đầu.
* **Trạng thái:**
  * `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`source-viewer-1440x900-light.png`).
  * `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 5: Open drawer -> press Escape -> focus restores to `.source-chip`).

#### Bước 1.5: Xử lý Trạng thái Nguồn Không khả dụng (Unavailable State)
* **Thao tác:** Trong trường hợp trích dẫn tham chiếu tới một nguồn đã bị thu hồi hoặc người dùng không có quyền đọc, `SourceViewer` hiển thị cảnh báo `[role="alert"]` với tiêu đề "Nguồn không khả dụng" và thông điệp hướng dẫn rõ ràng.
* **Trạng thái:** `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 10: SourceViewer renders unavailable alert on resource not found).

---

### Hành trình 2: Quản trị Phân quyền, Mô phỏng Quyền (Simulator) & Hồ sơ Ủy quyền (Delegation)

*Mục tiêu:* Kiểm tra nguyên tắc Least Privilege, cơ chế từ chối phân cấp và khả năng thiết lập ủy quyền công việc.

#### Bước 2.1: Mô phỏng Kiểm tra Quyền Truy cập (Admin Simulator)
* **Thao tác:**
  * Quản trị viên (có quyền `admin:access`) truy cập `/app/admin/simulator`. Giao diện hiển thị form chọn Người dùng (`userOptions`) và Tài liệu (`documentOptions`).
  * Quản trị viên chọn đối tượng khảo sát: Chuyên viên An (`u1`), chọn tài liệu `risk-doc` ("Sổ tay Quản trị Rủi ro Tín dụng & Phê duyệt Đặc biệt", phân loại `RESTRICTED`).
  * Nhấp nút "Kiểm tra truy cập": Hệ thống gửi yêu cầu `POST /api/admin/simulator` với payload `{ userId: "u1", documentId: "risk-doc" }`.
* **Kết quả đánh giá:**
  * Quyết định: **`DENY`** (Chưa được phép truy cập).
  * Mã lý do (Denial Code): **`CLEARANCE_INSUFFICIENT`** (User clearance `INTERNAL` không đủ điều kiện truy cập tài liệu `RESTRICTED`).
  * Cấu trúc phong bì (Envelope): Đầy đủ thuộc tính `result: SimulationResult` phục vụ hiển thị các bước đánh giá chính sách.
* **Trạng thái:**
  * Giao diện trước submit: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`admin-simulator-1440x900-light.png`).
  * Hợp đồng phản hồi và mã từ chối: `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 11: `POST /api/admin/simulator` returns valid DENY envelope with `CLEARANCE_INSUFFICIENT`).
  * Luồng submit giao diện người dùng: `[KẾT QUẢ MONG ĐỢI CÓ ĐIỀU KIỆN THEO CHÍNH SÁCH DỰ THẢO / CHỈ SOẠN KỊCH BẢN]`.

#### Bước 2.2: Bảng Ủy quyền & Modal Tạo Ủy quyền Mới
* **Thao tác:**
  * Quản trị viên chuyển sang trang Quản trị Ủy quyền `/app/admin/delegations`. Bảng ủy quyền hiển thị danh sách các hồ sơ ủy quyền đang hoạt động.
  * Quản trị viên nhấp nút "Tạo ủy quyền": Hộp thoại modal thiết lập ủy quyền mới xuất hiện với tiêu đề "Thiết lập ủy quyền mới".
  * Nhấn `Escape` (hoặc nút đóng): Hộp thoại đóng lại và tiêu điểm phục hồi về nút mở.
* **Ghi chú về Hiệu lực Ủy quyền:** Việc tạo ủy quyền trên giao diện là thiết lập hồ sơ ủy quyền dạng dự thảo/tích hợp (`draft/integration`). Trong cơ chế kiểm soát truy cập, ủy quyền chỉ có hiệu lực chuyển giao vai trò cụ thể khi người ủy quyền có thẩm quyền hợp lệ và không tự động miễn trừ yêu cầu clearance hay nhóm kiểm soát rủi ro.
* **Trạng thái:**
  * Bảng ủy quyền: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`admin-delegations-1440x900-light.png`).
  * Modal tạo mới: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`admin-delegations-create-1440x900-light.png`).
  * Tương tác mở/đóng modal: `[CHỈ SOẠN KỊCH BẢN DEMO / BẢN THẢO QUY TRÌNH]` (Chưa chạy assertion focus trap độc lập cho delegation modal trong suite interaction Gói 6; kế thừa nguyên lý modal lifecycle từ Gói 5).

---

### Hành trình 3: Khám phá Trợ năng Shell, Menu Tài khoản, Cơ sở Tri thức & Ngăn Cài đặt

*Mục tiêu:* Chứng minh tiêu chuẩn trợ năng (Accessibility), liên kết nhảy vùng (Skip-Link), tra cứu tri thức và luồng cài đặt cá nhân.

#### Bước 3.1: Liên kết Chuyển nhanh đến Nội dung Chính (Skip-Link)
* **Thao tác:** Trang AppShell tải trong trình duyệt. Phần tử trợ năng `Chuyển đến nội dung chính` (`a[href="#main-content"]`) nằm ở đầu cấu trúc DOM.
* **Kiểm chứng:**
  * Thẻ liên kết tồn tại với thuộc tính `href="#main-content"` và văn bản "Chuyển đến nội dung chính".
  * Thẻ đích `<main id="main-content">` tồn tại duy nhất trên toàn bộ giao diện (không bị trùng lặp ID khi lồng ghép nội dung con).
* **Trạng thái:** `[KIỂM CHỨNG MARKUP & TỒN TẠI TARGET DUY NHẤT]` (`verify-interactions-and-states.mjs` Check 6: Unique `#main-content` target & accessible skip-link markup).

#### Bước 3.2: Cơ sở Tri thức — Danh mục Phòng ban & Trạng thái Bộ lọc
* **Thao tác:**
  * Chuyên viên An truy cập `/app/knowledge`. Hệ thống nạp danh sách các tài liệu quy trình đã lập chỉ mục và danh mục phòng ban liên kết (`departments`).
  * An nhấp nút "Bộ lọc": Panel bộ lọc mở ra mà không gặp lỗi `departments.map`, hiển thị trường lựa chọn phòng ban với đầy đủ danh mục phòng ban (Khối KHDN, Khối QLRR).
  * Khi chưa nhập từ khóa tìm kiếm: Giao diện hiển thị trạng thái hướng dẫn mẫu `[workspace-empty]` gợi ý nhập từ khóa hoặc chọn danh mục.
* **Trạng thái:**
  * Giao diện: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`knowledge-1440x900-light.png`).
  * Tương tác mở bộ lọc & render danh mục: `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 8 & Check 9).

#### Bước 3.3: Mở Menu Tài khoản & Điều hướng đến Cài đặt
* **Thao tác:**
  * An nhấp vào nút tài khoản tại thanh trên `#topbar-account-btn`. Menu thả xuống `AccountMenu` hiển thị thông tin chức danh và các tùy chọn.
  * An nhấp "Cài đặt tài khoản": Ngăn kéo `SettingsDrawer` trượt ra, cho phép tùy chỉnh chủ đề (Sáng/Tối) và xem thông tin phiên làm việc.
  * An nhấn `Escape`: `SettingsDrawer` đóng lại, tiêu điểm phục hồi về `#topbar-account-btn`.
* **Trạng thái:**
  * Bề mặt drawer: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`settings-drawer-1440x900-light.png`).
  * Luồng tương tác menu -> drawer -> escape: `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 7).
  * Trang cài đặt nguồn thật: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`settings-1440x900-light.png`, render từ `src/app/app/settings/page.tsx`).

---

### Hành trình 4: Các Bề mặt Nghiệp vụ & Quản trị Bổ sung (Bản thảo Quy trình)

*Các luồng dưới đây được thiết kế và render ảnh snapshot hoàn chỉnh từ mã nguồn thật, giữ ở mức bản thảo quy trình cho đến khi tiến hành diễn tập tích hợp đầy đủ:*

* **Hồ sơ vụ việc & Tình huống (`/app/cases`):** Hiển thị danh sách vụ việc với cấu trúc chuẩn `CaseListItem` (gồm `reference: "CASE-2026-001"`, `title`, `priority`, `owner: "Nguyễn Văn An"`). Render thành công 3 kích thước viewport (`cases-*.png`).
* **Lịch sử hội thoại (`/app/history`):** Danh sách các phiên tra cứu trước đó, hỗ trợ tìm kiếm và khôi phục ngữ cảnh (`history-*.png`).
* **Tổng quan quản trị (`/app/admin`):** Thẻ số liệu vận hành hệ thống, tổng số người dùng, tài liệu và chính sách (`admin-overview-*.png`).
* **Cơ cấu tổ chức (`/app/admin/organization`):** Cây phòng ban phân cấp Hội sở và chi nhánh (`admin-organization-*.png`).
* **Người dùng hệ thống (`/app/admin/users`):** Danh sách nhân sự và phân bổ quyền (`admin-users-*.png`).
* **Chính sách phân quyền (`/app/admin/policies`):** Ma trận chính sách tài liệu và quy tắc kiểm soát (`admin-policies-*.png`).
* **Nhóm hạn chế (`/app/admin/restricted-groups`):** Nhóm chuyên biệt yêu cầu phê duyệt nâng cao (`admin-restricted-groups-*.png`).

---

## IV. Bảng Tổng hợp Bằng chứng Đối soát

| Hạng mục / Bề mặt | Tệp Nguồn Sản phẩm (`src/`) | Phương pháp Kiểm chứng | Tệp Bằng chứng Đối soát | Kết quả |
| :--- | :--- | :--- | :--- | :--- |
| **Đăng nhập (`/login`)** | `src/app/login/page.tsx`, `src/components/login-scene.tsx` | Playwright Multi-viewport | `login-*.png` (8 ảnh) | PASS (exit 0) |
| **Trợ lý AI — Chào mừng** | `src/components/chat-workspace.tsx` | Playwright Multi-viewport | `chat-welcome-*.png` (8 ảnh) | PASS (exit 0) |
| **Trợ lý AI — Soạn thảo kích hoạt** | `src/components/chat-workspace.tsx` | Playwright Multi-viewport | `chat-composer-active-*.png` (8 ảnh) | PASS (exit 0) |
| **Trợ lý AI — Hội thoại & Trích dẫn** | `src/components/chat-workspace.tsx`, `src/components/assistant-response.tsx` | Playwright Multi-viewport & Zod Schema | `chat-thread-*.png` (8 ảnh), `interaction.stdout.log` | PASS (exit 0) |
| **Trình xem Nguồn dẫn (SourceViewer)** | `src/components/source-viewer.tsx` | Playwright Snapshot & JSDOM Focus | `source-viewer-*.png` (3 ảnh), `interaction-summary.json` | PASS (exit 0) |
| **Nguồn dẫn Không khả dụng** | `src/components/source-viewer.tsx` | JSDOM Alert State Smoke | `interaction-summary.json` (Check 10) | PASS (exit 0) |
| **Kho Tài liệu (`/app/documents`)** | `src/components/documents/documents-workspace.tsx` | Playwright Multi-viewport | `documents-*.png` (8 ảnh) | PASS (exit 0) |
| **Tài liệu — Modal Tải lên** | `src/components/documents/documents-workspace.tsx` | Playwright Multi-viewport | `documents-intake-*.png` (3 ảnh) | PASS (exit 0) |
| **Tài liệu — Ngăn Chi tiết** | `src/components/documents/documents-workspace.tsx` | Playwright Multi-viewport | `documents-detail-*.png` (3 ảnh) | PASS (exit 0) |
| **Cơ sở Tri thức (`/app/knowledge`)** | `src/components/knowledge-workspace.tsx` | Playwright Snapshot & JSDOM Filter | `knowledge-*.png` (3 ảnh), `interaction-summary.json` (Check 8, 9) | PASS (exit 0) |
| **Hồ sơ Tình huống (`/app/cases`)** | `src/components/case-workspace.tsx` | Playwright Multi-viewport | `cases-*.png` (3 ảnh) | PASS (exit 0) |
| **Cài đặt Tài khoản (`/app/settings`)** | `src/app/app/settings/page.tsx` (Real Page) | Playwright Multi-viewport | `settings-*.png` (3 ảnh) | PASS (exit 0) |
| **Nhật ký Kiểm toán (`/app/audit`)** | `src/app/app/audit/page.tsx` (Real Page) | Playwright Multi-viewport | `audit-*.png` (3 ảnh) | PASS (exit 0) |
| **Mô phỏng Quyền (`/app/admin/simulator`)**| `src/components/admin/permission-simulator-view.tsx` | Playwright Snapshot & Mock Contract | `admin-simulator-*.png` (3 ảnh), `interaction.stdout.log` (Check 11) | PASS (exit 0) |
| **Quản trị Ủy quyền (`/app/admin/delegations`)**| `src/components/admin/delegations-view.tsx` | Playwright Multi-viewport | `admin-delegations-*.png` (3 ảnh) | PASS (exit 0) |
| **Ủy quyền — Modal Tạo mới** | `src/components/admin/delegations-view.tsx` | Playwright Multi-viewport | `admin-delegations-create-*.png` (3 ảnh)| PASS (exit 0) |
| **Độ tương phản màu sắc (Contrast)** | Toàn bộ giao diện | Đo lường chuyên biệt (Fix07 / Gói 5) | `PHASE7_PACKAGE05_CODEX_VERDICT_04.md` | `[NOT MEASURED TRONG RUN GÓI 6 / KẾ THỪA FIX07]` |
| **Bảo toàn Mã nguồn Sản phẩm** | 252 tệp trong `src/` | Hash SHA-256 so sánh tuyệt đối | `git status --porcelain src/` | 100% Khớp, 0 tệp đổi |
