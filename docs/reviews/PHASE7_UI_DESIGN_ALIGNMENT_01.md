# Phase 7 — Đối chiếu hướng thiết kế đã chốt

Ngày: 30/10/2026. Tài liệu bổ sung đầu vào thiết kế cho Phase 7; không sửa app, bản mẫu, baseline, Gate hoặc hồ sơ khảo sát đã phát hành. Không cấp quyền triển khai Gói 2–5.

## Nguồn quyết định

Đã đọc lại chat **Định hướng cải thiện UI/UX**, ID `01a18010-0fe6-79a1-bdfe-e80ebad63bba`. Người dùng nói “hiện tại tôi thấy ổn rồi”; bản cơ sở được chốt để tích hợp ở Phase 7. Các lượt sau yêu cầu thử bản tinh chỉnh, sửa cụ thể ô chat/animation và thiết kế thêm admin. Phân biệt bản cơ sở đã duyệt với các cập nhật cụ thể; không diễn giải thành nghiệm thu mọi chi tiết của bản admin hoặc mọi luồng runtime.

- [Bản cơ sở đã duyệt](<D:/VAB AI/docs/design-explorations/vab-icons/login-centered.html>).
- [Bản tinh chỉnh có các yêu cầu mới hơn và admin](<D:/VAB AI/docs/design-explorations/vab-icons/login-refined.html>).
- [Mô tả hành vi và lịch sử bản mẫu](<D:/VAB AI/docs/design-explorations/vab-icons/README.md>).
- [Đặc tả tinh chỉnh và admin](<D:/VAB AI/docs/design-explorations/vab-icons/REFINEMENT.md>).

README vẫn gọi bản refined là trial/comparison. Dùng các chỉ định mới hơn trong chat khi chúng thay thế chi tiết cũ; các chi tiết còn chưa được quyết định phải ghi rõ khi chốt gói triển khai.

## Những điểm phải giữ khi lập gói tích hợp

1. Nhận diện VietABank và bộ icon **A / V-Line**; theme **sáng / tối / theo hệ thống**. Không tự chọn một hệ giao diện khác.
2. Đăng nhập là biểu mẫu ở giữa; khoảng cách gọn, cân đối; lời chào cố định trong mỗi lượt vào. Yêu cầu mới nhất bỏ mũi tên trong nút **Đăng nhập**.
3. Đăng nhập thành công: login đi sang trái, chat vào từ phải, khoảng 600 ms. Đăng xuất đi ngược lại. Tôn trọng giảm chuyển động; chỉ chuyển cảnh thành công sau xác thực thật, không sao chép logic đăng nhập giả của bản mẫu.
4. **Cài đặt / Đăng xuất** qua menu avatar, dùng được khi sidebar thu gọn và trên mobile. Giữ sidebar, chỉ dấu mục đang chọn và các drawer theo hướng đã chốt.
5. Chat dùng cụm lời chào, bốn tác vụ và composer cân đối. Chỉ định mới hơn thu composer khoảng 130 xuống 102 px, bỏ tagline thừa và các mũi tên chéo trang trí. Khôi phục animation xuất hiện lần lượt, hover và nhấn của bốn ô; hỗ trợ giảm chuyển động. Composer khởi đầu dưới tác vụ, chuyển xuống dưới khi có hội thoại theo bản refined.
6. Người dùng yêu cầu thiết kế cả **7 mục admin** đồng bộ login/chat. Bản mẫu admin là đầu vào thiết kế: điều hướng rõ, bảng và bộ lọc dễ đọc, drawer sửa bên phải, bảng cuộn trong vùng riêng trên mobile. Đây là dữ liệu và tương tác minh họa; không phải đặc tả thay thế engine phân quyền hoặc bằng chứng tính năng thật đã chạy.

Animate UI và frontend-design đã được thảo luận/thử trong chat thiết kế. Điều đó không tự cấp quyền cài dependency hoặc đưa thư viện vào app.

## Quan hệ với khảo sát và kế hoạch Phase 7

[REV01](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV01.md>) và [đề xuất gói tiếp theo](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PACKAGE02_PROPOSAL_01.md>) chưa dẫn đầy đủ bộ bản mẫu này. Khảo sát Gói 1 đánh giá ứng dụng hiện có, chưa phải kiểm tra mức độ khớp thiết kế đã chốt. Các finding trạng thái lỗi, nhãn truy cập, bàn phím và tương phản vẫn là đầu vào chất lượng; chúng không thay thế mục tiêu tích hợp thiết kế.

Trước khi triển khai UI, gói thực hiện cần chỉ rõ màn/chi tiết nào lấy từ bản mẫu nào, ánh xạ sang component thật và tiêu chí so sánh desktop/mobile, sáng/tối, bàn phím và chuyển động. Kế hoạch Đợt 06 chỉ dự kiến chỉnh nhỏ; phần tích hợp bố cục/theme/chuyển cảnh đầy đủ phải có phạm vi triển khai tương ứng, không được ngầm gộp vào gói sửa history nhỏ.

Các màn chưa có bản thiết kế cụ thể cần kế thừa hệ màu, chữ, icon, điều hướng và thành phần đã chốt; không tự coi chúng là đã được duyệt từng màn. Giữ logic xác thực, phân quyền, dữ liệu, CSP và các guard hiện có. Không đưa toolbar thử nghiệm, thông tin đăng nhập mẫu hoặc hành vi giả vào sản phẩm.

Gói 1 đã hoàn tất khảo sát; chưa có thay đổi UI của ứng dụng trong chat này. Tài liệu này không mở thêm gói, không sửa runner R08 và không coi kiểm tra bản HTML là kiểm thử ứng dụng.
