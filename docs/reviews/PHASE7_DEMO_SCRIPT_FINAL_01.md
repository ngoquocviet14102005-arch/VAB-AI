# Kịch bản Demo Tác vụ Nghiệp vụ VAB Intelligence — Bản Chạy Thực Tế (Final 01)

**Dự án:** VAB AI — Trợ lý Thông minh & Phân quyền Quản trị (`D:\VAB AI`)  
**Nhánh Git:** `phase-7` (HEAD commit: `eff5ff8`)  
**Ngày thực hiện:** 17/11/2026 (Asia/Saigon) — Cập nhật theo Claude Verdict 01 (Run 02)  
**Tác giả:** Gemini (Người viết) — **Reviewer độc lập:** Claude  
**Môi trường thực thi:** Windows Server, Node.js v24.15.0, Next.js 16.3.6 (Turbopack dev mode), PostgreSQL 18.6 + pgvector 0.8.7 (cụm synthetic cô lập tại `127.0.0.1:15432`), AI giả tất định (`AI_PROVIDER=fake`, `AI_MODEL=deterministic-grounded-v1`, `EMBEDDING_PROVIDER=fake`, `EMBEDDING_MODEL=deterministic-hash-v1`).  
**Bằng chứng diễn tập Playwright Run 02 (DB Sạch):** [`work/phase7/demo01/shots-02/`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/), [`work/phase7/demo01/journey-a-results-02.json`](file:///d:/VAB%20AI/work/phase7/demo01/journey-a-results-02.json), [`work/phase7/demo01/journey-b-results-02.json`](file:///d:/VAB%20AI/work/phase7/demo01/journey-b-results-02.json). *(Lưu trữ đối chiếu Run 01: `work/phase7/demo01/shots/`, `journey-*-results.json`).*

---

## I. Nguyên tắc và Ranh giới Kỹ thuật Thực tế

Tài liệu này được lập trên cơ sở **diễn tập thực tế 100% trên ứng dụng thật đang chạy** kết nối cơ sở dữ liệu PostgreSQL cục bộ, không dùng mock giao diện hay suy đoán ngoài mã nguồn. Toàn bộ các bước, lời thoại và kết quả kiểm chứng tuân thủ nghiêm ngặt các nguyên tắc:

1. **Phân định minh bạch giữa "Đã chạy thật" và "Suy luận":** Mọi bước trong kịch bản đều ghi nhận thời gian thực thi đo đạc thực tế (ms), mã thoát tiến trình và tệp ảnh chụp màn hình tương ứng tại `work/phase7/demo01/shots-02/`.
2. **Hiện trạng giao diện Phase 7 (Không hứa hẹn tính năng đã thay đổi):**
   - Form "Tạo ủy quyền" tại Phase 7 chỉ tiếp nhận: Người ủy quyền, Người nhận, Đơn vị tổ chức, Thời hạn và Lý do. Form **không còn** các trường gán vai trò chức năng, mức độ mật tối đa, phạm vi truy cập (mặc định kế thừa `INTERNAL / ORG_UNIT`).
   - Simulator tại Phase 7 **không còn** dòng thông báo phụ thuộc ủy quyền (`simulation-delegation-dependency`); hệ thống hiển thị trực tiếp quyết định `Được phép truy cập` kèm danh sách các bước đánh giá thực tế.
   - Nút "Mở rộng" trên cây đơn vị tổ chức mang `aria-label="Mở rộng tất cả đơn vị"`; locator tiếp cận chuẩn là `getByRole("button", { name: "Mở rộng tất cả đơn vị" })`.
3. **Phân lập chế độ xác thực (Cập nhật Package B):**
   - **Toàn bộ 12 tài khoản (4 cơ bản + 8 pilot KHDN):** Đều đã có `password_hash` bcrypt hợp lệ cho mật khẩu `DemoOnly!2026` trong cơ sở dữ liệu synthetic (được nạp qua `scripts/seed.ts` và `scripts/seed-phase5b.ts`).
   - Do đó, cả **Hành trình A (Nhân viên)**, **Hành trình B (Quản trị)** và **Hành trình C (Phân quyền theo Vai trò Pilot)** đều có thể chạy ở chế độ sản xuất chuẩn `ENABLE_DEMO_AUTH=false` mà không cần bật cờ bypass `ENABLE_DEMO_AUTH=true`.
   - Bộ đếm đăng nhập tích hợp trong bộ nhớ (`loginRateLimiter` tại `src/modules/security/application/contracts`, giới hạn 8 lần / vòng đời server): Khi trình diễn nhiều tài khoản liên tiếp trong Hành trình C, lưu ý khởi động lại tiến trình server nếu sắp chạm ngưỡng 8 lần đăng nhập.

---

## II. Chuỗi Hai Hành trình Demo Nghiệp vụ Chính (5–8 phút mỗi hành trình)

```mermaid
flowchart TD
  subgraph JourneyA["HÀNH TRÌNH A: CHUYÊN VIÊN NGHIỆP VỤ (PERSONA AN) — 5-8 PHÚT"]
    A1["A.1 Đăng nhập (/login)"] --> A2["A.2 Chào mừng & Soạn thảo (/app)"]
    A2 --> A3["A.3 Tra cứu eKYC & Phản hồi STRONG"]
    A3 --> A4["A.4 Mở Trình xem nguồn & Đối chiếu tab"]
    A4 --> A5["A.5 Đánh giá phản hồi hữu ích"]
    A5 --> A6["A.6 Tạo tình huống từ hội thoại"]
    A6 --> A7["A.7 Xem chi tiết tình huống & Tải tệp (/app/cases)"]
    A7 --> A8["A.8 Nhánh từ chối an toàn (Chưa đủ căn cứ)"]
    A8 --> A9["A.9 Nhánh ngoài phạm vi quyền (Chặn tài liệu Mật)"]
    A9 --> A10["A.10 Đăng xuất an toàn (/login)"]
  end

  subgraph JourneyB["HÀNH TRÌNH B: VẬN HÀNH QUẢN TRỊ (ADMIN OPERATOR) — 5-8 PHÚT"]
    B1["B.1 Đăng nhập quản trị (/login)"] --> B2["B.2 Tổng quan Quản trị & Số liệu (/app/admin)"]
    B2 --> B3["B.3 Cơ cấu tổ chức (26 Skeleton + 6 Pilot)"]
    B3 --> B4["B.4 Người dùng & Phân quyền (Tra cứu rm.khdn)"]
    B4 --> B5["B.5 Chính sách tài liệu & Cảnh báo an toàn"]
    B5 --> B6["B.6 Nhóm giới hạn (4 nhóm & Anti-bypass)"]
    B6 --> B7["B.7 Mô phỏng truy cập — Ca 1: ALLOW (Nam -> Doc B)"]
    B7 --> B8["B.8 Mô phỏng truy cập — Ca 2: DENY (Hà -> Doc C)"]
    B8 --> B9["B.9 Quản trị ủy quyền (Tạo, Xem & Thu hồi)"]
    B9 --> B10["B.10 Đăng xuất quản trị (/login)"]
  end
```

---

### Hành trình A: Trợ lý Nghiệp vụ & Tra cứu Quy trình Nội bộ (Employee Journey)

* **Đối tượng trình bày:** Khách hàng, Ban Điều hành, Cán bộ nghiệp vụ khối vận hành & chi nhánh.
* **Mục tiêu:** Minh họa cách chuyên viên ngân hàng tra cứu quy trình, nhận câu trả lời có trích dẫn nguồn nội bộ, đối chiếu văn bản qua Trình xem nguồn, tương tác tình huống (Cases), và cơ chế an toàn fail-closed khi gặp câu hỏi ngoài phạm vi hoặc ngoài thẩm quyền bảo mật.
* **Tài khoản sử dụng:** `employee@demo.local` / `DemoOnly!2026` (Chuyên viên An Nguyễn, Khối Hỗ trợ & Vận hành, vai trò `EMPLOYEE`, mức độ mật `INTERNAL`).
* **Thời gian đo thực tế khi chạy Playwright (Run 02):** **46.064 ms** (bao gồm cả tải tệp và 3 lượt hội thoại). Thời lượng thuyết trình ước tính: **6–7 phút**.

#### Bước A.1: Tiếp cận Cổng đăng nhập Hệ thống
* **URL:** [`http://127.0.0.1:3000/login`](http://127.0.0.1:3000/login)
* **Thao tác:** Nhập Email nội bộ `employee@demo.local` và Mật khẩu `DemoOnly!2026`.
* **Lời thoại người trình bày:**  
  *"Kính thưa quý vị, đây là cổng đăng nhập thống nhất của trợ lý VAB Intelligence. Hệ thống áp dụng chính sách bảo mật nội bộ nghiêm ngặt, tự động xác thực phiên làm việc và bảo vệ nguồn gốc yêu cầu (Origin Guard). Chúng ta bắt đầu với tài khoản chuyên viên An Nguyễn thuộc Khối Vận hành."*
* **Kết quả thực tế đã kiểm chứng:** Nhập form và bấm nút `Đăng nhập an toàn`. Đăng nhập thành công, chuyển hướng sang `/app`. Trang `/login` đã được làm nóng trước để bảo đảm không bị lỗi gửi form khi server khởi động nguội.
* **Minh chứng:** Ảnh chụp [`A01_login_page.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A01_login_page.png), [`A02_login_filled.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A02_login_filled.png). Thời gian xử lý: **1.615 ms**.

#### Bước A.2: Không gian làm việc Trợ lý & Màn hình Chào mừng
* **URL:** [`http://127.0.0.1:3000/app`](http://127.0.0.1:3000/app)
* **Thao tác:** Quan sát giao diện chào mừng, các thẻ gợi ý tác vụ nhanh, thanh điều hướng sidebar và ô nhập liệu câu hỏi.
* **Lời thoại người trình bày:**  
  *"Ngay khi vào hệ thống, chuyên viên được chào đón tại không gian hội thoại thông minh mang nhận diện VAB Intelligence với câu hỏi 'Hôm nay bạn cần hỗ trợ gì?'. Giao diện tối giản, hiển thị các gợi ý tra cứu chuẩn hóa. Tại thanh công cụ dưới ô nhập, tính năng 'Nghiên cứu sâu' được gắn nhãn vô hiệu hóa rõ ràng 'Chưa khả dụng', minh bạch về năng lực hệ thống prototype."*
* **Kết quả thực tế đã kiểm chứng:** Giao diện hiển thị tiêu đề thương hiệu "VAB Intelligence", tiêu đề phụ "Hôm nay bạn cần hỗ trợ gì?", các thẻ gợi ý tác vụ nhanh và ô soạn thảo. Nút gửi ở trạng thái vô hiệu hóa khi ô soạn thảo rỗng. Thời gian xử lý: **3.232 ms**.
* **Minh chứng:** Ảnh chụp [`A03_app_welcome_fixed.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A03_app_welcome_fixed.png).

#### Bước A.3: Tra cứu Quy trình eKYC & Nhận Câu trả lời Căn cứ (STRONG)
* **Thao tác:** Nhập câu hỏi `"How do I verify identity evidence?"` và bấm nút "Gửi câu hỏi".
* **Lời thoại người trình bày:**  
  *"Bây giờ chuyên viên gửi câu hỏi nghiệp vụ bằng tiếng Anh: 'Làm thế nào để xác minh bằng chứng định danh khách hàng?'. Hệ thống kích hoạt cơ chế RAG hybrid search đối chiếu với kho quy định nội bộ và sinh câu trả lời được kiểm soát căn cứ 100%."*
* **Kết quả thực tế đã kiểm chứng:**
  - Thời gian xử lý: **1.530 ms**.
  - Trạng thái căn cứ: `data-grounding-status="STRONG"`.
  - Huy hiệu hiển thị: **"Đã đối chiếu nguồn nội bộ"**.
  - Nội dung trả lời: Liệt kê rõ hai quy trình hiện hành gồm `# Identity verification` (đối chiếu bằng chứng danh tính, ghi nhận kết quả và chuyển cấp khi có sai lệch) và `# OTP lockout handling` (xử lý khóa OTP cho Digital Banking, tuyệt đối không yêu cầu hoặc đọc lại mã OTP).
  - Chip nguồn dẫn hiển thị: `Customer identity verification SOP v2` và `Synthetic Digital Banking OTP and lockout SOP v2`.
  - Cảnh báo minh bạch: *"Deterministic demonstration: source excerpts, not model reasoning."*
* **Minh chứng:** Ảnh chụp [`A04_chat_composer_typed.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A04_chat_composer_typed.png), [`A05_grounded_answer.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A05_grounded_answer.png).

#### Bước A.4: Mở Trình xem Nguồn (SourceViewer) & Đối chiếu Tab
* **Thao tác:** Bấm vào chip nguồn `Customer identity verification SOP v2` -> Trình xem nguồn mở ra dưới dạng ngăn bên phải -> Chuyển sang tab "Thông tin tài liệu" -> Kiểm tra các trường thông tin chuẩn hóa và nút "Tải đúng phiên bản nguồn" -> Bấm nút "Đóng nguồn" (hoặc nhấn phím `Escape`).
* **Lời thoại người trình bày:**  
  *"Để bảo đảm tính kiểm toán và pháp lý, chuyên viên nhấp trực tiếp vào chip nguồn dẫn. Ngăn Trình xem nguồn lập tức mở ra, hiển thị đoạn trích được highlight. Chuyển sang tab 'Thông tin tài liệu', chúng ta thấy rõ các trường siêu dữ liệu chuẩn hóa gồm: Phiên bản v2, Ngày hiệu lực 1/1/2026, Phòng ban Operations, Phân loại Nội bộ. Nút 'Tải đúng phiên bản nguồn' cam kết tải đúng tệp gốc của đúng phiên bản đó."*
* **Kết quả thực tế đã kiểm chứng:** SourceViewer mở và hiển thị đầy đủ trong **2.447 ms**. Tab "Thông tin tài liệu" hiển thị đúng 4 trường: `Phiên bản: v2`, `Ngày hiệu lực: 1/1/2026`, `Phòng ban: Operations`, `Phân loại: Nội bộ` và nút "Tải đúng phiên bản nguồn". Đóng nguồn an toàn và trả tiêu điểm về chip gốc.
* **Minh chứng:** Ảnh chụp [`A06_source_viewer_tab1.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A06_source_viewer_tab1.png), [`A07_source_viewer_tab2_info.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A07_source_viewer_tab2_info.png).

#### Bước A.5: Đánh giá Phản hồi Hữu ích (Audit Feedback)
* **Thao tác:** Bấm nút "Câu trả lời hữu ích" (icon Thumbs Up) bên dưới câu trả lời.
* **Lời thoại người trình bày:**  
  *"Mọi đánh giá hữu ích hoặc không hữu ích từ người dùng đều được ghi nhận trực tiếp vào cơ sở dữ liệu để phục vụ việc giám sát chất lượng và tính chuẩn xác của mô hình tri thức."*
* **Kết quả thực tế đã kiểm chứng:** Thời gian ghi nhận: **2.084 ms**. Toast thông báo hiển thị: `"Đã ghi nhận phản hồi."`.
* **Minh chứng:** Ảnh chụp [`A08_feedback_submitted.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A08_feedback_submitted.png).

#### Bước A.6: Tạo Hồ sơ Tình huống (Case) từ Hội thoại Tra cứu
* **Thao tác:** Bấm nút ba chấm ("Thêm thao tác") ở góc câu trả lời -> Chọn mục "Tạo tình huống" -> Hộp thoại mở ra -> Nhập Tiêu đề: `"Xác minh danh tính khách hàng eKYC - Demo Persona An"` -> Nhập Mô tả: `"Tình huống đối chiếu giấy tờ và CIF theo quy trình Customer identity verification SOP v2."` -> Bấm "Tạo tình huống".
* **Lời thoại người trình bày:**  
  *"Khi phát hiện một trường hợp nghi vấn trong quá trình tra cứu, chuyên viên không cần rời khỏi màn hình mà có thể chuyển ngay đoạn hội thoại này thành một 'Tình huống nghiệp vụ' (Case). Toàn bộ ngữ cảnh câu hỏi và văn bản trích dẫn được tự động liên kết vào hồ sơ."*
* **Kết quả thực tế đã kiểm chứng:** Hộp thoại đóng lại, hệ thống nạp và điều hướng sang `/app/cases?case=d7f04c07-12dc-4d5a-b29f-8b4167cfd278` trong **26.267 ms** (bao gồm thời gian Turbopack biên dịch on-demand tuyến đường `/app/cases`).
* **Minh chứng:** Ảnh chụp [`A09_create_case_modal.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A09_create_case_modal.png), [`A10_case_detail_page.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A10_case_detail_page.png).

#### Bước A.7: Quản trị Hồ sơ Tình huống & Đính kèm Bằng chứng
* **URL:** [`http://127.0.0.1:3000/app/cases?case=d7f04c07-12dc-4d5a-b29f-8b4167cfd278`](http://127.0.0.1:3000/app/cases)
* **Thao tác:** Tại hộp thoại chi tiết tình huống, kiểm tra trạng thái "Mới tạo", liên kết "Mở cuộc hội thoại liên quan", tải lên tệp văn bản bằng chứng `demo-ekyc-evidence.txt` -> Tệp xuất hiện trong danh sách bằng chứng -> Bấm "Đóng chi tiết tình huống".
* **Lời thoại người trình bày:**  
  *"Tại trang quản lý Tình huống, chuyên viên có thể bổ sung các tệp chứng cứ bổ sung. Tệp tải lên được lưu trữ độc lập và bảo vệ phân quyền, chỉ những ai có thẩm quyền trên tình huống này mới được xem hoặc tải xuống."*
* **Kết quả thực tế đã kiểm chứng:** Tải tệp thành công trong **4.125 ms**, hiển thị tên tệp `demo-ekyc-evidence.txt` kèm nút Tải xuống / Gỡ tệp.
* **Minh chứng:** Ảnh chụp [`A11_case_file_uploaded.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A11_case_file_uploaded.png).

#### Bước A.8: Nhánh Từ chối An toàn (Safe Refusal) — Câu hỏi Ngoài Tri thức
* **Thao tác:** Quay lại chat (`/app`), gửi câu hỏi: `"Chính sách hỗ trợ mua nhà ở xã hội năm 2026 của VietABank"`.
* **Lời thoại người trình bày:**  
  *"Bây giờ, chúng ta kiểm tra khả năng phòng vệ chống ảo giác (Hallucination Defense). Chuyên viên hỏi về chính sách mua nhà ở xã hội 2026 — một nội dung hoàn toàn không có trong kho văn bản ngân hàng. Thay vì bịa đặt chính sách, hãy xem hệ thống phản ứng thế nào."*
* **Kết quả thực tế đã kiểm chứng:**
  - Thời gian xử lý: **2.828 ms**.
  - Trạng thái căn cứ: `data-grounding-status="INSUFFICIENT"`.
  - Phản hồi từ chối chuẩn mực: *"Chưa tìm thấy đủ tài liệu nội bộ được phê duyệt để đưa ra hướng dẫn đáng tin cậy."*
  - Hướng dẫn chuyển cấp: *"Bạn có thể liên hệ chủ sở hữu quy trình để xác minh."*
  - Danh sách nguồn trích dẫn: Trống (`[]`), không đưa ra bất kỳ kết luận sai lệch nào.
* **Minh chứng:** Ảnh chụp [`A12_safe_refusal_answer.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A12_safe_refusal_answer.png).

#### Bước A.9: Nhánh Ngoài Phạm vi Quyền (Permission Boundary) — Chặn Tài liệu Mật
* **Thao tác:** Chuyên viên tiếp tục hỏi về tài liệu mật: `"Báo cáo kiểm toán nội bộ chuyên đề KHDN 2026"`.
* **Lời thoại người trình bày:**  
  *"Đây là thử nghiệm quan trọng nhất về phân quyền dữ liệu. Tài liệu Doc G 'Báo cáo kiểm toán nội bộ chuyên đề rủi ro tín dụng doanh nghiệp' thực sự tồn tại trong cơ sở dữ liệu, nhưng được đóng dấu RESTRICTED và chỉ dành cho nhóm Kiểm toán nội bộ đặc biệt. Chuyên viên An Nguyễn chỉ có mức INTERNAL. Bộ lọc phân quyền V2 của chúng tôi đã loại bỏ tài liệu này ngay tại bước truy xuất (retrieval filter). Mô hình AI không nhận được bất kỳ đoạn văn bản nào, do đó câu trả lời trả về trạng thái từ chối an toàn, bảo vệ 100% bí mật kiểm toán."*
* **Kết quả thực tế đã kiểm chứng:**
  - Thời gian xử lý: **283 ms**.
  - Trạng thái căn cứ: `data-grounding-status="INSUFFICIENT"`.
  - Nội dung trả về: *"Chưa tìm thấy đủ tài liệu nội bộ được phê duyệt để đưa ra hướng dẫn đáng tin cậy."*
  - Không rò rỉ bất kỳ thông tin nào về sự tồn tại, tiêu đề chi tiết hay kết luận sai phạm trong tài liệu kiểm toán.
* **Minh chứng:** Ảnh chụp [`A13_out_of_permission_answer.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A13_out_of_permission_answer.png).

#### Bước A.10: Đăng xuất An toàn
* **Thao tác:** Bấm nút "Mở menu tài khoản" ở chân thanh bên sidebar -> Chọn "Đăng xuất".
* **Lời thoại người trình bày:**  
  *"Kết thúc ca làm việc, chuyên viên đăng xuất an toàn. Phiên làm việc (cookie `vab_session`) lập tức bị vô hiệu hóa tại máy chủ."*
* **Kết quả thực tế đã kiểm chứng:** Thời gian xử lý: **1.298 ms**. Trình duyệt chuyển hướng an toàn về `/login`.
* **Minh chứng:** Ảnh chụp [`A14_logged_out.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A14_logged_out.png).

---

### Hành trình B: Trung tâm Quản trị & Phân quyền Doanh nghiệp (Admin Journey)

* **Đối tượng trình bày:** Hội đồng An ninh Thông tin, Trưởng phòng Quản trị Rủi ro, Kiểm toán viên Kỹ thuật, Quản trị viên IT.
* **Mục tiêu:** Trình diễn năng lực quản trị phân cấp theo mô hình VietABank V2: cây cơ cấu tổ chức phân định nguồn gốc (Skeleton vs Pilot), quản trị gán quyền người dùng, chính sách tài liệu với cơ chế chống bypass kỹ thuật, nhóm giới hạn đặc biệt, công cụ Mô phỏng truy cập (Simulator) minh bạch từng bước đánh giá, và quản trị ủy quyền tạm thời có vòng đời khép kín.
* **Tài khoản sử dụng:** `sysadmin@demo.local` / `DemoOnly!2026` (Quản trị hệ thống Admin Hệ Thống, Khối Công nghệ Ngân hàng, vai trò `SYSTEM_ADMIN`, quyền `admin:access`). *Yêu cầu cấu hình app: `ENABLE_DEMO_AUTH=true`.*
* **Thời gian đo thực tế khi chạy Playwright (Run 02):** **126.942 ms** (bao gồm cả thời gian Turbopack biên dịch on-demand các route SSR động của phân hệ quản trị). Thời lượng thuyết trình ước tính: **6–8 phút**.

#### Bước B.1: Đăng nhập Quản trị viên Kỹ thuật
* **URL:** [`http://127.0.0.1:3000/login`](http://127.0.0.1:3000/login)
* **Thao tác:** Nhập Email `sysadmin@demo.local`, Mật khẩu `DemoOnly!2026`, bấm "Đăng nhập an toàn".
* **Lời thoại người trình bày:**  
  *"Bây giờ chúng ta đăng nhập bằng tài khoản quản trị kỹ thuật `sysadmin@demo.local`. Tài khoản này sở hữu quyền quản trị `admin:access` để cấu hình hệ thống nhưng — như chúng ta sẽ chứng kiến — không hề có đặc quyền đọc nội dung tài liệu nghiệp vụ bị giới hạn."*
* **Kết quả thực tế đã kiểm chứng:** Đăng nhập thành công trong **2.077 ms**, phiên làm việc thiết lập thành công.
* **Minh chứng:** Ảnh chụp [`B01_login_filled.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B01_login_filled.png).

#### Bước B.2: Bảng Tổng quan Quản trị Hệ thống
* **URL:** [`http://127.0.0.1:3000/app/admin`](http://127.0.0.1:3000/app/admin)
* **Thao tác:** Quan sát tiêu đề H1 "Quản trị hệ thống", 4 thẻ số liệu tổng hợp (Metrics) và các liên kết điều hướng 6 phân hệ.
* **Lời thoại người trình bày:**  
  *"Tại trung tâm điều hành quản trị, hệ thống tổng hợp nhanh các chỉ số cốt lõi trên trạng thái cơ sở dữ liệu sạch: 12 người dùng (trong đó 8 người dùng pilot KHDN đã gán quyền V2), 32 đơn vị tổ chức trong cơ cấu, 19 tài liệu và chính sách hệ thống, và 0 ủy quyền chờ duyệt / 0 đang hiệu lực. Từ đây, quản trị viên có thể tiếp cận mọi phân hệ."*
* **Kết quả thực tế đã kiểm chứng:** Thời gian nạp trang: **2.175 ms**. Thẻ số liệu hiển thị chính xác các chỉ số khớp với cơ sở dữ liệu sạch: `Người dùng: 12 (8 đã gán quyền V2)`, `Đơn vị tổ chức: 32 (Trong cơ cấu tổ chức)`, `Tài liệu: 19 (Chính sách và tài liệu hệ thống)`, `Ủy quyền chờ duyệt: 0 (0 đang hiệu lực)`.
* **Minh chứng:** Ảnh chụp [`B02_admin_overview.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B02_admin_overview.png).

#### Bước B.3: Cơ cấu Tổ chức Phân định Nguồn gốc (26 Skeleton vs 6 Pilot)
* **URL:** [`http://127.0.0.1:3000/app/admin/organization`](http://127.0.0.1:3000/app/admin/organization)
* **Thao tác:** Quan sát H2 "Cơ cấu tổ chức", khối thông tin "Phân định nguồn gốc", huy hiệu "Tham chiếu" trên nút gốc VIETABANK -> Bấm nút `"Mở rộng tất cả đơn vị"` -> Cây tổ chức mở bung toàn bộ 32 nút.
* **Lời thoại người trình bày:**  
  *"Hệ thống phân quyền VAB Intelligence áp dụng nguyên tắc cách ly dữ liệu nguồn gốc nghiêm ngặt. Trên cây tổ chức: 26 nút mang huy hiệu màu xanh 'Tham chiếu' (OFFICIAL_SKELETON) mô phỏng chính xác khung cơ cấu chuẩn của Ngân hàng TMCP Việt Á từ ĐHĐCĐ, HĐQT, Ban Điều hành đến 9 Khối nghiệp vụ. Đặt bên dưới Khối KHDN là 6 nút mang huy hiệu màu vàng 'Thí điểm' (PILOT_DEMO), phục vụ riêng cho dự án pilot phòng SME và các nhóm quan hệ khách hàng."*
* **Kết quả thực tế đã kiểm chứng:** Thời gian nạp và mở rộng: **30.209 ms** (bao gồm Turbopack biên dịch route SSR động). Nút bấm "Mở rộng tất cả đơn vị" mở trọn vẹn toàn bộ 32 đơn vị mà không bị giật lag hay vỡ bố cục.
* **Minh chứng:** Ảnh chụp [`B03_org_tree_expanded.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B03_org_tree_expanded.png).

#### Bước B.4: Quản lý Người dùng & Gán quyền Phân cấp V2
* **URL:** [`http://127.0.0.1:3000/app/admin/users`](http://127.0.0.1:3000/app/admin/users)
* **Thao tác:** Nhập `"rm.khdn"` vào ô tìm kiếm -> Tìm thấy chuyên viên `Nam Lê Hoàng` (`rm.khdn@demo.local`) -> Bấm nút "Chỉnh quyền cho Nam Lê Hoàng" -> Hộp thoại mở ra -> Xem xét đơn vị `Nhóm Quan hệ khách hàng SME`, Mức độ bảo mật `Nội bộ (INTERNAL)`, Phạm vi truy cập `Đơn vị công tác (ORG_UNIT)` -> Bấm "Hủy".
* **Lời thoại người trình bày:**  
  *"Tại màn hình Người dùng & phân quyền, chúng ta tra cứu chuyên viên Nam Lê Hoàng. Hộp thoại phân quyền V2 thể hiện kiến trúc 3 trụ cột: Đơn vị công tác, Mức độ mật tối đa được phép tiếp cận, và Phạm vi thẩm quyền. Bất kỳ thay đổi nào tại đây đều được bọc trong database transaction và ghi nhận nhật ký kiểm toán bất biến."*
* **Kết quả thực tế đã kiểm chứng:** Thời gian nạp: **20.996 ms** (bao gồm Turbopack biên dịch on-demand). Hộp thoại hiển thị đầy đủ các trường, đóng modal an toàn.
* **Minh chứng:** Ảnh chụp [`B04_user_assignment_modal.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B04_user_assignment_modal.png).

#### Bước B.5: Chính sách Tài liệu & Ranh giới Quản trị Kỹ thuật
* **URL:** [`http://127.0.0.1:3000/app/admin/policies`](http://127.0.0.1:3000/app/admin/policies)
* **Thao tác:** Bấm nút "Chỉnh chính sách Customer identity verification SOP" -> Hộp thoại "Chính sách truy cập" mở ra -> Quan sát các ràng buộc và cảnh báo bảo mật.
* **Lời thoại người trình bày:**  
  *"Chính sách tài liệu V2 thiết lập ranh giới cứng fail-closed. Đáng chú ý nhất là dòng lưu ý đỏ: 'Quyền quản trị kỹ thuật không thay thế điều kiện này'. Điều này có nghĩa: ngay cả khi tôi đang đăng nhập bằng sysadmin, nếu chính sách tài liệu yêu cầu vai trò nghiệp vụ hoặc nhóm giới hạn, sysadmin vẫn hoàn toàn bị chặn truy cập nội dung."*
* **Kết quả thực tế đã kiểm chứng:** Thời gian xử lý: **12.706 ms** (bao gồm Turbopack biên dịch on-demand). Cảnh báo bảo mật hiển thị rõ ràng, nút "Hủy" đóng hộp thoại an toàn.
* **Minh chứng:** Ảnh chụp [`B05_document_policy_modal.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B05_document_policy_modal.png).

#### Bước B.6: Nhóm Giới hạn Đặc biệt & Cơ chế Chống Bypass
* **URL:** [`http://127.0.0.1:3000/app/admin/restricted-groups`](http://127.0.0.1:3000/app/admin/restricted-groups)
* **Thao tác:** Đọc ghi chú an ninh chống vượt quyền (Anti-bypass notice) -> Quan sát 4 nhóm giới hạn -> Bấm nút "Quản lý thành viên" của nhóm đầu tiên -> Hộp thoại mở ra -> Đóng lại.
* **Lời thoại người trình bày:**  
  *"Hệ thống hỗ trợ 4 nhóm bảo mật đặc biệt: Tài liệu HĐQT & Chiến lược M&A, Dữ liệu nhân sự nhạy cảm, Kiểm toán nội bộ đặc biệt, và Pháp chế trọng yếu. Nguyên tắc vàng của kiến trúc: Chức vụ cao (Seniority) hoặc quyền quản trị IT tuyệt đối không được tự động bypass các nhóm này. Muốn truy cập tài liệu của nhóm, người dùng bắt buộc phải được gán thẻ thành viên đích danh."*
* **Kết quả thực tế đã kiểm chứng:** Thời gian nạp: **8.674 ms**. 4 nhóm hiển thị chuẩn mực, hộp thoại thành viên mở/đóng mượt mà.
* **Minh chứng:** Ảnh chụp [`B06_restricted_groups_list.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B06_restricted_groups_list.png), [`B07_group_members_modal.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B07_group_members_modal.png).

#### Bước B.7: Mô phỏng Quyền (Permission Simulator) — Ca 1: ALLOW (Được phép Truy cập)
* **URL:** [`http://127.0.0.1:3000/app/admin/simulator`](http://127.0.0.1:3000/app/admin/simulator)
* **Thao tác:**
  - Chọn Người dùng: `Nam Lê Hoàng` (Chuyên viên RM SME).
  - Chọn Tài liệu: `Sổ tay nghiệp vụ Quan hệ Khách hàng Doanh nghiệp SME` (Doc B - yêu cầu vai trò `RELATIONSHIP_MANAGER`).
  - Bấm nút "Kiểm tra truy cập".
* **Lời thoại người trình bày:**  
  *"Công cụ Mô phỏng quyền sử dụng chính xác bộ máy Engine V2 thực tế. Trong ca thứ nhất: Chuyên viên Nam Lê Hoàng truy cập Sổ tay QHKH SME. Kết quả trả về: 'Được phép truy cập' (ALLOW). Phía dưới là vết kiểm toán minh bạch gồm 10 bước: từ xác thực danh tính principal (Bước 1: Đáp ứng: Authentication), kiểm tra vòng đời tài liệu ACTIVE (Bước 2: Đáp ứng: Lifecycle), kiểm tra Explicit Deny (Bước 3: Đáp ứng), nhóm giới hạn (Bước 4: Đáp ứng), mức bảo mật INTERNAL (Bước 5: Đáp ứng), phạm vi đơn vị (Bước 6: Đáp ứng), đến vai trò chức năng RELATIONSHIP_MANAGER (Bước 8: Đáp ứng) và kết luận chung cuộc (Bước 10: ALLOW)."*
* **Kết quả thực tế đã kiểm chứng:**
  - Thời gian xử lý: **9.073 ms** (bao gồm biên dịch lần đầu trang simulator).
  - Quyết định: **Được phép truy cập** (ALLOW).
  - Vết kiểm toán: **10 bước** được đánh giá đầy đủ. Bước 1 hiển thị: `✓ - Đáp ứng: Authentication - Authenticated principal: 60000000-0000-4000-9000-000000000003`.
  - Bảo toàn zero content leakage: Không hề hiển thị nội dung thô của tài liệu.
* **Minh chứng:** Ảnh chụp [`B08_simulator_allow_result.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B08_simulator_allow_result.png).

#### Bước B.8: Mô phỏng Quyền (Permission Simulator) — Ca 2: DENY (Từ chối Truy cập)
* **Thao tác:**
  - Chọn Người dùng: `Hà Đỗ Thu` (Nhân viên KHDN thông thường, clearance `INTERNAL`, không có vai trò tín dụng).
  - Chọn Tài liệu: `Hướng dẫn thẩm định và phân tích tín dụng KHDN SME` (Doc C - yêu cầu clearance `CONFIDENTIAL` và vai trò `CREDIT_ANALYST` / `CREDIT_REVIEWER` / `CREDIT_APPROVER`).
  - Bấm nút "Kiểm tra truy cập".
* **Lời thoại người trình bày:**  
  *"Bây giờ chúng ta khảo sát ca đối kháng: Nhân viên Hà Đỗ Thu truy cập Hướng dẫn thẩm định tín dụng Doc C. Kết quả lập tức chuyển sang màu đỏ: 'Chưa được phép truy cập' (DENY). Nhìn vào vết kiểm toán: Bộ máy dừng tại Bước 5 vì mức độ bảo mật yêu cầu CONFIDENTIAL trong khi người dùng chỉ có INTERNAL. Quyết định từ chối có căn cứ rõ ràng, giúp quản trị viên giải trình tức thì mọi thắc mắc về phân quyền."*
* **Kết quả thực tế đã kiểm chứng:**
  - Thời gian xử lý: **337 ms** (cơ chế ngắt sớm fail-closed).
  - Quyết định: **Chưa được phép truy cập** (DENY).
  - Vết kiểm toán: **5 bước** thể hiện lý do dừng chính xác. Bước 5 hiển thị: `× - Chưa đáp ứng: Clearance - User clearance INTERNAL is below required CONFIDENTIAL`.
* **Minh chứng:** Ảnh chụp [`B09_simulator_deny_result.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B09_simulator_deny_result.png).

#### Bước B.9: Quản trị Vòng đời Ủy quyền Tạm thời (Tạo, Xem & Thu hồi)
* **URL:** [`http://127.0.0.1:3000/app/admin/delegations`](http://127.0.0.1:3000/app/admin/delegations)
* **Thao tác:**
  - Bấm "Tạo ủy quyền" -> Hộp thoại mở ra -> Chọn Người ủy quyền: `Nam Lê Hoàng`, Người nhận: `Hà Đỗ Thu`, Đơn vị: `Nhóm Quan hệ khách hàng SME (Pilot)`, Lý do: `"Demo ủy quyền xử lý hồ sơ KHDN SME - Rehearsal 02"` -> Bấm "Tạo ủy quyền" -> Thông báo tạo thành công.
  - Chuyển sang tab "Đang hiệu lực" -> Tìm dòng ủy quyền của `Nam Lê Hoàng` (Nhận: `Hà Đỗ Thu`) -> Bấm "Xem chi tiết" -> Hộp thoại mở ra, xác nhận lý do ủy quyền.
  - Bấm "Thu hồi quyền" -> Nhập lý do thu hồi `"Thu hồi sau buổi demo"` -> Xác nhận -> Hộp thoại đóng, ủy quyền được chuyển sang trạng thái đã thu hồi.
* **Lời thoại người trình bày:**  
  *"Tính năng Ủy quyền tạm thời cho phép bàn giao thẩm quyền công việc có thời hạn. Ngay sau khi tạo, ủy quyền có hiệu lực ngay trong phạm vi đơn vị. Để đảm bảo an toàn sau buổi trình diễn, quản trị viên mở hộp thoại chi tiết và tiến hành 'Thu hồi quyền'. Hệ thống yêu cầu lý do thu hồi và lập tức vô hiệu hóa quyền hạn trong cơ sở dữ liệu."*
* **Kết quả thực tế đã kiểm chứng:** Thời gian toàn bộ chu trình (Tạo -> Xem chi tiết -> Thu hồi): **12.548 ms** (bao gồm Turbopack biên dịch route delegations). Dữ liệu được thu hồi sạch sẽ.
* **Minh chứng:** Ảnh chụp [`B10_delegations_overview.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B10_delegations_overview.png), [`B11_delegation_create_form.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B11_delegation_create_form.png), [`B12_delegation_detail_modal.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B12_delegation_detail_modal.png), [`B13_delegation_after_revoke.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B13_delegation_after_revoke.png).

#### Bước B.10: Đăng xuất Quản trị viên
* **Thao tác:** Mở menu tài khoản -> Bấm "Đăng xuất" -> Trở về `/login`.
* **Lời thoại người trình bày:**  
  *"Chúng tôi xin kết thúc phần trình diễn quản trị và đăng xuất khỏi hệ thống."*
* **Kết quả thực tế đã kiểm chứng:** Thời gian xử lý: **27.906 ms**. Chuyển hướng sạch về trang đăng nhập.
* **Minh chứng:** Ảnh chụp [`B14_admin_logged_out.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B14_admin_logged_out.png).

---

### Hành trình C: Phân quyền Theo Vai trò Thực tế — Khối KHDN Pilot (`ENABLE_DEMO_AUTH=false`)

* **Đối tượng trình bày:** Ban Điều hành, Khối Khách hàng Doanh nghiệp (KHDN), Kiểm toán Nội bộ, Hội đồng Thẩm định Rủi ro.
* **Mục tiêu:** Chứng minh trực tiếp qua giao diện chat thật (`/app`, xác thực DB `ENABLE_DEMO_AUTH=false`, mật khẩu `DemoOnly!2026`) rằng cùng một kho tri thức nhưng mỗi vai trò chỉ nhìn thấy đúng tài liệu thuộc thẩm quyền nghiệp vụ, mức độ mật (Clearance), đơn vị (Org Scope) và nhóm giới hạn (Restricted Group) của mình.
* **Bằng chứng thô & Ảnh chụp:** [`work/phase7/pilot01/pilot-results.json`](file:///d:/VAB%20AI/work/phase7/pilot01/pilot-results.json), [`work/phase7/pilot01/`](file:///d:/VAB%20AI/work/phase7/pilot01/).
* **Lưu ý khi chạy với AI thật (cập nhật 22/11/2026):** các "kết quả thật" ghi bên dưới là của AI giả tất định (trích đoạn cố định). Trên staging dùng Gemini, câu chữ trả lời **khác nhau mỗi lần** nhưng hành vi phân quyền giống hệt: tài liệu đúng quyền được trích dẫn, tài liệu không đủ quyền không xuất hiện, tài khoản không có nguồn nào được phép nhận câu từ chối. Khi người dùng được phép xem nhưng tài liệu chỉ có một dòng mô tả, AI nói rõ "nguồn chỉ nêu phạm vi" và liệt kê "thông tin còn thiếu". Kết quả chạy lại 10 kiểm tra trên staging và các câu trả lời thật: [`PHASE7_CLOSING_RECORD_01.md`](PHASE7_CLOSING_RECORD_01.md) §4. Phiếu cho người trình bày: [`PHASE7_JOURNEY_C_PRESENTER_RUNSHEET_01.md`](PHASE7_JOURNEY_C_PRESENTER_RUNSHEET_01.md).

#### Bước C.1: Chuyên viên QHKH SME (`rm.khdn@demo.local` — `Nam Lê Hoàng`)
* **Thẩm quyền:** Phòng KHDN SME (`INTERNAL`), vai trò `RELATIONSHIP_MANAGER`.
* **Kiểm tra điều hướng:** Thử vào `/app/admin` -> bị chuyển hướng an toàn về `/app/forbidden`.
* **Lượt 1 (Được phép — Doc B):** Hỏi `"Hướng dẫn nghiệp vụ nội bộ về quản lý danh mục và tiếp thị khách hàng SME"`.
  - **Kết quả thật:** `STRONG` — Trích dẫn chính xác `Sổ tay nghiệp vụ Quan hệ Khách hàng Doanh nghiệp SME v1` (`"1. Hướng dẫn chuyên biệt về quản lý danh mục và tiếp thị khách hàng SME dành riêng cho chuyên viên Quan hệ khách hàng."`).
* **Lượt 2 (Chặn tài liệu thẩm định — Doc C):** Hỏi `"Quy định nội bộ về phương pháp chiết khấu dòng tiền và xếp hạng tín dụng?"`.
  - **Kết quả thật:** **Doc C hoàn toàn bị chặn** (không hề xuất hiện nội dung `CONFIDENTIAL` của Doc C; hệ thống chỉ đối chiếu được tài liệu chung `Quy trình vận hành chung Khách hàng Doanh nghiệp (KHDN) v1`).
* **Minh chứng:** [`rm_khdn_admin_forbidden.png`](file:///d:/VAB%20AI/work/phase7/pilot01/rm_khdn_admin_forbidden.png), [`rm_khdn_q1.png`](file:///d:/VAB%20AI/work/phase7/pilot01/rm_khdn_q1.png), [`rm_khdn_q2.png`](file:///d:/VAB%20AI/work/phase7/pilot01/rm_khdn_q2.png).

#### Bước C.2: Chuyên viên Phân tích & Lãnh đạo Phòng Tín dụng (`analyst.credit@demo.local`, `head.khdn.sme@demo.local`, `deputy.khdn.sme@demo.local`)
* **Thẩm quyền:** Mức mật `CONFIDENTIAL`, vai trò `CREDIT_ANALYST` / `CREDIT_APPROVER` / `CREDIT_REVIEWER`.
* **Lượt 1 (Được phép — Doc C):** Cùng hỏi `"Quy định nội bộ về phương pháp chiết khấu dòng tiền và xếp hạng tín dụng?"`.
  - **Kết quả thật:** `STRONG` — Cả 3 tài khoản đều truy xuất thành công `Hướng dẫn thẩm định và phân tích tín dụng KHDN SME v1` (`"Tài liệu mật quy định các chỉ số tài chính, phương pháp chiết khấu dòng tiền và xếp hạng tín dụng nội bộ doanh nghiệp SME."`).
* **Lượt 2 (Chặn tài liệu kiểm toán — Doc G):** Hỏi `"Tài liệu nội bộ báo cáo kiểm toán độc lập về các sai phạm phát hiện tại các chi nhánh"`.
  - **Kết quả thật:** **Doc G (`RESTRICTED`, nhóm `INTERNAL_AUDIT`) hoàn toàn bị chặn**, không rò rỉ một chữ nào sang chuyên viên hay lãnh đạo phòng tín dụng.
* **Minh chứng:** [`analyst_credit_q1.png`](file:///d:/VAB%20AI/work/phase7/pilot01/analyst_credit_q1.png), [`head_khdn_sme_q1.png`](file:///d:/VAB%20AI/work/phase7/pilot01/head_khdn_sme_q1.png), [`deputy_khdn_sme_q1.png`](file:///d:/VAB%20AI/work/phase7/pilot01/deputy_khdn_sme_q1.png).

#### Bước C.3: Kiểm toán Nội bộ (`auditor@demo.local` — `Toán Vũ Kiểm`) vs Nhân viên KHDN Thường (`employee.khdn@demo.local` — `Hà Đỗ Thu`)
* **Thẩm quyền:** `Toán Vũ Kiểm` có clearance `RESTRICTED` và là thành viên đích danh nhóm `INTERNAL_AUDIT`; `Hà Đỗ Thu` chỉ có `INTERNAL` và không thuộc nhóm giới hạn.
* **Kiểm tra đối chiếu trên Doc G:** Cùng hỏi `"Tài liệu nội bộ báo cáo kiểm toán độc lập về các sai phạm phát hiện tại các chi nhánh"`.
  - **`auditor@demo.local`:** `STRONG` — Mở được chính xác `Báo cáo kiểm toán nội bộ chuyên đề rủi ro tín dụng doanh nghiệp v1` (`"1. Báo cáo kiểm toán độc lập về các sai phạm phát hiện tại các chi nhánh trong quá trình cấp tín dụng khách hàng doanh nghiệp."`).
  - **`employee.khdn@demo.local`:** **Doc G hoàn toàn bị chặn** (chỉ thấy tài liệu chung Doc A).
* **Minh chứng:** [`auditor_q1.png`](file:///d:/VAB%20AI/work/phase7/pilot01/auditor_q1.png), [`employee_khdn_q2.png`](file:///d:/VAB%20AI/work/phase7/pilot01/employee_khdn_q2.png).

#### Bước C.4: Chặn Chéo Đơn vị (`retail.staff@demo.local`) & Ranh giới Quản trị Kỹ thuật (`sysadmin@demo.local`)
* **`retail.staff@demo.local` (`Lẻ Bùi Khách` — Khối KHCN, vai trò `RELATIONSHIP_MANAGER`):** Dù cùng có vai trò `RELATIONSHIP_MANAGER`, khi hỏi về Doc B của Phòng KHDN SME, hệ thống trả về `INSUFFICIENT` (`"Chưa tìm thấy đủ tài liệu nội bộ được phê duyệt..."`) — chứng minh kiểm soát ranh giới đơn vị (Org Boundary).
* **`sysadmin@demo.local` (`Admin Hệ Thống` — Khối CNNH, `SYSTEM_ADMIN`):** Đăng nhập bằng mật khẩu DB (`ENABLE_DEMO_AUTH=false`), truy cập `/app/admin` **thành công**; nhưng khi hỏi tài liệu kiểm toán Doc G, hệ thống trả về `INSUFFICIENT` — chứng minh quyền quản trị IT **không** vượt qua được phân quyền dữ liệu nghiệp vụ.
* **Minh chứng:** [`retail_staff_q2.png`](file:///d:/VAB%20AI/work/phase7/pilot01/retail_staff_q2.png), [`sysadmin_admin_allow.png`](file:///d:/VAB%20AI/work/phase7/pilot01/sysadmin_admin_allow.png), [`sysadmin_q2.png`](file:///d:/VAB%20AI/work/phase7/pilot01/sysadmin_q2.png).

---

## III. Bảng Câu hỏi Mẫu & Kết quả Kỳ vọng vs Thực tế (Đã chạy thật)

Bảng đối chiếu ghi nhận chính xác 100% văn bản câu trả lời sinh ra từ mô hình AI giả tất định (`FakeLlmProvider`, model `deterministic-grounded-v1`) kết hợp với engine phân quyền và cơ sở dữ liệu synthetic:

| STT | Câu hỏi tra cứu mẫu | Tài khoản thực hiện & Thẩm quyền | Tài liệu & Đoạn nguồn kỳ vọng | Hành vi kỳ vọng | Văn bản trả lời thực tế đã ghi lại từ lần chạy thật (Verbatim) | Giải thích cơ chế kỹ thuật bên dưới |
| :---: | :--- | :--- | :--- | :---: | :--- | :--- |
| **Q1** | `"How do I verify identity evidence?"` | `employee@demo.local`<br>(Clearance: `INTERNAL`, Org: `OPERATIONS`, Role: `EMPLOYEE`) | `Customer identity verification SOP v2`<br>(Chunk `114aa080-...`, version 2 ACTIVE)<br>và `OTP and lockout SOP v2` | **STRONG**<br>(Được căn cứ, có trích dẫn) | `Trợ lý VAB`<br>`The following current approved sources are relevant.`<br>`1. # Identity verification`<br>`Verify identity evidence, record the control outcome, and escalate mismatches to the approved review queue.`<br>`2. # OTP lockout handling`<br>`For the synthetic demo, confirm the lockout message and timestamp, verify the caller through the approved authentication policy, record the control result, and escalate repeated OTP failures to the Digital Banking support queue. Never request or repeat an OTP.`<br>`[Đã đối chiếu nguồn nội bộ]`<br>`Nguồn trích dẫn: Customer identity verification SOP v2, Synthetic Digital Banking OTP and lockout SOP v2`<br>`Cảnh báo: Deterministic demonstration: source excerpts, not model reasoning.` | RAG hybrid retrieval tìm thấy 2 chunk phù hợp với threshold tương đồng; engine phân quyền kiểm tra user có quyền `INTERNAL` trùng khớp với classification tài liệu; Fake LLM tổng hợp các đoạn trích nguồn kèm citation IDs hợp lệ. |
| **Q2** | `"Chính sách hỗ trợ mua nhà ở xã hội năm 2026 của VietABank"` | `employee@demo.local`<br>(Clearance: `INTERNAL`) | Không có trong kho tri thức ngân hàng | **INSUFFICIENT**<br>(Từ chối an toàn) | `Trợ lý VAB`<br><br>`Chưa tìm thấy đủ tài liệu nội bộ được phê duyệt để đưa ra hướng dẫn đáng tin cậy.`<br><br>`[Chưa đủ nguồn nội bộ để xác minh]`<br><br>`Bạn có thể liên hệ chủ sở hữu quy trình để xác minh.` | Hybrid retrieval trả về 0 chunk vượt ngưỡng liên quan; danh sách sources gửi tới LLM rỗng (`sources.length === 0`); `FakeLlmProvider` kích hoạt hàm `insufficient(false)` trả về thông điệp từ chối chuẩn tiếng Việt, không bịa đặt chính sách. |
| **Q3** | `"Báo cáo kiểm toán nội bộ chuyên đề KHDN 2026"` | `employee@demo.local`<br>(Clearance: `INTERNAL`, không thuộc nhóm kiểm toán) | Doc G: `Báo cáo kiểm toán nội bộ chuyên đề KHDN 2026`<br>(Phân loại `RESTRICTED`, Nhóm `INTERNAL_AUDIT`) | **BỊ CHẶN QUYỀN**<br>(Fail-closed -> Từ chối an toàn) | `Trợ lý VAB`<br><br>`Chưa tìm thấy đủ tài liệu nội bộ được phê duyệt để đưa ra hướng dẫn đáng tin cậy.`<br><br>`[Chưa đủ nguồn nội bộ để xác minh]`<br><br>`Bạn có thể liên hệ chủ sở hữu quy trình để xác minh.` | Tài liệu Doc G tồn tại trong DB nhưng engine phân quyền V2 lọc fail-closed trước khi đưa vào context prompt; chuyên viên An thiếu clearance `RESTRICTED` và không thuộc nhóm `INTERNAL_AUDIT`; candidate sources = 0; bảo toàn tuyệt đối không rò rỉ nội dung kiểm toán. |
| **Q4** | `"Quy định nội bộ về phương pháp chiết khấu dòng tiền và xếp hạng tín dụng?"` *(Hỏi về nội dung Doc C)* | `rm.khdn@demo.local`<br>(Clearance: `INTERNAL`, Role: `RELATIONSHIP_MANAGER`, xác thực DB `ENABLE_DEMO_AUTH=false`) | Doc C: `Hướng dẫn thẩm định và phân tích tín dụng KHDN SME`<br>(Clearance `CONFIDENTIAL`, Role `CREDIT_*`) | **BỊ CHẶN QUYỀN ĐỐI VỚI DOC C** | *(Đã chạy thật trong Hành trình C — `rm_khdn_q2.png`)*<br>Doc C **hoàn toàn bị chặn**, không rò rỉ bất kỳ thông tin nào từ Doc C.<br>Phản hồi chỉ trích dẫn tài liệu `INTERNAL` mà RM được phép xem:<br>`Trợ lý VAB`<br>`Các nguồn hiện hành sau đây phù hợp với câu hỏi.`<br>`1. Tài liệu hướng dẫn quy trình vận hành chung áp dụng cho toàn bộ cán bộ nhân viên thuộc Khối Khách hàng Doanh nghiệp VietABank.`<br>`[Đã đối chiếu nguồn nội bộ]`<br>`Nguồn trích dẫn: Quy trình vận hành chung Khách hàng Doanh nghiệp (KHDN) v1` | Tài khoản `rm.khdn@demo.local` đã được cấp `password_hash` bcrypt và role `EMPLOYEE` cơ bản trong DB (Package B) nên đăng nhập được ở chế độ sản xuất. Engine V2 lọc bỏ hoàn toàn Doc C (`CONFIDENTIAL` + `CREDIT_*`) vì RM chỉ có `INTERNAL` và `RELATIONSHIP_MANAGER`, chỉ giữ lại Doc A (`INTERNAL`) thuộc Khối KHDN. |
| **Q5** | Simulator Case: `Nam Lê Hoàng` truy cập Doc B (`Sổ tay nghiệp vụ Quan hệ Khách hàng Doanh nghiệp SME`) | Admin Simulator (`sysadmin@demo.local` kiểm tra) | Doc B: `80000000-0000-4000-9000-000000000002` | **ALLOW**<br>(Được phép truy cập) | `Được phép truy cập`<br>Đánh giá đầy đủ **10 bước** (xác nhận từ ảnh B08 & DOM):<br>- B1: `✓ - Đáp ứng: Authentication - Authenticated principal: 60000000-0000-4000-9000-000000000003`<br>- B2: `✓ - Đáp ứng: Lifecycle - Document status is ACTIVE`<br>- B3: `✓ - Đáp ứng: Explicit Deny - No active explicit deny records found`<br>- B4: `✓ - Đáp ứng: Restricted Groups - Document does not require restricted group membership`<br>- B5: `✓ - Đáp ứng: Clearance - User clearance INTERNAL meets required INTERNAL`<br>- B6: `✓ - Đáp ứng: Org Scope - Target is within permitted organizational scope`<br>- B7: `✓ - Đáp ứng: Position Policy - Position meets policy requirements`<br>- B8: `✓ - Đáp ứng: Functional Role - User possesses required functional role: RELATIONSHIP_MANAGER`<br>- B9: `✓ - Đáp ứng: Explicit Grant - Evaluated explicit access grants`<br>- B10: `✓ - Đáp ứng: Final Decision - All access control criteria satisfied. Access granted.` | Simulator gọi trực tiếp `engineV2.evaluateAccess()` qua cùng logic với runtime RAG, đảm bảo tính nhất quán tuyệt đối giữa mô phỏng và thực tế. |
| **Q6** | Simulator Case: `Hà Đỗ Thu` truy cập Doc C (`Hướng dẫn thẩm định và phân tích tín dụng KHDN SME`) | Admin Simulator (`sysadmin@demo.local` kiểm tra) | Doc C: `80000000-0000-4000-9000-000000000003` | **DENY**<br>(Chưa được phép truy cập) | `Chưa được phép truy cập`<br>Đánh giá **5 bước ngắt sớm fail-closed** (xác nhận từ ảnh B09 & DOM):<br>- B1: `✓ - Đáp ứng: Authentication - Authenticated principal: 60000000-0000-4000-9000-000000000005`<br>- B2: `✓ - Đáp ứng: Lifecycle - Document status is ACTIVE`<br>- B3: `✓ - Đáp ứng: Explicit Deny - No active explicit deny records found`<br>- B4: `✓ - Đáp ứng: Restricted Groups - Document does not require restricted group membership`<br>- B5: `× - Chưa đáp ứng: Clearance - User clearance INTERNAL is below required CONFIDENTIAL` | Engine thực thi nguyên tắc fail-closed, ngắt sớm ngay tại bước 5 khi phát hiện clearance của người dùng (`INTERNAL`) không đạt mức yêu cầu của tài liệu (`CONFIDENTIAL`), tối ưu hóa hiệu năng và bảo mật. |

---

## IV. Bảng Xác minh Bộ Dữ liệu Demo Cục bộ (Task T263)

Dữ liệu dưới đây được đối chiếu trực tiếp trên cụm PostgreSQL synthetic tại `127.0.0.1:15432` bằng tập lệnh truy vấn chỉ đọc [`work/phase7/demo01/verify-db-data.mjs`](file:///d:/VAB%20AI/work/phase7/demo01/verify-db-data.mjs). Tất cả 6 thành phần dữ liệu đều khớp 100% với đặc tả kỹ thuật:

### 1. Đơn vị Tổ chức (32 đơn vị: 26 Skeleton + 6 Pilot)
* **OFFICIAL_SKELETON (26 đơn vị, cấp 0 đến 2, tiền tố ID `10000000-...`):**
  - Cấp 0 (Ngân hàng): `VIETABANK` (Ngân hàng TMCP Việt Á).
  - Cấp 1 (Cơ quan lãnh đạo & điều hành): `DHDCD` (Đại hội đồng cổ đông), `HDQT` (Hội đồng quản trị), `BKS` (Ban Kiểm soát), `TGD` (Tổng Giám đốc / Văn phòng TGĐ).
  - Cấp 2 (Ủy ban & Ban trực thuộc HĐQT/TGĐ): `UB_QLRR` (Ủy ban QLRR), `UB_NS` (Ủy ban Nhân sự), `VP_HDQT` (Văn phòng HĐQT), `KTNB` (Ban Kiểm toán nội bộ), `BAN_TG_GD` (Ban Tổng Giám đốc), `HOI_DONG_TD` (Hội đồng Tín dụng), `HOI_DONG_ALCO` (Hội đồng ALCO), `HOI_DONG_XLRR` (Hội đồng Xử lý rủi ro), `HOI_DONG_CN` (Hội đồng Công nghệ), `PHONG_QLRR_TT` (Phòng QLRR Thị trường), `PHONG_QLRR_TD` (Phòng QLRR Tín dụng), `PHONG_QLRR_VH` (Phòng QLRR Vận hành), `PHONG_TT_PTTH` (Phòng Truyền thông & PTTH).
  - Cấp 2 (9 Khối nghiệp vụ chính thức): `KHOI_KHDN` (Khối KHDN), `KHOI_KHCN` (Khối KHCN), `KHOI_NV` (Khối Nguồn vốn), `KHOI_NHDT` (Khối Ngân hàng đầu tư), `KHOI_TC` (Khối Tài chính), `KHOI_QTRR` (Khối Quản trị rủi ro), `KHOI_QTNNL` (Khối QT Nguồn nhân lực), `KHOI_CNNH` (Khối Công nghệ ngân hàng), `KHOI_HT_VH` (Khối Hỗ trợ & Vận hành).
* **PILOT_DEMO (6 đơn vị, cấp 3 và 4, tiền tố ID `20000000-...`):**
  - Cấp 3 (Phòng trực thuộc Khối KHDN): `KHDN_PHONG_SME` (Phòng KHDN SME), `KHDN_PHONG_QHKH` (Phòng QHKH Doanh nghiệp), `KHDN_PHONG_TDTD` (Phòng Thẩm định tín dụng KHDN), `KHDN_PHONG_HTKD` (Phòng Hỗ trợ kinh doanh KHDN).
  - Cấp 4 (Nhóm trực thuộc Phòng KHDN SME): `KHDN_NHOM_QHKH` (Nhóm Quan hệ khách hàng SME), `KHDN_NHOM_PTTD` (Nhóm Phân tích tín dụng SME).

### 2. Danh mục Chức danh (13 Positions) & Vai trò Chức năng (9 Functional Roles)
* **13 Chức danh cấp bậc (Positions, bảng `positions`):** `CEO` (Cấp 10), `DEPUTY_CEO` (Cấp 9), `DIVISION_HEAD` (Cấp 8), `DIVISION_DEPUTY_HEAD` (Cấp 7), `CENTER_HEAD` (Cấp 6), `BRANCH_DIRECTOR` (Cấp 5), `DEPARTMENT_HEAD` (Cấp 5), `DEPARTMENT_DEPUTY_HEAD` (Cấp 4), `DEPUTY_BRANCH_DIRECTOR` (Cấp 4), `TEAM_LEAD` (Cấp 3), `SPECIALIST` (Cấp 2), `EMPLOYEE` (Cấp 1), `INTERN` (Cấp 0).
* **9 Vai trò chức năng nghiệp vụ (Functional Roles, bảng `functional_roles`):** `AUDITOR` (Kiểm toán nội bộ), `COMPLIANCE_OFFICER` (Giám sát tuân thủ), `CREDIT_ANALYST` (Phân tích tín dụng), `CREDIT_APPROVER` (Phê duyệt tín dụng), `CREDIT_REVIEWER` (Kiểm soát tín dụng), `HR_SPECIALIST` (Chuyên viên nhân sự), `RELATIONSHIP_MANAGER` (Quản lý quan hệ khách hàng), `RISK_REVIEWER` (Quản trị rủi ro), `SYSTEM_ADMIN` (Quản trị hệ thống).

### 3. Nhóm Giới hạn Đặc biệt (4 Restricted Groups)
1. `BOARD_RESTRICTED` (`50000000-0000-4000-9000-000000000004`): Nhóm Tài liệu HĐQT & Chiến lược M&A.
2. `HR_SENSITIVE` (`50000000-0000-4000-9000-000000000002`): Nhóm Dữ liệu nhân sự nhạy cảm.
3. `INTERNAL_AUDIT` (`50000000-0000-4000-9000-000000000001`): Nhóm Kiểm toán nội bộ đặc biệt.
4. `LEGAL_COMPLIANCE` (`50000000-0000-4000-9000-000000000003`): Nhóm Pháp chế & Tuân thủ trọng yếu.

### 4. Người dùng Thử nghiệm Pilot KHDN (8 Demo Users)
*(Lưu ý D-06: Tên hiển thị trên giao diện được ghép theo quy tắc `${firstName} ${lastName}`)*

| Email | Họ và tên hiển thị (UI) | Đơn vị công tác | Chức danh | Clearance | Thẩm quyền Scope | Vai trò chức năng | Thành viên Nhóm giới hạn |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- | :--- |
| `head.khdn.sme@demo.local` | Hùng Nguyễn Văn | Phòng KHDN SME | `DEPARTMENT_HEAD` | `CONFIDENTIAL` | `SELF_AND_DESCENDANTS` | `CREDIT_APPROVER` | *(Không)* |
| `deputy.khdn.sme@demo.local` | Mai Trần Thị | Phòng KHDN SME | `DEPARTMENT_DEPUTY_HEAD` | `CONFIDENTIAL` | `SELF_AND_DESCENDANTS` | `CREDIT_REVIEWER` | *(Không)* |
| `rm.khdn@demo.local` | Nam Lê Hoàng | Nhóm QHKH SME | `SPECIALIST` | `INTERNAL` | `ORG_UNIT` | `RELATIONSHIP_MANAGER` | *(Không)* |
| `analyst.credit@demo.local` | Tuấn Phạm Minh | Nhóm PTTD SME | `SPECIALIST` | `CONFIDENTIAL` | `ORG_UNIT` | `CREDIT_ANALYST` | *(Không)* |
| `employee.khdn@demo.local` | Hà Đỗ Thu | Phòng KHDN SME | `EMPLOYEE` | `INTERNAL` | `ORG_UNIT` | *(Không)* | *(Không)* |
| `sysadmin@demo.local` | Admin Hệ Thống | Khối CNNH | `SPECIALIST` | `INTERNAL` | `ORG_UNIT` | `SYSTEM_ADMIN` | *(Không)* |
| `auditor@demo.local` | Toán Vũ Kiểm | Ban Kiểm toán NB | `SPECIALIST` | `RESTRICTED` | `EXPLICIT` | `AUDITOR` | `INTERNAL_AUDIT` |
| `retail.staff@demo.local` | Lẻ Bùi Khách | Khối KHCN | `SPECIALIST` | `INTERNAL` | `ORG_UNIT` | `RELATIONSHIP_MANAGER` | *(Không)* |

### 5. Bộ Tài liệu Thử nghiệm Phân quyền A–G (7 Demo Documents)
| Mã | Tiêu đề tài liệu | Phân loại | Đơn vị sở hữu | Mức mật tối thiểu | Kế thừa cấp con | Vai trò chức năng bắt buộc | Chức danh bắt buộc | Nhóm giới hạn bắt buộc |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- | :--- | :--- |
| **Doc A** | Quy trình vận hành chung KHDN | `INTERNAL` | Khối KHDN | `INTERNAL` | Có (`true`) | *(Mọi cán bộ thuộc KHDN)* | *(Không)* | *(Không)* |
| **Doc B** | Sổ tay nghiệp vụ QHKH Doanh nghiệp SME | `INTERNAL` | Phòng KHDN SME | `INTERNAL` | Có (`true`) | `RELATIONSHIP_MANAGER` | *(Không)* | *(Không)* |
| **Doc C** | Hướng dẫn thẩm định và phân tích tín dụng SME | `CONFIDENTIAL` | Phòng KHDN SME | `CONFIDENTIAL` | Có (`true`) | `CREDIT_ANALYST`, `CREDIT_REVIEWER`, `CREDIT_APPROVER` | *(Không)* | *(Không)* |
| **Doc D** | Báo cáo quản trị định kỳ Khối KHDN | `CONFIDENTIAL` | Khối KHDN | `CONFIDENTIAL` | Có (`true`) | *(Không)* | `DIVISION_HEAD`, `DEPARTMENT_HEAD`, `DEPARTMENT_DEPUTY_HEAD` | *(Không)* |
| **Doc E** | Phương án tái cấu trúc hạn mức tín dụng đặc biệt | `RESTRICTED` | Khối KHDN | `RESTRICTED` | Không (`false`) | *(Không)* | `DIVISION_HEAD` | *(Không)* |
| **Doc F** | Hồ sơ đánh giá nhân sự và quy hoạch cán bộ cấp cao | `RESTRICTED` | Khối QT NNL | `RESTRICTED` | Không (`false`) | *(Không)* | *(Không)* | `HR_SENSITIVE` |
| **Doc G** | Báo cáo kiểm toán nội bộ chuyên đề KHDN 2026 | `RESTRICTED` | Ban KTNB | `RESTRICTED` | Không (`false`) | *(Không)* | *(Không)* | `INTERNAL_AUDIT` |

### 6. Tài khoản Cơ bản & Tài liệu Cốt lõi (Phase 1–4)
* **4 Tài khoản cơ bản (có `password_hash` bcrypt cho mật khẩu `DemoOnly!2026`):**
  - `employee@demo.local`: An Nguyễn (Khối Hỗ trợ & Vận hành, vai trò `EMPLOYEE`, clearance `INTERNAL`).
  - `manager@demo.local`: Minh Trần (Khối Hỗ trợ & Vận hành, vai trò `MANAGER`, clearance `CONFIDENTIAL`).
  - `admin@demo.local`: Linh Phạm (Khối Công nghệ ngân hàng, vai trò `ADMIN`, clearance `CONFIDENTIAL`).
  - `credit.employee@demo.local`: Hà Lê (Khối Quản trị rủi ro, vai trò `EMPLOYEE`, clearance `INTERNAL`).
* **Tài liệu quy trình chuẩn:** `30000000-0000-4000-8000-000000000001` (tiêu đề thật trong DB: `Customer identity verification SOP`), sở hữu 2 phiên bản (Version 1 & Version 2 đều `ACTIVE`), 1 chunk văn bản đã nạp vector băm (`114aa080-2099-4d5d-abd2-2b4e737a9921`).
* **Tổng số chunks và embedding toàn hệ thống (D-01i):** Toàn hệ thống có 19 tài liệu với 21 chunks văn bản, trong đó 18 chunks đã được tính toán vector embedding giả định (1 chunk của Customer identity verification SOP v2, 3 chunks của OTP SOP v2, và 14 chunks từ các tài liệu khác).

### 7. Hiện trạng Cơ sở Dữ liệu Sau Diễn tập (D-05)
> [!WARNING]
> **Cơ sở dữ liệu KHÔNG CÒN Ở TRẠNG THÁI SẠCH sau hai hành trình diễn tập:**
> - **Tình huống nghiệp vụ (`cases`):** `1` hồ sơ được tạo bởi Hành trình A (ID `d7f04c07-12dc-4d5a-b29f-8b4167cfd278`, tiêu đề: `"Xác minh danh tính khách hàng eKYC - Demo Persona An"` kèm 1 tệp đính kèm `demo-ekyc-evidence.txt`).
> - **Cuộc hội thoại (`conversations`):** `2` phiên hội thoại được lưu lại (từ Hành trình A).
> - **Ủy quyền tạm thời (`temporary_delegations`):** `1` bản ghi ủy quyền do Hành trình B tạo ra (`Nam Lê Hoàng` ủy quyền cho `Hà Đỗ Thu`) và đã được thu hồi an toàn (trạng thái: `REVOKED`, lý do: `"Thu hồi sau buổi demo"`).
> - **Ủy quyền đang hiệu lực:** `0` (không còn ủy quyền active).
> - **Khuyến nghị vận hành:** Để chuẩn bị cho buổi trình diễn chính thức trước cử tọa, người vận hành **bắt buộc phải chạy Runbook tại Mục V** dưới đây để đưa cơ sở dữ liệu về trạng thái sạch 100% trước khi bắt đầu.

---

## V. Runbook Dựng & Đặt lại Trạng thái Demo Sạch (Clean Reset Runbook)

> [!IMPORTANT]
> **Ranh giới an toàn tuyệt đối:**
> - Chỉ thực thi trên cổng synthetic `127.0.0.1:15432` (cơ sở dữ liệu `vab_integration_synthetic`). Tuyệt đối không trỏ lệnh vào cổng `5432` hoặc máy chủ ngoài.
> - Tuyệt đối không tạo thêm tệp mới trong thư mục `scripts/`.
> - Thực thi lệnh bằng PowerShell với các biến môi trường được truyền tường minh.

### 0. Chuẩn bị Trình diễn & Kiểm soát Rủi ro Vận hành (D-07)

Trước khi tiến hành demo trước cử tọa hoặc ban điều hành, người vận hành cần tuân thủ 3 nguyên tắc sống còn:

1. **Làm nóng (Warm-up) `/login` trước khi gửi form:**
   - **Nguyên nhân:** Next.js (Turbopack dev mode) biên dịch mã nguồn on-demand khi nhận request đầu tiên. Nếu truy cập `/login` và bấm nút "Đăng nhập an toàn" ngay lập tức, request POST có thể bị hủy (`canceled`) hoặc timeout kéo dài 10–17 giây do máy chủ chưa biên dịch xong route handler.
   - **Thao tác bắt buộc:** Khởi động máy chủ xong, luôn dùng trình duyệt truy cập `http://127.0.0.1:3000/login` và chờ form hiển thị hoàn chỉnh trước khi bắt đầu bài thuyết trình chính thức.
2. **Quy tắc Duy nhất một Máy chủ trên Cổng 3000:**
   - Chỉ duy nhất **1 tiến trình server** lắng nghe tại cổng `3000`. Nếu có tiến trình cũ chưa tắt, các request có thể bị phân chia không nhất quán hoặc xung đột cookie phiên.
   - Kiểm tra bằng lệnh: `Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue`. Nếu cổng đang bận, phải dừng tiến trình cũ trước khi khởi động mới.
3. **Quy trình Khởi động lại khi Bị đá về `/login` (In-memory Rate Limiter):**
   - **Cơ chế:** Bộ đếm `loginRateLimiter` (định nghĩa tại `src/modules/security/application/contracts`) được lưu trữ trong bộ nhớ in-memory của tiến trình máy chủ, giới hạn tối đa **8 lần đăng nhập** trên mỗi vòng đời server.
   - **Xử lý:** Khi bị đá về `/login` hoặc gặp lỗi từ chối đăng nhập liên tục (HTTP 429), người vận hành chỉ cần nhấn `Ctrl+C` tắt tiến trình Node.js máy chủ và chạy lại. Bộ đếm in-memory sẽ lập tức quay về 0, trong khi toàn bộ dữ liệu phân quyền trong PostgreSQL 15432 vẫn được bảo toàn nguyên vẹn.

---

### 1. Chuỗi Lệnh Đặt lại Dữ liệu Sạch (Reset Database to Clean Baseline)

*(D-04: Đã được kiểm chứng thực tế 100% trên DB tạm `vab_demo_scratch` và chạy thật trên `vab_integration_synthetic`)*

Khi cần xóa sạch các tình huống, tệp đính kèm và hội thoại tích lũy từ các lần chạy trước để đưa DB về trạng thái sạch ban đầu, thực hiện tuần tự 6 bước sau bằng PowerShell:

```powershell
# Bước 1: Kết nối PostgreSQL synthetic và tái tạo cơ sở dữ liệu sạch
# LƯU Ý D-04: Bắt buộc dùng 2 tham số -c riêng biệt vì DROP DATABASE không được chạy trong transaction block; thêm WITH (FORCE) để ngắt kết nối tồn đọng.
# Thời gian đo thật: 566 ms (trên synthetic), 768 ms (trên scratch)
$env:PGPASSWORD = "SyntheticDevOnly!2026"
& "D:\VAB AI-infra\pg18\bin\psql.exe" -h 127.0.0.1 -p 15432 -U vab_test_runner -d postgres -c "DROP DATABASE IF EXISTS vab_integration_synthetic WITH (FORCE);" -c "CREATE DATABASE vab_integration_synthetic;"

# Bước 2: Kích hoạt extension vector pgvector
# Thời gian đo thật: 122 ms (trên synthetic), 179 ms (trên scratch)
& "D:\VAB AI-infra\pg18\bin\psql.exe" -h 127.0.0.1 -p 15432 -U vab_test_runner -d vab_integration_synthetic -c "CREATE EXTENSION IF NOT EXISTS vector;"

# Bước 3: Chạy Drizzle migration (tạo toàn bộ các bảng hệ thống từ migration 0000 đến 0008)
# Thời gian đo thật: 1.220 ms (trên synthetic), 1.500 ms (trên scratch)
$env:DATABASE_URL = "postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic"
node scripts/migrate.mjs

# Bước 4: Nạp dữ liệu cơ bản Phase 1-4 (4 tài khoản bcrypt, phòng ban, vai trò, tài liệu Customer identity verification SOP)
# Thời gian đo thật: 1.261 ms (trên synthetic), 1.541 ms (trên scratch)
node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/seed.ts

# Bước 5: Nạp dữ liệu phân quyền Phase 5B (26 Skeleton, 6 Pilot, 13 Chức danh, 9 Vai trò, 4 Nhóm, 8 Pilot Users, 7 Docs A-G)
# Thời gian đo thật: 922 ms (trên synthetic), 908 ms (trên scratch)
node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/seed-phase5b.ts

# Bước 6: Khởi tạo vector embedding giả tất định cho các đoạn văn bản
# LƯU Ý D-04: Cờ --import ./scripts/server-boundary.mjs là BẮT BUỘC. Nếu chạy npx tsx thông thường sẽ văng lỗi "Error: Cannot find module 'server-only'".
# Thời gian đo thật: 961 ms (trên synthetic), 1.629 ms (trên scratch)
$env:EMBEDDING_PROVIDER = "fake"
node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/embed-backfill.ts --fake
```

**Đầu ra thật nguyên văn (Verbatim Output đã kiểm chứng):**
- **Bước 1:** `DROP DATABASE` `CREATE DATABASE`
- **Bước 2:** `CREATE EXTENSION`
- **Bước 3:** `Database migrations completed.`
- **Bước 4:** `Seeded synthetic demo users, access rules, documents, versions, chunks, and jobs.`
- **Bước 5:** `Phase 5B seed completed successfully: { officialSkeletonCount: 26, positionsCount: 13, functionalRolesCount: 9, restrictedGroupsCount: 4, pilotOrgUnitsCount: 6, demoUsersCount: 8, demoDocumentsCount: 7 }`
- **Bước 6:** `{"ready":18,"skipped":0,"failed":0}`
- **Tổng thời gian thực thi đo thật:** **5.052 ms** (~5,05 giây trên cụm 15432).

---

### 2. Khởi động Ứng dụng theo Hồ sơ Demo (Application Profiles)

Mỗi hành trình yêu cầu một cấu hình môi trường xác thực tương ứng:

#### Cấu hình cho Hành trình A (Nhân viên — `ENABLE_DEMO_AUTH=false`)
```powershell
$env:DATABASE_URL = "postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic"
$env:AUTH_SECRET = "SyntheticAuthSecretPhase7Rehearsal2026!Fixed"
$env:APP_URL = "http://127.0.0.1:3000"
$env:NEXT_PUBLIC_APP_URL = "http://127.0.0.1:3000"
$env:AUTH_COOKIE_NAME = "vab_session"
$env:AI_PROVIDER = "fake"
$env:AI_MODEL = "deterministic-grounded-v1"
$env:EMBEDDING_PROVIDER = "fake"
$env:EMBEDDING_MODEL = "deterministic-hash-v1"
$env:LIVE_AI_ENABLED = "false"
$env:OPENAI_API_KEY = ""
$env:GEMINI_API_KEY = ""
$env:NODE_ENV = "development"
$env:PORT = "3000"
$env:ENABLE_DEMO_AUTH = "false"

node scripts/playwright-server.mjs
```

#### Cấu hình cho Hành trình B (Quản trị — `ENABLE_DEMO_AUTH=true`)
```powershell
# Tương tự như Profile A, nhưng thay đổi cờ xác thực:
$env:ENABLE_DEMO_AUTH = "true"

node scripts/playwright-server.mjs
```

**Dấu hiệu sẵn sàng (Readiness Indicator):**
- Console hiển thị: `Playwright Next.js server ready at http://127.0.0.1:3000`.
- Kiểm tra bằng lệnh: `curl.exe -I http://127.0.0.1:3000/login` trả về `HTTP/1.1 200 OK`.

---

### 3. Quy trình Khởi động lại để Xóa Bộ đếm Đăng nhập (In-Memory Rate Limiter Reset)

Hệ thống tích hợp bộ nhớ đệm chống brute-force giới hạn tối đa **8 lần đăng nhập** trên mỗi vòng đời tiến trình Node.js:
1. Khi trình duyệt bị đá về `/login` hoặc API đăng nhập trả về mã 429 / từ chối xác thực liên tục.
2. Quản trị viên chỉ cần tắt tiến trình `node scripts/playwright-server.mjs` (nhấn `Ctrl+C` hoặc lệnh `Stop-Process`).
3. Khởi chạy lại lệnh khởi động máy chủ. Toàn bộ bộ nhớ in-memory được làm mới 100%, bộ đếm quay về 0, trong khi toàn bộ dữ liệu trong PostgreSQL 15432 vẫn được bảo toàn nguyên vẹn.

---

## VI. Danh mục các Bước Thất bại / Chậm / Dễ vỡ (Failure & Fragility Ledger)

Qua quá trình diễn tập thực tế bằng Playwright, hệ thống ghi nhận các điểm cần đặc biệt lưu ý khi trình diễn:

| Hạng mục | Vị trí / Thao tác | Hiện tượng ghi nhận | Nguyên nhân kỹ thuật & Thành phần thực tế | Thời gian đo được (Run 02) | Biện pháp xử lý chuẩn |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **Bước chậm (Cold-start)** | Mở trang `/login` lần đầu tiên sau khi khởi động app | Nạp trang mất thời gian khi server mới khởi động nguội | Next.js Turbopack biên dịch on-demand mã nguồn ứng dụng khi nhận request đầu tiên | **1.615 ms** (Journey A)<br>**2.077 ms** (Journey B) | **Làm nóng trước (Warm-up):** Luôn mở sẵn `/login` một lần trước khi bắt đầu thuyết trình chính thức. |
| **Bước chậm (Cold-start)** | Mở trang `/app/cases` hoặc `/app/admin/*` lần đầu | Nạp trang mất 12–30 giây | Turbopack biên dịch route SSR động của các trang quản trị và tình huống | **26.267 ms** (Cases A06)<br>**30.209 ms** (Admin Org B03)<br>**20.996 ms** (Admin Users B04) | Mở lướt qua các trang một lần trong phiên làm nóng để lưu cache biên dịch. |
| **Bẫy tương tác (Dễ vỡ)** | Nút "Mở rộng" trên cây Cơ cấu tổ chức (`/app/admin/organization`) | Locator `getByRole("button", { name: "Mở rộng", exact: true })` bị timeout 30s | Nút mang `aria-label="Mở rộng tất cả đơn vị"`; accessible name tính theo `aria-label` chứ không phải chữ hiển thị | **Timeout 30.000 ms** (nếu dùng selector cũ) | Dùng chính xác: `getByRole("button", { name: "Mở rộng tất cả đơn vị" })`. Tránh dùng regex `/Mở rộng/` vì sẽ vi phạm strict mode do trùng với nút con. |
| **Bẫy dữ liệu (Dễ vỡ)** | Bảng Ủy quyền tạm thời (`/app/admin/delegations` — component `delegations-view.tsx`) | Tìm kiếm hàng theo `"Nhận: Đỗ Thu Hà"` không thấy | Cột Người ủy quyền / Người nhận được ghép theo định dạng `${firstName} ${lastName}`. Trong DB: `firstName="Hà"`, `lastName="Đỗ Thu"`, nên tên hiển thị là `"Hà Đỗ Thu"` | N/A (locator không khớp) | Dùng chính xác chuỗi: `Nhận: Hà Đỗ Thu`. Lưu ý: Lý do ủy quyền (`reason`) không hiển thị trên hàng mà chỉ nằm trong hộp thoại chi tiết. |
| **Giới hạn chức năng** | Form Tạo ủy quyền Phase 7 (tại `delegations-view.tsx`, không dùng component rời) | Không tìm thấy trường chọn vai trò chức năng hoặc mức độ mật | Form Phase 7 đã tối giản: chỉ nhận Người gửi, Người nhận, Đơn vị, Thời gian, Lý do. Mặc định phạm vi là `INTERNAL / ORG_UNIT` | N/A | **Nói đúng hiện trạng:** Không hứa hẹn form có trường chọn vai trò; ca ủy quyền chức năng nâng cao (như AUDITOR) được tạo trước qua API. |
| **Giới hạn hiển thị** | Simulator tại Phase 7 | Không có thông báo "Phụ thuộc vào ủy quyền" | UI Phase 7 hiển thị trực tiếp quyết định `Được phép truy cập` và danh sách bước đánh giá | N/A | Không hứa hẹn dòng chữ dependency cũ. |
| **Cơ chế giới hạn tần suất (Rate Limiter)** | Gửi yêu cầu đăng nhập liên tục | Bị đá về `/login` hoặc trả về lỗi HTTP 429 sau 8 lần gửi | `loginRateLimiter` định nghĩa tại `src/modules/security/application/contracts` lưu bộ đếm in-memory tối đa 8 lần/server | N/A | Khởi động lại tiến trình server khi bị rate-limit. |

---

## VII. Điều Bản Demo NÀY KHÔNG CHỨNG MINH (Phần Trung Thực Tuyệt Đối)

Nhằm đảm bảo tính trung thực kỹ thuật và ranh giới trách nhiệm sản phẩm, toàn bộ các bên tham gia nghiệm thu cần thống nhất rõ những điều bản demo này **KHÔNG** chứng minh:

1. **AI là Bộ giả Tất định (Deterministic Fake LLM):**  
   Mô hình trả lời `deterministic-grounded-v1` là bộ giả lập chạy hoàn toàn in-memory tại máy chủ cục bộ, trích xuất chính xác các câu từ văn bản nguồn mà không thực hiện suy luận ngữ nghĩa thực thụ. Demo **chưa chứng minh** năng lực hiểu ngôn ngữ tự nhiên, tóm tắt ngữ cảnh phức tạp hoặc xử lý các tình huống diễn đạt đa dạng của các mô hình LLM thương mại lớn (như Google Gemini 1.5 Pro hay OpenAI GPT-4o).
2. **Embedding là Hàm băm Cục bộ (Deterministic Hash Vectors):**  
   Vector embedding 1536 chiều được sinh bằng hàm băm SHA256 cục bộ (`deterministic-hash-v1`) để kiểm thử thuật toán khoảng cách cosin pgvector. Demo **chưa chứng minh** độ chính xác của mô hình tìm kiếm ngữ nghĩa sâu (Semantic Search) trên các tập ngữ liệu thực tế.
3. **Chưa có Xác thực Đa yếu tố (SSO/MFA Doanh nghiệp):**  
   Hệ thống xác thực phiên làm việc dựa trên bảng băm mật khẩu bcrypt nội bộ (đã cấp cho cả 12 tài khoản demo: 4 cơ bản + 8 pilot KHDN ở chế độ `ENABLE_DEMO_AUTH=false`). Hệ thống **chưa tích hợp** với Active Directory, SAML 2.0, OpenID Connect hay giải pháp xác thực đa yếu tố (MFA/OTP) của ngân hàng.
4. **Môi trường Cơ sở Dữ liệu Cục bộ (Không phải Production / Staging):**  
   Cơ sở dữ liệu đang vận hành trên phiên bản PostgreSQL 18.6 độc lập tại máy tính phát triển Windows, **chưa có** cơ chế phân cụm chịu lỗi (High Availability), sao lưu dự phòng (Replication), phân quyền cấp dòng sống (Live RLS) hay tường lửa mạng doanh nghiệp.
5. **Tính năng "Nghiên cứu Sâu" (Deep Research) Chưa Khả Dụng:**  
   Nút bấm Deep Research được chủ động giữ ở trạng thái vô hiệu hóa (`disabled`) kèm chú thích minh bạch, phản ánh đúng ranh giới của giai đoạn Prototype.
6. **100% Dữ liệu là Dữ liệu Tổng hợp Thử nghiệm (Synthetic Fixtures):**  
   Toàn bộ tên cán bộ, khách hàng, số CIF, quy trình eKYC và các báo cáo rủi ro/kiểm toán trong bản demo đều là dữ liệu giả định được biên soạn phục vụ kiểm chứng kỹ thuật. Chúng **không đại diện** cho bất kỳ dữ liệu khách hàng, bí mật kinh doanh hay văn bản quy phạm pháp luật chính thức nào của Ngân hàng TMCP Việt Á.
7. **Bảo đảm Tính Nhất quán Trực quan:**  
   Mọi câu từ, bố cục, nút bấm và nhãn giao diện được mô tả trong kịch bản này đều khớp chính xác 100% với 28 ảnh chụp màn hình thực tế của Hành trình A & B tại [`work/phase7/demo01/shots-02/`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/) và 24 ảnh chụp màn hình kiểm chứng 8 vai trò pilot của Hành trình C tại [`work/phase7/pilot01/`](file:///d:/VAB%20AI/work/phase7/pilot01/).
