Mình đã đối chiếu lại các chi tiết kỹ thuật với tài liệu ngữ cảnh. Giờ mình viết bản timeline hoàn chỉnh bằng tiếng Việt.\# Timeline thực hiện VAB Intelligence (14/08/2026 đến 04/10/2026), bản đã rà soát

Bản này chưa tạo Jira, WBS hay sơ đồ AOA/CPM. Timeline không chứa hoạt động Jira nào.

## **A. Giả định và nguyên tắc của timeline**

**Có bằng chứng trong tài liệu dự án (ES – Có bằng chứng):**

* Thứ tự và nội dung các phase, trạng thái frozen, Phase 5C và 5D chưa bắt đầu.  
* Năm Git hash `3e33e2c`, `a7aa22e`, `dd06ceb`, `7188f17`, `bac1f4c`.  
* Số liệu: 34 ca golden, 18/18 kịch bản T01–T18, Playwright 9/9, 368 test định nghĩa gồm 319 đạt và 49 bỏ qua, 50 test đơn vị của engine.  
* Số ca kiểm thử theo thành phần: 6/12/41 kiểm thử CSDL cho Phase 2/3/4, 13 ca xếp hạng lại, 24 ca PII, 14 ca ClamAV, 13 ca Langfuse.  
* Migration `0000` đến `0007` (`0007` gồm 14 bảng, 4 enum), 26 \+ 6 nút khung tổ chức, 8 tài khoản `@demo.local`, 7 tài liệu mẫu A–G.  
* Tên các tệp báo cáo và tệp mã được nêu trong tài liệu.

**Được tái dựng (RE – Tái dựng):**

* Mọi ngày và thời lượng.  
* Việc phân rã công việc, các buổi rà soát tuần và các buổi viết tài liệu.  
* Phân công cho A đến E. Tài liệu không nêu đội ngũ, đây là mô hình tạm của bạn.  
* Thứ tự thực hiện bên trong 4.8A đến 4.8F.  
* Các mốc kết thúc Phase 1–4.

**Kế hoạch (PL – Kế hoạch):** Phase 5C và 5D.

**Cách đọc mức bằng chứng:** ES áp dụng cho nội dung kỹ thuật của công việc, còn ngày và thời lượng của mọi dòng đều là RE. Chỉ năm Git hash là dữ kiện chính xác.

**Các bất định quan trọng:**

1. Tài liệu không cho biết kho mã thực sự bắt đầu khi nào. Việc dồn Phase 1 đến 5B vào 52 ngày với 324 giờ là một bản tái dựng nén. Cần đối chiếu `git log --date=short` trước khi báo cáo dùng bất kỳ ngày nào như dữ kiện.  
2. Một số phân bổ khác với bản tóm tắt ban đầu của bạn, vì bám tài liệu:  
   * Kiểm tra trích dẫn nằm ở Phase 3\.  
   * Bộ che dữ liệu cá nhân xuất hiện từ Phase 3, còn việc tích hợp Presidio nằm ở 4.8D. Tài liệu không nêu cách hiện thực ban đầu hay quan hệ giữa hai bước này.  
   * Bộ điều hướng 7 chế độ được đặt ở Phase 4, vì tài liệu chỉ cho biết nó frozen cùng `3e33e2c`.  
3. Hai điểm trong tài liệu vẫn chưa được làm rõ: mã lý do của kịch bản T18, và việc số test đạt giảm từ 337 xuống 319 khi phân lại các bộ test có điều kiện.  
4. Không có bằng chứng về Git checkpoint riêng cho Phase 1, 2, 3, 4\. Các mốc đó chỉ là mốc quản lý tái dựng, và deliverable của chúng nằm trong baseline frozen `3e33e2c`.

**Phạm vi thời gian:** Timeline bao phủ toàn bộ giai đoạn báo cáo từ 14/08/2026 đến 04/10/2026, bao gồm cả các ngày nghỉ, ngày buffer hoặc ngày không có hoạt động dự án. Các ngày không có công việc nào là 16/08, 23/08, 30/08, 02/09 (Quốc khánh) và 13/09.

## **B. Master phase timeline**

| Phase | Thời gian | Mục tiêu chính | Hoạt động chính | Thành viên chính | Thành viên hỗ trợ | Deliverable | Phụ thuộc | Điều kiện kết thúc | Trạng thái tại 04/10/2026 | Mức bằng chứng |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 1 | 14/08–19/08 | Nền tảng ứng dụng | Môi trường và CSDL, khung giao diện, xác thực, lược đồ câu trả lời, nhà cung cấp giả lập | D (backend), B (giao diện) | A, C, E | Đăng nhập, màn hình hỏi đáp, backend xác thực | Không | Rà soát kết thúc phase (mốc quản lý tái dựng); checklist đạt | Hoàn thành, nằm trong baseline frozen `3e33e2c`; không có Git checkpoint riêng | ES về nội dung; RE về ngày, thời lượng, phân công |
| 2 | 20/08–28/08 | Nạp tài liệu và vòng đời tài liệu | Lược đồ, tải lên và quarantine, phân tích, chia đoạn, embedding, vòng đời | D | A, B, C, E | Luồng đến INDEX\_READY, quy tắc một phiên bản ACTIVE, 6 kiểm thử CSDL | Phase 1 | Rà soát kết thúc phase (mốc tái dựng); luồng chạy được trên CSDL sạch | Hoàn thành, nằm trong `3e33e2c`; không có checkpoint riêng | ES / RE |
| 3 | 29/08–06/09 | RAG kết hợp có căn cứ | Truy xuất từ khóa và vector, RRF, sinh câu trả lời, kiểm tra trích dẫn, bộ che dữ liệu | C | A, B, D, E | Câu trả lời có căn cứ, 12 kiểm thử CSDL | Phase 2 | Rà soát kết thúc phase (mốc tái dựng) | Hoàn thành, nằm trong `3e33e2c`; không có checkpoint riêng | ES / RE |
| 4 | 07/09–12/09 | Xem nguồn, hồ sơ nghiệp vụ, kiểm toán, đa nhà cung cấp, điều hướng | Quyền V1, ngăn nguồn, hồ sơ, nhật ký kiểm toán, bộ chuyển đổi mô hình, bộ điều hướng | D | A, B, C, E | Ngăn nguồn, hồ sơ nghiệp vụ, kiểm toán, 41 kiểm thử CSDL | Phase 3 | Rà soát kết thúc phase (mốc tái dựng) | Hoàn thành, nằm trong `3e33e2c`; không có checkpoint riêng | ES / RE |
| 4.8A–F | 14/09–20/09 | Đánh giá và kiểm chứng thành phần AI Core | Baseline 34 ca, Docling, BGE, Presidio, ClamAV, Langfuse, hồi quy | C | A, B, D, E | 6 báo cáo thành phần, Playwright 9/9 | Phase 4 | Báo cáo đủ, nhãn trạng thái đúng, 34/34, 9/9 | Hoàn thành và frozen: Product UI v1, Interaction Layer v1, AI Core v1 (`3e33e2c`) | ES / RE |
| 5 Master Spec | 21/09–22/09 | Đặc tả Phase 5 | Yêu cầu, chuỗi 10 bước, bản nháp lược đồ, 18 kịch bản, khung 26 nút | A | C, D, E | Master Spec frozen | AI Core v1 | Đặc tả được rà soát và ghi nhận | Hoàn thành và frozen (`a7aa22e`) | ES / RE |
| 5A | 23/09–28/09 | Nền tảng phân quyền | Migration `0007`, Engine V2, dual-read, tích hợp runtime, kiểm thử ranh giới | D | A, C, E, B | 14 bảng, 4 enum, 50 test đơn vị, kết quả ranh giới runtime | Master Spec | Ranh giới runtime và 34/34 đã xác minh | Hoàn thành và frozen (`dd06ceb` triển khai, `7188f17` đóng băng), LOCAL-DB-VALIDATED | ES / RE |
| 5B | 29/09–03/10 | Khung tổ chức và thử nghiệm KHDN | Seed, tài khoản, tài liệu A–G, T01–T18, kiểm tra ranh giới, hồi quy | D | A, C, E, B | 26 nút OFFICIAL\_SKELETON, 6 nút PILOT\_DEMO, 18/18 | 5A đã frozen | 18/18, 0 rò rỉ, seed idempotent, 34/34 | Hoàn thành và frozen (`bac1f4c`), LOCAL-DB-VALIDATED | ES / RE |
| Kết thúc kỳ báo cáo | 04/10 | Chốt trạng thái | Tổng hợp trạng thái và bằng chứng | A | E | Bảng trạng thái, sổ bằng chứng | 5B | Khớp tài liệu dự án | Đã chốt tại mốc cắt báo cáo | RE |
| 5C | Sau 04/10, chưa xếp lịch | Giao diện quản trị phân quyền | Cây tổ chức, gán người dùng, soạn chính sách tài liệu, trình mô phỏng quyền | B (dự kiến) | A, D, E | Chưa có | 5B | Chưa xác định | Kế hoạch, chưa bắt đầu | PL – Kế hoạch |
| 5D | Tương lai | Enterprise Operations | Chưa phân rã | Chưa phân công |  | Chưa có | 5C | Chưa xác định | Phạm vi tương lai | PL – Kế hoạch |

## **C. Timeline thực hiện chi tiết**

Thời lượng là số giờ của người phụ trách. Phần tham gia ngắn của người hỗ trợ không được tính. Khi người hỗ trợ làm việc đáng kể thì có dòng riêng. Mức bằng chứng viết tắt: ES \= ES – Có bằng chứng, RE \= RE – Tái dựng.

