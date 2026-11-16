# Gemini Visual Fix01 — Sửa UI thật và chụp đúng bản đối chiếu

Task ID: `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX01`  
Workspace: `D:\VAB AI`.

Đọc `docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_CODEX_VERDICT_01.md` và prompt gốc `PHASE7_UI_VISUAL_REALIGNMENT_GEMINI_PROMPT_01.md`. **Realignment chưa đạt.** Thực hiện VA01–VA05 và bàn giao Report02; không chỉ sửa câu chữ hoặc chụp lại cùng UI chưa hoàn thành.

## A. Dùng reference đúng trạng thái trước khi sửa tiếp

Đọc/xem ảnh reviewer tại `docs/reviews/evidence/phase7-ui-visual-realignment-codex-review01/captures02/`. Đây là reference đã vào đúng login/chat/admin/settings với theme tường minh. Xem `capture-reference.mjs` để biết cách await `body.chat-open`, visible heading/dialog và admin title thay vì sleep700ms/600ms.

- Mỗi case dùng context/storage sạch hoặc reset state có kiểm chứng. Set light/dark/system **tường minh cho cả hai phía**, không toggle đoán state cũ. Assert effective theme và computed colors trước khi screenshot.
- Reference chat: đợi simulated auth hoàn tất, scene đúng, login không còn active, welcome/thread đúng trạng thái và motion settle. Không chụp nút “Đang xác thực…” rồi đặt tên chat.
- Error: chọn outcome lỗi đúng trong prototype và seed/drive lỗi đúng contract runtime của LoginForm; assert alert/error text hiện diện ở cả hai phía. Không truyền một chuỗi prop tùy ý sau mount rồi chụp khi component chỉ nhận initial error.
- Thread: thực sự submit câu hỏi, trả mock NDJSON và GET conversation nhất quán, đợi user+assistant message cụ thể. Click task chỉ điền query chưa phải thread.
- Source: mock đầy đủ source API tại boundary No-DB, đợi ready content/tabs; chụp loading riêng nếu muốn, không thay thế ảnh ready.
- Account/menu/settings/admin: assert component và nội dung cần so sánh đã hiện đúng. Optional-click/nothing-found phải làm case FAIL, không bỏ qua.
- Tách review toolbar khỏi ảnh bằng normalization hẹp, đồng thời xử lý review-height đúng và lưu raw/normalization. Không che sidebar/header hoặc phần đang lệch.

Giữ nguyên các file prototype. Chỉ định mới hơn của người dùng ưu tiên hơn ảnh cũ: bỏ tagline/mũi tên trang trí đã yêu cầu bỏ; chat body/composer Be Vietnam Pro16px/400/1.6 vẫn giữ. Không đổi reference để phù hợp với UI sai.

## B. Actual phải là component và layout được ứng dụng sử dụng

Fixture `/vab-shell-test` hiện khiến `AppShell.isChat=false` vì pathname không phải `/app`; chat bị bọc page-container và sai title/layout context. Sửa seam trong root cách ly để pathname/layout/navigation context tương đương màn thực; assert is-chat layout bằng geometry/title/active nav. Không thêm `pathname.includes('fixture')` hoặc nhánh probe vào production và không nới auth guard.

Có thể tách presentational view dùng chung cho production route và isolated fixture, hoặc cấp navigation context test phù hợp phiên bản Next; cả hai phải dùng cùng renderer thật. Đọc AGENTS.md và hướng dẫn Next cài trong node_modules trước khi sửa. Không dùng một layout JSX khác trong fixture rồi gọi là AppShell thật.

**Admin actual không được là heading+“Trang quản trị minh họa”.** Render real admin components/views. Nếu dữ liệu đến từ Server Components/DB, tách view thuần với typed props, production route vẫn gọi view đó và giữ nguyên auth/query/permissions; fixture chỉ cấp synthetic data đúng contract trong isolated root. Không gọi DB hoặc thay guard để chụp ảnh.

Áp dụng cùng nguyên tắc cho Knowledge/Cases/History. Dữ liệu fixture phải được mô tả là synthetic; không gọi tài khoản An Nguyễn/roles/response mock là dữ liệu/API thật. Không sao engine simulator/dummy CRUD của prototype vào nghiệp vụ.

## C. Hoàn tất source UI còn thiếu

Giữ các cải thiện task icon trực tiếp28px, flat cards, send/stop40px bo10px, sidebar244/78px đang đi đúng hướng. Tiếp tục đối chiếu actual ở đúng route context, sửa typography hierarchy/padding/border/radius/copy/nav tương ứng reference.

