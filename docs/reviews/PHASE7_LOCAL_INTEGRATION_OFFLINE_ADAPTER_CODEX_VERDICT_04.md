# Codex Verdict04 — Offline Adapter / Fix03, Revision04

11/11/2026, Asia/Saigon. Workspace `D:\VAB AI`.

**OA-04 CLOSED ở phạm vi result parser và main-suite failure/mutation gates đã kiểm. OA-01/02/03/05 PARTIAL, còn OPEN.** Revision04 đã khép kín27case của Verdict03, nhưng còn7residual cases dưới đây. Chưa promote/chạy tích hợp. PFI-01–04 và các checkpoint UI/No-DB giữ CLOSED theo phạm vi accepted.

Đầu vào: [report04](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_04.md), modules/evidence tại `work/phase7/local-integration-offline-adapter04/`. Không sửa original author files/raw.

## Kiểm chứng độc lập

- Recheck reviewer03 với import trỏ adapter04: **9controls đúng, 0/27 lỗi cũ tái hiện**, actual exit0. Chỉ adapt fake filesystem argument cho API mới dùng cùng injected fs ở check/read, không đổi điều kiện nghiệm thu. [Recheck JSON](../../work/phase7/local-integration-offline-adapter-codex-review04/recheck-review03.json), [script](../../work/phase7/local-integration-offline-adapter-codex-review04/recheck-review03.mjs).
- Main suite tác giả trên copy riêng: **34/34, actual exit0**. Mutation module copy bỏ provider guard, cùng suite: **33/34, 1FAIL, actual exit1**. [Control metadata](../../work/phase7/local-integration-offline-adapter-codex-review04/author-control/run-meta.json), [negative metadata](../../work/phase7/local-integration-offline-adapter-codex-review04/author-negative/run-meta.json). Failure propagation và implementation mutation đã đạt.
- Probe residual:4controls đúng, **7/7 residuals tái hiện** bằng fake callbacks/data. [Residual JSON](../../work/phase7/local-integration-offline-adapter-codex-review04/residual-probes.json), [script](../../work/phase7/local-integration-offline-adapter-codex-review04/residual-probes.mjs). Không phải DB/app/process runtime proof.
- Đã khôi phục DSN contract, structured step bootstrap, context brand, independent deadline/early exit, sync-kill timer cleanup, corpus provider/model/ordinal/types, synthetic cleanup query. Giữ các phần này, không viết lại module rộng.

## OA-01 — P1, PARTIAL: wiring Playwright report/env và selection còn thiếu

buildSpawnPlan cho Step09 trả jsonReportFile nhưng args không có --reporter=list,json; options không có env đã allowlist/PLAYWRIGHT_JSON_OUTPUT_NAME. Config repo vẫn reporter=list. Vì vậy metadata đường dẫn chưa thành JSON output routing hoặc sanitized spawn options; chưa có execution adapter khác nối phần thiếu trong packet này.

Step11 gọi với commandSpec rỗng vẫn valid:true và chọn e2e/chat.spec.ts:2 thay auth.spec.ts:15 + documents.spec.ts:78. Step10 cũng dùng default chat nếu thiếu specTarget. Đây là nhầm step scope, không phải chạy full R08.

**Cần sửa:** bind env/reporter/output vào structured plan hoặc một composition adapter có kiểm chứng rõ; step selections lấy mapping accepted hoặc reject missing/wrong target, không fallback mọi step về chat. Helper/test mới chưa có vẫn PROPOSED, không tạo scripts/e2e gốc để né scope. Không chạy các plans.

## OA-02 — P1, PARTIAL: chưa xử lý child error trong startup

startServer gắn listener exit nhưng không error. Fake child emit error khiến EventEmitter ném lỗi ra ngoài; reviewer bắt lỗi đó để probe không crash. Nếu sau đó readiness=true thì lifecycle vẫn success:true. Packet/report có claim early error handling nhưng chưa có nhánh này.

**Cần sửa:** register startup error handler trước readiness, settle failure theo error thực và clear timers/listeners; không cho ready sau error. Xử lý fork synchronous throw theo cùng API failure contract nếu cần. Giữ deadline, actual exit và shutdown state machine đã đạt; fake child/clock only.

## OA-03 — P1, PARTIAL: counts và row dùng hai đồng hồ khác nhau

verifyCorpusReadiness dùng context.now cho counts khi options.now thiếu, nhưng gọi evaluateCorpusChunkRow(targetRow, options) nên row dùng system Date thay context. Probe dùng context.now=2100-01-01 và row expires_at=2099-01-01: pure predicate với context.now reject đúng, integrated verifier lại ready:true vì đang dùng đồng hồ khác.

Ngoài ra evaluateCorpusChunkRow với options.clock.now() trảNaN vẫn accept row hết hạn2020; nhánh clock không validate Date như nhánh options.now.

**Cần sửa:** resolve và validate một evaluation instant cho cả counts/row, kể cả injected clock và context fallback; invalid clock luôn fail. Giữ toàn bộ corpus/counts/provenance predicates đã khôi phục. Không đổi SQL/seed/schema hoặc thời hạn sản phẩm.

## OA-04 — CLOSED trong scope đã kiểm

Exact normalized file identity, mandatory file/title/line/project, single execution result, bijection/count/status/exit/error gates của các findings trước đã được sửa; independent27case recheck và mutation đã đạt. Giữ parser và suite behavior này; không mở lại chỉ để thay tổng số tests. Browser consumer/integration vẫn NOT RUN.

## OA-05 — P1, PARTIAL: dependency preflight và no-container scenario còn lỏng

Với genuine context, owned container/journal nhưng thiếu containerExecutor, dbExecutor vẫn được gọi1lần trước khi phát hiện dependency thiếu. Điều này trái yêu cầu reject trước callbacks khi required preconditions chưa đủ.

Với journal có owned container của run, caller bỏ containerId và đặt requireContainer=false, không phase/scenario proof: helper vẫn success:true và containerRemoved=true dù không có stop/rm. Boolean còn bỏ qua obligation đã tạo, thay vì validated pre-container phase.

**Cần sửa:** kiểm đủ dependencies/ownership/resource phase trước DB/container callbacks. No-container phải dựa journal/phase được validate; không để caller bool bỏ tài nguyên owned. Kết quả phân biệt not-applicable với actual removed, không gán removed=true cho resource chưa dọn. Giữ strict residuals/query/outcome/context fixes đã đạt; cleanup chỉ fake executor trong lượt sửa.

## Preservation và điểm dừng

252/252src khớp checkpoint; các tập preflight393/337/424/438/456files và offline473/512/557files không đổi. Snapshot reviewer04 gồm609files liên quan không đổi, không thêm path src/scripts/e2e/drizzle. [Preservation audit](../../work/phase7/local-integration-offline-adapter-codex-review04/preservation-audit.json).

Controls/mutation chỉ ở reviewer copies; probes dùng inspected offline modules, fake child/clock/DB/container và data. Không DB/app/Docker, seed/migrate/backfill, browser/discovery/build/live AI/install, promote hoặc source/config/canonical changes.

Tiếp theo dùng [Fix04 prompt](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_FIX_PROMPT_04.md), chỉ sửa7residuals của4finding còn mở, giữ OA-04 và các behavior đã đạt. Chưa có quyền hạ tầng/integration execution.
