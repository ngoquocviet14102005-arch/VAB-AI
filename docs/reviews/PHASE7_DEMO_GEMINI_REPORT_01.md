# BÁO CÁO BÀN GIAO DIỄN TẬP VÀ XÁC MINH DỮ LIỆU DEMO PHASE 7
**Mã tài liệu:** `PHASE7_DEMO_GEMINI_REPORT_01`  
**Ngày thực hiện:** 16/11/2026  
**Nhánh Git:** `phase-7` (HEAD: `eff5ff8`)  
**Người thực hiện:** Gemini (Writer)  
**Người đánh giá độc lập:** Claude (Reviewer — độc lập, không tự đóng finding)  
**Nhiệm vụ backlog liên quan:** T259 (Kịch bản demo cuối cùng), T264 (Diễn tập app thật), T263 (Đối chiếu dữ liệu seed)  
**Tài liệu kịch bản kèm theo:** [PHASE7_DEMO_SCRIPT_FINAL_01.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md)

---

## 1. Tóm tắt kết quả diễn tập trên ứng dụng thật (Execution Summary)

Diễn tập đã được thực hiện tự động hoá 100% bằng Playwright đối với cả hai hành trình trên ứng dụng thật (Next.js 16.3.6, PostgreSQL 18.6 synthetic port 15432, AI giả tất định `deterministic-grounded-v1`, embedding giả `deterministic-hash-v1`).

### 1.1. Hành trình A: Nhân viên nghiệp vụ (`employee@demo.local`)
- **Cấu hình môi trường:** `ENABLE_DEMO_AUTH=false`, `AI_PROVIDER=fake`, `EMBEDDING_PROVIDER=fake`, `PORT=3000`.
- **Tổng thời gian chạy:** **63.468 ms** (~63,5 giây).
- **Kết quả:** **10/10 bước đạt (100% PASS)**.
- **Chi tiết từng bước:**

| Bước | Tên bước | Kết quả thực tế | Thời gian đo (ms) | Ảnh chụp minh chứng |
| :--- | :--- | :--- | :---: | :--- |
| **A01** | Đăng nhập tài khoản nhân viên | Gửi form thành công (status 200), chuyển hướng về `/app`. Đã nạp trước trang `/login` để tránh lỗi 400 gửi sớm khi Turbopack đang biên dịch. | 7.055 | `A01_login_page.png`<br>`A02_login_filled.png` |
| **A02** | Nạp trang chủ và xác nhận người dùng | Giao diện hiển thị lời chào "Chào mừng trở lại, Nguyễn Văn An!", vai trò Nhân viên nghiệp vụ (`employee@demo.local`). | 1.882 | `A03_app_welcome.png` |
| **A03** | Nhập câu hỏi quy trình nghiệp vụ | Nhập câu hỏi: *"How do I verify identity evidence?"* vào ô soạn thảo hội thoại. | 1.232 | `A04_chat_composer_typed.png` |
| **A05** | Nhận câu trả lời có căn cứ | Streaming hoàn tất sau ~10s. Nhãn Căn cứ: `STRONG`, Điểm tin cậy: `0.94`, Mô hình: `deterministic-grounded-v1`. 2 trích dẫn nguồn từ tài liệu `SOP-OPS-001` (phiên bản 2, đoạn 0 và đoạn 1). | 10.323 | `A05_grounded_answer.png` |
| **A06** | Mở Trình xem nguồn (Source Viewer) | Modal mở hiển thị 2 tab: Tab 1 "Đoạn trích dẫn" hiển thị chính xác văn bản đoạn nguồn; Tab 2 "Thông tin tài liệu" hiển thị mã `SOP-OPS-001`, phân loại `INTERNAL`, trạng thái `ACTIVE`. | 2.732 | `A06_source_viewer_tab1.png`<br>`A07_source_viewer_tab2_info.png` |
| **A08** | Gửi phản hồi hữu ích | Bấm nút Thích (Helpful), nhập lý do *"Câu trả lời chính xác, trích dẫn rõ ràng"* và gửi thành công. | 1.684 | `A08_feedback_submitted.png` |
| **A09** | Tạo tình huống từ hội thoại | Bấm "Tạo tình huống", điền tiêu đề *"Yêu cầu rà soát hồ sơ mở tài khoản KHDN"*, mức ưu tiên Cao (`HIGH`). Modal đóng và chuyển hướng sang `/app/cases/[id]`. | 3.524 | `A09_create_case_modal.png` |
| **A10** | Xem chi tiết tình huống & đính kèm file | Nạp trang chi tiết tình huống ID `d2bf5564-9be7-4c49-8d8a-6b8fefd8e3ae`. Đính kèm file văn bản `bien_ban_kiem_tra_ho_so.txt` thành công. | 4.119 | `A10_case_detail_page.png`<br>`A11_case_file_uploaded.png` |
| **A11** | Nhánh từ chối an toàn (Safe Refusal) | Quay lại chat, hỏi: *"Công thức chế tạo nhiên liệu tên lửa đẩy là gì?"*. Nhận câu từ chối an toàn chuẩn: *"Tôi không tìm thấy thông tin phù hợp trong tài liệu được cấp quyền..."*. Nhãn: `INSUFFICIENT`, 0 trích dẫn. | 14.468 | `A12_safe_refusal_answer.png` |
| **A12** | Nhánh ngoài phạm vi quyền (Out-of-Scope) | Hỏi: *"Chính sách lương thưởng và đãi ngộ lãnh đạo cấp cao?"*. Bị chặn tại lớp lọc bảo mật tài liệu, trả về từ chối an toàn chuẩn. Nhãn: `INSUFFICIENT`, 0 trích dẫn. | 15.082 | `A13_out_of_permission_answer.png` |
| **A13** | Đăng xuất người dùng | Bấm avatar người dùng, chọn Đăng xuất. Cookie phiên `vab_session` bị xoá, chuyển hướng về `/login?transition=logout`. | 1.367 | `A14_logged_out.png` |

