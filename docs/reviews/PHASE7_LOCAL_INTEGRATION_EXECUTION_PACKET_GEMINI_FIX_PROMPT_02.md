# Prompt Gemini — Execution Packet / Fix02, residual cases only

Tiếp tục tại `D:\VAB AI`, giữ dirty checkout. Đọc AGENTS.md, [Verdict02](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_02.md), [report02](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_02.md), Plan05 + Preflight Verdict05 SQL addendum và Offline Verdict06. Đọc `independent-probes.json`/`residual-controls.json` cùng các composition audits trong `work/phase7/local-integration-execution-packet-codex-review02/`.

**Chỉ sửa residual EP-01–03.** Checksum/canonical packetDir,13IDs, default dry-run/refusal, các source titles/personas, Playwright output mapping, happy/failure-journey finally và artifact provenance controls đã có phải giữ. OA-01–05 vẫn CLOSED; không chỉnh6 accepted candidate files để né lỗi caller. Không chuyển sang cài/chạy container hoặc integration từ đề xuất trong report02.

Tạo `work/phase7/local-integration-execution-packet03/` và `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_03.md` mới; nếu tồn tại dùng revision mới. Giữ toàn bộ packet01/02, reviewer evidence và reports cũ. Copy6 candidate files byte-identical từ accepted reviewer-candidate06; giữ cùng module instance cho branded context, SQL hash `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`.

## EP-01: reject sáu manifest bypass đã có witness

1. Dùng accepted exact DSN validator và bắt buộc đủ fields ở mọi network declaration; không substring `:15432/`, không cho declared sections mâu thuẫn. DSN duy nhất `postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic`; appURL `http://127.0.0.1:3000`.
2. Validate required dependency sets theo accepted step contracts, không chỉ DAG tồn tại/không cycle. Bỏ07B khỏi Step08 phải reject. Step12 khai báo unconditional phase-aware unwind, không chờ mọi success dependency khi có failure.
3. Parse structured argv; chỉ một loopback publish `127.0.0.1:15432:5432`, tên theo runId, owner/runId labels và capture-CID contract bắt buộc. Reject extra publish/bind qua mọi spelling được cho phép, gồm witness `--publish=127.0.0.1:5432:5432`; option không được hỗ trợ phải reject, không thử blacklist substring. Không chạy Docker để test điều này.
4. Validate run-owned write/output containment cho mọi bước, không chỉ Playwright. Step02 outputs=repo/package.json phải reject. Binding Step03 phải đúng migrate.mjs, Step04 đúng check-database.mjs/predicates; một valid-looking missing/foreign script phải reject.
5. Manifest không được ghi đè accepted command/env/path contracts mà generator vẫn nhận success. Có thể dùng một explicit contract table làm nguồn chung cho validator/generator/composition; scope hẹp, không refactor core adapters. Mỗi invalid case CLI actual exit1, không xuất success plan. Giữ empty/policy/hash/SQL/cycle/duplicate/refusal controls đã đạt.

## EP-02: phân biệt exported function và CLI thực

- Step07B/12 hiện `node corpus-verifier.mjs`/`node result-and-preservation-guards.mjs` từ repoRoot đều không tồn tại. Sửa binding thành function với exact packet-owned module + export + DI/schema/inputs/outputs, hoặc một work-owned wrapper có main thật. Không chỉ đổi sang absolute library filename rồi coi đã runnable.
- Nếu chưa có CLI/live binding, ghi bindingState BLOCKED/PROPOSED rõ, tách khỏi implementationState của library đã đạt. Không cần implement live transports ở lượt này. Không tạo root scripts hoặc promote.
- General steps phải có explicit clean env maps từ accepted buildChildEnv/current runContext, cùng args/cwd/shell, stdout/stderr/meta/JSON routes và current-run artifact ownership. Chỉ dùng synthetic values, không đọc `.env` hay inherit ambient secrets. Không giữ duy nhất tên `CLEAN_ALLOWLIST_...` làm bằng chứng binding hoàn chỉnh.
- Giữ Step03 migrate.mjs, Step04 check-database.mjs +3 strict predicates; Step09 chat:2, Step11 auth:15 + documents:78 dùng employee. Resolve owned admin draft theo packet mới để guard target/expected identity cùng canonical file; admin/profile và appRoot recipe vẫn PROPOSED, không tạo appRoot/junction hay chạy discovery.

