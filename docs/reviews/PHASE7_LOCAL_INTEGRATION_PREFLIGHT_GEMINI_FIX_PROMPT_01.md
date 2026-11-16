# Prompt Gemini — Preflight tích hợp local / Fix01 (chỉ đọc + sửa phương án)

Tiếp tục tại `D:\VAB AI`, checkout/dirty tree hiện tại, không worktree. Đọc AGENTS.md, Next guides đang cài khi liên quan, `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_CODEX_VERDICT_01.md` và prompt preflight gốc. Hoàn thành bản phương án sửa có thể review; không chỉ liệt kê câu hỏi rồi chờ.

**Chưa được chạy integration/cài đặt.** Chỉ đọc source/config/docs không chứa secrets, kiểm metadata an toàn và ghi hồ sơ mới. Các checkpoint UI/No-DB đã CLOSED vẫn giữ; không sửa252src, tests/R08/config/baseline hoặc canonical state/Gate. Không đọc env thật, start/connect DB/app, seed/migrate, test/build, Docker install/start/stop hay live AI.

## 1. PFI-01: phương án cách ly và lifecycle thực

- Thay “đặt vài env trong shell hiện có ⇒ sanitized” bằng thiết kế explicit env allowlist cho child processes. Next tự nạp .env* ở appRoot: phải thiết kế isolated appRoot không có env/private/git, workdir/config/root/storage xác định, không chạy Next prepare tại repo thật rồi gọi No-env isolation.
- Đọc OBJECT_STORAGE_LOCAL_ROOT và đường ghi file trong base seed; map storage/assets/data vào run-owned root. Nêu rõ root/file nào được copy, file nào bị loại, source bindings.
- Trước mọi command có thể kết nối/ghi: đề xuất guards DSN host+port+DB/user, APP_URL, storage root, run identity và refusal nếu ngoài scope. Nếu guard/launcher chưa có thì ghi IMPLEMENTATION_REQUIRED, không giả vờ command đã safe-ready. Chỉ thiết kế, chưa viết/chạy integration adapter.
- Container/PID/data paths có run ID, labels/IDs/owner journal. Startup thất bại trước ownership phải không cleanup tài nguyên cùng tên của người khác. Không stop/rm theo static name hoặc Stop-Process không identity. Kế hoạch Windows background helper phải có Hidden, output redirection và owned PID nếu dùng Start-Process; hoặc child launcher explicit env. Không đợi IPC từ tiến trình được mở theo cách không có IPC.
- Readiness, timeout, graceful shutdown/escalation và cleanup failure phải có tín hiệu cụ thể. Output JSON/trace/stdout/stderr/actual exits được route bằng config/flags hoặc proposed launcher rõ, không chỉ hứa report sẽ ở work/.
- Bỏ option tác động cluster host5432 khỏi packet xin phép dedicated synthetic15432. Ghi OUT OF SCOPE; không đề nghị cài vector vào host PG như điều kiện mặc định để tiếp tục.

## 2. PFI-02: bootstrap/data/auth theo source

- Tạo dependency chain từ drizzle journal → base seed → Phase5B seed nếu dùng org/policies/sysadmin → embedding readiness/backfill fake nếu cần cho grounded chat. Đọc scripts thật, không chạy; chỉ rõ IDs/tables/provider/model/status cần kiểm và bước nào chưa có.
- check-database output là vectorAvailable/vectorInstalled/...; exit0 không đồng nghĩa các flags đều true. Tách pre-migration extension availability, post-migration schema/installed extension, post-seed/vector readiness và exact predicates. Không gọi9migration files là9tables.
- ENABLE_DEMO_AUTH=true có fallback khi DB lỗi, kể cả DATABASE_URL đã đặt. Mô tả đúng hai auth profiles: demo compatibility và DB-backed credentials/session. Chọn phạm vi đủ kiểm DB-backed hoặc nêu assertions bổ sung ngăn false integration PASS; login alone không đủ. Không sửa production fallback/guards trong lượt này.
- Nếu chọn DB-backed password profile, map user/passwordHash/roles thực. Phase5B sysadmin không được seed passwordHash; không chỉ tắt demo rồi nhận sysadmin ready. Có thể đề xuất account/fixture/seed bổ sung hoặc chọn base seeded admin cho smoke Phase7 mới, nhưng đánh dấu phần bổ sung chưa triển khai và chưa được phép.
- API denial cần đúng branch: authorizeApi permission403 trả error text, không code PERMISSION_DENIED như Plan01. Phân biệt401, role403 và origin403; expected audit/DB assertion bám source, không bịa event names. Giữ simulator steps theo response/data thực, không cố định10bước.

## 3. PFI-03: inventory hiện tại khác R08 canonical và khác full journey

Đọc `work/phase7/local-integration-preflight-codex-review01/review-audit.json` (AST parse, không phải kết quả test):34current tests,9persona mismatches, grep hành trình3 chỉ1test. Sửa parser/persona bằng token/literal exact hoặc AST; không substring admin@ trước sysadmin@ và không dùng look-ahead tràn sang test khác. Sửa catalog JSON/plan đồng bộ.

