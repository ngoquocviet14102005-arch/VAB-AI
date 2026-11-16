# Codex Verdict03 — Offline Adapter / Fix02, Revision03

11/11/2026, Asia/Saigon. Workspace `D:\VAB AI`.

**CHANGES REQUESTED. OA-01–05 còn OPEN/PARTIAL.** Revision03 sửa brand/context và nhiều nhánh shutdown nhưng đồng thời làm mất các hành vi đã có: đổi DSN, thay step plans bằng seed stub, bỏ corpus predicates và đổi cleanup query. Chưa đủ điều kiện promote hoặc chạy tích hợp. Preflight PFI-01–04/UI-No-DB checkpoints giữ CLOSED trong phạm vi thiết kế/bằng chứng cũ; không mở vòng preflight mới.

Đầu vào: [report03](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_03.md), code/evidence tại `work/phase7/local-integration-offline-adapter03/`. Bằng chứng reviewer: [independent-probes.json](../../work/phase7/local-integration-offline-adapter-codex-review03/independent-probes.json), [probe.mjs](../../work/phase7/local-integration-offline-adapter-codex-review03/probe.mjs).

## Chứng cứ chạy lại và giới hạn claim

- Suite tác giả trên copy riêng: **37/37, actual exit0**. [Control metadata](../../work/phase7/local-integration-offline-adapter-codex-review03/author-control/run-meta.json).
- Copy mutated suite do tác giả cung cấp: **36/37, 1FAIL, actual exit1**. Mutation này đảo một assertion về future counts, không bỏ implementation guard; xác nhận failure-exit propagation, không chứng minh các guard còn đầy đủ. [Negative metadata](../../work/phase7/local-integration-offline-adapter-codex-review03/author-negative/run-meta.json).
- Copy probe-reproduction cũng trả11controls/18witnesses-closed như báo cáo. [Reproduction metadata](../../work/phase7/local-integration-offline-adapter-codex-review03/author-control/probe-run-meta.json). Tuy nhiên một control fresh-ready0 dùng spread context nên bị private brand reject, chưa chứng minh fresh policy bằng context hợp lệ. Không gọi raw booleans này là khép kín toàn bộ hợp đồng.
- Probe độc lập kiểm9controls đúng và **27/27 counterexamples/regressions tái hiện**. Đây là các case của5finding hiện hữu, không phải27finding mới hay kết quả DB/app runtime.
- Phần giữ được: genuine context/spread rejection, synchronous IPC exit0 không leak timer, required counts timestamp, invalid explicit row now reject, wrong basename reject, ownership-foreign reject trước callback. Draft admin tiếp tục PROPOSED, source-bound/AST đã được kiểm ở lượt trước, chưa chạy browser.

## OA-01 — P1: contract DSN và per-step plans bị thay đổi; I/O còn fail-open

`guard-and-plan-builder.mjs` đổi DSN từ Plan05 `postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic` thành vab_app/vab_db. Guard mới reject DSN đã accepted nhưng accept localhost/password khác/query options. Đây là drift khỏi common gate đã duyệt, không phải sửa residual context.

buildSpawnPlan nay trả cùng command node scripts/seed.ts cho mọi step, args kiểu --step/--dsn/--storage; không còn entrypoint backfill, --import shims/tsx, --fake, executable/options shell:false/cwd hoặc plans Playwright đúng. Unknown step cũng valid:true. ioSupported:false chỉ nói chưa I/O, không làm generic seed stub tương đương step plan đã yêu cầu.

Realpath errors bị catch rồi dùng lexical path làm fallback. Fake filesystem trong probe cho exists=true, realpath ném lỗi; owned loader vẫn gọi fake read và valid:true. Không có file repo nào được đọc/ghi bởi fake này.

**Sửa:** giữ private brand/invariants nhưng khôi phục DSN exact và step-specific structured plans từ contract accepted/behavior Revision02. Unknown/unimplemented step phải reject hoặc PROPOSED rõ, không valid generic seed. Realpath không xác minh được phải fail trước read/write. Không đổi source/DSN contract để làm tests xanh; tests phải so với literal từ Plan05, không chỉ so constant với chính nó.

## OA-02 — P1: startup deadline/early-exit bị regression; synchronous kill còn leak

Startup mới kiểm timeout **sau await readiness probe** trong polling callback. Probe không settle thì không còn timer độc lập; fake clock vượt deadline vẫn pending, không timer. Child exit2 trước ready không có listener xử lý; readiness trảtrue sau đó thì startServer vẫn success:true.

