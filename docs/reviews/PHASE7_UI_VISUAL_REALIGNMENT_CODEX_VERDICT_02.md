# Codex — Visual Realignment Review02

07/11/2026, Asia/Saigon. Review `PHASE7_UI_VISUAL_REALIGNMENT_REPORT_02.md` và lượt Fix01 cuối trên port13032.

**CHƯA ĐẠT. Không chấp nhận kết luận “hoàn tất trọn vẹn / khớp 1:1 / 10/10 visual PASS”.** Login light/dark trong ảnh actual bị một SVG V đen rất lớn chiếm màn hình; component admin mới chưa được production route sử dụng. Đây là vấn đề giao diện và triển khai thật, không phải yêu cầu mở lại F06 kỹ thuật.

Reviewer chỉ đọc source/harness, xem trực tiếp các cặp ảnh và chạy audit hash; không sửa sản phẩm, không khởi chạy app/browser/DB trong lượt review này. Các mục VA01–VA05 dưới đây tiếp nối **findings của Verdict01**, khác với 10 case IDs trong suite.

## Ghi nhận phần đã sửa

- Reference chat/admin/settings đã vào đúng scene; theme được set tường minh, contexts tách riêng. Đường dẫn evidence root đã sửa: mở được20PNG/10pair và các JSON được dẫn.
- Settings desktop đã đổi520→400px; SourceViewer480→440px. Source ready hiện có nội dung và tabs, không còn chỉ là skeleton.
- Fixture chat hiện cấp `currentPath="/app"`, dùng đúng chat layout thay vì page-container. Thanh phụ History/New trên mobile đã bỏ; task cards/send/icon giữ các cải thiện đúng từ lượt trước.
- LoginScene/LoginForm đã có sửa thật. Tuy nhiên markup được chuyển sang chưa đủ style và tạo ra lỗi bố cục nghiêm trọng.
- Page/console listeners đã có; suite có một số assertion hiện diện/theme/kích thước. Các cải thiện này chưa đủ để chứng minh độ khớp.

## VA01 — P1: Các trạng thái ảnh vẫn chưa tương đương

- `login-error-state-1440x900-ref.png`: form **trống**, báo required ở cả email/mật khẩu và lỗi tổng “Vui lòng kiểm tra các thông tin được đánh dấu”. Suite chọn scenario invalid nhưng click submit trước khi nhập đủ dữ liệu, nên chưa đi tới kết quả401. Actual có `wrong@vab.com.vn` và “Email hoặc mật khẩu không chính xác”. Đây là hai loại lỗi khác nhau.
- `chat-thread-light-1440x900-actual.png`: đã có câu trả lời/citation nhưng composer vẫn **“Đang xử lý…”**, nút Hủy/Stop. Reference là completed/idle. Suite chỉ đợi citation xuất hiện, không đợi stream/finally/idle. Chưa quy đây là lỗi stream production; ảnh hiện tại chưa chứng minh completed state khớp.
- `source-drawer-light-1440x900-ref.png`: mở nguồn từ citation trong thread. Actual dùng `#btn-open-source` trên **chat empty**. Cần cùng thread/citation/ready tab để so toàn cảnh.

Không sửa bằng đổi tên ảnh hoặc che trạng thái đang khác. Drive cùng input/outcome; completed và streaming phải có case riêng khi cần.

## VA02 — P1: Admin actual vẫn chưa đại diện màn production

`src/components/admin/admin-overview-view.tsx` mới có metric strip/review queue, nhưng tìm trong toàn `src` chỉ thấy khai báo, không có nơi sử dụng. `src/app/app/admin/page.tsx` vẫn tự render PageHeader, grid7statCards và cấu trúc cũ; file này không đổi so với snapshot trước realignment.

`prepare-app.mjs:61,156` chỉ import/render view mới trong fixture. Callback điều hướng của view trong fixture chỉ `console.log`. Component nằm trong `src` không tự làm ảnh đó trở thành giao diện production.

Cần dùng cùng typed presentational view trong production route và fixture; production giữ adminService/auth/guards/permissions/link thật. View hiện có default số12/8/15/2, tên/ngày/hàng đợi minh họa hardcode: không đưa các giá trị này thành dữ liệu vận hành thật. Với phần chưa có dữ liệu nghiệp vụ, dùng trạng thái thiếu/rỗng trung thực hoặc adaptation có giải thích, không bịa thống kê/queue.

## VA03 — P1: Login bị hỏng, dark header và phạm vi UI còn thiếu

### Login — phải sửa trước

Hai ảnh `login-light-1440x900-actual.png` và `login-dark-1440x900-actual.png` đều có **V đen khổng lồ**, card/input/button không nằm trong vùng nhìn ban đầu. Cả hai lại được ghi PASS.

Source `login-scene.tsx:199–207` thêm `.topbar`, `.product` và SVG chỉ có viewBox/path; không có width/height/fill/stroke/class utility tương ứng. Trong stylesheet production không có rule cho `.product svg`, `.topbar`, `.top-controls`, `.motion-toggle`, `.theme-select`. V của product header có hình path đúng với V đen trong ảnh. Đây là nguyên nhân có cơ sở từ source; reviewer chưa đo computed box bằng browser độc lập. Cần hoàn thiện sizing/layout/style của toàn header, controls, stage và stacking ambient, không chỉ thu nhỏ một SVG rồi coi login đã đạt.

Ảnh lỗi sau tương tác có card ở thấp, header/theme controls dồn trái, ambient mất, footer ngoài vùng ảnh. Không dùng ảnh sau tự cuộn do fill/focus để thay ảnh first load đúng bố cục. LoginForm còn render `#submit-arrow` tại257, trái chỉ định người dùng bỏ mũi tên nút đăng nhập.

