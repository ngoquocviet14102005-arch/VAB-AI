# Kịch bản Demo Tác vụ Nghiệp vụ VAB Intelligence — Bản thảo 05 (Draft 05)

**Dự án:** VAB AI — Trợ lý Thông minh & Phân quyền Quản trị  
**Ngày lập:** 10/11/2026 (Asia/Saigon)  
**Phạm vi:** UI/No-DB Synthetic Verification & Authenticated Integration Blueprint (Bản chuẩn hóa Fix04 theo Codex Verdict 04)  
**Tài liệu tham chiếu:** [`docs/reviews/PHASE7_PACKAGE06_GEMINI_VERIFICATION_REPORT_05.md`](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE06_GEMINI_VERIFICATION_REPORT_05.md)  
**Kho lưu trữ bằng chứng bất biến (Fix03):** [`docs/reviews/evidence/phase7-package06-verification04/`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package06-verification04/)

---

## I. Nguyên tắc và Quy ước Gắn nhãn Trạng thái

Toàn bộ các bước, thao tác và kết quả trong kịch bản demo đều được phân định minh bạch bằng hệ thống 6 nhãn chuẩn hóa:

1. `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]`: Bề mặt giao diện đã được render từ mã nguồn thật, biên dịch CSS Tailwind v4 qua Playwright Chromium headless, chụp ảnh màn hình và kiểm tra không vỡ layout / không tràn ngang (104 snapshots trên 23 bề mặt).
2. `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]`: Hành vi tương tác cơ bản (mở drawer, đóng bằng Escape, phục hồi tiêu điểm về trigger gốc, bật tắt nút gửi, toggle bộ lọc phòng ban, cảnh báo nguồn không khả dụng) đã được thực thi và xác nhận pass 100% bằng DOM assertions độc lập (`verify-interactions-and-states.mjs`). **Lưu ý: Không bao gồm kiểm tra Tab/Shift+Tab focus-trap (chỉ có trong suite Documents kế thừa từ Gói 5).**
3. `[KIỂM CHỨNG MARKUP & TỒN TẠI TARGET DUY NHẤT]`: Kiểm tra cấu trúc HTML hợp chuẩn trợ năng trong DOM thật, xác nhận phần tử liên kết và duy nhất một target tương ứng (ví dụ: Skip-Link trỏ tới duy nhất một `<main id="main-content">`).
4. `[KIỂM HỢP ĐỒNG DỮ LIỆU / MOCK]`: Kiểm tra định dạng dữ liệu theo Zod schema (`assistantResponseSchema`) hoặc phản hồi mô phỏng tại boundary handler mock (`POST /api/admin/simulator`), không thay thế cho việc thực thi bộ máy chính sách phân quyền (engine) thật.
5. `[CHỈ SOẠN KỊCH BẢN DEMO / BẢN THẢO QUY TRÌNH]`: Lời thoại trình diễn, kịch bản dẫn chuyện hoặc luồng nghiệp vụ giả lập nhằm minh họa cho người dùng; không coi đây là kết quả kiểm thử tự động độc lập nếu chưa có bộ test tương ứng.
6. `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]`: Các tác vụ liên quan đến cơ sở dữ liệu thật (PostgreSQL), cookie phiên làm việc nội bộ (`readSessionToken`), cơ chế streaming phản hồi hội thoại (`application/x-ndjson`), luồng đăng nhập / đăng xuất thực tế hoặc dịch vụ lưu trữ đối tượng khi triển khai môi trường tích hợp hoàn chỉnh.

> [!NOTE]
> Toàn bộ dữ liệu về ngân hàng, tên quy trình, khách hàng FDI, quy chế rủi ro trong tài liệu này là **dữ liệu tổng hợp thử nghiệm (synthetic)** nhằm mục đích kiểm chứng kỹ thuật và giao diện, không phải thông tin hay quy định pháp lý chính thức của Ngân hàng TMCP Việt Á.

---

