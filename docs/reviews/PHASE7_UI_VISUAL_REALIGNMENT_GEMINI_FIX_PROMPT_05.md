# Gemini — Fix05: Đổi layout các màn thật theo prototype

Task `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX05`, workspace `D:\VAB AI`.

Đọc Verdict05 và các cặp ảnh Fix04. **22/22PASS là execution/readiness, chưa phải visual acceptance.** Lượt trước có token hóa và thêm initial-data props hữu ích nhưng các bố cục chính chưa thực hiện theo mẫu. Không gọi toàn bộ hoàn tất chỉ vì đã đưa9view cũ vào fixture.

Giữ các sửa đã được xác nhận: login432px/error đúng outcome, dark header, admin không duplicated tabs/demo hardcode/dead button, stats caption đúng, drawers400/440, font chat Be Vietnam Pro16/400/1.6 và CSP init trước goto. Không viết lại các phần này hoặc F06/lifecycle core.

## 1. Sửa seam production/fixture một lần cho đúng

- `src/app/app/admin/layout.tsx` vẫn tự khai báo AdminFrame; `src/components/admin/admin-frame.tsx` là bản thứ2 mà fixture dùng. Production layout phải import **chính component chung**; giữ requirePermission/auditService hiện hữu, không sao pseudo-code logAuditEvent từ report.
- Knowledge/Cases và6admin subpages có PageHeader ngoài inner view, fixture đang bỏ chúng. Tách typed page presentation chứa heading/actions/inner view đúng route và dùng từ cả production/fixture. Auth/query/services vẫn ở boundary production. Không chỉ render inner component rồi gọi toàn trang actual.
- Tránh trùng heading khi có global admin title và subpage title; bố trí shared title→tabs→subheading/action đúng prototype. Route context active đúng và title TopBar đúng, không fallback VAB Intelligence cho mọi admin subpage.
- Initial-data props được giữ nếu có ích, nhưng fixture phải cấp cùng state/contract với production. Không thêm dữ liệu demo hardcode hoặc fixture branches vào auth/production.

Đọc AGENTS.md và guide Next cài trong node_modules liên quan trước sửa code.

## 2. Triển khai layout thật — không chỉ đổi token màu

Làm3màn đầu, xem ảnh/đo/sửa ngay, rồi tiếp tục6admin subpages; hoàn tất toàn scope trước bàn giao, không dừng xin xác nhận giữa các nhóm. Các class prototype đã thêm vào globals nhưng chưa dùng phải được áp dụng vào JSX thật hoặc thay bằng styles tương đương; copy CSS không thay đổi DOM/layout cũ.

### Nhóm người dùng

1. **Knowledge:** dùng heading/description và reading/list width theo reference, search field có label rõ; list phẳng với V-Line icon, divider/radius/type/padding đúng. Giữ search mode/filters/pagination/manage permission thật nhưng bố trí secondary controls vừa vùng nhìn và dễ truy cập. Sửa toolbar đang tràn/cắt bên phải1440px; input/select min-width/flex/grid phải giải quyết bằng computed geometry, không overflow-hidden che nút.
2. **Cases:** list entry theo card-grid của mẫu, hierarchy title/metadata/status và action căn cứ. Giữ các chức năng detail/files/messages/event/create/transition thật hiện có bằng detail drawer/panel hoặc cấu trúc tương đương phù hợp thiết kế; không giữ master-detail list hẹp+panel rỗng lớn rồi coi là adaptation đã duyệt. Không thêm nghiệp vụ/backend chỉ để mô phỏng mẫu.
3. **History:** heading/description, search và flat grouped rows theo hệ thiết kế; giữ resume/delete/action thật. Reference/actual phải cùng empty hoặc cùng populated. Muốn populated reference thì tạo hội thoại qua flow prototype rồi mở history; không so empty với3rows. Tên/ngày có thể khác, state/hierarchy/geometry phải tương đương.

### Nhóm admin

4. **Organization:** dùng tree-left/selected-unit-detail-right như mẫu, highlight selection và thông tin đơn vị từ contract thật. Nhân sự/fields không có data thì empty/unavailable trung thực, không bịa hoặc thêm query/backend. Giữ provenance/nguồn gốc và cảnh báo cần thiết, trình bày gọn với hỗ trợ chi tiết; không để banner kỹ thuật lớn thay toàn bộ hierarchy/chi tiết được giao.
5. **Users:** subheading+description, search/unit filter từ data hiện có, table hierarchy/row density/badges/actions theo mẫu và detail/edit drawer. Vai trò/độ mật/phạm vi thật giữ nguyên; hiển thị nhãn dễ đọc, mã kỹ thuật bổ sung vào details khi phù hợp. Không thay logic cấp quyền.
6. **Delegations:** subheading+action/status pills, bảng đọc gọn theo mẫu; tổng hợp số liệu hiện hữu đặt secondary thay vì4stat cards lớn chiếm đầu màn. Giữ create/review/revoke/expiry/scope/audit thật, sắp xếp detail drawer theo hệ thiết kế. Bảng không clip mất actions: containment/scroll và destination rõ. Dữ liệu synthetic phải đúng typed contract; guard fallback/as any không thay fixture đúng shape.
7. **Policies:** subheading+search/classification filter và table theo chủ quản/độ mật/nhóm như prototype; giữ các trường/ràng buộc thật trong table hoặc drawer phù hợp. Không xóa capability để giống ảnh, cũng không giữ nguyên mọi raw code/column cũ với lý do capability. Không thêm quyền/backend mới.
8. **Restricted groups:** compact2-column cards, tên/mô tả/member count và Manage members action; thành viên/detail/add/remove giữ qua drawer phù hợp. Ý nghĩa no-admin-bypass phải được giữ và dễ hiểu, tránh đoạn implementation dài lấn hierarchy. Số member/list phải nhất quán với synthetic data hợp lệ.
9. **Simulator:** form bên trái, result/empty guidance bên phải; selected user/doc và submit/result/error theo mẫu, responsive stacked khi hẹp. Giữ engine/API/trace thật, trình bày kết quả theo ngôn ngữ người dùng và vùng chi tiết phù hợp. Không bê simulator demo vào production và không chỉ đổi màu2select của form full-width cũ.

