# Prompt Gemini — Offline Adapter / Fix05, chỉ OA-01 và OA-05 còn lại

Tiếp tục tại `D:\VAB AI`, giữ checkout/dirty tree. Đọc AGENTS.md, [Verdict05](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_CODEX_VERDICT_05.md) và reviewer05 selection-phase-probes.json/script.

**OA-02/03/04 CLOSED ở phạm vi offline đã kiểm.** Các27case reviewer03 và7case reviewer04 đều đạt; control47/47exit0, provider mutation main suite46/47exit1 đã xác nhận. Không viết lại lifecycle/corpus/parser hoặc mở vòng preflight; chỉ sửa incremental2nhóm/4case dưới đây.

Tạo `work/phase7/local-integration-offline-adapter06/` và `docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_06.md` (nếu tồn tại dùng revision tiếp theo). Copy nguyên phần đúng từ05; không chỉnh code/raw/reviewer artifacts cũ, không promote scripts/e2e/source/config/package/canonical state.

1. **OA-01 — step target validation.** Thay blacklist bằng allowed target contract:
   - Normalize string/array thành mảng spec strings nguyên vẹn, hoặc reject dạng không hỗ trợ. Step11 string không bao giờ thành mảng ký tự.
   - Step09 đúng chat.spec.ts:2; Step11 đúng auth.spec.ts:15 + documents.spec.ts:78. Validate exact target set, không chỉ cấm chat; reject visual/foreign/extra/missing targets hoặc arbitrary CLI options.
   - Step10 chỉ draft admin accepted, vẫn PROPOSED khi execution profile chưa có. Array chat phải reject như string chat.
   - Tests gồm các3counterexamples, positive default/explicit accepted targets và schema lỗi; chỉ inspect plan/args/env, không Playwright discovery/run. Giữ reporter/list+json/env/output/DSN/bootstrap wiring đã đúng.

2. **OA-05 — phase evidence khi không container.** Nhánh PRE_CONTAINER_LIFECYCLE_PHASE cũng phải có valid current-session journal/resource state. Thiếu journal, malformed journal hoặc mismatch current context phải reject trước DB/container callbacks; không coi journal absent là container absent. Genuine context + caller scenario string một mình chưa đủ proof. Giữ control legitimate pre-container có journal chứng minh chưa tạo container → NOT_APPLICABLE; current journal còn owned container → không được bỏ qua. Không sửa query/residual schema/ownership/outcome behavior đã đạt. Tests kiểm actual callback counts0 cho thiếu/sai evidence và positive owned cleanup/pre-container vẫn PASS.

Chỉ nên thay buildSpawnPlan target branch và cleanup preflight (cùng helper nhỏ thật sự cần), cộng tests/report mới. Nếu phải đổi vùng khác, nêu lý do cụ thể và recheck behavior affected; không refactor rộng hoặc rút tests/implementation để khớp số case.

Kiểm syntax, targeted positive/negative cases, recheck34case cũ và main suite mutation guard thực trên copy: clean exit0, defective-module main suite FAIL+actual exit1. Lưu output trong work mới; main suite hiện có output hardcoded adapter05 phải redirect, không ghi đè test-results cũ. Không chạy reviewer script trực tiếp nếu nó ghi lại evidence reviewer; copy/adapt paths/output mới.

Regression ledger ngắn mapping2finding→4cases→change→control/negative commands/actual exits; report giữ CLOSED của OA-02/03/04 và ghi limitations runtime. Draft admin/source-bound SQL vẫn chưa chạy. Không tạo ma trận/journeys mới.

Snapshot SHA-256+path-set trước/sau bảo toàn252src cùng scripts/e2e/drizzle/config/canonical artifacts/dirty bytes; chỉ allow work/docs mới. Không env/secrets thật/private content scan, DB5432/15432/cloud/connect, seed/migrate/backfill, Next/server/browser/Playwright/build/broad suite/live AI, Docker/WSL/system/dependency install/start/stop, subagent, ACL changes, branch/worktree/commit/push/reset/clean/stash/revert. Hoàn thành work-only Fix05 rồi bàn giao Codex review; chưa có quyền hạ tầng/integration execution.
