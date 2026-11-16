# Prompt Gemini — Offline Adapter / Fix02, residual cases

Tiếp tục tại `D:\VAB AI`, giữ checkout/dirty tree. Đọc AGENTS.md, [Verdict02](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_CODEX_VERDICT_02.md), cùng independent-probes.json/probe.mjs và control/negative run-meta.json ở `work/phase7/local-integration-offline-adapter-codex-review02/`.

**Chỉ implementation + fake/offline validation trong work mới.** PFI-01–04 và UI/No-DB checkpoints vẫn CLOSED. OA-01–05 đã sửa một phần nhưng còn OPEN. Main suite failure-exit đã được reviewer mutation xác nhận: control42/42exit0, mutation41/42exit1; giữ nguyên behavior đó, không cần làm lại vòng thiết kế.

Tạo `work/phase7/local-integration-offline-adapter03/` và `docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_03.md` (nếu tồn tại dùng revision tiếp theo). Không ghi đè adapter01/02, reviewer artifacts hay raw. Không promote scripts/e2e gốc, không source/config/package/canonical state edits.

## Sửa năm nhóm còn lại

1. **OA-01: context xác thực và common gate.** Không dùng isContextValid flag/type check làm proof. Dùng factory-private registration/capability hoặc full invariant validation với trusted root; cloned/forged context đổi DSN/run roots phải reject. Factory/options phải hỗ trợ now/fresh-run/invocation policy cần thiết để caller không phải spread object rồi bypass validation. Start/verifier/owned loaders/cleanup đều gate context trước fake executor/read. startServer không nhận arbitrary appRoot/env/URL để fork, phải derive/bind từ context đã kiểm. Wire realpath/nearest-ancestor checks cho file/output operations với fake filesystem/sandbox; helper chỉ export mà không dùng chưa đủ. Dry-run plan và operation chưa có I/O support phải phân định rõ.

2. **OA-02: một lifecycle state machine.** Fix null code+signal bị biến thành graceful exit0; after-kill original listener thắng và mislabels escalated=false; synchronous exit làm tạo timer sau khi settled. Một actual-exit handler theo state, listeners/timers arm trước send/kill, dọn mọi handler và cả timers khi settle. Preserve actual code/signal, phân biệt graceful0 với forced termination confirmation/run failure. Kiểm synchronous send/kill exit, signal termination, confirmation timeout, pending listener/timer counts; fake clock/child only.

3. **OA-03: required current provenance/time.** counts phải có valid createdAt/runId/stepId/current invocation, so với validated run/step start và injected now; missing/invalid/stale/future phải fail trước DB. runContext={} không được query/READY. Invalid now phải reject, không làm expired row hợp lệ. Context/owned file path gate theo OA-01; giữ SQL0placeholder một argument và row vector/eligibility/fresh ready>0 đã đúng. Không thay seed/schema/query sản phẩm.

4. **OA-04: exact result contract.** Require expected identities/counts và actual nonempty execution results. Không dùng test.status='passed' fallback cho results=[]; inspect result.retry và overall flaky/unexpected/expectedStatus, không chỉ results.length. Match normalized file chính xác, project, title path/line theo step; không suffix khiến not-chat.spec.ts thành chat.spec.ts. Bijection/multiset matching phải không bỏ extra/duplicate identities. Giữ actualExitCode/global errors/interrupted/unknown/skips đã sửa. Mutation main-suite phải actual exit1; standalone script exit1 vô điều kiện chỉ được gọi đúng giới hạn, không dùng để claim regression coverage.

5. **OA-05: preflight trước callback và outcomes bắt buộc.** Validate context/journal/ownership/dependencies/resource phase trước DB hoặc container executor; no-journal/foreign/no-context phải callback count0. stop/rm trả undefined/null/schema lỗi phải FAIL, không completed=true. Explicit validated scenario nếu container chưa tạo; không dùng bool tùy ý để bỏ obligation. Có thể tiếp tục cleanup tài nguyên owned sau lỗi phù hợp nhưng aggregate giữ FAIL và actual errors; không gọi tài nguyên lạ.

## Bằng chứng và bàn giao

Reproduce rồi đóng18residual witnesses của reviewer; giữ11controls và các fixes đã đạt. Tests phải kiểm behavior/output/callback counts/listener-timer state/actual exits, không chỉ substring hay mirror implementation. Thêm control hợp lệ cho factory/context và cleanup lifecycle để tránh fix bằng cách reject mọi input. Test suites chỉ imports offline modules được kiểm; không app/source modules có side effects.

Chạy syntax, targeted offline suites và một negative mutation trên copy có report FAIL + actual exit1. Evidence command/actual exit/stdout/stderr/JSON, mapping OA-ID→case→result. Không gọi in-memory proof là DB/app integration PASS. Draft admin giữ PROPOSED/AST/source-bound, chưa browser/discovery/--list; không mở rộng sang journeys mới.

Before/after snapshot SHA-256 + path-set source/scripts/e2e/config/canonical artifacts liên quan, giữ bytes của dirty files; chỉ allow work/docs mới. Nếu copy reviewer probes, redirect toàn bộ output vào work mới và giữ provenance; không chạy thẳng script ghi lại evidence cũ. Report phân biệt verified fixes/residual/unimplemented/runtime-unverified, không tự tuyên bố đóng toàn bộ OA khi chưa có evidence.

Không env/secrets thật, DB5432/15432/cloud/connect, migrate/seed/backfill, Next/server/browser/Playwright/build/broad suite/live AI, Docker/WSL/system/dependency install/start/stop, subagent, ACL changes, branch/worktree/commit/push/reset/clean/stash/revert. Hoàn thành work-only Fix02 và bàn giao Codex review; chưa có quyền hạ tầng/integration execution.
