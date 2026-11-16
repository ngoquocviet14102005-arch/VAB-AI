# Gemini — Triển khai Gói 4: Chat Workspace

Task ID: `VAB-AI-P7-PACKAGE04-GEMINI-IMPLEMENT01`  
Workspace: `D:\VAB AI`  
Ngày giao: 04/11/2026, Asia/Saigon.

## 1. Lệnh thực hiện và điểm xuất phát

Người dùng đã nói “ok tiếp”: **mở triển khai Gói 4**, sau khi Gói 3 được Codex chấp nhận trong phạm vi UI/No-DB tại `docs/reviews/PHASE7_PACKAGE03_CODEX_VERDICT_11.md`. Hãy sửa sản phẩm, kiểm chứng và bàn giao kết quả cụ thể; không chỉ viết thêm kế hoạch hoặc dựng một prototype khác.

Các câu “chưa mở Gói 4” trong hồ sơ cũ mô tả trạng thái trước lệnh giao này. Chỉ Gói 4 được mở; **Gói 5–6, live authenticated integration, Gate và production-readiness chưa được mở**. `gateEligible=false`; live auth/revoke DB15432 vẫn PENDING. Không tự đóng toàn bộ T255/T256.

Gói 3 đã chốt, F04 và các finding đã ghi nhận đều đóng. Không tái sửa AppShell/LoginScene/SceneCoordinator để chiều các probe cũ. Hash nguồn đã chấp nhận:

- `src/components/app-shell.tsx`: `1FDDE7D6F30BD5F4CF40ED8B96A042D121A639104A22E73BBB295B631221823B`.
- `src/components/login-scene.tsx`: `B841D1BBD2FFAB1AA37EFF2B656E7BB73A98106937897CC3A98F2245C3C585C9`.

## 2. Đọc trước khi sửa

Đọc AGENTS.md áp dụng trong workspace và hướng dẫn liên quan trong `node_modules/next/dist/docs/` của Next đang cài; không dựa vào API Next cũ từ trí nhớ. Sau đó đọc:

- `docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV03.md`, mục Gói 4.
- `docs/reviews/PHASE7_BATCH06_PLAN_CODEX_REVIEW_04.md`.
- `docs/reviews/PHASE7_UI_DESIGN_ALIGNMENT_01.md`.
- `docs/reviews/PHASE7_PACKAGE03_CODEX_VERDICT_11.md`.
- `docs/design-explorations/vab-icons/README.md`, `REFINEMENT.md`, `login-centered.html`, `login-refined.html`, `refined-preview.css`.
- Nguồn chat, assistant response, source viewer và các caller/test liên quan trước khi quyết định thay đổi.

Bám bản refined trong phạm vi đã chốt, nhận diện VAB và bộ icon V-Line sẵn có. Prototype là tham chiếu hình thức; dữ liệu, auth và toolbar minh họa trong đó không phải chức năng được phép mang vào production. Không sửa các file prototype. Chỉ dẫn typography mới tại mục 4 dưới đây ưu tiên hơn font/cỡ chữ cũ trong prototype.

## 3. Kết quả giao diện cần đạt

**Cột đọc 760px:** welcome, bốn ô tác vụ, thread và composer chung trục, căn giữa theo phần workspace còn lại sau sidebar; nội dung câu trả lời căn trái. Dùng `--reading-width: 760px`, co theo màn hình nhỏ, padding responsive theo refined. Không căn giữa theo toàn viewport rồi làm lệch với sidebar.

**Trạng thái chưa có tin:** welcome + tác vụ + composer thành một nhóm cân bằng theo chiều dọc. Tiêu đề “Hôm nay bạn cần hỗ trợ gì?”, mô tả ngắn, Assistant V-Line SVG đã duyệt. Với màn hình thấp, ưu tiên truy cập đầy đủ nội dung và cuộn tự nhiên; không ép căn giữa gây cắt nội dung.

**Bốn ô tác vụ:** “Tra cứu quy trình”, “Tóm tắt tài liệu”, “Phân tích tình huống”, “So sánh văn bản”. Dùng `ProcedureIcon`, `SummaryIcon`, `CaseAnalysisIcon`, `CompareIcon` từ bộ V-Line hiện có. Mô tả lần lượt: “Tìm căn cứ cho công việc”, “Nắm nhanh nội dung chính”, “Xác định bước tiếp theo”, “Đối chiếu điểm khác biệt”.

