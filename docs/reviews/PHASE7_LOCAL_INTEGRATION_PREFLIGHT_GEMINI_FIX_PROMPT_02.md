# Prompt Gemini — Preflight tích hợp local / Fix02 (chỉ sửa hồ sơ)

Tiếp tục tại `D:\VAB AI`, giữ nguyên checkout/dirty tree. Đọc AGENTS.md, [Verdict02](PHASE7_LOCAL_INTEGRATION_PREFLIGHT_CODEX_VERDICT_02.md), Plan02 và `work/phase7/local-integration-preflight-codex-review02/review-audit.json`. Hoàn thành bản sửa có thể review, không chỉ xác nhận đã nhận yêu cầu.

**Phạm vi lượt này: read-only source + tạo hồ sơ Plan03. Chưa viết integration adapter/guards, chưa chạy runbook.** PFI-01/02/03 còn OPEN/PARTIAL; PFI-04 CLOSED. Giữ nguyên mọi checkpoint UI/No-DB đã CLOSED. Không cần tìm thêm hạng mục ngoài các điểm sau.

## 1. Khép kín PFI-01: paths, entrypoint, Windows lifecycle

- Chốt absolute runRoot/appRoot/storage/log/report paths theo current runId. Cùng một absolute OBJECT_STORAGE_LOCAL_ROOT cho seed, server và verifier bất kể cwd. Minh họa resolve từ seed cwd và app cwd cho cùng kết quả bằng phân tích đường dẫn thuần, không tạo appRoot/junction.
- Thay regex prefix bằng hợp đồng normalize/resolve + equality/containment đúng current runRoot/storage; xét junction/realpath trước thao tác ghi/dọn. Minh họa từ chối traversal và another-run. Không recursive delete/move thực tế.
- Recipe appRoot phải có server entrypoint và mọi imports/config cần thiết. Chốt cách map/copy entrypoint hoặc proposed launcher với explicit app dir; không dùng cwd repo để né lỗi thiếu scripts. Nêu file nào writable ở runRoot và tránh để config dùng chung bị công cụ ghi ngược vào repo. Đánh dấu mọi phần chưa có là IMPLEMENTATION_REQUIRED.
- Trên Windows, không gọi ChildProcess.kill(SIGTERM) là graceful. Thiết kế channel shutdown thực, có thể fork IPC với explicit clean env, gửi message được server hỗ trợ, chờ exit có deadline rồi force-kill chỉ owned child khi cần. Existing server không có shutdown ack riêng thì không bịa ack đã có; exit/close có thể là completion signal. Không mở helper/server để thử trong lượt này.
- Env contract tách app variables với các biến runtime Windows tối thiểu cần thiết nếu có; không kế thừa toàn process.env, không nạp env thật. Gắn adapter/guards/ownership/output prerequisites vào mọi step có thể connect/write/run, kể cả cleanup; chưa triển khai thì không READY chỉ vì bước trước hoàn thành.

## 2. Khép kín PFI-02: schema/commands/profile cụ thể

- Đồng bộ backfill output `{ready, skipped, failed}`; bỏ `processed`. Viết acceptance cho fresh seed và rerun đúng source eligible chunks/provider/model/dimension/status; không tự suy tất cả PENDING chunks sẽ READY. Verifier/SQL bổ sung nếu chưa có phải ghi PROPOSED_NOT_IMPLEMENTED và chưa chạy.
- Dùng đúng JSON keys của check-database.mjs (đã liệt kê trong audit/Verdict02); bỏ chunksTableExists/versionsTableExists khỏi output hiện hữu trong prose, diagram, inventory và manifest. Bổ sung probe mới nếu thật sự cần thì tách rõ proposal, không gán cho script cũ.
- Đọc package.json và dependency imports để mô tả lệnh Node/local tsx + boundary/shim cần thiết. Không copy --env-file*; không npx auto-download; không import source/test/script để kiểm lệnh. Lệnh mới vẫn PROPOSED/NOT EXECUTED, chưa được gọi safe-ready khi adapter thiếu.
- **Chốt profile chạy đầu tiên: DB-backed, ENABLE_DEMO_AUTH=false, base seeded employee/admin có passwordHash.** Bind cùng profile rõ trong env/steps/data requirements. Đề xuất owned Phase7 admin smoke mới dùng base admin; ghi chưa triển khai, không đổi legacy sysadmin spec. Legacy sysadmin overview BLOCKED/DEFERRED cho đến khi fixture/hash được review. Profile A demo compatibility chỉ giữ làm tham khảo, không dùng login fallback làm proof DB auth/session. Viết assertions/expected DB state đủ cụ thể cho profile đã chọn, không sửa production auth.
- Sửa diễn đạt: authorizeApi có nhánh401 và permission403; origin check riêng ở route. Không gán API/audit coverage đầy đủ cho route/doc smoke chưa có assertions đó.