Các route đã có chức năng hơn prototype cần adaptation cụ thể: giữ capability trong cấu trúc mới, nêu vị trí/mục đích. Synthetic khác tên/số không phải lý do khác toàn layout. Nếu field/API thiếu thật, nêu chính xác và vẫn hoàn tất phần presentation độc lập có thể làm.

## 3. Short-height và state ảnh phải đúng

- 320×568 actual hiện không thấy composer/input/send, reference có composer phía dưới. Giữ composer dễ tiếp cận trong viewport/short-height, task/message region cuộn riêng theo thiết kế. Kiểm focus, send và keyboard/viewport resize có ý nghĩa; không chỉ assert scrollWidth<=320. Giữ16px/400/1.6 reading/composer và quyết định bỏ tagline/mũi tên đã chốt.
- Knowledge toolbar và table actions phải nằm trong containment hợp lý ở1440/1024/390/320 khi áp dụng. Đừng dùng clip để làm document.scrollWidth xanh.
- Case collapsed/account hiện reference expanded+menu mở, actualcollapsed+menu đóng vì mở menu trước rồi click collapse. Tách các case hoặc collapse cả hai phía trước, mở menu sau và assert lại sidebar width/menu visible ngay trước screenshot. Không optional-click bỏ qua control thiếu. Giữ keyboard/Escape/focus restore.
- Cùng theme/state/viewport ở mỗi pair; await fonts/layout/motion/ready theo điều kiện. Case empty/loading/error/detail phải có tên/description đúng; không gọi list đầu tiên là full drawer/action coverage.

## 4. Kiểm chứng giúp sửa source

Mỗi nhóm: sửa markup/styles/interaction → smoke nhỏ → mở xem cặp ảnh → ghi sai lệch và sửa → tiếp tục nhóm sau. Chỉ chạy bộ tổng sau khi hình ảnh nhóm đã được xem. Không lặp22cases cũ nhiều lần khi chưa sửa layout.

Assertions cần đo điều có ý nghĩa: content bounds/centerline, số vùng và tỉ lệ columns, subheading/nav, toolbar/input/action boxes, table containment, selected-detail state, composer in viewport. Đếm row/select/button chỉ là readiness. Nếu ảnh còn lệch thì visual status NOT_ACCEPTED/FAIL đúng; không tự gọi matches/rất khớp.

Giữ page/console/CSP collection trước navigation và pipeline ownership/teardown sẵn có. Không chỉnh timeout/retry/core/golden/baselines để xanh. Chạy lint/typecheck và regression liên quan presentation/forms/actions/drawers thực bị đổi;99tests cũ không tự chứng minh các layout mới.

Giữ nguyên prototype/reference files. Không crop/mask vùng sai, sửa source data excerpt hoặc gắn after thành before. Before nếu dựng lại snapshot phải verify hash/ghi nguồn. Không để metadata/before reconstruction lấn việc làm UI thật.

## 5. Bàn giao Report06

Tạo mới (nếu tồn tại dùng suffix), giữ nguyên raw/report/reviewer cũ:

- `docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_REPORT_06.md`.
- `work/phase7/ui-visual-realignment-fix05/`.
- `docs/reviews/evidence/phase7-ui-visual-realignment-fix05/`.

Trả lời R05-01…R05-05 bằng source/render paths, cặp ảnh đúng state và các thay đổi layout nhìn thấy rõ. Liệt kê mỗi route/drawer/state: đã triển khai, đã kiểm, còn lệch hoặc thiếu. Adaptation Log phải giải thích capability cụ thể trong layout mới, không chỉ nói tên dữ liệu khác.

Không chạy script ngay trong thư mục reviewer vì chúng ghi đè output cũ. Có thể đọc/copy helper sang thư mục author mới rồi chạy; không mô tả việc author tự chạy lại probe reviewer là một lượt nghiệm thu độc lập.

No-DB: isolated appRoot/env allowlist, không credential/env thật, DB5432/15432/cloud/seed/migrate. Không npm test rộng tự nạp.env hoặc integration DB. Không dependency/system install, subagent, commit/push/reset/clean/stash, dừng process không owned, sửa CURRENT_STATE/backlog/Gate hoặc mở nghiệp vụ mới Gói5–6.

**Hoàn thiện layout UI sản phẩm theo bản chốt rồi bàn giao. Không công bố toàn bộ đã được nghiệm thu dựa trên số case PASS hoặc hash.**