## II. Khai báo Ranh giới & Bộ Dữ liệu Thử nghiệm Nhất quán

### 1. Khai báo Ranh giới Fixture Render vs Persona Nghiệp vụ
* **Ranh giới Fixture Render (104 Snapshots):** Bộ runner đo lường giao diện sử dụng đối tượng người dùng synthetic mang đồng thời vai trò `['EMPLOYEE', 'ADMIN']` và mã đơn vị `['VAB_HQ', 'CNTT']`. Điều này cho phép harness render đồng bộ cả 23 bề mặt (bao gồm cả phân hệ quản trị) trong cùng một tiến trình kiểm tra layout mà không cần phân nhánh shell. Các ảnh chụp là bằng chứng hình học và bố cục responsive synthetic; chúng **không chứng minh** rằng một người dùng chỉ có vai trò `EMPLOYEE` được phép truy cập trang quản trị hoặc phản ánh đúng hồ sơ thực tế.
* **Persona Kịch bản Demo:** Kịch bản nghiệp vụ phân định rành mạch hai chủ thể:
  1. **Chuyên viên Nguyễn Văn An (Mã: `u1`, Email: `vana@vietabank.com.vn`):** Thuộc Khối Khách hàng Doanh nghiệp (`KHDN`), Clearance `INTERNAL`, vai trò `EMPLOYEE`. Chỉ vận hành Hành trình 1 (nghiệp vụ tra cứu), và là **đối tượng được khảo sát (subject)** trong Simulator.
  2. **Quản trị viên Hệ thống (Admin Operator):** Người dùng có thẩm quyền `admin:access`, chịu trách nhiệm vận hành Hành trình 2 (quản trị, mô phỏng và ủy quyền).

### 2. Bộ Tài liệu Thử nghiệm Nhất quán
* **`review-doc` ("Quy trình Mở tài khoản Doanh nghiệp"):** Phân loại `INTERNAL`, loại `SOP`, phiên bản `1.0`. Nhất quán phân loại `INTERNAL` ở mọi endpoint (Citation, Document Detail, Policy, Danh mục).
* **`risk-doc` ("Sổ tay Quản trị Rủi ro Tín dụng & Phê duyệt Đặc biệt"):** Phân loại `RESTRICTED`, loại `MANUAL`, phiên bản `1.0`. Yêu cầu clearance tối thiểu: `RESTRICTED`.

---

## III. Chuỗi Hai Hành trình Gốc Hoàn chỉnh

```mermaid
flowchart TD
  subgraph Journey1["HÀNH TRÌNH 1: CHUYÊN VIÊN NGHIỆP VỤ (PERSONA AN)"]
    J1_1["1.1 Đăng nhập (/login)"] --> J1_2["1.2 Chào mừng & Soạn thảo"]
    J1_2 --> J1_3["1.3 Phản hồi có Căn cứ & Trích dẫn"]
    J1_3 --> J1_4["1.4 Mở SourceViewer & Đóng Escape"]
    J1_4 --> J1_5["1.5 Xem Hồ sơ Vụ việc (/app/cases)"]
    J1_5 --> J1_6["1.6 Xem Lịch sử Tra cứu (/app/history)"]
    J1_6 --> J1_7["1.7 Đăng xuất (/api/auth/logout)"]
  end

  subgraph Journey2["HÀNH TRÌNH 2: VẬN HÀNH QUẢN TRỊ (ADMIN OPERATOR)"]
    J2_1["2.1 Tổng quan Quản trị (/app/admin)"] --> J2_2["2.2 Cơ cấu Tổ chức & Người dùng"]
    J2_2 --> J2_3["2.3 Chính sách & Nhóm Hạn chế"]
    J2_3 --> J2_4["2.4 Mô phỏng Quyền (Subject An + risk-doc)"]
    J2_4 --> J2_5["2.5 Quản trị & Dự thảo Tạo Ủy quyền"]
  end
```

---

### Hành trình 1: Luồng Nghiệp vụ Chuyên viên (Employee Journey)

