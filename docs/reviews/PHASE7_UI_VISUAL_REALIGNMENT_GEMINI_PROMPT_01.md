# Gemini — Đưa UI thực tế về đúng thiết kế đã chốt

Task ID: `VAB-AI-P7-UI-VISUAL-REALIGNMENT01`  
Workspace: `D:\VAB AI`  
Chỉ đạo bổ sung: **05/11/2026, Asia/Saigon**.

## 1. Mục tiêu và điều chỉnh cách nghiệm thu

Người dùng phản hồi: **“Hiện tôi thấy toàn bộ UI/UX chưa giống bản tôi với bạn chốt ở box chat Định hướng cải thiện UI/UX.”** Đây là yêu cầu sửa mức độ khớp thiết kế của ứng dụng, ưu tiên hơn việc tiếp tục chỉ xoay quanh adapter/manifest.

**MỞ LẠI ĐÁNH GIÁ HÌNH THỨC UI.** Các verdict trước đã xác nhận một số hành vi kỹ thuật, unit tests, motion và typography; chúng không phải bằng chứng toàn bộ giao diện khớp bản duyệt. Giữ giá trị kỹ thuật trong đúng phạm vi đã chạy. Không viện dẫn “UI đã đạt” hoặc hash frozen Gói3–4 để từ chối sửa hình thức mà người dùng vừa yêu cầu.

Nhiệm vụ: đọc nguồn thiết kế, đối chiếu toàn bộ màn hình hiện có, sửa giao diện thật theo bản duyệt và bàn giao bằng chứng trực quan cùng component thật. Giữ luồng nghiệp vụ/auth/API đã hoạt động. Không chỉ dựng thêm prototype, chỉnh vài thông số để test xanh hoặc gửi lại một kế hoạch chưa triển khai.

F06 về validation adapter vẫn theo dõi riêng, không biến mất; nó không thay thế yêu cầu khớp thiết kế và không phải tiêu chí duy nhất kết thúc đợt UI. Gói5–6 chưa được tự công bố hoàn tất; không mở thêm chức năng/engine/backend/Gate. Phạm vi bổ sung lần này là **hình thức và tương tác UI trên các màn hiện có**, gồm các vùng từng bị đóng phạm vi trong prompt sửa kỹ thuật cũ.

## 2. Thiết kế làm chuẩn — không tự diễn giải thành một phong cách khác

Chat nguồn: **“Định hướng cải thiện UI/UX”**, ID `01a18010-0fe6-79a1-bdfe-e80ebad63bba`.

Những quyết định đã được đọc lại:

- Turn `01a18155-2d6f-7710-aad4-66c0bd9c575c`: người dùng “hiện tại tôi thấy ổn rồi”; chốt V-Line, sáng/tối/hệ thống, đăng nhập giữa, animation hai chiều, menu tài khoản qua avatar. Bản mẫu làm chuẩn tích hợp Phase7.
- Các lượt mới hơn dùng **login-refined.html**: thử bản tinh chỉnh; bỏ mũi tên chéo trang trí; khôi phục motion4ô; bỏ dòng thừa; thu composer khoảng130→102px; thiết kế7mục admin; bỏ mũi tên trong nút Đăng nhập.
- Typography được người dùng chốt sau đó trong chat triển khai: **nội dung chat/composer Be Vietnam Pro,16px,400,line-height1.6**. Đây là ngoại lệ có chủ đích so với font/cỡ chữ cũ của prototype; không tự thay font toàn bộ login/admin hoặc wordmark bank.

Đọc và render trực tiếp:

- `docs/reviews/PHASE7_UI_DESIGN_ALIGNMENT_01.md`.
- `docs/design-explorations/vab-icons/login-centered.html`: baseline gốc được duyệt.
- `docs/design-explorations/vab-icons/login-refined.html`: cập nhật cụ thể mới hơn của người dùng.
- `chat-preview.css`, `chat-preview.js`, `refined-preview.css`, `admin-preview.css`, `admin-preview.js`, `README.md`, `REFINEMENT.md` trong cùng thư mục.

Dùng HTML/CSS hiện tại và các yêu cầu mới hơn làm chuẩn, vì một số PNG cũ vẫn còn tagline/mũi tên đã bị người dùng yêu cầu bỏ. Không khôi phục chi tiết cũ chỉ vì nó xuất hiện trong screenshot. Không sửa file prototype để nó giống sản phẩm đang sai; lưu before hashes của reference.

Không cần cài thêm Animate UI/frontend-design/library để thực hiện nhiệm vụ này; thảo luận thư viện trong chat cũ không phải giấy phép cài dependency. Dùng nền tảng hiện có và đọc AGENTS.md/hướng dẫn Next cài trong `node_modules/next/dist/docs/` trước khi sửa code.

## 3. Những sai lệch đã thấy — phải xem cả màn hình

