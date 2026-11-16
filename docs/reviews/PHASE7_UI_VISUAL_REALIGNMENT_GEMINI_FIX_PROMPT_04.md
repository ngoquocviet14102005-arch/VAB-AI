# Gemini — Fix04: Hoàn thiện các màn UI còn thiếu

Task ID `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX04`. Workspace `D:\VAB AI`.

Đọc Verdict04 và prompt realignment gốc. **Fix03 đã sửa đúng các blocker chính.** Giữ kết quả: card login432px, auth error cùng outcome, admin production1nav/7tabs không request hardcode/dead button, caption13assigned/91total, CSP init trước navigation, dark header/settled thread/drawers/mobile descriptions.

Việc tiếp theo là hoàn tất UI đã giao. Không lặp lại một vòng probe10case rồi nói toàn UI hoàn thành.

## 1. Khôi phục đúng phạm vi

Report04 đã tự loại Knowledge/Cases/History sang Gói5–6. **Không có chỉ định của người dùng cho phép bỏ phần UI của các màn hiện hữu này.** Ranh giới không mở nghiệp vụ/backend mới không ngăn chỉnh presentation đã có và kiểm bằng data synthetic.

Hoàn thiện UI trên các route hiện hữu:

- `/app/knowledge`.
- `/app/cases`.
- `/app/history`.
- `/app/admin/organization`.
- `/app/admin/users`.
- `/app/admin/delegations`.
- `/app/admin/policies`.
- `/app/admin/restricted-groups`.
- `/app/admin/simulator`.

Đọc đúng view tương ứng trong prototype/`admin-preview.js`, `admin-preview.css`, `chat-preview.css`, REFINEMENT và chỉ định người dùng đã ghi trong prompt gốc. Áp dụng title/hierarchy, tabs/filters/rows/table, empty/error/detail drawers và responsive theo mẫu, giữ chức năng/quyền thật của app. Màn chưa có mẫu riêng kế thừa hệ thống và ghi adaptation. Không dựng bản demo riêng rồi gọi là UI production.

Các engine/CRUD/permission/backend chưa có không được sao từ prototype thành nghiệp vụ mới. Nếu một phần thiếu data/API, giữ empty/unavailable trung thực; vẫn làm phần presentation có thể làm, nêu điểm thiếu cụ thể thay vì loại cả route. Không cần DB thật để hoàn thiện các renderer.

## 2. Admin frame và bằng chứng phải dùng đúng nhánh production

Production layout đã sửa đúng. Fixture vẫn chép heading/nav/panel, cấp reviewItems synthetic khác summary branch production và dùng callback console.log. Hoàn thiện seam trình bày một lần:

- Tách pure shared admin frame khi cần; production layout sau guard/audit dùng frame, fixture cũng dùng **chính frame**. Không sao một khối JSX khác vào prepare-app rồi gọi production composition.
- Route context đúng cho AdminNavTabs: Tổng quan active trên `/app/admin`, từng subpage active đúng. currentPath của AppShell không tự cập nhật usePathname ở nav. Không thêm nhánh fixture vào auth/production.
- Chụp overview summary có pending>0 **không reviewItems**, và pending0 empty, cùng contract với production page. SSR mới đã xác nhận Link/default handler đúng; browser case cần kiểm destination thực trong root cách ly, không chỉ href tồn tại.
- Bỏ callback console.log/preventDefault ở case kiểm navigation. Synthetic rows là case bổ sung, ghi rõ không phải dữ liệu/branch production hiện đang dùng. Không đánh tráo production summary bằng hai hàng khác tên demo.
- Giữ stats caption đúng nghĩa; không đưa default demo counts vào các route thật. Giữ requirePermission/admin audit/service contracts.

Các sửa admin cũ đã được Codex xác nhận bằng probe0/1/3: không cần mở lại chúng nếu source mới không tác động. Chỉ thêm regression phù hợp khi chỉnh shared frame/nav/subpage thật.

## 3. Hoàn thiện visual và responsive có đối chiếu

Đối chiếu từng màn thật với prototype, không chỉ đếm DOM. Cân shell header/sidebar/logo/density và content hierarchy chung, rồi các rows/filters/tables/detail drawers cụ thể. Giữ chức năng thật có lối truy cập, không xóa menu/search/action chỉ vì demo ít chức năng hơn.

