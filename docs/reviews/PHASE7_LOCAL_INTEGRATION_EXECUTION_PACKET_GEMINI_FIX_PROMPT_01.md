# Prompt Gemini — Execution Packet / Fix01, dry-run only

Tiếp tục tại `D:\VAB AI`, giữ dirty checkout. Đọc AGENTS.md, [Execution Packet Verdict01](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_01.md), [report01](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_01.md), Plan05 + Preflight Verdict05 SQL addendum và [Offline Verdict06](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_CODEX_VERDICT_06.md).

**Mục tiêu: sửa đúng EP-01–03 ở lớp packet/composition. OA-01–05 đã CLOSED cho reviewer candidate06, không mở lại generic adapter work. Chưa thực thi integration hay hạ tầng.**

Tạo mới `work/phase7/local-integration-execution-packet02/` và `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_02.md`; nếu đã tồn tại chọn revision mới và ghi rõ. Không ghi đè packet01, author/reviewer evidence hoặc docs lịch sử. Giữ nguyên6 file candidate (guard/lifecycle/corpus/result/draft/SQL) byte-for-byte từ accepted reviewer-candidate06; giữ cùng một module graph/context brand. SQL hash `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`.

## 1. EP-01: validation có hiệu lực trước khi xuất plan

- Ghi provenance + SHA-256 từng candidate file, kiểm đối chiếu với accepted hashes trước generate. Đừng chỉ kiểm tồn tại file và hash SQL rồi báo mọi module khớp.
- Validate manifest schema, đúng13 IDs duy nhất (01–12 thêm07B), dependencies đúng Plan05, không thiếu/duplicate/unknown/cycle; executionPolicy DRY_RUN_ONLY, mọi executed:false và canonical R08 NOT_VERIFIED_NOT_READY. Validate DSN/ports/appURL, containment/ownership và bindings liên quan. Fail đóng khi contract sai; không catch guard error rồi fallback raw manifest thành success.
- Cùng một canonical packetDir phải được validate và được đọc/generate. Không import module từ thư mục tùy ý trước kiểm provenance. Không để dữ liệu khai báo một network contract còn command dùng target khác.
- Default/--dry-run chỉ validate và viết plan trong packet. Giữ refusal exit1 cho --run/--execute/--live/--apply trước mọi transport hoặc artifact thực thi; không thêm live mode ở lượt này.
- Negative controls riêng cho steps rỗng/thiếu/trùng, dependency sai/cycle, policy sai, module hash đổi, SQL đổi, DSN/host-port lệch. Mỗi invalid packet phải fail rõ + actual exit1; valid PROPOSED entries có thể xuất plan nhưng phải giữ blocked reason và executed:false.

## 2. EP-02: bind lại chính xác theo Plan05 và accepted adapters

- Step01 giữ PROPOSED_INFRASTRUCTURE: `--name vab-synth-{runId}`, labels owner=vab-test-runner/runId, publish `127.0.0.1:15432:5432`; capture CID run-owned + inspect ownership contract + cleanup theo CID/journal. Chỉ xuất command data, không chạy Docker/inspect/network.
- Step03 dùng existing `node scripts/migrate.mjs`; Step04 existing `node scripts/check-database.mjs` và ba JSON predicates đã accepted: vectorInstalled/vectorColumnValid/activeVersionIndexExists đều true. Không tạo root scripts/verify-schema.ts hoặc đổi sang Drizzle CLI. Mọi thiếu binding/helper phải PROPOSED/BLOCKED rõ, không giả là đã có.
- Tách persona khỏi expected test identities. Lấy exact `{file,line,title,project}` từ source hiện tại bằng đọc/AST tĩnh, không import e2e hay chạy Playwright --list. Step09 chat:2; Step11 đúng auth:15 + documents:78 đều employee Profile B. Admin draft thuộc packet giữ PROPOSED và cần proposed discovery profile riêng; không promote/runnable ngầm. Không dùng title tự đặt cho fixture chứng minh mapping thật.
- Xuất executable/args/cwd/shell và explicit clean env mapping theo validated runContext. Giữ env allowlist, không đọc/inherit `.env` hoặc ambient secrets. Resolve các run-owned stdout/stderr/meta/JSON/counts paths; map `PLAYWRIGHT_JSON_OUTPUT_NAME` tới chính jsonReportFile của accepted buildSpawnPlan. Producer/consumer dùng cùng file/schema/runId/invocation; template recipe chỉ giữ ở mục recipe, không gọi nó là resolved runnable binding.
- Sửa mô tả report cho đúng lifecycle accepted (không tự nhận next start/build nếu binding thực dùng scripts/playwright-server.mjs). Không mở thêm Presidio/PII hoặc scope ngoài packet.

