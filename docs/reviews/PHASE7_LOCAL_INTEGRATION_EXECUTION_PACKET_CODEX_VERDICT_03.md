# Codex Verdict03 — Execution Packet03 / Fix02

13/11/2026, Asia/Saigon. Đầu vào: [Gemini Report03](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_03.md), packet03 và [Fix02 prompt](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_02.md).

**CHƯA CHẤP NHẬN packet03; EP-01–03 vẫn OPEN ở residual/regression bên dưới.** Các witness cũ của Verdict02 đã được xử lý, nhưng chưa đủ đóng contract. OA-01–05 tiếp tục CLOSED cho accepted candidate06. Review chỉ offline; không cấp quyền khởi tạo container, DB/app hoặc integration execution.

## Phần đã xác nhận đạt

- Sáu candidate files giữ nguyên SHA-256 với reviewer candidate06; không đổi primitive adapters/draft/SQL.
- Sáu manifest witnesses cũ (dependency07B bị bỏ, foreign DSN, extra `--publish=...5432`, thiếu labels, repo-root output, wrong migration script) đều reject actual exit1.
- Missing counts, failed counts trong stdout, Step04 chuỗi `"false"`, explicit journey exit1 đều fail; startup error giữ child và thực sự gửi shutdown1 lần theo external fake counter; journeys không được gọi sau startup error. Reviewer inject missing artifact ngay trong store cũng chặn Step08 đúng.
- Bản copy có rebase riêng các **manifest draft paths** về reviewer-owned draft: packet34/34 exit0, main adapter57/57 exit0. Code modules và test code không sửa. Provider-disabled adapter56/57 actual exit1; policy-guard-disabled packet33/34 actual exit1.
- Raw byte-copy packet suite32/34 exit1 do hardcoded draft paths còn trỏ packet03, khiến accepted guard của bản copy reject foreign draft; test đọc plan tiếp theo thiếu file. Đây là giới hạn relocation được ghi rõ, không suy author run34/34 là giả. Reviewer không chạy author entrypoint vì nó ghi lại evidence lịch sử.

[Independent probes/provenance/commands](../../work/phase7/local-integration-execution-packet-codex-review03/independent-probes.json), [raw-copy results](../../work/phase7/local-integration-execution-packet-codex-review03/raw-copied-packet-suite-results.json), [relocated-control results](../../work/phase7/local-integration-execution-packet-codex-review03/packet-suite-results.json), [adapter results](../../work/phase7/local-integration-execution-packet-codex-review03/adapter-suite-results.json), [packet mutation](../../work/phase7/local-integration-execution-packet-codex-review03/packet-negative-results.json). Commands/stdout/stderr/actual exits tách file theo case trong reviewer03.

## EP-01 — P1 OPEN: validation còn dựa token presence/prefix; import trước hash

Bốn mutations độc lập sau đều `valid:true`, CLI actual exit0 và xuất plan:

1. Giữ publish chuẩn rồi thêm compact token `-p127.0.0.1:5432:5432`. Parser ở entrypoint295–316 bỏ qua dạng này nên vẫn đếm đúng một publish hợp lệ, dù command còn bind host5432. Chỉ sinh command data; không chạy Docker.
2. Step02 output `{runRoot}-foreign/step02.log`: startsWith ở349 nhận, nhưng sau resolve đây là thư mục sibling bên ngoài runRoot. Đây là containment theo path segment, không phải cấm riêng chuỗi `..` hay package.json.
3. Xóa `targetSyntheticDsn` ở cả hai network sections: vòng `if (d !== undefined)` ở234 bỏ qua toàn bộ DSN contract; plan thiếu declared DSN vẫn PASS.
4. Step03 args `['--eval','0','scripts/migrate.mjs']`: includes ở377 nhận token migrate dù Node entrypoint là eval0. Không command migration/eval nào được thực thi trong review; chỉ kiểm plan data.

Ngoài ra, entrypoint18 đã static import guard trước `validatePacketIntegrity`. Reviewer thêm **console marker vô hại** vào guard copy làm đổi hash rồi chạy CLI copy: stdout in `REVIEWER_IMPORT_BEFORE_HASH_VALIDATION` trước khi exit1 do hash mismatch. Checksum phát hiện sai nhưng module đã được evaluate. [Import marker](../../work/phase7/local-integration-execution-packet-codex-review03/manifest-import-before-hash-validation.stdout.log).

`--packet-dir` cũng chưa thống nhất nguồn module: một packet copy có hashes hợp lệ và Step10 trỏ đúng draft của chính nó được integrity valid:true, nhưng generator dùng guard static của thư mục entrypoint nên reject `UNAPPROVED_STEP_10_TARGET_SET`. [Actual error](../../work/phase7/local-integration-execution-packet-codex-review03/manifest-valid-alternate-owned-draft.stderr.log).

