# Codex — Visual Realignment Review01

- **05/11/2026, Asia/Saigon**. Review `PHASE7_UI_VISUAL_REALIGNMENT_REPORT_01.md`.
- **CHƯA ĐẠT / CHƯA NGHIỆM THU HÌNH THỨC.** Có sửa hữu ích ở chat/sidebar, nhưng report tuyên bố hoàn tất và15cặp “khớp” vượt quá source và ảnh thực.
- F06 của đợt kỹ thuật trước vẫn CLOSED; không mở lại vòng kiểm manifest. Vấn đề lần này là triển khai thiết kế, tính đúng của trạng thái ảnh và coverage màn hình.
- Reviewer không sửa sản phẩm. Đã xem trực tiếp các ảnh bàn giao tiêu biểu, đọc suite/fixture/source, đối chiếu hash và tự chụp reference đúng trạng thái.

## Phần thay đổi có thật

Đối chiếu16file trong before-hashes và toàn250file src với snapshot trước realignment: chỉ4file source thay đổi:

- `src/components/chat-workspace.tsx`.
- `src/components/app-sidebar.tsx`.
- `src/components/top-bar.tsx`.
- `src/components/admin/admin-nav-tabs.tsx`.

Ghi nhận đã bỏ ô nền riêng của task icon, tăng icon28px, bỏ shadow task card, thêm min-height80px, đổi send/stop sang40px bo10px và sửa một số kích thước sidebar/topbar. Giữ các cải thiện đúng này; không viết lại toàn bộ từ đầu.

5reference HTML/CSS được theo dõi không đổi. 54evidence entries khớp hashes. Các component UI được đối chiếu trong app-root cuối khớp source hiện tại. Hash đúng không chứng minh hình ảnh hoặc kết luận “khớp” đúng.

## VA01 — P1: Reference chụp sai màn/theme/trạng thái

Đường dẫn run thực: `docs/reviews/evidence/phase7-ui-visual-realignment01/ui-visual-probe-2026-11-05T08-51-53-610Z/`.

Đã xem trực tiếp:

- `chat-empty-desktop-1440x900-ref.png`: **login dark đang “Đang xác thực…”**, không phải chat empty light.
- `chat-empty-mobile-390x844-ref.png`: **login**, không phải mobile chat.
- `admin-overview-1440x900-ref.png`: **login đang xác thực**, không phải admin.
- `login-error-state-ref.png`: đang xác thực, chưa có error banner; actual cũng không có error banner như report mô tả.
- `settings-drawer-desktop-1440x900-ref.png`: settings dark trên nền login; actual là settings light trên nền chat.
- `source-drawer-desktop-1440x900-ref.png`: không có source drawer; actual mới ở skeleton loading.

`visual-suite.mjs` bấm try-transition rồi chờ700ms, try-admin600ms, error100ms; không assert scene/outcome đã sẵn sàng. Reuse một page/context, light không được set tường minh mỗi lần, actual dùng toggle phụ thuộc state trước. Các lượt bị rò theme và pending auth bị gắn nhãn như settled UI.

Sửa bằng readiness/state assertions thật, context sạch, theme tuyệt đối và cùng trạng thái hai phía. Không tăng sleep hoặc đổi tên ảnh để gọi là khớp.

## VA02 — P1: Actual fixture không đại diện đầy đủ UI ứng dụng

- `prepare-app.mjs` đặt AppShell tại pathname `/vab-shell-test`; AppShell thật dùng `pathname === '/app'` để chọn chat layout. Fixture do đó chạy **isChat=false**, thêm `.page-container` và TopBar dùng fallback “VAB Intelligence”. Đây không phải đúng route/layout mode của màn chat. Vị trí cụm chat trong ảnh hiện tại chưa đủ để kết luận layout production đúng/sai.
- “Admin actual” chỉ render heading “Quản trị hệ thống” và paragraph **“Trang quản trị minh họa”**. Không có7tabs, metric strip, review queue, bảng hay component overview thật. Ảnh actual xác nhận phần này trống. Report vẫn nói metric strip4ô khớp: không được chấp nhận.
- SourceViewer được mở từ nút test nhưng không có mock source API trong suite; screenshot dừng ởloading, không có nội dung/tabs. Không dùng loading screenshot để chứng minh drawer ready/tabs đã khớp.
- “Chat thread” chỉ click task để điền query, không submit/đợi assistant; chưa đại diện một hội thoại thật được render.
- Props user và conversation API là dữ liệu synthetic trong fixture/root cách ly, không phải “tên/vai trò/API thật” như mục giới hạn của report nói.

Dùng real components/presentational views được production route sử dụng, cấp mock data ở boundary cách ly và route context đúng. Không tạo thêm markup minh họa rồi gọi là trang thật, không sửa auth guard production để chạy fixture.

## VA03 — P1: Nhiều phần thiết kế vẫn chưa được triển khai

