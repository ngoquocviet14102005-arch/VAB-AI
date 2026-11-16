# Prompt Gemini — Gói 6 lượt 1 / Fix01: Fixture đúng, coverage rõ và demo có evidence

Tiếp tục tại `D:\VAB AI`, giữ checkout/dirty tree, không worktree. Đọc AGENTS.md, `PHASE7_PACKAGE06_CODEX_VERDICT_01.md`, prompt Gói6 gốc và guide Next đang cài liên quan. Thực hiện sửa harness/fixtures/tài liệu và bàn giao trong lượt này.

**Không sửa src/sản phẩm.** Gói5(P5-01/02/03), VisualFix07(R07-01/02) vàF06 giữ CLOSED. Các finding dưới đây là của hồ sơ QA Gói6, không phải yêu cầu realignment mới.

## 1. P6-01 — Render đúng trạng thái/component/asset

- ChatWorkspace không nhận initialMessages/user. Tạo thread thật qua API/searchParams/events được component hỗ trợ, dùng mock endpoint allowlist có payload đúng schema và chờ state-ready. Kiểm có user message, assistant response hoàn tất, citation và hành động mở SourceViewer; không sửa component để thêm test-only props.
- Load SourceViewer thật, không trảnull. Cung cấp đúng dữ liệu synthetic cho SourceViewer, Knowledge, Case, History, Documents và các admin forms. Dùng types/contracts thật để tránh IN_PROGRESS/snippet hoặc props thiếu bị transpile-only bỏ qua.
- Bỏ catch-all fetch success{}. Mỗi boundary có allowlist endpoint/method/body/schema và fail khi request ngoài dự kiến; tuyệt đối không gọi DB/provider thật.
- Chụp sau state-ready, font-ready và animation settle theo contract. Phục vụ font/assets self-hosted trong môi trường local/fixture, chặn network ngoài phạm vi. Kiểm Be Vietnam Pro thực load cho chat reading/composer, không đổi font toàn app.
- Không stub theme luônlight hoặc dùng motion no-op rồi tuyên bố đã kiểm theme controls/chuyển cảnh. Reuse provider/harness thực; nếu phương pháp snapshot không chạy behavior đó, ghi giới hạn và map evidence kế thừa đúng nguồn.
- Có thể dùng JSDOM tương tác thật rồi đo snapshot markup bằng Chromium cho geometry; tách hai phương pháp. Khi cần browser tương tác, reuse isolated Next fixture/harness đã có với env allowlist, No-DB và process ownership. Không coi static HTML không hydrate là browser flow đã thao tác.

## 2. P6-02 — Coverage manifest đúng inventory và gaps

Inventory cũ là16trang +shell, gồm settings/audit; không đổi nghĩa thành15views+2drawers để gọi100%. Map route/surface/state/viewport/theme/method và evidence cụ thể; cần NOT RUN/N/A/kế thừa rõ ràng.

Ma trận75records cũ là chọn lọc hợp lệ về số lượng(6×4×2+9×3), không bắt buộc đổi thành120. Chọn matrix có chủ đích và khai báo exact identities trước chạy. Bổ sung những khoảng trống trong scope gốc:

- Thread/citation thật; SourceViewer mở; Documents intake/detail mở trong shell; Settings/account surfaces và mapping settings/audit/skip-link của inventory.
- Loading/empty/error/unavailable đại diện cho flow có rủi ro; không cần mọi tổ hợp ở mọi màn hình.
- Accessible names, focus entry/trap/restore, Escape/nested Escape và smoke motion/reduced-motion: ghi rõ cái nào mới chạy, cái nào kế thừa từ source/verdictevidence không đổi. Không cộng duplicate assertions.

Không gắn PASS cho state chưa mount hoặc chỉ có test của flow khác. Nếu chưa chạy được coverage bắt buộc, báo gap thay vì khẳng định tổng thể100%.

## 3. P6-03 — Chống false PASS trong chính runner

Đọc/copy các counterexample ở `work/phase7/package06-codex-review01/` sang thư mục mới, không ghi output vào reviewer cũ:

