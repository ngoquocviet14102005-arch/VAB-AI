# Codex Verdict06 — Execution Packet06 / Fix05

13/11/2026, Asia/Saigon. Review độc lập [Gemini Report06](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_06.md), packet06 và [Fix05 prompt](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_05.md).

**CHƯA CHẤP NHẬN Packet06. EP-01/EP-03 vẫn OPEN; EP-02 tiếp tục CLOSED trong phạm vi report binding và consumer identity.** Các witness cụ thể Verdict05 đã sửa, nhưng containment chưa dùng context của plan thực và completion fields vẫn optional. Phần viết lại generator còn làm mất một số controls đã đạt. OA/PFI/UI accepted giữ CLOSED đúng phạm vi; không có permission chạy hạ tầng.

## Phần đã xác nhận đạt

- Sáu candidate files tại author06/control reviewer06 byte-identical accepted reviewer candidate06. SQL SHA256 `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`.
- Raw relocated copy code/manifest, không rebase hoặc copy sẵn generated outputs: **main packet49/49 actual exit0**, **main adapter57/57 exit0**.11 syntax checks exit0; default/explicit dry-run exit0,4refusals exit1.
- Manifest controls Verdict02–05 reject đúng; đặc biệt sibling `virtual-run-root-foreign`, recipe traversal ra repo, shell string, repository cwd08, CLI/function misclassification03 và unsupported logsDir đều reject exit1/no plan. Alternate packetDir + owned draft thành công. Tampered guard hash mismatch exit1, marker không evaluate.
- EP-02 giữ CLOSED: env report filename bằng declared output cả09–11; canonical Step10 identity lấy từ generated plan được accepted parser nhận với report đúng và reject foreign file. Full valid-envelope foreign Step10 spec cũng fail, Step11calls0.
- Explicit **full completion envelopes positive control** cho cả09–11 PASS. Khi fields hiện diện, wrong-type flags/stdout và foreign run/invocation/report file được reject. Missing/null/conflicting exits, signal, timeout/interruption true giữ fail.
- Counts partial/conflicting/invalid numeric types/empty stdout/malformed stdout của Verdict05 đã fail đúng, không downstream08–11. Brand gate external callbacks0; actual missing artifact blocks08–11; startup-error external shutdown1 và journeys0. Primary failure/cleanup và preservation delta controls giữ đúng.
- Provider-disabled main adapter **56/57 exit1**; policy-disabled, migration-binding-disabled và containment-check-disabled copies chạy **chính main packet** đều **48/49 exit1**, mỗi suite riêng.

[Copy provenance](../../work/phase7/local-integration-execution-packet-codex-review06/copy-provenance.json), [independent probes/commands/actual exits](../../work/phase7/local-integration-execution-packet-codex-review06/independent-probes.json), [supplemental probes](../../work/phase7/local-integration-execution-packet-codex-review06/supplemental-probes.json), [consumer control](../../work/phase7/local-integration-execution-packet-codex-review06/step10-plan-consumer.json). Mỗi subprocess có metadata/stdout/stderr riêng; mỗi composition case lưu stages/counters. Reviewer chỉ chạy copies thuộc reviewer06.

## EP-01 — P1 OPEN: check root tạm không bảo đảm root của generated plan

`entrypoint.mjs:470–548` normalize/segment-check với fixed **`p7-synth-run-validate`**, không dùng runContext mà generator tạo. Hai mutations độc lập đều **valid:true, CLI actual exit0, emit plan**:

- Output Step02 **`{runRoot}/../p7-synth-run-validate/step02.log`**: với root tạm, đường dẫn quay về bên trong chính root tạm nên validator nhận. Plan thực có runId `p7-synth-run-dryrun`; output resolve thành sibling `D:\VAB AI\work\phase7\runs\p7-synth-run-validate\step02.log`, ngoài actual runRoot.
- Recipe destination **`{appRoot}/../../p7-synth-run-validate/recipe.json`**: tương tự, được nhận dưới root tạm nhưng resolve ngoài actual runRoot của plan.

Accepted guard `validatePathSegmentContainment` trả **valid:false/PATH_ESCAPES_BASE_DIRECTORY** trên cả hai actual projections. Đây chỉ là path/recipe data; reviewer không materialize run dir, junction hoặc target file.

[Actual canonical boundary evidence](../../work/phase7/local-integration-execution-packet-codex-review06/canonical-boundary-evidence.json), [output mutation plan](../../work/phase7/local-integration-execution-packet-codex-review06/manifest-cases/output-provisional-root-substitution/execution-plan.json), [recipe mutation plan](../../work/phase7/local-integration-execution-packet-codex-review06/manifest-cases/recipe-provisional-root-substitution/execution-plan.json).

Cần sau hash6 tạo đúng branded context của invocation, resolve/check bằng **chính context đó**, rồi emit cùng data đã validate. Pre-import schema checks được giữ, nhưng không dùng một root giả làm proof containment cho context khác; không blacklist riêng tên `p7-synth-run-validate`.

## EP-01 — P1 regression: env maps, DAG và flags bị mất khi rewrite

**Explicit env chỉ còn3/13.** Non-journey `options` ở696–700 chỉ chứa cwd/shell/stdio, không có `env` từ accepted `buildChildEnv`. Mười steps01–08/07B/12 không có explicit clean env; riêng text `envContract` không cấp DSN/storage/fake-provider/ProfileB variables cho consumer. Journey09–11 vẫn có env map từ accepted builder. Đây là regression execution contract, không mở lại EP-02 report filename/identity đã CLOSED. Nếu consumer spawn trực tiếp plan options thiếu env, plan không còn bảo đảm môi trường cô lập; không có spawn thật trong review.