| ID | Ngày | Phase | Nhóm công việc | Tên công việc | Nội dung thực hiện chi tiết | Người phụ trách | Người hỗ trợ | Thời lượng | Tiền nhiệm | Đầu ra | Điều kiện hoàn thành | Bằng chứng cần lưu | Mức bằng chứng |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| T01 | 14/08 | 1 | Lập kế hoạch | Khởi động dự án và kế hoạch Phase 1 | Thống nhất cấu trúc repository và quy ước làm việc; xác định deliverable và tiêu chí nghiệm thu Phase 1 (khung ứng dụng, xác thực, giao diện nền); thống nhất cách tích hợp nhánh, cách rà soát và nguyên tắc cập nhật tài liệu | A | B,C,D,E | 1,5 giờ | Không | Ghi chú kế hoạch Phase 1 | Cả nhóm đã đọc và thống nhất | Ghi chú kế hoạch | RE |
| T02 | 14/08 | 1 | Giao diện | Thiết kế token và wireframe | Chốt bảng màu và token theo `docs/DESIGN_SYSTEM.md`; vẽ wireframe màn hình đăng nhập, màn hình hỏi đáp và bố cục ba vùng trên desktop; xác định quy tắc hiển thị 390px dùng ngăn kéo | B | A | 2 giờ | T01 | Token; wireframe | A đã xem và đồng ý | `docs/DESIGN_SYSTEM.md` | ES |
| T03 | 14/08 | 1 | Môi trường | Thiết lập môi trường và cơ sở dữ liệu | Cài PostgreSQL 17 và bật pgvector; khởi tạo dự án Next.js (App Router, TypeScript); cấu hình Drizzle ORM và chuỗi kết nối; chạy migration `0000_phase_1_foundation.sql`; kiểm tra ứng dụng kết nối được CSDL; ghi các bước cài đặt | D | A | 3 giờ | T01 | Ứng dụng chạy cùng CSDL | Truy vấn thử thành công từ bản checkout mới | `0000_phase_1_foundation.sql` | ES |
| T04 | 14/08 | 1 | Kiểm thử | Chiến lược kiểm thử và bộ chạy test | Xác định các mức kiểm thử (đơn vị, tích hợp, đầu cuối) và nơi lưu bằng chứng nghiệm thu; cấu hình Vitest kèm một bài test mẫu; chọn Playwright cho kiểm thử đầu cuối | E | A | 1,5 giờ | T01 | Chiến lược; bộ chạy test | Bài test mẫu chạy đạt | Ghi chú chiến lược | RE |
| T05 | 15/08 | 1 | Giao diện | Khung bố cục và trang đăng nhập | Dựng bố cục ba vùng và trang đăng nhập theo token; thêm lớp chặn truy cập chưa xác thực (`proxy.ts`, layout đã xác thực) dùng phiên giả lập đến khi T06 xong; kiểm tra hiển thị 390px | B | D | 2,5 giờ | T02, T03 | Khung giao diện; trang đăng nhập | Hiển thị đúng ở desktop và 390px, không tràn ngang | Mã giao diện | ES |
| T06 | 15/08 | 1 | Bảo mật | Xác thực phía backend | Tạo bảng người dùng; xử lý đăng nhập với mật khẩu băm bcrypt (cost 12); phát hành cookie phiên ký HMAC-SHA256, HttpOnly, SameSite=Strict; từ chối khóa bí mật ngắn hơn 32 ký tự; viết endpoint đăng nhập và đăng xuất | D | E | 3 giờ | T03 | Endpoint xác thực | Đăng nhập đúng nhận cookie, sai bị từ chối | Mã xác thực | ES |
| T07 | 17/08 | 1 | Giao diện | Nối trang đăng nhập với xác thực | Kết nối form đăng nhập với endpoint ở T06; layout nhận biết phiên; chức năng đăng xuất; hiển thị lỗi khi sai mật khẩu | B | D | 2 giờ | T05, T06 | Luồng đăng nhập hoàn chỉnh | Đăng nhập và đăng xuất được trên trình duyệt | Mã giao diện | RE |
| T08 | 17/08 | 1 | AI/RAG | Lược đồ câu trả lời có cấu trúc | Định nghĩa lược đồ Zod cho hai loại phản hồi: trò chuyện thông thường và trả lời có căn cứ (đánh giá, hành động theo thứ tự, cảnh báo, thông tin còn thiếu, trích dẫn, mức `groundingStatus`); tạo dữ liệu mẫu cho giao diện | C | B | 2 giờ | T01 | Lược đồ; dữ liệu mẫu | Dữ liệu mẫu qua kiểm tra lược đồ | Tệp lược đồ | ES |
| T09 | 17/08 | 1 | Kiểm thử | Tài khoản thử và test đơn vị xác thực | Tạo tài khoản và phòng ban thử cho môi trường phát triển; viết test đơn vị cho trường hợp sai mật khẩu, cookie bị sửa, phiên hết hạn | E | D | 1,5 giờ | T06 | Tài khoản thử; test đơn vị | Test chạy đạt | Kết quả test | RE |
| T10 | 17/08 | 1 | Kiểm thử | Ca kiểm thử xác thực và checklist Phase 1 | Viết các ca đăng nhập hợp lệ, không hợp lệ, giả mạo phiên, chuyển hướng khi chưa đăng nhập; lập checklist nghiệm thu Phase 1 | E | D | 1,5 giờ | T04, T06 | Ca kiểm thử; checklist | D đã xem | Danh sách ca | RE |
| T11 | 18/08 | 1 | Tích hợp | Tích hợp Phase 1 | Gộp các nhánh, xử lý xung đột; chạy ứng dụng với CSDL; kiểm tra luồng từ đăng nhập đến màn hình hỏi đáp; cập nhật `README.md` | A | B,D | 2 giờ | T07, T09 | Bản tích hợp | Luồng chạy thông suốt | `README.md` | RE |
| T12 | 18/08 | 1 | Giao diện | Khung màn hình hội thoại | Dựng danh sách tin nhắn, ô nhập và thành phần giữ chỗ cho câu trả lời có cấu trúc dựa trên dữ liệu mẫu T08; kiểm tra 390px | B | C | 2,5 giờ | T07, T08 | Khung hội thoại | Dữ liệu mẫu hiển thị đúng | Mã giao diện | RE |
| T13 | 18/08 | 1 | AI/RAG | Khung nhà cung cấp giả lập | Định nghĩa giao diện nhà cung cấp mô hình; thêm nhà cung cấp tất định `AI_MODEL=deterministic-grounded-v1` trả về câu trả lời đúng lược đồ | C | D | 1,5 giờ | T08 | Giao diện nhà cung cấp; nhà cung cấp giả lập | Trả về câu trả lời hợp lệ cho prompt thử | Mã nhà cung cấp | ES |
| T14 | 18/08 | 1 | Kiểm thử | Chạy test xác thực và kiểm tra 390px | Chạy các ca ở T10; kiểm tra thủ công 390px; ghi danh sách lỗi cho B và D | E | B,D | 1,5 giờ | T10, T11 | Kết quả; danh sách lỗi | Mọi ca đã chạy và ghi nhận | Nhật ký test | RE |
| T15 | 19/08 | 1 | Giao diện | Sửa lỗi, test khói Playwright, duyệt giao diện | Sửa lỗi giao diện từ T14; viết test khói Playwright (đăng nhập đến màn hình hỏi đáp) ở desktop và 390px; duyệt các màn hình theo checklist | B | E | 3 giờ | T12, T14 | Giao diện đã sửa; test khói | Test khói đạt; có ghi chú duyệt | Tệp test | RE |
| T16 | 19/08 | 1 | Bảo mật | Sửa lỗi xác thực | Sửa các lỗi xác thực từ T14; chạy lại test T09; bổ sung giới hạn tần suất truy cập lưu trong bộ nhớ nếu cần | D | E | 1,5 giờ | T14 | Bản sửa lỗi | Test xác thực đạt | Kết quả test | RE |
| T17 | 19/08 | 1 | Tài liệu | Tài liệu Phase 1 | Viết hướng dẫn cài đặt môi trường và tóm tắt kết quả kiểm thử Phase 1 | E | A | 1 giờ | T14 | Hướng dẫn; bản tóm tắt | A làm theo được hướng dẫn | Tài liệu | RE |
| T18 | 19/08 | 1 | Tích hợp | Rà soát kết thúc Phase 1 (mốc quản lý tái dựng) | Chạy lại test, đối chiếu kết quả với checklist, ghi nhận Phase 1 hoàn thành. Không có bằng chứng về Git checkpoint riêng cho phase này; deliverable được tích hợp vào baseline frozen `3e33e2c` | A | E | 1,5 giờ | T15, T16, T17 | Biên bản rà soát | Checklist đạt | Biên bản rà soát | RE |
| T19 | 20/08 | 2 | Lập kế hoạch | Kế hoạch Phase 2 | Xác định quy tắc tải lên (định dạng, kích thước, magic bytes), luồng từ vùng cách ly sang vùng đã duyệt, hai vòng đời xử lý và quản trị tài liệu, các trường siêu dữ liệu gắn với mỗi đoạn | A | D | 1,5 giờ | T18 | Kế hoạch Phase 2 | D đã xem | Ghi chú kế hoạch | RE |
| T20 | 20/08 | 2 | Cơ sở dữ liệu | Lược đồ tài liệu | Định nghĩa bảng tài liệu, phiên bản tài liệu, job xử lý, đoạn tài liệu (vector 1536 chiều, cột phục vụ tìm kiếm văn bản) và các enum trạng thái; sinh migration thuộc nhóm `0001`–`0006` | D | A | 3 giờ | T19 | Lược đồ; migration | Migration áp dụng được | Tệp migration | ES |
| T21 | 20/08 | 2 | Dữ liệu kiểm thử | Tài liệu tổng hợp | Soạn bộ tệp mẫu PDF, DOCX, XLSX, TXT gồm `VAB-SOP-DIGITAL-042` (có tiêu đề và bảng), tệp nhiều trang, tệp quá cỡ, tệp sai magic bytes; lập danh sách | E | A | 2 giờ | T19 | Bộ tệp mẫu | Bao phủ trường hợp hợp lệ và không hợp lệ | Danh sách tệp mẫu | ES |
| T22 | 21/08 | 2 | Lập kế hoạch | Rà soát tuần | Đối chiếu kết quả tuần 1 với checklist Phase 1; xác nhận phạm vi và người phụ trách Phase 2 | A | Cả nhóm | 1 giờ | T18 | Kế hoạch tuần | Người phụ trách được xác nhận | Ghi chú rà soát | RE |
| T23 | 21/08 | 2 | Backend | API tải lên và vùng cách ly | Xây endpoint tiếp nhận file; kiểm tra định dạng, kích thước, magic bytes; lưu file vào vùng quarantine của `LocalObjectStorage`; trong một transaction tạo bản ghi tài liệu, phiên bản DRAFT và job QUEUED; xử lý lỗi file không hợp lệ; chạy các kiểm thử liên quan | D | Không | 3 giờ | T20 | Endpoint tải lên | File không hợp lệ bị từ chối; file hợp lệ tạo đủ ba bản ghi | Mã API | ES |
| T24 | 22/08 | 2 | Giao diện | Giao diện tải lên và danh sách tài liệu | Dựng form tải lên và danh sách tài liệu hiển thị trạng thái xử lý và trạng thái quản trị | B | D | 2 giờ | T23 | Giao diện tải lên | Tải lên được từ trình duyệt | Mã giao diện | RE |
| T25 | 22/08 | 2 | Backend | Bộ phân tích tài liệu và bộ chạy job | Phân tích các định dạng được hỗ trợ (PDF bằng `pdf-parse`, DOCX bằng `mammoth`) thành khối nội dung có số trang; chuyển job qua các trạng thái đến PARSED | D | E | 3 giờ | T23 | Bộ phân tích tài liệu | Tệp mẫu được phân tích thành khối | Mã phân tích | ES |
| T26 | 22/08 | 2 | Kiểm thử | Ca kiểm thử nạp tài liệu | Viết ca cho tệp hợp lệ, quá cỡ, sai magic bytes và chuyển trạng thái | E | D | 1,5 giờ | T21, T23 | Ca kiểm thử | D đã xem | Danh sách ca | RE |
| T27 | 24/08 | 2 | AI/RAG | Embedding | Định nghĩa giao diện embedding; thêm `EMBEDDING_MODEL=deterministic-hash-v1` (1536 chiều) cho môi trường phát triển; viết hàm lưu vector từng đoạn vào pgvector | C | D | 2,5 giờ | T13, T20 | Hàm embedding | Vector được lưu cho đoạn mẫu | Mã embedding | ES |
| T28 | 24/08 | 2 | Backend | Chia đoạn theo cấu trúc | Chia đoạn không vượt qua tiêu đề lớn hoặc ranh giới trang; giữ bảng trong một đoạn khi có thể; ghi kèm mức phân loại, đơn vị sở hữu, trạng thái, ngày hiệu lực, đường dẫn tiêu đề; viết test đơn vị | D | E | 3 giờ | T25 | Bộ chia đoạn | Test đạt trên tệp mẫu | Mã và test | ES |
| T29 | 25/08 | 2 | Giao diện | Kiểm tra hợp lệ form tải lên | Kiểm tra định dạng và kích thước ở phía giao diện, thông báo lỗi dễ hiểu, khóa nút khi đang tải | B | D | 1,5 giờ | T24 | Form có kiểm tra hợp lệ | Tệp sai bị chặn trước khi gửi | Mã giao diện | RE |
| T30 | 25/08 | 2 | AI/RAG | Bước embedding trong job | Thêm bước embedding sau chia đoạn; đặt trạng thái INDEX\_READY; thử trên tài liệu mẫu | C | D | 1,5 giờ | T27, T28 | Bước embedding trong luồng | Tệp mẫu đạt INDEX\_READY kèm vector | Kết quả test | ES |
| T31 | 25/08 | 2 | Backend | Vòng đời tài liệu | Kích hoạt DRAFT sang ACTIVE trong transaction và thay thế phiên bản ACTIVE cũ; thêm chỉ mục duy nhất từng phần để mỗi tài liệu chỉ có một phiên bản ACTIVE; xử lý hết hạn và lưu trữ | D | Không | 2,5 giờ | T20 | Dịch vụ vòng đời | Kích hoạt lần hai thay thế lần một; ACTIVE trùng bị chặn | Mã dịch vụ; migration | ES |
| T32 | 26/08 | 2 | Kiến trúc | Rà soát kiến trúc nạp tài liệu | Rà soát sơ đồ trạng thái và ranh giới quarantine, vùng đã duyệt, vùng đã xử lý so với kế hoạch | A | D | 1 giờ | T28, T31 | Ghi chú rà soát | Lệch so với kế hoạch được ghi nhận | Ghi chú | RE |
| T33 | 26/08 | 2 | Giao diện | Giao diện chi tiết tài liệu | Dựng danh sách phiên bản; thao tác kích hoạt và thay thế | B | D | 2 giờ | T31 | Trang chi tiết | Thao tác chạy đúng với T31 | Mã giao diện | RE |
| T34 | 26/08 | 2 | Kiểm thử | Kiểm thử tích hợp CSDL Phase 2 | Viết 6 kiểm thử chạy trên PostgreSQL: từ tải lên đến INDEX\_READY, kích hoạt, một ACTIVE duy nhất, các đường từ chối | E | D | 2 giờ | T30, T31 | 6 kiểm thử | Chạy được trên CSDL cục bộ | Tệp test | ES |
| T35 | 26/08 | 2 | Backend | Xem lại và sửa theo kiểm thử | Đối chiếu T34 với hành vi của vòng đời và bộ chia đoạn; sửa chỗ lệch nếu có | D | E | 1 giờ | T34 | Bản sửa | T34 đạt | Commit | RE |
| T36 | 27/08 | 2 | Tích hợp | Rà soát tích hợp Phase 2 | Trên CSDL sạch chạy luồng từ tải lên đến INDEX\_READY và kích hoạt; đối chiếu với kế hoạch | A | D,E | 2 giờ | T34, T35 | Ghi chú rà soát | Luồng chạy được | Ghi chú | RE |
| T37 | 27/08 | 2 | Giao diện | Duyệt giao diện Phase 2 | Đi qua các màn hình tải lên, trạng thái, kích hoạt; ghi lỗi | B | E | 1 giờ | T33 | Ghi chú | Màn hình dùng được | Ghi chú | RE |
| T38 | 27/08 | 2 | Kiểm thử | Chạy test Phase 2 | Chạy bộ test đơn vị và tích hợp; ghi lỗi | E | D | 1,5 giờ | T34, T35 | Kết quả | Đã ghi nhận | Nhật ký test | RE |
| T39 | 28/08 | 2 | Tích hợp | Rà soát tuần và kết thúc Phase 2 (mốc quản lý tái dựng) | Rà soát tuần 2; đối chiếu tiêu chí Phase 2; ghi nhận Phase 2 hoàn thành. Không có bằng chứng về Git checkpoint riêng; deliverable nằm trong baseline `3e33e2c` | A | E | 1,5 giờ | T36, T38 | Biên bản rà soát | Tiêu chí đạt | Biên bản | RE |
| T40 | 28/08 | 2 | Tài liệu | Tài liệu Phase 2 | Mô tả luồng nạp tài liệu, sơ đồ trạng thái, kết quả kiểm thử | E | A | 1 giờ | T38 | Tài liệu | Khớp trạng thái đã cài | Tài liệu | RE |
| T41 | 29/08 | 3 | Kiến trúc | Phiên thiết kế kiến trúc RAG | Chốt thứ tự xử lý (phân tích câu hỏi, giới hạn ứng viên, tìm kiếm, kiểm tra quyền, xếp hạng lại, chuẩn bị ngữ cảnh, che dữ liệu, gọi nhà cung cấp, kiểm tra trích dẫn) và giao diện giữa các khối | A | C,D | 1,5 giờ | T39 | Ghi chú giao diện | C và D đã xem | Ghi chú kiến trúc | RE |
| T42 | 29/08 | 3 | AI/RAG | Truy xuất từ khóa | Xây truy vấn tìm kiếm văn bản (`tsvector`) từ thuật ngữ đã phân tích; xếp hạng bằng `ts_rank_cd`; định nghĩa số kết quả trả về; trả siêu dữ liệu đoạn cần cho kiểm tra trích dẫn (tài liệu, phiên bản, trang, đường dẫn tiêu đề); chạy các ca truy xuất | C | E | 2,5 giờ | T30, T41 | Truy xuất từ khóa | Tìm đúng đoạn cho câu hỏi mẫu | Mã truy xuất | ES |
| T43 | 29/08 | 3 | Bảo mật | Bộ che dữ liệu cá nhân ban đầu | Xây bộ che dữ liệu cá nhân cho nội dung gửi tới nhà cung cấp bên ngoài, thay bằng ký hiệu theo loại; nếu bộ che lỗi thì chặn yêu cầu và trả HTTP 503 `PII_GUARD_BLOCKED` | D | C | 2,5 giờ | T41 | Bộ che dữ liệu | Dữ liệu mẫu được che; lỗi thì chặn | Mã bộ che | ES |
| T44 | 29/08 | 3 | Kiểm thử | Ca độ liên quan truy xuất | Viết cặp câu hỏi và đoạn kỳ vọng từ bộ tài liệu mẫu | E | C | 1,5 giờ | T21 | Ca kiểm thử | C đã xem | Danh sách ca | RE |
| T45 | 31/08 | 3 | AI/RAG | Truy xuất vector và hợp nhất | Tạo embedding cho câu hỏi; tìm kiếm pgvector theo khoảng cách cosine có ngưỡng tương đồng; hợp nhất với kết quả từ khóa bằng RRF (k=60); viết test đơn vị | C | Không | 3 giờ | T27, T42 | Truy xuất kết hợp | Test đạt | Mã truy xuất | ES |
| T46 | 31/08 | 3 | Bảo mật | Tích hợp bộ che vào luồng gọi | Áp dụng bộ che cho câu hỏi, lịch sử, đoạn ngữ cảnh trước khi gọi nhà cung cấp; test cho trường hợp che thành công và chặn khi lỗi | D | E | 1,5 giờ | T43 | Luồng gọi có bảo vệ | Dữ liệu cá nhân gốc không xuất hiện trong đầu vào nhà cung cấp ở test | Kết quả test | ES |
| T47 | 31/08 | 3 | Kiểm thử | Chạy ca truy xuất | Chạy T44 với T42 và T45; ghi các trường hợp sai | E | C | 1,5 giờ | T44, T45 | Kết quả | Đã ghi nhận | Nhật ký | RE |
| T48 | 01/09 | 3 | Giao diện | Giao diện câu trả lời có cấu trúc | Hiển thị đánh giá, hành động, cảnh báo, thông tin còn thiếu và nhãn trích dẫn; nhận phản hồi dạng luồng | B | C | 2,5 giờ | T08, T12 | Giao diện câu trả lời | Dữ liệu mẫu hiển thị đúng | Mã giao diện | RE |
| T49 | 01/09 | 3 | AI/RAG | Sinh câu trả lời có căn cứ | Chuẩn bị ngữ cảnh trong giới hạn ký tự; dựng prompt; gọi nhà cung cấp giả lập; kiểm tra kết quả bằng Zod | C | D | 3 giờ | T13, T45, T46 | Luồng sinh câu trả lời | Trả về cấu trúc hợp lệ | Mã sinh câu trả lời | ES |
| T50 | 01/09 | 3 | Kiểm thử | Bộ ca golden đầu tiên | Soạn 10 ca: câu hỏi, nguồn kỳ vọng, mức căn cứ kỳ vọng, ca từ chối | E | C | 1,5 giờ | T44 | Bộ ca | C đã xem | Tệp ca | RE |
| T51 | 03/09 | 3 | Tích hợp | Nối luồng RAG | Nối phiên đăng nhập, phân tích câu hỏi, truy xuất, sinh câu trả lời và phản hồi; ánh xạ lỗi | A | C,D | 2 giờ | T46, T49 | Luồng RAG | Câu hỏi được trả lời đầu cuối | Mã luồng | RE |
| T52 | 03/09 | 3 | Giao diện | Trạng thái đang tải, rỗng, lỗi | Bổ sung trạng thái đang tải, trạng thái rỗng, thông báo lỗi cho màn hình hỏi đáp và danh sách tài liệu | B | Không | 2 giờ | T48 | Các trạng thái giao diện | Mỗi trạng thái hiển thị đúng | Mã giao diện | RE |
| T53 | 03/09 | 3 | AI/RAG | Kiểm tra trích dẫn | Đối chiếu từng trích dẫn với ngữ cảnh đã truy xuất; loại trích dẫn không hợp lệ; hạ mức `groundingStatus`; trả mức INSUFFICIENT khi thiếu căn cứ | C | Không | 3 giờ | T49 | Bộ kiểm tra trích dẫn | Trích dẫn giả bị loại trong test | Mã kiểm tra | ES |
| T54 | 03/09 | 3 | Kiểm thử | Mở rộng ca golden | Thêm ca có nhiều phiên bản hiệu lực mâu thuẫn và ca ngoài phạm vi tri thức | E | C | 1 giờ | T50 | Bộ ca mở rộng | C đã xem | Tệp ca | RE |
| T55 | 04/09 | 3 | Lập kế hoạch | Rà soát tuần | Rà soát tuần 3; xác nhận phần việc còn lại của Phase 3 | A | Cả nhóm | 1 giờ | T51 | Kế hoạch tuần | Đã xác nhận | Ghi chú | RE |
| T56 | 04/09 | 3 | Tích hợp | Kiểm thử tích hợp Phase 3 | Đặt câu hỏi trên tài liệu mẫu đã nạp; kiểm tra trích dẫn và việc che dữ liệu | A | C,E | 2 giờ | T51, T53 | Ghi chú kiểm thử | Câu trả lời trích đúng đoạn | Ghi chú | RE |
| T57 | 04/09 | 3 | AI/RAG | Tinh chỉnh | Điều chỉnh ngưỡng tương đồng và số kết quả theo ca của E; sửa lỗi phát hiện ở T56 | C | E | 2 giờ | T54, T56 | Truy xuất đã tinh chỉnh | Kết quả không kém đi | Kết quả ca | RE |
| T58 | 04/09 | 3 | Kiểm thử | Chạy kiểm thử tích hợp và tập golden | Chạy luồng ở T56 và tập golden; ghi kết quả | E | C | 1,5 giờ | T56 | Kết quả | Đã ghi nhận | Nhật ký test | RE |
| T59 | 05/09 | 3 | Giao diện | Biểu ngữ mức căn cứ | Hiển thị STRONG, PARTIAL, INSUFFICIENT, cảnh báo, lỗi 503 từ bộ che | B | C | 1,5 giờ | T48, T53 | Trạng thái giao diện | Mỗi trạng thái hiển thị đúng | Mã giao diện | RE |
| T60 | 05/09 | 3 | AI/RAG | Đánh giá chất lượng truy xuất | Chạy bộ câu hỏi mẫu; ghi tỷ lệ tìm đúng nguồn, thứ hạng và thời gian phản hồi; ghi nhận truy vấn chậm | C | E | 1,5 giờ | T57 | Kết quả đánh giá | Số liệu được ghi lại | Bảng kết quả | RE |
| T61 | 05/09 | 3 | Kiểm thử | Kiểm thử tích hợp CSDL Phase 3 | Viết 12 kiểm thử chạy trên PostgreSQL: truy xuất trên tài liệu đang hiệu lực, kiểm tra trích dẫn, chặn khi bộ che lỗi | E | C,D | 2 giờ | T57 | 12 kiểm thử | Đạt trên CSDL cục bộ | Tệp test | ES |
| T62 | 06/09 | 3 | Tích hợp | Rà soát kết thúc Phase 3 (mốc quản lý tái dựng) | Kiểm tra tiêu chí và kết quả; ghi nhận Phase 3 hoàn thành. Không có bằng chứng về Git checkpoint riêng; deliverable nằm trong baseline `3e33e2c` | A | E | 1,5 giờ | T58, T61 | Biên bản rà soát | Tiêu chí đạt | Biên bản | RE |
| T63 | 06/09 | 3 | Giao diện | Duyệt giao diện Phase 3 | Đi qua các trạng thái câu trả lời; ghi lỗi | B | E | 1 giờ | T59 | Ghi chú | Dùng được | Ghi chú | RE |
| T64 | 06/09 | 3 | Tài liệu | Tài liệu Phase 3 | Mô tả hành vi truy xuất, che dữ liệu, kết quả kiểm thử | E | A | 1 giờ | T61 | Tài liệu | Khớp mã nguồn | Tài liệu | RE |
| T65 | 07/09 | 4 | Kiến trúc | Phiên thiết kế Phase 4 | Xác nhận quy tắc truy cập V1 (phòng ban, vai trò, mức phân loại), cách xem nguồn, danh sách sự kiện hồ sơ và kiểm toán, các chế độ hội thoại | A | B,C,D | 1,5 giờ | T62 | Kế hoạch Phase 4 | Đã xem | Ghi chú | RE |
| T66 | 07/09 | 4 | Giao diện | Ngăn xem nguồn | Dựng ngăn xem nguồn hiển thị đoạn trích, mục, trang, tiêu đề, phiên bản của tài liệu | B | D | 2,5 giờ | T65 | Ngăn xem nguồn | Hiển thị đúng theo hợp đồng dữ liệu | Mã giao diện | ES |
| T67 | 07/09 | 4 | AI/RAG | Thiết kế cổng nhà cung cấp mô hình | Thiết kế cổng chung cho nhà cung cấp giả lập, HTTP tương thích, OpenAI, Gemini; cấu hình bằng biến môi trường; ràng buộc embedding 1536 chiều | C | D | 2,5 giờ | T49 | Bản thiết kế | D đã xem | Ghi chú thiết kế | ES |
| T68 | 07/09 | 4 | Bảo mật | Kiểm soát truy cập V1 | Viết `canUserViewDocument` theo ACL phòng ban và vai trò, thứ tự mức phân loại; trả 404 giống nhau khi tài liệu không được phép, không tồn tại hoặc bị thu hồi; test cho cả cho phép và từ chối | D | A | 3 giờ | T65 | Kiểm soát truy cập | Test cho phép và từ chối đạt | Mã truy cập | ES |
| T69 | 08/09 | 4 | Tích hợp | Checklist nghiệm thu Phase 4 | Lập checklist tiêu chí chấp nhận cho nguồn, hồ sơ, kiểm toán, điều hướng; đối chiếu với kế hoạch Phase 4 | A | E | 1 giờ | T65 | Checklist | E đã xem | Checklist | RE |
| T70 | 08/09 | 4 | AI/RAG | Bộ chuyển đổi nhà cung cấp | Viết bộ chuyển đổi Gemini phân tầng (mặc định, cao cấp, dự phòng) và OpenAI Responses; test bằng bản giả lập, không gọi dịch vụ thật | C | D | 3 giờ | T46, T67 | Bộ chuyển đổi | Test giả lập đạt | Mã chuyển đổi | ES |
| T71 | 08/09 | 4 | Backend | API nguồn và kiểm toán | Trả đoạn nguồn kèm thông tin vị trí; kiểm tra lại quyền ở mỗi lần xem hoặc tải; ghi bản ghi kiểm toán khi tải xuống | D | B | 2,5 giờ | T68 | API nguồn | Người không có quyền nhận 404 | Mã API | ES |
| T72 | 08/09 | 4 | Kiểm thử | Ca kiểm thử nguồn và quyền | Viết ca cho người được phép, không được phép, bị thu hồi quyền | E | D | 1,5 giờ | T68 | Ca kiểm thử | D đã xem | Danh sách ca | RE |
| T73 | 09/09 | 4 | AI/RAG | Bộ điều hướng ý định | Phân loại câu hỏi tất định vào 7 chế độ trước khi truy xuất; từ chối cục bộ, ghi sự kiện kiểm toán an ninh và không gọi nhà cung cấp với chế độ OUT\_OF\_SCOPE | C | A | 3 giờ | T53, T65 | Bộ điều hướng | Mỗi chế độ được điều hướng đúng trong test | Mã điều hướng | ES |
| T74 | 09/09 | 4 | Backend | Backend hồ sơ nghiệp vụ | Tạo, giao, leo thang, giải quyết hồ sơ; ghi sự kiện chỉ thêm; lưu tệp bằng chứng; migration thuộc nhóm `0001`–`0006` | D | B | 2,5 giờ | T68 | Dịch vụ hồ sơ | Test vòng đời đạt | Mã dịch vụ; migration | ES |
| T75 | 09/09 | 4 | Giao diện | Giao diện hồ sơ nghiệp vụ | Dựng danh sách, chi tiết và dòng thời gian sự kiện của hồ sơ theo hợp đồng dữ liệu T74 | B | D | 2,5 giờ | T74 | Giao diện hồ sơ | Hiển thị đúng theo hợp đồng | Mã giao diện | ES |
| T76 | 10/09 | 4 | Giao diện | Nối hồ sơ và chế độ hội thoại | Nối giao diện với dịch vụ hồ sơ; tải tệp bằng chứng; thao tác leo thang; hiển thị câu trả lời theo chế độ | B | C,D | 3 giờ | T73, T74, T75 | Luồng hồ sơ | Tạo và leo thang được hồ sơ | Mã giao diện | RE |
| T77 | 10/09 | 4 | AI/RAG | Tích hợp điều hướng | Gắn bộ điều hướng vào luồng chat: các chế độ không truy xuất, CASE\_CONTEXT, INTERNAL\_KNOWLEDGE đi qua RAG; test điều hướng | C | A | 2 giờ | T73 | Chat có điều hướng | Test đạt | Mã luồng | ES |
| T78 | 10/09 | 4 | Bảo mật | Nhật ký kiểm toán | Ghi bản ghi kiểm toán bất biến cho đăng nhập, từ chối truy cập, thay đổi chính sách, tải xuống, sự kiện hồ sơ | D | Không | 2,5 giờ | T71, T74 | Nhật ký kiểm toán | Sự kiện được ghi nhận | Mã kiểm toán | ES |
| T79 | 10/09 | 4 | Kiểm thử | Ca kiểm thử hồ sơ, kiểm toán, điều hướng | Viết ca cho vòng đời hồ sơ, sự kiện kiểm toán, 7 chế độ | E | D | 2 giờ | T73, T74 | Ca kiểm thử | D đã xem | Danh sách ca | RE |
| T80 | 11/09 | 4 | Lập kế hoạch | Rà soát tuần | Rà soát tuần 4; xác nhận phần việc còn lại của Phase 4 | A | Cả nhóm | 1 giờ | T77 | Kế hoạch tuần | Đã xác nhận | Ghi chú | RE |
| T81 | 11/09 | 4 | Tích hợp | Rà soát tích hợp Phase 4 | Gộp nhánh; chạy hành trình đăng nhập, tải tài liệu, hỏi đáp, xem nguồn, tạo hồ sơ | A | Cả nhóm | 2 giờ | T76, T77, T78, T79 | Bản tích hợp | Hành trình chạy được | Ghi chú | RE |
| T82 | 11/09 | 4 | Giao diện | Sửa lỗi và kiểm tra 390px | Sửa lỗi giao diện; kiểm tra ngăn nguồn và trang hồ sơ ở 390px | B | E | 1,5 giờ | T81 | Bản sửa | Không tràn ngang | Mã giao diện | RE |
| T83 | 11/09 | 4 | Kiểm thử | Kiểm thử tích hợp CSDL Phase 4 | Viết 41 kiểm thử chạy trên PostgreSQL cho quyền V1, hồ sơ nghiệp vụ, kiểm toán | E | D | 2,5 giờ | T78 | 41 kiểm thử | Chạy được cục bộ | Tệp test | ES |
| T84 | 11/09 | 4 | Backend | Xử lý phát hiện từ kiểm thử | Sửa các lỗi dịch vụ phát hiện qua T83 | D | E | 2 giờ | T83 | Bản sửa | T83 đạt | Commit | RE |
| T85 | 12/09 | 4 | Giao diện | Nội dung trợ giúp và duyệt giao diện Phase 4 | Soạn nội dung chế độ PRODUCT\_HELP (tải lên, hỏi đáp, trích dẫn, hồ sơ); duyệt các màn hình Phase 4 | B | C | 2,5 giờ | T73, T82 | Nội dung trợ giúp | Màn hình dùng được | Ghi chú | RE |
| T86 | 12/09 | 4 | Kiểm thử | Chạy bộ test Phase 4 | Chạy test đơn vị, tích hợp, Playwright; ghi lỗi | E | A,B | 1,5 giờ | T82, T84 | Kết quả | Đã ghi nhận | Nhật ký test | RE |
| T87 | 12/09 | 4 | Tài liệu | Tài liệu Phase 4 | Mô tả ngăn nguồn, hồ sơ, danh sách sự kiện kiểm toán | E | A | 1,5 giờ | T86 | Tài liệu | Khớp mã nguồn | Tài liệu | RE |
| T88 | 12/09 | 4 | Tích hợp | Rà soát kết thúc Phase 4 (mốc quản lý tái dựng) | Kiểm tra tiêu chí; ghi nhận Phase 4 hoàn thành. Không có bằng chứng về Git checkpoint riêng; deliverable nằm trong baseline `3e33e2c` | A | E | 1,5 giờ | T86, T87 | Biên bản rà soát | Tiêu chí đạt | Biên bản | RE |
| T89 | 14/09 | 4.8 | Lập kế hoạch | Cổng đánh giá và nhãn trạng thái | Xác định cổng đánh giá cho từng thành phần AI Core; thống nhất bộ nhãn (IMPLEMENTED, TESTED, REAL-RUNTIME-VALIDATED, NOT-LIVE-VALIDATED) để kết quả chỉ chạy trên bộ mô phỏng không bị báo cáo như kiểm chứng thật | A | C,E | 1,5 giờ | T88 | Danh sách cổng | Đã xem | Ghi chú | RE |
| T90 | 14/09 | 4.8A | Đánh giá | Bộ chạy đo baseline | Viết bộ chạy tính tỷ lệ tìm đúng nguồn, độ đúng trích dẫn, mức căn cứ, khả năng từ chối và rò rỉ trên nhà cung cấp tất định; soạn mẫu báo cáo | C | E | 3 giờ | T89 | Bộ chạy đo | Chạy được trên ca mẫu | Mã bộ chạy | ES |
| T91 | 14/09 | 4.8A | Kiểm thử | Bộ 34 ca golden | Xây 34 ca kiểm soát: câu hỏi, nguồn kỳ vọng, mức căn cứ, ca từ chối, kiểm tra rò rỉ | E | C | 2,5 giờ | T54 | Bộ golden | 34 ca đã được xem lại | Tệp ca | ES |
| T92 | 15/09 | 4.8 | Giao diện | Trạng thái theo chế độ hội thoại | Hiển thị trạng thái từ chối cho OUT\_OF\_SCOPE, chế độ đính kèm, trả lời thông thường | B | C | 2 giờ | T77 | Trạng thái giao diện | Mỗi trạng thái hiển thị đúng | Mã giao diện | RE |
| T93 | 15/09 | 4.8A | Đánh giá | Chạy baseline, chỉ số proxy, bộ chuyển đổi Ragas | Chạy 34 ca; tính các chỉ số `offline_proxy_*` và ghi rõ không phải kết quả Ragas chính thức; viết bộ chuyển đổi Ragas (`evaluation/ragas/run_ragas.py`) cần bộ chấm LLM trực tiếp nên không chạy; viết `baseline-v1.1.md` | C | E | 2,5 giờ | T90, T91 | Báo cáo baseline | Báo cáo nêu rõ proxy không phải Ragas | `baseline-v1.1.md`; `run_ragas.py` | ES |
| T94 | 15/09 | 4.8B | Backend | Tích hợp Docling | Tạo môi trường Python 3.13 (`.venv-docling`); runner CLI tách biệt `scripts/docling/parse_document.py` gọi qua `child_process.spawn`; chọn parser bằng `DOCUMENT_PARSER`; tự quay về `pdf-parse`/`mammoth` khi thiếu môi trường hoặc quá thời gian | D | C | 3 giờ | T28 | Bộ chuyển đổi Docling | Phân tích được tệp mẫu; quay về parser cũ khi lỗi | `parse_document.py` | ES |
| T95 | 16/09 | 4.8 | Lập kế hoạch | Rà soát tiến độ 4.8 | Kiểm tra tiến độ 4.8A đến 4.8C; chuẩn hóa mẫu báo cáo đánh giá từng thành phần | A | C,E | 1 giờ | T89 | Mẫu báo cáo | Đã xem | Ghi chú | RE |
| T96 | 16/09 | 4.8C | AI/RAG | Tích hợp BGE reranker | Tạo `.venv-reranker` (FlagEmbedding, PyTorch); chạy `BAAI/bge-reranker-v2-m3` qua tiến trình Python; bật bằng `RERANKER=bge`, giữ RRF và bộ xếp hạng tất định làm mặc định | C | D | 3 giờ | T93 | Bộ chuyển đổi xếp hạng lại | Xếp hạng lại được ứng viên mẫu | Mã bộ chuyển đổi | ES |
| T97 | 16/09 | 4.8A | Kiểm thử | Rà soát kết quả baseline | Kiểm tra thủ công một mẫu kết quả baseline; xác nhận cách diễn đạt trong báo cáo | E | C | 1,5 giờ | T93 | Ghi chú rà soát | Sai lệch được ghi nhận | Ghi chú | RE |
| T98 | 16/09 | 4.8C | Kiểm thử | Bộ ca xếp hạng lại | Soạn 13 ca xếp hạng với đoạn đứng đầu kỳ vọng | E | C | 1,5 giờ | T91 | 13 ca | Đã xem | Tệp ca | ES |
| T99 | 17/09 | 4.8 | Giao diện | Mở rộng kiểm thử đầu cuối | Mở rộng bộ Playwright lên 9 kịch bản trên Chromium (desktop và 390px) | B | E | 2,5 giờ | T92 | 9 kịch bản | 9/9 đạt | Tệp test | ES |
| T100 | 17/09 | 4.8C | Đánh giá | Benchmark BGE | Chạy 13 ca so với xếp hạng tất định cũ; tính MRR, Hit@1, Hit@3, nDCG@3 và độ trễ CPU; viết `bge-v1.md`, `reranker-comparison.md` | C | E | 2,5 giờ | T96, T98 | Báo cáo benchmark | Số liệu được ghi lại | `bge-v1.md`; `reranker-comparison.md` | ES |
| T101 | 17/09 | 4.8D | Bảo mật | Tích hợp Presidio | Tích hợp Presidio (v2.2.364) làm bộ che dữ liệu cá nhân; thêm bộ nhận dạng cho email, IP, số điện thoại Việt Nam, CCCD, tài khoản ngân hàng, thẻ tín dụng, mã số thuế; chặn yêu cầu khi lỗi (HTTP 503\) | D | C | 3 giờ | T46 | Bộ che Presidio | Che được dữ liệu thử; lỗi thì chặn | Mã bộ che | ES |
| T102 | 17/09 | 4.8D | Kiểm thử | Bộ ca PII | Soạn 24 ca dương tính và âm tính | E | D | 1,5 giờ | T46 | 24 ca | Đã xem | Tệp ca | ES |
| T103 | 18/09 | 4.8 | Lập kế hoạch | Rà soát tuần | Rà soát tuần 5; xác nhận phần việc 4.8 còn lại | A | Cả nhóm | 1 giờ | T100 | Kế hoạch tuần | Đã xác nhận | Ghi chú | RE |
| T104 | 18/09 | 4.8 | Giao diện | Rà soát khả năng tiếp cận và 390px | Kiểm tra thứ tự focus, nhãn ARIA, lỗi tràn ngang ở màn hình hỏi đáp, ngăn nguồn, hồ sơ | B | E | 2 giờ | T99 | Bản sửa | Không tràn ngang ở 390px | Mã giao diện | RE |
| T105 | 18/09 | 4.8B | Đánh giá | Benchmark Docling | So sánh Docling với parser cũ trên `VAB-SOP-DIGITAL-042` (số tiêu đề, bảng, ký tự); kiểm tra cơ chế quay về parser cũ; viết `docling-v1.1.md` và `parser-comparison.md` | C | E | 2 giờ | T94 | Báo cáo benchmark | Số liệu được ghi lại | `docling-v1.1.md`; `parser-comparison.md` | ES |
| T106 | 18/09 | 4.8E | Bảo mật | Cổng quét ClamAV | Viết client TCP (`nINSTREAM`, `PING`, `VERSION`) kèm phương án `clamscan`; chặn (fail-closed) khi dịch vụ quét lỗi; chỉ chuyển file sạch sang vùng đã duyệt | D | Không | 2 giờ | T23 | Cổng quét | Lỗi quét làm dừng nạp tài liệu trong test | Mã cổng quét | ES |
| T107 | 18/09 | 4.8D | Đánh giá | Benchmark Presidio | Chạy 24 ca; tính precision, recall, F1, độ chính xác che; viết `presidio-v1.md` | E | C | 1,5 giờ | T101, T102 | Báo cáo | Số liệu được ghi lại | `presidio-v1.md` | ES |
| T108 | 18/09 | 4.8E | Kiểm thử | Bộ ca ClamAV | Soạn 14 ca: file sạch, chữ ký EICAR, quá thời gian, dịch vụ không phản hồi (cùng ngày với T106, theo hợp đồng đã thống nhất) | E | D | 1,5 giờ | T106 | 14 ca | Đã xem | Tệp ca | ES |
| T109 | 19/09 | 4.8 | Giao diện | Bộ ảnh các trạng thái giao diện | Chụp ảnh các trạng thái (đang tải, rỗng, lỗi, mức căn cứ, từ chối) ở desktop và 390px làm bằng chứng giao diện | B | A | 1,5 giờ | T104 | Bộ ảnh | Đủ các trạng thái | Ảnh | RE |
| T110 | 19/09 | 4.8F | Bảo mật | Cổng theo dõi Langfuse | Tích hợp SDK Langfuse v3.39.2 sau proxy không ném lỗi; danh sách khóa cho phép; xóa văn bản dài hơn 200 ký tự và dữ liệu cá nhân; ẩn danh ID bằng SHA-256; chạy bộ giả lập 13 ca; đo độ trễ; viết `langfuse-v1.md` | C | D | 3 giờ | T101 | Cổng theo dõi; báo cáo | Lỗi theo dõi không ảnh hưởng hội thoại; bộ giả lập đạt | `langfuse-v1.md` | ES |
| T111 | 19/09 | 4.8E | Bảo mật | Bộ giả lập ClamAV | Viết bộ giả lập tất định cho 14 ca ở T108; viết `clamav-v1.1.md` nêu rõ không có daemon thật | D | E | 2 giờ | T106, T108 | Bộ giả lập; báo cáo | 14 ca chạy xong | `clamav-v1.1.md` | ES |
| T112 | 19/09 | 4.8 | Kiểm thử | Kiểm thử hồi quy toàn bộ | Chạy test đơn vị, tích hợp, 34 ca golden, Playwright; tổng hợp kết quả (chạy sau T110 và T111 cùng ngày) | E | A | 2 giờ | T100, T105, T107, T110, T111 | Bản tổng hợp | Kết quả đầy đủ | Nhật ký test | RE |
| T113 | 20/09 | 4.8 | Tích hợp | Rà soát đóng băng AI Core v1 | Kiểm tra đủ 6 báo cáo thành phần, nhãn trạng thái đúng, Playwright 9/9, golden 34/34; cập nhật mục lục đánh giá; đóng băng Product UI v1, Interaction Layer v1, AI Core v1 | A | E | 3 giờ | T112 | Bản đóng băng | Tiêu chí đạt | `3e33e2c`; `ai-core-v1-final-audit.md` | ES |
| T114 | 20/09 | 4.8 | Giao diện | Kiểm tra giao diện lần cuối | Kiểm tra lại desktop và 390px trên bản đã đóng băng | B | E | 1 giờ | T112 | Ghi chú | Không có hồi quy | Ghi chú | RE |
| T115 | 21/09 | 5 Spec | Kiến trúc | Yêu cầu phân quyền và thứ tự ưu tiên | Soạn `UserAccessPrincipalV2`, `DocumentAccessPolicyV2`, các phạm vi (SELF, ORG\_UNIT, SELF\_AND\_DESCENDANTS, EXPLICIT, BANK\_WIDE), nhóm hạn chế, chuỗi ưu tiên 10 bước | A | D | 3 giờ | T113 | Bản nháp đặc tả | D đã xem | Bản nháp | ES |
| T116 | 21/09 | 5 Spec | Đánh giá | Bảng tổng hợp nhãn trạng thái AI Core | Lập bảng tổng hợp kết quả và nhãn từ các báo cáo thành phần, để Master Spec không trộn kết quả mô phỏng với kiểm chứng thật | C | A | 1,5 giờ | T113 | Bảng tổng hợp | A đã xem | Bảng | RE |
| T117 | 21/09 | 5 Spec | Cơ sở dữ liệu | Bản nháp lược đồ đích | Phác thảo bảng cây đơn vị, chức vụ, vai trò chức năng, gán người dùng, chính sách tài liệu, ngoại lệ, nhóm hạn chế; đối chiếu với bảng Phase 4 | D | A | 2,5 giờ | T115 | Bản nháp | Khả thi với bảng hiện có | Bản nháp | RE |
| T118 | 21/09 | 5 Spec | Kiểm thử | Danh sách kịch bản T01–T18 | Soạn 18 kịch bản với kết quả ALLOW hoặc DENY kỳ vọng từ chuỗi ưu tiên | E | A | 2 giờ | T115 | Danh sách kịch bản | A đã xem | Mục trong đặc tả | ES |
| T119 | 22/09 | 5 Spec | Kiến trúc | Hoàn thiện Master Spec | Bổ sung khung 26 nút, định nghĩa nhánh thử nghiệm KHDN, chiến lược kiến trúc toàn ngân hàng với triển khai KHDN trước, ranh giới phạm vi; đối chiếu kịch bản với E | A | D,E | 3 giờ | T117, T118 | Master Spec frozen | Đã rà soát và ghi nhận | `a7aa22e`; `docs/architecture/phase-5-enterprise-authorization.md` | ES |
| T120 | 22/09 | 5 Spec | AI/RAG | Thiết kế cổng ranh giới | Xác định cổng: đoạn trái phép tới BGE bằng 0, tới LLM bằng 0; đặt kiểm tra quyền sau bước khám phá ứng viên và trước xếp hạng lại | C | A | 1,5 giờ | T115 | Định nghĩa cổng | A đã xem | Mục trong đặc tả | ES |
| T121 | 23/09 | 5A | Kiến trúc | Thống nhất giao diện | Chốt đầu vào, đầu ra, mã lý do của `evaluateAuthorizationV2()`; hợp đồng bộ tương thích V1/V2 | A | C,D | 1,5 giờ | T119 | Ghi chú giao diện | C và D thống nhất | Ghi chú | RE |
| T122 | 23/09 | 5A | AI/RAG | Yêu cầu bộ tiếp hợp truy xuất | Mô tả hành vi `candidateAuthorizationScope` và `authorizeCandidates` cho tài liệu V1 và V2 | C | D | 1,5 giờ | T120 | Yêu cầu | D đã xem | Ghi chú | RE |
| T123 | 23/09 | 5A | Cơ sở dữ liệu | Migration `0007` | Định nghĩa 4 enum và 14 bảng với khóa ngoại và chỉ mục; sinh migration chỉ thêm | D | A | 3 giờ | T119 | Migration `0007` | Không có câu lệnh phá hủy | `0007_phase_5a_enterprise_authorization.sql` | ES |
| T124 | 23/09 | 5A | Kiểm thử | Ma trận test đơn vị | Lập ma trận kết quả kết thúc cho từng bước trong 10 bước | E | D | 2 giờ | T119 | Ma trận | D đã xem | Ma trận | RE |
| T125 | 23/09 | 5A | Tích hợp | Rà soát lược đồ | Đối chiếu migration `0007` với Master Spec (sau T123 cùng ngày) | A | D | 1 giờ | T123 | Ghi chú rà soát | Chỗ thiếu được ghi nhận | Ghi chú | RE |
| T126 | 24/09 | 5A | Giao diện | Rà soát hiển thị khi không có quyền | Kiểm tra cách giao diện hiện phản hồi 404 giống nhau và trạng thái từ chối; xác nhận có cần thay đổi hay không (giao diện v1 đã frozen) | B | A | 1,5 giờ | T119 | Ghi chú rà soát | Kết luận rõ ràng | Ghi chú | RE |
| T127 | 24/09 | 5A | Phân quyền | Engine bước 1–5 | Cài bước xác thực, vòng đời tài liệu, từ chối tường minh, nhóm hạn chế, mức bảo mật; mã lý do quyết định; test đơn vị | D | E | 3 giờ | T121, T123 | Engine bước 1–5 | Test đơn vị đạt | Mã engine | ES |
| T128 | 24/09 | 5A | Kiểm thử | Kiểm tra migration và test bước 1–5 | Quét SQL tìm câu lệnh phá hủy; áp dụng vào CSDL tạm; viết test bước 1–5 theo ma trận | E | D | 2,5 giờ | T123, T124, T127 | Kết quả; test | Không có câu lệnh phá hủy; test đạt | Kết quả test | ES |
| T129 | 25/09 | 5A | Lập kế hoạch | Rà soát tuần | Rà soát tuần 6; xác nhận kế hoạch 5A | A | Cả nhóm | 1 giờ | T127 | Kế hoạch tuần | Đã xác nhận | Ghi chú | RE |
| T130 | 25/09 | 5A | AI/RAG | Bộ dựng phạm vi và `authorizeCandidates` | Viết phạm vi SQL (V1 theo ACL cũ; V2 loại ứng viên bị từ chối tường minh) và `authorizeCandidates()` theo giao diện đã chốt; test bằng đối tượng giả | C | D | 3 giờ | T122 | Hàm phạm vi | Test đạt | Mã truy xuất | ES |
| T131 | 25/09 | 5A | Phân quyền | Engine bước 6–10 và duyệt cây | Phạm vi đơn vị, chức vụ, vai trò chức năng, cấp quyền tường minh, quyết định chính sách đơn vị sở hữu; duyệt cây đơn vị cấp dưới; test đơn vị | D | E | 3 giờ | T127 | Engine hoàn chỉnh | Test đơn vị đạt | Mã engine | ES |
| T132 | 25/09 | 5A | Kiểm thử | Test bước 6–10 | Viết test theo ma trận (sau T131 cùng ngày) | E | D | 2 giờ | T131 | Test | Đạt | Tệp test | RE |
| T133 | 26/09 | 5A | AI/RAG | Bộ kiểm thử ranh giới | Dựng bộ theo dõi đầu vào của bộ xếp hạng lại và ngữ cảnh gửi mô hình; gài chuỗi bí mật vào đoạn trái phép để phát hiện rò rỉ | C | E | 2 giờ | T130 | Bộ kiểm thử | Phát hiện được rò rỉ trong ca âm tính | Mã kiểm thử | ES |
| T134 | 26/09 | 5A | Phân quyền | Bộ tiếp hợp tương thích V1/V2 | Viết bộ tiếp hợp dual-read: thiếu chính sách V2 không mở rộng quyền, chính sách V2 hỏng thì từ chối; nâng test đơn vị engine lên 50 bài đạt | D | E | 2,5 giờ | T131 | Bộ tiếp hợp | 50 test đạt | Mã tiếp hợp | ES |
| T135 | 26/09 | 5A | Tích hợp | Mốc triển khai Phase 5A | Chạy bộ test; xác nhận 14 bảng, 4 enum, 50/50 test; ghi tài liệu nền tảng | A | D | 1,5 giờ | T132, T134 | Mốc triển khai | Bộ test đạt | `dd06ceb`; `phase-5a-authorization-foundation.md` | ES |
| T136 | 27/09 | 5A | AI/RAG | Tích hợp runtime | Gọi `authorizeCandidates()` trong `retrieve()` trước bộ xếp hạng lại và trước khi tạo ngữ cảnh; áp dụng dual-read V1/V2 | C | D | 3 giờ | T133, T135 | Đường chạy đã tích hợp | Chạy được trên dữ liệu seed | Mã luồng | ES |
| T137 | 27/09 | 5A | Cơ sở dữ liệu | Áp dụng migration, kiểm tra đường chạy | Áp dụng `0007` vào PostgreSQL 17 cục bộ; kiểm tra đường V1 và V2 với chính sách thử; ghi chú migration và engine | D | C | 3 giờ | T135 | CSDL đã kiểm chứng | Các đường chạy đã xác minh | Ghi chú | ES |
| T138 | 27/09 | 5A | Kiểm thử | Kiểm thử ranh giới | Chạy 5 kiểm thử: ranh giới bộ xếp hạng lại, ranh giới LLM, tách biệt quản trị viên, ưu tiên từ chối tường minh, giới hạn nhóm hạn chế (sau T136, T137 cùng ngày) | E | C | 2 giờ | T136, T137 | Kết quả | Cả 5 cổng đạt | Nhật ký test | ES |
| T139 | 27/09 | 5A | Giao diện | Kiểm thử hồi quy giao diện | Chạy lại kiểm thử đầu cuối ở desktop và 390px sau tích hợp | B | E | 1,5 giờ | T136 | Kết quả | Không có hồi quy | Nhật ký test | RE |
| T140 | 28/09 | 5A | Đánh giá | Hồi quy golden và báo cáo 5A | Chạy lại 34 ca golden và toàn bộ test; viết báo cáo kiểm chứng runtime | C | E | 2 giờ | T138 | Báo cáo | 34/34 không đổi | `phase-5a-runtime-validation.md` | ES |
| T141 | 28/09 | 5A | Tài liệu | Cập nhật tài liệu luồng RAG | Cập nhật thứ tự xử lý (kiểm tra quyền trước xếp hạng lại) | C | A | 1 giờ | T136 | Tài liệu | Khớp mã nguồn | Tài liệu | RE |
| T142 | 28/09 | 5A | Tích hợp | Rà soát đóng băng Phase 5A | Kiểm tra kết quả ranh giới, golden 34/34, các bất biến dual-read; đóng băng | A | E | 2 giờ | T140 | Bản đóng băng | Tiêu chí đạt | `7188f17` | ES |
| T143 | 29/09 | 5B | Kiến trúc | Xác định khung và nhánh thử nghiệm | Lấy danh sách 26 nút chính thức và 6 nút thử nghiệm từ Master Spec; xác định quy tắc: nút PILOT\_DEMO là dữ liệu thử nghiệm, không phải đơn vị thực của VietABank | A | D | 1,5 giờ | T142 | Danh sách nút | D đã xem | Ghi chú | ES |
| T144 | 29/09 | 5B | Dữ liệu | Mô hình dữ liệu seed | Cấu trúc seed: 26 nút OFFICIAL\_SKELETON (cấp 0–2), 6 nút PILOT\_DEMO (cấp 3–4 dưới `KHOI_KHDN`), chức vụ, vai trò, nhóm hạn chế | D | A | 3 giờ | T143 | Mô hình seed | Số nút khớp | Mã seed | ES |
| T145 | 29/09 | 5B | Dữ liệu kiểm thử | Tài khoản và tài liệu mẫu | Soạn 8 tài khoản `@demo.local` và 7 tài liệu mẫu A–G (mức bảo mật tối thiểu, đơn vị sở hữu, chính sách, nhóm hạn chế) | E | A | 2,5 giờ | T119, T142 | Tài khoản; tài liệu mẫu | A đã xem | Danh sách | ES |
| T146 | 30/09 | 5B | Lập kế hoạch | Rà soát phạm vi 5B | Đối chiếu khung và nhánh thử nghiệm với Master Spec; kiểm tra không có nút PILOT\_DEMO nào bị mô tả như đơn vị thật của VietABank | A | D | 1 giờ | T143 | Ghi chú rà soát | Không có mô tả sai | Ghi chú | RE |
| T147 | 30/09 | 5B | Đánh giá | Ca truy xuất V2 | Soạn câu hỏi nhắm vào tài liệu A–G theo từng tài khoản; nguồn kỳ vọng và trường hợp bị từ chối | C | E | 2 giờ | T145 | Bộ ca | E đã xem | Tệp ca | RE |
| T148 | 30/09 | 5B | Dữ liệu | Seed idempotent | Viết `scripts/seed-phase5b.ts` dạng upsert; gán tài khoản vào đơn vị; chạy hai lần để kiểm tra trùng lặp | D | E | 3 giờ | T144, T145 | Tập lệnh seed | Không có bản ghi trùng | `seed-phase5b.ts` | ES |
| T149 | 30/09 | 5B | Dữ liệu kiểm thử | Nạp tài liệu mẫu | Tạo chính sách và đoạn mẫu cho tài liệu A–G trong CSDL | E | D | 2,5 giờ | T144, T145 | Dữ liệu đã nạp | Truy xuất được | Dữ liệu mẫu | ES |
| T150 | 01/10 | 5B | Giao diện | Kiểm thử trải nghiệm với tài khoản demo | Đăng nhập bằng vài tài khoản demo, quan sát kết quả hỏi đáp và ngăn nguồn, ghi nhận trải nghiệm | B | E | 1,5 giờ | T148, T149 | Ghi chú trải nghiệm | Đã ghi nhận | Ghi chú | RE |
| T151 | 01/10 | 5B | Phân quyền | Test runtime trên CSDL | Dùng dữ liệu seed: kiểm tra `authorizeCandidates` cho từng tài khoản trên đường V1 và V2 | D | C | 2,5 giờ | T148, T149 | Bài test | Đạt | Tệp test | RE |
| T152 | 01/10 | 5B | AI/RAG | Kiểm tra ranh giới V2 | Chạy truy xuất theo tài khoản có bộ theo dõi; xác nhận 0 đoạn trái phép tới BGE (V1, V2) và tới nhà cung cấp (sau T151 cùng ngày) | C | E | 2,5 giờ | T147, T151 | Kết quả | Số đếm bằng 0 | Nhật ký test | ES |
| T153 | 01/10 | 5B | Kiểm thử | Kịch bản T01–T18 | Viết `engine-v2-scenarios.test.ts` cho 18 kịch bản với quyết định và mã lý do kỳ vọng | E | D | 3 giờ | T118, T148 | Bộ kịch bản | 18 kịch bản đạt | `engine-v2-scenarios.test.ts` | ES |
| T154 | 02/10 | 5B | Lập kế hoạch | Rà soát tuần | Rà soát tuần 7; xác nhận checklist đóng băng 5B | A | Cả nhóm | 1 giờ | T153 | Checklist | Đã xác nhận | Ghi chú | RE |
| T155 | 02/10 | 5B | Tích hợp | Chạy lại seed | Chạy lại seed; xác nhận 0 bản ghi trùng; 26 \+ 6 nút | A | D | 1 giờ | T148 | Kết quả | Không có bản ghi trùng | Nhật ký | ES |
| T156 | 02/10 | 5B | Giao diện | Chạy lại Playwright | Chạy lại kiểm thử đầu cuối | B | E | 1 giờ | T152 | Kết quả | 9/9 đạt | Nhật ký test | RE |
| T157 | 02/10 | 5B | Đánh giá | Hồi quy golden dưới V2 | Chạy lại 34 ca golden trên đường V2 | C | E | 1 giờ | T152 | Kết quả | 34/34 | Báo cáo | ES |
| T158 | 02/10 | 5B | Kiểm thử | Hồi quy toàn bộ và kiểm tra chất lượng | Chạy T01–T18, golden, toàn bộ bộ test, typecheck, ESLint, Prettier | E | A | 2,5 giờ | T152, T153 | Kết quả chất lượng | 368 định nghĩa, 319 đạt, 49 bỏ qua; kiểm tra sạch | Nhật ký test | ES |
| T159 | 03/10 | 5B | Tích hợp | Rà soát đóng băng Phase 5B | Xác minh 18/18, số đếm ranh giới, seed idempotent, 34/34; xác nhận nhãn (LOCAL-DB-VALIDATED, chưa production-ready); đóng băng | A | E | 2,5 giờ | T155, T156, T157, T158 | Bản đóng băng | Tiêu chí đạt | `bac1f4c` | ES |
| T160 | 03/10 | 5B | Giao diện | Ảnh bằng chứng giao diện | Chụp ảnh màn hình đăng nhập, hỏi đáp, ngăn nguồn, hồ sơ ở desktop và 390px | B | A | 1,5 giờ | T156 | Bộ ảnh | Đã chụp | Ảnh | RE |
| T161 | 03/10 | 5B | Tài liệu | Báo cáo Phase 5B | Viết báo cáo Phase 5B gồm quy trình seed và trạng thái migration `0000`–`0007` | E | A,D | 2,5 giờ | T158 | Báo cáo | Khớp kết quả | `phase-5b-khdn-pilot.md` | ES |
| T162 | 04/10 | Kết thúc | Tích hợp | Tổng hợp trạng thái tại mốc cắt báo cáo | Cập nhật bảng trạng thái (phần frozen, cổng chờ staging, 5C và 5D còn kế hoạch); kiểm tra không dùng cách diễn đạt production-ready; lập sổ bằng chứng kèm nhãn tái dựng | A | E | 2,5 giờ | T159, T161 | Bảng trạng thái; sổ bằng chứng | Khớp tài liệu dự án | Tài liệu | RE |

