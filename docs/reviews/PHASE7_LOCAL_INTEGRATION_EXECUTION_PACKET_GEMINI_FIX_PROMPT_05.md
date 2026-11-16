# Prompt Gemini — Execution Packet / Fix05: canonical containment và typed result envelopes

Tiếp tục tại `D:\VAB AI`, giữ dirty checkout. Đọc AGENTS.md, [Verdict05](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_05.md), report05, Fix04, Plan05 + Preflight Verdict05 SQL addendum và accepted Offline Verdict06. Đọc reviewer05 `independent-probes.mjs/.json`, `supplemental-probes.mjs/.json`, `canonical-boundary-evidence.json` và các composition cases được verdict dẫn.

Tạo mới `work/phase7/local-integration-execution-packet06/` và `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_06.md`; nếu tồn tại dùng revision mới. Không ghi đè packet05/report05/reviewer05 hoặc evidence cũ. **Chỉ sửa EP-01 và EP-03 còn OPEN. EP-02 CLOSED cho report binding/consumer identity; giữ regression controls, không mở lại accepted scope.** OA/PFI/UI đã accepted giữ CLOSED đúng phạm vi.

## Giữ nguyên phần đã đạt

- Sáu candidate files byte-identical accepted reviewer candidate06, SQL hash `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`. Không sửa accepted guard/lifecycle/corpus/parser/cleanup/draft/SQL.
- Hash6 bằng Node fs/crypto trước import; canonical packetDir/module graph; tampered marker không evaluate; valid alternate packetDir/draft và raw relocated copy chạy được.
- Step01 exact command template;02/03/04/05/06/07/08 exact accepted executable/argv; function07B/12 canonical module/export; network conflicts reject. Không đổi lại thành token presence hoặc thêm blacklist fixture.
-13steps/executed:false, DRY_RUN_ONLY, R08 NOT_VERIFIED_NOT_READY, clean env13/13, Step12 phase-aware unconditional unwind.
- Report env/output equality09–11; Step10 canonical resolved expectation từ plan, independent owned-draft expectation trong composition. Parser nhận actual owned draft và reject foreign draft, Step11calls0.
- Brand/invariant gate trước mọi callback, unbranded external callbacks0; strict flags02/04; completion markers03/06; prior exits/null/signal/timeout/interruption controls; actual missing counts artifact blocks08–11; startup error external shutdown1; primary failure/cleanup/preservation precedence.
- Positive packet37/37 và adapter57/57 ở reviewer05; provider-disabled56/57 exit1; policy-disabled36/37 exit1; migration-binding-disabled36/37 exit1. Không bỏ tests cũ khi thêm coverage mới; tổng tests có thể tăng.

## EP-01: resolve thật rồi dùng accepted containment, strict field types

- Dùng một template resolver chung cho các paths/metadata cần materialized, nhận canonical validated packetDir và branded runContext. Resolve toàn bộ supported variables đúng vai trò; reject unknown, malformed và còn dư placeholders. `{logsDir}` phải được resolve hoặc explicit không supported tại field đó, không emit literal trong success plan.
- Với output/write/CID/log/report/storage và recipe copied-config destinations, resolve vào context thật rồi dùng accepted canonical segment containment/equality. **Không thay root bằng `C:/virtual-run-root` rồi raw startsWith.** Sibling output `{runRoot}/../virtual-run-root-foreign/step02.log` phải reject dù suffix tên gì. Không blacklist riêng `virtual-run-root-foreign`.
- Recipe chỉ validate dưới dạng PROPOSED data, không materialize app-root/run dirs/junctions. Destination `{appRoot}/../../../../package.json` phải reject bằng normalized containment. Nếu giữ template trong recipe output, validate resolved projection trước emit, không dùng prefix template làm proof.
- Tất cả CLI dispatch options yêu cầu `shell === false` sau schema normalization có quy tắc rõ; strings như `'cmd.exe'`, numbers/null và invalid types không thể đi qua như false. Không chỉ cấm `=== true`.
- Step08 cwd phải canonical owned appRoot theo accepted contract, không cho repoRoot fallback. Các steps khác cwd đúng contract; missing/empty/relative defaults nếu hỗ trợ phải normalize nhất quán trước emit, không phát metadata mâu thuẫn.
- Contract table ràng buộc bindingType CLI/function đúng từng step; Step03 function không có binding phải reject. Giữ07B/12 function metadata canonical; không silently emit sai dispatch type.
- Main negative cases cần valid:false + actual CLI exit1 + không success plan. Positive canonical output và benign run-owned package.json vẫn PASS; không cấm basename hay mọi `..` để thay canonical check.

## EP-03: một schema nhỏ nhưng đầy đủ, không optional hóa lỗi

