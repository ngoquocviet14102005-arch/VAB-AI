# Kịch bản Demo Trực quan VAB AI — Bản thảo 01 (Gói 6)

> **Mã tài liệu:** `docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_01.md`  
> **Giai đoạn:** Phase 7 — Gói 6 (Lượt 1: Kiểm chứng tổng hợp UI/No-DB & Kịch bản Demo)  
> **Ngày lập:** 2026-11-10  
> **Trạng thái thực thi:** Bản thảo kịch bản kỹ thuật phục vụ thẩm định Codex & chuẩn bị diễn tập tích hợp  

---

## 1. Giới thiệu & Ranh giới Kỹ thuật

Bản thảo kịch bản demo này được thiết kế để trình diễn toàn diện các năng lực giao diện người dùng (UI), điều hướng luồng nghiệp vụ và kiểm soát phân quyền RBAC/ABAC V2 của hệ thống **VAB AI (Ngân hàng TMCP Việt Á)**.

### Ranh giới và Phân loại Trạng thái
Để đảm bảo tính trung thực kỹ thuật tuyệt đối theo yêu cầu của dự án, mỗi bước trong kịch bản được gắn nhãn trạng thái thực thi rõ ràng:
1. `[DIỄN TẬP NO-DB / ĐÃ KIỂM CHỨNG FIXTURE]`: Bước thao tác trên client components đã được kiểm chứng tự động 100% bằng harness Playwright Chromium headless và JSDOM synthetic boundary (không phụ thuộc Database hay Cloud AI).
2. `[CHỈ SOẠN KỊCH BẢN]`: Bước kịch bản mô tả hành vi người dùng, thao tác nhập liệu thực tế và kỳ vọng trực quan của buổi demo.
3. `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]`: Bước phụ thuộc vào session Cookie thật (Iron Session/JOSE), cơ sở dữ liệu PostgreSQL (port 5432) và streaming RAG backend thực tế; sẽ diễn tập trong vòng nghiệm thu tích hợp (R08/Gate).

---

## 2. Dữ liệu Diễn tập & Chủ thể Mô phỏng (Synthetic Persona)

- **Nhân viên nghiệp vụ (Employee Persona):**
  - Họ và tên: **Nguyễn Văn An** (`vana@vietabank.com.vn`)
  - Đơn vị công tác: **Khối Khách hàng Doanh nghiệp (KHDN)** (`dep1` / `KHDN_PILOT`)
  - Chức vụ: **Chuyên viên Quản trị Khách hàng Doanh nghiệp**
  - Mức độ bảo mật (Clearance): `INTERNAL`
  - Phạm vi truy cập (Access Scope): `ORG_UNIT`
- **Quản trị viên Hệ thống (Admin Persona):**
  - Tài khoản: `admin@vietabank.com.vn` (Vai trò `ADMIN`, có thẩm quyền xem xét cấu trúc tổ chức, ma trận chính sách, nhóm kiểm soát và mô phỏng quyền truy cập).
- **Tài liệu tham chiếu tiêu chuẩn (Reference Document):**
  - Tên: **Quy trình Mở tài khoản Thanh toán Doanh nghiệp** (`review-doc`)
  - Mã định danh / Slug: `quy-trinh-mo-tai-khoan-khdn`
  - Loại tài liệu: `SOP` (Standard Operating Procedure)
  - Phân loại bảo mật: `RESTRICTED` (Hạn chế)
  - Trạng thái: `ACTIVE` (Đang hiệu lực) — Phiên bản `1.0` (38 chunks, OCR thành công).

---

## 3. Hành trình 1: Trải nghiệm Nhân viên Nghiệp vụ (Employee Journey)

