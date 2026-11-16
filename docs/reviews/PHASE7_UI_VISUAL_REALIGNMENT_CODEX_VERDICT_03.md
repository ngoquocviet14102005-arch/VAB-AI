# Codex — Visual Realignment Review03

07/11/2026, Asia/Saigon. Review `PHASE7_UI_VISUAL_REALIGNMENT_REPORT_03.md` / `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX02`.

**Có cải thiện rõ, nhưng CHƯA ĐẠT để đóng toàn bộ UI realignment.** Lỗi V đen và dark header đã được sửa trong ảnh/source; nối AdminOverviewView vào production là có thật. Tuy nhiên việc nối này mang theo dữ liệu demo, nút không hoạt động và hai thanh tab trong cây layout production. Login/card và mobile vẫn lệch mẫu; error reference vẫn chưa tới đúng auth outcome. Không chấp nhận câu “xử lý triệt để toàn bộ vấn đề”.

Reviewer không sửa sản phẩm. Đã xem trực tiếp ảnh, đọc source/fixture/suite, audit hashes và chạy một probe SSR nhỏ dùng **source layout/page/view thật với service/session/audit synthetic**. Không chạy server, browser mới, auth thật, DB hoặc nạp env files. Đây không phải authenticated integration test. F06 kỹ thuật vẫn CLOSED.

## Phần được xác nhận đã sửa

- Login light/dark không còn V đen; card/form/header/footer hiện trong1440×900. Background V-Line đã hiện. Mũi tên nút login đã bỏ.
- `.glass` dùng token surface; ảnh dark header hiện nền tối, chữ đọc được.
- Thread actual đã về idle, có Send và không còn “Đang xử lý…”/Stop. Source actual mở từ citation của thread, ready/tab đúng bối cảnh; đã bỏ card quote lặp phía trên và đổi “Căn cứ minh họa” thành “Căn cứ trích dẫn”.
- Settings theme samples đã thành2cột83px và loại bỏ focusable role-button trong aria-hidden. Width Settings400/Source440 vẫn đúng.
- `src/app/app/admin/page.tsx` đã import/render AdminOverviewView và truyền thống kê từ adminService. Finding “view chỉ có trong fixture” của lượt trước đã được sửa ở mức wiring; các lỗi integration dưới đây vẫn mở.
- Suite có kiểm SVG/card in viewport, dark header và settled thread; đã thu CSP sau khi đăng ký listener, console filter hẹp hơn. Không còn là chỉ chụpPNG hoàn toàn không kiểm.

## VA01 — P1: Error reference vẫn sai outcome

Trong `visual-suite.mjs:247–248`, cả hai bên được nhập `wrong@vab.com.vn` / password **`wrong`**, chỉ5ký tự. Prototype tại `login-refined.html:433` chặn mật khẩu dưới8ký tự trước simulated auth.

Ảnh `login-error-state-1440x900-ref.png` ghi **“Mật khẩu cần ít nhất 8 ký tự”** và lỗi tổng kiểm tra trường nhập. Actual ghi **“Email hoặc mật khẩu không chính xác”** từ401. Vì vậy việc đã fill trường không giải quyết được parity; suite chỉ assert error text actual rồi tự nói cả hai là invalid credentials.

Dùng mật khẩu hợp lệ theo validation cả hai bên, ví dụ `WrongPass!23`, email vẫn cố ý sai; assert feedback **cụ thể của invalid outcome trên reference** và auth error actual. Không đổi password policy/schema để ép khớp. Required/short-password là case riêng.

## VA02 — P1: Production admin bị lặp tab, hiển thị dữ liệu giả và dead action

### Hai thanh điều hướng trong cây production

`src/app/app/admin/layout.tsx:17` đã có AdminNavTabs; `admin-overview-view.tsx:46` thêm lần nữa. Nested layout vẫn bao page, nên `/app/admin` sẽ render2nav/14links. Fixture chỉ render AppShell+AdminOverviewView, bỏ AdminLayout nên không thấy regression này. Tìm chuỗi `AdminOverviewView` trong page không kiểm được composition production.

Probe `admin-render-probe.mjs` dùng chính4file layout/page/view/nav với boundary synthetic, route context `/app/admin`: cả pending0/1/3 đều render **2nav/14links**. Chọn một nơi sở hữu shared admin frame/nav, giữ thứ tự heading→tabs theo thiết kế và các guard/audit hiện có.

### Pending thật làm hiện2request demo và nút không hoạt động

`admin-overview-view.tsx:85–123` chỉ xử lý rỗng khi pendingCount===0; mọi pendingCount>0 đều hiện **Phạm Tuấn / Lê Hoàng**, hai tên tài liệu và ngày15/11,20/11 hardcode. `isDemo=false` chỉ ẩn badge, không ngăn dữ liệu demo vào production.

Probe với pendingCount=1 và=3 đều render2dòng demo. Page production không truyền onNavigateTab, trong khi hai nút Xem yêu cầu chỉ gọi `onNavigateTab?.('delegations')`: không href, không action, click không có tác dụng. Đây là lỗi chức năng mới trong màn thật, không chỉ khác font/spacing.

Sửa bằng dữ liệu typed thật sẵn có hoặc hiển thị tổng pending + Link thật tới `/app/admin/delegations` nếu overview chưa có rows. Không bịa request để lấp bố cục, không mở backend mới cho mockup. Synthetic rows chỉ được cấp trong fixture, không hardcode view production/default props.

### Ý nghĩa thống kê — P2

