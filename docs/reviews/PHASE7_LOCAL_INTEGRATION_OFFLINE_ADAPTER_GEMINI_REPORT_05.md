# Báo cáo Kỹ thuật Gemini — Offline Adapter & Guards / Fix04, 7 Residual Cases (Revision 05)

**Thời điểm:** 11/11/2026, Asia/Saigon  
**Không gian làm việc:** `D:\VAB AI` (Windows, PowerShell, Node.js v24.15.0)  
**Tập trung sửa đổi:** `work/phase7/local-integration-offline-adapter05/`  
**Cơ sở kiểm chuẩn kế thừa:** `docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_CODEX_VERDICT_04.md` và `work/phase7/local-integration-offline-adapter-codex-review04/`

---

## 1. Tóm tắt điều hành & Cam kết ranh giới an toàn

Thực hiện theo chỉ đạo tại **Prompt Gemini — Offline Adapter / Fix04, bảy residual cases**, lượt này đã:
1. **Khép kín toàn bộ 7 residual cases** còn tồn tại thuộc 4 phát hiện **OA-01, OA-02, OA-03, và OA-05** mà Codex Reviewer đã xác định trong Verdict 04.
2. **Kế thừa và duy trì trạng thái CLOSED của OA-04**: Toàn bộ logic kiểm tra canonical file identity, single execution result, và mandatory identity schema được bảo toàn 100%.
3. **Bảo toàn 100% không suy thoái (Zero Regressions)**: Toàn bộ 27 counterexamples từ Review 03 và 9 controls tiếp tục đạt trạng thái `0/27 reproduced` và `9/9 controls passed`.
4. **Kiểm chứng âm bản thực thụ (Negative Mutation)**: Bộ kiểm thử mutation `test-negative-mutation.mjs` xác nhận việc làm hỏng guard nghiệp vụ (`embedding_provider`) lập tức làm bộ test thất bại với **exit code 1**.
5. **Bảo tồn tuyệt đối dirty working tree**: 252/252 tệp `src/` và 609/609 tệp protected baseline từ `snapshot-before.json` của Reviewer 04 được bảo toàn nguyên vẹn byte-for-byte SHA-256.

### Cam kết ranh giới:
- **Tuyệt đối không kết nối live DB** (port 5432 bị cấm triệt để; chỉ dùng mock loopback synthetic port 15432).
- **Tuyệt đối không chạy lệnh Docker** (không start/stop container/daemon).
- **Không start server Next.js**, không chạy trình duyệt Playwright, không gọi live AI.
- **Không promote mã vào thư mục gốc** (`src/`, `scripts/`, `e2e/`, `drizzle/`, config).
- **Không ghi đè hoặc chỉnh sửa** bất kỳ thư mục làm việc hay bằng chứng lịch sử nào (`adapter01..04`, `reviewer01..04`).

---

## 2. Chi tiết kỹ thuật khắc phục 7 Residual Cases

### OA-01: Hoàn thiện Structured Playwright Plan Wiring (Witnesses 1 & 2)
1. **Wiring CLI Reporter & Child Process Environment (Witness 1):**
   - *Nguyên nhân trước đó:* `buildSpawnPlan` cho các bước Playwright (`STEP-09`, `STEP-10`, `STEP-11`) khai báo `jsonReportFile` nhưng đối số CLI `args` thiếu cờ `--reporter=list,json` và `options.env` chưa được gán `PLAYWRIGHT_JSON_OUTPUT_NAME`.
   - *Khắc phục:* Trong `guard-and-plan-builder.mjs`, cấu trúc `args` được bổ sung rõ ràng:
     ```javascript
     const args = [
       "./node_modules/@playwright/test/cli.js",
       "test",
       ...(Array.isArray(specTarget) ? specTarget : [specTarget]),
       "--reporter=list,json",
       "--project=chromium",
       `--output=${testOutputDir}`
     ];
     ```
     Đồng thời truyền `env` thông qua `buildChildEnv` với cấu hình `{ playwrightJsonOutputName: jsonReportFile }`, đảm bảo `options.env.PLAYWRIGHT_JSON_OUTPUT_NAME` trỏ chính xác về `jsonReportFile` nằm trong ranh giới an toàn của `reportsDir`.
