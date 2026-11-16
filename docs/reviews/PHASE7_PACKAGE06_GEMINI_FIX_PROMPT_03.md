# Prompt Gemini — Gói 6 lượt 1 / Fix03

Tiếp tục làm tại `D:\VAB AI`, checkout hiện tại/dirty tree, không worktree. Đọc AGENTS.md, guide Next đang cài liên quan, `docs/reviews/PHASE7_PACKAGE06_CODEX_VERDICT_03.md` và prompt Gói6 gốc. Thực hiện sửa hẹp, chạy kiểm chứng cần thiết và bàn giao trong lượt này; không chỉ xác nhận rồi chờ.

P6-03 đã CLOSED cho các guard findings trước. Giữ source sản phẩm252files nguyên bytes; Gói5/VisualFix07/F06 CLOSED. Chỉ sửa harness/fixtures/coverage/demo, không mở vòng realignment hay backend. Không viết lại framework hoặc tăng số ảnh chỉ để gọi hoàn tất.

## 1. Sửa phần P6-01 còn mở

- Đọc Knowledge probe của reviewer03: `knowledge-contract/knowledge-probe.json` và `knowledge-contract.exit.json`. Main runner đang truyền `initialCollections` không tồn tại và thiếu props required của `KnowledgeWorkspace`; bấm Bộ lọc lỗi undefined.map. Dùng đúng `departments`, `historicalAllowed`, `canManageDocuments`, `initialItems`/`initialTotal` theo source, chọn rõ initial/empty/results state. Bổ sung check dataset dự định thực sự hiện và mở Bộ lọc không lỗi. Không sửa component sản phẩm hoặc che lỗi bằng fallback chung.
- Case: dùng `reference`, `owner` và các fields đúng `CaseListItem`; target cụ thể vào nội dung Case, bỏ fallback `main` cho phép thiếu workspace vẫn đạt. Kiểm reference hiển thị đúng.
- Handler simulator hiện đọc `resourceId` nhưng component gửi `documentId`, và trả flat result thay `{result: SimulationResult}`. Xem `fixture-contracts.json` reviewer03: payload thật risk-doc lại nhận PERMIT. Chọn một phương án gọn: bỏ handler chưa dùng, reject submit ngoài scope và giữ demo draft; hoặc fixture đúng schema/envelope và kiểm request/response tại boundary. Không tự coi mock result là engine/policy đã chạy, không cần mở integration.
- Giữ Settings/Audit source pages thật, grounded response/schema và review-doc INTERNAL đã được xác nhận. Validate payload **đang dùng trong main runner** bằng schema/types thực, tránh chỉ kiểm một bộ dữ liệu riêng khác main. Fetch ngoài allowlist vẫn FAIL. Giữ font/CSS source-bound.

## 2. Hoàn thiện P6-02 bằng mapping và ít smoke còn thiếu

Tạo coverage manifest dễ đối chiếu: mỗi row có route/surface/state, source, phương pháp, exact case/assertion/evidence, trạng thái NEW RUN / INHERITED / NOT RUN / N/A và lý do. Bao gồm inventory route gốc, overlays, loading/empty/error/unavailable có thực trong source, focus/nested Escape, theme/reduced-motion. Không nhân toàn bộ states với mọi viewport.

- Kế thừa Documents pending/loading/nested Escape và Fix07 đúng case IDs/source hashes; không gọi chúng là coverage mới cho flow khác. Audit EmptyState và chat/account interactions mới được giữ.
- Lấp khoảng trống đại diện hợp lý, ví dụ SourceViewer unavailable do request bị từ chối và Knowledge busy/error do synthetic request deferred/failure. Chỉ cần số smoke tối thiểu theo risk, ở boundary No-DB; không thêm backend. Nếu state không có trong source ghi N/A; phần chưa chạy ghi NOT RUN và nêu giới hạn, không gọi toàn diện.
- Bộ interaction hiện có14checks **không có delegation test**. Report mới phải liệt kê đúng tên checks từ raw. Với delegation snapshot, bỏ claim focus-trap/close/restore nếu chưa có test tương ứng. Có thể dẫn test cũ đúng flow nếu tồn tại và binding còn hợp lệ; không bắt buộc thêm test để giữ lời dẫn.
- Skip-link: thay child main tự tạo bằng child thường để chỉ có một main#main-content của AppShell. Kiểm link/unique target; hiện chưa kiểm Tab/kích hoạt. Hạ nhãn về markup nếu không chạy thêm keyboard smoke. Không suy hành vi browser từ querySelector.

## 3. Giữ P6-03 CLOSED, sửa đường dẫn/lineage bằng chứng

