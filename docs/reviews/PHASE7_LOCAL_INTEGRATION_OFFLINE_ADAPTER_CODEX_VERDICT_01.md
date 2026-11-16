# Codex Verdict01 — Offline Adapter / Lượt01

11/11/2026, Asia/Saigon. Workspace `D:\VAB AI`.

**CHANGES REQUESTED — OA-01/02/03/04/05 OPEN. Chưa nhận bộ adapter là offline-ready để promote hoặc chạy tích hợp.** Preflight PFI-01–04 vẫn CLOSED ở phạm vi thiết kế Plan05 + SQL addendum; findings dưới đây thuộc implementation mới, không mở lại preflight hay checkpoint UI/No-DB.

Đầu vào: [report tác giả](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_01.md), modules/test/draft tại `work/phase7/local-integration-offline-adapter01/`. Review chỉ dùng inspected offline modules, fake transports/child/clock, fixture sandbox thuộc reviewer; không DB/app/Docker/browser hoặc import source sản phẩm.

## Kết quả độc lập

- Copy suite tác giả sang thư mục reviewer riêng: **36/36, actual exit0**. Không ghi lại evidence tác giả.
- Negative witness chỉ bỏ vector guard trong module copy: **35/36, 1FAIL nhưng actual exit0**. Runner chỉ set exit1 khi promise crash, không set failure exit khi recordTest có FAIL. Không được tính negative run này là PASS.
- Probe riêng:4controls đúng; **21/21 trường hợp lỗi hợp đồng/bỏ lọt được tái hiện**, không phải21finding độc lập. Chi tiết actual return/callbacks trong [independent-probes.json](../../work/phase7/local-integration-offline-adapter-codex-review01/independent-probes.json), [probe.mjs](../../work/phase7/local-integration-offline-adapter-codex-review01/probe.mjs). Controls/negative exits và paths: [control-runs.json](../../work/phase7/local-integration-offline-adapter-codex-review01/control-runs.json).

## OA-01 — P1: common guards chưa bảo vệ các entrypoints và output paths

`guard-and-plan-builder.mjs:138,189`: buildChildEnv không validate runId hoặc derive expected runRoot; chỉ kiểm storage nằm dưới runRoot do caller tự đưa. Probe truyền runId không hợp lệ, runRoot=storageRoot=repo/src vẫn được env hợp lệ. JSON report path ngoài run cũng được giữ. buildSpawnPlan nhận logsDir=repo/src và trả countsArtifactPath ở đó, không từ chối.

validateRunId và verifyRealpathContainment có export nhưng không được buộc vào các luồng này. Realpath helper chỉ xét target đã tồn tại; một output mới dưới junction ancestor chưa được chứng minh an toàn. Các plans mới có cwd/args nhưng chưa đầy đủ common context/env/output wiring; chưa thể gọi chúng là guarded execution adapter hoàn chỉnh.

**Sửa:** một validated run context derive từ repoRoot/current runId, exact expected run/storage/app/log/report roots, realpath/nearest-existing-ancestor khi cần, output/spec targets và explicit env. Public entrypoints phải reject context sai/missing trước fake executor. Không cho caller tự chọn baseDir rồi coi containment là authorization. Preservation allowlist cũng cần absolute segment containment: hiện `includes`/prefix nhận `D:/owned/run-evil/new.txt` cho allowlist `D:/owned/run`.

## OA-02 — P1: lifecycle báo ready/terminated khi chưa có chứng cứ

`server-lifecycle.mjs:66,106,145,183,225`:

- Không inject readiness checker vẫn success:true. Inject checker không settle thì manager không tự enforce deadline; fake clock không thấy timer readiness được đặt.
- Child exit2 vẫn success:true/graceful:true. Deadline callback kill trả false, không có exit event vẫn success:true và tự ghi exitCode137/SIGKILL.
- Journal chỉ map pid/runId; một child object khác cùng PID được stopServer nhận là owned. Điều này không đạt yêu cầu ownership không chỉ dựa PID.

**Sửa:** validate dependencies/context trước fork; enforce readiness deadline độc lập, theo dõi error/exit trong startup. Journal bind actual child handle + run generation, không nhận object/PID thay thế. IPC/request/kill success không thay actual exit/close; nonzero exit, lỗi IPC, kill-failed hoặc timeout-unconfirmed không được coi graceful success. Lưu actual code/signal, phân biệt escalation attempted với confirmed termination, dọn timer/listener ở mọi nhánh. Không dùng signal model POSIX để gán Windows actual exit.

## OA-03 — P1: counts provenance/freshness và query transport chưa đúng contract

`corpus-verifier.mjs:75,112,117,120,170`:

- `{ready:1,skipped:0,failed:0}` không runId/stepId vẫn valid:true. Timestamp2020 cùng runId cũng được chấp nhận; không có freshness check. Fresh seed ready0/skipped1 vẫn valid vì điều kiện chỉ reject khi cả hai0.
- Row expires_at không phải ngày hợp lệ vẫn accepted, vì Invalid Date làm phép so sánh không reject. Các field status/vector cần strict schema, không fallback thiếu chunk status sang document status hoặc coi truthy string là boolean hợp lệ.
- SQL copy đúng hash addendum, có **0placeholders**; verifyCorpusReadiness gọi dbQueryFn(sql,[docId,versionId,ordinal]) với3values. Fake transport giả định bind-count đúng đã reject; đây là mismatch của interface được tái hiện bằng fake, không phải lỗi PostgreSQL đã chạy thật. Test tác giả bỏ qua sql/params nên không phát hiện.

**Sửa:** required context/provenance, artifact path owned, freshness/current invocation, schema integers, fresh ready>0 và rerun corpus state. Missing/stale/malformed/foreign-run phải fail trước query. Dùng query không params hoặc derived parameterized SQL có provenance rõ, giữ interface nhất quán. Kiểm typed dates/now và required row fields. Không đọc tùy ý file path chỉ vì caller đưa một string; tách JSON parsing khỏi owned artifact loading.

## OA-04 — P1: result parser và chính suite runner còn false-PASS

`result-and-preservation-guards.mjs` và `test-offline-adapters.mjs`:

- Một selected test có status interrupted/unknown, passed=0 vẫn passed:true. Chưa bắt buộc mọi selected identity có execution result passed thực.
- Cùng count nhưng khác file/title vẫn accepted; actualExitCode missing vẫn accepted; report.errors có global teardown failure vẫn accepted.
- Negative vector-guard copy ghi1FAIL mà suite exit0 như trên.36positive checks không chứng minh runner failure gate hoạt động.

**Sửa:** strict required actual exit, exact selected identities (file/title/line/project khi có), expected/executed/passed counts, result status/schema, errors, retries/flaky/skip/interruption/empty results. Runner có recorded FAIL hoặc error phải exit nonzero; phải có negative witness actual exit1 và report FAIL. Không chỉ đọc summary allPassed rồi coi exit đủ đúng.

Draft admin smoke parse TypeScript không có syntax diagnostics theo reviewer, nhưng author test chỉ kiểm vài substring, không phải AST validation. Draft dùng optional tab assertion và fallback main nên chưa chứng minh core statistics. Giữ PROPOSED, ghi đúng giới hạn; trước khi claim overview coverage cần source-bound assertions rõ, không generic main fallback. Chưa chạy draft/discovery/browser.

## OA-05 — P1: cleanup default-allow ownership và thiếu dữ liệu bị coi zero

`result-and-preservation-guards.mjs:259,278,293`: journal absent mặc định isOwned=true; DB trả[] thì residual fields được default0. Fake container executor trả `{success:false,exitCode:1}` nhưng không throw vẫn được ghi stopped/removed=true, tổng success:true. Không có container executor/ID thì chỉ DB assertion cũng có thể success dù containerRemoved=false.

**Sửa:** missing ownership/context/required dependencies phải fail trước callbacks; container ownership gắn đúng run/ID và kiểm nhận dạng trước teardown. DB assertions cần row/schema số nguyên có thật, không default missing→0; executor outcome/actual exits phải được kiểm, không chỉ await không throw. Success phải bao gồm mọi cleanup obligation required; nếu một obligation không áp dụng thì explicit scenario/phase, không mặc định bỏ qua. Có lỗi vẫn có thể tiếp tục dọn tài nguyên thực sự owned, nhưng aggregate phải FAIL và giữ lỗi; không thực hiện cleanup tài nguyên lạ.

## Preservation và điểm dừng

252/252src khớp checkpoint; các tập preflight review01–05 gồm393/337/424/438/456files không đổi. Snapshot reviewer hiện tại473files liên quan không đổi; kiểm thêm path-set src/scripts/e2e/drizzle. Chi tiết [preservation-audit.json](../../work/phase7/local-integration-offline-adapter-codex-review01/preservation-audit.json).

Không sửa author modules/raw evidence; controls/mutation chỉ trong reviewer copies. Không promote vào scripts/e2e, không source/config/package/canonical state changes, không DB/app/container/build/browser/live AI/install hoặc đổi dirty checkout.

Tiếp theo dùng [Gemini Fix01 prompt](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_FIX_PROMPT_01.md), tạo revision mới trong work. Phạm vi vẫn implementation + fake/offline validation, không có quyền hạ tầng hay integration execution.