2. **Cấu hình chuẩn hóa mục tiêu cho STEP-11 (Witness 2):**
   - *Nguyên nhân trước đó:* `STEP-11-EXECUTE-JOURNEY-03-GUARD-SMOKE` mặc định fallback về `e2e/chat.spec.ts:2`.
   - *Khắc phục:* `STEP-11` được cấu hình mặc định trỏ chính xác về hai bài test bảo vệ `["e2e/auth.spec.ts:15", "e2e/documents.spec.ts:78"]`. Mọi yêu cầu chỉ định `specTarget` chứa `chat.spec.ts` cho `STEP-11` (hoặc `STEP-10`) đều bị từ chối fail-closed với mã lỗi `STEP_11_CANNOT_TARGET_CHAT_SPEC`.

### OA-02: Bắt lỗi sớm và dọn dẹp Listener tiến trình con khi khởi động (Witness 3)
1. *Nguyên nhân trước đó:* `startServer` trong `server-lifecycle.mjs` chỉ đăng ký lắng nghe sự kiện `'exit'` trên tiến trình con. Khi tiến trình phát sinh lỗi spawn/startup (`child.emit('error', ...)`), do không có listener `'error'`, Node.js ném lỗi unhandled exception ra ngoài; đồng thời `errorListenerCount` bằng 0 và vòng lặp readiness polling sau đó vẫn có thể đánh lừa báo `startup.success === true`.
2. *Khắc phục:*
   - Đăng ký listener `onEarlyError` cho sự kiện `child.on('error', onEarlyError)`.
   - Khi sự kiện lỗi xảy ra, hủy deadline timer, dọn dẹp triệt để cả hai listener `'exit'` và `'error'`, và resolve thất bại ngay lập tức với mã lỗi `CHILD_STARTUP_ERROR: ...`.
   - Bọc lời gọi `forkFn` trong try/catch đồng bộ để xử lý trường hợp ném ngoại lệ khi fork.
   - Hàm `cleanup()` đảm bảo xóa cả hai listener trên mọi nhánh giải quyết (settlement), ngăn ngừa rò rỉ bộ nhớ.

### OA-03: Đồng bộ Đồng hồ Thẩm định và Xử lý Clock NaN (Witnesses 4 & 5)
1. **Đồng bộ hóa Đồng hồ Thẩm định (Witness 4):**
   - *Nguyên nhân trước đó:* Trong `verifyCorpusReadiness`, khi gọi `evaluateCorpusChunkRow(targetRow, options)`, tham số `options` không chứa trường `now`. Do đó hàm đánh giá row rơi về `new Date()` hệ thống (năm 2026), bỏ qua mốc thời gian thực sự trong `runContext.now` (ví dụ năm 2100), dẫn đến việc chấp nhận dòng dữ liệu corpus đã hết hạn vào năm 2099.
   - *Khắc phục:* Xây dựng hàm trợ giúp `resolveEvaluationInstant(options, runContext)` với thứ tự ưu tiên nhất quán:
     `options.now` → `options.clock.now()` → `runContext.now` → `runContext.runStartedAt` → `Date.now()`.
     Trong `verifyCorpusReadiness`, mốc thời gian thẩm định hiệu dụng (`clockRes.iso`) được tính toán một lần duy nhất và truyền đồng bộ vào cả `validateStep07CountsArtifact` lẫn `evaluateCorpusChunkRow`. Dòng dữ liệu hết hạn so với mốc `runContext.now` lập tức bị từ chối với lỗi `DOCUMENT_VERSION_EXPIRED`.
2. **Loại bỏ Lỗ hổng NaN Clock Bypassing Expiry (Witness 5):**
   - *Nguyên nhân trước đó:* Khi đồng hồ truyền vào trả về `NaN` (`clock.now() === NaN`), `new Date(NaN)` tạo ra một `Invalid Date`. Trong JavaScript, phép so sánh ngày `<= Invalid Date` luôn trả về `false`, khiến điều kiện kiểm tra hết hạn bị bỏ qua hoàn toàn.
   - *Khắc phục:* Hàm `resolveEvaluationInstant` kiểm tra tính hợp lệ của mốc thời gian: nếu `typeof instant === "number" && isNaN(instant)` hoặc `isNaN(new Date(instant).getTime())`, lập tức từ chối với lỗi fail-closed `INVALID_EVALUATION_CLOCK_TIME`.