- 1440×900 cho các màn chính;1024×768 cho layout/table/drawer;390×844 và320px/short-height cho các nơi có nguy cơ tràn/che controls.
- Sidebarexpanded/collapsed/mobile, account menu và drawer focus/escape/restore cần có case phù hợp. Không nhân toàn ma trận máy móc; chọn trạng thái có ý nghĩa và khai báo coverage trước execution.
- Login hiện đúng width, không viết lại auth/greeting. Chỉ chỉnh spacing/hierarchy khi so ảnh thấy lệch; dynamic greeting/date không cần pixelmatch.
- Settings/Source giữ width400/440, focus/reduced-motion/version/permissions/context/download thật. Phân biệt vị trí/heading có sẵn trong excerpt với label UI tự thêm; không sửa/xóa nội dung nguồn để làm ảnh gọn.
- Giữ Be Vietnam Pro16px/400/1.6 trong reading/composer; không mở rộng font sang toàn app nếu chưa được giao. Không thêm lại tagline/mũi tên trang trí đã yêu cầu bỏ.
- Capability có thật vượt prototype ghi là adaptation và dùng cùng hệ thiết kế; không gọi mọi khác biệt “khớp hoàn toàn”.

## 4. Cách triển khai và kiểm chứng No-DB

Đọc AGENTS.md và guide Next cài trong node_modules liên quan trước sửa code. Có thể tách typed presentational views dùng chung giữa production server/client route và fixture; giữ production query/auth/permissions/API/contracts, synthetic data chỉ ở boundary cách ly. Không nới guard, không thêm route test vào app thật để chụp.

Mỗi nhóm màn: hoàn thiện source → chạy smoke nhỏ → mở xem cặp ảnh cùng theme/state/viewport → sửa sai lệch → chuyển nhóm tiếp. Reference chỉ normalize review toolbar như trước; không sửa prototype, crop/mask component lệch hoặc chụp pending thay completed. Kết quả execution/semantic/geometry và nhận xét visual tách rõ.

Giữ lifecycle core F06 CLOSED. Mở rộng case list/identities của visual suite cho các màn mới theo cơ chế sẵn có; không chỉnh retry/timeout/core hoặc golden/baselines để lấy xanh. Không cần tái chạy mọi case cũ nhiều lần nếu source không tác động.

Chạy lint/typecheck và regression có ý nghĩa cho code thay đổi, đặc biệt shared navigation, forms/actions/drawers; giữ raw logs. Không chạy npm test rộng tự nạp.env/.env.local hoặc integration DB.99tests báo trước không thay kết quả của source mới. Raw failure npm test từ Fix02 nếu không có thì ghi chưa xác định, không suy đoán nguyên nhân.

Before đã được yêu cầu nhưng chưa bàn giao: nếu tái dựng từ snapshot bytes, verify hash và ghi reconstructed before/nguồn; không gán after thành before, không sửa evidence cũ. Phần này không được lấn việc hoàn thiện UI sản phẩm.

## 5. Bàn giao Report05 và scope trung thực

Tạo mới (nếu tồn tại dùng suffix):

- `docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_REPORT_05.md`.
- `work/phase7/ui-visual-realignment-fix04/`.
- `docs/reviews/evidence/phase7-ui-visual-realignment-fix04/`.

Report05 trả lời R04-01/R04-02/R04-03 của Verdict04, ghi production render paths và từng route/state đã hoàn thiện/đã chụp/chưa hoàn thiện. Kèm cặp reference/before/after đúng state, nhận xét sai lệch/adaptation thật, tests/logs và source binding theo pipeline đang có. Mở được ảnh trước khi dẫn link; đếm images/pairs/artifacts đúng.

Không viết “đã nghiệm thu” hoặc “toàn bộ hoàn tất” khi user/reviewer chưa duyệt và màn đã giao còn thiếu. Không đổi scope sang Gói5–6 để bỏ các màn hiện hữu. Nếu gặp giới hạn cụ thể, tiến hành các phần độc lập còn làm được và báo đúng giới hạn đó.

No-DB: isolated appRoot/env allowlist, không credential/env thật, DB5432/15432/cloud/seed/migrate. Không dependency/system install, subagent, commit/push/reset/clean/stash hoặc dừng process không owned. Không đổi CURRENT_STATE/backlog/Gate hoặc mở nghiệp vụ mới Gói5–6.

**Tập trung triển khai UI các màn còn thiếu và bàn giao ảnh để review. Không quay lại chỉ chỉnh harness/manifest của10case cũ.**