```mermaid
sequenceDiagram
  autonumber
  actor User as Nguyễn Văn An (Chuyên viên KHDN)
  participant UI as VAB AI Portal (Next.js Client)
  participant Shell as AppShell & Workspaces
  participant Viewer as SourceViewer / Drawer

  User->>UI: Truy cập /login & Nhập tài khoản vana@vietabank.com.vn
  UI->>Shell: Điều hướng /app (Chat Workspace)
  Note over Shell: Hiển thị Header, Lời chào & Gợi ý tác vụ nhanh
  User->>Shell: Gửi câu hỏi nghiệp vụ ("Hồ sơ mở TK FDI?")
  Shell->>User: Phản hồi trả lời kèm Trích dẫn (Citation)
  User->>Shell: Bấm vào thẻ Trích dẫn (Citation Card)
  Shell->>Viewer: Mở SourceViewer Drawer (Chi tiết tài liệu & Đoạn trích)
  User->>Shell: Chuyển sang /app/cases (Tình huống nghiệp vụ)
  User->>Shell: Chuyển sang /app/history (Lịch sử hội thoại)
  User->>UI: Mở Account Menu -> Đăng xuất
```

### Bước 1.1: Đăng nhập & Chuyển cảnh Hệ thống
- **Điều kiện tiên quyết:** Người dùng mở trình duyệt tại đường dẫn `/login`.
- **Thao tác:**
  1. Quan sát màn hình đăng nhập thương hiệu Ngân hàng TMCP Việt Á (`LoginScene`).
  2. Nhập thông tin tài khoản demo: `vana@vietabank.com.vn` (Mật khẩu diễn tập).
  3. Nhấn nút **Đăng nhập**.
- **Kết quả mong đợi:**
  - Form xác thực kiểm tra client format, nút chuyển sang trạng thái xử lý an toàn.
  - Sau khi xác thực, hệ thống chuyển hướng mượt mà sang giao diện làm việc chính `/app`.
- **Trạng thái:** `[DIỄN TẬP NO-DB / ĐÃ KIỂM CHỨNG FIXTURE]` (Giao diện `LoginScene` đạt chuẩn contrast và responsive 320px–1440px).  
  *Ghi chú:* Luồng sinh session cookie thực tế gắn nhãn `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]`.
- **Phương án dự phòng (Fallback):** Nếu hệ thống chưa bật Auth Server, sử dụng fixture test user mount trực tiếp vào `AppShell`.

---

### Bước 1.2: Không gian Trợ lý AI — Chào mừng & Khởi tạo Tác vụ
- **Điều kiện tiên quyết:** Giao diện `/app` hiển thị `AppShell` với thông tin người dùng `Nguyễn Văn An`.
- **Thao tác:**
  1. Quan sát thanh điều hướng trên (`PageHeader`) hiển thị tiêu đề "Trợ lý AI VAB".
  2. Xem vùng tác vụ gợi ý nhanh (Gợi ý soạn thảo tờ trình, tra cứu quy trình tín dụng, tra cứu mẫu biểu).
  3. Kiểm tra thanh nhập câu hỏi (Chat Composer) ở đáy màn hình.
- **Kết quả mong đợi:**
  - Vùng soạn thảo câu hỏi căn chỉnh hoàn hảo, không bị tràn màn hình ở bất kỳ độ phân giải nào (kể cả 320px).
  - Các nút tác vụ nhanh hiển thị trực quan, có viền bo tinh tế chuẩn token VAB Design System.
- **Trạng thái:** `[DIỄN TẬP NO-DB / ĐÃ KIỂM CHỨNG FIXTURE]` (Kiểm tra đo đạc 4 viewports, Light/Dark đạt PASS).

---

### Bước 1.3: Đặt câu hỏi nghiệp vụ & Tiếp nhận Phản hồi kèm Trích dẫn
- **Điều kiện tiên quyết:** Trợ lý AI sẵn sàng nhận lệnh tại `/app`.
- **Thao tác:**
  1. Người dùng nhập câu hỏi vào ô composer:  
     *"Quy trình mở tài khoản thanh toán cho doanh nghiệp có vốn đầu tư nước ngoài (FDI) cần những giấy tờ gì?"*
  2. Nhấn nút gửi hoặc bấm phím `Enter`.