Triển khai minimal explicit result envelope cho process-backed fake transports, không framework tổng quát. Nêu rõ fields/types và cập nhật happy defaults cùng fake composition theo schema đó.

- Required actual termination metadata: exit integer hợp lệ, signal/null, timedOut boolean, interrupted boolean, stdout/stderr strings; aliases nếu hỗ trợ phải normalize một lần và reject hiện diện nhưng null/invalid/conflicting. Không coi missing/invalid fields như successful default. Boolean flags sai type phải fail, không chỉ kiểm `=== true` để bỏ qua string `'true'`.
- Required journey report provenance: canonical report reference thuộc đúng reportsDir, runId/invocationId khớp validated context/plan, step identity và report object/reference nhất quán. Producer/consumer dùng cùng accepted jsonReportFile; không tự chọn tên file khác. Fake transports phải trả matching completion envelope/provenance; không cần đọc file thật nếu dùng artifactStore giả.
- Cả09/10/11 có tests metadata missing/wrong-type/foreign run/foreign invocation/report path. Reject trước parser/next journey, assert callbacks/downstream0 và owned cleanup đúng. Typed completion cũng dùng cho01–07 trước business predicates như Packet05 đã làm. Function-only callbacks không bị ép giả thành process.
- Các repro `timedOut:'true', interrupted:'true', stdout:17, stderr:null` + exits0 phải fail. Bare passing report + exits0 nhưng thiếu required envelope/provenance không đủ PASS. Bổ sung happy envelope đủ fields làm positive control, không chỉ làm negative cases fail tất cả vì fixture thiếu field khác.
- Counts source rule phải explicit. Có thể chọn raw-process stdout hoặc normalized-only fake payload bằng discriminator/provenance rõ. Raw-process stdout present empty/malformed là invalid, không tự fallback.
- Mỗi counts representation **đã hiện diện** phải được validate trọn bộ ready/skipped/failed là nonnegative finite integers. Partial object hoặc nested wrong type là lỗi, không coi như absent. Nếu support nhiều representations đồng thời, tất cả phải agree; nếu không support combination đó thì reject schema.
- Cases phải fail: stdout `{failed:2,counts:{ready:1,skipped:0,failed:0}}`; nested failed string với valid top-level; stdout failed0 mâu thuẫn normalized counts.failed2; raw stdout empty kèm fallback counts. Giữ full conflict/malformed/missing/failed/provenance gates cũ, không chỉ sửa tên fixture.
- Counts envelope runner tạo theo same run/step/invocation/clock sau khi result validated; actual missing artifact injection trong flow vẫn blocks08–11.

## Kiểm chứng và bàn giao

Chạy inspected main packet/adapter suites + syntax/default/explicit dry-run/4refusals trên work-owned copies. Giữ các controls Verdict02–05, thêm residual mới vào main suite với assertions outcome/dispatch/cleanup. Main adapter57/57 exit0; provider-disabled56/57 exit1; policy-disabled và migration-binding-disabled main packet FAIL actual exit1. Thêm một defective packet/result-contract mutation liên quan residual rồi chạy **chính main packet suite** phải FAIL exit1. Không mini runner tự đặt exit1; không thay đổi input rồi gọi đó là module mutation.

Artifacts commands/actual exit/stdout/stderr/JSON riêng từng suite/case, không ghi đè clean results. Relocation có provenance rõ, không sửa candidate/test logic để che lỗi. Report06 ngắn theo EP-01/03, giữ EP-02 CLOSED đúng phạm vi, link evidence/hash/limitations. Chỉ thêm packet06/report06.

Snapshot SHA256 + path-set trước/sau252src và protected scripts/e2e/drizzle/config/canonical/dirty bytes; bảo toàn2031reviewer05 snapshot,1444reviewer04,1157reviewer03,909reviewer02,785reviewer01,714offline06 và toàn bộ author/reviewer/report evidence cũ. Counts là tập snapshot, không toàn filesystem; helper copy/redirect trước khi chạy.

Không DB5432/15432/cloud/connect/network probes, Docker/WSL/system/dependency install/start/stop, migration/seed/backfill thật, Next/server/browser/Playwright discovery/build/broad suites/live AI, subagents, ACL changes, branch/worktree/commit/push/reset/clean/stash/revert. Không đọc env/credentials thật; không sửa src/scripts/e2e/drizzle/config/canonical CURRENT_STATE/Gates/baselines/promote. R08 NOT VERIFIED/NOT READY, sysadmin DEFERRED, DB-backed bot/journeys thật NOT RUN; Cases/logout/full API-audit/live AI chưa PASS. Hoàn tất fix offline rồi bàn giao Codex review, chưa xin hoặc thực thi hạ tầng.