### OA-05: Tiền điều kiện trước Callbacks và Kiểm soát Journal Container (Witnesses 6 & 7)
1. **Tiền điều kiện trước Callbacks (Witness 6):**
   - *Nguyên nhân trước đó:* Trong `executeGuardedCleanup`, việc kiểm tra `typeof containerExecutor === "function"` diễn ra sau khi đã gọi `dbExecutor`, dẫn đến việc truy vấn DB đã được kích hoạt (`dbCalls === 1`) dù tiến trình dọn dẹp container không thể thực hiện được.
   - *Khắc phục:* Chuyển toàn bộ các bước kiểm tra tiền điều kiện của container (gồm kiểm tra quyền sở hữu container trong journal và `typeof containerExecutor === "function"`) lên **trước** lời gọi `dbExecutor`. Nếu thiếu executor, hàm kết thúc ngay lập tức với `dbCalls === 0` và trả về lỗi `MISSING_CONTAINER_EXECUTOR_FUNCTION`.
2. **Kiểm soát Journal Container và Validated Phase Requirement (Witness 7):**
   - *Nguyên nhân trước đó:* Khi caller truyền `requireContainer: false` và bỏ qua `containerId`, hàm tự động bỏ qua kiểm tra container và gán `containerRemoved: true`, ngay cả khi journal đang ghi nhận một container thuộc sở hữu của `runId` hiện tại chưa được dọn dẹp.
   - *Khắc phục:*
     - Kiểm tra trực tiếp bảng lưu trữ container trong `journal`. Nếu journal đang giữ container đã đăng ký cho `runId`, caller **bắt buộc** phải cung cấp `containerId` khớp với container đó để thực hiện teardown; việc bỏ qua bị từ chối trực tiếp với lỗi `ACTIVE_OWNED_CONTAINER_IN_JOURNAL_MUST_BE_TEARDOWN`.
     - Nếu không có container nào trong journal và `containerId` không được truyền, hàm chỉ chấp nhận khi có chứng minh phase hợp lệ (`scenario === 'PRE_CONTAINER_LIFECYCLE_PHASE'`).
     - Trong trường hợp pre-container phase hợp lệ, kết quả ghi nhận `containerStopped = "NOT_APPLICABLE"` và `containerRemoved = "NOT_APPLICABLE"`, tuyệt đối không báo `true` giả mạo.

---

## 3. Bằng chứng Thực thi và Kết quả Kiểm chuẩn

Toàn bộ các bộ kiểm thử đã được chạy và xác nhận trực tiếp bằng Node.js v24.15.0 trên môi trường PowerShell tại `D:\VAB AI`:

### 1. Tái hiện và Khép kín 7 Residual Cases (`probe-reproduction.mjs`):
Mô phỏng chính xác kịch bản kiểm thử của Reviewer 04:
- **Controls**: `4/4 passed` (100%).
- **Residual Witnesses**: `0/7 reproduced` (100% các trường hợp tồn đọng đã được khép kín).
- **Mã thoát (Exit code)**: `0`.

### 2. Tái kiểm tra 27 Ca Kiểm thử Review 03 (`recheck-review03.mjs`):
Chạy lại toàn bộ 27 witnesses và 9 controls từ đợt Review 03:
- **Controls**: `9/9 passed` (100%).
- **Witnesses**: `0/27 reproduced` (Không có bất kỳ sự suy thoái nào).
- **Mã thoát (Exit code)**: `0`.

### 3. Bộ Kiểm chuẩn Toàn diện Adapter 05 (`test-offline-adapters.mjs`):
Bao phủ toàn diện 47 chỉ tiêu kỹ thuật trên cả 5 phân hệ (OA-01 đến OA-05):
- **Kết quả**: `47/47 passed` (0 failed).
- **Mã thoát (Exit code)**: `0`.