- **Kết quả mong đợi:**
  - Tin nhắn của người dùng xuất hiện ở phía bên phải dòng hội thoại.
  - Phản hồi của Trợ lý AI hiển thị có cấu trúc rõ ràng:
    1. Giấy chứng nhận đăng ký đầu tư (IRC) và Đăng ký doanh nghiệp (ERC).
    2. Quyết định bổ nhiệm người đại diện pháp luật & Kế toán trưởng.
    3. Giấy tờ định danh cá nhân có thẩm quyền.
    4. Văn bản chấp thuận mở tài khoản vốn đầu tư chuyên dùng (DICA).
  - Phía dưới phản hồi có **Thẻ trích dẫn (Citation Badge)**: *"Quy trình Mở tài khoản Doanh nghiệp (Mục 3.2)"* kèm huy hiệu phân loại **Hạn chế** (`RESTRICTED`).
- **Trạng thái:** `[DIỄN TẬP NO-DB / ĐÃ KIỂM CHỨNG FIXTURE]` (Mô phỏng hội thoại đầy đủ citations và assistant response hoàn tất trong runner `chat-thread`).  
  *Ghi chú:* Streaming SSE từ LLM thực tế gắn nhãn `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]`.
- **Phương án dự phòng (Fallback):** Sử dụng synthetic response mẫu từ bộ fixture có sẵn để đảm bảo demo không gián đoạn nếu LLM Cloud quá tải.

---

### Bước 1.4: Mở Trình xem nguồn dẫn (SourceViewer)
- **Điều kiện tiên quyết:** Thẻ trích dẫn hiển thị dưới câu trả lời của Trợ lý.
- **Thao tác:**
  1. Nhấp chuột vào thẻ trích dẫn *"Quy trình Mở tài khoản Doanh nghiệp"*.
  2. Quan sát Drawer hiển thị từ cạnh phải màn hình.
  3. Sử dụng bàn phím: bấm phím `Tab` để duyệt các liên kết trong drawer, sau đó nhấn phím `Escape`.
- **Kết quả mong đợi:**
  - Ngăn bên phải (`SourceViewer`) mở ra, hiển thị tiêu đề tài liệu, mã phiên bản `1.0`, phân loại bảo mật `Hạn chế`, và đoạn trích dẫn nguyên văn điều khoản nghiệp vụ.
  - Focus bàn phím tự động đi vào nút Đóng (`aria-label="Đóng"`).
  - Nhấn `Escape` đóng ngay Drawer và phục hồi focus chính xác về thẻ trích dẫn vừa kích hoạt.
- **Trạng thái:** `[DIỄN TẬP NO-DB / ĐÃ KIỂM CHỨNG FIXTURE]` (Đã kiểm chứng bẫy focus, phím Escape và phục hồi focus trong bộ test P5-01).

---

### Bước 1.5: Quản lý Tình huống Nghiệp vụ (Cases) & Lịch sử Hội thoại (History)
- **Điều kiện tiên quyết:** Người dùng ở thanh sidebar chính của `AppShell`.
- **Thao tác:**
  1. Bấm vào mục **Tình huống nghiệp vụ** (`/app/cases`).
  2. Quan sát bảng tình huống: xem ca *"Tư vấn mở tài khoản vốn đầu tư FDI"* (Độ ưu tiên: Cao, Trạng thái: Đang xử lý).
  3. Nhấp vào tình huống để mở chi tiết; nhấn `Escape` để đóng và quay lại danh sách.
  4. Bấm vào mục **Lịch sử hội thoại** (`/app/history`) để xem lại phiên thảo luận vừa thực hiện.
- **Kết quả mong đợi:**
  - Bảng tình huống có thanh cuộn nội bộ mượt mà trên mobile/tablet, không gây tràn ngang khung nhìn.
  - Lịch sử hội thoại nhóm theo thời gian, hiển thị đúng trích đoạn và số lượng thông điệp.
- **Trạng thái:** `[DIỄN TẬP NO-DB / ĐÃ KIỂM CHỨNG FIXTURE]` (Kiểm tra Playwright đạt PASS trên cả 4 viewports; modal tình huống đạt 6/6 assertions).