## **D. Tóm tắt theo tuần**

Tuần được tính từ thứ Sáu 14/08, mỗi tuần 7 ngày.

| Tuần | Khoảng thời gian | Mục tiêu chính | Công việc trọng tâm | Thành viên chính | Đầu ra dự kiến | Trạng thái cuối tuần |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 1 | 14/08–20/08 | Phase 1, bắt đầu Phase 2 | Môi trường, xác thực, khung giao diện, lược đồ câu trả lời, lược đồ tài liệu | D, B, E, A | Đăng nhập và màn hình hỏi đáp | Phase 1 xong; lược đồ Phase 2 sẵn sàng |
| 2 | 21/08–27/08 | Luồng nạp tài liệu | Tải lên, phân tích, chia đoạn, embedding, vòng đời, 6 kiểm thử CSDL | D, E, B, C | Từ tải lên đến INDEX\_READY | Phase 2 đã tích hợp; chờ rà soát kết thúc |
| 3 | 28/08–03/09 | Kết thúc Phase 2, lõi Phase 3 | Truy xuất, bộ che dữ liệu, sinh câu trả lời, kiểm tra trích dẫn, nối luồng | C, D, A, E | Câu trả lời có căn cứ | Đã nối luồng; kiểm tra trích dẫn đã có |
| 4 | 04/09–10/09 | Kết thúc Phase 3, lõi Phase 4 | Kiểm thử Phase 3, ngăn nguồn, quyền V1, bộ chuyển đổi, hồ sơ, bộ điều hướng, kiểm toán | C, D, B, E | Xem nguồn, hồ sơ, điều hướng | Chờ rà soát tích hợp Phase 4 |
| 5 | 11/09–17/09 | Kết thúc Phase 4, 4.8A–D | 41 kiểm thử CSDL, baseline, Docling, BGE, Presidio | E, C, D, B | Bốn thành phần đã kiểm chứng | Phase 4 xong; 4.8 đang chạy |
| 6 | 18/09–24/09 | 4.8E–F, đóng băng, Master Spec, mở đầu 5A | ClamAV, Langfuse, `3e33e2c`, `a7aa22e`, migration `0007`, engine bước 1–5 | A, D, E, C | AI Core v1 và Master Spec frozen | Engine bước 1–5 xong |
| 7 | 25/09–01/10 | Hoàn tất 5A, xây 5B | `dd06ceb`, `7188f17`, seed, tài liệu mẫu, T01–T18, kiểm tra ranh giới V2 | D, C, E, A | 5A frozen; kịch bản 5B đạt | 5B chờ rà soát đóng băng |
| 8 | 02/10–04/10 | Đóng băng 5B, mốc cắt báo cáo | Hồi quy, `bac1f4c`, báo cáo 5B, bảng trạng thái | A, E | 5B frozen | Frozen đến Phase 5B, chưa production-ready |

