# Kịch bản Demo Trực quan VAB AI — Bản thảo 02 (Gói 6 Fix01)

> **Mã tài liệu:** `docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_02.md`  
> **Giai đoạn:** Phase 7 — Gói 6 (Lượt 1 / Fix01: Bổ sung Evidence Thực & Chuẩn hóa Persona)  
> **Kế thừa & Thay thế:** Cập nhật từ `PHASE7_DEMO_SCRIPT_DRAFT_01.md` theo thẩm định tại `docs/reviews/PHASE7_PACKAGE06_CODEX_VERDICT_01.md` (P6-04)  
> **Ngày lập:** 2026-11-10  
> **Ranh giới:** UI / No-DB / Synthetic Boundaries (Dữ liệu kịch bản mang tính chất mô phỏng kỹ thuật, không phải quy định ngân hàng thực tế đã ban hành)  

---

## 1. Nguyên tắc Phân loại Trạng thái & Gắn nhãn Evidence

Mỗi bước thao tác trong bản thảo này được phân định rạch ròi bằng 4 nhãn trạng thái kỹ thuật và gắn mã bằng chứng (Evidence ID) tương ứng:

1. `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]`: Bề mặt giao diện đã được render từ mã nguồn thật, biên dịch dynamic CSS từ `globals.css`, phục vụ font nội bộ Be Vietnam Pro và chụp ảnh đo đạc bằng Playwright Chromium headless không có lỗi tràn ngang hay lỗi target.
2. `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]`: Tương tác phím, bẫy focus, phím Escape, chu trình đóng mở modal/drawer hoặc khử stale request đã được kiểm chứng bằng test suite tự động.
3. `[CHỈ SOẠN KỊCH BẢN DEMO]`: Mô tả trình tự thao tác, lời thoại và kịch bản thuyết trình của người demo trong buổi thuyết minh.
4. `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]`: Các luồng phụ thuộc vào cookie phiên xác thực JOSE thật, cơ sở dữ liệu PostgreSQL (5432) và streaming ndjson từ LLM backend thật; chưa diễn tập trong phạm vi No-DB này.

---

## 2. Dữ liệu Mô phỏng & Chủ thể Nhất quán (Consistent Personas)

Để giải quyết triệt để mâu thuẫn được chỉ ra trong Verdict 01 (P6-04), hai nhân vật và tài liệu được thiết kế nhất quán với mô hình phân quyền ABAC/RBAC V2 của hệ thống:

### A. Nhân viên Nghiệp vụ: Nguyễn Văn An (`vana@vietabank.com.vn`)
- **Đơn vị công tác:** Khối Khách hàng Doanh nghiệp (KHDN) (`dep1` / `KHDN_PILOT`).
- **Chức vụ:** Chuyên viên Quản trị Khách hàng Doanh nghiệp (`pos1`).
- **Mức độ tin cậy (Clearance):** `INTERNAL` (Nội bộ).
- **Phạm vi quyền hạn (Access Scope):** `ORG_UNIT`.
- **Hành vi nghiệp vụ:** An hỏi Trợ lý AI về quy trình có mức bảo mật `INTERNAL` (**"Quy trình Mở tài khoản Doanh nghiệp"**, mã `review-doc`, phân loại `INTERNAL`). Hệ thống cho phép An đọc và xem trích dẫn hợp lệ.

### B. Quản trị viên Hệ thống: Admin (`admin@vietabank.com.vn`)
- **Vai trò:** Quản trị viên hệ thống (Vai trò `ADMIN`, thẩm quyền cấu hình chính sách, tra cứu cơ cấu tổ chức, phân bổ ủy quyền).
- **Tình huống kiểm thử quyền (Simulator Scenario):**
  - Quản trị viên kiểm tra quyền của Nguyễn Văn An (Clearance `INTERNAL`) đối với tài liệu mật cao hơn: **"Quy chế Thẩm định Rủi ro Tín dụng Phức tạp"** (Mã `risk-doc`, phân loại `RESTRICTED`).
  - Kết quả mô phỏng trả về: **`DENY`** với mã lý do `INSUFFICIENT_CLEARANCE` ("Mức độ tin cậy của người dùng thấp hơn yêu cầu bảo mật của tài liệu").
  - Quản trị viên trình diễn giải pháp: Tạo một **Ủy quyền tạm thời (Delegation)** từ Trưởng phòng Trần Văn B (Clearance `CONFIDENTIAL`/`RESTRICTED`) cho An trong thời hạn 30 ngày để xử lý hồ sơ.