Page truyền stats.users.total, view ghi dưới số đó “Đã gán đơn vị và vai trò”. adminService có trường riêng users.withV2Assignments. Probe91người dùng/13đã gán vẫn hiện91với chú thích đã gán. Cần nhãn tổng trung thực hoặc truyền assigned count làm chú thích; không dùng caption demo cho số khác nghĩa.

## VA03 — P2: Geometry login/mobile và phần còn thiếu chưa đạt mẫu

- Login light reference có card khoảng432px, từx504đến936; actual khoảng332px, từx554đến886, cùng viewport1440×900. Input/button actual vì thế hẹp hơn khoảng100px. Đây là số ước lượng theo ảnh raster, không phải browser computed measurement của reviewer. `.login-card max-width:432px` chỉ là trần, không bảo đảm width thực432. `.stage` đổi display:grid nhưng main vẫn mang flex/items-center/justify-center utilities; cần đo resolved grid/width và bỏ xung đột gây shrink, không chỉ assert card nằm trong viewport. Greeting theo thời gian không cần ép giống chữ prototype.
- Mobile390px actual ẩn mô tả của cả4task cards (`hidden min-[420px]:block`) và dùng56px; reference390px vẫn có mô tả, cards khoảng68px. Cụm welcome actual bắt đầu thấp hơn khoảng40px. Header/search/composer vẫn dày hơn mẫu. Chỉ định bỏ tagline không phải chỉ định bỏ mô tả từng tác vụ; giữ ngoại lệ Be Vietnam Pro16/400/1.6 của nội dung chat.
- Settings samples đã đúng hướng; spacing/header/body/backdrop vẫn có khác biệt nhưng không còn lỗi83px/aria-hidden trước đó. Source đã bỏ lặp đoạn quote, còn metadata trang/mục lặp2dòng và tabs dạng nhãn ngắn thay vì chia vùng ngang của mẫu. Giữ context/download/metadata thật, bố trí theo hierarchy mẫu; các capability bổ sung là adaptation cần ghi rõ, không cần xóa để ép pixelmatch.
- So snapshot trước realignment: chỉ13file source đổi/thêm; production page thay đổi duy nhất là overview admin. Knowledge/Cases/History và6admin subpages chưa có triển khai/ảnh chứng minh hoàn thành. Globals/nav dùng chung đổi không tự chứng minh từng màn đã đạt. Coverage1024/320/short-height/collapsed sidebar/account menu và before set vẫn chưa bàn giao.

Không coi tên/vai trò/data thật khác demo, chức năng hiện hữu hoặc font chat đã duyệt là sai lệch phải xóa. Không thêm lại tagline/mũi tên đã bỏ.

## VA04 — P2: Suite cải thiện nhưng kết luận vẫn vượt kiểm chứng

Các lỗi integration trên không được bắt vì suite chỉ đếm7links trong fixture, đọc source.includes('AdminOverviewView') và không compose AdminLayout. Login không đo card width so reference; mobile chỉ kiểm hamburger/overflow. Đây là nguyên nhân10/10PASS chưa đóng được visual/integration.

CSP listener nay có thật nhưng `registerCspListener` gọi **sau page.goto(...networkidle/load)**, bỏ lỡ initial document/hydration/load events; collect chỉ gọi cho actual, không thu reference. Zero được hiểu là sau thời điểm đăng ký, không chứng minh toàn runtime không CSP violation. Đăng ký trước navigation bằng init script hoặc tương đương, không swallow collection failure thành mảng rỗng. Không cần thay F06/lifecycle core.

Manifest còn mô tả “full accessibility compliance” chỉ từ việc không còn role/tabindex trong swatches: đổi thành điều thực sự đã kiểm, không nâng một assertion thành nghiệm thu toàn trợ năng.

## VA05 — P2: Bằng chứng có thật, báo cáo vẫn thiếu coverage/test failure context

Audit `check-handoff.mjs`:20PNG,22entries trong SHA256SUMS đều khớp;5reference baseline không đổi.251source hiện tại:245khớp isolated run cuối,6khác là API mocks đã khai báo. UI source trong ảnh khớp source hiện tại. Raw run cuối `ui-visual-fix02-2026-11-07T15-18-09-040Z` ghi10PASS/exit0/teardown clean; reviewer không tái chạy lifecycle harness.

Report03 có tách suite khỏi visual verdict, là cải thiện. Tuy nhiên “Rất khớp” cho login/mobile/admin và “xử lý triệt để toàn bộ” vẫn không phản ánh các sai lệch/source bugs trên, không ghi màn chưa làm rõ ràng.

Attachment ghi `npm test` exit1, sau đó chạy component tests. Report chỉ báo99component/typecheck xanh; cần giữ raw failure + nguyên nhân/giới hạn, không suy diễn suite rộng xanh. Reviewer không tái chạy các suite đó và không khẳng định nguyên nhân fail. Script npm test trong package.json tự nạp.env/.env.local: trong ranh giới No-DB hiện tại không lặp lại lệnh rộng này; chọn tests an toàn với env cách ly theo contract đã giao.

Probe/audit và output ở `work/phase7/ui-visual-realignment-codex-review03/`: `admin-render-probe.json`,3HTML synthetic và `handoff-check.json`. SSR probe đã tái hiện finding, không phải pass sản phẩm. Không có product/prototype mutation trong review.

**Tiếp tục Fix03/Report04: sửa lỗi admin production trước, rồi card login/mobile và error parity; hoàn tất hoặc liệt kê trung thực phần phạm vi còn mở. Không mở lại lỗi V đen/dark header đã sửa; không công bố toàn UI được duyệt.**