Đây là các điểm đã đối chiếu từ reference CSS/ảnh và source/evidence hiện tại, không phải danh sách đầy đủ:

- Reference dùng V-Line trực tiếp khoảng28×30px trong ô tác vụ; implementation thêm ô nền màu32px và thu icon20px, làm đổi hình thức.
- Reference task cards gọn/phẳng hơn, có chiều cao/padding/cỡ chữ cụ thể; implementation thêm shadow/raised surface và phân cấp khác.
- Nút gửi reference có kích thước40px, **bo góc khoảng10px** theo CSS; implementation đổi thành hình tròn. Kích thước đúng không đồng nghĩa hình thức đúng. Câu yêu cầu “tròn” trong prompt triển khai cũ là diễn giải không khớp reference; lấy reference đã duyệt làm chuẩn tại đây.
- Copy phụ, hierarchy chữ, khoảng trống, các nút chưa khả dụng và tool row của composer chưa được đối chiếu trực tiếp với bản duyệt. Giữ gửi/đính kèm/dừng đang có chức năng; xử lý control minh họa/chưa khả dụng sao cho không làm đổi thiết kế hoặc hứa khả năng chưa có.
- Screenshot Gói4 chỉ render ChatWorkspace với thanh điều khiển fixture, **không có AppShell/sidebar/header thật**. Nó không chứng minh bố cục tổng thể, vị trí account menu, trục đọc sau sidebar hoặc responsive của ứng dụng đã đúng.

Không kết luận rằng sidebar/header sản phẩm bị mất chỉ từ ảnh fixture; phải render component thật để xác định sai lệch. Cũng không gọi toàn bộ login/admin đã đúng chỉ vì chat body đạt760px.

## 4. Phạm vi đối chiếu và sửa UI

Rà từng vùng, ghi rõ reference tương ứng và thực hiện các sửa cần thiết:

1. **Nền tảng dùng chung:** màu, typography/hierarchy, icon, border/radius/shadow, kích thước control, khoảng cách, focus, light/dark/system.
2. **Login:** logo nguồn đã duyệt, form giữa, độ gọn, lời chào cố định theo lượt, date/support/error states và nút Đăng nhập không mũi tên. Giữ xác thực/native form thật.
3. **AppShell:** sidebar mở/thu gọn/mobile, topbar, active marker, nhãn điều hướng, logo/brand lockup, lịch sử gần đây, avatar/account menu và settings. Đối chiếu kích thước244px/78px và topbar/padding thực từ prototype, không giữ số khác chỉ vì source đã frozen ở lượt kỹ thuật.
4. **Chat empty/thread/composer:** cùng trục760px trong phần workspace sau sidebar; welcome/tasks/composer cân đối, composer xuống đáy khi có hội thoại, thread cuộn riêng. Giữ typography chat đã chọn và chiều cao mặc định khoảng102px có thể tăng khi multiline/attachments/error.
5. **Nguồn/cài đặt/menus:** cấu trúc, vị trí, phân cấp, tabs, backdrop, radius và transition theo reference; focus/keyboard/restore/reduced motion hoạt động đúng. Giữ warning nguồn lịch sử và metadata thật.
6. **Kho tri thức/tình huống/lịch sử:** dùng các layout/rows/drawer có trong prototype và cùng hệ UI; giữ dữ liệu, tìm kiếm, lọc, thao tác hiện hữu. Các màn/trạng thái chưa có thiết kế riêng cần kế thừa hệ thống đã chốt và nêu rõ là phần thích nghi, không gọi là đã được duyệt từng pixel.
7. **Admin hiện có:** đối chiếu7màn thiết kế trong refined/admin-preview; tổng quan, tổ chức, người dùng, ủy quyền, chính sách, nhóm giới hạn, mô phỏng truy cập. Đồng bộ phần trình bày với dữ liệu/chức năng thật hiện có; không sao dữ liệu mẫu, cơ chế giả hay logic simulator minh họa vào hệ thống thật. Không thêm CRUD/quyền/backend chưa được giao.

Được phép sửa markup/styles trong các component tương ứng để đạt thiết kế, kể cả AppShell/sidebar/LoginScene/Settings đã từng bị đóng phạm vi sửa ở các prompt trước. **Bảo toàn logic session, cancellation, guards, native forms, nonce/CSP, sanitizer, transport và phân quyền**; không tái viết chúng để phục vụ một animation hoặc screenshot.

Không đổi source schema/migrations/auth endpoints/security engine để khớp hình ảnh. Nếu một sửa UI đụng vào component có logic đã chốt, giữ contract và chạy regression liên quan; không dùng toàn bộ hash cũ như một lệnh cấm thay CSS/markup đang sai.

## 5. Cách so sánh bắt buộc

Trước khi sửa, xác định source/version/URL mà bằng chứng đại diện; không mặc định người dùng đang xem fixture hoặc đổ lỗi cache. Không dừng/restart process không owned.