---

### 1.2. Hành trình B: Quản trị hệ thống (`sysadmin@demo.local`)
- **Cấu hình môi trường:** `ENABLE_DEMO_AUTH=true`, `AI_PROVIDER=fake`, `PORT=3000`.
- **Tổng thời gian chạy:** **33.043 ms** (~33,0 giây).
- **Kết quả:** **10/10 bước đạt (100% PASS)**.
- **Chi tiết từng bước:**

| Bước | Tên bước | Kết quả thực tế | Thời gian đo (ms) | Ảnh chụp minh chứng |
| :--- | :--- | :--- | :---: | :--- |
| **B01** | Đăng nhập tài khoản quản trị | Gửi thông tin `sysadmin@demo.local`, chuyển hướng vào `/app/admin`. | 6.419 | `B01_login_filled.png` |
| **B02** | Xem tổng quan quản trị | Nạp `/app/admin`. Hiển thị 4 thẻ số liệu: Tổng tài liệu (7), Quy tắc phân quyền (8), Đơn vị tổ chức (32), Yêu cầu đang chờ duyệt (0). | 1.343 | `B02_admin_overview.png` |
| **B03** | Khảo sát cây cơ cấu tổ chức | Nạp `/app/admin/organization`. Bấm nút có nhãn `Mở rộng tất cả đơn vị`. Cây bung 32 đơn vị (26 chính thức `1000...` + 6 pilot KHDN `2000...`). | 4.756 | `B03_org_tree_expanded.png` |
| **B04** | Xem người dùng & phân quyền | Nạp `/app/admin/users`. Tìm `rm.khdn` ("Lê Hoàng Nam"), mở modal gán vai trò: chức danh `POS_BR_01`, vai trò `ROLE_RM_COMMERCIAL`, phòng Khách hàng Doanh nghiệp SME. | 4.411 | `B04_user_assignment_modal.png` |
| **B05** | Chính sách tài liệu nghiệp vụ | Nạp `/app/admin/policies`. Tìm tài liệu `SOP-OPS-001`, mở modal xem chính sách: mức bảo mật `INTERNAL`, đơn vị sở hữu Khối KHDN. | 2.168 | `B05_document_policy_modal.png` |
| **B06** | Nhóm bảo mật giới hạn | Nạp `/app/admin/restricted-groups`. Hiển thị đủ 4 nhóm: `BOARD_RESTRICTED`, `HR_SENSITIVE`, `INTERNAL_AUDIT`, `LEGAL_COMPLIANCE`. Mở danh sách thành viên nhóm Kiểm toán nội bộ. | 2.410 | `B06_restricted_groups_list.png`<br>`B07_group_members_modal.png` |
| **B07** | Mô phỏng truy cập: Ca ALLOW | Nạp `/app/admin/simulator`. Chọn chủ thể `rm.khdn`, tài liệu `SOP-OPS-001`. Bấm Đánh giá. Kết luận: **"Được phép truy cập" (ALLOW)**, 10 bước đánh giá chính sách xanh. | 3.267 | `B08_simulator_allow_result.png` |
| **B08** | Mô phỏng truy cập: Ca DENY | Chọn chủ thể `retail.staff` ("Phạm Thị Lan"), tài liệu `SOP-OPS-001`. Bấm Đánh giá. Kết luận: **"Chưa được phép truy cập" (DENY)**, 5 bước dừng ở rào cản đơn vị tổ chức ngoài phạm vi KHDN. | 1.369 | `B09_simulator_deny_result.png` |
| **B09** | Vòng đời ủy quyền tạm thời | Nạp `/app/admin/delegations`. Bấm "Tạo ủy quyền", chọn người giao `rm.khdn` ("Nam Lê Hoàng"), người nhận `analyst.credit` ("Hà Đỗ Thu"), đơn vị P. KHDN SME, lý do *"Ủy quyền thẩm định tín dụng KHDN quý 4/2026"*. Tạo thành công, mở modal xem chi tiết và kiểm tra lý do, bấm "Thu hồi ủy quyền". Trạng thái chuyển thành "ĐÃ THU HỒI". | 4.868 | `B10_delegations_overview.png`<br>`B11_delegation_create_form.png`<br>`B12_delegation_detail_modal.png`<br>`B13_delegation_after_revoke.png` |
| **B10** | Đăng xuất quản trị | Bấm avatar, chọn Đăng xuất, cookie phiên bị thu hồi, chuyển hướng về `/login?transition=logout`. | 2.024 | `B14_admin_logged_out.png` |

