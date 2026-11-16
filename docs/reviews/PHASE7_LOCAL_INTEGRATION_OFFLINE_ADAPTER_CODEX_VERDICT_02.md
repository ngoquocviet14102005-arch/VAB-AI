# Codex Verdict02 — Offline Adapter / Fix01, Revision02

11/11/2026, Asia/Saigon. Workspace `D:\VAB AI`.

**CHANGES REQUESTED. OA-01–05 PARTIAL, còn OPEN; chưa nhận adapter là sẵn sàng promote/tích hợp.** Fix01 sửa đúng nhiều lỗi, đặc biệt main suite đã truyền assertion failure thành exit1. Preflight PFI-01–04 và checkpoint UI/No-DB giữ CLOSED đúng phạm vi thiết kế/bằng chứng cũ.

Đầu vào: [report02](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_02.md), code/evidence tại `work/phase7/local-integration-offline-adapter02/`. Review chỉ dùng modules offline đã đọc, fake child/clock/DB/container và reviewer copies; không source/server/test discovery/browser imports.

## Kiểm chứng độc lập và phần đã đạt

- Suite tác giả copy sang reviewer workspace: **42/42 PASS, actual exit0**. [Control metadata](../../work/phase7/local-integration-offline-adapter-codex-review02/author-control/run-meta.json).
- Bỏ riêng invalid-expiry rejection trong module copy rồi chạy **chính main suite**: **41/42, 1FAIL, actual exit1**. [Negative metadata](../../work/phase7/local-integration-offline-adapter-codex-review02/author-negative/run-meta.json). Lỗi runner failure-exit từ Verdict01 đã được xác nhận sửa; không yêu cầu sửa lại phần này.
- Script tác giả test-negative-witness.mjs tự đặt exit1 vô điều kiện; riêng script đó không chứng minh main suite bắt regression. Reviewer đã bổ sung chứng cứ mutation thực bên trên.
- Probe riêng có11controls đúng và **18/18 residual witnesses tái hiện**. Đây là18trường hợp cho5finding hiện hữu, không phải18finding mới. Actual returns/callback counts/timer states: [independent-probes.json](../../work/phase7/local-integration-offline-adapter-codex-review02/independent-probes.json), [probe.mjs](../../work/phase7/local-integration-offline-adapter-codex-review02/probe.mjs).
- Đã xác nhận các sửa đúng: missing readiness dependency reject trước fork; exit2 reject; missing counts runId/stepId reject; fresh ready0/skipped1 reject; SQL0placeholder gọi transport một argument; missing actual exit/interrupted reject; preservation sibling-prefix reject; empty cleanup DB rows reject.
- Draft admin hiện có AST parse check và selectors/labels khớp source được đối chiếu (AdminFrame, admin-metrics, diagnostics heading); giữ PROPOSED, chưa chạy browser.

## OA-01 — P1, PARTIAL: context có thể giả mạo; gate chưa áp dụng hết

`isRunContext` chỉ kiểm isContextValid=true và một số string fields, không chứng minh object đến từ factory hoặc revalidate DSN/roots/runId. Spread một context hợp lệ rồi đổi runId thành invalid, storage/runRoot/logs sang repo/src và DSN sang host5432 vẫn được buildChildEnv/buildSpawnPlan nhận; probe chỉ nhận object/plan, không ghi src hay kết nối DSN đó.

startServer vẫn nhận runConfig bất kỳ: invalid runId, repoRoot làm appRoot, foreign URL/env vẫn gọi fake fork và báo success. verifyCorpusReadiness cũng có đường chạy với runContext={} và counts object. Helper verifyAncestorRealpathContainment đã thêm nhưng không được gọi từ các entrypoints thực; owned loader chỉ lexical containment trước read.

**Cần sửa:** factory context phải có tính xác thực (ví dụ private WeakSet/capability) hoặc validate đầy đủ invariant với trusted anchor, không tin flag tự khai. Không spread context rồi coi vẫn validated; factory cần hỗ trợ các field runtime/policy cần thiết. Buộc context gate vào start/verifier/file loading/cleanup trước callback hoặc file read; paths/DSN/env phải lấy từ context đã kiểm. Realpath/junction validation phải được nối vào thao tác I/O, hoặc operation chưa hỗ trợ phải từ chối rõ; không chỉ export helper để nhận claim đã bảo vệ.

## OA-02 — P1, PARTIAL: signal-exit và escalation vẫn bị coi graceful

Các control exit2/kill-false/missing-checker đã sửa. Còn:

- exit(null,'SIGTERM') trở thành success:true/graceful:true/exitCode0 bởi code??0.
- Sau deadline kill trảtrue rồi emit exit(null,'SIGKILL'), listener onExit cũ xử lý trước listener after-kill: vẫn success/graceful, escalated=false, và confirmation timer còn lại.
- IPC send phát exit0 đồng bộ: promise settle trước khi timer được gán, sau đó vẫn tạo deadline timer; probe thấy1timer còn treo.

**Cần sửa:** một state machine/exit handler duy nhất phân biệt shutdown request, escalation attempted, actual code/signal và termination confirmed; null code/signal không là graceful exit0. Arm timers/listeners trước thao tác có thể emit đồng bộ, clear cả deadline/confirmation timer và mọi handler khi settle. Chỉ báo graceful khi actual code0 và không escalation/signal failure. Quy định rõ forced termination confirmed là cleanup completion hay run failure, không tráo thành graceful PASS. Giữ fake child/clock, không dùng process thật để kiểm.

## OA-03 — P1, PARTIAL: freshness và current-context vẫn optional

createdAt bị bỏ trống vẫn valid; artifact năm2099 vẫn valid; runContext={} không ràng buộc expected runId nên counts mang foreign-run vẫn accepted. Integrated verifier với context={} vẫn gọi fake DB và ready:true. now không hợp lệ làm row đã hết hạn vẫn accepted vì so sánh với Invalid Date.

**Cần sửa:** required authentic current context + run/step/invocation provenance, required typed createdAt và thời gian so sánh hợp lệ; reject missing/invalid/too-old/future artifacts trước query. Không bỏ qua comparison nếu context date lỗi. now invalid phải fail thay vì làm mất hiệu lực expiry. Giữ các sửa đã đúng về fresh ready>0, dates của row và transport0params. Counts/file loader cần exact owned path và realpath gate theo OA-01; không mở lại SQL/schema/addendum.

## OA-04 — P1, PARTIAL: failure-exit đã sửa, exact execution/identity chưa đủ

- Không có results, chỉ test.status='passed' vẫn được tính executed-pass.
- Một result retry=1 và overall status='flaky' vẫn pass vì retry chỉ đếm results.length−1.
- File not-chat.spec.ts khớp expected chat.spec.ts bằng endsWith; project firefox vẫn được nhận cho expectation chromium.
- Bỏ expected identities/count contract hoàn toàn vẫn được accept.

**Cần sửa:** require đầy đủ step expectation và nonempty actual execution results; validate per-result retry/status, overall flaky/unexpected/expectedStatus theo schema; exact normalized file identity + project/title path/line và đối chiếu bijective set/multiset, không suffix mơ hồ hay find trùng. Giữ actual exit/global errors/unknown/interrupted/skip gates đã đúng. Tiếp tục dùng mutation trên main suite và actual exit1; không cần viết lại fixed-exit witness để thay bằng chứng đó.

## OA-05 — P1, PARTIAL: DB callback chạy trước ownership; absent outcomes còn thành success

Thiếu journal/foreign container bị reject ở cuối, nhưng dbExecutor đã được gọi trước đó: probe ghi dbCalls=1 dù không có ownership proof. Đây chưa đạt requirement reject trước side-effect callbacks. Với ownership hợp lệ nhưng containerExecutor trả undefined, stop/rm đều được ghi completed=true và aggregate success:true.

**Cần sửa:** validate current context, dependencies, explicit resource scenario và ownership trước bất kỳ DB/container callback. Kết quả executor phải có schema/actual outcome rõ; undefined/null không chứng minh completed. Giữ error aggregation và các sửa empty DB result/integer residuals/required container. Scenario resource chưa được tạo cần explicit validated phase/journal, không bool tùy ý để bỏ obligation.

## Preservation và điểm dừng

252/252src khớp checkpoint; các tập preflight393/337/424/438/456files và offline reviewer01 gồm473files không đổi. Snapshot reviewer02 có512files liên quan không đổi; không có additions trong src/scripts/e2e/drizzle. Chi tiết [preservation-audit.json](../../work/phase7/local-integration-offline-adapter-codex-review02/preservation-audit.json).

Original author code/report/raw được giữ nguyên; control/mutation chỉ ở reviewer copies. Không DB/app/Docker, seed/migrate/backfill, browser/build/broad suite/live AI/install, promote hay source/config/canonical state changes. Bản này không cấp quyền hạ tầng hoặc integration execution.

Tiếp theo dùng [Fix02 prompt](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_FIX_PROMPT_02.md), chỉ sửa residual cases trên trong work revision mới; không mở rộng ma trận hoặc quay lại preflight.
