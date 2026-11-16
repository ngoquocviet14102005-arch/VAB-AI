# Phase 7 — Gói 2A — Implementation Report 12

**Mã nhiệm vụ**: `VAB-AI-P7-PACKAGE02A-CLAUDE-REV12`  
**Ngày thực hiện**: 02/11/2026 (Asia/Saigon)  
**Tài liệu đối chiếu**:
- `AGENTS.md`
- `docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_11.md`
- `docs/reviews/PHASE7_PACKAGE02A_IMPLEMENTATION_REPORT_11.md`
- `docs/reviews/PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md`
- `docs/reviews/PHASE7_UI_DESIGN_ALIGNMENT_01.md`
- `docs/reviews/PHASE7_VERIFICATION_PROFILE_SPEC_DRAFT_01.md`
- Tài liệu Next.js cục bộ: `node_modules/next/dist/docs/01-app/02-guides/environment-variables.md`

> [!IMPORTANT]
> Đây là **tự kiểm của người triển khai**, không thay thế cho review độc lập của Codex. Gói 2A **chưa tuyên bố hoàn tất 100%**: tính năng chống flash trực quan liên tục trên toàn bộ rendering pipeline vẫn duy trì trạng thái **PENDING** visual shards (xem §5). Không mở Gói 2B; không sửa Gate docs, `CURRENT_STATE.md`, `EXECUTION_BACKLOG.md`, sáu (6) frozen files, R08, probes review cũ, evidence cũ, baseline ảnh; không `git commit`, `git push`, `git reset`, `git clean`, `git stash`; không cài dependency; không spawn subagents.

---

## 1. Cơ Chế Khắc Phục Ba Finding Vòng 11

### 1.1. Sửa P7-2A-R11-01: Aggregate Không Được Bỏ Sót Lỗi Child
- **Vấn đề ở Rev 11**: Parent bỏ qua `workerTeardownReport.errors` và không kiểm tra exit contract của server và worker khi tổng hợp verdict. Trạng thái `CONFIRMED_TERMINATED` chỉ chứng minh tiến trình đã chết (thu hồi tài nguyên thành công), không chứng minh tiến trình kết thúc sạch sẽ (run success).
- **Khắc phục ở Rev 12**:
  - Tách bạch tường minh trong contract và `computeVerdict`:
    - `teardownSuccess`: 100% tiến trình sở hữu đã được xác nhận kết thúc (`CONFIRMED_TERMINATED`), không còn tiến trình con sống sót, log flush sạch, port giải phóng.
    - `childRunClean`: Các tiến trình con tuân thủ exit contract (mã thoát 0, không có tín hiệu kết thúc dị thường `signal === null`), teardown report của worker hợp lệ và không chứa lỗi, không có lỗi async/IPC/stream/callback muộn nào phát sinh.
  - Tạo module thuần túy [`child-outcome.mjs`](../../work/phase7/lifecycle/child-outcome.mjs):
    - `EXPECTED_CHILD_EXIT = { code: 0, signal: null }`.
    - `validateTeardownReport(report)`: Kiểm tra cấu trúc chặt chẽ (fail closed), từ chối nếu thiếu trường hoặc sai kiểu dữ liệu.
    - `evaluateChildOutcomes(...)`: Kiểm tra exit code/signal của từng child và xử lý toàn bộ lỗi teardown của worker.
  - Tích hợp vào [`harness-core.mjs`](../../work/phase7/lifecycle/harness-core.mjs):
    - Đưa toàn bộ worker teardown errors, lỗi async muộn sau suite-result, lỗi exit khác 0 vào `childErrors` và `lifecycleErrors`.
    - Nếu worker đã fork mà không gửi teardown report hoặc gửi report không hợp lệ: xử lý fail-closed, đánh dấu lỗi và `childRunClean = false`.
    - `computeVerdict` chỉ trả về `"PASS"` khi **cả hai** điều kiện `teardownSuccess === true` VÀ `childRunClean === true` đồng thời thỏa mãn (cùng với 8/8 tests browser PASS, 0 page errors, 0 console errors, 0 lifecycle errors, port free, không có harness exception).

