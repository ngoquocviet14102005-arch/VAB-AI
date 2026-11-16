# Prompt Gemini — Execution Packet / Fix03: contracts, import ordering, result schema

Tiếp tục tại `D:\VAB AI`, giữ dirty checkout. Đọc AGENTS.md, [Verdict03](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_03.md), [report03](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_03.md), Plan05 + Preflight Verdict05 SQL addendum, Offline Verdict06; đọc reviewer03 independent-probes.json và các case artifacts được verdict dẫn.

**Chỉ sửa EP-01–03 còn mở.** Các witness của Verdict02 đã sửa phải giữ; OA-01–05 vẫn CLOSED cho accepted candidate06. Không refactor/chỉnh6 candidate modules, không chuyển sang infra hoặc integration execution. Tạo mới `work/phase7/local-integration-execution-packet04/` và `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_04.md`; nếu tồn tại dùng revision mới. Không ghi đè packet/reviewer/report cũ.

Lần này dùng explicit shared contracts/schema cho lớp packet thay vì thêm blacklist hoặc điều kiện chỉ nhận diện tên fixture cũ. Không cần tổng quát thành framework; một contract table nhỏ cho13steps và một result validator chung là đủ.

## EP-01 — Validation thực chất và load đúng packet sau checksum

- Candidate imports phải deferred sau khi Node fs/crypto đã verify pinned6 files. `entrypoint.mjs` không được static import guard rồi mới kiểm hash. Dùng chính canonical validated packetDir để import guard/lifecycle/corpus/result và tạo context; cùng một module graph/private brand. Validate + generate trên valid alternate packetDir phải thành công với draft thuộc packet đó.
- Network schema bắt buộc có DSN/ports/loopback/appURL ở declaration được hỗ trợ, không silently skip undefined. Exact accepted DSN `postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic`; accepted appURL `http://127.0.0.1:3000`; sections đồng nhất hoặc reject. Giữ candidate hashes/SQL hash đúng reviewer06.
- Step01 command phải validate bằng allowlist đầy đủ/exact template; unknown/duplicate/ambiguous options reject trước emit. Hỗ trợ dạng nào thì parse đủ dạng đó, còn lại reject. Witness compact `-p127.0.0.1:5432:5432` phải reject dù có publish hợp lệ đứng trước; labels/name/CID ownership và đúng image/network binding phải giữ theo accepted contract. Không chạy Docker để kiểm.
- Resolve template vào một validated runContext rồi dùng accepted canonical path containment theo segment cho write/output paths. `{runRoot}-foreign/step02.log` phải reject; không dùng startsWith raw string hoặc blacklist tên package.json thay containment. Recipe paths chưa materialized được giữ PROPOSED, không tạo thư mục/junction để kiểm.
- Command contracts gồm executable + Node entrypoint/import flags + args chính xác; `['--eval','0','scripts/migrate.mjs']` phải reject. Token migrate xuất hiện đâu đó không chứng minh entrypoint migration. Bỏ hardcode nhận diện fixture `not-an-accepted-migration`; dùng accepted schema chung cho02/03/04 và các bước liên quan.
- Giữ13 IDs, executed:false, R08 NOT_VERIFIED_NOT_READY, required dependencies/cycle/ownership/path checks đã đạt. Step12 là unconditional phase-aware unwind. Sai contract CLI actual exit1; không emit success plan.

## EP-02 — Một nguồn duy nhất cho report file

- Với09/10/11, dùng accepted buildSpawnPlan `jsonReportFile` cho cả `PLAYWRIGHT_JSON_OUTPUT_NAME`, declared outputs, metadata và consumer artifact reference. Không lấy env từ builder rồi outputs từ tên ngắn riêng của manifest.
- Assert canonical equality producer/consumer với đủ cả3journeys trong main suite, cùng run/invocation và owned reportsDir. Không sửa accepted builder để khớp artifact tên sai.
- Giữ clean env maps13/13 từ accepted builder, personas/exact source identities, function bindings07B/12; CLI chưa triển khai ghi PROPOSED/NOT_STANDALONE_CLI rõ. Resolve owned draft/function module metadata theo packetDir mới; copy/relocation không phụ thuộc literal packet03.
- Main test phải copy sang reviewer-owned location và chạy được khi rebase metadata đúng packet destination; ghi rõ mọi rebasing, không sửa candidate bytes hoặc test logic để che lỗi.

