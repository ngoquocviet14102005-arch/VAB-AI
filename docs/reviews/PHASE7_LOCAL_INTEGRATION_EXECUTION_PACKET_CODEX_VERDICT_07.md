# Codex Verdict07 — Execution Packet07 / Fix06

13/11/2026, Asia/Saigon. Review độc lập [Gemini Report07](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_07.md), packet07 và [Fix06 prompt](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_06.md).

**CHƯA CHẤP NHẬN Packet07. EP-01/EP-03 vẫn OPEN; EP-02 giữ CLOSED đúng phạm vi report binding/consumer identity.** Actual-root containment, env13/13, cycle/flags và missing-field journey witnesses của Verdict06 đã sửa. Còn command/schema regressions và present-invalid fields như dưới đây. OA/PFI/UI accepted giữ CLOSED đúng phạm vi; chưa có permission hạ tầng.

## Phần đã xác nhận đạt

- Sáu candidate files tại author07/control reviewer07 byte-identical accepted candidate06; SQL SHA256 `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`.
- Code/manifest copy nguyên bytes sang reviewer-owned control, không rebase, không copy sẵn generated results: **main packet64/64 actual exit0**, **main adapter57/57 exit0**.11syntax checks exit0; CLI default/explicit dry-run exit0 và4refusals exit1.
- Actual-root output/recipe escapes của Verdict05/06 đều reject CLI exit1/no plan. Custom runId/invocation control sinh plan đúng run,13env maps, mọi projected output thuộc runRoot. Env regression đã sửa **13/13**; cycle/unknown-dependency/step-executed/global-executed/global-R08 mutations Verdict06 nay reject exit1.
- Hash-before-import giữ đúng: tampered guard exit1, console marker không evaluate; alternate packetDir với owned draft/function metadata thành công. Exact seed05/06/backfill07 argv, cwd08, shell-string03 và function-module controls tiếp tục reject.
- EP-02 giữ CLOSED: cả09–11 producer env report = declared output; generated canonical Step10 expectation được accepted parser nhận với report đúng và reject foreign file. Full-envelope foreign Step10 spec fail, Step11calls0.
- **Full completion positive control PASS**. Cả27missing-field cases (9fields ×3journeys) và3minimal timedOut-only bypasses của reviewer06 nay fail, không downstream. Null stderr, wrong string stepId, present wrong types và full foreign run/invocation/report controls fail.
- Nested/normalized `counts:null` đã fail, giữ partial/invalid/conflicting/empty/malformed counts controls. Early brand external callbacks0; actual missing artifact blocks08–11; startup-error external shutdown1, journeys0; primary failure/cleanup và preservation delta giữ đúng.
- Provider-disabled main adapter **56/57 exit1**; policy-disabled và migration-binding-disabled main packet **63/64 exit1**; actual-containment-disabled main packet **62/64 exit1**. Từng suite có evidence riêng, không dùng mini runner.

[Copy provenance](../../work/phase7/local-integration-execution-packet-codex-review07/copy-provenance.json), [independent probes/commands/actual exits](../../work/phase7/local-integration-execution-packet-codex-review07/independent-probes.json), [supplemental probes](../../work/phase7/local-integration-execution-packet-codex-review07/supplemental-probes.json), [env13/13](../../work/phase7/local-integration-execution-packet-codex-review07/plan-env-audit.json), [custom context control](../../work/phase7/local-integration-execution-packet-codex-review07/custom-run-context-control.json). Mỗi subprocess có metadata/stdout/stderr riêng; composition cases có stages/counters riêng. Không chạy author helpers ghi evidence vào author path.

## EP-01 — P1 OPEN: Step01 exact contract bị bỏ; old missing-label witness lọt trở lại

`STEP_01_ACCEPTED_TEMPLATE` vẫn khai báo ở65 nhưng **không được dùng để so argv**. Validator344–368 chỉ kiểm vài blacklist/options/owner label/image; không còn exact template equality. Các mutations độc lập đều **valid:true, CLI actual exit0, emit success plan**:

- **Old missing-labels control** (Verdict02, đã reject đúng ở các vòng trước): bỏ các `--label`, `owner=...`, `runId=...` vẫn được nhận. `ownerLabels.length===0` không bị reject; runId label không được kiểm.
- Thêm unknown `--mount type=bind,source=D:/VAB AI,target=/reviewer-command-data-only` trước image.
- Container `--name` đổi thành `foreign-container`.
- Env argument `POSTGRES_DB=vab_integration_synthetic` đổi thành `POSTGRES_DB=foreign_database`.

Đây chỉ là manifest command **data** được generator emit; reviewer không gọi Docker, tạo mount/container hoặc chạm database. Không cần thêm blacklist `--mount` hay tên foreign; khôi phục exact accepted template hoặc full typed allowlist semantics cho toàn argv, ownership/name/env/publish/image.

[Old missing labels plan](../../work/phase7/local-integration-execution-packet-codex-review07/manifest-cases/old-missing-labels-control/execution-plan.json), [unknown option plan](../../work/phase7/local-integration-execution-packet-codex-review07/manifest-cases/step01-unknown-option-mount/execution-plan.json), [foreign name plan](../../work/phase7/local-integration-execution-packet-codex-review07/manifest-cases/step01-foreign-name/execution-plan.json), [foreign DB env plan](../../work/phase7/local-integration-execution-packet-codex-review07/manifest-cases/step01-foreign-db-env/execution-plan.json).

