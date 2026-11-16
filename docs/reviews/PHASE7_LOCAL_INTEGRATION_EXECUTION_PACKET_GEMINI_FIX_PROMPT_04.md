# Prompt Gemini — Execution Packet / Fix04: complete contracts và independent expectations

Tiếp tục tại `D:\VAB AI`, giữ dirty checkout. Đọc AGENTS.md, [Verdict04](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_04.md), report04, [Fix03](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_03.md), Plan05 + Preflight Verdict05 SQL addendum và accepted Offline Verdict06. Đọc reviewer04 `independent-probes.mjs/.json`, `supplemental-probes.mjs/.json` và artifacts được verdict dẫn.

**Chỉ sửa các EP-01–03 còn mở trong packet/composition.** Tạo mới `work/phase7/local-integration-execution-packet05/` và `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_05.md`; nếu đã tồn tại dùng revision mới, không ghi đè. Không sửa packet04/report04/reviewer04 hoặc evidence cũ. Không sửa sáu accepted candidate files; OA/PFI/UI đã accepted giữ CLOSED đúng phạm vi. Không triển khai hạ tầng thật.

## Những phần đã đạt phải giữ

- Candidate6 bytes đúng reviewer candidate06, SQL SHA256 `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`.
- Hash cả6 files bằng Node fs/crypto trước candidate import; load module graph từ canonical validated packetDir; tampered marker không evaluate, alternate owned draft thành công. Không static import guard lại trước hash.
- Raw relocated copy suite chạy không sửa test/candidate bytes.13 steps/executed:false, DRY_RUN_ONLY, R08 NOT_VERIFIED_NOT_READY; function classification07B/12 và explicit clean env13/13.
- Producer report env bằng declared outputs cả09/10/11. Các invalid witnesses Verdict02/03 tiếp tục reject actual exit1, không emit success plan.
- Early branded context gate + accepted invariant revalidation trước callback; unbranded external callbacks0. Strict boolean02/04; required completion markers03/06; actual missing store artifact blocks08–11; startup error shutdown1, no journeys; primary failure + owned cleanup precedence.

## EP-01: explicit full command/schema contracts

Không thêm blacklist tên witness. Dùng contract table nhỏ, thực chất cho các fields có khả năng ảnh hưởng dispatch/write: binding type, executable, exact argv/Node import flags, cwd, shell:false, function module/export, declared paths và network declarations.

- Step01 ràng buộc executable `docker`, subcommand, exact approved image/env/name/labels/publish và toàn bộ allowed argv. Reject unknown flags, duplicate/conflicting ownership/name/publish, extra positional/image/commands. Unknown `--privileged`, foreign CID output và image/executable sai phải bị reject trước emit. Có thể chọn exact accepted template thay parser tổng quát; nếu hỗ trợ alternate syntax thì parse đủ semantics, reject ambiguity. Chỉ kiểm command data, không chạy Docker.
- Seed05/06 và fake backfill07 phải đúng Node entrypoint + accepted `--import` sequence và script args, không `.includes(acceptedScript)`. `['--eval','0',script]` phải reject ở mọi step liên quan. Giữ exact03/02/04/08 đã đạt. Validate shell:false và cwd theo từng accepted step, không nhận metadata mâu thuẫn với actual dispatch.
- Function07B/12 module phải canonical equality với file tương ứng bên trong validated packetDir, export đúng. Không filename substring. Thông tin CLI chưa implemented giữ PROPOSED/NOT_STANDALONE_CLI.
- Schema field network/appURL/port aliases phải required/optional rõ; validate tất cả supported declarations, reject conflict, không dùng `||`/`??` để che giá trị sai. Missing required appURL hoặc conflicting port alias phải fail.
- Resolve supported templates qua validated context rồi dùng accepted canonical path containment cho write/output/CID/report/storage/log paths và recipe destinations. Recipe chỉ được validate như data, giữ PROPOSED, không tạo run dir/junction/app-root. Reject unresolved/unknown templates và destination ngoài boundary. Đường dẫn `{runRoot}/logs/package.json` không được reject chỉ vì basename nếu phù hợp contract output cho step; dùng containment/equality theo vai trò file, không blacklist `package.json`/`-foreign`.
- Mọi invalid CLI case actual exit1, không success plan. Giữ mandatory dependencies/cycles/ownership; Step12 unwind unconditional theo phase.

## EP-02: canonical plan metadata dùng được bởi consumer