*Mục tiêu:* Minh họa quy trình làm việc chuẩn mực của chuyên viên tín dụng / KHDN từ khi tiếp cận hệ thống, tra cứu quy trình FDI, đối chiếu căn cứ trích dẫn, theo dõi hồ sơ tình huống và đăng xuất an toàn.

#### Bước 1.1: Tiếp cận Giao diện Đăng nhập
* **Điều kiện:** Trình duyệt chưa có phiên làm việc hợp lệ.
* **Thao tác:** Chuyên viên An truy cập địa chỉ `/login`.
* **Kết quả mong đợi:** Giao diện hiển thị form đăng nhập với nền thương hiệu VAB, trường nhập Email, Mật khẩu và nút Đăng nhập.
* **Trạng thái:**
  * Bề mặt giao diện: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`login-1440x900-light.png`, `login-320x568-light.png`).
  * Thực thi xác thực: `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]` (Trong môi trường UI/No-DB, shell nạp sẵn persona An).
* **Fallback khi diễn tập:** Mở tệp ảnh `screenshots/login-1440x900-light.png` để minh họa giao diện đăng nhập.

#### Bước 1.2: Màn hình Chào mừng & Soạn thảo Câu hỏi
* **Điều kiện:** Đã vào không gian làm việc `/app`.
* **Thao tác:**
  * Hệ thống hiển thị khối chào mừng `#chat-welcome`, 4 thẻ gợi ý tác vụ (`.chat-task`) và ô nhập câu hỏi `textarea[name="question"]`.
  * Nhấp thẻ tác vụ: Thẻ tác vụ đầu tiên điền câu hỏi mẫu về xác minh danh tính vào ô nhập; nút gửi `.chat-send` chuyển từ vô hiệu hóa (`disabled: true`) sang kích hoạt (`disabled: false`).
  * Nhập câu hỏi FDI: An có thể nhập câu hỏi cụ thể `"Quy trình mở tài khoản thanh toán cho doanh nghiệp FDI cần những hồ sơ gì?"` vào ô soạn thảo.
* **Kết quả mong đợi:** Nút gửi sáng rõ, sẵn sàng tiếp nhận câu hỏi tra cứu.
* **Trạng thái:**
  * Bố cục giao diện: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`chat-welcome-*.png`, `chat-composer-active-*.png`).
  * Kiểm chứng bật/tắt nút gửi: `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 8: `Send button disabled when query is empty` và Check 9: `Action card populates query and enables send button`).
* **Fallback khi diễn tập:** Mở tệp ảnh `screenshots/chat-composer-active-1440x900-light.png`.

#### Bước 1.3: Nhận Câu trả lời Căn cứ (Grounded Response) & Trích dẫn Nguồn
* **Điều kiện:** Câu hỏi đã được gửi đi.
* **Thao tác:** Trợ lý AI phản hồi nội dung tra cứu quy định mở tài khoản FDI đã được đối chiếu nguồn nội bộ (`conv-fdi`).
* **Kết quả mong đợi:** Đoạn phản hồi hiển thị huy hiệu "Đã đối chiếu nguồn nội bộ", nội dung hướng dẫn 4 danh mục hồ sơ FDI theo chuẩn SOP và nút chip trích dẫn `Quy trình Mở tài khoản Doanh nghiệp` (`cite-1`).
* **Hợp đồng dữ liệu:** Định dạng JSON tuân thủ `assistantResponseSchema` (`kind: "GROUNDED"`, đầy đủ 11 trường cốt lõi của `type Source` gồm `documentId`, `title`, `version`, `content`, `classification: "INTERNAL"`, `effectiveAt`, `pageNumber`, `section`, `heading`).
* **Trạng thái:**
  * Bố cục giao diện: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`chat-thread-1440x900-light.png`, `chat-thread-320x568-dark.png`).
  * Kiểm chứng hợp đồng: `[KIỂM HỢP ĐỒNG DỮ LIỆU / MOCK]` (`verify-interactions-and-states.mjs` Check 1, Check 2, Check 3).
* **Fallback khi diễn tập:** Mở tệp ảnh `screenshots/chat-thread-1440x900-light.png`.

#### Bước 1.4: Mở Trình xem Nguồn dẫn (SourceViewer) & Khôi phục Tiêu điểm qua Phím Escape
* **Điều kiện:** Đoạn hội thoại hiển thị chip nguồn `.source-chip`.
* **Thao tác:** An nhấp chuột vào `.source-chip`. Sau khi xem nội dung Mục 3.2, An nhấn phím `Escape`.
* **Kết quả mong đợi:** Ngăn kéo `SourceViewer` trượt ra từ cạnh phải với tiêu đề "Nguồn tham khảo". Khi nhấn `Escape`, ngăn kéo đóng ngay lập tức và tiêu điểm bàn phím phục hồi chuẩn xác về nút `.source-chip` ban đầu.
* **Trạng thái:**
  * Bố cục giao diện: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`source-viewer-1440x900-light.png`).
  * Tương tác mở & phục hồi tiêu điểm: `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 10: `Clicking citation chip opens SourceViewer drawer` và Check 11: `Pressing Escape closes SourceViewer and restores focus to citation chip`).
