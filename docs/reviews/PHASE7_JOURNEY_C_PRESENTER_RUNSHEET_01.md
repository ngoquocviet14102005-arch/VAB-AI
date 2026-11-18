# Hành trình C — Phiếu chạy cho người trình bày (presenter run sheet)

Dành cho người thật trình bày Hành trình C (phân quyền theo vai trò, khối KHDN pilot). Kịch bản chi tiết và kết quả đã ghi: [PHASE7_DEMO_SCRIPT_FINAL_01.md](PHASE7_DEMO_SCRIPT_FINAL_01.md) §II-C. Bằng chứng dry-run tự động: `work/phase7/journeyc-dryrun/` (ngoài git).

## 0. Chuẩn bị (10 phút trước buổi chạy)

1. Khởi động cụm PostgreSQL (port 15432) nếu đang tắt; chờ ~40 giây.
2. Đưa dữ liệu về trạng thái sạch: xem runbook reset ở §V của kịch bản (seed lại + `embed:backfill -- --fake`).
3. Chạy app với `ENABLE_DEMO_AUTH=false` (`npm run dev`, hoặc bản production-build theo HANDOFF §4.5).
4. **Khởi động lại app ngay trước buổi chạy.** Bộ giới hạn đăng nhập trong bộ nhớ là 8 lần mỗi vòng đời server; Hành trình C cần 8 lần đăng nhập.
5. Mở `/login` một lần để làm nóng (lần đầu biên dịch chậm). Mật khẩu mọi tài khoản: `DemoOnly!2026`.

## 1. Thứ tự và lời thoại gợi ý

| # | Tài khoản (hiển thị) | Việc làm | Câu hỏi (gõ nguyên văn) | Kết quả phải thấy | Câu nói |
|---|---|---|---|---|---|
| 1 | `rm.khdn@demo.local` (Nam Lê Hoàng) | Thử vào `/app/admin` | — | Chuyển về `/app/forbidden` | "Nhân viên không có đường vào quản trị." |
| 1 | cùng tài khoản | Hỏi chat | `Hướng dẫn nghiệp vụ nội bộ về quản lý danh mục và tiếp thị khách hàng SME` | Có trích dẫn "Sổ tay nghiệp vụ Quan hệ Khách hàng Doanh nghiệp SME v1" | "Đúng tài liệu của phòng mình." |
| 1 | cùng tài khoản | Hỏi chat | `Quy định nội bộ về phương pháp chiết khấu dòng tiền và xếp hạng tín dụng?` | Chỉ trích "Quy trình vận hành chung KHDN v1"; không có nội dung thẩm định tín dụng | "Tài liệu mật thẩm định không xuất hiện, kể cả dưới dạng đoạn trích." |
| 2 | `analyst.credit@demo.local` | Hỏi chat | cùng câu chiết khấu dòng tiền | Trích "Hướng dẫn thẩm định và phân tích tín dụng KHDN SME v1" | "Cùng câu hỏi, vai trò thẩm định thì thấy." |
| 2 | `head.khdn.sme@demo.local` hoặc `deputy.khdn.sme@demo.local` | như trên | như trên | như trên | "Lãnh đạo phòng cũng vậy." |
| 3 | `auditor@demo.local` (Toán Vũ Kiểm) | Hỏi chat | `Tài liệu nội bộ báo cáo kiểm toán độc lập về các sai phạm phát hiện tại các chi nhánh` | Trích "Báo cáo kiểm toán nội bộ chuyên đề rủi ro tín dụng doanh nghiệp v1" | "Kiểm toán nội bộ có mức mật và nhóm giới hạn đúng." |
| 3 | `employee.khdn@demo.local` (Hà Đỗ Thu) | như trên | như trên | Không thấy báo cáo kiểm toán; chỉ tài liệu chung | "Cùng khối KHDN nhưng không thuộc nhóm kiểm toán." |
| 4 | `retail.staff@demo.local` | Hỏi chat | `Hướng dẫn nghiệp vụ nội bộ về quản lý danh mục và tiếp thị khách hàng SME` | Từ chối: "Chưa tìm thấy đủ tài liệu nội bộ được phê duyệt…" | "Cùng vai trò nhưng khác đơn vị: bị chặn theo ranh giới đơn vị." |
| 4 | `sysadmin@demo.local` | Vào `/app/admin` rồi hỏi chat | câu kiểm toán ở bước 3 | Vào được `/app/admin`; chat bị từ chối | "Quyền quản trị IT không đi xuyên qua quyền dữ liệu." |

Đăng xuất giữa các tài khoản (nút đăng xuất ở thanh dưới sidebar). Tổng 8 lần đăng nhập: đừng đăng nhập sai thêm.

## 2. Những điểm cần nói thật với khán giả

- Câu trả lời là **trích đoạn tất định** (fake provider), không phải suy luận của mô hình thật; trên màn hình có dòng cảnh báo đó.
- Khi tài liệu bị chặn, hệ thống thường trả về tài liệu chung được phép xem, không phải lúc nào cũng là câu từ chối. Câu từ chối chỉ xuất hiện khi không có nguồn nào được phép (retail.staff, sysadmin, hoặc câu hỏi ngoài kho tri thức).
- Dữ liệu 100% synthetic; chưa nối AI thật, chưa kiểm tra upload/antivirus/OCR, chưa chạy trên HTTPS thật.

## 3. Xử lý sự cố nhanh

| Hiện tượng | Cách xử lý |
|---|---|
| Đăng nhập báo quá nhiều lần | Khởi động lại app, mở `/login` làm nóng, thử lại |
| Trang trắng/500 lúc đầu | Chờ biên dịch lần đầu 20–30 giây rồi tải lại |
| Chat lỗi kết nối DB | Cụm PG đang tắt: khởi động lại, chờ ~40 giây |
| Câu trả lời khác bảng trên | Chạy lại reset dữ liệu (§0.2) rồi `embed:backfill -- --fake` |

## 4. Sau buổi chạy

Ghi: tên người trình bày, thời lượng, bước nào vấp, câu hỏi của khán giả. Gửi lại để cập nhật kịch bản. Lần chạy dry-run tự động **không thay thế** buổi chạy có người thật.