Cần complete schema bắt buộc, exact typed command contracts, parse argv với allowlist/reject unknown, canonical path containment và deferred candidate import sau hash từ đúng validated packet root. Bỏ blacklist nhận diện riêng tên fixture `not-an-accepted-migration`; validate semantics chung. Giữ module graph/context brand thống nhất.

## EP-02 — P2 OPEN: report producer/consumer bị lệch trở lại

Function classification của07B/12 và clean env13/13 đã được bổ sung. Tuy nhiên generator444 lấy `built.options.env.PLAYWRIGHT_JSON_OUTPUT_NAME` từ accepted builder, rồi outputs463 lấy lại tên ngắn trong manifest. Cả ba09/10/11 không cùng canonical JSON file, kể cả trong [author plan03](../../work/phase7/local-integration-execution-packet03/execution-plan.json):

- Step09 producer `step-09-execute-journey-01-chat-smoke-results.json`, declared output `step-09-results.json`.
- Step10 producer `step-10-execute-journey-02-admin-overview-smoke-results.json`, declared output `step-10-results.json`.
- Step11 producer `step-11-execute-journey-03-guard-smoke-results.json`, declared output `step-11-results.json`.

Đây là khác filename thực, không phải khác dấu slash. [Report binding evidence](../../work/phase7/local-integration-execution-packet-codex-review03/independent-probes.json). Packet02 từng map đúng nhưng Packet03 đã bỏ assertion equality và lấy hai nguồn trở lại. Cần dùng accepted `jsonReportFile` duy nhất cho env, outputs và consumer artifact reference; xác nhận cùng run/invocation và file canonical. Không sửa accepted builder để khớp tên tùy ý.

## EP-03 — P1 OPEN: fallback exit0 và context gate bị yếu đi

- `orchestration.mjs:468/492/516` dùng `actualExitCode ?? exitCode ?? 0`. Bốn fake results (bare passing report; cả exits null; exit null + signal SIGTERM; actualExitCode0 mâu thuẫn exitCode1) đều overall success:true và tiếp tục journeys. Explicit exit1 đã được sửa, nhưng missing/null/signal/conflict vẫn bị biến thành success. Cần một step-result schema bắt buộc actual termination metadata, không fallback0; fake happy defaults cũng phải có metadata đúng schema. [Missing exit](../../work/phase7/local-integration-execution-packet-codex-review03/composition-missing-journey-exit.json), [signal](../../work/phase7/local-integration-execution-packet-codex-review03/composition-signal-terminated-journey.json).
- Context gate ở217 chỉ kiểm object/runId; `g.isRunContext` và revalidation trước callbacks đã bị bỏ. Reviewer truyền spread clone của genuine context (private brand mất): Step01–07 callbacks đều chạy rồi mới bị corpus validator reject. Cleanup cũng không thể chấp nhận context giả. Caller phải reject trước callback đầu tiên, không đợi accepted core chặn ở07B. [Unbranded context audit](../../work/phase7/local-integration-execution-packet-codex-review03/composition-unbranded-context.json).
- Step02 dòng340 vẫn truthiness: connected/vectorAvailable=`"false"` cho overall PASS. Step03 exit0 nhưng stdout rỗng cũng PASS dù accepted contract cần completion marker. [Truthy DB flags](../../work/phase7/local-integration-execution-packet-codex-review03/composition-truthy-db-flags.json), [missing migration marker](../../work/phase7/local-integration-execution-packet-codex-review03/composition-missing-migration-marker.json). Dùng strict result/predicate schema chung cho các bước thay vì chỉ sửa riêng Step04 fixture.

Test “Missing Step07 counts artifact blocks Step08” ở test-packet579 hiện xóa artifact **sau khi orchestration hoàn thành** rồi tự throw lỗi trong test; nó không chứng minh downstream dispatch0. Reviewer dùng store.get trả missing trong chính orchestration và xác nhận code gate đang đúng. Cần đưa cách inject này vào main suite để assertion khớp tên test.

Mọi child/container trong probes là EventEmitter/callback giả; không có tài nguyên thật được tạo hoặc rò rỉ.

## Preservation và bước tiếp theo

252/252src nguyên vẹn; snapshot reviewer03 gồm1157 protected files không đổi;909 reviewer02,785 reviewer01,714 offline06 và mọi snapshot cũ giữ nguyên. Không added paths trong src/scripts/e2e/drizzle. [Preservation audit](../../work/phase7/local-integration-execution-packet-codex-review03/preservation-audit.json). Phạm vi là các tập snapshot, không toàn filesystem.

Chỉ inspected Node offline suites/dry-run trên copies và đọc/hash source. Không DB/network probes/Docker/WSL/install/migration/seed/backfill/Next/browser/discovery/build/live AI; không thay dirty source/config/canonical state/evidence cũ.

Tiếp theo dùng [Fix03 prompt](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_03.md), sửa theo shared contracts trên packet04. Chưa khởi tạo hạ tầng. R08 NOT VERIFIED/NOT READY và DB-backed bot vẫn NOT RUN.