[Env audit3/13](../../work/phase7/local-integration-execution-packet-codex-review06/plan-env-audit.json), [canonical control plan](../../work/phase7/local-integration-execution-packet-codex-review06/control/execution-plan.json).

Các input mutations sau cũng đều được CLI nhận **exit0**:

- Step01 dependencies thêm Step02, trong khi Step02 đã phụ thuộc01: dependency cycle vẫn emit. Dependency `STEP-UNKNOWN` cũng emit. Vòng301–311 chỉ kiểm mandatory members; DFS cycle/unknown checks trước đây đã mất.
- `steps[2].executed:true` hoặc `allStepsExecuted:true`: validator không còn reject, generator ghi đè thành false. Việc output sanitize false không đáp ứng contract fail-closed đối với manifest sai trạng thái.
- `canonicalR08Status:'NOT_APPLICABLE'`: dòng228 cho phép và generated plan giữ nguyên status đó, trái accepted global R08 NOT_VERIFIED_NOT_READY. Reviewer không sửa canonical state của repo; đây là mutation trong reviewer copy.

[Cycle plan](../../work/phase7/local-integration-execution-packet-codex-review06/manifest-cases/dependency-cycle-regression/execution-plan.json), [unknown dependency plan](../../work/phase7/local-integration-execution-packet-codex-review06/manifest-cases/unknown-dependency-regression/execution-plan.json), [executed flag case](../../work/phase7/local-integration-execution-packet-codex-review06/manifest-cases/step-executed-flag-regression/execution-manifest.json), [R08 status case](../../work/phase7/local-integration-execution-packet-codex-review06/manifest-cases/canonical-r08-not-applicable-regression/execution-plan.json). Actual exits và case files có trong independent-probes.json. Cần khôi phục các controls, thêm vào main suite; không sửa source/config/canonical để chữa packet.

## EP-03 — P1 OPEN: required envelope vẫn bypass được bằng một field

`validateProcessCompletion` dòng31–101 chỉ kiểm phần lớn fields **nếu có**. Gate109 chỉ reject khi **cả timedOut và runId đều undefined**, không phải schema required fields.

Trên **cả ba journeys09/10/11**:

- Bare passing report + **`exitCode:0,timedOut:false`** (không signal/interrupted/stdout/stderr/runId/invocationId/reportFile/stepId) vẫn overall **success:true**, đi tiếp các bước còn lại.
- Từ full valid positive envelope, xóa riêng từng field **signal/timedOut/interrupted/stdout/stderr/runId/invocationId/reportFile/stepId**: cả27cases vẫn overall **success:true**. Positive full-envelope control cũng PASS, nên đây không phải fixture âm bị chặn ở một field không liên quan.
- `stepId:'STEP-FOREIGN'` hoặc `stderr:null` giữ các fields khác đúng vẫn PASS; stepId chưa được so với expected step, stderr60 explicitly cho phép null.

Foreign provenance **khi hiện diện** đã reject đúng theo3controls cho mỗi journey; phần chưa đạt là presence/type contract. Cần required schema theo binding, validate tất cả field có nghĩa rồi parser mới dùng report. Không dùng `timedOut OR runId` như dấu hiệu đủ envelope.

[Minimal envelope09](../../work/phase7/local-integration-execution-packet-codex-review06/composition-step9-minimal-timedout-only-bypass.json), [missing reportFile09](../../work/phase7/local-integration-execution-packet-codex-review06/composition-step9-missing-required-reportFile.json), [wrong stepId09](../../work/phase7/local-integration-execution-packet-codex-review06/composition-step9-wrong-step-id.json), [full positive control](../../work/phase7/local-integration-execution-packet-codex-review06/composition-explicit-complete-envelopes-happy.json). Đủ27missing-field cases,3minimal cases và9foreign-provenance controls có trong independent-probes.json.

**Counts còn null-as-absent:** stdout `{ready:1,skipped:0,failed:0,counts:null}` hoặc valid stdout + `res07.counts:null` vẫn PASS. Dòng176/202 bỏ qua null representation dù field đã được khai báo. Giữ việc cho phép field absent theo schema lựa chọn, nhưng representation present/null/invalid phải fail; không bỏ qua null để chọn nguồn PASS. [Nested null](../../work/phase7/local-integration-execution-packet-codex-review06/composition-counts-null-nested-representation.json), [normalized null](../../work/phase7/local-integration-execution-packet-codex-review06/composition-counts-null-normalized-representation.json).

## Preservation và bước tiếp theo

Snapshot trước/sau: **252src,2.656 current protected files**, mọi historical snapshots gồm2031reviewer05/1444reviewer04/1157reviewer03/909reviewer02/785reviewer01/714offline06 đều không đổi; **0 added paths** trong src/scripts/e2e/drizzle. Author06/report06 và toàn bộ evidence cũ thuộc tập bảo toàn; không tuyên bố toàn filesystem. [Preservation audit](../../work/phase7/local-integration-execution-packet-codex-review06/preservation-audit.json).

Chỉ inspected Node offline main suites/dry-run trên reviewer-owned copies, fake transports/EventEmitter và in-memory artifact store. Không DB/network/Docker/WSL/install/migration/seed/backfill/Next/browser/discovery/build/live AI; không đổi dirty source/config/canonical/evidence cũ; không branch/worktree/commit/push/reset/clean/stash/revert.

Tiếp theo [Gemini Fix06 prompt](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_06.md) cho packet07/report07. R08 canonical vẫn NOT VERIFIED/NOT READY, DB-backed bot/journeys thật NOT RUN; chưa cấp quyền hạ tầng.