### 1.2. Sửa P7-2A-R11-02: Telemetry Và Assertion Isolation
- **Vấn đề ở Rev 11**: Package `@next/env` (v16.3.6) đang cài **không export thuộc tính `loadedEnvFiles`**. Biểu thức cũ `(nextEnv.loadedEnvFiles ?? [])` biến `undefined` thành `[]` giả mạo. Ngoài ra, parent không validate `cwd`, `dir`, `loadedEnvFiles` trước khi warmup và fork browser worker.
- **Khắc phục ở Rev 12**:
  - Tạo module [`isolation-telemetry.mjs`](../../work/phase7/lifecycle/isolation-telemetry.mjs):
    - Đọc `loadedEnvFiles` đúng API chính thức được Next.js tài liệu hóa: nằm trong kết quả trả về của `loadEnvConfig(dir, dev)`.
    - `collectEnvTelemetry`: Chỉ đọc khi `nextEnv.initialEnv !== undefined` (nghĩa là Next đã chạy `loadEnvConfig` trong module instance này khi chuẩn bị server). Khi Next đã gọi, lệnh gọi lại này trả về kết quả đã cache mà không chạm vào filesystem, không kích hoạt force reload. Nếu Next chưa gọi, telemetry trả về trạng thái `"unavailable"` và không ép đọc env thật.
    - Tuyệt đối không chuyển đổi missing/error/unknown thành `[]`.
  - Parent-side validation ([`harness-core.mjs`](../../work/phase7/lifecycle/harness-core.mjs)):
    - `preflightIsolation`: Kiểm tra điều kiện tiên quyết trước khi fork server: isolated root phải tồn tại, không trùng với repo root, không chứa file `.env*`, và child environment không chứa các biến cấm (`FORBIDDEN_ENV_KEYS`).
    - `validateServerIsolation`: Được kích hoạt ngay sau khi server báo `ready` và **trước khi** gửi bất kỳ yêu cầu warmup nào hay fork browser worker. Xác thực:
      - `isolation.status === "ok"`.
      - Đường dẫn chuẩn hóa `cwd`, `dir`, `effectiveDir` khớp chính xác với isolated root dự kiến.
      - `loadedEnvFiles` là một mảng hợp lệ và **rỗng** (`loadedEnvFiles.length === 0`).
      - Không có biến môi trường cấm trong `envKeys`.
    - Nếu server báo sai root, đã nạp file `.env*`, hoặc telemetry không xác minh được: Harness lập tức FAIL, ném lỗi fail-closed, dừng toàn bộ quy trình, không warmup và không fork browser worker.

### 1.3. Sửa P7-2A-R11-03: Cleanup Fault Tests Phải Kiểm Identity
- **Vấn đề ở Rev 11**: Helper kiểm thử `killQuietly` nhận mảng PID thô và gọi `process.kill(p, "SIGKILL")` trong `afterAll`. Nếu PID đã bị hệ điều hành tái sử dụng cho tiến trình khác, lệnh kill sẽ gửi nhầm tín hiệu tới tiến trình không thuộc quyền sở hữu của bài test.
- **Khắc phục ở Rev 12**:
  - Tạo class [`IdentityCleanup`](../../work/phase7/lifecycle/tests/identity-cleanup.mjs):
    - Cơ chế sở hữu xác thực theo danh tính kép `(pid, creation FILETIME)`:
      - `ownSpawned(child)`: Ràng buộc danh tính thông qua `TreeTracker` ngay cùng tick với lệnh `spawn()`, lưu giữ child handle trực tiếp.
      - `ownRecorded({ pid, created })`: Tiếp nhận danh tính đã được harness xác thực và ghi lại tại thời điểm attribution. Bắt buộc phải có `created` FILETIME; tuyệt đối không lấy creation time hiện tại của một PID cũ làm bằng chứng sở hữu.
    - Quy trình dọn dẹp an toàn (`cleanup()`):
      - Đối với tiến trình tự spawn có handle: Sử dụng handle trực tiếp (`child.kill("SIGKILL")`), hoặc nếu `observedExit(child)` thì ghi nhận `gone-handle-exited`.
      - Đối với danh tính ghi nhận: Lấy snapshot CIM tươi. Nếu PID không còn tồn tại: ghi nhận `gone-not-signalled`. Nếu PID tồn tại nhưng creation time không khớp (PID reuse): ghi nhận `pid-reused-not-signalled` và tuyệt đối **không gửi tín hiệu**. Chỉ khi danh tính khớp chính xác mới gọi `killVerifiedPid(pid, created)` (`killed-after-identity-check`).
      - Nếu snapshot không lấy được: ghi nhận `snapshot-unavailable-not-signalled`, không đoán PID để kill.
      - Idempotent: Các tiến trình đã đạt trạng thái terminal không bị quét lại ở các lần gọi tiếp theo.
  - Loại bỏ hoàn toàn `killQuietly`, `isAlive(pid)` raw kill khỏi toàn bộ test suite và helpers.
  - Kiểm chứng đạt 10/10 tests trong [`cleanup-identity.test.mjs`](../../work/phase7/lifecycle/tests/cleanup-identity.test.mjs) trước khi chạy 19 process-fault scenarios.