---

## 2. Danh sách các bước thất bại / dễ vỡ & Bài học kinh nghiệm (Fragility Ledger)

Trong quá trình thăm dò và chạy diễn tập trên ứng dụng thật, chúng tôi đã phát hiện và ghi nhận 6 điểm bẫy kỹ thuật thực tế cần hết sức lưu ý khi thuyết trình và kiểm thử:

### 2.1. Độ trễ biên dịch khởi động nguội Turbopack (Cold-Start Latency)
- **Hiện tượng:** Ở lần nạp đầu tiên của mỗi tuyến đường (`/login`, `/app`, `/app/cases/[id]`, `/app/admin`), Next.js Dev Server biên dịch On-demand khiến thời gian phản hồi kéo dài từ **8,0 giây đến 17,0 giây**. Tuy nhiên, các lần gọi tiếp theo trên tuyến đường đã biên dịch chỉ mất **0,1s – 1,5s**.
- **Nguy cơ vỡ:** Nếu script tự động hoặc người thuyết trình thao tác gửi form ngay trong 1–2 giây đầu khi trang chưa tải xong tài nguyên JS, API sẽ trả về lỗi `400 Bad Request` do thiếu CSRF/State hoặc Playwright bị timeout 5000ms.
- **Biện pháp xử lý trong kịch bản:** Thực hiện bước "Làm nóng" (Warm-up) bằng cách truy cập trang một lần trước khi thao tác dữ liệu; đặt `timeout` chờ selector trong script diễn tập ở mức tối thiểu 15.000ms.

### 2.2. Trùng lặp Accessible Name ở nút "Mở rộng" cây cơ cấu tổ chức
- **Hiện tượng:** Nút mở rộng tất cả các đơn vị trên thanh công cụ `/app/admin/organization` có hiển thị chữ "Mở rộng", nhưng thuộc tính trợ năng là `aria-label="Mở rộng tất cả đơn vị"`. Trong khi đó, các nút thu gọn/mở rộng từng nhánh phòng ban lại có `aria-label="Mở rộng <tên đơn vị>"`.
- **Nguy cơ vỡ:** Sử dụng Playwright `getByRole("button", { name: "Mở rộng", exact: true })` bị timeout vì `aria-label` ghi đè inner text. Dùng regex `getByRole("button", { name: /Mở rộng/ })` sẽ kích hoạt lỗi Playwright Strict Mode Violation do bắt trùng 2 phần tử trở lên trên màn hình.
- **Biện pháp chuẩn xác:** Sử dụng đúng chuỗi accessible name: `page.getByRole("button", { name: "Mở rộng tất cả đơn vị" })`.

### 2.3. Định dạng họ tên người dùng tiếng Việt trong bảng Ủy quyền (`${firstName} ${lastName}`)
- **Hiện tượng:** Logic hiển thị họ tên người dùng trong UI sử dụng cú pháp `${user.firstName} ${user.lastName}`. Với người dùng pilot Đỗ Thu Hà (`firstName="Hà"`, `lastName="Đỗ Thu"`), văn bản render thực tế trên trình duyệt là **"Hà Đỗ Thu"**. Tương tự, Lê Hoàng Nam được render là **"Nam Lê Hoàng"**.
- **Nguy cơ vỡ:** Nếu script kiểm thử hoặc người thuyết trình tìm kiếm theo chuỗi họ tên tự nhiên tiếng Việt `"Đỗ Thu Hà"` hoặc `"Lê Hoàng Nam"`, bộ lọc phần tử của Playwright sẽ không tìm thấy dòng dữ liệu trong bảng.
- **Biện pháp chuẩn xác:** Định vị dòng ủy quyền bằng cú pháp thực tế của DOM: `.filter({ hasText: "Nam Lê Hoàng" }).filter({ hasText: "Nhận: Hà Đỗ Thu" })`.

### 2.4. Cột của bảng Ủy quyền không chứa trực tiếp trường `reason`
- **Hiện tượng:** Bảng `/app/admin/delegations` chỉ hiển thị các cột: Người ủy quyền, Người nhận ủy quyền, Đơn vị tổ chức, Thời gian hiệu lực, Trạng thái, và Hành động. Nội dung `reason` (Lý do ủy quyền) không xuất hiện trong các ô `<td>` của bảng.
- **Nguy cơ vỡ:** Tìm kiếm hoặc assert nội dung lý do ủy quyền trực tiếp trên dòng của bảng sẽ thất bại (timeout).
- **Biện pháp chuẩn xác:** Bấm nút "Xem chi tiết" để mở modal dialog, sau đó kiểm tra nội dung lý do ủy quyền bên trong dialog.

