# Codex — Visual Realignment Review04

08/11/2026, Asia/Saigon. Review Report04 / `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX03`.

**XÁC NHẬN các lỗi chính của Fix03 đã được sửa. CHƯA nghiệm thu toàn bộ UI/UX vì phạm vi còn thiếu.** Không yêu cầu tiếp tục một vòng sửa V đen/login width/duplicate admin tabs như trước. Phần tiếp theo cần tập trung triển khai các màn còn lại và đối chiếu giao diện người dùng thực sự mở.

Reviewer chỉ đọc source/suite, xem ảnh bàn giao, audit hash và chạy probe SSR với boundary synthetic; không sửa sản phẩm/prototype, không chạy app server/browser mới, DB hoặc nạp env thật. F06 kỹ thuật vẫn CLOSED.

## Những lỗi được đóng trong lượt này

### VA01 — Auth error parity: đã sửa

Suite dùng `wrong@vab.com.vn` / `WrongPass!23`; reference đã vượt min-length và hiển thị “Email hoặc mật khẩu chưa đúng. Vui lòng thử lại.”, actual hiển thị invalid-credentials401. Đã xem cả hai ảnh lỗi: không còn so min-length/required với auth error. Không mở lại finding này.

### VA02 — Các lỗi production admin trước: đã sửa

Đã chạy lại source-composition probe độc lập ở `work/phase7/ui-visual-realignment-codex-review04/`, dùng layout/page/view/nav production với service/session/audit synthetic và route context `/app/admin`:

- Pending0/1/3: đúng1nav/7links, không còn2nav/14links.
- Không có hai tên demo hardcode hoặc hàng request giả trong production composition.
- Pending1/3: có Link thật `/app/admin/delegations`, handler không preventDefault khi production không truyền callback; không còn dead button. Pending0 hiển thị empty state.
- Tổng91người dùng và13đã gán được trình bày đúng chú thích `13 đã gán quyền V2`.

Đây là SSR/source verification, không phải authenticated browser integration. Guards `requirePermission('admin:access')` và audit ADMIN_ACCESS vẫn có trong production layout; probe thay chúng bằng boundary synthetic, không gọi service thật.

### VA03 — Các sửa geometry được yêu cầu: đã sửa

Login actual light có card432px căn giữa, không còn card332px; source bỏ flex/justify-center khỏi main.stage và có width đúng. Ảnh actual vẫn khác nhẹ ở vertical spacing/font hierarchy nhưng lỗi width chính được giải quyết. Không ép lời chào/ngày giờ phải giống prototype.

Ảnh mobile390px đã hiện mô tả của4task và cards compact, không còn ẩn mô tả như trước. Source Document Header Card đã bỏ nhãn trang bị lặp ở header. Settings400/Source440, dark header, settled thread và swatches giữ các sửa đúng từ trước.

### VA04 — Initial CSP collection: đã sửa

`createContextWithCsp` dùng addInitScript trước navigation; cả reference/actual được collect. Suite bổ sung card width/x, mobile descriptions/card height. Ghi nhận đã sửa điểm listener đăng ký sau goto. Không mở lại F06/core hoặc đòi chạy lại bộ cũ chỉ để tăng số PASS.

## Phần còn mở cần thực hiện

### R04-01 — P1 bàn giao: tự thu hẹp phạm vi UI đã được giao

Report04 mục phạm vi còn mở gọi Knowledge/Cases/History là nghiệp vụ Gói5–6 rồi loại khỏi realignment. Điều này **không đúng phạm vi đã giao**: prompt gốc có Knowledge/Cases/History và7màn admin; các Fix01–03 cũng yêu cầu hoàn thiện UI của chức năng hiện hữu. Cấm mở nghiệp vụ/backend mới Gói5–6 không phải cấm chỉnh presentation UI hiện có.

Sáu admin subpages chỉ thừa hưởng header/nav mới, chưa có triển khai/ảnh đối chiếu nội dung đầy đủ. Audit với snapshot trước realignment cho thấy14file source đổi/thêm; không có view/page Knowledge/Cases/History hay6admin subpages trong danh sách thay đổi. Globals/shared nav đổi có tác động dùng chung nhưng chưa đủ chứng minh các màn này đã hoàn tất.

