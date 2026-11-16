# Codex review — Phase 7 kế hoạch REV02

Ngày: 30/10/2026. Loại: review tài liệu và source tĩnh, không kiểm thử runtime.

**Verdict: CHANGES REQUESTED — hướng thiết kế phù hợp; kế hoạch chưa đủ điều kiện để mở gói triển khai.** Không thay đổi trạng thái Gate hoặc quyền thực hiện các gói.

## Đầu vào và xác minh

- Đã đọc toàn văn `PHASE7_BATCH06_PLAN_DRAFT_REV02.md` (399 dòng). SHA256 toàn bộ file: `1A4CCDC19898E8AF322419729A861EFB34E62374B60C73F76643FCA585CFFA95`, khớp báo cáo bàn giao.
- `PHASE7_UI_DESIGN_ALIGNMENT_01.md`: `E957E24A2E10DF926677BF3BF79C4C4E0B9D7105586A37664DA8210780325DE6`, khớp.
- Báo cáo Gói 1 hiện tại: `5F7D514CFF0481040BE7AC8A57AB639F44ED4B5B26ADC2FFB8535BB1B77290D3`. Tham chiếu hash `955d8f63…` tại REV02 dòng 132 không khớp file hiện tại; sửa tham chiếu, không thay báo cáo cũ.
- Đối chiếu SPEC profile Phase 7, glossary, các phần Gate/trạng thái/backlog liên quan; kiểm tra root layout, globals.css, proxy CSP, login form, logout route, auth/visual specs, component admin và bản mẫu admin liên quan.
- Đọc hướng dẫn CSP Next cục bộ tại `node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md`, đặc biệt phần nonce và dynamic rendering.
- Không chạy server/browser/build/test/DB. Không xác nhận việc agent trước đó chỉ sửa một file vì không có snapshot đầy đủ trước lượt của agent. Git có nhiều thay đổi tồn tại sẵn; không gán chúng cho nhiệm vụ này.

## Những điểm đã đạt

REV02 đã đưa đúng bộ thiết kế vào mục tiêu: logo VietABank, V-Line, ba chế độ theme, login căn giữa, chuyển cảnh hai chiều, avatar menu, composer gọn và admin đồng bộ. Phân biệt cơ sở đã duyệt với refined/admin, giữ nghiệp vụ thật và năm finding Gói 1. Không có lý do yêu cầu thiết kế lại hoặc hỏi lại người dùng các quyết định này.

## Finding cần sửa

### P7-REV02-01 — P2 — Hồ sơ kiểm chứng bị đặt sau các gói cần dùng nó

Vị trí: [REV02 dòng 168](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV02.md:168>), [291](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV02.md:291>), [314](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV02.md:314>).

Gói 2 cần kiểm chứng theme, computed CSS và tên truy cập trên trình duyệt; Gói 3–5 thay đổi UI và các luồng xác thực/admin. Tuy nhiên, việc xây hồ sơ kiểm chứng riêng nằm ở Gói 6 và phụ thuộc Gói 2–5 hoàn tất. Unit/DOM tests không chứng minh first paint, CSS thật hoặc hành vi bàn phím trình duyệt. Chưa có cách chạy các quan sát này trước Gói 6 với manifest, isolation, deadline, teardown và kết quả được định nghĩa.

Yêu cầu: đưa phần profile tối thiểu phục vụ từng gói lên trước hoặc vào gói đó; Gói 6 chỉ mở rộng/tổng hợp hồi quy và demo. Có thể dùng browser harness nhỏ, không cần xây toàn bộ runner ngay. Chốt phạm vi không DB hoặc synthetic DB, output riêng và `gateEligible=false` cho subset. Kế thừa bảo vệ từ SPEC DRAFT01 và kiểm tra wrapper mới; không sửa R08.

### P7-REV02-02 — P2 — Phạm vi Gói 2 không thực hiện được cam kết đóng finding tương phản

Vị trí: [REV02 dòng 145](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV02.md:145>), [153](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV02.md:153>), [331](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV02.md:331>).

Gói 2 hứa giải quyết dứt điểm P7-G1-04 bằng token, đồng thời tuyên bố chưa can thiệp các trang admin. Các chỗ đã quan sát lại dùng Tailwind màu literal, ví dụ `document-policies-view.tsx:271` có `text-[#98A2B3]`, `users-admin-view.tsx:231` có cùng literal. Thêm CSS variable không tự đổi các class này. Chính REV02 còn xếp sửa admin vào Gói 5. Một ThemeProvider đơn lẻ cũng chưa chứng minh màn hình hiện có, với nền/chữ literal, đã hỗ trợ dark toàn diện.

Yêu cầu: chọn ranh giới nhất quán. Có thể Gói 2 chỉ thiết lập token và đóng một phần, Gói 5 chuyển các consumer còn lại; hoặc cho phép rõ việc đổi các màu literal có liên quan ngay trong Gói 2. Ghi phạm vi nghiệm thu theo consumer cụ thể, không dùng override toàn cục để ép màu. Ghi root layout/mount ThemeProvider trong file dự kiến nếu thực sự tích hợp theme; phân biệt engine ba chế độ với toàn bộ màn hình đã tương thích.

