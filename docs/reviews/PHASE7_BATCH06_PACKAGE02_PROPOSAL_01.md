# Phase7 — Đề xuất gói sửa tiếp theo, chưa được phép triển khai

Gói1 đã có bằng chứng runtime. **Gói2–5 chưa được người dùng cho phép.** Đề xuất giữ phạm vi nhỏ, review từng phần; không gom tất cả admin/responsive vào một thay đổi.

1. **Gói2A ưu tiên: history state + tên ô tìm kiếm** — P7-G1-01 và một phần P7-G1-02. T255/T256, chỉ HistoryWorkspace và kiểm chứng liên quan. Tách loading/empty/error, nút thử lại an toàn, nối nhãn native cho ô tìm kiếm. Nghiệm thu: GET200 list /GET200[] /GET503 /network-error khác nhau; khôi phục khi retry thành công; không mutation/reseed, không mất lịch sử, không lộ chi tiết backend. Gói kiểm chứng mới không đi qua manifest R08 nguyên trạng.
2. **Gói2B nhãn hiện có** — glossary ở file DRAFT; provenance labels giữ ý nghĩa. Không sửa enum/DB/authorization. Đổi copy và assertions kiểm copy cùng intent khi được duyệt, không nới boundary.
3. **Sau T256, gói tiếp cận/responsive** — P7-G1-02 phần admin forms, P7-G1-03 modal semantics/Escape/close name (cần thêm kiểm focus-cycle), P7-G1-04 contrast chữ nội dung. Không bơm ARIA theo số đếm. Responsive sửa theo bằng chứng, inner table scroll không tự động là lỗi.

Đầu vào các gói: report/inventory/photos Gói1, glossary và SPEC profile mới. Gói1 không sửa code, không thêm tests hoặc baseline. Cần người dùng duyệt phạm vi Gói2A trước khi thực hiện; không tự triển khai tiếp chỉ vì Gói1 hoàn tất.