## EP-03: dùng evidence từ result, unwind cả startup failure

- Định nghĩa fake transport step-result schema gồm actual exitCode/signal/stdout/stderr và report/artifact references cần thiết. Không giả định actualExitCode0 ở caller. Dùng schema đó trên cùng orchestration path cho happy và failure tests; bare/missing metadata không được coi PASS.
- Step07 wrapper phải parse counts từ stdout JSON của `scripts/embed-backfill.ts` hoặc từ một normalized result có provenance/parser rõ ràng. Không fallback ready1/skipped0/failed0 từ exit0; thiếu/invalid/ambiguous counts phải fail trước Step08. Stdout `{ready:0,skipped:0,failed:2}` phải fail, không tạo success envelope. Chỉ sau strict counts/result validation mới viết current-run/invocation envelope vào owned artifact store;07B đọc lại qua accepted validators.
- Step02/04 boolean predicates bắt buộc `=== true`, không chấp nhận chuỗi `"false"`/số1. Giữ đầy đủ step-specific success evidence như exit status + required output marker trong accepted contracts, không suy readiness từ truthiness/exit0 đơn lẻ.
- Journeys09/10/11 lấy actual exit từ fake process result và truyền trực tiếp accepted parser; passing report kèm exit1/null/signal/missing exit đều fail và không dispatch journeys sau như PASS. Không sửa parser để nhận metadata thiếu.
- Nhận/ghi ownership child ngay khi fork hoặc từ failed start result có handle; finally kiểm mọi owned child, không chỉ child của success start. Case child emit error trước readiness phải journeys0, stop/kill đúng handle owned và ghi outcome. Không kill-by-port/name/PID không journal. Xử lý riêng child đã exit và child vẫn cần stop; partial acquisition không được biến thành N/A.
- Giữ primary error khi cleanup cùng lỗi; cleanup/preservation vẫn thực hiện đúng phase. Audit resource-by-resource, counters lấy từ callback thực gọi, không cộng hai lần một shutdown message; Stage12 reached không tự chứng minh cleanup PASS.

## Targeted verification và bàn giao

Thêm chính các reviewer witnesses vào packet suite:6 manifest bypass; missing counts; stdout failed counts; passed report/nonzero actual exit; truthy false schema; failed startup có owned child. Mỗi case phải kiểm outcome, downstream counters0 và cleanup targets/outcomes. Giữ happy path, failed journey, failed corpus, missing/malformed/wrong-run artifact, cleanup failure + simultaneous primary/cleanup failure controls.

Lưu syntax/default dry-run/refusal + targeted suite actual exits/stdout/stderr/results riêng; packet positive suite exit0. Bỏ một packet validation/gating/unwind guard trên copy riêng rồi chạy chính packet suite, yêu cầu FAIL + actual exit1; không gọi test sửa manifest là defective-module main-suite mutation. Adapter main57/57 exit0 và provider-disabled copy56/57 exit1 giữ nguyên, không overwrite suite evidence lẫn nhau.

Report nêu từng EP residual đã đóng bằng evidence nào, provenance hashes, binding còn PROPOSED/BLOCKED, prerequisite UNKNOWN/NOT READY với timestamp/provenance. Không ghi observation cũ là vừa đo lại. Chưa xin/chấp nhận quyền Docker/infra; chỉ bàn giao Codex review sau fix offline. Canonical R08 vẫn NOT VERIFIED/NOT READY; sysadmin DEFERRED; Cases/logout/full API-audit/live AI và DB-backed bot chưa được nhận PASS.

Snapshot SHA-256 + path-set trước/sau bảo toàn252src và protected scripts/e2e/drizzle/config/canonical/dirty bytes; baseline714/785/909 và toàn bộ packet/reviewer evidence cũ phải nguyên vẹn. Chỉ thêm packet03/report03. Copy/redirect helper ghi output trước khi chạy, không ghi lại lịch sử.

Không DB5432/15432/cloud/connect/network probes, migrations/seed/backfill, Docker/WSL/system/dependency install/start/stop, Next/server/browser/Playwright discovery/build/broad suite/live AI, subagents, ACL changes, branch/worktree/commit/push/reset/clean/stash/revert. Không sửa source/config/canonical CURRENT_STATE/Gates/baselines hay promote scripts/e2e.