## **E. Phân bổ khối lượng thành viên**

Tổng cộng 324,0 giờ.

| Thành viên | Vai trò | Tổng giờ ước tính | Phase tham gia chính | Thời điểm cao tải | Đầu ra chính |
| ----- | ----- | ----- | ----- | ----- | ----- |
| A | Trưởng dự án, tích hợp, quản lý dự án | 56,0 | Tất cả các buổi rà soát phase, Master Spec, đóng băng 5A và 5B | Tuần 6: 12,5 giờ | Kế hoạch phase, đặc tả, bản đóng băng, sổ bằng chứng |
| B | Giao diện và trải nghiệm | 53,5 | Phase 1, 3, 4, 4.8 | Tuần 1: 12 giờ; tuần 4: 10,5 giờ | Khung giao diện, câu trả lời, ngăn nguồn, hồ sơ, trạng thái giao diện, Playwright 9/9, ảnh bằng chứng |
| C | AI và RAG | 70,0 | Phase 3, 4, 4.8, 5A | Tuần 7: 15,5 giờ; tuần 4: 14 giờ | Truy xuất, sinh câu trả lời, kiểm tra trích dẫn, bộ điều hướng, baseline, BGE, Docling, Langfuse, tích hợp runtime |
| D | Backend, CSDL, bảo mật, phân quyền | 75,0 | Phase 1, 2, 4, 5A, 5B | Tuần 7: 17 giờ; tuần 2: 12,5 giờ | Xác thực, nạp tài liệu, vòng đời, quyền V1, hồ sơ, kiểm toán, Presidio, ClamAV, migration `0007`, Engine V2, seed |
| E | Kiểm thử, tài liệu, dữ liệu kiểm thử | 69,5 | Phase 3, 4.8, 5A, 5B | Tuần 5: 12,5 giờ; tuần 7: 12 giờ | Ca kiểm thử, bộ golden, tài khoản và tài liệu mẫu, T01–T18, báo cáo |

