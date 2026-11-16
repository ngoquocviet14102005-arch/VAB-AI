# Prompt Gemini — Execution Packet / Fix07: restore Step01 contract, exact step set và common completion schema

Tiếp tục tại `D:\VAB AI`, giữ dirty checkout. Đọc AGENTS.md, [Verdict07](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_07.md), report07, Fix06, Plan05 + Preflight Verdict05 SQL addendum và accepted Offline Verdict06. Đọc reviewer07 `independent-probes.mjs/.json`, `supplemental-probes.mjs/.json`, `step-set-evidence.json`, `present-invalid-field-evidence.json`, `plan-env-audit.json` và các case được verdict dẫn.

Tạo mới `work/phase7/local-integration-execution-packet08/` và `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_08.md`; nếu tồn tại dùng revision mới. Không ghi đè packet07/report07/reviewer07/evidence cũ. **Chỉ sửa EP-01/EP-03 còn OPEN và regressions Verdict07 nêu. EP-02 CLOSED đúng phạm vi report binding/consumer identity; OA/PFI/UI accepted giữ CLOSED.** Không sửa6candidate modules/draft/SQL.

Sửa tối thiểu vào shared contracts hiện tại, không rewrite toàn generator/orchestration. Actual context containment, env13/13, DAG cycle, flags và journey missing-field checks vừa đạt phải giữ. Báo cáo dựa actual behavior, không coi test count tăng là proof contracts đầy đủ.

## EP-01: khôi phục Step01 exact contract đã mất

- `STEP_01_ACCEPTED_TEMPLATE` hiện có nhưng không được dùng để validate. Khôi phục exact executable/argv template equality hoặc parser allowlist đầy đủ tương đương. Ràng buộc subcommand/detach/name/owner label/runId label/publish/image và từng POSTGRES env arg. Reject unknown/duplicate/conflicting/missing options trước emit, không thêm blacklist riêng `--mount` hoặc foreign names.
- Old missing-labels control phải reject trở lại. Các data mutations unknown mount option, foreign container name và `POSTGRES_DB=foreign_database` phải CLI exit1/no plan. Positive accepted template exit0; `-e` Docker env hợp lệ vẫn accepted. Không chạy Docker để test.
- Main suite cần test generic unknown option và từng missing mandatory ownership/name/env condition; giữ privileged/cidfile/extra-publish/wrong-image/wrong-executable controls. Cùng contract table, không fixture-specific messages làm substitute semantics.

## EP-01: exact13step set trước DAG; nhất quán network declarations

- Require mỗi EXPECTED_STEP_ID đúng1lần, typed descriptors, không missing/extra/duplicate. `steps.length===13` không đủ. Clone02 thay08 phải fail; không emit plan thiếu server nhưng total13.
- Sau check actual set, validate dependencies typed array/string, actual-map existence, self/unknown/cycle/mandatory edges. Giữ DFS hiện tại, Step12 composition vẫn unconditional phase-aware unwind.
- Validate mọi supported databaseIsolation declaration: target port alias nếu có phải15432; loopback nếu có phải127.0.0.1; forbiddenHostPort nếu có phải5432; syntheticPort/appURL/DSN nhất quán. Không chỉ blacklist5432 hoặc kiểm truthiness khiến alias sai bị bỏ qua. Missing/optional schema rõ ràng; không im lặng bỏ field đã khai báo sai.
- Giữ strict global R08 NOT_VERIFIED_NOT_READY và all/each executed:false; invalid manifest không được sanitize thành false để né reject.

## EP-03: type/value validation cho required fields, common process schema

