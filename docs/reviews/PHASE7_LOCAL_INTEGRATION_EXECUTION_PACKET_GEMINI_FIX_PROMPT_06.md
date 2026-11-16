# Prompt Gemini — Execution Packet / Fix06: actual context và mandatory schema; restore regressions

Tiếp tục tại `D:\VAB AI`, giữ dirty checkout. Đọc AGENTS.md, [Verdict06](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_06.md), report06, Fix05, Plan05 + Preflight Verdict05 SQL addendum và accepted Offline Verdict06. Đọc reviewer06 `independent-probes.mjs/.json`, `supplemental-probes.mjs/.json`, `canonical-boundary-evidence.json`, `plan-env-audit.json` và các composition cases được verdict dẫn.

Tạo mới `work/phase7/local-integration-execution-packet07/` và `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_07.md`; nếu tồn tại dùng revision mới. Không ghi đè packet06/report06/reviewer06 hoặc evidence cũ. **Chỉ sửa EP-01/EP-03 còn OPEN và các regressions được Verdict06 nêu. EP-02 CLOSED đúng phạm vi report binding/consumer identity; OA/PFI/UI accepted giữ CLOSED đúng phạm vi.**

Ưu tiên sửa tối thiểu tại packet contracts, không rewrite lại toàn bộ generator/orchestration. Packet06 đã sửa đúng nhiều witnesses; phải giữ các controls đó khi sửa residual. Không sửa sáu candidate modules/draft/SQL đã accepted.

## EP-01: một context cho validate và emit

1. Verify pinned6 files bằng Node fs/crypto trước candidate import. Có thể validate raw schema/policy trước import. Sau hash, import từ canonical validated packetDir, tạo branded context cho **đúng runId/invocation được dùng trong generated plan**, resolve/check paths bằng context đó và emit cùng data đã validate. Không dùng `p7-synth-run-validate` hay root tạm để chứng minh containment cho một root thực khác. Cùng module graph/private brand; valid alternate packetDir và tampered-marker controls giữ đúng.
2. Check accepted segment containment/equality sau resolution đối với write/output/log/report/storage/CID/recipe destinations. Invalid output `{runRoot}/../p7-synth-run-validate/step02.log` và recipe `{appRoot}/../../p7-synth-run-validate/recipe.json` phải reject theo actual runRoot. Không blacklist riêng provisional name, không cấm mọi `..` thay canonical proof. Nếu recipe giữ templates vì PROPOSED, validate resolved projection bằng context thực trước emit; không tạo run dirs/app-root/junction.
3. Giữ shell invalid type/value reject, cwd08 chính xác owned appRoot, bindingType đúng từng step, exact executable/argv cho01–08, function module/export07B/12. Unknown/unresolved/malformed template không được còn trong fields cần materialized; giữ benign owned output case.

## EP-01 regressions: khôi phục đầy đủ controls đã đạt

- **Env13/13:** dùng accepted `g.buildChildEnv` để cấp explicit clean env cho mọi non-journey step; journeys vẫn dùng accepted buildSpawnPlan env và jsonReportFile. `envContract` text không thay map thực trong plan. Không inherit env thật, không đọc `.env`/credentials. Assert map hiện diện ở cả13steps, exact synthetic DSN, fake providers/ProfileB/storage/run-owned output theo accepted context; giữ07B/12 function classification.
- **DAG:** validate dependencies là typed ID array, unknown/self/cycle và mandatory edges. Cycle01↔02 và `STEP-UNKNOWN` phải fail; Step12 vẫn phase-aware unconditional unwind trong composition, không vì dependency server chưa start mà bỏ cleanup.
- **State flags:** required `allStepsExecuted === false` và `every step.executed === false`; manifest true/missing/invalid phải reject, không sanitize false để che input sai. Generated flags false giữ nguyên.
- **Global R08:** chỉ chấp nhận `NOT_VERIFIED_NOT_READY`, không chấp nhận `NOT_APPLICABLE` ở global canonical status. Giữ status NOT_APPLICABLE cho những step không liên quan theo accepted contract nếu cần; không đổi canonical repo docs.
- Main suite phải có negative CLI/schema tests cho tất cả regression trên. Không bỏ tests cũ để giữ total49; tổng có thể tăng.

## EP-03: required field matrix thay presence heuristics

Viết một required-fields/type matrix nhỏ cho process completion và journey report provenance. Không tiếp tục thêm heuristic `timedOut OR runId` hoặc optional checks từng field.

