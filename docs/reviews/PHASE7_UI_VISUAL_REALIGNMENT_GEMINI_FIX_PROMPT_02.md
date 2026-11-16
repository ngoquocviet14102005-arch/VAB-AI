# Gemini — Visual Fix02: Sửa login hỏng và triển khai đúng màn thật

Task ID: `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX02`. Workspace `D:\VAB AI`.

Đọc `PHASE7_UI_VISUAL_REALIGNMENT_CODEX_VERDICT_02.md`, prompt realignment gốc và Fix01. **Report02 chưa được chấp nhận.** Mục tiêu là UI người dùng mở thật phải theo thiết kế đã chốt;10case script PASS chưa phải nghiệm thu.

## 1. Xem ảnh lỗi trước khi sửa

Mở trực tiếp các cặp trong `docs/reviews/evidence/phase7-ui-visual-realignment-fix01/`, đặc biệt:

- login-light/dark: actual có V đen khổng lồ, không thấy card/input/button ở first load.
- chat-empty-dark: header trắng/chữ sáng gần mất.
- login-error: reference báo required còn actual báo invalid credentials.
- chat-thread: actual còn “Đang xử lý…”/Stop, reference completed.
- source: reference mở từ thread/citation, actual còn chat empty; bố cục actual lặp trích đoạn.
- settings/mobile: đúng width nhưng density/spacing/samples/cards còn khác.

Không thay prototype, không crop/mask phần lỗi, không dùng screenshot scrolled sau fill thay cho first load. Reference chính `login-refined.html` và các CSS/JS được chính file này dùng; đừng viện dẫn `login-refined.css` không tồn tại. Đọc REFINEMENT và các quyết định người dùng đã chốt trong prompt gốc.

## 2. Ưu tiên sửa sản phẩm, theo thứ tự

### A. Login + dark header

1. Hoàn thiện style được thiếu của `.topbar/.product/svg/.top-controls/.motion-toggle/.theme-select/.stage` trong LoginScene; đặt size/fill/stroke/layout đúng, ambient đúng stacking, card/header/footer đúng vùng nhìn. Scope styles để không làm hỏng shell/admin khác. SVG header chỉ có viewBox/path hiện phóng rất lớn và fill đen.
2. So first-load light/dark1440×900 và mobile/short-height; không horizontal overflow; card/forms/controls nhìn thấy, cuộn dọc hợp lý khi màn ngắn. Kiểm cả error state. Không thu SVG rồi bỏ qua các phần còn lệch.
3. Bỏ `#submit-arrow`/mũi tên trang trí nút login như người dùng đã yêu cầu. Giữ native form, password visibility, error semantics, greeting/hydration ổn định, auth/session/returnTo và cancellation transition đã chốt.
4. Sửa `.glass` nền trắng cố định đang phá dark TopBar; dùng tokens/structure đúng mẫu. Kiểm màu computed và độ đọc title/account/icons cảlight/dark, không chỉ check `data-theme`.

### B. Renderer phải phục vụ production

`AdminOverviewView` hiện chỉ được fixture import, production `src/app/app/admin/page.tsx` vẫn grid cũ. Tách/hoàn thiện typed presentational view rồi **nối production page và fixture vào cùng view**. Production giữ truy vấn adminService, auth/guards/permissions và links/actions thật; fixture cấp synthetic data cùng contract trong root cách ly.

Không đưa default12/8/15/2, tên/ngày/queue demo hoặc “Dữ liệu minh họa” của view mới thành dữ liệu thật. Không bịa142/38/5/98.6% hoặc thêm tab Giám sát AI/Cấu hình theo Report02.7khu vực vẫn là Tổng quan/Tổ chức/Người dùng/Ủy quyền/Tài liệu hoặc policies/Nhóm giới hạn/Mô phỏng theo mapping chức năng hiện có. Chỉ dùng chỉ số truy xuất được; dữ liệu thiếu dùng empty/unavailable trung thực, adaptation nêu rõ. Không thêm backend để lấp một mockup.

Hoàn thiện cả6màn admin còn lại và Knowledge/Cases/History theo scope trước. Bám hệ thống typography/rows/tabs/filter/detail drawer đã chốt; giữ chức năng thật. UI mới chỉ tồn tại trong fixture không được tính là hoàn thành. Chứng minh import/render path từ route thật đến view dùng chung, không chỉ đặt tên “real component”.

### C. Drawers + responsive shell/chat

- Giữ Settings400/Source440desktop. Căn header/type/spacing/border/tab/section theo mẫu.
- Theme samples cần tương xứng bố cục mẫu, không hai ô nhỏ84×50 làm dồn các section. Không để focusable role-button trong `aria-hidden=true`; dùng button có accessible name/keyboard behavior hoặc sample thuần trang trí và select điều khiển duy nhất.
- Source: tab/trích đoạn là hierarchy chính, tránh card quote lặp với content bên dưới; giữ context, metadata, download/permissions/version/historical warning thực. Nhãn “Căn cứ minh họa” chỉ hợp dữ liệu demo, nguồn production dùng nhãn trung thực. Không bỏ capability chỉ để ảnh giống prototype.
- Căn responsive cards/spacing/header ở390/320px;80px cố định mọi breakpoint chưa giống mẫu compact. Search/nav thật phải vẫn dễ truy cập, bố trí nhất quán với thiết kế. Sidebar244/78, content760, send/stop40bo10 giữ đúng.
- Chat reading/composer **Be Vietnam Pro16px/400/1.6** và việc bỏ tagline/mũi tên trang trí là ngoại lệ đã duyệt. Không thêm lại tagline hoặc đổi font vì ảnh cũ. Không đồng nhất dữ liệu/tên/vai trò thật với demo để ép pixelmatch.