Shutdown đã sửa async signal/graceful distinction nhưng kill phát exit đồng bộ vẫn settle trước lúc gán confirmationTimer; sau settle lại arm timer mới. Probe xác nhận pendingTimers=1.

**Sửa:** restore independent deadline và error/early-exit handling từ Revision02, giữ context gate/state machine mới. Arm confirmation timer trước kill hoặc kiểm settled ngay sau kill để không tạo timer sau completion. Mọi startup/shutdown branch phải cleanup listeners/timers và giữ actual code/signal; fake process/clock only.

## OA-03 — P1: corpus và counts predicates bị rút bớt

evaluateCorpusChunkRow không còn kiểm ordinal0/provider=fake/model=deterministic-hash-v1; has_vector trở lại truthy check. Probe nhận wrong-provider/wrong-model/ordinal5/has_vector='yes'; integrated verifier còn ready:true cho row sai cả provider/model/ordinal.

Counts chỉ kiểm typeof number, không còn finite/nonnegative/integer: ready0.5, readyNaN, skippedInfinity, skipped−1 vẫn valid. invocationId không so khớp. options.now không hợp lệ khiến future-date comparison bị bỏ qua và nhận artifact2099.

**Sửa:** restore đầy đủ source-bound row predicates, strict booleans và finite nonnegative integer counts từ contract/Revision02; giữ required timestamp/current-context fixes mới. Invalid clock phải reject, current invocation phải match. Không coi việc18case cũ không tái hiện là quyền bỏ các guard gốc. SQL addendum giữ nguyên; không sửa production seed/schema.

## OA-04 — P1, PARTIAL: parser vẫn không exact; runner exit tiếp tục đạt

File unapproved/e2e/chat.spec.ts vẫn được nhận cho expectation e2e/chat.spec.ts bằng suffix. Hai execution results cùng passed/retry0 vẫn được nhận là một test không retry. Identity expectation chỉ có file, thiếu title/line/project, vẫn có thể PASS.

**Sửa:** canonical file mapping theo trusted test root (không arbitrary suffix), mandatory identity schema cho step và exactly one execution result với retry0; giữ bijection/current exit/global-error/status gates. Runner exit propagation đã đạt, không cần thay bằng fixed-exit script. Regression witness nên bỏ implementation guard trong copy thật và kiểm main suite bắt được, không chỉ đảo assertion. Không ép tổng test count; giữ coverage hành vi đã accepted.

## OA-05 — P1: optional context/dependencies và cleanup SQL bị regression

- runContext thiếu vẫn được chạy nếu journal/container owned. Probe dbCalls=1 và success:true.
- Không dbExecutor thì dbAssertionPassed=true. requireContainer=false cùng runId='invalid', không context/journal/DB, vẫn success:true.
- Number(null)/Number(false)/Number('') đều thành0, nên malformed residual fields lại thành assertion pass.
- Query mới dùng FROM delegations/revoked_at thay temporary_delegations, kiểm document_versions không INDEX_READY và cases.status='PURGED'; không còn predicates synthetic của clean-test-data. Schema hiện hữu khai báo temporary_delegations, không có delegations; case enum cũng không có PURGED. Đây là static source/schema mismatch; chưa có SQL execution.

**Sửa:** required authentic context/run equality/dependencies và validated resource phase trước mọi callback; không pass missing DB hoặc bool no-container tùy ý. Strict residual schema, không coercion. Restore source-bound synthetic residual query theo scripts/clean-test-data.mjs/contract trước, không tự thay bảng/ý nghĩa cleanup. Giữ owned container outcome validation đã sửa. Kể cả fake transport cũng cần assert query contract, không trả zero rows bất kể SQL.

## Preservation và điểm dừng

252/252src khớp checkpoint. Các tập preflight393/337/424/438/456files, offline01 gồm473 và offline02 gồm512files không đổi. Snapshot reviewer03 gồm557files liên quan không đổi; không thêm path trong src/scripts/e2e/drizzle. [Preservation audit](../../work/phase7/local-integration-offline-adapter-codex-review03/preservation-audit.json).

Original author modules/evidence giữ nguyên, chạy suite/mutation/reproduction trên reviewer copies. Independent probes chỉ dùng fake callbacks/clock/process/filesystem và đọc modules/SQL tĩnh; không DB/app/Docker, server/browser/test discovery/build/live AI/install hoặc promote/source/config/canonical changes.

Tiếp tục [Fix03 prompt](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_FIX_PROMPT_03.md). Chỉ sửa incremental trong work revision mới, khôi phục contract đã mất và giữ fixes đã đạt; chưa có quyền hạ tầng/integration execution.