- Login actual vẫn khác rõ reference: thiếu V-Line background geometry/floating elements, logo nhỏ hơn, thiếu eyebrow/supporting sections và khác bố cục card. LoginScene/LoginForm/globals.css không thay đổi trong lượt này; không có bằng chứng “đã khớp” như report nói.
- Settings desktop vẫn `sm:max-w-[520px]` ở `settings-drawer.tsx:250`, reference400px. Ảnh actual rộng520px, hierarchy/spacing khác. Report nói400px là sai.
- SourceViewer vẫn `max-w-[480px]` ở `source-viewer.tsx:407`, reference440px. SourceViewer không đổi. Chưa có ảnh ready hợp lệ để đánh giá phần còn lại.
- Knowledge/cases/history chưa có sửa hoặc ảnh đối chiếu. Admin mới sửa nav tabs, chưa triển khai7màn theo reference. Phạm vi giao không thể được coi là hoàn tất.
- Actual mobile còn thanh History/New riêng làm thay đổi mật độ; topbar/nhãn/nav và copy phụ chưa được đối chiếu theo đúng reference/state. Cần giữ chức năng thật nhưng đưa control vào cấu trúc nhất quán, tránh hai vùng điều hướng chồng vai trò.
- Ảnh actual dark có header sáng với chữ rất nhạt; phải xác nhận theme/token/route context và độ đọc thực. Chưa quy nguyên nhân cho production CSS từ một fixture đang sai state, nhưng ảnh đó không thể dùng để chứng minh dark UI đạt.

Typography nội dung chat Be Vietnam Pro16px/400/1.6 là khác biệt đã được duyệt, không yêu cầu đổi ngược về font prototype. Tên/vai trò/dữ liệu có thể khác; đó không phải lý do bỏ qua geometry/hierarchy hoặc dựng admin giả.

## VA04 — P1: PASS hiện tại chỉ chứng minh chụp xong ảnh

Suite không có assert/expect về scene/theme/layout/mức độ khớp, dùng nhiều optional-click có thể bỏ qua bước, rồi luôn trả một `VISUAL-REALIGNMENT-01:PASS` với totalPairs15. Không có listeners thu page/console/CSP errors; cuối hàm trả literal các mảng lỗi rỗng.

Vì vậy “1/1PASS” chỉ là script đi hết các bước, không phải15pair khớp hoặc không runtime errors. Không dựa vào con số này để nghiệm thu. Thêm assertions trạng thái, measurement, error collection và đánh giá ảnh thật; một case chưa ready/missing component/mismatch phải được ghi chưa đạt.

F06 pipeline core/exit đã chốt không phải thứ cần thiết kế lại. Dùng cơ chế ổn định đó, tập trung sửa visual suite và source UI.

## VA05 — P2: Bàn giao đường dẫn/coverage không khớp dữ liệu

Evidence root không có PNG và không có `visual-pairs-manifest.json` như report liên kết. 30PNG thực nằm ở run directory; worker dùng path.resolve từ cwd runDir nên các bản copy/pairs manifest được ghi vào `<runDir>/docs/reviews/evidence/...` thay vì evidence root được report dẫn.

54là số entries evidence index, không phải54ảnh. Có15pair trong lượt cuối, không có before screenshot set. Không bịa before; có thể tái dựng từ snapshot bytes khớp before-hashes và ghi rõ nguồn tái dựng. Report hiện chưa có đánh giá sai lệch thật, chỉ đánh dấu khớp mặc dù nội dung ảnh trái ngược.

Raw lint/typecheck/99component/18lifecycle được report nói tới chưa được reviewer tái chạy lần này. Việc từ chối visual dựa trên ảnh/source/fixture rõ ràng, không dựa vào suy đoán các test kỹ thuật thất bại. Các test đó cũng không thay thế visual acceptance.

## Reference reviewer đã xác minh đúng

`docs/reviews/evidence/phase7-ui-visual-realignment-codex-review01/captures02/` có7ảnh reference mới:login light/dark,chat light/dark,settings light,admin overview light,mobile chat. Scene/theme được set/await rõ bằng control và DOM assertions; chỉ ẩn review toolbar và trả lại chiều cao toolbar, không sửa file reference.

Static capture dùng OS reduced motion để ổn định; đây không phải test motion và trạng thái checkbox giảm chuyển động là khác biệt được ghi nhận. Không khôi phục tagline/mũi tên đã bị người dùng yêu cầu bỏ chỉ vì một ảnh mẫu cũ còn hiển thị.

Capture attempt01 của reviewer bị timeout vì đã ẩn review toolbar trước khi dùng locator.click trên helper. Giữ artifacts/ghi chú lỗi; attempt02 dùng helper.click qua evaluate sau assert helper tồn tại, giữ assertions scene/theme. Không đổi timeout, không sửa scheduler/sản phẩm. Attempt02 exit0,7captures,0page errors,0HTTP requests; browser đóng trong finally.

Source/evidence audit và script ở `work/phase7/ui-visual-realignment-codex-review01/`. Không sửa ứng dụng hoặc reference trong review.

**Yêu cầu Fix01/Report02 của đợt visual: sửa VA01–VA05, hoàn tất UI thật trong phạm vi đã giao và chỉ kết luận theo ảnh/state thực. Chưa đóng đợt realignment hoặc gọi toàn bộ UI/UX đã khớp.**
