# Codex verdict — Phase 7 Gói 2A, vòng 11

Ngày **01/11/2026**, Asia/Saigon. Review `VAB-AI-P7-PACKAGE02A-CLAUDE-REV11`, Report 11 và attachment bàn giao.

**Verdict: BLOCKED. Bản 11 có tiến bộ thực về kiến trúc.** Browser đã nằm trong worker riêng, parent bind identity trước khi gửi `run`; guard thời gian nghiêm và app root/env riêng đã được triển khai. Phần cần sửa tiếp tập trung ở aggregate verdict, phép xác minh isolation và helper cleanup của fault tests. Chống flash liên tục vẫn PENDING; chưa mở 2B hoặc các gói bố cục UI.

## Kiểm chứng độc lập

- Report 11 SHA256 **`5E7D498706F5536B1550FA8E6DFB313FA294507566F3C7DC62C27CB0E32EF593`**, khớp attachment.
- **28 hashes đầu vào** khớp: 27 dòng hash đầy đủ trong §9 và chính report. Hai evidence indexes có **65 entries** đều khớp: 52 implementation evidence + 13 browser evidence. Legacy Rev10 khớp source snapshot Review 10.
- Chạy **41 tests: 36 PASS / 5 FAIL**: 18 unit/isolation của người triển khai PASS, 17 theme/brand PASS, 6 probe độc lập có 1 control PASS / 5 fault/negative-control FAIL. Raw lifecycle group: 24 tests, 19 PASS / 5 FAIL, exit 1; theme group: 17 PASS, exit 0.
- ESLint trên `work/phase7/lifecycle` và CLI: **exit 0**, output rỗng. Repository TypeScript `--noEmit --incremental false`: **exit 0**, output rỗng; không coi đây là typecheck các `.mjs` ngoài tsconfig.
- **705 mục inventory trước/sau không đổi**, gồm source bàn giao, evidence có sẵn, frozen files và R08 read-only. Git status trước/sau khớp. Không chứng nhận toàn bộ lịch sử dirty tree.
- Probes mới gọi **runHarness/OwnedChild/process-tree thật**, thay fork/snapshot/IPC bằng synthetic children, không sửa implementation/config theo hình dạng mock. Env negative control chạy module `@next/env` đang cài với filesystem hoàn toàn giả. Các unit loader controls do người triển khai cung cấp chạy Node ngắn hạn trên thư mục synthetic. **Không đọc `.env` thật, không chạy Next/browser/DB, không signal/taskkill thật.**
- Chưa tự chạy lại 19 process-fault scenarios vì helper cleanup chưa kiểm identity (R11-03). Chưa chạy CLI browser thật khi aggregate/isolation negative controls còn FAIL. Không coi 37/37 tự báo là kết quả độc lập của Codex.

## P7-2A-R11-01 — P1 — Aggregate vẫn PASS sau lỗi worker teardown hoặc exit 3

Vị trí: [harness-core.mjs:200](<D:/VAB AI/work/phase7/lifecycle/harness-core.mjs:200>), [299](<D:/VAB AI/work/phase7/lifecycle/harness-core.mjs:299>), [304](<D:/VAB AI/work/phase7/lifecycle/harness-core.mjs:304>), [322](<D:/VAB AI/work/phase7/lifecycle/harness-core.mjs:322>).

Parent chỉ đưa `launchPending`, `closeError`, `launchError` từ worker teardown report vào lifecycleErrors, bỏ qua `workerTeardownReport.errors`. Records có `exit.code/signal`, nhưng aggregate không xét nonzero exit của worker/server sau khi suite báo PASS. `CONFIRMED_TERMINATED` chỉ chứng minh process đã mất; không xác nhận child hoàn tất thành công.

Hai probe giữ cùng giao thức và main implementation; suite báo đúng 8 PASS, identity/root termination đều được xác minh trong model, không hard kill:

```text
control:                 worker exit 0, errors=[]     -> PASS
worker-errors:           teardown.errors=[IPC error], exit 3 -> PASS
worker-nonzero:          worker exit 3 sau suite-result       -> PASS
```

Hai tình huống lỗi đều có `teardownSuccess=true`, `lifecycleErrorsCount=0`, aggregate `exitCode=0`. Probe ghi nhận đây là PASS sai, không phải process còn sống. Không khẳng định đã quan sát IPC lỗi thật trong CLI bàn giao.

**Cần sửa tại aggregate:** thu nhận mọi worker teardown errors, kiểm termination exit/signal theo contract của từng root, ghi FAIL với lỗi child thay vì coi exit bất kỳ là thành công. Các lỗi callback/async báo sau suite-result vẫn phải được thu thập trước chốt verdict. Thiếu/unavailable teardown report cần có semantics rõ và fail closed nếu không thể xác nhận trạng thái worker. Giữ phân biệt “tài nguyên đã gone” với “lượt chạy đạt”. Thêm control sạch và faults vào cùng API runHarness, không tăng timeout để che lỗi.

## P7-2A-R11-02 — P1 — loadedEnvFiles bị mặc định thành rỗng từ export không tồn tại; parent không validate isolation report

Vị trí: [next-server-entry.mjs:47](<D:/VAB AI/work/phase7/lifecycle/next-server-entry.mjs:47>), [52](<D:/VAB AI/work/phase7/lifecycle/next-server-entry.mjs:52>), [harness-core.mjs:169](<D:/VAB AI/work/phase7/lifecycle/harness-core.mjs:169>), [358](<D:/VAB AI/work/phase7/lifecycle/harness-core.mjs:358>).

Entry dùng:

```javascript
const nextEnv = require("@next/env");
loadedEnvFiles = (nextEnv.loadedEnvFiles ?? []).map((f) => String(f.path));
```

Module đang cài export `initialEnv`, `loadEnvConfig`, `processEnv`, `resetEnv`, `updateInitialEnv`; **không export `loadedEnvFiles`**. Giá trị đó nằm trong kết quả `loadEnvConfig(...)`. Vì vậy telemetry hiện mặc định `[]` ngay cả khi loader thực sự đã đọc env file.

Negative control chạy module thật với filesystem hoàn toàn synthetic:

```text
loadEnvConfig(...).loadedEnvFiles = [".env"]
nextEnv.loadedEnvFiles = undefined
entry expression reports = []
```

Độc lập với lỗi getter, parent chỉ lưu serverReady vào evidence, không kiểm `cwd`, `dir`, `loadedEnvFiles` trước warmup/worker. Hai protocol probes để server báo `loadedEnvFiles=[".env"]`, hoặc `cwd` khác isolated root, **đều aggregate PASS** và lifecycleErrorsCount=0. Đây là thiếu assertion fail-closed, không phải bằng chứng entry hiện đã dùng sai cwd trong lượt thật.

**Phần đã đạt:** `prepareIsolatedRoot` thực sự copy app/config sang root khác, unit no-env-copy/negative-control loader PASS; child env loại Node preload/module-resolution controls, guard identity đã khôi phục. Finding này không phủ nhận phần triển khai đó và không khẳng định CLI bàn giao đã đọc secret/DB thật. Nó bác bỏ claim `loadedEnvFiles=[]` hiện là telemetry đã xác minh từ Next.

**Cần sửa:** lấy kết quả loader đúng API/module instance/root, không force reload và không đọc env thật để kiểm. Không thay unknown/error/missing field bằng `[]`. Parent xác nhận normalized cwd/dir khớp root dự kiến, loadedEnvFiles là mảng hợp lệ và rỗng, cùng contract env/isolation cần thiết; không đạt thì FAIL trước worker/browser. Thêm negative controls chứng minh telemetry phát hiện root synthetic có env file và parent từ chối report vi phạm. Cập nhật claim trong báo cáo mới, giữ nguyên Report 11.