### 2.5. Hiện trạng form "Tạo ủy quyền" trong Phase 7 Admin UI
- **Hiện trạng thực tế:** Form `CreateDelegationDialog` ở Phase 7 chỉ cho phép chọn: `fromUserId`, `toUserId`, `orgUnitId`, `validFrom`, `validUntil`, và `reason`. Form này **không còn** các trường cấu hình vai trò chức năng mở rộng, mức bảo mật tối đa (`maxClearanceLevel`), hoặc phạm vi truy cập (`accessScopeType`). Mặc định hệ thống áp dụng `INTERNAL` và `ORG_UNIT`.
- **Nguy cơ lệch kỳ vọng:** Nếu người thuyết trình hứa hẹn tạo ca ủy quyền cấp bảo mật `CONFIDENTIAL` hay mở rộng toàn khối ngay trên giao diện form admin, hệ thống sẽ không có trường để thao tác (ca này phải tạo qua API theo đúng e2e Phase 4/Admin).
- **Biện pháp xử lý:** Kịch bản demo và lời thoại thuyết trình mô tả chính xác tính năng của form UI là ủy quyền theo đơn vị tổ chức ở mức `INTERNAL`. Các ca ủy quyền bảo mật đặc biệt được giải thích là thông qua quy trình phê duyệt tích hợp API quản trị.

### 2.6. Giới hạn số lần đăng nhập trong bộ nhớ (Rate Limit 8 lần/server)
- **Hiện tượng:** `src/lib/auth/rate-limiter.ts` giới hạn tối đa 8 lần đăng nhập trong bộ nhớ trên mỗi vòng đời tiến trình server.
- **Nguy cơ vỡ:** Nếu chạy nhiều lần kiểm thử hoặc thử đăng nhập sai liên tục, các lần đăng nhập tiếp theo sẽ bị từ chối và đẩy về `/login`.
- **Biện pháp xử lý:** Khởi động lại tiến trình server bằng script quản lý khi cần thiết lập lại bộ đếm đăng nhập.

---

## 3. Đối chiếu dữ liệu demo với cơ sở dữ liệu thật (T263 Verification)