## EP-01 — P1 OPEN: 13 phần tử chưa chứng minh đủ13 unique step IDs

Thay step08 ở index8 bằng bản clone Step02, giữ13phần tử: validator vẫn valid và CLI exit0. Plan có **12unique IDs, duplicate02 và thiếu08**, nhưng vẫn công bố totalPlannedSteps13; journey09 vẫn phụ thuộc ID08 không có descriptor. `validateDag` dùng expected ID allowlist cho dependency nhưng chưa chứng minh dependency tồn tại trong actual manifest; Map ghi đè duplicate ID và thiếu check exact step set trước DAG.

[Step-set evidence](../../work/phase7/local-integration-execution-packet-codex-review07/step-set-evidence.json), [generated plan](../../work/phase7/local-integration-execution-packet-codex-review07/manifest-cases/duplicate-step02-missing-step08/execution-plan.json). Cần require mỗi accepted ID đúng1lần, không extra/missing, rồi kiểm dependencies với actual map, self/cycle/mandatory edges. Giữ DFS đã được khôi phục.

**Network schema regression hỗ trợ:** databaseIsolation `syntheticTargetPort:25432`, `loopbackAddress:'remote.invalid'` hoặc `forbiddenHostPort:9999` cũng accepted exit0. Dòng326 chỉ cấm targetPort5432; các non5432 target alias khác không được kiểm, loopback/forbidden declarations đã mất checks. DSN và networkIsolation chính vẫn đúng; không có network probe. Cần mọi field khai báo được hỗ trợ phải nhất quán, không bỏ qua alias sai chỉ vì DSN đúng. Cases và actual exits nằm trong independent-probes.json.

## EP-03 — P1 OPEN: present-invalid report metadata và non-journey completion

**Journey09/10/11:** từ full valid envelope, đổi đúng1field:

- **`reportFile:undefined`** vẫn PASS: property tồn tại nên qua required `in` check; provenance block lại bỏ qua undefined, và không có final string/equality assertion bắt buộc.
- **`stepId:null` / `stepId:7` / `stepId:undefined`** đều PASS: mismatch chỉ kiểm khi `typeof stepId==='string'`, required fields chỉ kiểm presence, không validate type/value cuối cùng.

Đủ12cases đều overall **success:true**; cases09 còn tiếp tục10/11. Không sửa accepted parser, defaults hoặc callback logic để tạo PASS. [Present-invalid field proof](../../work/phase7/local-integration-execution-packet-codex-review07/present-invalid-field-evidence.json) ghi riêng property presence/type và direct validator result vì JSON serialization tự bỏ field undefined; [flow09 reportFile undefined](../../work/phase7/local-integration-execution-packet-codex-review07/composition-step9-reportFile-present-undefined.json), [flow09 null stepId](../../work/phase7/local-integration-execution-packet-codex-review07/composition-step9-stepId-invalid-null.json). Cả3journeys và counters trong independent-probes.json.

**Non-journey process-backed steps:** required field matrix chỉ chạy trong nhánh journey;02–07 vẫn chấp nhận envelope thiếu termination metadata. Repro02/04 dùng exit0 + business booleans;03/06 dùng exit0 + completion marker;05 chỉ **`{exitCode:0}`**;07 exit0 + valid stdout counts. Cả6cases đều overall **success:true**, chạy đến journeys. Đây là requirement của Fix05/06 cho process completion, không yêu cầu function-only corpus/cleanup giả làm process.

[Bare seed-base exit](../../work/phase7/local-integration-execution-packet-codex-review07/composition-step05-bare-exit-only.json), [migration thiếu termination](../../work/phase7/local-integration-execution-packet-codex-review07/composition-step03-no-termination-fields.json), [DB predicates thiếu completion](../../work/phase7/local-integration-execution-packet-codex-review07/composition-step02-bare-exit-predicates.json). Cần common required termination schema cho01–07/09–11 theo binding, journey thêm strict string/equality provenance; present undefined/null không thay được valid value.

## Preservation và bước tiếp theo

Snapshot trước/sau **252src và3.430current protected files**, mọi historical snapshot gồm2656reviewer06/2031reviewer05/1444reviewer04/1157reviewer03/909reviewer02/785reviewer01/714offline06 đều không đổi; **0 added paths** trong src/scripts/e2e/drizzle. Author07/report07 và toàn bộ evidence cũ được bảo toàn trong tập snapshot, không tuyên bố toàn filesystem. [Preservation audit](../../work/phase7/local-integration-execution-packet-codex-review07/preservation-audit.json).

Chỉ inspected Node offline main suites/dry-run trên reviewer-owned copies, fake callbacks/EventEmitter/in-memory artifacts. Không DB/network/Docker/WSL/install/migration/seed/backfill/Next/browser/discovery/build/live AI, không sửa dirty source/config/canonical/evidence cũ; không branch/worktree/commit/push/reset/clean/stash/revert.

Tiếp theo [Gemini Fix07 prompt](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_07.md) cho packet08/report08, sửa tối thiểu và giữ đã đạt. EP-02 tiếp tục CLOSED đúng phạm vi; R08 canonical NOT VERIFIED/NOT READY, DB-backed bot/journeys thật NOT RUN; chưa cấp quyền hạ tầng.