Khi bấm tác vụ, điền câu hỏi mẫu tương ứng và focus textarea; không tự gửi, gọi backend hoặc tạo câu trả lời. Có thể dùng các câu mẫu từ refined: “Tra cứu quy trình xác minh thông tin khách hàng”, “Tôi muốn tóm tắt nội dung một tài liệu”, “Tôi muốn phân tích một tình huống nghiệp vụ”, “Tôi muốn so sánh hai văn bản”.

**Khi có tin nhắn:** thread cuộn độc lập, composer nằm đáy workspace. Tin dài, URL dài, nguồn, trạng thái và file đính kèm không làm tràn ngang. Theo dõi tin mới hợp lý; không liên tục kéo người đang đọc phía trên xuống đáy. Tôn trọng reduced motion cả với cuộn.

**Composer:** trạng thái rỗng cao khoảng 102px theo refined, border-radius 14px, padding 10px 14px; textarea một hàng có min-height 36px, tự tăng chiều cao khi nhập nhiều dòng. Đây là kích thước mặc định, không phải giới hạn cứng làm cắt nội dung/đính kèm/lỗi. Nút gửi tròn 40px với ArrowUp. Bỏ tagline thừa và mũi tên chéo trang trí; giữ các điều khiển gửi, đính kèm và dừng thực sự hoạt động.

Giữ Enter gửi, Shift+Enter xuống dòng, chặn gửi khi IME đang composing, không gửi trống/gửi lặp khi busy. Auto-grow phải thu lại đúng sau gửi/reset. Không bật “Nghiên cứu sâu” hoặc chức năng chưa khả dụng chỉ để giống prototype.

## 4. Typography người dùng đã chọn

**Nội dung chat: Be Vietnam Pro, 16px, font-weight 400, line-height 1.6 (25.6px).** Áp dụng nhất quán cho nội dung tin nhắn và nội dung nhập composer; nội dung đọc ở source drawer cũng theo hệ chữ này. Tiêu đề, nút, nhãn và metadata có cấp độ riêng phù hợp refined, không ép mọi phần tử thành 16px.

Giới hạn thay đổi font vào vùng chat/source viewer; không tự đổi toàn bộ login/admin hoặc vẽ lại wordmark VAB bằng font mới. Font-stack cũ chưa chứng minh font thực tế đã được tải.

Được phép bổ sung font asset tự host và giấy phép vào `public/fonts/be-vietnam-pro/`, khai báo `@font-face` có phạm vi sử dụng phù hợp. Lấy từ nguồn chính thức, ghi URL nguồn, license và SHA-256; tham chiếu dự án `https://github.com/bettergui/BeVietnamPro`. Chỉ thêm weight cần dùng. Không cài package/system font, không gọi CDN font lúc runtime, không nới CSP. Nếu không lấy được asset, báo rõ phần thiếu, không tuyên bố fallback là Be Vietnam Pro.

Kiểm chứng tài nguyên font tải thành công, FontFace đã load và chuỗi tiếng Việt có dấu hiển thị đúng; computed `font-family` một mình chưa đủ. Đo cỡ chữ, weight và line-height thực tế.

## 5. Motion và source drawer

Ô tác vụ xuất hiện stagger **40ms**; hover nhấc **3px**, icon dịch **2px**, có press feedback nhẹ. Không phát lại animation khi mỗi chunk chat đến hoặc mỗi render. Dùng cơ chế motion đang có, không thêm thư viện.

Drawer nguồn mở từ phải trong **320ms**, đồng bộ màu/radius/spacing refined. Hai tab **“Trích đoạn” / “Thông tin tài liệu”**, underline trượt theo tab. Giữ ngữ cảnh xung quanh trong tab trích đoạn; giữ metadata, phiên bản, cảnh báo lịch sử và tải tài liệu khi thực sự có quyền/dữ liệu.

Drawer có tên truy cập được và semantics dialog phù hợp, focus containment, thao tác tab bằng bàn phím, Escape đóng lớp đang hoạt động, trả focus về citation chip đã mở nó khi còn tồn tại; có fallback hợp lý nếu trigger đã unmount. Loading/error cũng phải đóng và dùng bàn phím được. Dọn scroll lock, listeners và animation khi đóng/unmount, không tạo focus trap cạnh tranh.

Dùng cả lựa chọn giảm chuyển động trong Settings và `prefers-reduced-motion` theo hook hiện có. Khi giảm chuyển động: bỏ translation/stagger/thời gian chờ, drawer và underline đổi ngay; chỉ phản hồi màu nhẹ. Bật reduced motion giữa animation phải kết thúc ổn định, không để phần tử vô hình hoặc mắc trạng thái.

