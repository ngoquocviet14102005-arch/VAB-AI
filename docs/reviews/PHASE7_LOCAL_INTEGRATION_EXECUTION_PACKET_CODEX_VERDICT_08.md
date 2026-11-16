# Codex Verdict08 — Execution Packet08 / Fix07

14/11/2026, Asia/Saigon. Đầu vào [Gemini Report08](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_08.md), packet08 và Fix07 prompt.

**CHƯA CHẤP NHẬN toàn packet: EP-01 còn OPEN P2 ở dispatch binding type. EP-03 CLOSED cho common completion schema/provenance/counts đã yêu cầu; EP-02 tiếp tục CLOSED.** Các accepted OA/PFI/UI giữ nguyên đúng phạm vi. Chưa cấp quyền hạ tầng.

## Đã xác nhận đạt

- Candidate6 author08/control reviewer08 byte-identical accepted candidate06; SQL SHA256 `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`.
- Raw relocated copy không rebase, không copy generated plan/results: main packet **83/83 actual exit0**, adapter **57/57 exit0**. Syntax checks exit0; CLI default/dry-run exit0,4live flags exit1.
- Mọi witnesses Verdict07 (missing labels/unknown mount/foreign name/DB env/duplicate02-missing08/network aliases/present-invalid metadata/nonjourney bare exits) đã reject. Restored Step01 exact template và13unique step IDs/DAG/flags/network contracts đạt trong các probes.
- Actual/default/custom context containment,13/13 explicit clean env, hash-before-import, tampered marker không evaluate và valid alternate packetDir giữ đúng. Report producer/declared output equality09–11; generated owned Step10 expectation được parser nhận, foreign report bị reject.
- **EP-03 CLOSED:** common required termination gate từ chối02–07 thiếu fields; cả12present-invalid journey cases Verdict07 bị chặn.27missing-field cases,3minimal reports, null/invalid exits, signal/timeout/interruption/type/provenance controls tiếp tục fail; full valid-envelope positive cả3journeys PASS. Null/partial/invalid/conflicting counts bị reject; brand callbacks0, actual missing artifact blocks08–11, startup-error external shutdown1, primary failure/cleanup/preservation giữ đúng.
- Main adapter provider-disabled **56/57 exit1**; main packet policy-disabled **82/83 exit1**, migration-disabled **82/83 exit1**, containment-disabled **81/83 exit1**, Step01-template-disabled **79/83 exit1**. Mỗi suite riêng, chạy chính main suite.

[Independent probes/actual exits](../../work/phase7/local-integration-execution-packet-codex-review08/attempt02/independent-probes.json), [copy provenance](../../work/phase7/local-integration-execution-packet-codex-review08/attempt02/copy-provenance.json), [supplemental controls](../../work/phase7/local-integration-execution-packet-codex-review08/attempt02/supplemental-probes.json), [Step01 mutation](../../work/phase7/local-integration-execution-packet-codex-review08/attempt02/packet-step01-negative.meta.json).

Desktop update ngắt attempt đầu. Toàn bộ partial evidence được giữ nguyên ở reviewer08; hoàn tất review trong `attempt02/` mới, không ghi đè attempt đầu. Sáu candidate/code/test/manifest trong control copy giữ nguyên author bytes.

## EP-01 — P2 OPEN: binding type chỉ ràng buộc đúng Step03 và hai function steps

`validateManifestSchema` chỉ bắt buộc Step03 là `cli`,07B/12 là `function`. Các bước còn lại không có exact binding type contract; loop shell chỉ kiểm khi `bindingType==='cli'` hoặc falsy.

Reviewer đổi **duy nhất** bindingType của từng CLI step thành `function`, giữ executable/args/dependencies/outputs/env như positive manifest:

- Step03 bị reject exit1 (control đúng).
- **10steps01/02/04/05/06/07/08/09/10/11 đều valid:true, CLI actual exit0, emit plan có `bindingType:'function'` mà không có functionBinding.**

Đây là success plan với dispatch descriptor không thực thi được theo contract đã khai báo. Consumer phân loại theo bindingType không còn nhận đúng process-backed step. Không khẳng định command đó đã execute hoặc callback đã bị bypass trong actual integration: review chỉ emit dry-run command data.

[All11role probes](../../work/phase7/local-integration-execution-packet-codex-review08/attempt02/independent-probes.json), [Step05 bad-role plan](../../work/phase7/local-integration-execution-packet-codex-review08/attempt02/manifest-cases/cli-binding-as-function-05/execution-plan.json), [Step08 bad-role plan](../../work/phase7/local-integration-execution-packet-codex-review08/attempt02/manifest-cases/cli-binding-as-function-08/execution-plan.json).

Cần một expected-binding map cho13IDs: chỉ07B/12 là function,11IDs còn lại là cli; validate trước role-specific checks và emit. Reject unknown/null/wrong types thay vì default hóa descriptor mâu thuẫn. Không sửa modules/candidate hoặc mở lại EP-02/03 đã đạt.

## Preservation và tiếp tục tự động

Snapshot trước/sau:252src và4324protected files, mọi previous snapshots gồm3430reviewer07/2656reviewer06/2031reviewer05/1444reviewer04/1157reviewer03/909reviewer02/785reviewer01/714offline06 giữ nguyên;0added paths trong src/scripts/e2e/drizzle. [Preservation audit](../../work/phase7/local-integration-execution-packet-codex-review08/preservation-audit.json). Đây là tập snapshot, không toàn filesystem.

Chỉ inspected offline Node suites/dry-run trên copies, fake callbacks/EventEmitter/in-memory artifacts. Không DB/network/Docker/WSL/install/migration/seed/backfill/Next/browser/discovery/build/live AI; không thay dirty source/config/canonical/evidence cũ; không branch/worktree/commit/push/reset/clean/stash/revert.

Tiếp theo dùng [Fix08 prompt](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_08.md) cho packet09/report09, sửa duy nhất role contract còn mở. Người dùng đã cho phép phối hợp tự động qua Antigravity trong phiên này. R08 canonical NOT VERIFIED/NOT READY và DB-backed bot/journeys thật NOT RUN vẫn giữ nguyên.