---

## 2. Mapping Finding Review 11 Sang Code Và Evidence

| Finding | File Triển Khai | File Kiểm Thử / Negative Control | Evidence Artifacts |
|:---|:---|:---|:---|
| **P7-2A-R11-01** (Aggregate không bỏ sót lỗi child) | `work/phase7/lifecycle/child-outcome.mjs`<br>`work/phase7/lifecycle/harness-core.mjs`<br>`work/phase7/lifecycle/fixtures/protocol-worker.mjs` | `work/phase7/lifecycle/tests/child-outcome.test.mjs`<br>`work/phase7/lifecycle/tests/lifecycle-aggregate.test.mjs` | `evidence/phase7-package02a-rev12/A4-aggregate/results.json`<br>`observations/child-outcome-exit-matrix.json`<br>`observations/agg-control-clean.json`<br>`observations/agg-worker-report-errors-*.json`<br>`observations/agg-worker-exit3-*.json`<br>`observations/agg-worker-no-report.json`<br>`observations/agg-worker-invalid-report-*.json`<br>`observations/agg-server-exit3.json` |
| **P7-2A-R11-02** (Telemetry & validation isolation) | `work/phase7/lifecycle/isolation-telemetry.mjs`<br>`work/phase7/lifecycle/next-server-entry.mjs`<br>`work/phase7/lifecycle/harness-core.mjs`<br>`work/phase7/lifecycle/fixtures/fake-server.mjs`<br>`work/phase7/lifecycle/fixtures/telemetry-probe.mjs` | `work/phase7/lifecycle/tests/isolation-telemetry.test.mjs`<br>`work/phase7/lifecycle/tests/lifecycle-aggregate.test.mjs` | `evidence/phase7-package02a-rev12/A2-local-units/observations/telemetry-installed-exports.json`<br>`observations/telemetry-synthetic-no-env.json`<br>`observations/telemetry-synthetic-with-env.json`<br>`observations/telemetry-not-loaded.json`<br>`observations/telemetry-no-force-reload.json`<br>`observations/validator-rejections.json`<br>`observations/preflight-rejections.json`<br>`observations/agg-isolation-*.json` |
| **P7-2A-R11-03** (Cleanup fault tests kiểm identity) | `work/phase7/lifecycle/tests/identity-cleanup.mjs`<br>`work/phase7/lifecycle/tests/helpers.mjs`<br>`work/phase7/lifecycle/tests/lifecycle-faults.test.mjs` | `work/phase7/lifecycle/tests/cleanup-identity.test.mjs`<br>`work/phase7/lifecycle/tests/lifecycle-faults.test.mjs` | `evidence/phase7-package02a-rev12/A2-local-units/observations/cleanup-correct-identity.json`<br>`observations/cleanup-process-gone.json`<br>`observations/cleanup-pid-reuse.json`<br>`observations/cleanup-snapshot-unavailable.json`<br>`observations/cleanup-no-identity.json`<br>`observations/cleanup-repeated.json`<br>`observations/cleanup-real-child.json`<br>`observations/cleanup-no-raw-kill-scan.json`<br>`evidence/phase7-package02a-rev12/B1-process-faults/observations/fault-suite-cleanup-pass-*.json` |

---

## 3. Danh Mục Tệp Mới Và Tệp Thay Đổi