* **Fallback khi diễn tập:** Mở tệp ảnh `screenshots/source-viewer-1440x900-light.png`.

#### Bước 1.5: Xử lý Trạng thái Nguồn Không khả dụng (Unavailable State Smoke)
* **Điều kiện:** Trích dẫn tham chiếu tới tài liệu đã bị xóa hoặc không tìm thấy.
* **Kết quả mong đợi:** `SourceViewer` hiển thị khối thông báo cảnh báo `[role="alert"]` với tiêu đề "Nguồn không khả dụng" và mô tả "Nguồn không tồn tại hoặc bạn không còn quyền truy cập".
* **Trạng thái:** `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 18: `SourceViewer handles missing resource by rendering unavailable alert state`).

#### Bước 1.6: Tham chiếu Cơ sở Tri thức (`/app/knowledge`)
* **Thao tác:** An điều hướng đến `/app/knowledge` để xem các tài liệu nghiệp vụ đã lập chỉ mục.
* **Kết quả mong đợi:** Giao diện hiển thị danh sách quy trình khởi tạo `#knowledge-list` với nút mở nguồn `button[data-open-source]`. Nhấp nút "Bộ lọc" mở panel lựa chọn phòng ban mà không gây lỗi runtime.
* **Trạng thái:**
  * Bố cục giao diện: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`knowledge-1440x900-light.png`).
  * Tương tác render & mở bộ lọc: `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 15: `KnowledgeWorkspace renders initial items successfully` và Check 16: `KnowledgeWorkspace toggles filter panel without departments.map error`).
  * Trạng thái empty guidance: `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (Check 17: `KnowledgeWorkspace renders initial empty state guidance`).
  * Trạng thái đang tìm (busy) / lỗi (error): `[CHỈ SOẠN KỊCH BẢN DEMO / NOT RUN TRONG LƯỢT NO-DB]`.