**Nhận xét về mức độ cân bằng:** Khối lượng nằm trong khoảng 53,5 đến 75,0 giờ, trung bình 64,8 giờ. D vẫn cao nhất với khoảng 23% tổng giờ, nhưng tỷ lệ D so với B giảm từ 1,77 xuống 1,40. Cả năm người đều nằm trong hoặc sát khoảng tham khảo bạn đưa ra.

**Vì sao có người nhiều giờ hơn:** D phụ trách nạp tài liệu, bảo mật và toàn bộ phân quyền, là phần nặng nhất của dự án. C gánh phần truy xuất, đánh giá và tích hợp runtime. B ít giờ hơn vì Product UI v1 đã hoàn thành trước Phase 5, và Phase 5 chủ yếu là backend.

**Điểm nghẽn:** D là điểm nghẽn tiềm tàng. D nằm trên chuỗi T123, T127, T131, T134, T135, và các công việc phân quyền quan trọng này không được chuyển cho người khác chỉ để cân bằng giờ.

**Điều chỉnh so với phiên bản trước:**

* A tăng từ 52,0 lên 56,0 giờ: thêm rà soát kiến trúc nạp tài liệu, checklist nghiệm thu Phase 4, rà soát tiến độ 4.8, rà soát phạm vi 5B.  
* B tăng từ 45,5 lên 53,5 giờ: thêm kiểm tra hợp lệ form tải lên, trạng thái đang tải/rỗng/lỗi, bộ ảnh các trạng thái giao diện, rà soát hiển thị khi không có quyền, kiểm thử trải nghiệm với tài khoản demo.  
* C tăng từ 66,5 lên 70,0 giờ: thêm đánh giá chất lượng truy xuất, benchmark Docling, bảng tổng hợp nhãn AI Core; chuyển benchmark Presidio sang E.  
* D giảm từ 80,5 xuống 75,0 giờ: chuyển tài khoản thử và test xác thực sang E, benchmark Docling sang C; bỏ kiểm tra chỉ mục truy xuất và rút gọn bước xem lại test Phase 2\.  
* E tăng từ 67,0 lên 69,5 giờ: nhận tài khoản thử, benchmark Presidio.

