# Codex Verdict05 — Offline Adapter / Fix04, Revision05

11/11/2026, Asia/Saigon. Workspace `D:\VAB AI`.

**OA-02 và OA-03 CLOSED ở phạm vi implementation/offline đã kiểm; OA-04 giữ CLOSED. OA-01/OA-05 còn OPEN/PARTIAL với4case cụ thể.** Chưa promote/chạy tích hợp. PFI-01–04/UI-No-DB checkpoints giữ CLOSED trong phạm vi accepted.

Đầu vào: [report05](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_05.md), code/evidence tại `work/phase7/local-integration-offline-adapter05/`. Original code/report/raw của tác giả được bảo toàn.

## Đã kiểm độc lập

- Recheck27case reviewer03:9controls đúng, **0/27 tái hiện**. [JSON](../../work/phase7/local-integration-offline-adapter-codex-review05/recheck-review03.json).
- Recheck7case reviewer04:4controls đúng, **0/7 tái hiện**. [JSON](../../work/phase7/local-integration-offline-adapter-codex-review05/residual-probes.json). Các7case này đã đạt; không yêu cầu làm lại.
- Main suite trên reviewer copy, redirect output khỏi đường dẫn hardcoded của tác giả: **47/47, actual exit0**. Bỏ provider guard trong module copy rồi chạy cùng main suite: **46/47, 1FAIL, actual exit1**. [Control metadata](../../work/phase7/local-integration-offline-adapter-codex-review05/author-control/run-meta.json), [negative metadata](../../work/phase7/local-integration-offline-adapter-codex-review05/author-negative/run-meta.json). Script mutation riêng của tác giả không thay bằng chứng main-suite mutation; reviewer đã cung cấp bằng chứng này.
- Residual check:3controls đúng và **4/4 case còn thiếu tái hiện**, thuộc2finding cũ. [Selection/phase JSON](../../work/phase7/local-integration-offline-adapter-codex-review05/selection-phase-probes.json), [script](../../work/phase7/local-integration-offline-adapter-codex-review05/selection-phase-probes.mjs).

## OA-02 — CLOSED (offline lifecycle scope)

Startup error/fork throw handling đã thêm, chặn readiness success sau error và dọn startup listeners/timers. Independent deadline, early exit, genuine context gate, actual child-handle ownership, shutdown state machine và synchronous send/kill cleanup giữ đúng trong các kiểm tra đã thực hiện. Không suy thành lifecycle runtime của Next/Windows đã chạy.

## OA-03 — CLOSED (offline corpus/counts scope)

Unified evaluation instant đã được dùng cho counts và row; authentic context clock được truyền vào integrated predicate, invalid injected clock fail-closed. Giữ full corpus/status/provider/model/ordinal/vector/counts/provenance/invocation predicates và SQL0params. Positive controls, prior counterexamples và provider mutation đã kiểm. Không phải proof retrieval/DB readiness thực.

## OA-04 — giữ CLOSED

Result parser không đổi logic so với revision đã accepted; main-suite failure propagation và implementation mutation được xác nhận lại. Browser consumer vẫn NOT RUN. Draft admin vẫn PROPOSED.

## OA-01 — P1, PARTIAL: validate targets bằng blacklist chưa đủ

Wiring reporter/env và default Step11 đã sửa đúng. Còn ba case trong buildSpawnPlan:

1. Step11 nhận specTarget string `e2e/auth.spec.ts:15`, dùng spread trên chính string thay vì array: args trở thành các ký tự e,2,e,/,...; vẫn valid:true.
2. Step11 nhận array `['e2e/visual.spec.ts']` vẫn valid:true, dù accepted guard step phải là auth:15 + documents:78.
3. Step10 nhận array `['e2e/chat.spec.ts:2']` vượt kiểm tra chỉ áp dụng cho string, vẫn valid:true và chạy sai scope.

**Cần sửa:** normalize/validate input schema rồi match exact allowed target set theo step, hoặc reject override không được hỗ trợ. Không chỉ blacklist chat; không spread string thành characters. Step09 chat:2, Step11 đúng2guard targets; Step10 chỉ draft admin accepted và giữ PROPOSED khi chưa có execution profile. Các paths/specs khác hoặc options tùy ý không được nhận như step đã duyệt. Không chạy các plans để kiểm.

## OA-05 — P1, PARTIAL: pre-container vẫn nhận thiếu journal

Owned-container bypass và missing containerExecutor đã sửa đúng. Tuy nhiên, genuine context + scenario='PRE_CONTAINER_LIFECYCLE_PHASE' + dbExecutor, **không có journal**, vẫn gọi fake DB1lần rồi success:true và containerRemoved='NOT_APPLICABLE'. Hàm không có chứng cứ không tồn tại resource; caller string vẫn đóng vai trò phase proof.

**Cần sửa:** mandatory valid journal/current-session state cho cả nhánh không container, xác minh absence/phase trước callback; thiếu/malformed/mismatched journal phải reject và callback0. Giữ control hợp lệ là pre-container phase có current journal chứng minh chưa có container, kết quả NOT_APPLICABLE. Không nhận absence of journal như absence of container. Không mở rộng cleanup SQL hay sửa behavior đã đúng.

## Preservation và điểm dừng

252/252src khớp checkpoint; các tập preflight393/337/424/438/456files và offline473/512/557/609files không đổi. Snapshot reviewer05 gồm662files liên quan không đổi; không có additions src/scripts/e2e/drizzle. [Preservation audit](../../work/phase7/local-integration-offline-adapter-codex-review05/preservation-audit.json).

Chỉ inspected offline modules, fake process/clock/DB/container, static SQL và reviewer copies. Không DB/app/Docker, seed/migrate/backfill, browser/discovery/build/live AI/install, promote hoặc source/config/canonical changes.

Tiếp theo [Fix05 prompt](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_FIX_PROMPT_05.md): sửa đúng2nhóm/4case còn lại, giữ OA-02/03/04 CLOSED và các34case trước đã đạt. Chưa cấp quyền hạ tầng/integration execution.