#### Bước 1.7: Theo dõi Hồ sơ Vụ việc & Tình huống (`/app/cases`)
* **Thao tác:** An truy cập `/app/cases` để kiểm tra danh sách hồ sơ cần xử lý.
* **Kết quả mong đợi:** Thẻ tình huống hiển thị mã hồ sơ chuẩn `CASE-2026-001`, tiêu đề "Hồ sơ mở tài khoản công ty FDI vốn Nhật Bản" và người phụ trách "Nguyễn Văn An".
* **Trạng thái:** `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`cases-1440x900-light.png`, `cases-390x844-light.png`).
* **Fallback khi diễn tập:** Mở tệp ảnh `screenshots/cases-1440x900-light.png`.

#### Bước 1.8: Xem lại Lịch sử Hội thoại (`/app/history`)
* **Thao tác:** An truy cập `/app/history`.
* **Kết quả mong đợi:** Giao diện hiển thị danh sách các phiên tra cứu đã thực hiện (bao gồm phiên "Tư vấn mở tài khoản FDI") và trường tìm kiếm `#history-search-input`.
* **Trạng thái:** `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`history-1440x900-light.png`).
* **Fallback khi diễn tập:** Mở tệp ảnh `screenshots/history-1440x900-light.png`.

#### Bước 1.9: Đăng xuất khỏi Hệ thống
* **Thao tác:** An mở Menu Tài khoản tại `#topbar-account-btn`, chọn "Đăng xuất" (`/api/auth/logout`).
* **Kết quả mong đợi:** Phiên làm việc bị thu hồi và hệ thống điều hướng người dùng trở về màn hình `/login`.
* **Trạng thái:** `[CHỈ SOẠN KỊCH BẢN DEMO / CẦN AUTHENTICATED INTEGRATION VỀ SAU]` (Không thực hiện đăng xuất trực tiếp trên môi trường No-DB để tránh làm gián đoạn fixture state).
* **Fallback khi diễn tập:** Thuyết minh quy trình kết thúc phiên làm việc an toàn và chuyển sang tài khoản Quản trị viên.

---

### Hành trình 2: Luồng Vận hành Quản trị (Admin Operator Journey)

*Mục tiêu:* Thể hiện thẩm quyền của Quản trị viên hệ thống trong việc giám sát cơ cấu tổ chức, quản trị tài khoản, chính sách, mô phỏng quyền truy cập và xem xét hồ sơ ủy quyền.

#### Bước 2.1: Bảng Điều khiển Tổng quan Quản trị (`/app/admin`)
* **Điều kiện:** Người dùng có thẩm quyền `admin:access`.
* **Thao tác:** Quản trị viên truy cập `/app/admin`.
* **Kết quả mong đợi:** Giao diện hiển thị các thẻ số liệu vận hành: Tổng số người dùng, Tài liệu đang quản lý, Chính sách phân quyền đang hiệu lực.
* **Trạng thái:** `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`admin-overview-1440x900-light.png`).
* **Fallback khi diễn tập:** Mở tệp ảnh `screenshots/admin-overview-1440x900-light.png`.

#### Bước 2.2: Cơ cấu Tổ chức & Người dùng Hệ thống
* **Thao tác:**
  * Quản trị viên chuyển qua tab "Cơ cấu tổ chức" (`/app/admin/organization`): Cây sơ đồ hiển thị phân cấp Hội sở chính (`VAB_HQ`) và các Khối nghiệp vụ (`KHDN`, `QLRR`, `CNTT`).
  * Quản trị viên chuyển qua tab "Người dùng" (`/app/admin/users`): Bảng người dùng hiển thị danh sách nhân sự, chức danh và phòng ban.
* **Trạng thái:** `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`admin-organization-*.png`, `admin-users-*.png` trên 4 viewports và 2 themes).
* **Fallback khi diễn tập:** Mở tệp ảnh `screenshots/admin-organization-1440x900-light.png` và `admin-users-1440x900-light.png`.

#### Bước 2.3: Chính sách Phân quyền & Nhóm Hạn chế
* **Thao tác:**
  * Quản trị viên xem ma trận chính sách tại `/app/admin/policies`.
  * Quản trị viên kiểm tra danh sách nhóm kiểm soát đặc thù tại `/app/admin/restricted-groups`.
* **Trạng thái:**
  * Chính sách: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`admin-policies-1440x900-light.png`).
  * Nhóm hạn chế: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`admin-restricted-1440x900-light.png`, `admin-restricted-1024x768-light.png`, `admin-restricted-390x844-light.png` — **dùng đúng prefix `admin-restricted-` theo `screenshot-index.json`**).
* **Fallback khi diễn tập:** Mở tệp ảnh `screenshots/admin-restricted-1440x900-light.png`.