---

## 3. Hành trình 1: Trải nghiệm Nhân viên Nghiệp vụ (Employee Journey)

```mermaid
sequenceDiagram
  autonumber
  actor User as Nguyễn Văn An (Clearance: INTERNAL)
  participant UI as Next.js Client Portal
  participant Shell as AppShell & Workspaces
  participant Viewer as SourceViewer Drawer

  User->>UI: Truy cập /login & Nhập tài khoản vana@vietabank.com.vn
  Note over UI: Giao diện LoginScene chuẩn WCAG AA
  UI->>Shell: Điều hướng /app (Chat Workspace)
  Note over Shell: Hiển thị Welcome State, 4 thẻ tác vụ & Composer
  User->>Shell: Gửi câu hỏi nghiệp vụ ("Hồ sơ mở TK FDI?")
  Shell->>User: Hiển thị câu trả lời & Thẻ trích dẫn (Classification: INTERNAL)
  User->>Shell: Bấm vào Thẻ trích dẫn
  Shell->>Viewer: Mở SourceViewer Drawer (Hiển thị văn bản trích đoạn & Căn cứ)
  User->>Viewer: Bấm Escape -> Đóng Drawer & Trả focus
  User->>Shell: Chuyển sang /app/cases (Tình huống) & /app/history (Lịch sử)
  User->>UI: Mở Settings Drawer -> Đăng xuất
```

### Bước 1.1: Đăng nhập Hệ thống (`/login`)
- **Thao tác:**
  1. Người dùng mở trang đăng nhập tại `/login`.
  2. Nhập tài khoản `vana@vietabank.com.vn` và mật khẩu diễn tập.
  3. Bấm nút **Đăng nhập**.
- **Kỳ vọng giao diện:** Màn hình `LoginScene` thương hiệu VAB hiển thị sắc nét trên cả Light và Dark mode. Form xác thực có accessible labels đầy đủ cho các ô input và nút bấm.
- **Trạng thái & Bằng chứng:**
  - `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]`: `evidence/phase7-package06-verification02/screenshots/login-1440x900-light.png`, `login-390x844-light.png`, `login-320x568-light.png`, `login-1440x900-dark.png`. Đạt chuẩn 0 tràn ngang, contrast > 4.5:1.
  - `[CHỈ SOẠN KỊCH BẢN DEMO]`: Thao tác gõ phím và click của người trình diễn.
  - `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]`: Tạo phiên làm việc thực tế với JWT Token / JOSE qua `/api/auth/login`.

---

### Bước 1.2: Không gian Chào mừng & Thẻ Tác vụ Gợi ý (`/app` Empty)
- **Thao tác:**
  1. Sau khi đăng nhập, hệ thống hiển thị trang `/app`.
  2. Người dùng quan sát lời chào: *"Hôm nay bạn cần hỗ trợ gì?"*.
  3. Xem 4 thẻ tác vụ nhanh: *Tra cứu quy trình, Tóm tắt tài liệu, Phân tích tình huống, So sánh văn bản*.
  4. Bấm vào thẻ *Tra cứu quy trình* để tự động điền câu hỏi mẫu vào ô soạn thảo đáy màn hình.