Số tính toán cần đính chính: `#61718a` trên `#ffffff` khoảng 4.956:1; trên `#f2f6fc` khoảng 4.570:1, không phải 4.68:1. Cặp này vẫn đạt ngưỡng 4.5:1 ở nền phẳng; dark và các nền khác phải kiểm riêng.

### P7-REV02-03 — P2 — Kế hoạch chống flash theme chưa ràng buộc nonce/CSP và hành vi lưu preference

Vị trí: [REV02 dòng 146](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV02.md:146>), [348](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV02.md:348>), [359](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV02.md:359>).

Kế hoạch yêu cầu nhúng inline script vào head nhưng chưa định nghĩa cách nhận nonce của request hoặc kiểm chứng CSP enforce. `src/proxy.ts:16` dùng `script-src 'self' 'nonce-…' 'strict-dynamic'`; nonce được inject vào request tại dòng 34–35. Không thể mặc nhiên coi mọi custom inline script sẽ chạy. Root layout hiện chỉ render html/body. Đây là thiếu điều kiện triển khai, chưa phải phát hiện code mới đã vi phạm CSP.

Yêu cầu: trước khi viết code, chốt phương án tương thích nonce hiện có theo tài liệu Next cục bộ, không nới CSP/guard. Ghi tiêu chí browser với `CSP_ENFORCE=true`: first visit system, saved light/dark, reload, OS đổi theme trong system, không hydration mismatch. Quy định nguồn preference ưu tiên khi cookie và localStorage khác nhau và fallback khi storage bị chặn. Không cần bắt người dùng quyết định chi tiết lưu trữ; đây là mặc định kỹ thuật cần agent đề xuất và kiểm chứng.

### P7-REV02-04 — P2 — Cam kết R08 34/34 chưa giải quyết visual baseline cũ sau thay đổi thiết kế

Vị trí: [REV02 dòng 302](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV02.md:302>), [317](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV02.md:317>), [360](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV02.md:360>).

REV02 vừa thay toàn bộ login/chat, vừa giữ baseline cũ và cam kết bộ 34 test qua R08 vẫn PASS nguyên vẹn. `e2e/visual.spec.ts:27–30` so sánh ảnh login và dòng 33–43 so sánh empty chat với ảnh hiện có. Thiết kế mới có thể chủ đích làm những so sánh này FAIL; ảnh Phase 7 riêng không tự thay expectation của các test cũ. Thay assertion ở hồ sơ Phase 7 cũng không thay assertion canonical.

Yêu cầu: ghi rõ nguồn/version/config/baseline của từng lượt hồi quy. Bảo toàn evidence/runner R08, không skip test hay tăng ngưỡng để ép PASS. Giữ baseline 1280 hiện có và chỉ tạo/cập nhật bản mới sau review diff có chủ đích theo phạm vi được cho phép. Phân biệt regression ngoài dự kiến với visual change đã duyệt. Không hứa 34/34 trên ảnh cũ không đổi khi chính màn hình đã được thiết kế lại.

## Điểm cần chỉnh thêm, không cần mở vòng hỏi người dùng

- Gói 4 nói hoàn thành phần Chat T256 trong khi Gói 5 mới hoàn thành T255. Có thể đề xuất phân rã, nhưng phải ghi dependency delta rõ, không đánh dấu T256 hoàn tất trước T255; chưa tự đổi backlog.
- Không đưa mô tả mọi màn admin đều có drawer chỉnh sửa thành yêu cầu tính năng mới. Organization/simulator và các hành vi mẫu phải ánh xạ đúng quyền/API thật; chỉ tạo drawer cho thao tác đã tồn tại hoặc phạm vi được duyệt.
- Bổ sung tiêu chí giữ `sanitizeReturnTo`, cả JSON login và native form/no-JS; logout chỉ xác nhận thành công sau server thu hồi phiên, có nhánh lỗi. API logout hiện trả 303 khi thành công, 403/500 khi thất bại; animation không thay thế kết quả auth thật.
- Không hỏi lại tính chất bản mẫu admin đã ghi trong tài liệu đối chiếu. Không gọi phạm vi Gói 2 là “an toàn tuyệt đối” hoặc khẳng định chạy dưới 15 giây khi chưa đo.
- Nhãn enum theo glossary hiện vẫn DRAFT; giữ ý nghĩa provenance. Tên vai trò, cấp phân loại và dấu hiệu nguồn không bị xóa chỉ để làm UI gọn.

## Bước tiếp theo

Tạo `PHASE7_BATCH06_PLAN_DRAFT_REV03.md` mới, giữ nguyên REV02 và evidence cũ. Sửa bốn finding trên và các tham chiếu sai. Có thể tách gói đầu thành 2A nền tảng theme/brand có kiểm chứng tối thiểu, 2B history states; đây là gợi ý chia nhỏ, không phải yêu cầu bắt buộc. Không sửa app hoặc chạy runtime trong lượt chỉnh kế hoạch.

Sau khi sửa, Codex review phần thay đổi để chốt kế hoạch; quyền triển khai gói đầu là quyết định riêng của người dùng. Không cần thêm khảo sát đại trà hoặc chạy lại 34 E2E chỉ để chỉnh tài liệu.