#### Bước 2.4: Mô phỏng Phân quyền (Permission Simulator) với Đối tượng An
* **Thao tác:**
  * Quản trị viên truy cập `/app/admin/simulator`. Giao diện hiển thị form chọn Người dùng (`userOptions`) và Tài liệu (`documentOptions`).
  * Quản trị viên chọn đối tượng khảo sát: Chuyên viên Nguyễn Văn An (`u1`), chọn tài liệu mục tiêu: `risk-doc` ("Sổ tay Quản trị Rủi ro Tín dụng & Phê duyệt Đặc biệt", phân loại `RESTRICTED`).
  * Quản trị viên nhấp nút "Kiểm tra truy cập": Hệ thống gửi yêu cầu `POST /api/admin/simulator` với payload `{ userId: "u1", documentId: "risk-doc" }`.
* **Kết quả đánh giá mong đợi:**
  * Quyết định: **`DENY`** (Chưa được phép truy cập).
  * Mã lý do: **`CLEARANCE_INSUFFICIENT`** (Mức bảo mật `INTERNAL` của An không đủ điều kiện truy cập tài liệu `RESTRICTED`).
  * Cấu trúc phản hồi: Đầy đủ phong bì `result: SimulationResult` chứa `decision`, `reasonCodes`, `userSummary`, `documentSummary` và các bước đánh giá.
* **Trạng thái:**
  * Giao diện form: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`admin-simulator-1440x900-light.png`).
  * Hợp đồng Mock Handler: `[KIỂM HỢP ĐỒNG DỮ LIỆU / MOCK]` (`verify-interactions-and-states.mjs` Check 19: `POST /api/admin/simulator returns valid DENY envelope for risk-doc` và Check 20: `...valid ALLOW envelope for review-doc`).
  * Luồng submit giao diện người dùng: `[KẾT QUẢ MONG ĐỢI CÓ ĐIỀU KIỆN THEO CHÍNH SÁCH DỰ THẢO / CHỈ SOẠN KỊCH BẢN]`. Không suy mock ALLOW/DENY thành quyết định quyền thật của live engine.
* **Fallback khi diễn tập:** Mở tệp ảnh `screenshots/admin-simulator-1440x900-light.png` và đối chiếu cấu trúc `SimulationResult` tại `docs/reviews/evidence/phase7-package06-verification04/interaction-summary.json`.

#### Bước 2.5: Quản trị Ủy quyền & Bản thảo Tạo Ủy quyền Mới (`/app/admin/delegations`)
* **Thao tác:**
  * Quản trị viên chuyển sang trang `/app/admin/delegations` để kiểm tra danh sách hồ sơ ủy quyền.
  * Quản trị viên nhấp nút "Tạo ủy quyền" để mở modal thiết lập ủy quyền mới.
* **Kết quả mong đợi:** Hộp thoại modal xuất hiện với tiêu đề "Thiết lập ủy quyền mới", cho phép chỉ định người ủy quyền, người nhận ủy quyền và phạm vi vai trò.
* **Ghi chú về Hiệu lực Ủy quyền:** Việc tạo ủy quyền trên giao diện là thiết lập hồ sơ ủy quyền dạng dự thảo/tích hợp (`draft/integration`). Trong cơ chế kiểm soát truy cập, ủy quyền chỉ có hiệu lực chuyển giao vai trò cụ thể khi người ủy quyền có thẩm quyền hợp lệ và không tự động miễn trừ yêu cầu clearance hay nhóm kiểm soát rủi ro.
* **Trạng thái:**
  * Bảng ủy quyền: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`admin-delegations-1440x900-light.png`).
  * Modal tạo mới: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`admin-delegations-create-1440x900-light.png`).
  * Vòng đời modal & focus trap: `[CHỈ SOẠN KỊCH BẢN DEMO / BẢN THẢO QUY TRÌNH]` (Chưa chạy assertion focus trap riêng cho modal delegation trong suite interaction Gói 6; kế thừa nguyên lý modal lifecycle từ Gói 5).