- Journey required matrix không dừng ở `field in res`. `reportFile` bắt buộc nonempty string, canonical equality với expected report của step và reportsDir containment; present undefined phải fail. `stepId` bắt buộc string đúng expected step; null/number/undefined phải fail. RunId/invocationId phải đúng type/value active context. Kiểm presence/type/value rồi mới accepted parser; không dùng type guard để bỏ qua mismatch ở nonstring fields.
- Repro trên cả09/10/11: full valid envelope, đổi đúng1field `reportFile:undefined`, `stepId:null`, `stepId:7`, `stepId:undefined`; mỗi case fail tại gate, downstream0 và owned cleanup đúng. Vì JSON làm mất undefined, lưu input property-presence/type summary hoặc test assertions trực tiếp để evidence rõ.
- Extract common required termination schema dùng cho mọi **process-backed01–07/09–11**: exit integer0 (aliases nếu hỗ trợ normalize/consistency rõ), signal null, timedOut/interrupted booleanfalse, stdout/stderr strings. Journey thêm provenance. Function-only07B/12 không phải process và không bị ép process metadata.
- Hiện branch nonjourney chỉ kiểm fields nếu present. Phải reject02/04 exit0+booleans nhưng thiếu envelope;03/06 exit0+marker nhưng thiếu termination;05 `{exitCode:0}`;07 exit0+counts nhưng thiếu termination. Happy defaults đã có full fields, giữ chúng; cập nhật fake negative fixtures từ full valid base rồi xóa/đổi đúng field để không fail ở unrelated gate.
- Giữ defect handling fail-closed; không cần ưu tiên exact error wording hơn required schema. Đảm bảo tests kiểm outcome/dispatch/cleanup, không chỉ message. Giữ mọi27missing-field và3minimal journey cases, wrong-type/foreign-provenance/null-exit/signal/timeout/interruption controls.
- Giữ present-null/undefined counts rejection, authoritative stdout và reconciliation với normalized fields. Nếu hỗ trợ normalized-only fake transport, khai báo schema/discriminator rõ theo Fix06; không dùng missing process stdout làm lý do tự bypass completion. Không thay accepted corpus validator/parser để nhận payload thiếu.

## Acceptance/preservation phải giữ

- Candidate6 byte-identical reviewer candidate06, SQL SHA256 `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`.
- Hash6 trước import, canonical packetDir/module graph/alternate owned draft, tampered marker không evaluate. Raw relocated suite chạy được, không sửa candidate/test logic để che lỗi.
- Actual-context containment cho output/recipe; custom runId/invocation positive control, env13/13 từ accepted builder; no process.env/.env fallback. Giữ shell false/cwd08 appRoot/exact02–08 argv/function07B/12 equality.
- EP-02 report filename producer/env/output09–11 bằng nhau, canonical Step10 expectation từ generated plan, parser nhận owned draft và reject foreign; composition expectation độc lập actual report.
- Brand gate external callbacks0; actual missing counts artifact blocks08–11; startup-error external shutdown1/journeys0; primary failure/cleanup/preservation precedence.

Chạy inspected main packet + adapter, syntax/default/explicit dry-run/4refusals và toàn bộ residual/control reviewer07. Giữ test cũ khi thêm coverage (baseline reviewer07 packet64/64, adapter57/57). Provider-disabled main adapter56/57 exit1; policy/migration/containment-disabled main packet FAIL actual exit1. Thêm một module mutation cho required termination gate hoặc restored Step01 exact gate, chạy **chính main packet suite** phải FAIL exit1. Không mini runner tự đặt exit1; mỗi suite command/actual exit/stdout/stderr/results riêng, không ghi đè clean.

Report08 ngắn theo EP-01/03/đã giữ/limitations, link evidence/hash. Snapshot SHA256 + path-set trước/sau252src và protected scripts/e2e/drizzle/config/canonical/dirty bytes; bảo toàn3430reviewer07 snapshot,2656reviewer06,2031reviewer05,1444reviewer04,1157reviewer03,909reviewer02,785reviewer01,714offline06 và toàn bộ author/reviewer/report evidence cũ. Tập snapshot không phải toàn filesystem. Chỉ thêm packet08/report08; helper copy/redirect trước chạy.

Không DB5432/15432/cloud/connect/network probes, Docker/WSL/system/dependency install/start/stop, migration/seed/backfill thật, Next/server/browser/Playwright discovery/build/broad suites/live AI, subagents, ACL changes, branch/worktree/commit/push/reset/clean/stash/revert. Không đọc env/credentials thật, sửa src/scripts/e2e/drizzle/config/canonical CURRENT_STATE/Gates/baselines/promote. R08 NOT VERIFIED/NOT READY, sysadmin DEFERRED, DB-backed bot/journeys thật NOT RUN; Cases/logout/full API-audit/live AI chưa PASS. Hoàn tất offline rồi bàn giao Codex review; chưa có quyền hạ tầng.
