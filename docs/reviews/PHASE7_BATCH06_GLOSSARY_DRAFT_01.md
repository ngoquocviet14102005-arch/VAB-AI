# Phase7 · Gói1 — Glossary đề xuất01

**DRAFT, không thay copy trong ứng dụng.** Các gợi ý dùng ở gói sửa được duyệt sau; giữ nguyên giá trị DB/API và ý nghĩa provenance/phân quyền.

- **OFFICIAL_SKELETON / [SKELETON]** → đề xuất “Khung cơ cấu tham chiếu”. Nếu cần đối chiếu với dữ liệu nguồn, mã gốc được giữ ở phần kỹ thuật hiện có. Không đổi thành tuyên bố sơ đồ ngân hàng đã phê duyệt hoặc dữ liệu thực tế đầy đủ.
- **PILOT_DEMO / [PILOT]** → “Cơ cấu thí điểm (demo)”. Giữ phân biệt với khung tham chiếu, không xóa disclaimer.
- **Hội sở chính** → chỉ hiển thị khi có dữ liệu khẳng định đơn vị đó; nếu department không xác định, đề xuất “Chưa có thông tin đơn vị”. Đây là giải pháp cho fallback source-only, chưa chứng minh tài khoản runtime hiện tại bị sai đơn vị.
- **Permission Simulator / AuthorizationEngineV2** → tiêu đề người dùng “Mô phỏng quyền truy cập”; thông tin engine giữ ở mô tả kỹ thuật phù hợp. Không thay logic ALLOW/DENY hoặc audit trace.
- **History API error** → đề xuất “Chưa tải được lịch sử hội thoại. Vui lòng thử lại.” với hành động “Thử lại”; chỉ dùng “Chưa có lịch sử hội thoại” khi request thành công và danh sách rỗng.
- **Embedding diagnostics errors** → gói sau cân nhắc phân biệt “Chưa tải được trạng thái dữ liệu nhúng” và “Chưa xử lý được dữ liệu nhúng”; giữ thông báo an toàn, không lộ SQL/provider/secret.
- **Audit placeholder** → đề xuất “Chức năng tra cứu nhật ký chưa nằm trong bản prototype này.” nếu phù hợp phạm vi duyệt; không hứa thời hạn hoặc tính năng chưa có.
- **Forbidden** → giữ tiêu đề kiểm quyền; CTA về workspace là đề xuất UX riêng cho gói sau, không phải bypass quyền. Gói1 không thay wording/assertion.

Tên các vai trò, đơn vị thật trong seed và classification codes không được dịch tùy ý làm thay đổi ý nghĩa nghiệp vụ. Khi copy UI thay có chủ đích ở gói sau, assertion kiểm wording mới được cập nhật cùng thay đổi, không nới điều kiện bảo vệ.