## **F. Kiểm tra tính khả thi theo ngày**

| Vấn đề cần kiểm tra | Kết quả |
| ----- | ----- |
| Ai bị giao quá nhiều giờ trong một ngày | Không ai quá 3 giờ/ngày. Các ngày 3 giờ gồm A (04/09, 11/09, 20–22/09), B (19/08, 10/09), C và D (nhiều ngày), E (17/08, 12/09, 16/09, 18/09, 01/10) |
| Dependency bị đảo ngược | Không. Phase 5A frozen (T142, 28/09) trước mọi công việc 5B (từ 29/09) |
| Công việc chạy trước tiền nhiệm | Không. Các chuỗi cùng ngày đều theo thứ tự trong ngày: T11→T14, T34→T35, T83→T84, T123→T125, T127→T128, T131→T132, T134→T135, T136→T138, T151→T152; T108 chạy theo hợp đồng đã thống nhất với T106 |
| Ngày quá tải | Không có ngày nào quá tải. Ngày cao nhất của toàn nhóm là 18/09 với 10 giờ |
| Chuỗi ngày làm việc liên tiếp | C làm 6 ngày liên tiếp (14–19/09, trung bình 2,7 giờ); D làm 5 ngày liên tiếp (07–11/09 và 23–27/09); E tối đa 5 ngày (29/09–03/10); A tối đa 4 ngày (20–23/09). Đã chèn ngày nghỉ cho D (28/09, 02–03/10) và E (15/09, 20/09, 22/09, 26/09, 28/09) |
| Task chia quá nhỏ | Không có dòng 0,5 giờ; việc ngắn nhất là 1 giờ (rà soát, duyệt giao diện, tài liệu). Đã gộp các việc cùng người cùng ngày, như kiểm tra migration với test bước 1–5 |
| Task nên chạy song song | Đã song song hóa ở 31/08, 08–10/09, 15–17/09, 25/09, 27/09, 30/09–01/10 (ít nhất ba người cùng làm) |

