# Compact handoff — VAB AI / Phase7 / 13-11-2026

## Vai trò và cách làm việc

Workspace `D:\VAB AI`, Windows PowerShell, Asia/Saigon. Trao đổi tiếng Việt, trả lời ngắn và link file tuyệt đối. Người dùng giao Gemini implementation rồi gửi bàn giao vào Codex để review độc lập; Codex thường tạo evidence copy riêng, verdict và prompt Gemini tiếp theo. Không chạy lại lịch sử hoặc mở lại findings đã CLOSED chỉ để lấy context. Đọc AGENTS.md; chỉ đọc installed Next docs nếu thực sự viết framework code.

## Checkpoint có hiệu lực

- **Latest completed review: Execution Packet03 / Fix02, CHƯA ĐẠT. EP-01–03 OPEN.**
- Verdict: `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_03.md`.
- Prompt tiếp theo đã giao: `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_03.md`; target packet04/report04.
- Author latest reviewed: `work/phase7/local-integration-execution-packet03/`, report `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_03.md`.
- Reviewer evidence: `work/phase7/local-integration-execution-packet-codex-review03/`; đọc `independent-probes.json`, `independent-probes.mjs`, `preservation-audit.json` và các case files nếu cần.
- **Quan sát lúc compact:** directory `work/phase7/local-integration-execution-packet04/` đã có một phần files, nhưng report04 chưa tồn tại. Chưa review packet04, không coi gói đang viết là bàn giao hoàn chỉnh. Không sửa/ghi đè files Gemini đang làm.

## Findings còn mở sau Packet03

**EP-01 P1 — Validation và import ordering/canonical packet root:**

1. Giữ publish chuẩn rồi thêm compact `-p127.0.0.1:5432:5432` vẫn valid/CLI exit0.
2. Output `{runRoot}-foreign/step02.log` vẫn accepted vì raw startsWith, thực tế là sibling ngoài runRoot.
3. Xóa DSN ở cả2network declarations vẫn accepted vì undefined được skip.
4. Step03 args `['--eval','0','scripts/migrate.mjs']` vẫn accepted vì chỉ kiểm token presence. Đây chỉ là command data trong dry-run, chưa execute eval/migration.
5. Guard được static import trước checksum: reviewer harmless console marker trong guard bị đổi hash vẫn evaluate, rồi CLI mới exit1.
6. Valid alternate --packet-dir với owned draft/module metadata nhất quán bị generator reject do dùng guard static của entrypoint root. Cần verify6files bằng fs/crypto trước import, load graph đúng canonical validated packetDir và giữ private context brand.

**EP-02 P2 — Regression producer/consumer JSON paths:**

09/10/11 producer env từ accepted builder dùng tên dài `step-09-execute-journey-01-chat-smoke-results.json` (tương tự10/11), declared outputs lấy tên ngắn `step-09-results.json`. Cả3không cùng canonical file, cả trong author execution-plan.json. Packet02 từng đúng. Function bindings07B/12 + explicit clean env13/13 đã bổ sung, không phủ nhận phần đó.

**EP-03 P1 — Result schema/context gate:**

- `actualExitCode ?? exitCode ?? 0` trên09/10/11 cho bare/missing/null exit, signal SIGTERM, hoặc conflicting actual0/exit1 thành overall PASS. Explicit exit1 đã reject đúng. Cần required actual termination schema, không default0; fake happy defaults cũng phải đúng schema.
- Gate chỉ kiểm object/runId. Spread clone genuine context mất private brand vẫn chạy callbacks01–07 rồi mới bị accepted corpus chặn. Cần g.isRunContext + invariant revalidation trước mọi callback.
- Step02 connected/vectorAvailable chuỗi `"false"` vẫn PASS; migrate exit0 thiếu completion marker vẫn PASS. Dùng strict result/predicate contracts chung.
- Main test missing-artifact xóa store sau khi flow xong rồi tự throw; không chứng minh gating. Reviewer thực inject store.get missing trong flow đã xác nhận code gate đúng; sửa test để kiểm downstream0.

## Đã đạt và phải giữ

