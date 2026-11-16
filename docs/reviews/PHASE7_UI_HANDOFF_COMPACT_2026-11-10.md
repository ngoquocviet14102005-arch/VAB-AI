# Bàn giao compact — VAB AI

Ngày bàn giao: 10/11/2026, Asia/Saigon. Workspace hiện hữu: `D:\VAB AI`, PowerShell, giữ nguyên dirty tree. Người dùng yêu cầu chuyển ngữ cảnh sang chat mới; **chưa giao giai đoạn công việc mới**.

## Trạng thái chốt

**Visual Fix07 đã PASS trong phạm vi UI/No-DB.** Verdict cuối: `D:\VAB AI\docs\reviews\PHASE7_UI_VISUAL_REALIGNMENT_CODEX_VERDICT_08.md` (09/11/2026). R07-01/R07-02 đã CLOSED, không còn finding mở của vòng sửa này. Không tự tạo Fix08, mở lại vòng redesign, DB/backend/Gate hoặc coi người dùng đã chốt cảm nhận trực quan cuối cùng.

F06 của validation/lifecycle adapter ở giai đoạn kỹ thuật trước cũng CLOSED; khác với task visual Fix06. Không tiếp tục các vòng manifest/harness đã kết thúc.

Gemini là bên triển khai và gửi report; Codex thường đọc report, kiểm source/ảnh, chạy kiểm chứng No-DB cần thiết, ghi verdict và chỉ viết prompt sửa khi có finding cụ thể. Trong các lượt review gần đây Codex không sửa app/product.

## Những việc đã làm và được xác nhận

- UI các màn hiện hữu đã realign theo prototype: login, shell/chat, Settings/Source, Knowledge/Cases/History, overview và6admin subpages (organization/users/delegations/policies/restricted-groups/simulator).
- Shared AdminFrame đã dùng chung từ components trong production layout và fixture; một nav/7tabs; giữ permission guard và audit. Không còn request demo hardcode hoặc nút duyệt chết trong overview production; data thiếu dùng summary/link/empty trung thực.
- Login không còn V đen khổng lồ, card432px; dark header đọc được; auth error ref/actual cùng outcome; chat thread chụp completed, source ready từ citation.
- Composer hiện trong320×568, desktop empty cân cùng welcome/cards; welcome đã thẳng mép trái expanded/collapsed.
- Simulator hiển thị trace `SimulationResult.steps` thật; không tự suy diễn4bước PASS. Verdict gắn đúng response snapshot, invalidate khi đổi user/doc. Pending được reset khi invalidate; request cũ không ghi đè result/error/pending của request mới.
- Case detail nhận focus/trap/Escape/restore; SourceViewer thật lồng trên Case: Escape1 đóng source, trả focus citation; Escape2 đóng Case, trả focus card. Copy demo trong renderer production đã thay; parent org dùng lookup tên/unknown, không khẳng định không nhân sự khi chỉ thiếu data.

## Bằng chứng mới nhất