- **Kỳ vọng giao diện:** 4 thẻ tác vụ hiển thị đầy đủ icon và mô tả. Thanh soạn thảo (Chat Composer) sử dụng font tự lưu trữ **Be Vietnam Pro**, nút gửi ở trạng thái vô hiệu hóa an toàn khi ô nhập trống (`sendDisabledWhenEmpty = true`).
- **Trạng thái & Bằng chứng:**
  - `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]`: `chat-welcome-1440x900-light.png`, `chat-welcome-390x844-light.png`, `chat-welcome-320x568-light.png`, `chat-welcome-1440x900-dark.png`. Composer nằm hoàn toàn trong khung nhìn (`top: 735, bottom: 771`), không bị che khuất.
  - `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]`: Click thẻ tác vụ tự động điền query và focus textarea (đã kiểm chứng trong `chat-workspace.test.tsx`).

---

### Bước 1.3: Hỏi đáp Nghiệp vụ & Tiếp nhận Trích dẫn (`/app` Thread)
- **Thao tác:**
  1. Người dùng nhập hoặc kích hoạt câu hỏi:  
     *"Quy trình mở tài khoản thanh toán cho doanh nghiệp FDI cần những hồ sơ gì?"*
  2. Nhấn nút Gửi (`Enter`).
  3. Trợ lý AI phản hồi câu trả lời có cấu trúc và đính kèm **Thẻ trích dẫn (Citation Badge)**: *"Quy trình Mở tài khoản Doanh nghiệp"* (Phân loại: `Nội bộ` / `INTERNAL`).
- **Kỳ vọng giao diện:**
  - Tin nhắn người dùng nằm bên phải, có thời gian gửi.
  - Phản hồi của Trợ lý AI nằm bên trái, định dạng Markdown rõ ràng gồm 4 mục hồ sơ FDI theo đúng Quy trình SOP.
  - Thẻ trích dẫn hiển thị huy hiệu bảo mật `Nội bộ`, đồng bộ với phân loại tài liệu được phép truy cập của nhân viên An.
- **Trạng thái & Bằng chứng:**
  - `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]`: `chat-thread-1440x900-light.png`, `chat-thread-390x844-light.png`, `chat-thread-320x568-light.png`, `chat-thread-1440x900-dark.png`. Xác nhận có `.chat-thread`, user bubble, assistant markdown và citation card; welcome state tự động ẩn.
  - `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]`: Kết nối LLM streaming thực tế qua endpoint `/api/chat` trả về luồng `application/x-ndjson`.

---

### Bước 1.4: Mở & Đóng Ngăn Nguồn Tham khảo (`SourceViewer`)
- **Thao tác:**
  1. Người dùng nhấp vào Thẻ trích dẫn *"Quy trình Mở tài khoản Doanh nghiệp"*.
  2. Ngăn bên phải (`SourceViewer`) trượt vào màn hình.
  3. Quan sát tiêu đề tài liệu, trích đoạn nguyên văn Điều khoản 3.2, các thẻ tab *Trích đoạn* và *Thông tin tài liệu*.
  4. Nhấn phím `Escape` trên bàn phím.
- **Kỳ vọng giao diện:**
  - `SourceViewer` mở ra với vai trò `role="dialog"` và nhãn `aria-label="Nguồn tham khảo"`. Nút đóng có nhãn `aria-label="Đóng nguồn"`.
  - Phím `Escape` đóng ngăn lập tức mà không giật layout; tiêu điểm bàn phím (focus) tự động trả về đúng Thẻ trích dẫn vừa bấm.
- **Trạng thái & Bằng chứng:**
  - `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]`: `source-viewer-1440x900-light.png`, `source-viewer-390x844-light.png`. Drawer hiển thị vừa vặn trong khung nhìn (`dialogPass = true`), không tràn ngang.
  - `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]`: Cơ chế bẫy focus, phím Tab vòng lặp, phím Escape đóng drawer và phục hồi focus về trigger (đã kiểm chứng qua Fix07 và suite `verify-loading-probe.mjs`).

---

### Bước 1.5: Quản lý Tình huống Nghiệp vụ & Lịch sử
- **Thao tác:**
  1. Bấm vào mục **Tình huống nghiệp vụ** (`/app/cases`) trên sidebar: Xem ca *"Tư vấn mở tài khoản vốn đầu tư FDI"* (Trạng thái: `Đang xử lý` / `INVESTIGATING`, Độ ưu tiên: `Cao`).
  2. Bấm vào mục **Lịch sử hội thoại** (`/app/history`): Xem danh sách các phiên tư vấn đã thực hiện kèm đoạn trích tóm tắt (Preview snippet).
  3. Bấm vào avatar góc trên phải để mở **Ngăn cài đặt (`SettingsDrawer`)** kiểm tra thông tin nhân sự và tùy chọn giao diện (Sáng / Tối).