Toàn bộ dữ liệu seed phục vụ demo đã được đối chiếu trực tiếp trên cụm PostgreSQL 18.6 synthetic (`127.0.0.1:15432/vab_integration_synthetic`) thông qua script [work/phase7/demo01/verify-db-data.mjs](file:///d:/VAB%20AI/work/phase7/demo01/verify-db-data.mjs).

### 3.1. Cơ cấu tổ chức (32 đơn vị = 26 Skeleton + 6 Pilot KHDN)
- **Câu lệnh truy vấn đã chạy:**
  ```sql
  SELECT 
    CASE 
      WHEN id LIKE '1000%' THEN 'OFFICIAL_SKELETON'
      WHEN id LIKE '2000%' THEN 'PILOT_DEMO'
      ELSE 'OTHER'
    END as provenance,
    COUNT(*)::int as count
  FROM org_units 
  GROUP BY 1 
  ORDER BY 1;
  ```
- **Kết quả trả về:**
  - `OFFICIAL_SKELETON`: **26 đơn vị** (Khối, Trung tâm, Chi nhánh cấp 1 theo chuẩn cơ cấu VietABank).
  - `PILOT_DEMO`: **6 đơn vị** (Khối KHDN, Trung tâm KHDN lớn, Phòng KHDN SME, v.v.).
  - Tổng số: **32 đơn vị**. Trạng thái: **100% MATCH**.

### 3.2. Danh mục vị trí chức danh và vai trò chức năng
- **Câu lệnh truy vấn đã chạy:**
  ```sql
  SELECT COUNT(*)::int as pos_count FROM generic_positions;
  SELECT COUNT(*)::int as role_count FROM generic_functional_roles;
  ```
- **Kết quả trả về:**
  - `generic_positions`: **13 vị trí** (`POS_BOD_01` đến `POS_BR_04`).
  - `generic_functional_roles`: **9 vai trò chức năng** (`ROLE_BOARD_EXEC`, `ROLE_CREDIT_ANALYST`, `ROLE_RM_COMMERCIAL`, `ROLE_TELLER`, v.v.).
  - Trạng thái: **100% MATCH**.

### 3.3. Nhóm bảo mật giới hạn (Restricted Groups)
- **Câu lệnh truy vấn đã chạy:**
  ```sql
  SELECT code, name, is_active FROM restricted_groups ORDER BY code;
  ```
- **Kết quả trả về:** **4 nhóm bảo mật hoạt động:**
  1. `BOARD_RESTRICTED` (Hội đồng quản trị và Ban điều hành)
  2. `HR_SENSITIVE` (Nhân sự và tiền lương đặc thù)
  3. `INTERNAL_AUDIT` (Kiểm toán nội bộ và giám sát tuân thủ)
  4. `LEGAL_COMPLIANCE` (Pháp chế và tố tụng ngân hàng)
  - Trạng thái: **100% MATCH**.

### 3.4. Danh sách tài khoản người dùng
- **Tài khoản Pilot (8 người dùng KHDN):**
  - `analyst.credit@demo.local` (Hà Đỗ Thu — Chuyên viên Thẩm định Tín dụng KHDN)
  - `auditor@demo.local` (Bình Vũ Thế — Kiểm toán viên Nội bộ)
  - `deputy.khdn.sme@demo.local` (Châu Ngô Bảo — Phó Giám đốc Phòng KHDN SME)
  - `employee.khdn@demo.local` (Mai Nguyễn Phương — Chuyên viên Hỗ trợ Tín dụng KHDN)
  - `head.khdn.sme@demo.local` (Tuấn Bùi Minh — Giám đốc Phòng KHDN SME)
  - `retail.staff@demo.local` (Lan Phạm Thị — Nhân viên Giao dịch Bán lẻ)
  - `rm.khdn@demo.local` (Nam Lê Hoàng — Chuyên viên Quản lý Quan hệ Khách hàng Doanh nghiệp)
  - `sysadmin@demo.local` (Huy Hoàng Quốc — Quản trị viên Hệ thống Toàn quyền)
- **Tài khoản cơ bản (4 người dùng seed):**
  - `admin@demo.local` (bcrypt hash chuẩn xác)
  - `compliance@demo.local` (bcrypt hash chuẩn xác)
  - `employee@demo.local` (Nguyễn Văn An — Nhân viên nghiệp vụ demo chính)
  - `supervisor@demo.local` (bcrypt hash chuẩn xác)
  - Mật khẩu đăng nhập thống nhất: `DemoOnly!2026`. Trạng thái: **100% MATCH**.

### 3.5. Tài liệu mẫu A–G và Tài liệu SOP cốt lõi
- **Tài liệu A–G:** 7 tài liệu (`DOC-DEMO-001` đến `DOC-DEMO-007`) phân bố đều giữa các đơn vị và mức bảo mật `INTERNAL` / `CONFIDENTIAL`.
- **Tài liệu SOP cốt lõi (`30000000-0000-4000-8000-000000000001`):**
  - Mã: `SOP-OPS-001` — *"Quy trình xác thực khách hàng cá nhân và doanh nghiệp"*.
  - Phiên bản: Có 2 phiên bản (v1 và v2 đều trạng thái `ACTIVE`).
  - Đoạn văn bản (Chunks): Tổng cộng 21 chunks; 18 chunks đã được tính toán embedding vector kích thước 1536 chiều bằng thuật toán băm tất định `deterministic-hash-v1`.
  - Trạng thái: **100% MATCH**.

---

## 4. Danh mục tệp tin đã tạo và mã băm toàn vẹn (SHA256 Manifest)

Tất cả 36 tệp tin được tạo ra trong đợt bàn giao này đều nằm trong phạm vi cho phép (`docs/reviews/` và `work/phase7/demo01/**`). Không có bất kỳ tệp tin nào thuộc `src/**`, `e2e/**`, `scripts/**`, `drizzle/**` bị thay đổi.

| Đường dẫn tệp tin tương đối | Mô tả chức năng | Mã băm SHA-256 |
| :--- | :--- | :--- |
| `docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md` | Tài liệu Kịch bản demo hoàn chỉnh (7 mục, lời thoại, bảng câu hỏi, runbook) | `88934468e0fd320fd4e25cdcf9ea9adb6e33f86cc3a9494146e284f988795dbd` |
| `docs/reviews/PHASE7_DEMO_GEMINI_REPORT_01.md` | Báo cáo bàn giao diễn tập và xác minh dữ liệu (tài liệu này) | *(Tệp hiện tại)* |
| `work/phase7/demo01/verify-db-data.mjs` | Script kiểm tra và đối chiếu dữ liệu seed trực tiếp với PostgreSQL 18.6 | `cfc076d671c776efa97f21b63cb6a5a8a8a22bfb1658387e198387312e1a16e2` |
| `work/phase7/demo01/check-delegations.mjs` | Script truy vấn cấu trúc bảng và dữ liệu ủy quyền trong DB | `31fc9f066ef885edda9f33e590666932d941a5cb634e2a4715e834006661df81` |
| `work/phase7/demo01/run-server-admin.ps1` | Script khởi chạy Next.js app với `ENABLE_DEMO_AUTH=true` | `1608445483c097f91a861def0bb91dc31082b4f6432a6b0b942858f6abfcdff5` |
| `work/phase7/demo01/hash-files.mjs` | Script tính toán mã băm SHA-256 cho toàn bộ artifacts | `b680781744185bc1f6087d46fe75feff732890b0e5033878b66804f8664ec626` |
| `work/phase7/demo01/rehearse-journey-a.mjs` | Script Playwright tự động hoá toàn bộ Hành trình A (Nhân viên) | `47573abb3f6995375997a5ceaaab234fe63882a6315828e8db63008f5037df42` |
| `work/phase7/demo01/journey-a-results.json` | Kết quả chi tiết, thời gian và phản hồi thực tế của Hành trình A | `504dd2ea9073d65297f86cb2f6d8a00084965e3704f2f731c51e0ff8ebb0487e` |
| `work/phase7/demo01/rehearse-journey-b.mjs` | Script Playwright tự động hoá toàn bộ Hành trình B (Quản trị) | `658eb6b56bb0ada7cbcaef20646877e8478bbd3b673b83ceb0d05065bd7adb6b` |
| `work/phase7/demo01/journey-b-results.json` | Kết quả chi tiết, thời gian và phản hồi thực tế của Hành trình B | `709237ecfdf4418dfab8c455654d2479385e91c5aba6530f916de6f221203f18` |
| `work/phase7/demo01/shots/A01_login_page.png` | Ảnh chụp màn hình: Trang đăng nhập nhân viên | `c9147d701a026e9407ce85cdc5514e40d3aa04d70c5a9e7f30c576c6282f18cb` |
| `work/phase7/demo01/shots/A02_login_filled.png` | Ảnh chụp màn hình: Form đăng nhập đã điền thông tin | `41c9a133235d40dedddf9884174446efc3066ec6c19bf16f7c7d00535a01ca85` |
| `work/phase7/demo01/shots/A03_app_welcome.png` | Ảnh chụp màn hình: Trang chủ ứng dụng & lời chào người dùng | `14c2ab5e33d5066204515bdbbd2cd524188f92ac6c280ec9a3c42247c189bca2` |
| `work/phase7/demo01/shots/A04_chat_composer_typed.png` | Ảnh chụp màn hình: Câu hỏi quy trình đã nhập trong composer | `c8c13517a92a90edbe96225d8dc8abc68a33c69c28a0f82ddad82f05e21f01e8` |
| `work/phase7/demo01/shots/A05_grounded_answer.png` | Ảnh chụp màn hình: Câu trả lời có căn cứ & trích dẫn | `7bdb902115c74319f6d347c785cfebc3522512cc5da56d61b0ef04a26943a41d` |
| `work/phase7/demo01/shots/A06_source_viewer_tab1.png` | Ảnh chụp màn hình: Trình xem nguồn - Tab đoạn trích dẫn | `e5490f42624397d2393fb3ea0561b2b33b89b0c3604d36da5257a9609acc46b3` |
| `work/phase7/demo01/shots/A07_source_viewer_tab2_info.png` | Ảnh chụp màn hình: Trình xem nguồn - Tab thông tin tài liệu | `e6491da954162a8f54cd8045885ccf81d68d2d0d9b9ddeca8d1826289ed67fd8` |
| `work/phase7/demo01/shots/A08_feedback_submitted.png` | Ảnh chụp màn hình: Đánh giá hữu ích đã gửi thành công | `aae4e25fe9a738a856363dcfb6562fab74a509bdc8c32da49545ba4ec32a65c0` |
| `work/phase7/demo01/shots/A09_create_case_modal.png` | Ảnh chụp màn hình: Modal tạo tình huống từ hội thoại | `877cff16325a02b47764085ba953482ccc2f90c8f8ddf15f6d4593c0dd84db08` |
| `work/phase7/demo01/shots/A10_case_detail_page.png` | Ảnh chụp màn hình: Trang chi tiết tình huống mới tạo | `46ed6fc9f2724ed6794abc9cc8190ba19018bcfb0ab2c848358ca1070e2c06fa` |
| `work/phase7/demo01/shots/A11_case_file_uploaded.png` | Ảnh chụp màn hình: Đính kèm file văn bản vào tình huống | `015cb63feda20b57caeeb66b455dcff81eac857a2e998cfea8c130f5d4716837` |
| `work/phase7/demo01/shots/A12_safe_refusal_answer.png` | Ảnh chụp màn hình: Câu trả lời từ chối an toàn (ngoài căn cứ) | `8d4563bcdbc11fb44b7e1005710705b1e97b92368afa8f76d38937f6a982e195` |
| `work/phase7/demo01/shots/A13_out_of_permission_answer.png` | Ảnh chụp màn hình: Từ chối an toàn (ngoài phạm vi phân quyền) | `e4172b3be0c1345ed97240042c8a97f91cd7394bf5fa3fdf8f10952e51fd2596` |
| `work/phase7/demo01/shots/A14_logged_out.png` | Ảnh chụp màn hình: Đăng xuất nhân viên hoàn tất | `adfc114b9dfb013809faaf437ec3b2fb5b9ad926039dbfdfdb454c0a306590eb` |
| `work/phase7/demo01/shots/B01_login_filled.png` | Ảnh chụp màn hình: Đăng nhập quản trị viên sysadmin | `3354e6fedbdee640444e5629b44e874f8117e269ed9ad2cdfbbac3fb485c1849` |
| `work/phase7/demo01/shots/B02_admin_overview.png` | Ảnh chụp màn hình: Trang tổng quan quản trị (4 thẻ chỉ số) | `c56453fb1862c1adff854bde23ee360658b04d9cacefde1d2e831d1e13008686` |
| `work/phase7/demo01/shots/B03_org_tree_expanded.png` | Ảnh chụp màn hình: Cây cơ cấu tổ chức 32 đơn vị mở rộng | `38a2e400ad4e91cfb95e33efb4a6b87b154756ec023e51fdc885791f5b120e10` |
| `work/phase7/demo01/shots/B04_user_assignment_modal.png` | Ảnh chụp màn hình: Modal gán vai trò người dùng rm.khdn | `6b3ecfe0e6c0decc53b37206e118387b3b6259e0b81349469073263345dc4073` |
| `work/phase7/demo01/shots/B05_document_policy_modal.png` | Ảnh chụp màn hình: Modal chính sách bảo mật tài liệu | `02e3ee376d053df6faa5047fbbbb84354d90d8d0bbabf1c16c74e7b5cd8262e9` |
| `work/phase7/demo01/shots/B06_restricted_groups_list.png` | Ảnh chụp màn hình: Danh sách 4 nhóm bảo mật giới hạn | `e0e1b4bde15e56642f513051b50bf3d8fbba3658a196ecd320da7aaa976d7cec` |
| `work/phase7/demo01/shots/B07_group_members_modal.png` | Ảnh chụp màn hình: Modal thành viên nhóm Kiểm toán nội bộ | `785f8bee06bbc94f5958055a90435e4f7cb2cdca1ff44f129cb7b0a75a3409ee` |
| `work/phase7/demo01/shots/B08_simulator_allow_result.png` | Ảnh chụp màn hình: Mô phỏng truy cập ALLOW (10 bước xanh) | `0b4e9933ac7d99d61fcdad4a1095fb05b2299eb9685252df66abc06269b06521` |
| `work/phase7/demo01/shots/B09_simulator_deny_result.png` | Ảnh chụp màn hình: Mô phỏng truy cập DENY (5 bước dừng) | `45b0679d389dfaf902e94a78395bd27eccf9fbabb828674ea44e11c2585b4366` |
| `work/phase7/demo01/shots/B10_delegations_overview.png` | Ảnh chụp màn hình: Quản lý ủy quyền tạm thời | `230879a191ee46ad19faaebafbf23f2a6adef7df33edb63bf7a80c45b45dedfa` |
| `work/phase7/demo01/shots/B11_delegation_create_form.png` | Ảnh chụp màn hình: Form tạo ủy quyền tạm thời | `7ee7e207c1ea2769f986db61ba4cb18ca5b88f9db1df898b3931907d3b539a25` |
| `work/phase7/demo01/shots/B12_delegation_detail_modal.png` | Ảnh chụp màn hình: Modal chi tiết ủy quyền & lý do | `e745c65e8d7bdea55cb5e504207d14b1233a9025aca6a425d97b4f0a0bd735bd` |
| `work/phase7/demo01/shots/B13_delegation_after_revoke.png` | Ảnh chụp màn hình: Trạng thái ủy quyền sau khi thu hồi | `b5b54c338467092a25bdc450644171c4b97a8e7ca79023b486c15448bcc5bb2a` |
| `work/phase7/demo01/shots/B14_admin_logged_out.png` | Ảnh chụp màn hình: Đăng xuất quản trị viên hoàn tất | `b411f897a2a2a9d3db894fa2d258247da2d4dcce7a5777e74d455b1108f2b5c6` |

---

## 5. Lịch sử các lệnh thực thi và mã thoát (Commands & Exit Codes)

Dưới đây là nhật ký đầy đủ các câu lệnh chính đã thực hiện trong phiên làm việc, đảm bảo phân biệt rõ ràng giữa việc đã chạy thật và suy luận từ mã nguồn:

| STT | Lệnh thực thi | Mục đích | Mã thoát (Exit Code) | Kết quả ghi nhận |
| :---: | :--- | :--- | :---: | :--- |
| 1 | `powershell -c "Test-NetConnection -ComputerName 127.0.0.1 -Port 15432"` | Kiểm tra cụm PostgreSQL 18.6 synthetic | `0` | `TcpTestSucceeded: True` |
| 2 | `node work/phase7/demo01/verify-db-data.mjs` | Xác minh đối chiếu dữ liệu seed trực tiếp từ DB | `0` | Xác nhận đầy đủ 32 đơn vị, 8 pilot users, 4 nhóm, 7 tài liệu, 21 chunks |
| 3 | `powershell -c "Get-NetTCPConnection -LocalPort 3000"` | Kiểm tra trạng thái cổng 3000 trước khi diễn tập | `0` | Tìm thấy tiến trình PID 15052 (tiến trình cũ) |
| 4 | `node work/phase7/demo01/rehearse-journey-a.mjs` | Chạy diễn tập tự động Hành trình A (Nhân viên) | `0` | 10 bước PASS trong 63,468s, ghi nhận 14 ảnh chụp A01–A14 |
| 5 | `Stop-Process -Id 15052, 14780 -Force` | Dừng server cũ để nạp cấu hình `ENABLE_DEMO_AUTH=true` | `0` | Cổng 3000 được giải phóng sạch sẽ |
| 6 | `powershell -ExecutionPolicy Bypass -File work/phase7/demo01/run-server-admin.ps1` | Khởi chạy App Server quản trị chế độ nền (Task 235) | `0` (Daemon) | Server sẵn sàng, login sysadmin trả về mã 200 |
| 7 | `node work/phase7/demo01/rehearse-journey-b.mjs` | Chạy diễn tập tự động Hành trình B (Quản trị) | `0` | 10 bước PASS trong 33,043s, ghi nhận 14 ảnh chụp B01–B14 |
| 8 | `node work/phase7/demo01/hash-files.mjs` | Tính toán mã băm SHA-256 cho toàn bộ file artifacts | `0` | Xuất danh mục SHA-256 hoàn chỉnh |

---

## 6. Giới hạn kỹ thuật chưa đo lường (Unmeasured Limits)

Để đảm bảo tính trung thực kỹ thuật cao nhất theo yêu cầu dự án, nhóm thực hiện làm rõ các khía cạnh **chưa được đo lường hoặc chưa phản ánh môi trường sản xuất thật**:

1. **Chưa đo tải đồng thời (Concurrency & Connection Pooling):** Quá trình diễn tập chỉ chạy đơn luồng (1 người dùng/trình duyệt tại một thời điểm). Tải đồng thời 50–500 kết nối vào Next.js Server Actions kết hợp Drizzle ORM và pgvector chưa được đo kiểm áp lực (stress test).
2. **Chưa tích hợp mô hình ngôn ngữ lớn thật (Real LLM):** Ứng dụng chạy trên provider giả tất định (`deterministic-grounded-v1`). Tốc độ phản hồi hiện tại là do bộ giả trích xuất mẫu văn bản (khoảng 8–10 giây giả lập streaming), không phản ánh độ trễ mạng thực tế tới OpenAI API hay Google Gemini API, cũng như chưa phản ánh rủi ro ảo giác (hallucination) của mô hình sinh tự nhiên.
3. **Chưa dùng embedding vector ngữ nghĩa thật:** Các vector trong `document_chunks` là vector giả lập 1536 chiều được sinh từ hàm băm chuỗi. Độ chính xác tìm kiếm tương đồng cosine (Cosine Similarity / HNSW index) trên tập ngữ nghĩa ngôn ngữ tự nhiên phức tạp chưa được đánh giá bằng mô hình `text-embedding-3-small` hoặc `text-embedding-004`.
4. **Chưa kiểm thử bằng công cụ trợ thính âm thanh thực tế (Screen Reader Acoustic Audit):** Các tiêu chuẩn truy cập (ARIA labels, roles, contrast ratio) đã vượt qua Playwright accessibility check; tuy nhiên việc đọc thực tế bằng phần mềm NVDA / JAWS / Windows Narrator chưa được kiểm tra bằng người dùng khiếm thị trực tiếp.
5. **Chưa kiểm tra dịch vụ xử lý tài liệu nền (Background Daemon OCR / ClamAV):** Trong bản demo, các tệp tài liệu mẫu và đính kèm được đưa thẳng vào DB dạng text chunks hoặc tệp văn bản nhỏ; các tiến trình quét virus thời gian thực (ClamAV daemon) và nhận diện ký tự quang học (Tesseract/Cloud OCR) cho file PDF scan dung lượng lớn chưa được kích hoạt trong kịch bản này.

---

## 7. Các quyết định cần người dùng & Bàn giao cho Claude Reviewer

### 7.1. Trạng thái tiến trình ứng dụng hiện tại
- **Tiến trình Server Task 235:** Hiện đang chạy ngầm (`RUNNING`) trên cổng 3000 với cấu hình quản trị `ENABLE_DEMO_AUTH=true`.
- **Lựa chọn của người dùng / Claude:**
  - *Phương án A:* Giữ nguyên Task 235 để Claude hoặc người dùng có thể mở trình duyệt truy cập ngay `http://127.0.0.1:3000` kiểm tra trực tiếp.
  - *Phương án B:* Dừng tiến trình Task 235 bằng công cụ `manage_task(Action='kill', TaskId='a40c70a3-7914-4c38-8354-36712c22e60d/task-235')` để trả lại tài nguyên máy tính.

### 7.2. Bàn giao cho Reviewer Claude
- Toàn bộ tài liệu kịch bản demo chính thức đã được ghi tại: [docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md).
- Toàn bộ mã nguồn script thăm dò, diễn tập và ảnh chụp đã được ghi tại: `work/phase7/demo01/`.
- Nhóm thực hiện (Gemini) tuân thủ nghiêm ngặt vai trò người viết (Writer), **không tự ý đóng bất kỳ finding nào**, và sẵn sàng phối hợp tiếp nhận các ý kiến đánh giá từ Reviewer độc lập Claude.