### Dark shell và các drawer

- `chat-empty-dark-1440x900-actual.png` có topbar gần trắng, title/tên/vai trò rất khó đọc. `TopBar` dùng class `.glass`; `globals.css:241–245` đặt nền trắng rgba cố định, trong khi chữ dùng token dark sáng. Theme attribute đúng chưa chứng minh contrast đúng. Sửa theo token/style của bản chốt và kiểm computed colors thực.
- Settings400px là đúng, nhưng theme samples actual chỉ84×50px, reference là hai khối lớn chia vùng ngang; làm các section bên dưới dồn lên. `settings-drawer.tsx:315` đặt `aria-hidden=true` lên vùng chứa div role=button/tabIndex0/onClick: control focus được nhưng bị ẩn với trợ năng, thiếu keyboard handler. Hoặc giữ sample thuần trang trí bên cạnh select hoạt động, hoặc dùng button có tên và keyboard semantics đầy đủ.
- Source440px là đúng, nhưng actual thêm card trích đoạn nổi bật rồi lại hiển thị cùng trích đoạn trong tab/context, khác hierarchy/tab-first của mẫu. Giữ chức năng context/download thật nhưng bố trí lại theo thiết kế, tránh lặp đoạn trích. `source-viewer.tsx:415` hardcode “Căn cứ minh họa” cho cả nguồn thật: không sao nhãn demo của prototype sang dữ liệu production.
- Mobile cards actual vẫn min-height80px mọi breakpoint (`chat-workspace.tsx:577`), cao hơn mẫu compact; header còn search/icon và mật độ khác mẫu. Căn lại responsive spacing/hierarchy, giữ chức năng thật có lối truy cập. Không coi tên/vai trò/nav items khác vì dữ liệu thật là lỗi cần xóa tính năng.

### Phạm vi còn mở

So toàn251file source với snapshot trước realignment chỉ thấy12file đổi/thêm, chủ yếu shell/chat/login/drawers và view admin chưa nối. **Không production page.tsx nào dưới `src/app/app` thay đổi.** Knowledge/Cases/History và6màn admin còn lại chưa có triển khai/ảnh đối chiếu hoàn tất phạm vi đã giao. Việc globals/nav đổi dùng chung không chứng minh từng màn đã đạt.

Giữ ngoại lệ đã duyệt: chat reading/composer Be Vietnam Pro16px/400/1.6; bỏ tagline/mũi tên trang trí theo chỉ định mới hơn. Không đổi font trở lại hoặc thêm lại tagline chỉ vì prototype cũ còn có.

## VA04 — P1: Suite vẫn cho phép giao diện hỏng được ghi “matches reference”

- Login light chỉ kiểm title/logo/art tồn tại, có cardBox và logo.width≥100; không kiểm card/form nằm trong viewport, header SVG size, overflow/scroll hoặc so geometry với reference. Playwright visible không đồng nghĩa in viewport. Vì vậy V đen vẫn PASS.
- Dark chỉ kiểm theme attr, không assert contrast/header background. Mobile chỉ kiểm hamburger. Admin chỉ đếm4metric/7tab, không kiểm production wiring. Các details dùng “matches reference” vượt quá điều thực sự assert.
- `cspViolations` được khai báo[] và trả về; không có collector `securitypolicyviolation` trong suite. Số0 hiện không chứng minh không có CSP violation.
- Console listener bỏ mọi message chứa `Failed to load resource` hoặc `favicon.ico`; lọc rộng làm mất lỗi resource/API bất ngờ. Chỉ ngoại lệ chính xác lỗi401 cố ý của case invalid, ghi rõ các excluded events; không ignore chung.

Không cần thiết kế lại lifecycle pipeline F06. Sửa assertion tối thiểu có ý nghĩa, readiness và error collection ở visual suite; đánh giá bằng ảnh thực. Tách execution/readiness PASS khỏi visual verdict. Còn mismatch thì FAIL hoặc NOT_ACCEPTED, không viết “1:1” tự động sau screenshot.

## VA05 — P2: Link đã sửa, kết luận/coverage vẫn sai

27entries trong SHA256SUMS đều tồn tại/khớp; evidence root có đúng20PNG.5reference HTML/CSS có baseline vẫn nguyên hash.251source hiện tại đối chiếu isolated app-root: **245 khớp**,6khác là API mocks cách ly được khai báo. Toàn bộ component UI/globals liên quan ảnh khớp source hiện tại, nên không thể giải thích lỗi login bằng bộ ảnh dùng UI source cũ.

Report02 mô tả admin số142/38/5/98.6% và các tab “Giám sát AI/Cấu hình…” không khớp view/ảnh thực, cũng không phải7khu vực admin đã chốt. Không dùng nội dung này làm scope mới. Report chưa có before set hay coverage1024/320/short-height/account/sidebar/subpages theo Fix01. Ghi trạng thái chưa làm, không gộp10cases thành hoàn tất toàn UI.

Typecheck99component tests/18regression tests là kết quả Gemini báo; reviewer không tái chạy trong lượt này. Không suy đoán chúng fail, và các test đó không thay thế bằng chứng visual đang thất bại.

Audit có thể tái chạy: `node work/phase7/ui-visual-realignment-codex-review02/check-handoff.mjs`; output chi tiết `handoff-check.json`. Không có mutation sản phẩm hoặc prototype trong review.

**Tiếp tục Fix02/Report03: sửa login và dark header trước, nối renderer vào màn thật, hoàn tất phạm vi đã giao rồi bàn giao ảnh có nhận xét sai lệch trung thực. F06 vẫn CLOSED; UI realignment chưa được nghiệm thu.**