1. **Login:** đưa V-Line background geometry/decor, logo/eyebrow/card hierarchy/supporting regions, spacing và light/dark/mobile về bản chốt. Source LoginScene/LoginForm hiện chưa đổi, ảnh actual vẫn khác rõ. Giữ logo asset nguồn, native form/auth/cancellation/lời chào cố định; không bê demo credentials hoặc simulated auth vào production.
2. **Settings:** reference desktop400px, source vẫn520px. Sửa width/header/spacing/type/sections/theme samples/backdrop theo prototype, kể cả mobile; giữ lựa chọn theme và OS/user reduced motion, focus/escape/restore.
3. **SourceViewer:** reference440px, source vẫn480px; sửa bố cục khi ready, metadata/tab/underline/download style theo mẫu. Giữ lifecycle đã kiểm chứng, historical warning, quyền xem nguồn/phiên bản thật và dữ liệu thiếu trung thực.
4. **Full shell/chat:** so đúng AppShell/header/sidebar; giải quyết theme/độ đọc header sau khi state được set đúng. Cân welcome/cards/composer theo workspace sau sidebar. Mobile hiện thêm History/New row và search/account controls làm đổi mật độ; bố trí lại theo hệ thiết kế, giữ các chức năng thật dễ truy cập và tránh điều hướng trùng vai trò.
5. **Knowledge/Cases/History:** hoàn thiện layout/rows/drawers và typography theo mẫu hiện có; trạng thái chưa có mẫu riêng kế thừa hệ thống và nêu rõ là adaptation.
6. **7màn admin:** thực hiện overview metric strip/review queue và6màn còn lại với tab/table/filter/detail drawer từ reference, dùng chức năng/dữ liệu thật hiện hữu. Mới đổi admin-nav-tabs chưa hoàn thành phạm vi này. Không thêm CRUD/permission/backend chưa được giao.

F06 kỹ thuật vẫn CLOSED. Giữ các guards/CSP/nonce/sanitizer/native forms/NDJSON/events/payload/auth/session/API/schema và cancellation contracts. Không dùng hash source trước realignment như lệnh cấm chỉnh markup/styles đã được người dùng yêu cầu chỉnh. Không mở thêm nghiệp vụ Gói5–6 hoặc Gate.

## D. Visual verification thực chất

Suite hiện không assert sự khớp và luôn trảPASS sau chụp; errors arrays còn bị hardcode[]. Thay bằng case có readiness/theme/semantic/geometry assertions và thu pageerror/console/CSP thật. Một scene chưa ready, thiếu component, fetch lỗi bất ngờ hoặc mismatch phải FAIL/UNVERIFIED đúng, không thànhPASS chỉ vì đã ghiPNG.

- Chia identities theo màn/state/viewport, khai báo trước execution. Dùng dimensions/sidebar/header/content centerline, icon/send shape, card metrics, drawer width, typography/colors/contrast từ cả hai phía.
- Xem từng cặp ảnh bằng mắt, ghi sai lệch còn lại. Không gọi tự động đếm sốPNG là visual acceptance, không đòi pixel0 với dữ liệu/giờ khác nhau, không mask cả component sai.
- Cùng viewport/theme/state:1440×900,1024×768,390×844,320px/short-height. Có sidebar mở/thu/mobile, account menu, chat empty/thread, ready source/settings và các màn nghiệp vụ/admin đã giao. Với các trạng thái riêng, dùng case có ý nghĩa thay vì nhân ma trận máy móc.
- Thư mục evidence phải đúng absolute path từ repoRoot/evidenceDir được truyền vào; worker cwd là runDir. Sửa report links/pairs manifest để mở được trong đường dẫn thật. Report trước không có PNG ở evidence root như đã dẫn.
- Cần before thực; nếu tái dựng từ snapshot source khớp before-hashes thì ghi rõ snapshot/hash và cùng fixture mới cho before/after. Không lấy HEAD hoặc gán nhãn after thành before. Các source trước realignment còn trong snapshot reviewer03 có thể dùng sau khi đối chiếu hash.

Giữ raw các lượt fail/infra và Report01, không ghi đè evidence cũ. Index bind source/reference/helper/config/font/report/raw results; đếm đúng images/pairs/artifacts. Không phát biểu “khớp” ở report khi ảnh còn login pending, admin placeholder, source skeleton hoặc theme khác nhau.

Chạy lint/typecheck và regression theo source/behavior thực bị đổi, gồm cancellation/theme/account/native forms khi có tác động. Chạy nhỏ/tuần tự; không sửa test lịch sử, timeout/retry/heap/harness core để xanh. Không chạy/update canonicalR08/golden/baselines khi chưa được giao.

No-DB: child env allowlist, isolated appRoot không env/credentials thật, fixture chỉ trong root cách ly, ownership/teardown/port audit; không DB5432/15432/cloud/seed/migrate. Không cài dependency/system changes/subagent, commit/push/reset/clean/stash hoặc dừng process không owned. CURRENT_STATE/backlog/Gate không đổi.

## E. Bàn giao

Tạo mới, thêm hậu tố nếu đã tồn tại:

- `docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_REPORT_02.md`.
- `work/phase7/ui-visual-realignment-fix01/`.
- `docs/reviews/evidence/phase7-ui-visual-realignment-fix01/`.

Report02 trả lời VA01–VA05 bằng source changes và các cặp reference/before/after đúng trạng thái. Chỉ rõ phần chưa khớp/chưa triển khai; không gọi toàn nhiệm vụ hoàn tất nếu thiếu màn đã giao. Nêu fixture/synthetic data và giới hạn authenticated integration thật.

**Hoàn tất code UI thực, kiểm chứng và Report02 rồi dừng cho Codex/người dùng xem trực tiếp ảnh. Không tự tuyên bố toàn bộ UI đã được duyệt hoặc Gate-ready.**