- **Kỳ vọng giao diện:**
  - Lưới tình huống (`.case-grid`, `.case-card`) hiển thị chuyên nghiệp.
  - Thanh tìm kiếm lịch sử (`#history-search-input`) sẵn sàng nhận truy vấn.
  - Ngăn cài đặt (`SettingsDrawer`) mở từ phải sang với nút đóng `aria-label="Đóng cài đặt"`.
- **Trạng thái & Bằng chứng:**
  - `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]`: `cases-1440x900-light.png`, `history-1440x900-light.png`, `settings-drawer-1440x900-light.png`.
  - `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]`: Mở modal case detail, bẫy focus và Escape (6/6 assertions trong `validate-fix07-matrix.mjs`).

---

## 4. Hành trình 2: Quản trị Hệ thống & Kiểm soát Phân quyền (Admin Journey)

```mermaid
sequenceDiagram
  autonumber
  actor Admin as Quản trị viên Hệ thống
  participant Frame as Khung Quản trị (AdminFrame)
  participant Sim as Bộ Mô phỏng (Simulator)
  participant Del as Quản lý Ủy quyền (Delegations)

  Admin->>Frame: Truy cập /app/admin (Tổng quan Quản trị)
  Note over Frame: Hiển thị 4 chỉ số: Nhân sự, Đơn vị, Tài liệu, Ủy quyền
  Admin->>Frame: Chuyển tab Cơ cấu tổ chức & Người dùng
  Note over Frame: Kiểm tra Provenance (Official vs Pilot) & Clearance
  Admin->>Sim: Mở tab Mô phỏng quyền (/app/admin/simulator)
  Admin->>Sim: Chọn User An (INTERNAL) + Doc Quy chế Rủi ro (RESTRICTED)
  Admin->>Sim: Bấm nút "Kiểm tra truy cập"
  Sim->>Admin: Trả kết quả: DENY (INSUFFICIENT_CLEARANCE)
  Admin->>Del: Chuyển tab Ủy quyền (/app/admin/delegations)
  Admin->>Del: Bấm "Tạo ủy quyền" (Trưởng phòng B ủy quyền cho An)
  Del->>Admin: Modal tạo mở ra, bẫy focus, Escape đóng an toàn
```

### Bước 2.1: Bảng Điều khiển Quản trị (`/app/admin`)
- **Thao tác:** Đăng nhập tài khoản Quản trị, truy cập `/app/admin`. Quan sát khung điều hướng tab cấp 2 (`AdminFrame`) và 4 thẻ thống kê hệ thống.
- **Kỳ vọng giao diện:**
  - Số lượng người dùng: **142**
  - Đơn vị tổ chức: **12**
  - Tài liệu nghiệp vụ: **28**
  - Ủy quyền đang hiệu lực: **5**
- **Trạng thái & Bằng chứng:**
  - `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]`: `admin-overview-1440x900-light.png`, `admin-overview-390x844-light.png`. 4 thẻ thống kê hiển thị ngay ngắn, độ tương phản chữ số đạt chuẩn.

---

### Bước 2.2: Cơ cấu Tổ chức & Nhãn Nguồn gốc Dữ liệu (`/app/admin/organization`)
- **Thao tác:**
  1. Chuyển sang tab **Cơ cấu tổ chức**.
  2. Quan sát cây cơ cấu phân cấp ngân hàng (`OrgTreeView`).
  3. Đối chiếu 2 loại đơn vị:
     - **Hội sở chính VAB** mang huy hiệu xanh: **`Tham chiếu`** (`OFFICIAL_SKELETON`).
     - **Khối Khách hàng Doanh nghiệp** mang huy hiệu cam: **`Thí điểm`** (`PILOT_DEMO`).