**Các sửa trực tiếp đã áp dụng trong bản này:**

* Chuyển T116 (rà soát lược đồ) sang cùng ngày với T123.  
* Chuyển kiểm tra ranh giới runtime sang E sau tích hợp.  
* Bỏ các việc cùng người cùng ngày không có lý do.

**Rủi ro nén lịch:** Quy mô công việc trong tài liệu (368 test, migration 14 bảng, ba môi trường Python tách biệt) có thể cần nhiều giờ hơn 324 giờ. Nếu lịch sử Git thực tế cho thấy công việc bắt đầu sớm hơn 14/08, các phase đầu phải được ghi là bản nén.

## **G. Các mốc quan trọng**

| Ngày | Mốc | Deliverable | Bằng chứng nghiệm thu | Trạng thái sau mốc |
| ----- | ----- | ----- | ----- | ----- |
| 19/08 | Rà soát kết thúc Phase 1 | Đăng nhập, màn hình hỏi đáp | Mốc quản lý được tái dựng, không có Git checkpoint riêng được chứng minh; checklist và test khói | Phase 1 hoàn thành |
| 28/08 | Rà soát kết thúc Phase 2 | Nạp tài liệu và vòng đời | Mốc quản lý được tái dựng, không có Git checkpoint riêng được chứng minh; 6 kiểm thử CSDL | Phase 2 hoàn thành |
| 06/09 | Rà soát kết thúc Phase 3 | RAG kết hợp, kiểm tra trích dẫn, bộ che dữ liệu | Mốc quản lý được tái dựng, không có Git checkpoint riêng được chứng minh; 12 kiểm thử CSDL | Phase 3 hoàn thành |
| 12/09 | Rà soát kết thúc Phase 4 | Xem nguồn, hồ sơ, kiểm toán, điều hướng | Mốc quản lý được tái dựng, không có Git checkpoint riêng được chứng minh; 41 kiểm thử CSDL | Phase 4 hoàn thành |
| 20/09 | Đóng băng AI Core v1 | Product UI v1, Interaction Layer v1, AI Core v1 | `3e33e2c`; 34/34, Playwright 9/9, 6 báo cáo thành phần | Frozen |
| 22/09 | Đóng băng Phase 5 Master Spec | `phase-5-enterprise-authorization.md` | `a7aa22e` | Đặc tả frozen |
| 26/09 | Triển khai Phase 5A | 14 bảng, 4 enum, Engine V2, 50 test đơn vị | `dd06ceb` | Đã triển khai, chưa kiểm chứng runtime |
| 28/09 | Đóng băng Phase 5A | Tích hợp runtime, kiểm thử ranh giới | `7188f17`; ranh giới runtime, 34/34 | 5A frozen, LOCAL-DB-VALIDATED |
| 03/10 | Đóng băng Phase 5B | Khung 26+6 nút, T01–T18, seed | `bac1f4c`; 18/18, 0 rò rỉ, 0 bản ghi trùng, 34/34 | 5B frozen, LOCAL-DB-VALIDATED |
| 04/10 | Mốc cắt báo cáo | Bảng trạng thái, sổ bằng chứng | Khớp tài liệu dự án | Chưa production-ready |

