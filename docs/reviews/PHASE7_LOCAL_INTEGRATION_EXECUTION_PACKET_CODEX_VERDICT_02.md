# Codex Verdict02 — Execution Packet02 / Fix01

13/11/2026, Asia/Saigon. Workspace `D:\VAB AI`. Đầu vào: [Gemini Report02](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_02.md), packet02 và [Fix01 prompt](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_01.md).

**CHƯA CHẤP NHẬN packet02. EP-01–03 đã sửa một phần, vẫn OPEN ở các nhánh cụ thể dưới đây.** OA-01–05 tiếp tục CLOSED cho accepted candidate06; không sửa hay mở lại primitive adapters. Không chấp thuận đề xuất khởi tạo container từ report02; lượt này chỉ review offline và chưa cấp quyền hạ tầng/thực thi.

## Những phần Fix01 đã đạt

- Sáu candidate files vẫn byte-identical với accepted reviewer-candidate06. Không thay guard/lifecycle/corpus/result/draft/SQL.
- Default/explicit dry-run exit0, đủ13 entries, mọi executed:false; bốn execution flags exit1. Checksum guard/SQL bị thay, empty steps, wrong policy và declared port5432 đều bị CLI từ chối actual exit1. Canonical packet directory đã được dùng thống nhất cho validate/import/generate.
- Manifest đã phục hồi Step01 loopback/runId/labels trên bản chuẩn, Step03 migrate.mjs, Step04 check-database.mjs +3 predicates; journey titles/personas sửa đúng source, admin draft vẫn PROPOSED. Playwright JSON output env/path khớp nhau.
- Failed journey sau startup đi qua finally, dừng fake child và cleanup; lỗi backfill/corpus chặn Step08/journeys. Missing/malformed/wrong-run artifact bị chặn; cleanup failure không nhận overall PASS và primary journey error được giữ khi cleanup cùng lỗi.
- Reviewer-copy packet suite28/28 exit0; main adapter57/57 exit0. Provider mutation chạy main adapter56/57 actual exit1. Reviewer còn bỏ packet policy guard rồi chạy chính packet suite:27/28, actual exit1; đây là packet-level mutation evidence độc lập, ngoài provider mutation của tác giả.

[Independent probes](../../work/phase7/local-integration-execution-packet-codex-review02/independent-probes.json), [additional controls](../../work/phase7/local-integration-execution-packet-codex-review02/residual-controls.json), [packet results](../../work/phase7/local-integration-execution-packet-codex-review02/packet-suite-results.json), [adapter results](../../work/phase7/local-integration-execution-packet-codex-review02/adapter-suite-results.json), [packet mutation](../../work/phase7/local-integration-execution-packet-codex-review02/packet-negative-results.json). Commands/actual exits/stdout/stderr nằm riêng trong reviewer folder; không chạy helper ghi đè author evidence.

## EP-01 — P1 OPEN: kiểm schema còn cho qua contract sai

`entrypoint.mjs:193` chỉ kiểm DSN chứa `:15432/`; không dùng exact DSN validator accepted. `validateDependencyGraph` chỉ tìm unknown/self/cycle, không yêu cầu dependency bắt buộc. Step01 dòng247–256 kiểm chuỗi nối args, không parse từng publish option hoặc bắt buộc ownership labels. Chưa kiểm containment outputs hay existing command bindings của manifest.

Sáu reviewer cases độc lập đều **integrity valid:true, CLI actual exit0, có xuất plan**:

1. Bỏ dependency07B khỏi Step08 thành `[]`.
2. Đổi cả declared DSN sang `postgresql://foreign:fake@remote.invalid:15432/foreign_database`; dữ liệu này chỉ là chuỗi test, không kết nối.
3. Giữ publish hợp lệ rồi thêm `--publish=127.0.0.1:5432:5432`; bộ lọc hiện bỏ sót host5432 ở dạng này.
4. Bỏ cả hai `--label` owner/runId của Step01.
5. Đổi Step02 output thành `D:\VAB AI\package.json`; chỉ sinh plan, không ghi vào package.json.
6. Đổi migration args thành `scripts/not-an-accepted-migration.mjs` không tồn tại.

Các plan và actual-exit metadata lưu trong `manifest-cases/` và `manifest-*.meta.json` của reviewer02. Cần validate từng trường theo accepted contract, mandatory dependency sets, exact DSN, argv token/options và ownership/path containment. Valid DAG không đồng nghĩa đúng dependency graph; có một publish hợp lệ không chứng minh không có publish khác. Không kiểm bằng substring hoặc serialize-to-string. Giữ các controls đã đạt, không viết lại core guard.

## EP-02 — P2 OPEN: hai binding CLI chưa tồn tại, general env chưa cụ thể

Plan chuẩn vẫn xuất Step07B `node corpus-verifier.mjs`, Step12 `node result-and-preservation-guards.mjs`, cùng cwd `D:\VAB AI`; hai đường dẫn tương ứng ở repo root **không tồn tại**. File trong packet là library exports, không có CLI main chạy verifier/cleanup. Chỉ chuyển args sang absolute module filename cũng chưa biến import library thành thực thi công việc. Hai entries đang mang nhãn IMPLEMENTED_WORK_OWNED_ADAPTER/GUARD mà chưa phân biệt function implementation và CLI execution binding.