SourceViewer đang dùng chung với CaseWorkspace/KnowledgeWorkspace: bảo đảm tương thích các caller. Không mở rộng thành redesign hai workspace đó. Không bịa ngày hiệu lực, phòng ban hay “Trang 1” khi API thiếu; bỏ trường hoặc ghi “Chưa có thông tin”. Giữ nguyên cảnh báo nguồn lịch sử và phản hồi không được truy cập. Chuyển nguồn A→B nhanh hoặc đóng lúc đang fetch không được hiện dữ liệu cũ hay cập nhật muộn.

## 6. Phạm vi sửa và hợp đồng phải giữ

Nguồn chính: `src/components/chat-workspace.tsx`, `src/components/assistant-response.tsx`, `src/components/source-viewer.tsx`, CSS chat/source viewer có scope trong `src/app/globals.css`, font asset/license, helper nhỏ và test cần thiết. Chỉ sửa caller khác tối thiểu nếu phải truyền prop để giữ tương thích; giải thích rõ trong report. Ưu tiên không đụng root layout; không reset token/font toàn ứng dụng.

Giữ các hành vi hiện hữu: chọn/tạo hội thoại, URL conversation, sự kiện `app:open-conversation`/`app:new-conversation`, upload và giới hạn tệp, stop/abort, lỗi, copy, feedback, tạo hồ sơ từ tin nhắn và điều hướng thực. Giữ phân biệt CHAT/GROUNDED, STRONG/PARTIAL/INSUFFICIENT, cảnh báo và nguồn có thật; không biến trả lời thiếu căn cứ thành đã xác thực.

Transport hiện tại là **NDJSON qua ReadableStream**, không phải SSE. Giữ payload `/api/chat` với `conversationId`, `query`, `attachmentIds`, các event `state`/`complete`/`error`, AbortController và hợp đồng conversation/attachment/feedback/case/source API. Không thay backend để phục vụ UI. Không thay API guards, auth/session/native form, sanitizer returnTo, schema/migrations, CSP nonce/prepaint theme hoặc quyền xem nguồn.

Không sửa AppShell, sidebar, LoginScene, LoginForm, SceneCoordinator, AccountMenu/Settings đã chốt. Nếu phát hiện xung đột thật ngoài phạm vi, ghi nhận với bằng chứng và tiếp tục phần độc lập; không tự mở lại Gói 3.

Giữ light/dark/system theo cơ chế hiện tại, ưu tiên token có sẵn; tránh hardcode nền trắng/chữ tối ở message hoặc drawer. Kiểm tra tương phản chữ thường tối thiểu 4.5:1 và focus rõ; kết quả chat không đại diện cho toàn bộ route khác.

## 7. Kiểm chứng có mục tiêu

Trước khi chạy, khai báo danh sách case và tổ hợp viewport/theme sẽ chạy, expected identities và giới hạn kết luận. Dùng test/component thật trong isolated root, fixture chỉ ở harness; dữ liệu mẫu phải được nhận diện là fixture. Không tạo route bypass auth, nhánh production nhận diện probe, `window.__pair`, env bypass, monkeypatch Node/fs/prototype hoặc giữ DOM nhạy cảm sau chuyển scene.

Tối thiểu kiểm chứng các nhóm sau, bằng assertions phù hợp thay vì chỉ chụp ảnh:

1. Empty/chat layout tại 1440×900, 1024×768, 390×844; thêm sanity 320px và màn hình thấp. Đo bounding rect chung trục, max-width 760px khi đủ chỗ, composer đáy và vùng thread cuộn đúng; không tràn ngang/cắt thao tác.
2. Font thực sự tải; nội dung tiếng Việt 16px/400/25.6px; gửi 40px, composer rỗng khoảng 102px và tăng chiều cao đúng khi có nội dung/file/lỗi.
3. Bốn tác vụ đúng nhãn/icon; click chỉ điền + focus, không POST; motion đúng 40ms/3px/2px bằng quan sát timeline/pose thực.
4. Composer Enter/Shift+Enter/IME, trạng thái rỗng/busy, multiline/reset, đính kèm; một thao tác chỉ tạo một lần gửi. Fixture stream dùng đúng NDJSON, kiểm tra state/complete/error và stop/abort.
5. Tin dài, nguồn/cảnh báo, CHAT và INSUFFICIENT vẫn trung thực; feedback/copy/tạo hồ sơ còn nối đúng hợp đồng hiện hữu.
6. Drawer hai tab, underline, thời gian/pose 320ms; keyboard/focus/Escape/restore; loading/unavailable/historical/missing metadata, đổi nguồn nhanh và đóng khi fetch.
7. OS reduced motion, Settings reduced motion và đổi giữa animation; không stagger/chuyển vị/chờ thừa, không smooth-scroll trái tùy chọn.
8. Light/dark/system cho chat và drawer, desktop/mobile; không vô tình đổi giao diện Gói 3 qua CSS dùng chung.

