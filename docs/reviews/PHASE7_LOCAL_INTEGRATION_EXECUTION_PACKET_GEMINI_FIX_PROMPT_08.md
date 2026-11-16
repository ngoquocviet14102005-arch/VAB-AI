# Gemini Fix08 — one remaining dispatch-binding contract

Tiếp tục workspace `D:\VAB AI`, đọc AGENTS.md và Verdict08. Tạo mới `work/phase7/local-integration-execution-packet09/` và `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_09.md`; nếu tồn tại dùng revision mới. Giữ toàn bộ dirty checkout và evidence cũ, không ghi đè packet08/report08/reviewer08.

**Chỉ EP-01 P2 dispatch binding type còn OPEN. EP-02 và EP-03 CLOSED đúng phạm vi Verdict08; OA/PFI/UI accepted giữ CLOSED. Không refactor những phần đã đạt.**

Reviewer evidence: `work/phase7/local-integration-execution-packet-codex-review08/attempt02/independent-probes.json` và các `manifest-cases/cli-binding-as-function-XX/`. Positive suite83/83 exit0, adapter57/57 exit0. Chỉ đổi bindingType thành function của01/02/04/05/06/07/08/09/10/11 vẫn emit plan exit0; Step03 reject đúng. Không command nào trong các manifests này được thực thi thật.

Sửa nhỏ bằng một expected binding map/table cho13IDs:07B/12 bắt buộc `function` với canonical function module/export đúng; mọi11IDs khác bắt buộc `cli`. Validate presence/type/exact value trước các role-specific shell/command checks và trước emit. Wrong/unknown/null/number/missing bindingType phải fail-closed, không default hóa giá trị sai thành cli hoặc để function descriptor không có binding. Giữ function metadata không gây ambiguity với CLI descriptors.

Main suite thêm negative test cho tất cả11CLI bị đổi thành function, cùng controls unknown/null/missing type và positive13role map. Assert valid:false + actual CLI exit1 + không success plan. Positive function07B/12 vẫn hợp lệ và có đúng module/export; positive CLI descriptors vẫn process-backed. Thêm một defective-module copy bỏ expected-binding gate rồi chạy **chính main packet suite** phải FAIL actual exit1, artifacts riêng. Không mini runner tự đặt exit1.

Giữ candidate6 byte-identical reviewer candidate06 và SQL SHA256 `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`. Giữ Step01 exact template, exact13unique IDs/DAG/flags/network, shell false/cwd08/appRoot, actual/default/custom context containment, env13/13, hash-before-import + tampered marker/alternate packetDir/relocation controls. Giữ report equality09–11/canonical identity và common required completion/provenance/counts/cleanup đã đạt. Không bỏ test cũ.

Offline validation: main packet/adapter suites, syntax/default+explicit dry-run/4refusals; provider-disabled adapter56/57 exit1; policy/migration/containment/Step01-template-disabled main packet fail exit1; new role-gate-disabled mutation cũng fail exit1. Commands/actual exits/stdout/stderr/JSON riêng, không ghi đè clean results. Chỉ dùng fake callbacks/EventEmitter/in-memory artifacts và inspected offline Node helpers.

Snapshot trước/sau252src + protected scripts/e2e/drizzle/config/canonical/dirty bytes/path-set; giữ4324reviewer08 snapshot,3430reviewer07,2656reviewer06,2031reviewer05,1444reviewer04,1157reviewer03,909reviewer02,785reviewer01,714offline06 và toàn bộ author/reviewer/report evidence cũ. Helper copy/redirect trước chạy. Report09 ghi ngắn thay đổi hẹp, evidence/hash và limitations rồi bàn giao Codex review.

Không DB5432/15432/cloud/connect/network probes, Docker/WSL/system/dependency install/start/stop, migration/seed/backfill thật, Next/server/browser/Playwright discovery/build/broad suites/live AI, subagents, ACL changes, branch/worktree/commit/push/reset/clean/stash/revert. Không đọc env/credentials thật, sửa src/scripts/e2e/drizzle/config/canonical CURRENT_STATE/Gates/baselines/promote. R08 NOT VERIFIED/NOT READY, sysadmin DEFERRED, DB-backed bot/journeys thật NOT RUN. Chưa có quyền hạ tầng.