- Step10 expectedIdentities.file phải resolve về đúng owned draft của canonical packet. Arg/input/identity cùng file sau normalization; không còn literal `{packetDir}` trong field cần materialized. Alternate packetDir và relocated copy đều đúng.
- Dùng accepted builder `jsonReportFile` cho env/output/consumer report reference09–11. Cấp expectation/runId/invocationId/report reference từ validated plan/context độc lập, rồi consumer dùng cùng contract; không chỉ assert hai strings trong plan.
- Main test tạo passing report của đúng owned draft, dùng expectedIdentities lấy từ generated plan đưa vào accepted parser, phải PASS. Foreign report phải FAIL. Không sửa accepted parser/builder để khớp metadata sai.

## EP-03: completion envelope, nguồn counts và identity độc lập

- Định nghĩa completion envelope tối thiểu rõ ràng cho fake transports process-backed: actual exit, signal, timeout/interruption, stdout/stderr và report/artifact provenance cùng run/invocation. Fake happy defaults phải đúng schema. Không biến metadata vắng/invalid thành successful defaults.
- Có thể hỗ trợ aliases nhưng phân biệt property absent với property present/null/invalid, reject conflicts rồi normalize một lần. `actualExitCode:null,exitCode:0` phải fail. `timedOut:true` hoặc `interrupted:true` phải fail dù exits0. Cả09/10/11 áp dụng cùng validator.
- Dùng completion validation trước business predicates ở process-backed steps02/03/04/05/06/07 theo shared contracts. DB flags true kèm nonzero exit không PASS; migration marker đúng nhưng signal SIGTERM không PASS. Không đòi completion envelope process ở function-only callbacks không có process; schema phải theo binding type.
- Step10 expectation.file lấy từ validated canonical plan/owned draft, **không đọc từ actual report**. Foreign file `e2e/unapproved-admin.spec.ts` cùng line17/title/project/exits0 phải fail, Step11 calls0, owned cleanup đúng. Cũng kiểm foreign run/draft và unknown basename, không whitelist riêng tên witness.
- Counts: explicit rule cho raw stdout và normalized fake response. Reject stdout malformed khi nguồn process stdout là authoritative; reject conflicting top-level/nested/normalized counts, không chọn nhánh PASS. Nếu hỗ trợ normalized-only transport, khai báo loại response/provenance rõ. Giữ missing/failed/nonfinite/noninteger/negative/provenance gates. Cần fail trước downstream08–11.
- Giữ missing-artifact in-flow test và external callback counters; mọi error có assertions outcome + downstream0 + cleanup outcome, không chỉ một chuỗi message.

## Main-suite coverage và mutation evidence

Reviewer04 thấy bỏ policy gate vẫn main packet37/37 exit0. Khôi phục test invalid executionPolicy để suite thực phát hiện defect. `test-negative-mutation.mjs` phải thực hiện cả packet mutation như header mô tả; không chỉ adapter mutation.

Chạy positive main packet/adapter suite (adapter57/57 exit0), default/explicit dry-run,4 refusals, syntax và mọi residual/control reviewer04. Negative module copies:

- Provider-disabled main adapter56/57 actual exit1.
- Policy-check-disabled **main packet suite** FAIL + actual exit1; invalid-policy case bị phát hiện bằng outcome/CLI assertion.
- Migration-binding-disabled main packet FAIL + exit1. Đây là control phân biệt coverage, không thay thế policy mutation.

Mỗi suite commands/actual exit/stdout/stderr/JSON riêng, không ghi đè positive result. Mutation phải bỏ gate ở module rồi chạy chính main suite, không mini runner tự đặt exit1 hoặc test chỉ sửa input.

Report05 ngắn theo EP: phần đã giữ, residual đã sửa, limitations và evidence links/hash. Snapshot trước/sau252src + protected scripts/e2e/drizzle/config/canonical/dirty bytes và path-set; bảo toàn toàn bộ baseline714/785/909/1157/1444 và author/reviewer/report evidence cũ. Các counts là tập snapshot, không tuyên bố toàn filesystem. Chỉ thêm packet05/report05; helper copy/redirect trước chạy.

Không DB5432/15432/cloud/connect/network probes, migration/seed/backfill thật, Docker/WSL/system/dependency install/start/stop, Next/server/browser/Playwright discovery/build/broad suite/live AI, subagents, ACL changes, branch/worktree/commit/push/reset/clean/stash/revert. Không đọc env/credentials thật, không sửa src/scripts/e2e/drizzle/config/canonical CURRENT_STATE/Gates/baselines/promote. R08 NOT VERIFIED/NOT READY; sysadmin DEFERRED; Cases/logout/full API-audit/live AI và DB-backed bot/journeys thật chưa PASS. Hoàn tất fix offline và bàn giao Codex review; chưa yêu cầu hoặc thực thi hạ tầng.
