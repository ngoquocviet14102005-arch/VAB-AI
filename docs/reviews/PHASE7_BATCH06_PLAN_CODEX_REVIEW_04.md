# Codex review — Phase 7 kế hoạch REV03

Ngày: 30/10/2026. Phạm vi: review tài liệu; không kiểm chứng runtime.

**Verdict: ACCEPTED FOR PLANNING.** REV03 đủ làm cơ sở đề xuất triển khai riêng Gói 2A theo các diễn giải dưới đây. Không cần tạo thêm REV04 chỉ để chỉnh câu chữ. Kết luận này không cấp quyền thực hiện Gói 2A hoặc các gói sau; không xác nhận theme/UI/harness đã chạy đúng.

## Xác minh đầu vào

- Đã đọc toàn văn `PHASE7_BATCH06_PLAN_DRAFT_REV03.md` (429 dòng).
- SHA256 toàn bộ REV03: `249E1D1D5200371CFB1FAB9473D19B19A22231E7DFDF26CDB923E399994A7A61`, khớp bàn giao.
- Đối chiếu với bốn finding và yêu cầu trong review 03. Review 03 thực tế có SHA256 `3C7249A3217E9ED83BB53D16578758E2F38D293BA8ECF1452B209DC69061F4C8`; hash `C9D8686C…` trong báo cáo bàn giao không khớp file hiện tại. Không có bằng chứng để quy nguyên nhân. Dùng hash đã đọc thực tế, không ghi đè hồ sơ cũ để làm khớp.
- Không chạy server/browser/build/test/DB; không sửa app, bản mẫu, baseline, runner, Gate, backlog hay file frozen. Chỉ tạo review này.

## Kết quả đóng finding ở mức kế hoạch

1. **P7-REV02-01 — RESOLVED IN PLAN.** REV03 §3.1 và Gói 2A đưa minimal browser harness lên đầu, kế thừa SPEC bảo vệ và gắn `gateEligible=false`; Gói 3–5 kiểm ngay theo thay đổi; Gói 6 mở rộng/tổng hợp.
2. **P7-REV02-02 — RESOLVED IN PLAN.** Tỷ lệ tương phản được sửa; phân biệt thiết lập token với việc đổi literal trong các consumer. Admin được xử lý ở Gói 5; root layout được đưa vào phạm vi mount ThemeProvider. P7-G1-04 vẫn OPEN cho tới khi có evidence từng consumer.
3. **P7-REV02-03 — RESOLVED IN PLAN.** Đã ràng buộc nonce request, không nới CSP, kiểm `CSP_ENFORCE=true`, lựa chọn cookie ưu tiên và fallback khi storage bị chặn. Cách triển khai thực tế phải được review và kiểm chứng riêng.
4. **P7-REV02-04 — RESOLVED IN PLAN.** Không còn hứa R08 34/34 trên ảnh cũ không đổi. Baseline Phase 7 tách riêng; baseline/evidence cũ giữ nguyên và mọi thay đổi ảnh cần review có chủ đích.

Các điểm bổ sung đã được tiếp thu: sửa hash báo cáo Gói 1; không tự đóng T256 trước T255; không thêm CRUD/drawer giả cho org/simulator; giữ sanitizeReturnTo, native form và logout thu hồi phiên thật. Hướng thiết kế phù hợp tài liệu đối chiếu và các cập nhật của người dùng.

## Diễn giải áp dụng khi mở gói triển khai

Các mục dưới đây là điều kiện review thực thi, không phải yêu cầu một vòng kế hoạch mới:

- **Phạm vi 2A/2B:** dòng 106 còn nói 2A đổi literal trong states/history, trong khi danh sách file và chi tiết Gói 2B mới chứa các component đó. Dùng ranh giới nhỏ hơn: **2A nền tảng theme/brand + minimal harness; states/history và nhãn/lỗi/retry thuộc 2B**. Không tự mở rộng sang admin/chat hoặc công bố đã đóng finding history/contrast toàn cục.
- **Theme trước lần vẽ đầu tiên:** server không tự biết OS theme của khách chỉ từ cookie `system` hoặc lần đầu chưa có cookie. Dùng script trước paint có nonce và/hoặc CSS media fallback phù hợp; không coi SSR gán `.dark` là tự chứng minh không FOUC. Phải quan sát first paint, không chỉ class sau khi client đã mount. Không che hydration mismatch bằng cách tắt cảnh báo đại trà.
- **Preference:** cookie hợp lệ thắng khi xung đột; validate ba giá trị và xử lý cookie/localStorage lỗi hoặc bị chặn độc lập. Test OS đổi khi system, manual light/dark không bị OS ghi đè, reload và đồng bộ tab. Không hỏi lại người dùng các chi tiết này nếu có thể triển khai theo mặc định đã nêu.
- **Brand/theme chỉ là nền tảng:** kiểm tra component logo/icon trên trình duyệt hoặc fixture kiểm thử riêng, không thêm toolbar hoặc route debug công khai vào sản phẩm. Không tuyên bố mọi màn hình đã hỗ trợ dark vì class `.dark` đã đổi; các consumer literal vẫn phải được chuyển ở gói tương ứng.
- **Harness:** output mới mỗi run, collision trước DB, manifest/subset rõ, deadline và actual-exit teardown; lỗi async/teardown/CSP làm lượt FAIL. No-DB phải thật sự không mở kết nối DB và không đọc `.env`. Nếu cần trang có auth, dùng đúng synthetic loopback 15432 sau verifyIsolation; không tự init/reset/reseed. Kiểm bằng assertion dương (script chạy, theme/màu đúng) cùng CSP violation listener/log; console rỗng riêng lẻ không chứng minh script đã chạy. Kế thừa đầy đủ SPEC DRAFT01 và review wrapper mới.
- **R08:** câu dòng 390 “runner R08 chỉ kiểm tra tính toàn vẹn chức năng” chỉ được hiểu là phân tích riêng kết quả chức năng. R08 vẫn chạy bộ canonical gồm visual, không biến thành functional-only. Nếu ảnh cũ diff, giữ raw FAIL/nonzero của lượt đó; không đổi aggregate thành PASS. Chỉ phân loại từng diff sau review trước/sau, không mặc định mọi diff đều có chủ đích. Các assertion chức năng phụ thuộc copy/selector cũng cần đánh giá cùng thay đổi, giữ intent bảo vệ quyền.
- **Logout ở gói sau:** browser fetch mặc định theo redirect nên không mặc nhiên đọc được `response.status===303`. Khi triển khai, chọn cách xác nhận thu hồi phiên phù hợp với native redirect/API hiện có và kiểm nhánh 403/500; không sửa guard hoặc báo thành công theo animation. Không cần quyết định cách viết code này ngay trong Gói 2A.
- **Hồ sơ:** giữ nguyên các tài liệu lịch sử có cờ Phase 7 cũ; báo cáo gói mới phải dẫn quyết định cấp phép mới nhất, không lấy cờ lịch sử để phủ nhận Gói 1 đã được phép. Không tự sửa Gate/backlog trong gói code hẹp.

## Bước tiếp theo

Đề xuất người dùng cho phép **chỉ Gói 2A**: design tokens, ThemeProvider và root integration tương thích CSP, component logo/icon và minimal verification harness. Chưa triển khai lại bố cục login/chat/admin, chưa làm Gói 2B, chưa cài dependency hoặc cập nhật baseline.

Nếu được phép, triển khai và kiểm chứng gói này rồi xuất báo cáo/evidence mới để Codex review code cùng runtime. Không tự tiếp tục Gói 2B–6 chỉ vì 2A PASS. Không có finding P0–P2 mới chặn việc chấp nhận kế hoạch ở phạm vi này.