### 4. Kiểm chứng Âm bản / Đột biến mã nguồn (`test-negative-mutation.mjs`):
Tạo bản sao module đột biến loại bỏ kiểm tra provider (`embedding_provider !== 'fake'`):
- **Hành vi phát hiện**: Bộ test phát hiện lỗi nghiệp vụ và tiến trình thoát với mã lỗi **exit code 1**.
- **Audit**: Ghi nhận tại [`negative-mutation-audit.json`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter05/negative-mutation-audit.json).

### 5. Kiểm tra Bảo toàn Cây làm việc (`preservation-check.mjs`):
Đối chiếu trực tiếp với `snapshot-before.json` (609 tệp) của Reviewer 04 và 252 tệp `src/`:
- **Source Count (`src/`)**: 252 tệp (0 modified, 0 added, 0 deleted).
- **Protected Baseline Count**: 609 tệp (0 modified, 0 deleted).
- **Protected Code Paths Added (`src`, `scripts`, `e2e`, `drizzle`)**: 0 tệp.
- **Previous Reviews Snapshots**: 100% clean.

---

## 4. Bảng Đối chiếu Regression Ledger (Revision 05)

Chi tiết được lưu trữ dạng máy đọc tại [`regression-ledger.json`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter05/regression-ledger.json):

| Mã Case | Phân hệ | Mô tả Hiện tượng (Reviewer 04 Witness) | Cơ chế Khắc phục (Revision 05) | Trạng thái Trước | Trạng thái Sau |
|---|:---:|---|---|:---:|:---:|
| **OA-01-W01** | OA-01 | Playwright plan declares report path but does not wire JSON reporter or env | Bổ sung `--reporter=list,json`, `--project=chromium`, `--output` vào `args` và gán `PLAYWRIGHT_JSON_OUTPUT_NAME` trong `options.env` | REPRODUCED | **CLOSED** |
| **OA-01-W02** | OA-01 | guard step defaults to chat spec and still valid | Mặc định `STEP-11` trỏ về `auth` & `documents` specs; từ chối mọi yêu cầu fallback về `chat.spec.ts` | REPRODUCED | **CLOSED** |
| **OA-02-W03** | OA-02 | child error has no lifecycle listener and later readiness reports success | Đăng ký `child.on('error', onEarlyError)` fail ngay với `CHILD_STARTUP_ERROR`; xóa cả hai listener khi cleanup; wrap `forkFn` try/catch | REPRODUCED | **CLOSED** |
| **OA-03-W04** | OA-03 | integrated row clock ignores authentic context now and accepts expired corpus | Xây dựng helper `resolveEvaluationInstant` truyền mốc thời gian `effectiveNow` từ `runContext` vào `evaluateCorpusChunkRow` | REPRODUCED | **CLOSED** |
| **OA-03-W05** | OA-03 | invalid injected clock.now still bypasses row expiry | Thẩm định chặt chẽ giá trị clock: nếu `isNaN(time)` lập tức fail-closed với mã lỗi `INVALID_EVALUATION_CLOCK_TIME` | REPRODUCED | **CLOSED** |
| **OA-05-W06** | OA-05 | DB executes before required container executor dependency is checked | Preflight toàn bộ container dependencies (`journal.isContainerOwned` & `typeof containerExecutor === 'function'`) trước khi gọi `dbExecutor` (dbCalls = 0) | REPRODUCED | **CLOSED** |
| **OA-05-W07** | OA-05 | boolean omits owned container without validated phase and reports removed | Kiểm tra journal: nếu có container thuộc `runId`, bắt buộc phải có `containerId`; pre-container phase báo `NOT_APPLICABLE`, không báo `true` | REPRODUCED | **CLOSED** |

---

## 5. Kết luận & Sẵn sàng Bàn giao

Revision 05 tại `work/phase7/local-integration-offline-adapter05/` đã hoàn thành toàn diện việc khắc phục 7 residual cases còn lại, đồng thời giữ vững 100% các hợp đồng đã được chấp nhận trước đó. Toàn bộ mã nguồn sản phẩm, kịch bản gốc và cây làm việc dirty được bảo toàn tuyệt đối.

Sẵn sàng bàn giao cho Codex Reviewer thẩm định.