Đọc AGENTS.md và guide Next cài trong `node_modules/next/dist/docs/` liên quan trước khi sửa code. Giữ CSP/nonce/sanitizer/NDJSON/native forms/transition events và hợp đồng đã kiểm chứng. F06 vẫn CLOSED; không mở Gate hay nghiệp vụ Gói5–6.

## 3. Kiểm chứng vừa đủ để bắt lỗi thật

Tiếp tục dùng lifecycle pipeline đang ổn định, không quay lại sửa core/harness hoặc chạy đi chạy lại chỉ để lấy con số xanh. Trước bộ lớn, chạy smoke tập trung login light/dark + dark shell và **mở xem ảnh**; sửa đến khi không còn lỗi rõ như V đen/header trắng.

Visual suite cần:

- Login: cùng viewport/theme, reset scroll first-load; so header SVG size, card/form/submit nằm trong viewport trên desktop thường, card center/geometry và overflow. Visible DOM/count không đủ. Với short-height chấp nhận cuộn hợp lý, không dùng desktop toàn bộ-visible constraint máy móc.
- Error: nhập đủ dữ liệu hợp lệ trước khi chọn invalid outcome, assert cùng invalid_credentials ở cả hai phía; required-validation là case khác. Không thay schema/native validation để chụp ảnh.
- Thread: submit NDJSON fixture đúng contract, await response hoàn tất **và pending false/nút Send trở lại**, không chỉ citation. Streaming/Stop tách khỏi completed state.
- Source: mở từ citation trên cùng completed thread ở cả hai phía, await ready content và cùng active tab. Buttons test có thể hỗ trợ setup nhưng không thay integration component/citation cần kiểm.
- Dark: đo background/text thực, bao gồm header, composer và overlays. Drawer width so target trong tolerance hợp lý, không chỉ `<=400/440` khiến drawer200px cũng PASS.
- Thu `pageerror`, console và `securitypolicyviolation` thật. Chỉ ngoại lệ đúng401 cố ý của case login-invalid, giữ URL/status/case trong log; không bỏ toàn bộ `Failed to load resource`. Nếu chưa đo được CSP thì ghi UNVERIFIED thay vì0.
- Tách execution/semantic/geometry checks khỏi nhận xét visual. Sau mỗi nhóm màn, xem từng cặp và ghi sai lệch còn lại. Case chưa khớp không có details “matches reference”. Kiểm sẵn negative condition như card ngoài viewport hoặc header sáng trong dark để tránh tái diễn false PASS; không thêm test chỉ mirror implementation.

Coverage gồm các màn đã giao, sidebar expanded/collapsed/mobile/account menu, login/chat empty/completed/settings/source ready và các admin/knowledge/cases/history views;1440×900,1024×768,390×844 và320/short-height có ý nghĩa. Không nhân ma trận vô ích. Cùng state hai phía, mock data nhất quán, await fonts/layout/motion settle bằng điều kiện rõ.

Before set vẫn thiếu: dùng snapshot source đã chỉ ở Fix01 sau hash verification nếu dựng lại; ghi rõ reconstructed before và nguồn. Không gán ảnh after thành before. Không sửa canonicalR08/golden/baselines hoặc test lịch sử để xanh.

Chạy lint/typecheck và các regression liên quan source/behavior thực bị đổi, nhất là native login, theme, account/focus, cancellation/NDJSON/source lifecycle. Giữ raw logs và kết quả fail; không tuyên bố test đã chạy khi chỉ kế thừa report cũ.

## 4. Bàn giao Report03 trung thực

Tạo mới (nếu tồn tại dùng suffix, không ghi đè raw cũ):

- `docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_REPORT_03.md`.
- `work/phase7/ui-visual-realignment-fix02/`.
- `docs/reviews/evidence/phase7-ui-visual-realignment-fix02/`.

Report phải nối từng finding VA01–VA05 với source sửa, production render path, ảnh cùng state và nhận xét sai lệch. Không đổi nghĩa findings thành các màn như Report02. Liệt kê màn chưa làm/chưa xác minh, không gọi toàn nhiệm vụ hoàn tất nếu coverage còn thiếu; không dùng số test PASS thay visual acceptance. Các tab/số liệu trong report phải khớp code và ảnh.

Bind source/reference/config/font/evidence hashes và giữ ownership/teardown audit vốn đã có; đếm đúng images/pairs/artifacts. No-DB, isolated appRoot/env allowlist, không credential/env thật/DB5432/15432/cloud/seed/migrate. Không dependency/system install, subagent, commit/push/reset/clean/stash hoặc dừng process không owned. Không đổi CURRENT_STATE/backlog/Gate.

**Hoàn tất source UI thật và Report03 rồi dừng để Codex/người dùng xem ảnh. Chỉ kết luận visual được duyệt sau review; không tự công bố khớp1:1.**