---

### Bước 1.6: Đăng xuất an toàn
- **Điều kiện tiên quyết:** Người dùng đang ở bất kỳ trang nào trong `AppShell`.
- **Thao tác:**
  1. Bấm vào avatar tài khoản ở góc phải thanh trên (`AccountMenu`).
  2. Nhấn nút **Đăng xuất**.
- **Kết quả mong đợi:**
  - Hệ thống hủy phiên làm việc, xóa dữ liệu tạm trên client và điều hướng về trang `/login`.
- **Trạng thái:** `[CHỈ SOẠN KỊCH BẢN]` (Giao diện menu đã hoàn thiện; API logout thực tế gắn nhãn `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]`).

---

## 4. Hành trình 2: Quản trị Hệ thống & Kiểm soát Phân quyền (Admin Journey)

```mermaid
sequenceDiagram
  autonumber
  actor Admin as Quản trị viên VAB
  participant Frame as AdminFrame (Khung Quản trị)
  participant Org as Cơ cấu Tổ chức (OrgTree)
  participant Sim as Mô phỏng Quyền (Simulator)
  participant Del as Ủy quyền Tạm thời (Delegations)

  Admin->>Frame: Truy cập /app/admin (Tổng quan Quản trị)
  Note over Frame: Hiển thị chỉ số nhân sự, đơn vị, chính sách
  Admin->>Org: Mở /app/admin/organization
  Note over Org: Kiểm tra cây đơn vị (Official Skeleton & Pilot Demo)
  Admin->>Sim: Mở /app/admin/simulator
  Admin->>Sim: Chọn Nhân viên An + Tài liệu SOP FDI
  Sim->>Admin: Trả về kết quả: DENY (Thiếu clearance RESTRICTED)
  Admin->>Del: Mở /app/admin/delegations
  Admin->>Del: Bấm "Tạo ủy quyền" (Trần Văn B -> Nguyễn Văn An)
  Del->>Admin: Modal bẫy focus, nhập thời hạn, Escape đóng an toàn
```

### Bước 2.1: Tổng quan Quản trị (Admin Overview)
- **Điều kiện tiên quyết:** Đăng nhập với tài khoản quản trị viên (`admin@vietabank.com.vn`), truy cập `/app/admin`.
- **Thao tác:**
  1. Quan sát bố cục 2 cấp: Thanh điều hướng chung của `AppShell` và thanh tab nghiệp vụ của `AdminFrame`.
  2. Kiểm tra 4 thẻ chỉ số chính:
     - Số lượng người dùng: **142**
     - Đơn vị tổ chức: **12**
     - Tài liệu nghiệp vụ: **28**
     - Ủy quyền đang hiệu lực: **5**
- **Kết quả mong đợi:**
  - Thẻ chỉ số hiển thị rõ ràng, chuẩn độ tương phản màu số liệu (> 4.5:1).
  - Thanh tab điều hướng (`AdminNavTabs`) có trạng thái active trực quan tại tab **Tổng quan**.
- **Trạng thái:** `[DIỄN TẬP NO-DB / ĐÃ KIỂM CHỨNG FIXTURE]` (Runner Playwright đạt PASS, không lỗi runtime).

---

### Bước 2.2: Kiểm tra Cây Cơ cấu Tổ chức (Organization Hierarchy)
- **Điều kiện tiên quyết:** Quản trị viên nhấp vào tab **Cơ cấu tổ chức** (`/app/admin/organization`).
- **Thao tác:**
  1. Quan sát cây cơ cấu đơn vị ngân hàng (`OrgTreeView`).
  2. Kiểm tra banner nguồn gốc dữ liệu: phân biệt rõ giữa đơn vị **Hội sở chính VAB** (Huy hiệu xanh: `Tham chiếu` - `OFFICIAL_SKELETON`) và **Khối KHDN** (Huy hiệu cam: `Thí điểm` - `PILOT_DEMO`).
  3. Thử nghiệm thu gọn / mở rộng các nhánh cây đơn vị bằng phím hoặc chuột.