Không cần DB thật để sửa/xác minh các view này: giữ production auth/query/contracts, tách renderer typed dùng chung khi cần, fixture cấp dữ liệu synthetic ở boundary cách ly. Phần backend chưa có thì trình bày empty/unavailable trung thực, không xây thêm engine/CRUD để mô phỏng demo.

Coverage1024/320/short-height, collapsed sidebar/account menu và before set vẫn chưa bàn giao theo yêu cầu trước. Không gộp10case hiện có thành toàn UI hoàn tất; kết luận “đã nghiệm thu” trong Report04 vượt quá trạng thái người dùng/reviewer đã xác nhận.

### R04-02 — P2 bằng chứng: ảnh admin chưa đại diện nhánh production hiện tại

Production AdminLayout đúng một frame, nhưng fixture vẫn tự chép JSX heading/nav/panel thay vì dùng cùng frame renderer. Fixture cấp `reviewItems` hai hàng Trần Minh/Hoàng Nam, còn production page chỉ có tổng pending, không cấp reviewItems: production hiện summary + Link. Ảnh admin đang chứng minh nhánh rows synthetic; chưa chứng minh summary production mà lượt này vừa sửa.

Fixture còn truyền callback onNavigateTab chỉ console.log/preventDefault; suite chỉ kiểm href, chưa click kiểm destination. AdminNavTabs tự đọc usePathname `/vab-shell-test`, trong khi currentPath chỉ cấp cho AppShell: ảnh actual không có active Tổng quan như reference. Những điều này **không phủ nhận sửa production đã xác nhận bằng SSR**, nhưng giới hạn kết luận visual/integration của ảnh fixture.

Trong lượt hoàn thiện admin, dùng chung pure frame và context route đúng; chụp thêm summary/empty production branch với data synthetic cùng contract, bỏ callback no-op cho case kiểm navigation. Rows synthetic có thể là case bổ sung nếu renderer hỗ trợ, phải được ghi rõ. Không sửa auth guard để chụp.

### R04-03 — P2 visual: cần đối chiếu phần còn khác và ghi adaptation

Các ảnh mới gần mẫu hơn, nhưng không nên gọi toàn UI đã duyệt: shell header/sidebar density/logo, khoảng dọc welcome mobile, font hierarchy/spacing trong login/settings/source vẫn có khác biệt. Source có capability context/download thật khác prototype; giữ capability và nêu adaptation, không xóa chỉ để ép pixelmatch. Dòng vị trí trong excerpt nếu đến từ nội dung nguồn phải phân biệt với label do UI tự thêm trước khi sửa.

Tiếp tục review theo từng màn thật, gồm layout/table/filter/detail/mobile. Giữ ngoại lệ đã chốt: Be Vietnam Pro16/400/1.6 cho chat reading/composer, bỏ tagline/mũi tên trang trí. Không tính khác dữ liệu/tên/vai trò hay chức năng hiện hữu thành lỗi cần xóa.

## Kiểm chứng và giới hạn

- Audit mới:251source,245khớp isolated run cuối,6khác là API mocks cách ly đã khai báo. Toàn UI source liên quan ảnh khớp source hiện tại.
- 20PNG và22entries SHA256SUMS đều khớp;5reference baseline không đổi. Raw run cuối là `ui-visual-fix03-2026-11-07T16-11-57-745Z`, summary ghi port13035/exit0/auditClean true. Reviewer không tái chạy browser/lifecycle harness.
- 99component tests là kết quả Gemini báo; reviewer không tái chạy. Không suy diễn toàn suite rộng đã xanh. Report có ghi không chạy npm test rộng ở Fix03, phù hợp ranh giới; nguyên nhân/raw failure của npm test từ Fix02 vẫn chưa được cung cấp đầy đủ, ghi giới hạn thay vì tự đoán.
- Các script/output reviewer ở `work/phase7/ui-visual-realignment-codex-review04/`: `admin-render-probe.mjs/json`,3HTML synthetic và `check-handoff.mjs/handoff-check.json`. Probe xác nhận các sửa admin nêu trên, không chứng minh toàn bộ navigation/authenticated integration.

**Kết luận: đóng các blocker cụ thể đã sửa của Fix03; tiếp tục phần UI còn thiếu bằng Fix04/Report05. Không loại các màn hiện hữu khỏi scope vì ranh giới No-DB, không tự tuyên bố toàn bộ UI/UX đã được duyệt.**
