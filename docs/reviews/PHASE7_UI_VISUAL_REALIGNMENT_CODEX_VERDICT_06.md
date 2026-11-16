# Codex — Visual Realignment Review06

09/11/2026, Asia/Saigon. Review Report06 / `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX05`.

**Đã thực hiện realignment bố cục có thực chất; các finding layout lớn của lượt trước được giải quyết. Chưa chấp nhận đóng toàn bộ vì có lỗi diễn giải kết quả mô phỏng và tương tác drawer.** Lượt tiếp theo phải sửa phạm vi hẹp các lỗi dưới đây, không làm lại9màn hay lặp vòng token hóa/chụp ảnh cũ.

Reviewer đã xem ảnh, đọc source/contract/suite, chạy audit hash và một probe tương tác JSDOM dùng client components thật với fetch synthetic allowlist. Không sửa sản phẩm/prototype, không chạy app server/browser mới, DB, env thật hoặc suite109tests. Probe không thay thế authenticated browser integration. F06 kỹ thuật vẫn CLOSED.

## Ghi nhận các finding cũ đã được sửa

- **R05-01:**9màn đã thay JSX/layout thật: Knowledge width930/heading/list V-Line; Cases card-grid; History flat grouped rows; Organization tree/detail2cột; Users/Policies/Delegations subhead/toolbars/tables; Groups compact cards; Simulator form/result2cột. Đây không còn là chỉ đổi màu. Các capability phụ thực tế có thể là adaptation, không yêu cầu bỏ search/filter/actions thật để pixelmatch.
- **R05-02:** AdminLayout import đúng AdminFrame từ components, không còn hai implementation frame. Production pages bỏ PageHeader ngoài view và các view tự render subheading; fixture/presentation gần đúng route thật hơn. Guards/audit vẫn có trong source layout.
- **R05-03:** ảnh320×568 đã có composer/Send trong viewport; Knowledge toolbar không còn cắt mất action như trước.
- **R05-04:** History reference/actual đều populated1session; cặp collapsed/account giờ đều collapsed và menu mở. Không mở lại các finding sai state này.

Không tự gọi toàn bộ giao diện đã được người dùng duyệt: còn các lỗi chức năng mới tái hiện và vài chi tiết presentation cần sửa dưới đây.

## R06-01 — P1: Simulator tự suy diễn trace, hiển thị điều kiện trái kết quả engine

`permission-simulator-view.tsx:74–100` bỏ qua `simulationResult.steps`, tự tạo4bước bằng logic “allowed hoặc reasonCodes không chứa CLEARANCE/ORG/ROLE/GROUP thì pass”. Contract `SimulationResult.steps` trong admin-service có name/outcome/reasonCode/description thật; engine có thể dừng ở một DENY sớm. Không có reason code của một bước không đồng nghĩa bước đó đã PASS.

Probe trả payload synthetic phù hợp contract:

- DENY vì `RESTRICTED_GROUP_REQUIRED`, engine trace dừng tại nhóm giới hạn.
- evaluatedClearance INTERNAL, requiredClearance RESTRICTED; user không thuộc nhóm nào.

UI hiện tại render **“Đáp ứng: Mức độ mật”** dù ngay dưới ghi INTERNAL/RESTRICTED. Dòng nhóm vừa ghi “Chưa đáp ứng” vừa giải thích **“Tài liệu không yêu cầu nhóm giới hạn bắt buộc”**, trái lý do DENY do thiếu nhóm.

Engine thực kiểm nhóm trước clearance (`engine-v2.ts:298–320`), nên tình huống short-circuit này không phải yêu cầu giả định lạ. Frontend cần trình bày trace/outcome thật; chưa chạy/SKIP/không có thông tin không được đổi thành đạt. Không sửa engine hoặc reasonCodes để làm4ô xanh. Không có bằng chứng quyền truy cập backend bị nới; finding là UI giải thích sai quyết định quyền.

## R06-02 — P1: Kết quả ALLOW cũ bị gắn vào người dùng chưa được kiểm tra

Sau mô phỏng ALLOW cho người A, đổi select sang người B nhưng chưa submit lại: state simulationResult vẫn là A, header verdict lại lấy `selectedUser?.name` hiện tại. Probe xác nhận chỉ1POST nhưng UI hiện **“Được phép truy cập — Synthetic employee B”**, trong khi response.userSummary.id là A.

Đây là diễn giải sai chủ thể của kết quả. Cần snapshot user/document đã evaluate, clear/invalidate kết quả khi input thay đổi hoặc đánh dấu stale rõ, và xử lý response cũ về muộn khi lựa chọn đã đổi. Header/detail phải cùng một snapshot kết quả. Không tính input selection là đã chạy kiểm tra mới.

## R06-03 — P2: Drawer chi tiết Cases chưa thực hiện modal keyboard/focus

