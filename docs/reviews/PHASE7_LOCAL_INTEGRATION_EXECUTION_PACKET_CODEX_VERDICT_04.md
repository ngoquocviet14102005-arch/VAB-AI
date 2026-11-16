# Codex Verdict04 — Execution Packet04 / Fix03

13/11/2026, Asia/Saigon. Đầu vào: [Gemini Report04](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_04.md), packet04 và [Fix03 prompt](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_03.md).

**CHƯA CHẤP NHẬN Packet04. EP-01–03 vẫn OPEN với residual/regression dưới đây.** Các witness cụ thể của Verdict03 đã sửa đúng; không đồng nghĩa toàn bộ shared contracts đã đạt. OA-01–05 giữ CLOSED cho accepted reviewer candidate06, PFI/UI giữ trạng thái đã chấp nhận đúng phạm vi. Review này không cấp quyền chạy hạ tầng hoặc integration thật.

## Phần đã xác nhận đạt

- Sáu candidate files tại author04 và control reviewer04 byte-identical accepted candidate06; SQL SHA-256 `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`.
- Copy code/manifest nguyên trạng sang reviewer-owned control: main packet **37/37, actual exit0**, main adapter **57/57, exit0**. Không rebase metadata, không sửa test/candidate bytes, không copy sẵn execution-plan hay test result của author. Relocation nay chạy được.
- Syntax các `.mjs` trong control exit0; CLI default/explicit dry-run exit0; bốn cờ `--run/--execute/--live/--apply` exit1.
- Sáu manifest controls Verdict02 và bốn invalid manifest witnesses Verdict03 đều reject actual exit1, không sinh plan. Valid alternate packetDir với owned draft/function metadata sinh plan exit0. Candidate guard bị thêm console marker đổi hash: exit1, marker không evaluate.
- Cả ba report producer env09/10/11 bằng declared `outputs[0]`. Lỗi filename EP-02 ở Verdict03 đã sửa.
- Missing/both-null/signal/conflicting exits cũ đều fail trên **cả ba** journeys09/10/11. Context spread clone bị chặn trước Step01; external fake transport/DB/fork/cleanup callback counter **0**. `g.isRunContext` cũng gọi invariant revalidation trong accepted guard, nên không thiếu riêng bước revalidation.
- Step02/04 chuỗi `"false"`, missing migration/Phase5B marker, missing/failed counts đều fail; actual missing store artifact chặn08–11. Startup-error fake child nhận shutdown đúng **1** lần theo external counter, journeys0. Happy composition shutdown1.
- Provider-disabled copy chạy main adapter **56/57, exit1**. Bỏ migration-binding check ở copy riêng chạy chính main packet **36/37, exit1**.

[Copy provenance](../../work/phase7/local-integration-execution-packet-codex-review04/copy-provenance.json), [independent probes và command metadata](../../work/phase7/local-integration-execution-packet-codex-review04/independent-probes.json), [supplemental probes](../../work/phase7/local-integration-execution-packet-codex-review04/supplemental-probes.json). Mỗi subprocess có `.meta.json`, `.stdout.log`, `.stderr.log` riêng; các composition cases có JSON stages/counters riêng. Scripts reviewer ghi rõ mutation, không execute manifest command data.

## EP-01 — P1 OPEN: command/schema validation chưa complete

`entrypoint.mjs:317–384` chỉ thu publish/labels/name, không reject unknown/duplicate options và không ràng buộc executable/image. Các mutations độc lập sau đều **valid:true, CLI exit0, có execution-plan**:

- Step01 executable đổi sang `unexpected-executable`, hoặc image đổi `unapproved/image:latest`.
- Thêm `--privileged`; thêm ownership label mâu thuẫn `owner=foreign`; thêm `--cidfile D:\VAB AI\outside-run-cid.txt`.
- Step03 `shell:true`, hoặc cwd đổi sang một thư mục khác với repo cwd được duyệt.
- Step05/06/07 args đổi thành `['--eval','0',acceptedScript,...]` (07 giữ token `--fake`). Dòng434/439/444 vẫn dùng `.includes`, nên lỗi entrypoint semantics đã sửa ở03 nhưng còn nguyên ở seed/backfill.
- Step07B function module đổi sang `D:\VAB AI\foreign\corpus-verifier.mjs`: dòng455 chỉ kiểm filename substring, plan vẫn trỏ module ngoài validated packet.