## EP-03 — Không biến metadata thiếu thành PASS; guard trước callbacks

- Tạo step-result schema rõ cho fake process completion: một actual exitCode bắt buộc có kiểu/giá trị hợp lệ, signal/timeout/interruption, stdout/stderr, report/artifact references. Không `?? 0`; không suy exit từ passing report. Missing/null exit, signal termination, conflicting exit fields hoặc metadata thiếu phải fail. Nếu hỗ trợ field aliases, kiểm nhất quán rồi normalize một lần.
- Fake defaults/happy reports cũng phải cung cấp actual termination metadata theo schema; cùng validator áp dụng09/10/11. Truyền actual exit vào accepted parser, không đổi parser/corpus để nhận dữ liệu thiếu. Preserve primary failure và owned cleanup khi fail.
- Dùng `g.isRunContext` + accepted invariant revalidation trước callback đầu tiên. Spread-cloned/forged context phải bị chặn với toàn bộ transport/DB/fork/cleanup callbacks0; không đợi đến07B mới reject. Không tạo/dọn tài nguyên bằng context chưa authenticated.
- Step02 booleans phải `=== true`; Step03/06 kiểm required completion evidence theo accepted contracts, không chỉ exit0. Step04 strict booleans tiếp tục giữ. Dùng predicate/schema rõ để không sửa từng fixture rời rạc.
- Counts nguồn stdout/normalized result phải rõ và fail khi missing/invalid/ambiguous; giữ failed counts/corpus/missing provenance gates. Startup failure vẫn track và unwind đúng child journal; journey failure/cleanup failure/preservation giữ precedence đúng. Counters lấy từ calls thực, tránh double-count shutdown giữa default child.send và wrapper.
- Sửa test missing artifact: inject store.get missing trong orchestration, assert Step08/09/10/11 calls0 + cleanup outcome; không xóa artifact sau khi happy flow đã xong rồi tự throw trong test.

## Acceptance checks cụ thể

Chạy main packet suite với old controls + các cases reviewer03: compact forbidden publish; sibling output prefix; cả DSN missing; Node eval token trước migration; module import marker trước hash; valid alternate packetDir;3report path equalities; missing/null/signal/conflicting exits trên journeys; unbranded context before callbacks; truthy DB flags; missing completion marker; actual missing-artifact gate. Toàn bộ fake-only, không dùng CLI app/DB thật.

Candidate bị đổi hash với marker vô hại phải exit1 mà marker không được evaluate. Valid alternate packetDir phải load đúng branded module graph và owned draft. Positive suite exit0, từng invalid CLI case actual exit1; negative suite assertions kiểm outcome/dispatch/resource callbacks, không chỉ check một message.

Lưu syntax/default+explicit dry-run/4refusals, commands/actual exits/stdout/stderr/JSON riêng. Provider-disabled copy chạy main adapter phải56/57 exit1, clean57/57 exit0. Thêm packet module mutation bỏ một contract gate rồi chạy chính packet suite, phải FAIL + actual exit1; giữ evidence riêng từng suite. Không gọi test tự sửa input là defective-module mutation.

Bàn giao report04 ngắn gọn theo từng EP, link evidence, hashes và limitations. Candidate6 files phải byte-identical, SQL SHA-256 `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`. Snapshot trước/sau252src + protected scripts/e2e/drizzle/config/canonical/dirty bytes; bảo toàn baseline714/785/909/1157 và toàn bộ packet/reviewer evidence cũ. Chỉ thêm packet04/report04; copy/redirect helper trước khi chạy.

Không DB5432/15432/cloud/connect/network probes, migration/seed/backfill, Docker/WSL/system/dependency install/start/stop, Next/server/browser/Playwright discovery/build/broad suite/live AI, subagents, ACL changes, branch/worktree/commit/push/reset/clean/stash/revert. Không sửa source/config/canonical CURRENT_STATE/Gates/baselines hay promote scripts/e2e. R08 NOT VERIFIED/NOT READY, sysadmin DEFERRED; Cases/logout/full API-audit/live AI và DB-backed bot chưa PASS. Hoàn tất fix offline rồi bàn giao Codex review; chưa yêu cầu hoặc thực thi hạ tầng.