- Process-backed results: actual valid integer exit (nếu có aliases thì normalize một lần và reject present-null/invalid/conflict), **required** signal/null, timedOut boolean, interrupted boolean, stdout/stderr string. Missing khác với valid null tại những field cho phép null. `stderr:null` phải fail theo string contract; signal phải có value null cho successful completion, timeout/interruption false.
- Journey09/10/11 còn require runId/invocationId/reportFile/stepId đúng active context và expected step/report from accepted builder. Không cho thiếu một field chỉ vì field khác present. `stepId:'STEP-FOREIGN'` fail dù report nội dung đúng. Canonical equality và reportsDir containment giữ đúng; accepted parser chỉ được gọi sau schema/provenance gate.
- Full happy defaults/fake simulation phải cung cấp required envelope; Packet06 defaults đã có nhiều phần đúng, giữ chúng. Không làm negative cases fail vì fixture thiếu unrelated field. Mỗi negative bắt đầu từ **full valid envelope** rồi xóa/đổi đúng1field; positive đầy đủ phải PASS trên cả3journeys.
- Repro tối thiểu bare report + `exitCode:0,timedOut:false` phải FAIL cả09/10/11. Từ full envelope xóa signal/timedOut/interrupted/stdout/stderr/runId/invocationId/reportFile/stepId từng case phải fail tại gate và không dispatch downstream. Giữ present wrong-type, foreign run/invocation/report, null/conflicting/nonzero/signal/timeouts controls.
- Function-only callbacks không bị ép thành process. Không thêm real process executor, DB connection hay file I/O ngoài work-owned fake artifacts để thỏa schema.

## Counts: absent vs present-invalid rõ ràng

- Giữ stdout empty/malformed/partial/numeric-type/conflicting top/nested/normalized cases đã sửa. Representation declared `counts:null` hoặc `counts:undefined` không được tự coi absent rồi chọn bộ khác PASS. Nếu field không có thì chỉ cho alternative theo explicit selected schema, không tùy truthiness.
- stdout valid top-level counts + nested counts:null phải fail; valid stdout + normalized res07.counts:null phải fail. Giữ valid top-level-only, nested-only hoặc normalized-only theo schema được công bố làm positive controls. Nếu hỗ trợ normalized-only, phải có discriminator/provenance rõ theo Fix05, không ngầm suy từ stdout missing.
- Runner counts envelope chỉ được tạo sau completion/counts validation, giữ runId/stepId/invocationId/createdAt/top-level counts đúng accepted corpus contract. Actual missing artifact injection trong flow vẫn chặn08–11.

## Acceptance và bàn giao

Giữ candidate6 bytes identical reviewer candidate06, SQL SHA256 `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`. Giữ EP-02 report env/output equality09–11, canonical expected identity từ plan, accepted parser nhận owned draft và reject foreign, composition expectation độc lập với actual report.

Chạy inspected main packet + adapter suites, syntax, default/explicit dry-run,4refusals, raw relocated copy và alternate packetDir. Tái hiện mọi residual/control reviewer06 với actual exits/counters/cleanup outcomes. Main adapter57/57 exit0; provider-disabled56/57 exit1; policy-disabled/migration-binding-disabled/containment-disabled main packet phải FAIL actual exit1. Mutation phải sửa module rồi chạy **chính main suite**, không mini runner tự đặt exit1. Mỗi suite commands/stdout/stderr/meta/results riêng, không ghi đè clean result.

Report07 ngắn theo phần đã giữ/EP-01/EP-03/limitations, link evidence và hashes. Snapshot SHA256 + path-set trước/sau252src, protected scripts/e2e/drizzle/config/canonical/dirty bytes; bảo toàn2656reviewer06 snapshot,2031reviewer05,1444reviewer04,1157reviewer03,909reviewer02,785reviewer01,714offline06 và toàn bộ author/reviewer/report evidence cũ. Counts là tập snapshot, không toàn filesystem. Chỉ thêm packet07/report07; copy/redirect helper trước chạy.

Không DB5432/15432/cloud/connect/network probes, Docker/WSL/system/dependency install/start/stop, migration/seed/backfill thật, Next/server/browser/Playwright discovery/build/broad suites/live AI, subagents, ACL changes, branch/worktree/commit/push/reset/clean/stash/revert. Không đọc env/credentials thật, sửa src/scripts/e2e/drizzle/config/canonical CURRENT_STATE/Gates/baselines/promote. R08 NOT VERIFIED/NOT READY, sysadmin DEFERRED, DB-backed bot/journeys thật NOT RUN; Cases/logout/full API-audit/live AI chưa PASS. Hoàn tất offline rồi bàn giao Codex review; chưa có quyền hạ tầng.