- missing-composer: textarea biến mất vẫnPASS/exit0.
- offscreen-composer: textarea top2000px trong viewport568px vẫnPASS/exit0.
- empty-matrix:0measurements/0screenshots vẫnPASS/exit0.

Giữ geometry/aggregate implementation chung, chỉ inject fixture/input để kiểm guards. Bổ sung:

- Manifest expected identities/counts trước run, phát hiện missing/duplicate/partial/skipped; subset run phải được định danh, không gọi thành fullPASS.
- Required targets theo từng state, với tên/role/content phù hợp: thread/messages/citation, composer/send, dialog/table… Missing expected target làFAIL; N/A chỉ khi state không yêu cầu.
- Composer/send phải trong vùng nhìn, không bị che/cắt và có khả năng sử dụng đúng state, không chỉ width>0. Send disabled khi input rỗng có thể đúng; cần test nonempty để chứng minh send dùng được.
- Dialog fit/missing, table internal scroll khi được yêu cầu, page overflow, pageerror/console errors và cleanup đều tham gia verdict/actual exit. Reuse collectors/guards đã được Gói5 nghiệm thu.
- Fail/partial/invalid phải có rawFAIL/nonzero; control đủ identities/witnesses mớiPASS/exit0. Mỗi run output mới, logs/actual exits, source/fixture/script/CSS/font bindings và preservation audit. Không ghi đè các runFAIL trước hoặc viết chương trình exit riêng thay cho kiểm runner chính.

## 4. P6-04 — Demo theo capability và evidence thực

- Mỗi bước tách “ảnh đã render/đo”, “thao tác thực đã kiểm”, “chỉ soạn”, “cần authenticated integration”; gắn exact case/evidence id. Không lấy ảnh empty chat hoặc SourceViewer từ Case làm chứng cứ flow chat→citation→source.
- Hai persona đọc tài liệu và bịDENY phải có synthetic principal/policy nhất quán. Không cho cùng employeeINTERNAL đọc tài liệuRESTRICTED rồi giải thíchDENY vì thiếu clearance; không dùng ADMIN để bỏ quyền đọc.
- Simulator phải bấm “Kiểm tra truy cập”; đổi selection xóa verdict và cần submit lại. Expected result/trace dựa response snapshot fixture thật, không tự viết số bước/lý do.
- Login/logout, lưu history sau chat, approval/mutation chỉ được gọi đã diễn tập khi có test đúng flow; nếu chưa chạy thì giữ draft/integration label.
- Dữ liệu/câu hỏi/câu trả lời là synthetic, không khẳng định quy định ngân hàng thật. Bỏ giả định IronSession/MinIO/SSE không được source chứng minh; dùng thuật ngữ tích hợp chung hoặc source contract thực.

## 5. Bàn giao và giới hạn

Tạo report mới `docs/reviews/PHASE7_PACKAGE06_GEMINI_VERIFICATION_REPORT_02.md`, demo mới `docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_02.md`, work/evidence riêng; nếu tên đã có dùng số tiếp theo. Giữ Report01/Draft01/raw cũ.

Report đối chiếu từng P6-01/02/03/04, actual coverage, exact identities, results/exits và limitations. Source sản phẩm252files cần nguyên bytes trước/sau; giữ các verdict/baseline cũ. Không cần rerun các bộ đã CLOSED chỉ để tăng số tests; kiểm source binding và reuse evidence đúng cách.

Nếu fixture đúng làm lộ lỗi sản phẩm, giữ rawFAIL và gửi finding expected/actual/repro/source/ảnh cho Codex; không tự sửa app, nới assertion hoặc xóa capability.

Ranh giới: No-DB, env allowlist/synthetic boundaries, không đọc env/credential thật, DB5432/15432/cloud, seed/migrate, npm test rộng, paidAPI, dependency/system install, subagent, commit/push/reset/clean/stash hoặc dừng process không owned. Không sửa CURRENT_STATE/backlog/Gate/prototype/baseline, không mở R08/backend/deployment/giai đoạn mới.