## 3. EP-03: composition chung và unwind khi failure, toàn bộ fake

- Tạo một work-owned orchestration function với DI cho step execution, clock, artifact store, DB query, fork/readiness và cleanup; dùng cùng path cho happy và failure tests. Không cần implement/run mọi real transport để làm việc này.
- Fake Step07 trả actual-result metadata/stdout counts; wrapper tạo envelope có current run/invocation/step/time vào canonical owned artifact path; Step07B đọc artifact từ store và dùng accepted verifier. Đừng tạo envelope PASS độc lập ngay trong test rồi gọi đó là wrapper integration.
- Dependency gating phải thể hiện qua dispatch log/call counters: Step07 result/counts/corpus failure ⇒ Step08 và journeys0 calls; readiness failure ⇒ journeys0; malformed/missing/wrong/stale result artifact ⇒ fail, không đi tiếp như PASS. Test phải đi qua orchestration, không chỉ gọi riêng leaf guards.
- Khi đã có tài nguyên fake owned, mọi journey failure/exception phải unwind qua finally/phase cleanup và preservation; trước acquisition thì record N/A dựa journal. Test tối thiểu failed journey sau fake startup, thrown transport error, cleanup failure, foreign/missing ownership. Assert shutdown/cleanup call counts, targets owned đúng run và bảo toàn primary failure; cleanup failure phải ngăn overall PASS. Không dùng broad cleanup hoặc kill-by-port.
- Khắc phục trực tiếp witness reviewer: fake report failed sau Stage5 không được return trước stop/cleanup/preservation. Fake phases không chứng minh OS isolation hay integration thực.

## Kiểm chứng và điểm dừng

Lưu command/actual exit/stdout/stderr/JSON riêng cho syntax checks, default/explicit dry-run,4 execution refusals và targeted packet composition/negative cases. Main adapter suite57/57 exit0 vẫn phải đạt; defective provider guard trên copy riêng chạy cùng main suite phải FAIL + actual exit1. Thêm packet-level mutation witness cho validation/gating/cleanup guard mới, chạy qua chính packet suite để chứng minh suite bắt lỗi; không dùng mini runner tự đặt exit1. Không ghi đè test-results của suite khác.

Báo rõ EP-01/02/03 đã sửa bằng file/line + evidence; provenance hashes, states chưa implemented, prerequisite UNKNOWN/NOT READY và bước thật nhỏ nhất có thể đề xuất sau review. Chưa xin quyền rộng, chưa cài/bật hạ tầng. Recipe appRoot chỉ trên hồ sơ; không tạo junction/appRoot. R08 vẫn NOT VERIFIED/NOT READY, sysadmin DEFERRED, Cases/logout/full API-audit/live AI chưa covered. Không nhận offline PASS là bot DB-backed đã hoạt động.

Snapshot SHA-256 + path-set trước/sau:252src, scripts/e2e/drizzle/config/canonical artifacts, dirty bytes, packet01 và evidence lịch sử. Chỉ thêm packet02/report02 mới; giữ baseline714 reviewer06 và785 reviewer01 trong scope đã snapshot. Helper ghi evidence phải copy/redirect vào revision mới trước khi chạy.

Không DB5432/15432/cloud/connect, migrations/seed/backfill, Next/server/browser/Playwright discovery/build/broad suite/live AI, Docker/WSL/system/dependency install/start/stop, subagent, ACL changes, branch/worktree/commit/push/reset/clean/stash/revert. Không sửa production/source/config/canonical CURRENT_STATE/Gates/baselines hoặc promote scripts/e2e. Hoàn tất fix offline và bàn giao Codex review.