* **Fallback khi diễn tập:** Mở tệp ảnh `screenshots/admin-delegations-create-1440x900-light.png`.

---

### Hành trình Bổ trợ: Trợ năng & Cài đặt Cá nhân

#### Bước 3.1: Liên kết Chuyển nhanh đến Nội dung Chính (Skip-Link)
* **Thao tác:** Tải trang AppShell. Thẻ liên kết trợ năng `a[href="#main-content"]` nằm ở đầu cây DOM.
* **Kiểm chứng cấu trúc:**
  * Thẻ liên kết mang nhãn văn bản "Chuyển đến nội dung chính".
  * Thẻ đích `<main id="main-content">` tồn tại duy nhất trên toàn bộ giao diện (không bị trùng lặp ID).
* **Trạng thái:** `[KIỂM CHỨNG MARKUP & TỒN TẠI TARGET DUY NHẤT]` (`verify-interactions-and-states.mjs` Check 12: `AppShell markup contains single #main-content target and accessible skip-link`). Không nâng thành kiểm tra keyboard Tab navigation.

#### Bước 3.2: Menu Tài khoản & Ngăn kéo Cài đặt (`SettingsDrawer`)
* **Thao tác:** Nhấp `#topbar-account-btn`, chọn "Cài đặt tài khoản" để mở `SettingsDrawer`, sau đó nhấn `Escape`.
* **Kết quả mong đợi:** `SettingsDrawer` trượt ra cho phép xem phiên làm việc; nhấn `Escape` đóng ngăn kéo và phục hồi tiêu điểm về `#topbar-account-btn`.
* **Trạng thái:** `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 13 và Check 14).

#### Bước 3.3: Trang Cài đặt Hệ thống (`/app/settings`) & Nhật ký Kiểm toán (`/app/audit`)
* **Thao tác:** Điều hướng đến `/app/settings` và `/app/audit`.
* **Kết quả mong đợi:** Cả hai trang đều được render từ mã nguồn async server page thật. Trang Cài đặt hiển thị đầy đủ 4 thẻ thông tin nhân sự và phần bảo mật phiên; trang Kiểm toán hiển thị tiêu đề H1 và EmptyState "Chưa tải dữ liệu kiểm toán".
* **Trạng thái:**
  * Bố cục giao diện: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]` (`settings-*.png`, `audit-*.png`).
  * Thực thi server page thật: `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]` (`verify-interactions-and-states.mjs` Check 4, 5, 6, 7).

---

## IV. Bảng Tổng hợp Bằng chứng Đối soát