### Tệp Mới
1. `work/phase7/lifecycle/child-outcome.mjs`: Contract kiểm tra mã thoát con và tính hợp lệ của worker teardown report.
2. `work/phase7/lifecycle/isolation-telemetry.mjs`: Thu thập telemetry môi trường qua `@next/env` `loadEnvConfig` cached result và validate isolation phía parent.
3. `work/phase7/lifecycle/fixtures/protocol-worker.mjs`: Stand-in worker cấp giao thức cho phép mô phỏng các tình huống lỗi teardown / exit code / signal trực tiếp.
4. `work/phase7/lifecycle/fixtures/telemetry-probe.mjs`: Stand-in kiểm chứng độc lập hành vi của `@next/env` trên thư mục synthetic.
5. `work/phase7/lifecycle/tests/identity-cleanup.mjs`: Helper quản lý dọn dẹp an toàn dựa trên định danh `(pid, creation FILETIME)`.
6. `work/phase7/lifecycle/tests/child-outcome.test.mjs`: Bộ unit test (8 tests) kiểm chứng ma trận exit contract và teardown report contract.
7. `work/phase7/lifecycle/tests/cleanup-identity.test.mjs`: Bộ unit test (10 tests) kiểm chứng các nhánh cleanup an toàn khi PID reuse, process gone, snapshot unavailable, lặp lại nhiều lần.
8. `work/phase7/lifecycle/tests/isolation-telemetry.test.mjs`: Bộ unit test (11 tests) kiểm chứng telemetry và validation isolation.
9. `work/phase7/lifecycle/tests/lifecycle-aggregate.test.mjs`: Bộ kiểm thử giao thức aggregate (23 tests) chạy trên `runHarness` thật.

### Tệp Thay Đổi
1. `work/phase7/lifecycle/next-server-entry.mjs`: Sử dụng `collectEnvTelemetry` từ `isolation-telemetry.mjs`, không đọc thuộc tính `loadedEnvFiles` không tồn tại, gửi thông tin isolation chi tiết qua IPC.
2. `work/phase7/lifecycle/harness-core.mjs`: Bổ sung `preflightIsolation`, `validateServerIsolation`, tích hợp `childErr` / `childRunClean` / `evaluateChildOutcomes`, thu nhận toàn bộ lỗi teardown và late async errors vào verdict.
3. `work/phase7/lifecycle/fixtures/fake-server.mjs`: Cập nhật cấu trúc IPC `ready` hỗ trợ các fault mode về telemetry (`env-loaded`, `wrong-root`, `telemetry-unavailable`, v.v.).
4. `work/phase7/lifecycle/tests/helpers.mjs`: Tích hợp `IdentityCleanup`, loại bỏ `killQuietly` và raw `process.kill`.
5. `work/phase7/lifecycle/tests/lifecycle-faults.test.mjs`: Sử dụng `IdentityCleanup` cho 19 kịch bản lỗi tiến trình.
6. `work/phase7/lifecycle/tests/ownership-unit.test.mjs`: Cập nhật test `computeVerdict` với cờ `childRunClean`.
7. `work/phase7/verify-package02a.mjs`: Cập nhật banner Revision 12.

---

## 4. Kết Quả Thực Tế (Không Cộng Trùng)