- Sáu candidate files byte-identical accepted reviewer-candidate06: guard, lifecycle, corpus, result/cleanup, admin draft, SQL.
- Sáu manifest witnesses cũ Verdict02 đều reject exit1: missing07Bdependency, foreign DSN, extra --publish=host5432, missing labels, repo-root output, wrong migration script.
- Missing counts/failed counts stdout, Step04 string false, explicit journey exit1 đều fail; startup-error fake child được shutdown1 theo external counter; downstream journeys0. Actual missing artifact blocks08.
- Reviewer raw copy main packet32/34 exit1 vì manifest còn literal author-owned draft path và plan không được tạo. **Rebase chỉ manifest draft paths về reviewer-owned draft**, không sửa code/test/candidate bytes:34/34 exit0. Không gán raw-copy relocation failures thành tác giả không đạt34/34 tại vị trí gốc.
- Main adapter57/57 exit0; provider-disabled copy56/57 exit1; packet policy-guard-disabled copy33/34 exit1. Từng suite có outputs riêng.
- Preservation latest:252src,1157current protected files,909review02,785review01,714offline06 và mọi snapshot cũ unchanged;0added paths src/scripts/e2e/drizzle. Đây là tập snapshot, không toàn filesystem.

## Các acceptance trước đó

- UI/No-DB và PFI-01–04 CLOSED đúng phạm vi. Offline OA-01–05 CLOSED cho **Revision06 + reviewer candidate**, không raw adapter06 riêng (Step10 suffix match cũ).
- Accepted modules: `work/phase7/local-integration-offline-adapter-codex-review06/reviewer-candidate/`; authority `docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_CODEX_VERDICT_06.md` và candidate-check.json. Chỉ guard exact owned draft condition khác raw06; guard SHA256 `d50fc627845d602d0f28de3f489f5933b2f8af4f6453f2dcc2423ceafb71e4b5`.
- Accepted Plan05: `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_05.md` + `work/phase7/local-integration-preflight05/command-plan-manifest.json` + Preflight Verdict05 reviewer SQL addendum. SQL SHA256 `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`. DB column ordinal, result alias chunk_index; exact SOP doc/version IDs và17predicates trong accepted corpus/SQL.
- DSN duy nhất: `postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic`. AppURL `http://127.0.0.1:3000`. Chỉ synthetic credentials đã công bố trong hồ sơ; không đọc env thật.
- ProfileB demo=false, base employee/admin có passwordHash; sysadmin legacy DEFERRED/no hash. Admin work-owned draft PROPOSED, không promote. Canonical R08 NOT VERIFIED/NOT READY; stock smoke không thay R08. DB-backed bot/journeys vẫn NOT RUN. Cases/logout/full API-audit/live AI chưa covered.
- Frozen historical mirror exception47files/45matching và2audit timestamp/count metadata khác đã được ghi nhận; không sửa originals hoặc mở lại scope đó.

## Ranh giới tiếp tục

Chỉ inspected Node offline helpers, fake transports/EventEmitter/clocks/artifact stores và dry-run trên **new reviewer copies**. Không gọi helper có main ghi vào author/old reviewer folder; copy/adapt/redirect trước khi chạy. Node subprocess cho audited offline harness/entrypoint được phép; không app process. Snapshot SHA256 + path-set trước/sau, actual exits/stdout/stderr/JSON riêng. Negative mutation phải chạy chính main suite, không mini runner tự đặt exit1.

Không DB5432/15432/cloud/connect/network probes, Docker/WSL/system/dependency install/start/stop, migration/seed/backfill, Next/server/browser/Playwright discovery/build/broad suites/live AI, subagents, ACL changes. Không đọc `.env`/credentials/private content. Không sửa src/scripts/e2e/drizzle/config/canonical CURRENT_STATE/Gates/baselines hoặc promote. Giữ dirty checkout và mọi evidence cũ; không branch/worktree/commit/push/reset/clean/stash/revert.

## Việc của chat mới

Đọc handoff + Verdict03 + Fix03 prompt và xác nhận tiếp nhận checkpoint, rồi chờ người dùng gửi bàn giao hoàn chỉnh Gemini Packet04. Không tự triển khai hoặc review gói đang viết; không chạy lại review03. Khi có bàn giao04, review độc lập đúng scope trên new reviewer04, tái hiện residual/control, chốt verdict04 và bước tiếp theo dựa evidence. Không suy một verdict offline thành permission chạy hạ tầng.