Các ngày trong bảng là tái dựng. Chỉ Git hash là chính xác.

## **H. Trạng thái dự án tại 04/10/2026**

**1\. Đã hoàn thành và frozen**

* Product UI v1, Interaction Layer v1 và AI Core v1 (`3e33e2c`).  
* Phase 5 Master Spec (`a7aa22e`).  
* Phase 5A (`7188f17`) và Phase 5B (`bac1f4c`), đều được kiểm chứng trên PostgreSQL 17 cục bộ với dữ liệu kiểm soát.  
* Phase 1 đến 4 hoàn thành nhưng không có Git checkpoint riêng, nằm trong baseline `3e33e2c`.

**2\. Đã triển khai nhưng còn cần xác minh thêm ở môi trường phù hợp**

* ClamAV, mới kiểm chứng bằng bộ mô phỏng, chưa có daemon thật.  
* Langfuse, mới kiểm chứng bằng bộ giả lập trong bộ nhớ, chưa có backend thật.  
* Docling đã kiểm chứng trong môi trường cục bộ, còn chờ worker chạy trong container.  
* BGE reranker mới chạy trên CPU, chờ GPU.  
* Bộ chuyển đổi Ragas chính thức đã có, nhưng chưa có lần chạy chính thức.  
* Các bộ chuyển đổi OpenAI và Gemini, chưa nêu kiểm chứng trực tiếp.  
* 49 bài test đang bỏ qua.

**3\. Đã lên kế hoạch nhưng chưa bắt đầu**

* Phase 5C (giao diện quản trị phân quyền).  
* Phase 5D.  
* Mọi cổng staging và production.

**4\. Phạm vi tương lai / ngoài baseline hiện tại**

* Microsoft Entra ID với MFA.  
* Giới hạn tần suất phân tán bằng Redis.  
* Lưu trữ S3/MinIO có mã hóa.  
* OCR trực tiếp.  
* GPU, vì mục tiêu độ trễ RAG dưới 3 giây chưa đạt.  
* Mô hình hóa đơn vị con của các khối ngoài KHDN.  
* Mọi triển khai tại VietABank. Dự án chưa được VietABank đặt hàng, phê duyệt, đánh giá hay triển khai, và hệ thống chưa production-ready.

## **I. Các thay đổi so với phiên bản trước**

| Nội dung điều chỉnh | Phiên bản trước | Phiên bản mới | Lý do |
| ----- | ----- | ----- | ----- |
| Kết thúc Phase 1–4 | "Tạo Git checkpoint" | "Rà soát kết thúc phase (mốc quản lý tái dựng)", kèm ghi chú không có checkpoint riêng | Tài liệu không có hash riêng cho các phase này |
| Task khởi động | Có quy tắc "mỗi phase kết thúc bằng Git checkpoint" | Chỉ còn cấu trúc repository, quy ước, deliverable, tiêu chí nghiệm thu, cách tích hợp, cách rà soát, nguyên tắc cập nhật tài liệu | Quy tắc đó không có bằng chứng |
| Chi tiết kỹ thuật bị hạ ES xuống RE hoặc bỏ | Chỉ mục GIN và kế hoạch truy vấn; giới hạn tần suất đăng nhập; đoạn lân cận ở ngăn nguồn; liệt kê kịch bản Playwright; tạo hồ sơ từ luồng chat; ghi nhật ký đăng xuất; tên lỗi cổng quét; cách chạy analyzer/anonymizer của Presidio; danh sách thực thể ở bộ che Phase 3 | Đã bỏ hoặc rút gọn; giữ ES cho `bcrypt` cost 12, HMAC-SHA256, 1536 chiều, `ts_rank_cd`, RRF k=60, `.venv-docling`, `child_process.spawn`, FlagEmbedding/PyTorch, `nINSTREAM`, SDK Langfuse v3.39.2, ngưỡng 200 ký tự, các tên tệp báo cáo | Chỉ giữ chi tiết có trong tài liệu dự án |
| Khối lượng A–E | 52,0 / 45,5 / 66,5 / 80,5 / 67,0 giờ | 56,0 / 53,5 / 70,0 / 75,0 / 69,5 giờ | Phù hợp khoảng tham khảo; công việc phân quyền của D không chuyển đi |
| Số dòng chi tiết | 152 | 162 | Thêm việc cho A, B, C, E; bỏ các việc không còn cần |
| Chuyển người phụ trách | Presidio benchmark ở C; Docling benchmark ở D; tài khoản thử ở D | Presidio benchmark ở E; Docling benchmark ở C; tài khoản thử ở E | Cân bằng khối lượng theo chuyên môn |
| Cách diễn đạt về phạm vi thời gian | "Mọi ngày đã được bao phủ" | Timeline bao phủ toàn bộ giai đoạn, kể cả ngày nghỉ và buffer; liệt kê 5 ngày không có hoạt động | Theo yêu cầu của bạn |

## **Kiểm tra cuối cùng**

* Toàn bộ nội dung viết bằng tiếng Việt, chỉ giữ tiếng Anh cho tên công nghệ, tên tệp, tên hàm và Git hash.  
* Mọi ngày nằm trong khoảng 14/08/2026 đến 04/10/2026, và các ngày nghỉ được liệt kê.  
* Không có hash nào được tự tạo. Phase 1–4 chỉ có mốc quản lý tái dựng.  
* Không ai quá 3 giờ/ngày, và dependency không bị đảo ngược.  
* Phase 5A hoàn thành trước Phase 5B, Phase 5C chưa được ghi nhận là xong.  
* Không có tuyên bố production-ready, không có tuyên bố VietABank phê duyệt hay triển khai, và không có hoạt động Jira trong lịch sử.

Mình chờ bạn duyệt Master Timeline này trước khi chuyển sang WBS.