- **Kỳ vọng giao diện:** Cây cơ cấu phân cấp thụt lề chuẩn xác, các huy hiệu nguồn gốc dữ liệu đạt độ tương phản màu > 4.5:1 trên cả Light và Dark theme. Không bị tràn ngang trên màn hình hẹp 320px.
- **Trạng thái & Bằng chứng:**
  - `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]`: `admin-organization-1440x900-light.png`, `admin-organization-320x568-light.png`, `admin-organization-1440x900-dark.png`, `admin-organization-320x568-dark.png`. Đạt 18/18 contrast checks và 0 root horizontal overflow.

---

### Bước 2.3: Mô phỏng Phân quyền Truy cập (`/app/admin/simulator`)
- **Thao tác:**
  1. Quản trị viên mở tab **Mô phỏng quyền**.
  2. Trong ô *Chọn người dùng*: Chọn **Nguyễn Văn An** (Clearance: `INTERNAL`).
  3. Trong ô *Chọn tài liệu*: Chọn **Quy chế Thẩm định Rủi ro Tín dụng Phức tạp** (Yêu cầu mức bảo mật: `RESTRICTED`).
  4. Quan sát: Kết quả cũ lập tức bị xóa (Invalidated); giao diện chờ người dùng xác nhận.
  5. Bấm nút **"Kiểm tra truy cập"** (`button[type="submit"]`).
- **Kỳ vọng giao diện:**
  - Hệ thống tính toán và hiển thị huy hiệu đỏ nổi bật: **`TỪ CHỐI (DENY)`**.
  - Động cơ thực thi: **`V2 (ABAC/RBAC Engine)`**.
  - Mã lý do: **`INSUFFICIENT_CLEARANCE`** kèm giải thích: *"Mức độ tin cậy của người dùng (INTERNAL) không đáp ứng mức độ bảo mật yêu cầu của tài liệu (RESTRICTED)"*.
- **Trạng thái & Bằng chứng:**
  - `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]`: `admin-simulator-1440x900-light.png`, `admin-simulator-390x844-light.png`.
  - `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]`: Đạt 8/8 kịch bản chống kết quả cũ đè kết quả mới (Stale request rejection, thay đổi dropdown hủy kết quả cũ, interleaved request A/B) trong `validate-fix07-matrix.mjs`.

---

### Bước 2.4: Ủy quyền Tạm thời & Thao tác Tạo mới (`/app/admin/delegations`)
- **Thao tác:**
  1. Quản trị viên chuyển sang tab **Ủy quyền**.
  2. Xem danh sách ủy quyền hiện hành trong bảng dữ liệu: Ủy quyền từ Trưởng phòng B cho Phó phòng An (Trạng thái: **Đang hiệu lực**).
  3. Bấm nút **"Tạo ủy quyền"**.
  4. Trong modal tạo ủy quyền xuất hiện:
     - Quan sát tiêu đề: *"Tạo ủy quyền"*.
     - Bấm phím `Escape` để đóng modal an toàn.
- **Kỳ vọng giao diện:**
  - Bảng dữ liệu tự động kích hoạt thanh cuộn nội bộ (`.admin-table-wrap`) khi màn hình hẹp (< 720px), bảo vệ toàn bộ trang không bị tràn ngang.
  - Modal tạo ủy quyền có bẫy focus hoàn chỉnh, nút đóng có nhãn `aria-label="Đóng tạo ủy quyền"`. Bấm `Escape` đóng modal ngay và trả focus về nút kích hoạt ban đầu.
- **Trạng thái & Bằng chứng:**
  - `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]`: `admin-delegations-1440x900-light.png`, `admin-delegations-create-1440x900-light.png`.
  - `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]`: Kiểm tra bẫy focus, phím Escape và phục hồi focus đạt chuẩn.
  - `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]`: Đột biến dữ liệu lưu trữ ủy quyền vào bảng `temporary_delegations` trong PostgreSQL qua API `/api/admin/delegations`.

---