Generator general branch dòng428 giữ `envContract` tượng trưng, chưa xuất env map cho migrate/seed/backfill/verifier/server/cleanup như Playwright branch. Do đó hồ sơ chưa cho reviewer kiểm DSN/storage/ProfileB provider/env và artifact routes một cách thống nhất cho các bước này. Đây là phần việc packet đã được yêu cầu từ prompt gốc, không yêu cầu chạy hạ tầng thật.

[Binding existence evidence](../../work/phase7/local-integration-execution-packet-codex-review02/residual-controls.json). Cách đóng: khai báo bindingType=function cùng exact module/export + DI/inputs/outputs cho work-owned libraries, hoặc work-owned CLI wrapper có main thực và mapping đầy đủ. Binding chưa triển khai phải BLOCKED/PROPOSED rõ; không tạo root scripts và không gán runnable cho module chỉ có exports. Xuất clean env bằng accepted builder và current runContext, không đọc ambient secrets. AppRoot/profile vẫn có thể PROPOSED trên hồ sơ.

## EP-03 — P1 OPEN: caller tạo evidence PASS và bỏ child khi startup thất bại

Các primitive accepted hoạt động; lỗi ở `orchestration.mjs`:

- **Counts giả định:** dòng323–326 tự điền ready1/skipped0/failed0 khi transport chỉ trả exitCode0. Reviewer inject `{exitCode:0}` không có counts: overall success:true, Step08 và09 vẫn được gọi. Với `{exitCode:0, stdout:'{"ready":0,"skipped":0,"failed":2}'}` cũng PASS vì stdout bị bỏ qua và wrapper tự tạo envelope thành công. `scripts/embed-backfill.ts` thực xuất JSON counts ra stdout, nên wrapper chưa thực sự nối nguồn đó. [Missing counts](../../work/phase7/local-integration-execution-packet-codex-review02/composition-missing-counts.json), [failed counts in stdout](../../work/phase7/local-integration-execution-packet-codex-review02/composition-stdout-failed-counts.json).
- **Exit/predicates bị thay:** journey expectations dòng395/417/439 hardcode actualExitCode0 thay vì lấy step result. Fake callback trả report passing kèm exitCode/actualExitCode1 vẫn overall PASS; gọi trực tiếp accepted parser với actualExitCode1 thì reject đúng `NON_ZERO_EXIT_CODE_1`. Step04 fields là chuỗi `"false"` cũng PASS vì kiểm truthiness dòng293. Cần result schema/strict booleans; không làm yếu parser/corpus để khớp wrapper. [Nonzero-exit fake result](../../work/phase7/local-integration-execution-packet-codex-review02/composition-nonzero-journey-exit.json), [truthy schema flags](../../work/phase7/local-integration-execution-packet-codex-review02/composition-truthy-schema-flags.json).
- **Startup failure ownership:** dòng383 throw trước khi gán `acquiredServerChild = startRes.child` ở386. Lifecycle đã journal child và trả failed result kèm handle khi fake child emit error trước readiness. Orchestrator chặn journeys đúng, nhưng finally không dừng handle đó: fake shutdown0, kill0; Stage12 vẫn passed:true/serverStopped:false. Container được cleanup, child bị bỏ qua. [Startup-error audit](../../work/phase7/local-integration-execution-packet-codex-review02/composition-startup-error-child.json), external fake call counts trong independent-probes.json. Không child/container thật nào được tạo.

Cần giữ đầy đủ step-result metadata, parse counts bắt buộc từ output đã định nghĩa, không suy counts từ exit0; truyền actual exit vào parser và kiểm predicates `=== true`. Theo dõi child acquisition/ownership từ lúc fork hoặc failed result trả handle, unwind cả startup failure và journey failure. Cleanup outcome phải phản ánh từng owned resource; không dùng Stage12 reached làm bằng chứng mọi resource đã thu hồi.

## Preservation và bước tiếp theo

252/252 src giữ nguyên. Snapshot reviewer02 gồm909 protected files không đổi; baseline785 reviewer01 và714 offline06 cùng mọi snapshot cũ không đổi; không thêm path trong src/scripts/e2e/drizzle. [Preservation audit](../../work/phase7/local-integration-execution-packet-codex-review02/preservation-audit.json). Không đại diện toàn filesystem.

Chỉ chạy inspected Node-only dry-run/offline harnesses trên copy, fake transports/timers/artifact stores. Không DB/network probes/Docker/WSL/install/migrations/seed/backfill/Next/browser/discovery/build/live AI; không thay dirty source/config/canonical artifacts.

Tiếp theo dùng [Fix02 prompt](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_02.md) để sửa các residual cases trên packet03. Chưa khởi tạo container hoặc chuyển sang integration execution. Canonical R08 NOT VERIFIED/NOT READY, bot DB-backed vẫn NOT RUN.