## 3. Khép kín PFI-03: inherited skip và nghiệm thu đúng selected IDs

- Sửa catalog AST để ghi direct/inherited conditional skip, ít nhất documents.spec.ts:24,78,106. Reviewer01 cũng bỏ sót describe skip; không coi catalog cũ là chân lý. Không import specs hoặc dùng Playwright --list để thay static analysis.
- Với proposed profile/commands, map exact identities, runner env, expected selection/pass/skip counts. Step guard hiện chọn auth:15 + documents:78 thì phải expected selected=2/executed-pass=2/skipped=0; zero-selection, retries/flaky không thành PASS. Case mới chưa viết không có kết quả PASS và không được ghi existing-ready.
- Sửa MAP-05 theo getByTestId("citation") thực trong chat spec và component. Giữ những selector đã đúng. Chỉ điều chỉnh catalog/map/plan; không sửa source, tests, R08 hay baseline.
- Giữ R08 PROVENANCE_NOT_VERIFIED/NOT READY nếu canonical source/manifest vẫn thiếu. Không cần thêm vòng tìm kiếm rộng, cài/chạy để truy R08 hoặc chặn các hạng mục preflight độc lập.
- Giữ Cases/logout, simulator semantic adaptation và API/audit coverage chưa có ở trạng thái đề xuất/hoãn; không mở rộng triển khai trong lượt này.

## 4. Đồng bộ hồ sơ và bàn giao

Tạo mới (nếu đã tồn tại dùng revision kế tiếp, không ghi đè):

- `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_03.md`.
- `work/phase7/local-integration-preflight03/`: corrected catalog/compatibility map/inventory/command manifest; static path/schema/selection consistency evidence; preservation audit.

Giữ hồ sơ gọn, dùng một contract chung cho prose/JSON/diagram thay các lựa chọn mâu thuẫn. Mỗi step có cwd/entrypoint/env, implementation/dependency readiness, exact acceptance, output/ownership và `executed:false`; helper/cleanup chưa tồn tại phải ghi proposed. Không dùng pseudo-command làm rollback có sẵn. Đề xuất bước sau nhỏ nhất là implementation + offline validation của adapter/guards; chưa xin cài Docker hay chạy DB/app.

Đính chính hai câu PFI-04 mà không mở lại finding: mirror exception gồm timestamp và metadata43/47files; R2-03 chỉ motion hook/protocol/DOM settlement harness, browser CSS interpolation chưa chạy. Giữ raw cũ nguyên vẹn.

Trước/sau kiểm SHA-256 source252files, thêm/mất/đổi và artifacts được bảo vệ liên quan. Dẫn audit/snapshot rõ phạm vi; kiểm links và inline references mới, không gọi file-existence check là full semantic verification. Không ghi lại quan sát cũ như vừa đo hiện tại.

Không env/secrets thật, DB5432/15432/cloud/connect, seed/migrate, app/browser integration, build/test suite, Docker/system/dependency install/start/stop, subagent, commit/push/reset/clean/stash/đổi branch/worktree; không sửa src/e2e/config/R08/baseline/CURRENT_STATE/backlog/Gate hoặc evidence cũ. Chỉ chạy helper phân tích thuần filesystem/AST/path/schema trong thư mục mới, không import module có side effects. Hoàn thành Plan03 và bàn giao Codex review; không tự thực thi bước đề xuất.