Render **reference và implementation ở cùng viewport/theme/state**, sau đó xem cặp ảnh trực tiếp. Tối thiểu1440×900,1024×768,390×844 và320px/short-height sanity. Tách product UI khỏi thanh review của prototype/fixture khi so sánh; lưu raw và mô tả normalization này. Không cắt sidebar/header hoặc những vùng đang sai ra khỏi ảnh để được coi là khớp.

Reference phải là snapshot trước sửa; giữ nguyên HTML/CSS. Với font chat mới, ghi rõ sai khác được người dùng duyệt. Không restyle reference để “hợp thức hóa” shadow/icon/nút tròn của implementation.

Các cặp hình cần có theo phần thực sự thay đổi:

- Login light/dark và mobile; error state.
- Chat empty và thread trong **AppShell thật**, sidebar mở/thu gọn, mobile drawer và account menu.
- Source viewer/settings, cả hai theme.
- Knowledge/cases/history và các7màn admin có reference, gồm bảng/drawer/mobile phù hợp.

Isolated/no-DB harness được dùng để cấp dữ liệu giả có kiểm soát cho **real components và full shell**, không phải render một layout khác rồi gọi là ứng dụng. Đối chiếu bytes component/config/font copy với source bàn giao. Không tạo auth bypass hoặc nhánh production nhận diện probe; route fixture chỉ ở root cách ly.

So sánh geometry và style tại các mốc: sidebar/topbar, centerline content, card/icon/send shapes, type sizes/weights/line-height, spacing, màu/border/shadow. Dùng ảnh để đánh giá hierarchy và mật độ tổng thể; test đếm4button/760px hoặc computed duration không thể thay thế việc nhìn giao diện.

Không đòi pixel-diff0 cho dữ liệu/tên người dùng/giờ khác nhau; chỉ mask vùng biến động hẹp có lý do, công bố mọi mask. Không mask cả component đang lệch hoặc cập nhật reference/golden sang implementation trước khi được duyệt.

## 6. Tương tác và kiểm chứng kỹ thuật

Giữ đăng nhập/logout thật và chuyển cảnh hai chiều600ms, task entry40ms/hover3px/icon2px/press, drawer/tabs/menu/sidebar theo nguồn. Tôn trọng OS/Settings reduced motion, cả đổi giữa animation và cancellation trước frame. Không thêm chuyển động trang trí không có trong bản chốt.

Giữ NDJSON/chat payload, conversation URL/events, upload, abort, feedback, copy, case/source contracts; phân biệt CHAT/GROUNDED/INSUFFICIENT, không bịa nguồn/metadata/phiên bản. Nút và links có contrast/focus đúng trong các trạng thái sáng/tối/hover/focus; kiểm cascade thực.

Chạy lint/typecheck, unit/component và browser regression tương ứng với component/logic bị tác động. Giữ raw kết quả, không sửa historical assertions/timeout/retry/heap hoặc chọn lượt xanh để che lỗi. Không cập nhật canonicalR08/golden/baselines/Gate hoặc tài liệu frozen nghiệp vụ.

No-DB tiếp tục áp dụng: không đọc/load/hash env/credentials thật, không nối DB5432/15432/cloud, không seed/migrate. Child env allowlist, isolated appRoot, ownership/teardown/port-free audit theo cơ chế đã có. Không commit/push/reset/clean/stash, cài dependency/system changes/subagent hoặc kill peer process.

## 7. Bàn giao kết quả có thể xem trực tiếp

Tạo mới, chọn hậu tố mới nếu đã tồn tại:

- `docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_REPORT_01.md`.
- `work/phase7/ui-visual-realignment01/`.
- `docs/reviews/evidence/phase7-ui-visual-realignment01/`.

Report cần dẫn cặp ảnh **reference / before / after** đúng viewport/theme/state, nêu từng sai lệch đã sửa và phần chưa khớp. Liệt kê màn chưa có mẫu riêng, khác biệt do chức năng thật và typography người dùng đổi. Phân biệt kiểm chứng isolated full-shell với live authenticated integration chưa chạy.

Bàn giao source thực đã sửa và kết quả chạy; không dừng ở checklist/audit. Giữ nguyên mọi report/evidence cũ và before snapshots thật, không dùng HEAD giả làm before. Bind source/reference/helper/config/font/report/evidence bằng index phù hợp.

**Tiêu chí kết thúc là ứng dụng thực tế khớp thiết kế đã duyệt và dùng được trong phạm vi đã kiểm chứng. PASS kỹ thuật là điều kiện chất lượng bổ sung. Dừng sau bàn giao để Codex xem trực tiếp từng cặp ảnh và người dùng kiểm tra; không tự tuyên bố toàn bộ UI đã được duyệt hoặc Gate-ready.**