## P7-2A-R11-03 — P1 — Fault test cleanup dùng PID cũ mà không kiểm lại ownership identity

Vị trí: [tests/helpers.mjs:23](<D:/VAB AI/work/phase7/lifecycle/tests/helpers.mjs:23>), [tests/lifecycle-faults.test.mjs:11](<D:/VAB AI/work/phase7/lifecycle/tests/lifecycle-faults.test.mjs:11>), [13](<D:/VAB AI/work/phase7/lifecycle/tests/lifecycle-faults.test.mjs:13>).

`killQuietly(pids)` gọi `process.kill(pid,"SIGKILL")` theo số PID. Suite tích lũy PID server/worker stand-ins và peers qua nhiều scenario, rồi `afterAll` signal lại toàn bộ, kể cả process đã chết từ trước và peers vừa bị cleanup. Không lưu/reverify creation identity. Nếu PID đã được tái sử dụng, helper có thể signal process không thuộc lượt chạy; `try/catch` không bảo vệ khỏi signal thành công tới PID bị reuse. Đây là code path quan sát trực tiếp, **không tuyên bố đã có peer thật bị kill**.

Authorization giới hạn chỉ dừng process do lượt sở hữu. Vì thế Codex không chạy lại nguyên 19 scenarios dùng cleanup này. Việc unit test `TreeTracker` không signal reused PID không chứng minh helper raw PID này an toàn; helper không gọi tracker.

**Cần sửa:** cleanup tests cũng lưu và xác minh PID + creation identity, dùng handle còn sở hữu hoặc `killVerifiedPid` phù hợp. Không signal theo registry số PID cũ hoặc tên fixture đơn thuần. Với bind/snapshot unavailable, fail/report và dùng handle ownership còn hợp lệ; không fallback raw PID. Thêm negative control cleanup khi PID reuse, bảo toàn original raw logs/evidence. Đây là sửa helper kiểm thử, không phải yêu cầu viết lại worker architecture.

## Trạng thái findings cũ và giới hạn

- **R10-01:** source đã chuyển đúng hướng sang owned worker, handshake trước launch, termination/sweep/residual verification; không còn thiếu worker như Rev10. Các unit đã chạy đạt; 19 process-fault cases và CLI thật vẫn là evidence của người triển khai đã kiểm hash, chưa được Codex chạy lại. Tổng lifecycle chưa nghiệm thu vì R11-01/R11-03.
- **R10-02:** guard creation time nghiêm đã khôi phục; stale/foreign root, clock injection, PID reuse và legacy negative control đạt trong unit độc lập. Không còn ngoại lệ epoch dành cho mock.
- **R10-03:** app root/env riêng đã có và unit đạt; runtime telemetry/validation còn lỗi R11-02. Không tiếp tục coi `__NEXT_PROCESSED_ENV` là cơ chế cô lập.
- **R10-04:** Report 11 đính chính các claim Report 10, phân biệt self-check với review độc lập và giữ raw FAIL là cải thiện đạt. Claim server tự báo loadedEnvFiles xác thực cần đính chính theo R11-02. Mapping đính chính ở phần đầu report dẫn §7 nhưng nội dung ở §6 là lỗi dẫn mục nhỏ, không tạo blocker riêng.
- **Persistence theme/brand:** 17/17 PASS; không cần sửa lại để xử lý findings này.
- **Anti-flash liên tục:** PENDING, chưa có slow hydration/timeline/negative control; milestone consistency chưa chứng minh mọi frame paint–hydrate. Không chuyển tiêu chí sang gói sau hoặc tuyên bố 2A hoàn tất.
- Report minh bạch giới hạn orphan tạo giữa hai lần sample và intermediate parent cũng biến mất. Periodic sampling/residual chỉ bao identities có thể quy gán, chưa là bằng chứng containment tuyệt đối cho mọi descendant. Không coi 37 PASS hoặc scan không còn tên fixture là loại bỏ giới hạn đã nêu; không tự mở Job Object/dependency ngoài quyền hiện có. Đánh giá/giải thích theo invariants và helpers R08 khi hoàn thiện review runtime.
- TCP scan là snapshot ở cuối suite, không tự chứng minh toàn bộ lịch sử không có DB connection. Env/root isolation và client fail-closed khi thiếu DATABASE_URL là evidence bổ trợ; không khẳng định đã xảy ra DB access. Codex không truy cập DB.