Đây chỉ là command data trong offline dry-run; **không Docker/eval/seed/backfill nào được execute**. Điều cần sửa là không phát hành plan thành công với command binding ngoài contract.

Network declarations vẫn có nhánh ưu tiên che xung đột: `dbIso.syntheticTargetPort ?? dbIso.syntheticPort` ở253 chấp nhận alias `syntheticPort:5432` khi targetPort15432; `net.appUrl || dbIso.appUrl` ở270 chấp nhận DB appURL khác và network appURL missing. Cần schema quyết định field nào required/optional; mọi declaration được hỗ trợ phải nhất quán, không lấy field hợp lệ để che field sai.

Containment ở392–406 vẫn là template prefix + blacklist, chưa dùng accepted canonical containment: unknown template trong `{runRoot}/{unknownRoot}/step02.log` được emit nguyên dạng; recipe copied config destination đổi về repo `package.json` cũng được nhận và giữ trong plan. Ngược lại `{runRoot}/logs/package.json` bị reject chỉ vì basename dù nằm trong run-owned directory. Không khẳng định đã khai thác được output traversal; bằng chứng là recipe/write destinations chưa được validate và blacklist chưa đáp ứng contract đã yêu cầu. Recipe vẫn PROPOSED, reviewer không materialize đường dẫn/junction nào.

[Manifest cases + actual exits](../../work/phase7/local-integration-execution-packet-codex-review04/independent-probes.json), [foreign CID command plan](../../work/phase7/local-integration-execution-packet-codex-review04/manifest-cases/step01-foreign-cidfile/execution-plan.json), [eval seed plan](../../work/phase7/local-integration-execution-packet-codex-review04/manifest-cases/step05-eval-token/execution-plan.json), [recipe destination case](../../work/phase7/local-integration-execution-packet-codex-review04/manifest-cases/recipe-foreign-destination/execution-plan.json).

## EP-02 — P2 OPEN: report filename đã sửa, identity metadata chưa resolve

`entrypoint.mjs:554` copy `step.expectedIdentities` nguyên dạng vào plan. Step10 args/input đã trỏ owned draft của canonical packet, nhưng expected identity vẫn là **`{packetDir}/admin-phase7-smoke.spec.draft.ts`**, kể cả trong author `execution-plan.json`.

Reviewer đưa passing report của đúng owned draft và expected identities lấy từ generated plan vào accepted parser: **passed:false / identity mismatch**. Chỉ resolve expected identity file về canonical owned draft, giữ report/parser nguyên bytes: **passed:true**. Vì vậy equality producer/output đã đạt nhưng kế hoạch chưa cấp được contract định danh nhất quán cho consumer.

[Consumer reproduction](../../work/phase7/local-integration-execution-packet-codex-review04/step10-plan-consumer.json), [control plan](../../work/phase7/local-integration-execution-packet-codex-review04/control/execution-plan.json). Cần một nguồn canonical expectations từ validated plan, đồng nhất args/input/file identity/report path và provenance run/invocation; không lấy expectation từ actual report để né mismatch.

## EP-03 — P1 OPEN: completion schema còn chấp nhận trạng thái lỗi; Step10 tự xác nhận identity

`orchestration.mjs:24–50` chỉ kiểm hai exit aliases và signal. Cả ba journeys09/10/11 đều overall **success:true** với:

- `actualExitCode:null, exitCode:0` (field actual có giá trị null được coi như absent rồi dùng alias0).
- `actualExitCode:0, exitCode:0, timedOut:true`.
- `actualExitCode:0, exitCode:0, interrupted:true`.

Defaults chỉ thêm exits vào bare report, vẫn không có completion envelope bắt buộc cho stdout/stderr, termination và report/artifact provenance. Schema cần phân biệt field vắng với field có nhưng invalid; normalize aliases nhất quán, không bỏ qua timeout/interruption hoặc metadata lỗi.

Validator chưa áp dụng chung cho process-backed steps: Step02 booleans true kèm exitCode1 vẫn overall PASS; migration exit0 + completion marker + signal SIGTERM cũng PASS. Đây là fake result injection; không có DB query hay migration thật.