| Hạng mục / Bề mặt | Tệp Nguồn Sản phẩm (`src/`) | Phương pháp Kiểm chứng | Tệp Bằng chứng Đối soát (trong `evidence04`) | Kết quả Thực tế |
| :--- | :--- | :--- | :--- | :--- |
| **Đăng nhập (`/login`)** | `src/app/login/page.tsx`, `src/components/login-scene.tsx` | Playwright Multi-viewport | `login-*.png` (8 ảnh) | PASS (exit 0) |
| **Trợ lý AI — Chào mừng** | `src/components/chat-workspace.tsx` | Playwright Multi-viewport & JSDOM | `chat-welcome-*.png` (8 ảnh), Check 8 | PASS (exit 0) |
| **Trợ lý AI — Soạn thảo kích hoạt** | `src/components/chat-workspace.tsx` | Playwright Multi-viewport & JSDOM | `chat-composer-active-*.png` (8 ảnh), Check 9 | PASS (exit 0) |
| **Trợ lý AI — Hội thoại & Trích dẫn** | `src/components/chat-workspace.tsx`, `src/components/assistant-response.tsx` | Playwright Multi-viewport & Zod Contract | `chat-thread-*.png` (8 ảnh), Check 1, 2, 3 | PASS (exit 0) |
| **Trình xem Nguồn dẫn (SourceViewer)** | `src/components/source-viewer.tsx` | Playwright Snapshot & JSDOM Focus | `source-viewer-*.png` (3 ảnh), Check 10, 11 | PASS (exit 0) |
| **Nguồn dẫn Không khả dụng** | `src/components/source-viewer.tsx` | JSDOM Alert Smoke | `interaction-summary.json` (Check 18) | PASS (exit 0) |
| **Kho Tài liệu (`/app/documents`)** | `src/components/documents/documents-workspace.tsx` | Playwright Multi-viewport | `documents-*.png` (8 ảnh) | PASS (exit 0) |
| **Tài liệu — Modal Tải lên** | `src/components/documents/documents-workspace.tsx` | Playwright Multi-viewport & Kế thừa | `documents-intake-*.png` (3 ảnh), Suite Gói 5 | PASS (Kế thừa) |
| **Tài liệu — Ngăn Chi tiết** | `src/components/documents/documents-workspace.tsx` | Playwright Multi-viewport & Kế thừa | `documents-detail-*.png` (3 ảnh), Suite Gói 5 | PASS (Kế thừa) |
| **Cơ sở Tri thức (`/app/knowledge`)** | `src/components/knowledge-workspace.tsx` | Playwright Snapshot & JSDOM Filter | `knowledge-*.png` (3 ảnh), Check 15, 16, 17 | PASS (exit 0) |
| **Hồ sơ Tình huống (`/app/cases`)** | `src/components/case-workspace.tsx` | Playwright Multi-viewport | `cases-*.png` (3 ảnh) | PASS (exit 0) |
| **Lịch sử Tra cứu (`/app/history`)** | `src/components/history-workspace.tsx` | Playwright Multi-viewport | `history-*.png` (3 ảnh) | PASS (exit 0) |
| **Truy cập Bị từ chối (Forbidden)** | `src/components/states.tsx` (Error Boundary) | Playwright Multi-viewport | `forbidden-*.png` (3 ảnh: 1440, 1024, 390 light) | PASS (exit 0) |
| **Cài đặt Tài khoản (`/app/settings`)** | `src/app/app/settings/page.tsx` (Server Page) | Playwright Multi-viewport & JSDOM | `settings-*.png` (3 ảnh), Check 4, 5 | PASS (exit 0) |
| **Nhật ký Kiểm toán (`/app/audit`)** | `src/app/app/audit/page.tsx` (Server Page) | Playwright Multi-viewport & JSDOM | `audit-*.png` (3 ảnh), Check 6, 7 | PASS (exit 0) |
| **Mô phỏng Quyền (`/app/admin/simulator`)**| `src/components/admin/permission-simulator-view.tsx` | Playwright Snapshot & Mock Contract | `admin-simulator-*.png` (3 ảnh), Check 19, 20 | PASS (exit 0) |
| **Quản trị — Nhóm Hạn chế** | `src/components/admin/restricted-groups-view.tsx` | Playwright Multi-viewport | `admin-restricted-*.png` (3 ảnh: 1440, 1024, 390 light) | PASS (exit 0) |
| **Quản trị Ủy quyền (`/app/admin/delegations`)**| `src/components/admin/delegations-view.tsx` | Playwright Multi-viewport | `admin-delegations-*.png` (3 ảnh) | PASS (exit 0) |
| **Ủy quyền — Modal Tạo mới** | `src/components/admin/delegations-view.tsx` | Playwright Multi-viewport | `admin-delegations-create-*.png` (3 ảnh)| PASS (exit 0) |
| **Độ tương phản màu sắc (Contrast)** | Toàn bộ giao diện | Đo lường Chuyên biệt Gói 5 | `PHASE7_PACKAGE05_CODEX_VERDICT_04.md` | `[KẾ THỪA GÓI 5: 18/18 PASS]` |
| **Bảo toàn Mã nguồn Sản phẩm** | 252 tệp trong `src/` | Hash SHA-256 đối soát tuyệt đối | `preservation-audit.json` | 100% Khớp, 0 tệp đổi |
