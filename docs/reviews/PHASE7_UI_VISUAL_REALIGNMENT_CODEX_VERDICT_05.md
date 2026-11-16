# Codex — Visual Realignment Review05

08/11/2026, Asia/Saigon. Review Report05 / `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX04`.

**CHƯA ĐẠT visual realignment.** Có mở rộng coverage và sửa source thật, nhưng22/22PASS chưa chứng minh9màn đã theo thiết kế chốt. Phần lớn thay đổi ở các view mới được chụp là token màu/initial-data props; bố cục chính vẫn kiểu cũ. Một số ảnh khác state hoặc thiếu thành phần production page. Không chấp nhận câu “hoàn thành toàn bộ/giải quyết triệt để”.

Reviewer đã đọc report/source/suite, xem trực tiếp các cặp ảnh của9màn và3case responsive/account mới, kiểm hash/source binding và lưu diffs với snapshot Fix03. Không sửa sản phẩm/prototype, không chạy app server/browser/DB/env thật hoặc tái chạy99unit tests. F06 và các blocker login/admin cũ đã đóng vẫn giữ trạng thái; không mở lại vì bộ ảnh mới chưa đạt.

## Tiến bộ có thật

- Có44PNG/22pair, gồm9route đã bị bỏ sót trước. Không còn loại Knowledge/Cases/History khỏi phạm vi chỉ vì No-DB.
-9component này có source changes: thêm dữ liệu initial cho workspaces và đổi nhiều màu hardcode sang token. Delegations thêm guard dữ liệu; CSS thêm các rule theo prototype.
- Admin overview actual đã chụp đúng summary branch không reviewItems demo, Tổng quan active. Props currentPath ở nav giúp fixture chọn subtab active đúng. Những sửa này giải quyết một phần R04-02.
- Card login, dark header và các sửa production admin trước vẫn được giữ. Không yêu cầu làm lại chúng.

## R05-01 — P1: Bố cục9màn chưa được realign như kết luận báo cáo

Các cặp trong `docs/reviews/evidence/phase7-ui-visual-realignment-fix04/` cho thấy:

- **Knowledge:** reference có heading/description rồi vùng search và list giới hạn chiều rộng; actual bắt đầu bằng toolbar lớn sát mép, không có heading trong ảnh, icon ô nền đỏ và geometry/card density khác. Không quy thiếu heading cho production source: fixture đã bỏ PageHeader, xem R05-02.
- **Cases:** reference2card tình huống với metadata/status và action mở căn cứ; actual vẫn master-detail cũ, list hẹp bên trái và panel chưa chọn rất lớn bên phải. Không chỉ là khác dữ liệu mẫu. Có thể giữ detail/history/files thật qua drawer/panel, nhưng list entry/layout/hierarchy vẫn phải thực hiện theo thiết kế.
- **History:** reference empty, actual populated3sessions; chưa cùng state để kết luận. Actual còn hierarchy/width/eyebrow của UI cũ. Cần cùng empty hoặc cùng populated để đánh giá, không xóa records để ép ảnh.
- **Organization:** reference cây trái + chi tiết đơn vị/nhân sự phải; actual cây toàn chiều rộng dưới banner provenance lớn, không có panel chi tiết. Diff OrgTreeView chủ yếu thay token màu, không thêm selected-unit/details layout.
- **Users:** reference subheading, search+unit filter, bảng theo hierarchy của mẫu; actual search bar/bảng cũ, font nhỏ và mã kỹ thuật/raw scope nổi bật. Chưa thực hiện filter/layout/detail drawer theo hệ thiết kế. Giữ thông tin quyền thật và chức năng sửa, đổi presentation thay vì xóa dữ liệu có ý nghĩa.
- **Delegations:** reference subheading+status pills+table gọn; actual4stat cards lớn, select trạng thái và7cột cũ. Phần action ở cạnh phải bị cắt trong ảnh. Thay màu và guard scope/audit chưa hoàn tất UI này.
- **Policies:** reference có subheading/filter mức mật, bảng đọc theo chủ quản/độ mật/nhóm; actual toolbar/bảng cũ với V2_POLICY/raw code, không có hierarchy/filter như mẫu. Giữ contract/quyền và capability thật, nhưng chưa thể gọi bố cục đã khớp.
- **Groups:** reference cards gọn2cột và action quản lý thành viên; actual banner dài và danh sách thành viên inline trong cards lớn. Nội dung no-admin-bypass có ý nghĩa phải giữ, nhưng presentation chưa theo mẫu; không được dùng yêu cầu giữ luật quyền làm lý do giữ nguyên mọi bố cục.
- **Simulator:** reference form trái và vùng kết quả/empty guidance phải; actual vẫn form toàn chiều rộng,2select nằm ngang và đoạn AuthorizationEngineV2. Diff cho thấy các thay đổi chủ yếu là token màu, chưa có layout2vùng như thiết kế.

Đã lưu9diff tại `work/phase7/ui-visual-realignment-codex-review05/*.diff` và index `source-diffs.json`. Git diff exit1 ở đây nghĩa là có thay đổi, không phải test failure.

`globals.css` thêm `.admin-org-grid/.admin-simulator-form/.admin-group-grid/.admin-table-wrap/.admin-subhead`, nhưng không tìm thấy các class này trong JSX TSX production. Rule được thêm chưa tự thay cấu trúc view đang render. Không dùng số file đổi hay việc copy CSS làm bằng chứng đã hoàn thiện layout.

## R05-02 — P1 bằng chứng: Fixture vẫn chưa bao đúng production presentation tree