**Step10 identity regression:** dòng562 lấy expected `file` từ `step10Report.suites[0].specs[0].file`, rồi đưa chính file ấy vào expected identity. Report `e2e/unapproved-admin.spec.ts` giữ line/title/project hợp lệ + exits0 vẫn overall PASS và tiếp tục11. Accepted parser không bị sửa; composition đã đưa expectation do actual report tự chọn. Cần expectation độc lập từ canonical packet plan/owned draft.

Counts vẫn không fail khi nguồn mâu thuẫn/invalid: stdout JSON có top-level failed0 nhưng nested counts.failed2 cho PASS (ưu tiên top-level ở65); stdout malformed cùng fallback counts hợp lệ cũng PASS (86). Cần provenance/source rule rõ, reject ambiguous/conflicting sources thay vì chọn nguồn PASS.

[Step09 timeout](../../work/phase7/local-integration-execution-packet-codex-review04/composition-step9-timeout-with-zero-exit.json), [Step10 foreign identity](../../work/phase7/local-integration-execution-packet-codex-review04/composition-step10-foreign-report-identity.json), [migration signal](../../work/phase7/local-integration-execution-packet-codex-review04/composition-migration-signal-with-marker.json), [Step02 nonzero](../../work/phase7/local-integration-execution-packet-codex-review04/composition-db-nonzero-with-true-predicates.json), [counts conflict](../../work/phase7/local-integration-execution-packet-codex-review04/composition-counts-conflicting-nested-stdout.json), [malformed stdout fallback](../../work/phase7/local-integration-execution-packet-codex-review04/composition-counts-malformed-stdout-with-fallback.json). Đủ21 exit mutations09–11 và counters có trong independent-probes.json.

## Acceptance coverage: policy-disabled module không bị main suite phát hiện

Reviewer bỏ đúng check `manifest.executionPolicy !== "DRY_RUN_ONLY"` trong entrypoint copy rồi chạy **chính main packet suite**: **37/37, actual exit0**. CLI copy này nhận manifest `UNAPPROVED_POLICY`, emit plan exit0. Đây là kiểm soát hồi quy đã mất so với reviewer03; `test-negative-mutation.mjs` author04 mô tả packet mutation trong header nhưng thân file chỉ chạy adapter control/provider mutation.

Bản migration-check-disabled riêng fail36/37 exit1 xác nhận main suite có thể phát hiện một số defect; không thay thế việc phát hiện policy defect. Cần giữ cả hai controls và thêm tests cho residual contracts trên, mỗi suite artifacts riêng.

[Policy-disabled main suite](../../work/phase7/local-integration-execution-packet-codex-review04/packet-negative-results.json), [actual suite exit0](../../work/phase7/local-integration-execution-packet-codex-review04/packet-negative.meta.json), [invalid-policy CLI exit0](../../work/phase7/local-integration-execution-packet-codex-review04/disabled-policy-invalid-manifest.meta.json), [migration mutation exit1](../../work/phase7/local-integration-execution-packet-codex-review04/packet-migration-negative.meta.json).

## Preservation và bước tiếp theo

Snapshot trước/sau: **252src**, **1.444 current protected files**, toàn bộ snapshots trước (bao gồm1157 reviewer03 /909 reviewer02 /785 reviewer01 /714 offline06) không đổi; **0 added paths** trong src/scripts/e2e/drizzle. Author04/report04 và toàn bộ evidence cũ nằm trong tập bảo toàn; đây không phải assertion toàn filesystem. [Preservation audit](../../work/phase7/local-integration-execution-packet-codex-review04/preservation-audit.json).

Chỉ đọc/hash files và chạy inspected Node offline harness/dry-run trên reviewer-owned copies; EventEmitter child/fake DB callbacks/in-memory artifacts, không app process. Không DB/network/Docker/WSL/install/migration/seed/backfill/Next/browser/discovery/build/live AI; không thay dirty source/config/canonical state/evidence cũ. Không branch/worktree/commit/push/reset/clean/stash/revert.

Tiếp theo dùng [Gemini Fix04 prompt](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_04.md) cho packet05/report05. R08 giữ NOT VERIFIED/NOT READY, DB-backed bot/journeys thật vẫn NOT RUN; chưa có quyền khởi tạo hạ tầng.