## Evidence, commands và bảo toàn

Root: [phase7-package02a-codex-review-11](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-11>).

- `lifecycle-results.json`: `92A8C90B9EB6366EBA1641F476DC765B3D6BA5E301A6786AED68BD7AFEB6629E`.
- `theme-results.json`: `422F605B3A7D6B4474B1F8BAA95186E452C1101407DA2B8CB1CBD5562C5ED1F7`.
- `protocol-worker-errors.json`: `750820BE9B76A7513513BC1BD84048145331F535E98FAB76617A231248FB8EFE`.
- `protocol-worker-nonzero.json`: `3DF089323E288FC9EB85698DA6FC55ECE08D86E54DF9D819AE8FA4653C966616`.
- `protocol-env-loaded.json`: `DCD556B284E22DFA9C45570134C0BA87335E238410C6155BAC5D3700851A45EE`.
- `protocol-wrong-root.json`: `5471566F41175C76BFBD6ECB19F3697D06FB3C601F3FFA92BF78CCBB3CA30E0D`.
- `next-env-export-negative-control.json`: `B87EB43754005C2A63422C4F86480BA4A8788FD0A0D69E4B2FC7553D5602EC4D`.
- `audit.json`: `4A32578D14EF8222D82FADEF357E8928BE18B556D44E4A99107F423D2A131B66`; `SHA256SUMS.json`: `B4654D5D5CE19147FD4CA7959CCAC0ACA604A94236A340B3F320708A4D26CF74`.
- [Probe độc lập](<D:/VAB AI/work/phase7/codex-review-package02a-11/reviewer.test.mjs>): `2F2DB2D6EBE178B5DBBE8AAA286A6B4BE28EA1E73720E3ADEF634D12DCC33464`. Source bàn giao được lưu nguyên bytes tại `source-snapshot/`.

```powershell
$env:P7_LIFECYCLE_EVIDENCE_DIR='D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-11/submitted-unit-observations'
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-11/vitest.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-11/lifecycle-results.json
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-11/theme.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-11/theme-results.json
```

Config envDir riêng, không load env repo/import DB. Các probe write-once; tái hiện phải dùng output/config mới, không chạy lại vào root này. Một lần finalize bị COPYFILE_EXCL chặn do cùng source có hai cách viết slash/backslash; đã giữ file snapshot có sẵn, đối chiếu hash rồi hoàn tất index, không ghi đè evidence. Chi tiết trong `finalize-recovery.json`.

CLI self-check 8/8, 38.5 s, exit 0 và 37 lifecycle tests PASS là số bàn giao, không cộng vào 41 tests độc lập. Hash evidence khớp không thay thế review source hoặc xác nhận runtime của Codex.

Codex chỉ thêm review/probe/config/audit/evidence mới, giữ nguyên app/source bàn giao, R08, frozen, baseline, Gate/backlog; không cài dependency, commit/reset/clean/stash hoặc spawn subagents. Tiếp tục trong Gói 2A và hồ sơ alignment đã chốt.

## Phạm vi sửa tiếp

Giữ kiến trúc owned worker hiện có; sửa tập trung ba điểm: thu nhận lỗi/exit vào verdict, đọc và validate isolation telemetry đúng, cleanup fault tests theo identity. Sau đó xuất báo cáo/evidence mới, kiểm lại negative controls rồi chạy fault scenarios/runtime có mục tiêu. Không dùng việc đổi implementation làm lý do bỏ tiêu chí an toàn hoặc mở 2B.