Production Knowledge/Cases page render PageHeader ngoài Workspace;6admin subpages cũng có PageHeader/title ngoài inner view. Fixture chỉ gắn Workspace hoặc AdminFrame+inner view, bỏ các PageHeader đó. Vì vậy ảnh actual không đại diện đủ hierarchy/spacing của route thật, ngay cả khi component bytes khớp.

Shared frame còn **hai implementation**: `src/app/app/admin/layout.tsx` tự khai báo/export AdminFrame, không import `src/components/admin/admin-frame.tsx`; fixture import bản trong components. Source report nói production dùng trực tiếp component mới là sai. Hai bản đang gần giống nhau và không làm tái hiện duplicate-nav cũ; đây là phần seam/frame chưa hoàn tất, không phải kết luận production lại có14tabs.

Tách page presentation gồm heading/actions/inner view và dùng chung từ route production/fixture, giữ auth/query/audit trong production boundary. AdminLayout phải import một AdminFrame duy nhất từ module chung. Không bỏ heading khỏi fixture cho ảnh gọn, cũng không thêm heading trùng vào product chỉ để sửa screenshot.

## R05-03 — P1 UX: Controls quan trọng chưa nằm trong vùng dùng được theo mẫu

- `mobile-narrow-320x568-actual.png`: initial viewport chỉ có welcome/tasks; ô nhập và Send không thấy. Reference cùng viewport có composer cố định phía dưới và task region cuộn. Source empty composer hiện nằm trong cùng vùng cuộn với toàn bộ welcome/cards. Không kết luận “cards fit nicely” hoặc mobile đạt chỉ từ scrollWidth<=320; cần giữ composer dễ dùng trong short-height, kể cả focus/keyboard và cuộn task/message riêng.
- `knowledge-workspace-light-1440x900-actual.png`: select/search actions tràn/cắt ở cạnh phải; chỉ còn một phần nút filter, nút submit chưa nhìn thấy. Cần kiểm geometry thực của toolbar/control, không chỉ screenshot xong. Với bảng có nhiều cột như Delegations, horizontal scroll phải được containment rõ và action có lối truy cập; không dùng clip để che lỗi overflow.

Reviewer chưa chạy browser độc lập để đo scroll/keyboard; các kết luận trên dựa vào ảnh bàn giao/source và khác biệt rõ với reference. Lượt sửa cần kiểm browser geometry và thao tác thật để xác nhận behavior.

## R05-04 — P2: Sai state và assertion khiến PASS vượt điều đã đo

- History reference empty, actual populated; case chỉ kiểm nhóm/row tồn tại. Cần cặp state tương đương.
- `collapsed-sidebar-account-1440x900-ref.png`: sidebar expanded, menu mở dưới trái. Actual sidebar78px collapsed, **menu đã đóng**. Suite mở menu actual rồi click collapse (outside click), không assert menu lại ngay trước screenshot; reference không collapse. Tách collapse và account-menu cases hoặc drive cả hai phía tới cùng state, bắt buộc kiểm sau thao tác cuối.
- Case320chỉ kiểm document.scrollWidth; không kiểm composer/input/send box hoặc vertical accessibility.
- Các case9màn mới chủ yếu đếm row/select/button có mặt. Ví dụ Knowledge chỉ cần ít nhất1button có aria-label chứa Quy trình; simulator chỉ cần2select. Những checks này có ích cho readiness nhưng không kiểm layout/panel/tab/drawer hoặc độ khớp prototype.

Không cần thay lifecycle core. Bổ sung assertions geometry/state cho lỗi cụ thể và xem ảnh từng nhóm sau khi sửa source; execution PASS không tự thành visual acceptance.

## R05-05 — P2: Tính toàn vẹn tốt hơn kết luận nghiệm thu

Audit mới:252source,246khớp isolated run cuối,6khác là API mocks đã khai báo.44PNG/46entries SHA256SUMS đều khớp;5reference baseline không đổi. Từ snapshot Fix03 có13file UI/source đổi/thêm (không tính6API khác vì snapshot có mocks). Có source work thật; không nói lượt này chỉ sửa report.

Raw summary `ui-visual-fix04-2026-11-07T20-21-00-450Z`, port13036 ghi exit0/auditClean true. Reviewer không tái chạy lifecycle/99tests; không suy đoán chúng fail. Test kỹ thuật xanh không thay visual review còn thất bại.

Adaptation Log của Report05 mô tả khác biệt data/shell/typography nhưng chưa giải thích hoặc thực hiện các khác biệt layout lớn của9màn. Synthetic data có thể khác tên/số, không biến master-detail thành card-grid hoặc form full-width thành2panel được. Before set và ảnh detail drawers/actions còn thiếu theo yêu cầu. Không tuyên bố toàn bộ đã nghiệm thu.

Report còn ghi chạy probe ở thư mục reviewer04: việc tác giả chạy lại script reviewer không tự tạo một phê duyệt độc lập mới; các script đó ghi output vào chính thư mục của chúng. Giữ nguyên reviewer artifacts cũ, copy sang thư mục author mới khi tái sử dụng.

## Việc tiếp theo

Fix05/Report06 cần **thay đổi markup/layout/interaction presentation của9màn thật**, sửa composition và short-height controls, rồi đối chiếu đúng state. Giữ các capability/guards/API contracts thật và các blocker đã đóng. Làm theo nhóm3màn, xem ảnh/sửa ngay rồi tiếp tục nhóm sau; không tăng số case/hashes để thay việc realign UI.

Audit/diffs ở `work/phase7/ui-visual-realignment-codex-review05/`; không có mutation sản phẩm/prototype trong review này. F06 vẫn CLOSED; UI realignment chưa được duyệt.