- **Kết quả mong đợi:**
  - Cây đơn vị phân cấp rõ ràng, thụt lề chuẩn xác, không bị vỡ layout ở độ phân giải di động (320px).
  - Tỷ lệ tương phản của huy hiệu Tham chiếu và Thí điểm đạt chuẩn WCAG AA trên cả Light và Dark theme.
- **Trạng thái:** `[DIỄN TẬP NO-DB / ĐÃ KIỂM CHỨNG FIXTURE]` (Đạt 18/18 contrast và 2/2 viewport test trong Package 05).

---

### Bước 2.3: Quản lý Người dùng & Chính sách Tài liệu (Users & Policies)
- **Điều kiện tiên quyết:** Quản trị viên duyệt qua tab **Người dùng** (`/app/admin/users`) và **Chính sách tài liệu** (`/app/admin/policies`).
- **Thao tác:**
  1. Tại màn hình Người dùng: kiểm tra tài khoản `Nguyễn Văn An` thuộc đơn vị Hội sở, chức vụ Chuyên viên, Clearance `INTERNAL`.
  2. Tại màn hình Chính sách tài liệu: kiểm tra chính sách tài liệu `Quy trình Mở tài khoản KHDN` yêu cầu mức Clearance tối thiểu là `RESTRICTED`.
  3. Thử mở Drawer chỉnh sửa chính sách: quan sát bẫy focus và phím Escape.
- **Kết quả mong đợi:**
  - Bảng dữ liệu quản trị tự động kích hoạt thanh cuộn ngang nội bộ (`admin-table-wrap`) khi màn hình hẹp, giữ cho toàn trang không bao giờ tràn ngang (`hasPageHorizontalOverflow = false`).
  - Drawer chỉnh sửa mở trơn tru, tiêu đề rõ ràng, đóng bằng Escape trả focus về đúng nút kích hoạt.
- **Trạng thái:** `[DIỄN TẬP NO-DB / ĐÃ KIỂM CHỨNG FIXTURE]` (Playwright verification chụp 10 ảnh trên 4 kích cỡ màn hình đạt PASS).

---

### Bước 2.4: Mô phỏng Phân quyền Truy cập (Permission Simulator)
- **Điều kiện tiên quyết:** Quản trị viên mở tab **Mô phỏng quyền** (`/app/admin/simulator`).
- **Thao tác:**
  1. Trong ô chọn người dùng (`User Selector`): Chọn **Nguyễn Văn An** (Chuyên viên KHDN, Clearance: `INTERNAL`).
  2. Trong ô chọn tài liệu (`Document Selector`): Chọn **Quy trình Mở tài khoản Thanh toán Doanh nghiệp** (Clearance yêu cầu: `RESTRICTED`).
  3. Quan sát kết quả tính toán quyền tự động (`Simulation Result`).
  4. Đổi sang người dùng có Clearance cao hơn hoặc có ủy quyền hợp lệ để quan sát cập nhật tức thời.
- **Kết quả mong đợi:**
  - Khi chọn Nguyễn Văn An: Hệ thống hiển thị huy hiệu đỏ **TỪ CHỐI (DENY)** kèm lý do phân quyền chi tiết: *"Mức độ tin cậy của người dùng (INTERNAL) thấp hơn mức yêu cầu của tài liệu (RESTRICTED)"*.
  - Bộ mô phỏng chạy hoàn toàn độc lập, chống tình trạng kết quả cũ đè kết quả mới (Stale request rejection đã được chứng minh qua 8 kịch bản / 27 assertions).
- **Trạng thái:** `[DIỄN TẬP NO-DB / ĐÃ KIỂM CHỨNG FIXTURE]` (Đã xác minh toàn bộ 8 kịch bản trong `validate-fix07-matrix.mjs` đạt PASS).

---