Chạy lint/typecheck theo cấu hình repo và test unit/component liên quan, bao gồm regression AssistantResponse/AssistantFeedback nếu bị tác động. Thêm test có ý nghĩa cho hành vi/race thay đổi, không viết test chỉ lặp lại CSS literal. Nếu CSS dùng chung/caller nguồn bị tác động, bổ sung smoke đúng rủi ro.

Chỉ dùng **No-DB**, không đọc/load `.env` thật hoặc credentials, không nối DB5432/15432/cloud, không init/reseed/migrate. Dùng harness cục bộ với fixture network đúng API contract và real components. Browser chạy tuần tự, batch nhỏ, tiến trình/cổng riêng có ownership và teardown, tránh chạy lại một full suite lớn chỉ để tìm lượt xanh.

Giữ nguyên raw FAIL/infra logs. Ghi actual exit code, expected/actual/missing identities, console/page/CSP errors, source/config/test hashes và ownership/teardown/port-free audit. Nếu Target crashed hoặc mất manifest, ghi lượt chưa hoàn tất, không suy `audit.clean=true`; có thể chạy case thu hẹp riêng với ID mới và báo riêng. Không nới timeout/retries, thêm skip, đổi scheduler hay sửa tiêu chí để che lỗi.

Không chạy canonical R08, cập nhật golden images/baselines hoặc sửa historical tests của Gói 3. Verdict11 ghi raw unit 89PASS/1 legacy timingFAIL, mapped motion 2/2PASS; không gọi raw 90/90, không tính trùng mapping. Những giới hạn tái lập browser trong Verdict11 vẫn giữ nguyên, không tuyên bố đã kiểm lại toàn bộ Gói 3.

## 8. Bảo toàn workspace và bàn giao

Workspace có thể đang dirty. Chụp inventory/before bytes của các file liên quan trước khi sửa, không lấy HEAD giả làm before; loại `.env`/credentials khỏi cả đọc và hash. Giữ nguyên công việc người khác. Không commit/push/reset/clean/stash, cài dependencies, đổi system settings, dùng subagent hoặc dừng tiến trình không owned.

Không sửa hồ sơ review/evidence cũ, prototype, canonical test/baseline, `docs/CURRENT_STATE.md`, backlog/Gate, schema/migrations hoặc tài liệu frozen đã liệt kê ở hồ sơ Gói 3. Lưu preservation audit cho phạm vi bảo toàn; không quét nội dung bí mật. Đối chiếu hash AppShell/LoginScene ở mục 1 sau khi hoàn tất.

Tạo mới, không ghi đè thư mục/file đã có:

- `docs/reviews/PHASE7_PACKAGE04_GEMINI_IMPLEMENTATION_REPORT_01.md`.
- `work/phase7/package04-gemini-impl01/` cho harness, before snapshots và raw logs.
- `docs/reviews/evidence/phase7-package04-gemini-impl01/` cho screenshot, measurements, manifest, preservation/ownership audit và SHA-256 index.

Nếu tên đã tồn tại, dùng hậu tố mới và ghi đường dẫn thực. Index liên kết source cuối, font/license, scripts/tests/config và evidence thực; không tự tham chiếu hash vòng lặp. Screenshot cần thể hiện empty/thread/drawer ở light/dark và mobile; số liệu motion/font/layout đi cùng đúng run/source, không lấy số từ lượt khác.

Report nêu: file thay đổi và mục đích; đối chiếu từng yêu cầu Gói 4; before/after hữu ích; hành vi/API được giữ; kết quả kiểm chứng chính xác và giới hạn; nguồn/license font; đường dẫn evidence và hash; phần còn thiếu hoặc finding thật. Phân biệt triển khai xong, đã kiểm chứng No-DB và phần chưa có authenticated integration. Không công bố Gate-ready/production-ready.

**Hoàn tất code, kiểm chứng và Report01 rồi dừng để Codex review Gói 4. Không tự mở Gói 5–6.**