Reviewer03 đã chạy chính runner Fix02 với subsets: control PASS/exit0; missing-send, duplicate-identities, missing/offscreen composer, empty matrix FAIL/exit1. Có thể kế thừa các outputs này nếu implementation guard nguyên bytes và khai báo rõ subset/source binding; không cần lại5full104seams chỉ để sửa tên log.

Report03 dẫn các tệp `missing-send.exit.json`/`control.exit.json` không tồn tại trong author work. Không lặp claim đó. Lệnh safe-run dùng đúng thứ tự name/script/args để mỗi run có stdout/stderr/actual OS exit riêng, không bị ghi đè vào node.*. Nếu sửa runner, chạy lại các control/negative subsets bị ảnh hưởng và ghi binding với phiên bản mới. Mỗi run dùng output mới. Không biến subset thành full-matrix PASS.

Refresh snapshots/measurements bị ảnh hưởng bởi fixture sửa; nếu muốn công bố full matrix mới, phải chạy đủ declared identities của phiên bản đó. Nếu chỉ incremental, ghi rõ ảnh nào giữ từ run cũ với binding/giới hạn, không trộn thành một fresh run giả. Không thêm normal screenshot không cần thiết.

## 4. Sửa P6-04 ở tài liệu

- Xóa iron-session/SSE còn sót trong Draft03; có thể ghi chung authenticated session/chat integration chưa chạy. Nếu nêu cơ chế, đọc source thật: session token riêng, chat application/x-ndjson. Không đưa giả định hạ tầng vào demo.
- Tách nhân viên An và actor quản trị có quyền thích hợp. Trong simulator, An là subject được kiểm; admin là người vận hành. Khai báo main fixture cũ có EMPLOYEE+ADMIN và không dùng ảnh đó chứng minh persona nhân viên chỉ có EMPLOYEE được vào admin. Không nới guard sản phẩm.
- Giữ `CLEARANCE_INSUFFICIENT` là code thực, nhưng kết quả An/risk-doc chỉ là mong đợi có điều kiện/draft nếu chưa có exact engine scenario. Không ép trace có số bước cố định, không dùng test khác làm evidence.
- Hạ nhãn delegation lifecycle và skip-link Tab theo phạm vi thực đã kiểm; schema validation là data contract. Card action thực điền câu xác minh danh tính; câu FDI là nhập thủ công hoặc question fixture khác, không nhận test card đã kiểm đúng câu đó.
- Giữ hai hành trình gốc: nhân viên login→chat/citation/viewer→Cases/History→logout; quản trị overview→tổ chức/người dùng/chính sách→simulator→delegation. Các bước chưa diễn tập ghi CHỈ SOẠN/CẦN INTEGRATION, điều kiện và fallback rõ. Không cần test thêm mọi bước chỉ để hoàn thiện bản thảo.
- Contrast/motion chỉ dẫn exact evidence có thật hoặc NOT MEASURED/INHERITED; không thêm claim theo tổng số assertions. Dữ liệu nghiệp vụ vẫn synthetic.

## 5. Bàn giao và tiêu chí kết thúc

Tạo mới `docs/reviews/PHASE7_PACKAGE06_GEMINI_VERIFICATION_REPORT_04.md`, `docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_04.md`, work `work/phase7/package06-gemini-fix03/`, evidence `docs/reviews/evidence/phase7-package06-verification04/`; nếu đã có dùng revision tiếp theo. Không sửa/ghi đè Report03/Draft03/raw/reviewer03 hay hồ sơ cũ.

Report đối chiếu P6-01/02/04 còn mở và P6-03 đã đóng; nêu scope thực chạy, exact identities, new/inherited/gaps, actual exits/commands, fixture/source/CSS/runner bindings, preservation và limitations. Kiểm mọi đường dẫn evidence được dẫn tồn tại. Không tự tuyên bố Codex đã nghiệm thu.

Hoàn thành khi fixture props/response đúng source, không còn lỗi Knowledge filter của reviewer, mapping trạng thái có evidence hoặc gap được khai báo trung thực, demo không nhận hành vi ngoài bằng chứng, và outputs tái lập được. Nếu fixture đúng lộ lỗi source, giữ rawFAIL/báo finding và tiếp tục phần độc lập; không tự sửa src hoặc nới assertion.

No-DB, env allowlist/synthetic boundaries. Không đọc env/credentials thật, DB5432/15432/cloud, seed/migrate, npm test rộng, paidAPI, dependency/system install, subagent, commit/push/reset/clean/stash, đổi branch hoặc dừng process không owned. Không sửa CURRENT_STATE/backlog/Gate/prototype/baseline hay mở R08/backend/deployment/giai đoạn mới. Bàn giao Codex review rồi dừng đúng lượt.