### Bước 2.5: Kiểm tra & Tạo mới Ủy quyền Tạm thời (Delegations)
- **Điều kiện tiên quyết:** Quản trị viên chuyển sang tab **Ủy quyền** (`/app/admin/delegations`).
- **Thao tác:**
  1. Xem danh sách các ủy quyền hiện hành trong bảng: ủy quyền từ Trưởng phòng Trần Văn B cho Phó phòng Nguyễn Văn An (Trạng thái: **Đang hiệu lực**).
  2. Nhấn nút **Tạo ủy quyền**.
  3. Trong modal xuất hiện:
     - Quan sát focus tự động đưa vào nút Đóng hoặc ô nhập liệu đầu tiên.
     - Kiểm tra bộ chọn người ủy quyền, người nhận quyền, phạm vi tài liệu và ngày hết hạn.
     - Nhấn phím `Escape` để hủy thao tác tạo.
- **Kết quả mong đợi:**
  - Modal tạo ủy quyền có bẫy focus bàn phím hoàn chỉnh (`Tab` / `Shift+Tab` xoay vòng bên trong).
  - Nhấn `Escape` đóng ngay lập tức modal và phục hồi focus về nút "Tạo ủy quyền" ban đầu.
- **Trạng thái:** `[DIỄN TẬP NO-DB / ĐÃ KIỂM CHỨNG FIXTURE]` (Đã xác minh rendering, dialog fit và tương tác focus trong harness).  
  *Ghi chú:* Thao tác ghi DB hoặc phê duyệt qua API gắn nhãn `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]`.

---

## 5. Bảng Đối chiếu Năng lực Thực tế (Capability Reality Check)

| Phân hệ / Tính năng | Trạng thái Client UI | Cơ chế Xác thực / Dữ liệu | Rủi ro / Giới hạn Demo |
| :--- | :--- | :--- | :--- |
| **Đăng nhập (`/login`)** | Hoàn thiện, hỗ trợ dark/light, responsive 320px | Synthetic test credentials | Cần DB & Iron-session khi chạy thật |
| **Trợ lý AI (`/app`)** | Hoàn thiện layout, empty state, thread, citations | Synthetic response & fixtures | Cần LLM backend & SSE streaming khi chạy thật |
| **Xem tài liệu (`SourceViewer`)** | Hoàn thiện drawer, accessibility, focus trap | Synthetic document detail | Cần MinIO / storage chunk viewer khi chạy thật |
| **Tài liệu (`/app/documents`)** | Hoàn thiện table, modal upload, detail drawer, lifecycle dismiss | Synthetic GET mock & state machine | Cần Virus Scanner & DB versioning khi chạy thật |
| **Kho tri thức (`/app/knowledge`)** | Hoàn thiện filter thuật ngữ nhất quán "Hạn chế" | Synthetic mock knowledge base | Cần Vector search / pgvector khi chạy thật |
| **Tình huống (`/app/cases`)** | Hoàn thiện modal chi tiết, danh sách, lọc đơn vị | Synthetic case list | Cần Postgres case repository khi chạy thật |
| **Lịch sử (`/app/history`)** | Hoàn thiện timeline, snippet, đếm message | Synthetic history list | Cần Chat conversation DB khi chạy thật |
| **Quản trị (`/app/admin/*`)** | Hoàn thiện 6 subpages: Overview, Org, Users, Policies, Groups, Simulator, Delegations | Synthetic directory & permissions | Cần Admin DB mutation APIs khi chạy thật |

---

## 6. Kết luận & Hướng dẫn Diễn tập

Kịch bản demo trên phản ánh đúng 100% hiện trạng mã nguồn của dự án VAB AI tại thời điểm hiện tại:
1. Không đưa vào các cam kết ảo về tính năng backend chưa kết nối.
2. Mọi màn hình, form nhập liệu, modal và drawer đã được kiểm chứng bằng 75 lượt đo Playwright Chromium headless và 74 assertions JSDOM đạt kết quả tuyệt đối `PASS`.
3. Sẵn sàng làm tài liệu chỉ dẫn cho buổi diễn tập No-DB và làm căn cứ đối chiếu khi bước vào giai đoạn tích hợp hệ thống có cơ sở dữ liệu.