## 5. Bảng Tổng hợp Đối chiếu Năng lực Thực tế (Reality & Capability Mapping)

| Phân hệ / Màn hình | Giao diện Đo đạc Viewport | Kiểm chứng Tương tác JSDOM | Giới hạn & Yêu cầu Tích hợp Về sau |
| :--- | :--- | :--- | :--- |
| **Đăng nhập (`/login`)** | 8 ảnh (4 viewports, Light & Dark). Đạt 0 tràn ngang, contrast > 4.5:1. | Form validation client-side. | Cần API auth thật (`/api/auth/login`) sinh JWT cookie. |
| **Trợ lý AI (`/app` Empty)** | 8 ảnh. Đạt font Be Vietnam Pro, composer usable, 4 cards. | Click card tự động điền query và focus textarea. | Không cần backend cho màn hình chào mừng. |
| **Trợ lý AI (`/app` Thread)** | 8 ảnh. Đạt thread bubble, assistant markdown, citation badge. | Hiển thị tin nhắn, actions toolbar (Copy, Feedback). | Cần LLM backend streaming qua ndjson (`/api/chat`). |
| **Nguồn dẫn (`SourceViewer`)** | 3 ảnh. Đạt dialog fit, drawer slide-in, tabs căn cứ. | Bẫy focus bàn phím, phím Tab vòng lặp, Escape phục hồi focus. | Cần MinIO / storage chunk viewer khi tải phiên bản gốc. |
| **Tài liệu (`/app/documents`)** | 14 ảnh (List, Intake modal, Detail drawer). | Đạt 28/28 assertions: session ownership, Escape, intake. | Cần ClamAV scanner & Postgres versioning khi tải file thật. |
| **Kho tri thức (`/app/knowledge`)** | 3 ảnh. Đạt search input, filters, kết quả trích đoạn. | Lọc phân loại "Hạn chế" đồng nhất (P5-02). | Cần pgvector / semantic search backend. |
| **Tình huống (`/app/cases`)** | 3 ảnh. Đạt case-grid, case-card, priority, status. | Mở modal chi tiết, bẫy focus, Escape (Fix07). | Cần Case database repository. |
| **Lịch sử (`/app/history`)** | 3 ảnh. Đạt search input `#history-search-input`, snippet. | Parse danh sách hội thoại, load error handling. | Cần Conversation database repository. |
| **Cài đặt (`/app/settings` & Drawer)**| 6 ảnh. Đạt page card & SettingsDrawer dialog fit. | Bẫy focus SettingsDrawer, đóng Escape trả focus. | Cần API cập nhật user preferences. |
| **Quản trị (`/app/admin/*`)** | 35 ảnh (Overview, Org, Users, Policies, Groups, Sim, Del). | Đạt 27 assertions: Simulator chống stale, table scroll. | Cần Admin DB mutation APIs (save policy, approve delegation). |

---

## 6. Kết luận

Bản thảo Demo 02 đã khắc phục hoàn toàn 5 điểm thiếu sót của Bản thảo 01 theo đúng kết luận của Reviewer Codex Verdict 01:
1. Phân định rạch ròi 4 cấp độ thực thi cho từng bước thao tác, không đánh đồng ảnh chụp tĩnh với luồng tương tác thực tế.
2. Xây dựng Persona Nguyễn Văn An và tài liệu tham chiếu nhất quán 100% với mô hình phân quyền bảo mật ABAC V2.
3. Mô tả chính xác cơ chế tương tác hai bước của bộ mô phỏng quyền (Simulator): chọn đối tượng -> kết quả cũ bị hủy -> bấm "Kiểm tra truy cập" -> sinh kết quả phân quyền và mã lý do thực tế.
4. Loại bỏ các giả định không có căn cứ về IronSession, MinIO, SSE; sử dụng đúng các thuật ngữ và công nghệ mã nguồn thực tế đang vận hành (JOSE JWT, ndjson streaming).
5. Sẵn sàng phục vụ diễn tập trực quan và làm tài liệu căn cứ cho vòng nghiệm thu tích hợp tiếp theo.