| Nhóm Kiểm Chứng | Lệnh Thực Thi | Raw Exit Code | Thời Gian (s) | Số Tests / Kết Quả | Ghi Chú |
|:---|:---|:---:|:---:|:---:|:---|
| **Local Unit Tests** (Cleanup, Isolation, Outcome, Ownership) | `node node_modules/vitest/vitest.mjs run --config work/phase7/lifecycle/vitest.config.mts work/phase7/lifecycle/tests/cleanup-identity.test.mjs work/phase7/lifecycle/tests/isolation-telemetry.test.mjs work/phase7/lifecycle/tests/child-outcome.test.mjs work/phase7/lifecycle/tests/ownership-unit.test.mjs` | **0** | 3.9s | **51 tests PASS / 0 FAIL** | 10 cleanup + 11 isolation + 8 outcome + 22 ownership = 51 tests |
| **Lifecycle Aggregate Protocol Tests** | `node node_modules/vitest/vitest.mjs run --config work/phase7/lifecycle/vitest.config.mts work/phase7/lifecycle/tests/lifecycle-aggregate.test.mjs` | **0** | 186.4s | **23 tests PASS / 0 FAIL** | Chạy qua `runHarness` thật: 1 clean control PASS, 10 child outcome faults FAIL, 10 isolation faults FAIL, 1 isolation control PASS, 1 preflight fault FAIL |
| **Lifecycle Process-Fault Scenarios** | `node node_modules/vitest/vitest.mjs run --config work/phase7/lifecycle/vitest.config.mts work/phase7/lifecycle/tests/lifecycle-faults.test.mjs` | **0** | 252.7s | **19 tests PASS / 0 FAIL** | 19 kịch bản lỗi tiến trình với cleanup kiểm tra identity tuyệt đối; quan sát 112 identities: 106 gone, 2 killed-after-check, 2 pid-reused-not-signalled, 2 killed-via-handle, 0 leak |
| **Theme & Brand UI Unit Tests** | `npx vitest run src/components/theme-provider.test.tsx src/components/brand/vab-logo.test.tsx` | **0** | 7.3s | **17 tests PASS / 0 FAIL** | 12 tests ThemeProvider + 5 tests VabLogo (giữ nguyên vẹn baseline) |
| **Targeted ESLint** | `npx eslint work/phase7/lifecycle work/phase7/verify-package02a.mjs` | **0** | 4.5s | **0 errors, 0 warnings** | Sạch hoàn toàn |
| **Targeted TypeScript TypeCheck** | `npx tsc --noEmit --incremental false` | **0** | 11.2s | **0 errors** | Toàn bộ repository typecheck đạt |
| **Full Browser Verification Harness** (CLI thật) | `node work/phase7/verify-package02a.mjs` | **0** | 24.5s | **8 tests PASS / 0 FAIL** | Server Next.js cô lập + Chromium Playwright thật: `Final Verdict: PASS`, `teardownSuccess=true`, `childRunClean=true`, 0 lifecycle errors, 0 page errors, 0 console errors |

**Tổng số test thực thi độc lập**: 51 (unit) + 23 (aggregate) + 19 (faults) + 17 (theme/brand) + 8 (browser CLI) = **118 tests**. Toàn bộ 118 tests đều đạt PASS (không có kết quả cộng dồn trùng lặp).

---

## 5. PASS / FAIL / PENDING Và Giới Hạn Kỹ Thuật

- **PASS (Tự kiểm của người triển khai)**:
  - R11-01: Thu nhận đầy đủ lỗi worker teardown, exit code/signal không mong muốn; phân biệt rõ `teardownSuccess` (tài nguyên đã giải phóng) với `childRunClean` (tiến trình hoàn tất đúng contract).
  - R11-02: Đọc đúng API `@next/env` qua kết quả của `loadEnvConfig`, không force reload, không biến unknown thành `[]`. Parent validate fail-closed đầy đủ trước warmup và trước worker fork.
  - R11-03: Cleanup fault test hoàn toàn kiểm soát theo identity kép `(pid, creation FILETIME)` hoặc handle tiến trình; loại bỏ hoàn toàn raw PID signal.
  - Theme/Brand/Tokens 17/17 tests và Full Browser Harness 8/8 tests đạt chuẩn.
- **PENDING**:
  - Chống flash trực quan liên tục trên toàn bộ rendering pipeline: Vẫn duy trì trạng thái **PENDING** visual shards. Các bài kiểm tra hiện tại đo lường tính nhất quán tại các cột mốc First Paint, DCL, rAF, Hydration; chưa có bài đo frame-by-frame rendering đa chu kỳ.
- **Giới hạn kỹ thuật**:
  - Cơ chế lấy mẫu tiến trình CIM/WMI đặc thù cho Windows (`win32`); preflight snapshot từ chối chạy trên nền tảng khác.
  - Các tiến trình sinh ra và chết đi chớp nhoáng giữa hai chu kỳ lấy mẫu mà không để lại dấu vết trong chuỗi PPID chỉ có thể được hạn chế bằng tần suất sample dày và lấy mẫu trước shutdown/teardown.

---

## 6. Đính Chính Claim Trong Report 11