Case detail mới được chuyển từ panel sang `role=dialog aria-modal=true` tại `case-workspace.tsx:403…`. Escape listener hiện chỉ cho createOpen, không xử lý selected detail; không có logic chuyển/khóa/khôi phục focus cho detail drawer.

Probe mở detail qua CTA của card và GET synthetic thành công:

- Focus vẫn ở nút mở bên ngoài dialog (`focusEnteredDrawer:false`).
- Bấm Escape, drawer vẫn còn (`drawerStillOpenAfterEscape:true`).

Giữ file/messages/status/citations thật là đúng; cần hoàn thiện interaction contract của modal sau đổi layout. Khi mở SourceViewer trên detail, Escape/focus phải áp dụng lớp trên cùng; không đóng cả hai hoặc trả focus ra sau backdrop. Kiểm các drawer edit/member mới theo cùng pattern, không khẳng định chúng đã đạt khi chỉ chụp list.

## R06-04 — P2: Pin composer cho màn thấp làm thay đổi empty desktop đã chốt

Composer giờ tách khỏi scroll region **ở mọi viewport**. Ảnh collapsed desktop cùng state cho thấy4task kết thúc khoảngy572, composer tận y776; reference composer khoảngy622, nằm ngay sau cụm welcome/cards. Fix short-height320px là đúng nhưng không đòi đưa empty desktop composer xuống đáy với khoảng trống lớn.

Giữ composer pinned cho short/mobile-height, còn empty desktop giữ cụm welcome/cards/composer cân giữa theo bản chốt; thread vẫn có composer dễ truy cập. Không nhân đôi form sống/listeners để xử lý hai vị trí. Đây là geometry nhận xét theo ảnh, reviewer chưa đo browser box độc lập.

## R06-05 — P2: Copy demo và trạng thái dữ liệu chưa trung thực trong production views

- Knowledge có “Tìm trong tài liệu mẫu” và “Chưa có tài liệu mẫu phù hợp”. History mô tả “những trao đổi bạn đã thử trong phiên xem giao diện này”. Simulator mô tả “chính sách tài liệu mẫu”. Đây là text của prototype/demo được copy vào renderer production phục vụ dữ liệu thật; dùng wording trung tính đúng sản phẩm.
- Organization luôn ghi “Chưa có nhân sự mẫu được gán…” dù view chưa nhận/query data nhân sự; không có data không chứng minh đơn vị không có người. Hiển thị chưa có thông tin được cung cấp, hoặc dùng dữ liệu sẵn có được cấp đúng quyền. Không mở thêm backend để lấp mockup.
- “Đơn vị cấp trên” hiện render parentId thay vì tên đơn vị dù tree đã có dữ liệu liên quan. Dùng parent lookup/name nếu có; missing parent là unknown, không mặc định mọi trường thiếu thành Hội sở.

## Kiểm chứng và giới hạn bàn giao

- Audit:252source,246khớp isolated run cuối;6khác là API mocks đã khai báo.44PNG/46SHA entries đều khớp;5baseline reference không đổi. Có thay đổi markup/layout thật ở production source.
- Summary `ui-visual-fix05-2026-11-09T03-08-32-465Z`, port13038 ghi22PASS/exit0/auditClean true. Reviewer không tái chạy lifecycle/browser suite hoặc109tests; không kết luận các test đó fail.
- Suite simulator hiện chỉ kiểm form/result container tồn tại, chưa submit/check denied trace/đổi selector; Cases chủ yếu kiểm card. Do đó22PASS không phủ các tương tác đã tái hiện. Report nói “bảo tồn đầy đủ” vượt phạm vi kiểm chứng.
- Probe reviewer ở `work/phase7/ui-visual-realignment-codex-review06/interaction-probe.mjs/json` cùng3HTML synthetic. Dùng client source thật; stub Next Link thành anchor, SourceViewer/icon và canTransitionCase vì không phải đối tượng kiểm lần này. Fetch chỉ trả2endpoint synthetic, request khác bị chặn; không network/DB/env/server/browser.
- Lần khởi chạy probe đầu exit1 không output/artifact, chưa xác định nguyên nhân; không dùng làm finding sản phẩm. Lần chẩn đoán sau hoàn tất, rồi payload DENY được tăng độ rõ INTERNAL<RESTRICTED và final run tái hiện3observations như trên. Giữ `attempt02/interaction-probe.json` và `probe-attempts.json`; không che startup failure bằng kết luận sản phẩm fail.

**Kết luận: đóng các finding layout/sai state cũ đã được sửa; Fix06/Report07 chỉ cần sửa R06-01…R06-05 và kiểm tương tác có ý nghĩa. Chưa duyệt toàn bộ hoặc Gate-ready; không quay lại redesign9màn từ đầu.**