- Author: `D:\VAB AI\docs\reviews\PHASE7_UI_VISUAL_REALIGNMENT_REPORT_08.md`.
- Author work: `D:\VAB AI\work\phase7\ui-visual-realignment-fix07\`.
- Ảnh: `D:\VAB AI\docs\reviews\evidence\phase7-ui-visual-realignment-fix07\` (44PNG/22pair; tên `act-*.png` và `ref-*.png`, dùng visual-pairs-manifest.json để tra).
- Run cuối: `ui-visual-fix07-2026-11-09T04-17-00-878Z`, port13040, author summary exit0/auditClean true.
- Reviewer: `D:\VAB AI\work\phase7\ui-visual-realignment-codex-review08\`.
- Reviewer đã inspect/copy và chạy fresh author interaction matrix trong `author-matrix\`, rồi thêm assertions độc lập ở `validate-interactions.mjs`: **8kịch bản/27assertions PASS**, output `interaction-validation.json`.
- Coverage gồm group DENY/trace, stale verdict, đổi user/doc khi pending, A/B trả lệch thứ tự, old rejection và real nested SourceViewer focus/Escape. JSDOM, synthetic fetch allowlist, motion reduced=true; không phải authenticated browser/DB integration.
- `check-handoff.mjs/handoff-check.json`:252source,246khớp isolated run cuối,6khác là API mocks cách ly;44PNG/46checksum entries khớp;5reference baseline không đổi. So Fix06 chỉ3file sản phẩm đổi: globals.css, permission-simulator-view.tsx, chat-workspace.tsx.
-22visual cases và109unit tests/typecheck xanh là kết quả author bàn giao; reviewer không tái chạy toàn bộ browser/lifecycle/109tests trong review cuối. Không nâng phạm vi kiểm chứng thành DB/Gate-ready.

Không chạy helper ngay trong thư mục author/reviewer cũ nếu nó ghi output; copy sang thư mục mới khi cần. Giữ raw/report/checkpoints cũ. Các số liệu trên là checkpoint09/11, không tự coi source hiện tại bất biến nếu có công việc mới sau đó.

## Thiết kế và quyết định người dùng

Nguồn thiết kế: chat “Định hướng cải thiện UI/UX”, ID `01a18010-0fe6-79a1-bdfe-e80ebad63bba`. Chuẩn trong `D:\VAB AI\docs\design-explorations\vab-icons\`: login-refined.html, login-centered.html, chat-preview.css/js, refined-preview.css, admin-preview.css/js, REFINEMENT.

- V-Line VietABank, light/dark/system; login centered; chuyển login/logout600ms hai chiều, giữ cancellation/reduced-motion contracts.
- Sidebar244px/78px; reading column760px; send/stop40px bo10px, không tròn; task icon V-Line trực tiếp, flat cards, hover lift3px/icon shift2px, stagger40ms.
- Settings400px, Source440px desktop; composer khoảng102px trong trạng thái bình thường.
- **Chỉ chat reading/composer: Be Vietnam Pro16px/400/line-height1.6**, self-hosted. Không đổi font toàn app vì ngoại lệ này.
- Đã yêu cầu bỏ tagline thừa và mũi tên trang trí/nút login. Không thêm lại chỉ vì ảnh prototype cũ còn có.
- Giữ chức năng thật, quyền, native forms, API/NDJSON/schema/CSP/nonce/sanitizer/auth/session; adaptation cần trung thực, không bê demo engine/data vào production hoặc xóa capability để ép pixelmatch.

## Giới hạn làm việc còn hiệu lực

- Đọc AGENTS.md và guide Next **đang cài** ở node_modules/next/dist/docs trước sửa code liên quan; Next16.3.6 có thay đổi so với kiến thức cũ.
- No-DB: isolated appRoot/env allowlist, không env/credential thật, DB5432/15432/cloud/seed/migrate. Không `npm test` rộng vì script tự nạp.env/.env.local; dùng suite chọn lọc an toàn khi cần.
- Không dependency/system install, subagent, commit/push/reset/clean/stash, sửa CURRENT_STATE/backlog/Gate hay dừng process không owned nếu chưa có yêu cầu mới cho phép. User không muốn hỏi xác nhận lặp lại; hành động trong scope đã giao, chỉ hỏi khi thật thiếu thông tin/ủy quyền.
- Không tạo worktree/chat phụ mới ngoài yêu cầu; giữ checkout hiện tại. Không dùng số test PASS/hash làm thay visual acceptance.

## Bắt đầu chat mới

Đọc file bàn giao này và Verdict08, xác nhận đã tiếp nhận checkpoint rồi chờ yêu cầu tiếp theo của người dùng. Không tự chọn giai đoạn mới hoặc mở lại các finding CLOSED. Nếu người dùng gửi report/bug mới, kiểm đúng scope mới từ source và evidence hiện tại, giữ nguyên kết quả đã đạt.