- Tìm đúng runner+manifest+accepted IDs/source hash R08 nếu có trong tài liệu/workspace. Nếu outputs/canonical source chưa có, ghi R08_PROVENANCE_NOT_VERIFIED / NOT READY cùng paths đã tìm, không bịa entrypoint hoặc dùng run-e2e.mjs/run-full-suite.mjs thay R08.
-34current test count không phải proof34canonical IDs. Phân biệt execution profile Phase7 smoke/functional subset được đề xuất mới với R08 regression legacy. Missing R08 không chặn các phần preflight độc lập; hoãn riêng giai đoạn R08 thay vì yêu cầu cài/chạy để tìm.
- Lập exact mapping command→selected identities→assertions→journey steps; Step06 chat.spec không có Cases/logout; Step08 grep chỉ chọn employee cannot open the admin area. Đánh dấu coverage chưa có và proposed smoke additions ở lượt được cho phép sau, không viết/chạy tests bây giờ.
- Static compatibility map tối thiểu cho critical selectors/expectations. Ví dụ simulator spec còn “Chạy mô phỏng”/10steps, source dùng “Kiểm tra truy cập”/steps thực. Login aria-label “Đăng nhập an toàn” vẫn có, không gán mọi selector cũ là hỏng. Không sửa e2e/R08 hoặc bỏ assertion chỉ để xanh; phân biệt selector adaptation với semantic contract change cần review.
- Nêu skip/retry/zero-selection policy và result counts theo IDs. Không tuyên bố PASS cho skipped DB cases. Giữ legacy visual baseline/threshold/skip nguyên vẹn; nếu đề xuất functional-only run thì ghi chính xác scope đó, không gọi full R08 PASS.

## 4. PFI-04: sửa facts và mức độ xác nhận

- Kế thừa đúng ý nghĩa/scope verdicts: P6-03 là runner false-PASS guards; R2-02 Delegation lifecycle/listener; R2-03 motion hook/protocol/settlement. Không đổi thành auth3persona/CSP/module isolation và không gọi “PASS TOÀN DIỆN”. Ghi ngoại lệ2audit-mirror files đã biết, không sửa raw cũ.
- Bỏ “visual diff100%”, “max-old-space4096 triệt tiêu VirtualAlloc”, “Docker cô lập100%/an toàn nhất”. Chỉ nêu dự kiến/cấu hình giảm tải và điều kiện cần đo; root cause lịch sử vẫn unproven.
- Record observation command/source/result/timestamp với trạng thái VERIFIED/SOURCE_DEFAULT/INFERRED/UNKNOWN. Docker CLI không có trên PATH không chứng minh toàn bộ engine absent; wsl.exe có mặt không chứng minh feature/distro ready hoặc not installed. PG vector filesystem observation giữ đúng thư mục đã kiểm, không gọi SQL validation. Port status cần recheck ở lượt được phép chạy.
- Không cần chạy service để biến UNKNOWN thành VERIFIED. Có thể hoàn tất preflight với prerequisite NOT READY; không xin cài Docker/cho phép sửa host PG trước khi scope/launcher/data/cases được mô tả đúng.

## 5. Hồ sơ mới và điểm dừng

Tạo mới (nếu đã có dùng revision tiếp theo):

- `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_02.md`.
- `work/phase7/local-integration-preflight02/`: inventory, corrected test/capability mapping, readiness/command manifest, static observations, preservation/link audit cần thiết.

Mỗi command có workdir/env/root/dependency, supported vs PROPOSED_NOT_IMPLEMENTED, expected structured predicates, output/ownership, stop/cleanup và `executed:false`. Không cần cố mọi step READY khi Docker/pgvector/R08 còn thiếu. Đề xuất phạm vi đầu tiên nhỏ nhất có thể xin phép sau review; ghi rõ phần hạ tầng, implementation và execution là ba quyền/tác động khác nhau. Không coi Codex review kế hoạch là tự động có quyền cài/chạy.

Trước/sau so full source SHA-256 với checkpoint có sẵn, phát hiện thêm/mất/đổi; bảo toàn report/JSON/scripts/spec/config/Gate/raw cũ liên quan. Kiểm link+inline references trong hồ sơ mới; checker công bố đúng phạm vi. Không import source/test/server có side effects để “dry-run” kiểm lệnh; dùng AST/read-only analysis khi phù hợp.

Không env/credential thật, DB5432/15432/cloud/connect, seed/migrate, app/build/tests/browser integration, system/dependency install, subagent, commit/push/reset/clean/stash/đổibranch hoặc stop process/container không owned. Không sửa CURRENT_STATE/backlog/Gate/prototype/baseline. Hoàn tất hồ sơ Fix01 rồi bàn giao Codex review; không thực hiện lệnh trong kế hoạch.