Trong Báo cáo 11 (§1 mục 7 và §4), người triển khai đã tuyên bố rằng *"Server tự báo cwd, dir, loadedEnvFiles qua IPC"* và coi `loadedEnvFiles=[]` là bằng chứng đã được xác minh từ Next.js.
- **Thực tế kỹ thuật**: `@next/env` (v16.3.6) không export thuộc tính `loadedEnvFiles`. Đoạn mã cũ `(nextEnv.loadedEnvFiles ?? []).map(...)` trong `next-server-entry.mjs` thực chất luôn đánh giá thành `[]` do biểu thức toán tử `??` chuyển `undefined` thành `[]`. Do đó, giá trị `[]` được báo cáo ở Rev 11 là kết quả mặc định giả mạo, chưa phản ánh thực tế Next.js loader đã đọc tệp hay chưa.
- **Đính chính tại Rev 12**: Đã loại bỏ hoàn toàn biểu thức cũ. Telemetry hiện nay lấy trực tiếp từ thuộc tính `loadedEnvFiles` trong đối tượng trả về của `loadEnvConfig(dir, true)` trên module instance Next đang dùng. Đã bổ sung negative control chứng minh nếu thư mục có tệp `.env`, loader phát hiện chính xác `[".env"]` và parent từ chối report đó ngay lập tức.

---

## 7. Lệnh Và Cấu Hình Tái Hiện

```powershell
# 1. Chạy bộ unit tests lifecycle mới (51 tests)
$env:P7_LIFECYCLE_EVIDENCE_DIR="D:/VAB AI/docs/reviews/evidence/phase7-package02a-rev12/test-units/observations"
node node_modules/vitest/vitest.mjs run --config work/phase7/lifecycle/vitest.config.mts work/phase7/lifecycle/tests/cleanup-identity.test.mjs work/phase7/lifecycle/tests/isolation-telemetry.test.mjs work/phase7/lifecycle/tests/child-outcome.test.mjs work/phase7/lifecycle/tests/ownership-unit.test.mjs --reporter=json --outputFile="docs/reviews/evidence/phase7-package02a-rev12/test-units/results.json"

# 2. Chạy bộ kiểm thử aggregate protocol (23 tests)
$env:P7_LIFECYCLE_EVIDENCE_DIR="D:/VAB AI/docs/reviews/evidence/phase7-package02a-rev12/test-agg/observations"
node node_modules/vitest/vitest.mjs run --config work/phase7/lifecycle/vitest.config.mts work/phase7/lifecycle/tests/lifecycle-aggregate.test.mjs --reporter=json --outputFile="docs/reviews/evidence/phase7-package02a-rev12/test-agg/results.json"

# 3. Chạy 19 process-fault scenarios (19 tests)
$env:P7_LIFECYCLE_EVIDENCE_DIR="D:/VAB AI/docs/reviews/evidence/phase7-package02a-rev12/test-faults/observations"
node node_modules/vitest/vitest.mjs run --config work/phase7/lifecycle/vitest.config.mts work/phase7/lifecycle/tests/lifecycle-faults.test.mjs --reporter=json --outputFile="docs/reviews/evidence/phase7-package02a-rev12/test-faults/results.json"

# 4. Chạy theme/brand unit tests (17 tests)
npx vitest run src/components/theme-provider.test.tsx src/components/brand/vab-logo.test.tsx

# 5. Chạy CLI verification harness đầy đủ (8 browser tests)
node work/phase7/verify-package02a.mjs
```

---

## 8. Bảng Mã Băm SHA256 Toàn Diện

### 8.1. Sáu (6) Frozen Files (Bảo Toàn Nguyên Vẹn 100%)
| Đường Dẫn Tệp | SHA256 Hash | Trạng Thái |
|:---|:---|:---:|
| `docs/architecture/phase-5-enterprise-authorization.md` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | Khớp 100% |
| `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | Khớp 100% |
| `docs/roadmap/phase-5-plan.md` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | Khớp 100% |
| `drizzle/meta/_journal.json` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | Khớp 100% |
| `drizzle/meta/0007_snapshot.json` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | Khớp 100% |
| `src/modules/database/schema.ts` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | Khớp 100% |

### 8.2. Mã Nguồn Gói 2A & Lifecycle Harness (Revision 12)
| Đường Dẫn Tệp | SHA256 Hash |
|:---|:---|
| `work/phase7/verify-package02a.mjs` | `D1E69F58E85D0B5B85FB24CB4CF4EA2EC3B6EED59DF3B3F65685728920340FC6` |
| `work/phase7/legacy/verify-package02a.rev10.mjs` | `5B96487BADCF6AB79593AB9D229137ACBBB7660F3BD64945A79E7CCAE71D1256` |
| `work/phase7/lifecycle/browser-worker.mjs` | `9F7656B0CED92593ECD50D871B71B4E6318B6DC933361A985D3135B762DFDD02` |
| `work/phase7/lifecycle/child-outcome.mjs` | `E6B21CE26755AEAF781194C3A7B45995EC2BD872C6603A614F7EAD5BEDB9D0B2` |
| `work/phase7/lifecycle/DESIGN.md` | `32D49DEBB0C12BF595F36AD2FD242093D0070629188A955BBAE744FDACA604C9` |
| `work/phase7/lifecycle/harness-core.mjs` | `3ADCA5963DBA2C5BCFBD6F6AA15C6085AB391CEE3E230876461D71E219E3E691` |
| `work/phase7/lifecycle/isolation-telemetry.mjs` | `6628E8A95A3E518CB328707B8525078A64A2875B2D28639A807E22AEE9C2641F` |
| `work/phase7/lifecycle/isolation.mjs` | `FF3A115E1EBB243B7916586441887D9BF517FFC193FEFB3E5E052028503D9023` |
| `work/phase7/lifecycle/lifecycle-config.mjs` | `A890FC395750DDD1CDA66AED67015BE18461EA5F1F770C345CAD21D0CFE63CC8` |
| `work/phase7/lifecycle/next-server-entry.mjs` | `084FA55E6A4A573B62FF1E3809C24D66B856F9EEE1494F890AFDF3162BBA1F7E` |
| `work/phase7/lifecycle/owned-child.mjs` | `79BB4B450DF1AEBBDFEA57460112DAD963DA235B6A24EDA9F3DFD363C73E3564` |
| `work/phase7/lifecycle/package02a-suite.mjs` | `213F6A75C43A41AEEE5DF8F44C5CCC5B563A95C94FF31F667F5393A872CE0756` |
| `work/phase7/lifecycle/process-tree.mjs` | `CF6ED7258D0DD7B8212129DA066D3C567C4B8E90C4570E565F647B7FE05002E4` |
| `work/phase7/lifecycle/vitest.config.mts` | `ADE67C279823AE9F628FF606A4925989BC5F0E7E935382EFB457EB3164664A02` |
| `work/phase7/lifecycle/fixtures/fake-server.mjs` | `DC4E1445C5C7B540889AEF70B52966B6D801C15A34D3E099E64AC4A7082671CD` |
| `work/phase7/lifecycle/fixtures/fault-worker.mjs` | `66F0D4F1D8E41CFBC6383648BBA89CD9621F1E4B09A5425F8CD7AA230985E23D` |
| `work/phase7/lifecycle/fixtures/protocol-worker.mjs` | `3FF517E3B1B12E21E7AACE2A1DD4ACADE030E6DA494AB1D6178C122746B1AFF3` |
| `work/phase7/lifecycle/fixtures/standin.mjs` | `2B82E9B5BE369BD683A71E5F851F364EFABD29CE1FCB17B034AE5DBACB68023C` |
| `work/phase7/lifecycle/fixtures/telemetry-probe.mjs` | `C61E8851FD0A217D2D6ABDD46E6A0C90BE231F04CED66A06A93B9160B53FF8A5` |
| `work/phase7/lifecycle/tests/child-outcome.test.mjs` | `8E170B3AC13AA30F0A9E6E8A30EBD04AE7B9FFA59B4C19635D564809BBCAB3B0` |
| `work/phase7/lifecycle/tests/cleanup-identity.test.mjs` | `A8A7484E0F88AD8A52FAF55322D00FDAA61C4926495A1BA85776C3D5CE839961` |
| `work/phase7/lifecycle/tests/helpers.mjs` | `8860B1FB9CFE085F7FE19270D02BBD918936E32552E8FAE00D8255952C9E2387` |
| `work/phase7/lifecycle/tests/identity-cleanup.mjs` | `D4FEBDFA6977A120AC4EBB5C5762F134AB6BA200FB253E2703A5BEFF8942D93C` |
| `work/phase7/lifecycle/tests/isolation-telemetry.test.mjs` | `566B555C5A359D79AF850BB00B546F0D87FDAA8E1A068D0165AD501DA78A2B10` |
| `work/phase7/lifecycle/tests/lifecycle-aggregate.test.mjs` | `916385585BAED32DA5F428087C8331B426A0C89EED8E5C27083356646AF02488` |
| `work/phase7/lifecycle/tests/lifecycle-faults.test.mjs` | `9157F2813DBBE4B8E8A3BFF8CD7C74AE0BABBA2F3AF5977C1AE7FC0A180F95C8` |
| `work/phase7/lifecycle/tests/ownership-unit.test.mjs` | `53358FC55F692E00BF1BDE7D36255762687C609DAB4DC7576962D559AE2A60D3` |

### 8.3. Mã Nguồn Gói 2A UI Components & Fixtures
| Đường Dẫn Tệp | SHA256 Hash |
|:---|:---|
| `src/components/theme-provider.tsx` | `9184EE5FD98F70DAC93963103E2637434722818F3AC730D588ADCDEBBB1318AA` |
| `src/components/theme-provider.test.tsx` | `C9AB694E0710FBB13D83D641BC4B942B26CCB066CD37F811FF35390BE5A99B8D` |
| `src/components/theme-script.ts` | `6AE9D6E28DE89596D12BF6603EE0BF3E09845D4E895B2081BE4D7F5746A9CBE4` |
| `src/components/brand/vab-logo.tsx` | `EEC7AB636B78E321937B61339324071771F5AF4417B9AED507141740E4AF1DF4` |
| `src/components/brand/vab-logo.test.tsx` | `4660E049B271F8B546AB2C77CD023FE41E4C98564BEC31552EF60EF295FB5E93` |
| `src/components/icons/v-line-icons.tsx` | `B667E2055812614FA2341D24C38F4A6886730A7E2BA4807BC0F0324B4DCD3834` |
| `src/app/layout.tsx` | `D99419F079933EDA67CF8FECC7C64F1B67EF27EC62B999F383637F60399F9A0C` |
| `src/app/(test)/phase7-fixture/fixture-client.tsx` | `18568935B801284750E78EA3E49C9B019F159B20A1F1DAB9D08BDD0C890CD6E0` |

### 8.4. Thư Mục Bằng Chứng Mới
- **Bằng chứng Kiểm chứng Lifecycle & Negative Controls**: `docs/reviews/evidence/phase7-package02a-rev12/`
  - Chỉ mục `SHA256SUMS.json` (161 tệp bằng chứng): `B125CFE34F73ADF7DDED0A57FD16A49140E32EE74F9EA3DA828AF60775DF295C`
- **Bằng chứng Full Browser Verification Harness (CLI thật)**: `docs/reviews/evidence/phase7-package02a-2026-11-02T03-12-31-895Z/`
  - Chỉ mục `SHA256SUMS.json` (13 tệp bằng chứng): `27D8AFED9F3693A3941814AB91F5093D58DD047186FB10ED111EC166A76CC910`
  - `manifest.json`: `236B9661D0849DC1DB797A3388F72C5978AA1215AE9C1F83AE057F8FEC333E2F`
  - `isolation.json`: `7D9D2B8BE35B99E466BC31B8F334F29255F43C286FE78E5CD2E99E80D9B74C1D`
  - `ownership.json`: `73B92AD1DC3E0B112A223390A975AE5AFEBF94C117E6CBA8EC5E20D1DFEDF57C`
  - `server.log`: `1986F2ECBADF3E67F683C4D18C028261C86ABBC3D3BB1D0FFA63EB97730E8577`
  - `worker.log`: `CB57C09BA56245CF16318EECFB5CCEE63802ED8EA440C2028CA6B36368E6A9A5`

---

## 9. Bàn Giao Codex Review 12

Toàn bộ ba finding `P7-2A-R11-01`, `P7-2A-R11-02`, `P7-2A-R11-03` đã được giải quyết triệt để ở cả tầng architecture, implementation và test harness. Toàn bộ dirty tree và các tệp protected được giữ nguyên vẹn. Dừng lại tại đây để bàn giao cho Codex thực hiện Review Độc lập Vòng 12.
