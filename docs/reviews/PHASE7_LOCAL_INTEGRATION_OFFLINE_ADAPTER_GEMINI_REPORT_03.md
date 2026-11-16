# Báo cáo Kỹ thuật Gemini — Offline Adapter & Guards / Fix02 (Revision 03)

**Thời điểm:** 11/11/2026, Asia/Saigon  
**Không gian làm việc:** `D:\VAB AI` (Windows, PowerShell, Node.js v24.15.0)  
**Tập trung sửa đổi:** `work/phase7/local-integration-offline-adapter03/`  
**Cơ sở kiểm chuẩn kế thừa:** `docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_CODEX_VERDICT_02.md` và `work/phase7/local-integration-offline-adapter-codex-review02/`

---

## 1. Tóm tắt điều hành & Cam kết ranh giới an toàn

Thực hiện theo yêu cầu tại **Prompt Gemini — Offline Adapter / Fix02, residual cases**, lượt này chỉ thực hiện **implementation độc lập và kiểm chứng offline/fake** trong thư mục làm việc mới `work/phase7/local-integration-offline-adapter03/`.

### Cam kết ranh giới:
1. **Bảo toàn tuyệt đối 252 tệp mã nguồn sản phẩm (`src/`)**: 100% khớp byte SHA-256 đối chiếu với `work/phase7/local-integration-offline-adapter-codex-review02/snapshot-before.json`.
2. **Bảo toàn toàn bộ 512 tệp baseline dirty**: Không thực hiện `git reset`, `git clean`, `git checkout`, `git stash` hay sửa đổi bất kỳ tệp baseline nào ngoài phạm vi thư mục mới được giao.
3. **Không promote vào mã nguồn thực tế**: Không sửa đổi hoặc tạo mới tệp trong `scripts/`, `e2e/`, `drizzle/`, `package.json`, `tsconfig.json`.
4. **Không kết nối tài nguyên hoặc kích hoạt dịch vụ thực tế**:
   - Cổng host 5432 nằm tuyệt đối ngoài phạm vi (`FORBIDDEN_HOST_PORT_5432_STRICTLY_PROTECTED`).
   - Cổng synthetic loopback 15432 chỉ được kiểm tra validation và mock, KHÔNG mở kết nối socket DB thực tế, không khởi động Docker daemon / container, không chạy migration/seed thực tế.
   - Không chạy máy chủ Next.js thực tế, không chạy Playwright browser thật, không gọi live AI API.
5. **Giữ nguyên các thư mục lịch sử**: Không ghi đè lên `local-integration-offline-adapter01`, `local-integration-offline-adapter02` hoặc bất kỳ reviewer artifacts nào.

---

## 2. Chi tiết giải pháp kỹ thuật cho 5 nhóm tìm kiếm (OA-01 đến OA-05)

### OA-01: Context xác thực, Private Brand Capability & Invariant Gate
- **Nhận diện khiếm khuyết cũ:** Trong Rev 02, `isRunContext` chỉ kiểm tra cờ `isContextValid === true` và kiểu dữ liệu chuỗi. Khi kẻ tấn công hoặc caller spread object (`{...ctx, databaseUrl: '...:5432'}`), cờ này vẫn là `true` và bị chấp nhận. Ngoài ra, `startServer` nhận `runConfig` tự do mà không kiểm tra context.
- **Giải pháp triệt để trong Rev 03:**
  1. **Private Capability Brand (`genuineContextBrand`):** Sử dụng `WeakSet` lưu trữ tham chiếu phiên bản context hợp lệ do chính factory `createValidatedRunContext` khởi tạo. Mọi thao tác sao chép hoặc giả mạo (`{...ctx, ...}`) tạo ra object reference mới sẽ bị `genuineContextBrand.has(forged)` từ chối ngay lập tức (`false`).
  2. **Deep Invariant Validation (`revalidateContextInvariants`):** Kiểm tra toàn diện mọi bất biến cấu trúc:
     - `runId` bắt buộc khớp định dạng synthetic `p7-synth-run-*`.
     - `databaseUrl` bắt buộc là loopback 127.0.0.1:15432, database `vab_db`, user `vab_app`.
     - `appUrl` bắt buộc là `http://127.0.0.1:3000`.
     - `runRoot`, `appRoot`, `storageRoot`, `logsDir`, `reportsDir`, `countsArtifactPath` bắt buộc bằng đúng đường dẫn chuẩn dẫn xuất từ `repoRoot` và `runId`. Tuyệt đối không được trùng hoặc trỏ vào `repoRoot` hay `repoRoot/src`.
  3. **Context Gate tại các Entrypoint thực:**
     - `startServer(runContext, options)`: Kiểm tra `isRunContext(runContext)` đầu tiên. Nếu không đạt, từ chối ngay lập tức (`INVALID_RUN_CONTEXT_REJECTED`) mà không gọi `forkFn` (`forkCalled === false`). Toàn bộ `cwd`, `env`, `appUrl`, `runId` được lấy trực tiếp từ context đã kiểm, caller không thể truyền đè `DATABASE_URL` lạ.
     - `buildChildEnv` & `buildSpawnPlan`: Kiểm tra `isRunContext`. Nếu không đạt, trả về kết quả lỗi vô hiệu hóa (`DATABASE_URL: undefined`, `countsArtifactPath: undefined`).
     - `verifyAncestorRealpathContainment`: Ràng buộc cả kiểm tra phân đoạn từ ngữ (`validatePathSegmentContainment`) lẫn so khớp `realpath` của tổ tiên tồn tại gần nhất, phòng ngừa escape qua symlink/junction. Tách biệt rõ thuộc tính kế hoạch dry-run: `ioSupported: false`.

### OA-02: Lifecycle State Machine duy nhất & Settle Handler an toàn
- **Nhận diện khiếm khuyết cũ:** Trong Rev 02, khi child emit `exit(null, 'SIGTERM')`, toán tử `code ?? 0` đã ngụy tạo exit code 0 và báo `graceful: true`. Khi timeout kích hoạt escalation, listener cũ vẫn kích hoạt trước khiến `escalated` bị sai và confirmation timer bị rò rỉ. Khi child emit exit đồng bộ trong `send()`, timer deadline được gán sau đó dẫn đến rò rỉ timer.
- **Giải pháp triệt để trong Rev 03:**
  1. **State Machine duy nhất:** Trạng thái chuyển đổi tuần tự: `STOP_REQUESTED` -> `ESCALATED` -> `SETTLED`.
  2. **Một Exit Handler duy nhất (`onExit`):** Toàn bộ sự kiện exit của tiến trình chỉ được xử lý bởi đúng một hàm handler duy nhất:
     - Phân biệt rõ `isCleanZero = (code === 0 && signal === null)`.
     - Nếu tiến trình nhận signal (ví dụ `SIGTERM`, `SIGKILL`) hoặc `code !== 0`:
       - Nếu đang ở pha graceful (`wasEscalated === false`): Báo cáo thất bại (`success: false`, `graceful: false`, `exitCode: code`, `exitSignal: signal`). Tuyệt đối không ép `null` thành 0.
       - Nếu đang ở pha escalation (`wasEscalated === true`): Xác nhận cưỡng chế thành công (`success: true`, `graceful: false`, `escalated: true`, `confirmed: true`).
  3. **Arm Timer & Listener trước khi gửi tín hiệu:** Cả `deadlineTimer` và `child.on('exit', onExit)` được thiết lập trước khi gọi `child.send()`.
     - Nếu `child.send()` kích hoạt exit đồng bộ, `onExit` xử lý ngay lập tức, gọi `cleanupAll()` xóa `deadlineTimer`, gỡ bỏ listener và đánh dấu `settled = true`.
     - Kết quả: Khi promise giải quyết, số timer treo là **0** (`pendingTimers === 0`) và số exit listener còn lại là **0** (`exitListeners === 0`).
  4. **Bảo toàn Child Object Identity:** `ChildOwnershipJournal` bắt buộc khớp đúng instance reference (`entry.childHandle === child`), từ chối tiến trình mạo danh có cùng PID.

### OA-03: Ràng buộc Provenance, Khung thời gian & SQL Addendum Contract
- **Nhận diện khiếm khuyết cũ:** `validateStep07CountsArtifact` chấp nhận artifact không có `createdAt`, chấp nhận artifact tương lai (năm 2099), chấp nhận `runContext: {}` rỗng. `evaluateCorpusChunkRow` khi nhận `now: 'not-a-date'` đã bỏ qua kiểm tra hết hạn làm hàng hết hạn được chấp nhận.
- **Giải pháp triệt để trong Rev 03:**
  1. **Bắt buộc Provenance & Context Hợp lệ:**
     - `validateStep07CountsArtifact` bắt buộc `runContext` hợp lệ (`isRunContext`).
     - Bắt buộc `artifact.runId === runContext.runId` và `artifact.stepId === 'STEP-07-BACKFILL-FAKE-EMBEDDINGS'`.
     - Bắt buộc trường `createdAt` là chuỗi ISO-8601 hợp lệ.
     - So sánh `createdAt` với `runContext.runStartedAt`: từ chối nếu cũ hơn thời điểm bắt đầu run (cho phép lệch đồng hồ 1s).
     - So sánh `createdAt` với thời gian hiện tại (`now`): từ chối nếu là thời gian tương lai (`FUTURE_DATED_COUNTS_ARTIFACT`).
     - Kiểm tra fresh seed: nếu là fresh seed, bắt buộc `artifact.ready > 0`.
  2. **Đồng hồ thẩm định nghiêm ngặt (`evaluateCorpusChunkRow`):**
     - Nếu `options.now` được truyền nhưng không phải ngày hợp lệ (`isNaN(getTime())`), trả về lỗi ngay lập tức (`INVALID_EVALUATION_CLOCK_TIME`), tuyệt đối không bỏ qua kiểm tra ngày hết hạn.
  3. **Context Gate trước Truy vấn SQL:**
     - `verifyCorpusReadiness` kiểm tra `isRunContext(runContext)` đầu tiên. Nếu context không hợp lệ, trả về `{ ready: false, queryCalls: 0 }` ngay lập tức, không thực hiện bất kỳ truy vấn DB nào.
     - Khi context hợp lệ, gọi `dbQueryFn(sql)` với đúng 1 tham số duy nhất theo đúng addendum SQL 0-placeholder (`step07b-corpus-query.sql`).

### OA-04: Exact Result Contract & Kiểm chứng Mutation Thất bại Exit 1
- **Nhận diện khiếm khuyết cũ:**
  - `parsePlaywrightJsonResults` dùng endsWith làm `not-chat.spec.ts` khớp với `chat.spec.ts`.
  - Khi mảng `results` rỗng, fallback sang `test.status === 'passed'` dẫn đến lọt kết quả chưa thực thi.
  - Chấp nhận test có `retry: 1` hoặc `status: 'flaky'`.
  - Chấp nhận sai project (`firefox` thay vì `chromium`).
  - Bỏ qua hợp đồng lựa chọn nếu không truyền `expectedIdentities` / `expectedSelected`.
- **Giải pháp triệt để trong Rev 03:**
  1. **Bắt buộc Hợp đồng Lựa chọn:** Yêu cầu `actualExitCode === 0`, `expectedSelected > 0`, và mảng `expectedIdentities` không rỗng.
  2. **Cấm Fallback test.status:** Nếu `test.results` rỗng hoặc không phải mảng, lập tức từ chối (`NO_EXECUTION_RESULTS_RECORDED`).
  3. **Phát hiện Flaky & Retry:** Nếu `test.status` là `flaky` hoặc `unexpected`, hoặc bất kỳ result nào có `retry > 0` hoặc `status !== 'passed'`, lập tức từ chối.
  4. **So khớp Song ánh Chính xác (Bijective Matching):**
     - So khớp tệp chính xác theo đường dẫn tương đối chuẩn hóa hoặc tên tệp chính xác (`path.basename(act) === path.basename(exp)`), từ chối hoàn toàn trường hợp tiền tố/hậu tố sai lệch (`not-chat.spec.ts` vs `chat.spec.ts`).
     - So khớp chính xác thuộc tính `project` (từ chối `firefox` khi mong muốn `chromium`).
     - Kiểm tra song ánh: số lượng bài test chạy thực tế phải đúng bằng số bài test mong đợi, và không còn bài test thừa nào không được khớp.
  5. **Bằng chứng Mutation Main-Suite Thực tế:**
     - Tạo tệp `test-offline-adapters.mutated.mjs` từ chính main suite, tiêm đúng 1 mutation assertion thất bại (ở W09).
     - Viết runner `test-negative-mutation.mjs` chạy tiến trình con Node.js độc lập, bắt `stdout`, `stderr`, và kiểm chứng mã thoát thực tế.
     - Xác nhận: Suite ghi nhận `[FAIL]`, tổng kết ghi `36/37 PASSED, 1 FAILED`, và tiến trình thoát với mã lỗi thực tế **exit code 1**.

### OA-05: Preflight Trước Callback & Chuẩn hóa Kết quả Container
- **Nhận diện khiếm khuyết cũ:** `executeGuardedCleanup` gọi `dbExecutor` trước khi kiểm tra journal/ownership của container, dẫn đến `dbCalls === 1` dù container không thuộc quyền sở hữu. Khi `containerExecutor` trả `undefined`, hệ thống vẫn đánh dấu `containerStopped: true`, `containerRemoved: true`.
- **Giải pháp triệt để trong Rev 03:**
  1. **Preflight toàn diện trước mọi Callback:**
     - Kiểm tra `runId` và `runContext` trước tiên.
     - Kiểm tra container: nếu có `containerId`, bắt buộc phải có `journal` và phải thỏa mãn `journal.isContainerOwned(containerId, runId)`. Nếu không đạt, từ chối ngay lập tức trước khi gọi `dbExecutor` hoặc `containerExecutor` (`dbCalls === 0`, `containerCalls === 0`).
     - Nếu không có `containerId`, bắt buộc phải có kịch bản định danh rõ ràng `scenario === 'PRE_CONTAINER_LIFECYCLE_PHASE'`, không dùng cờ boolean tùy ý để bỏ nghĩa vụ.
  2. **Chuẩn hóa Kết quả Container Executor:**
     - Kết quả của `stop` và `rm` bắt buộc phải là đối tượng hợp lệ thỏa mãn `outcome.success === true` và `outcome.exitCode === 0`.
     - Nếu trả về `undefined`, `null`, hoặc `success !== true`, ghi nhận thất bại (`containerStopped = false`, `containerRemoved = false`) và tổng kết `success: false`.
  3. **Kiểm tra Dòng Dư thừa DB:**
     - Bắt buộc kết quả truy vấn trả về mảng có ít nhất 1 dòng. Trả về mảng rỗng `[]` bị từ chối (`DB_ASSERTION_EMPTY_RESULT_NOT_ACCEPTABLE_AS_ZERO`).
     - Các cột `residual_delegations`, `residual_docs`, `residual_cases` phải là số nguyên và đều bằng 0.

---

## 3. Bảng đối chiếu 18 Reviewer Residual Witnesses (Verdict 02) và Kết quả đóng

Toàn bộ 18 trường hợp residual witnesses tái hiện ở Verdict 02 đã được kiểm chứng và **ĐÓNG HOÀN TOÀN (0/18 REPRODUCED)** tại `work/phase7/local-integration-offline-adapter03/probe-reproduction.mjs`:

| STT | Nhóm OA | Tên Witness từ Reviewer Probe | Trạng thái Rev 02 | Kết quả Kiểm chứng Rev 03 | Lý do đóng |
|:---:|:---:|:---|:---:|:---:|:---|
| **W01** | OA-01 | clone with arbitrary run roots and host5432 DSN accepted | REPRODUCED | **CLOSED** (reproduced: false) | Bị chặn bởi `genuineContextBrand` WeakSet và kiểm tra bất biến canonical roots. |
| **W02** | OA-01 | forged context accepted by plan builder | REPRODUCED | **CLOSED** (reproduced: false) | `buildSpawnPlan` kiểm tra context, trả về `valid: false` và vô hiệu hóa artifact path. |
| **W03** | OA-01 | startup invokes fork with unvalidated root env and run id | REPRODUCED | **CLOSED** (reproduced: false) | `startServer` gate context trước tiên, từ chối gọi fork (`forkCalls === 0`). |
| **W04** | OA-02 | signal termination coerced null code to graceful exit0 | REPRODUCED | **CLOSED** (reproduced: false) | State machine bảo toàn `null` code và signal; báo `graceful: false, success: false`. |
| **W05** | OA-02 | post-kill exit consumed by graceful listener and timer leaked | REPRODUCED | **CLOSED** (reproduced: false) | Xử lý qua handler escalation duy nhất, xóa confirmation timer (`pendingTimers === 0`). |
| **W06** | OA-02 | synchronous exit leaves deadline timer after resolution | REPRODUCED | **CLOSED** (reproduced: false) | Arm timer/listener trước send; exit đồng bộ kích hoạt dọn dẹp ngay (`pendingTimers === 0`). |
| **W07** | OA-03 | missing artifact timestamp accepted | REPRODUCED | **CLOSED** (reproduced: false) | Bắt buộc trường `createdAt` hợp lệ dạng ISO-8601 (`COUNTS_ARTIFACT_MISSING_CREATED_AT`). |
| **W08** | OA-03 | counts with no expected current run accepted | REPRODUCED | **CLOSED** (reproduced: false) | Bắt buộc `runContext` hợp lệ và khớp `runId` (`INVALID_RUN_CONTEXT_FOR_COUNTS_PROVENANCE`). |
| **W09** | OA-03 | future-dated artifact accepted | REPRODUCED | **CLOSED** (reproduced: false) | So sánh với thời gian hiện tại `now`, từ chối artifact năm 2099 (`FUTURE_DATED_COUNTS_ARTIFACT`). |
| **W10** | OA-03 | invalid now disables expiry rejection | REPRODUCED | **CLOSED** (reproduced: false) | Thẩm định `now` nghiêm ngặt; `now` sai định dạng lập tức trả về lỗi thay vì bỏ qua kiểm tra hạn. |
| **W11** | OA-03 | integrated verifier queries and passes without validated context | REPRODUCED | **CLOSED** (reproduced: false) | Gated bởi `isRunContext`; từ chối thực hiện truy vấn DB khi context rỗng (`queryCalls === 0`). |
| **W12** | OA-04 | different file accepted by suffix identity match | REPRODUCED | **CLOSED** (reproduced: false) | So khớp song ánh tệp chính xác; từ chối `not-chat.spec.ts` khi mong muốn `chat.spec.ts`. |
| **W13** | OA-04 | no execution results accepted via test.status fallback | REPRODUCED | **CLOSED** (reproduced: false) | Bắt buộc mảng `results` không rỗng; cấm fallback sang `test.status`. |
| **W14** | OA-04 | single retry1 flaky result accepted | REPRODUCED | **CLOSED** (reproduced: false) | Kiểm tra `test.status === 'flaky'` và `result.retry > 0`, từ chối kết quả không đạt chuẩn first-pass. |
| **W15** | OA-04 | wrong project accepted | REPRODUCED | **CLOSED** (reproduced: false) | So khớp chính xác trường `project`; từ chối `firefox` khi mong muốn `chromium`. |
| **W16** | OA-04 | missing expected selection contract accepted | REPRODUCED | **CLOSED** (reproduced: false) | Bắt buộc phải có `expectedSelected` và `expectedIdentities` trong hợp đồng mong đợi. |
| **W17** | OA-05 | DB callback runs before missing ownership rejection | REPRODUCED | **CLOSED** (reproduced: false) | Preflight ownership trước mọi callback; không gọi `dbExecutor` (`dbCalls === 0`). |
| **W18** | OA-05 | undefined container outcomes recorded as stop and remove success | REPRODUCED | **CLOSED** (reproduced: false) | Chuẩn hóa schema outcome; `undefined` bị từ chối và tính là thao tác teardown thất bại. |

---

## 4. Bảng đối chiếu 11 Controls & Các Kiểm chứng Bổ sung

| STT | Tên Control | Kết quả | Ghi chú kỹ thuật |
|:---:|:---|:---:|:---|
| **C01** | `factory context accepted` | **PASS** | Context do `createValidatedRunContext` tạo được chấp nhận 100%. |
| **C02** | `missing readiness checker rejects before fork` | **PASS** | Báo lỗi `MISSING_READINESS_CHECKER_DEPENDENCY`, `forkCalls === 0`. |
| **C03** | `exit2 rejected` | **PASS** | Thoát với exit code 2 được ghi nhận thất bại chính xác (`exitCode: 2`). |
| **C04** | `missing provenance rejected` | **PASS** | Thiếu `runId` hoặc `stepId` bị từ chối trước tiên. |
| **C05** | `fresh ready0 skipped1 rejected` | **PASS** | Fresh seed yêu cầu `ready > 0`, từ chối `ready: 0, skipped: 1`. |
| **C06** | `zero-placeholder SQL uses one transport argument` | **PASS** | Gọi `dbQueryFn(sql)` với đúng 1 tham số duy nhất, không truyền parameter mảng. |
| **C07** | `correct report accepted` | **PASS** | Báo cáo Playwright hợp lệ với identity chính xác được chấp thuận. |
| **C08** | `missing exit rejected` | **PASS** | Thiếu `actualExitCode` trong expectation bị từ chối. |
| **C09** | `interrupted result rejected` | **PASS** | Trạng thái `interrupted` bị phát hiện và từ chối. |
| **C10** | `preservation sibling prefix rejected` | **PASS** | Đường dẫn `/owned/run-evil` ngoài phân đoạn `/owned/run` bị chặn. |
| **C11** | `empty DB rows rejected` | **PASS** | Kết quả DB rỗng `[]` bị từ chối, không được coi là 0 dòng. |
| **P01** | Positive spawn plan generation | **PASS** | Khởi tạo lệnh quoted chính xác bound vào validated context. |
| **P02** | Positive server lifecycle (graceful stop) | **PASS** | Thoát sạch mã 0, 0 timer treo, 0 listener rò rỉ. |
| **P03** | Positive cleanup execution | **PASS** | Dọn dẹp thành công khi thỏa mãn đủ quyền sở hữu, DB zero residuals và container teardown. |
| **P04** | Admin smoke AST validation | **PASS** | Phân tích cú pháp TypeScript 0 lỗi cú pháp, locator trỏ đúng component thật. |

---

## 5. Bằng chứng Thực thi Chi tiết

### 5.1. Chạy Main Test Suite (`test-offline-adapters.mjs`)
- **Lệnh thực thi:** `node work/phase7/local-integration-offline-adapter03/test-offline-adapters.mjs`
- **Mã thoát (Exit Code):** `0`
- **Kết quả:** `37/37 PASSED, 0 FAILED`
- **Tệp kết quả:** [`offline-test-results.json`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter03/offline-test-results.json)

### 5.2. Chạy Mutation Regression Suite (`test-negative-mutation.mjs`)
- **Lệnh thực thi:** `node work/phase7/local-integration-offline-adapter03/test-negative-mutation.mjs`
- **Mục tiêu:** Chứng minh khi có regression/assertion failure trong main suite, suite thực sự thoát với mã lỗi `exit 1` (chứ không exit 0).
- **Mã thoát của tiến trình con:** `1`
- **Kết quả kiểm chứng:**
  ```text
  [MUTATION RESULT] Actual exit code: 1 (expected: 1)
  [MUTATION RESULT] Failure logged in suite: true
  [MUTATION RESULT] Summary shows 1 FAILED: true
  [MUTATION RESULT] Regression catch verified: PASS
  ```
- **Tệp kết quả:** [`negative-mutation-report.json`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter03/negative-mutation-report.json)

### 5.3. Chạy Probe Reproduction Script (`probe-reproduction.mjs`)
- **Lệnh thực thi:** `node work/phase7/local-integration-offline-adapter03/probe-reproduction.mjs`
- **Mã thoát (Exit Code):** `0`
- **Kết quả đầu ra:**
  ```json
  {
    "controlsPassed": true,
    "controlsCount": 11,
    "witnessesClosed": 18,
    "witnessesReproduced": 0,
    "totalWitnesses": 18
  }
  ```
- **Tệp kết quả:** [`probe-reproduction-results.json`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter03/probe-reproduction-results.json)

### 5.4. Kiểm tra Bảo toàn Baseline Dirty (`preservation-check.mjs`)
- **Lệnh thực thi:** `node work/phase7/local-integration-offline-adapter03/preservation-check.mjs`
- **Mã thoát (Exit Code):** `0`
- **Kết quả đầu ra:**
  ```text
  Preservation check: sourceClean=true (252 files), preservedClean=true (512 files). Status: PASS_DIRTY_BASELINE_PRESERVED
  ```
- **Tệp kết quả:** [`preservation-check.json`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter03/preservation-check.json)

---

## 6. Phân định Trạng thái Thẩm định

1. **Đã kiểm chứng và đóng hoàn toàn trong phạm vi Offline (Verified Offline Fixes):**
   - Đóng toàn bộ 18 reviewer residual witnesses (OA-01 đến OA-05).
   - Bảo toàn 11 controls của reviewer và bổ sung các positive controls cho factory, lifecycle và cleanup.
   - Chứng minh cơ chế main suite exit 1 thực tế khi gặp mutation failure.
   - Bảo toàn 100% byte-for-byte 252 tệp `src/` và 512 tệp baseline dirty.
2. **Chưa thẩm định môi trường Runtime thực tế (Runtime-Unverified by Design):**
   - Chưa mở kết nối live PostgreSQL (cả 5432 lẫn 15432).
   - Chưa khởi động Docker daemon / container thực tế.
   - Chưa chạy máy chủ Next.js và Playwright browser thực tế.
   - Việc tích hợp và chạy thử nghiệm trên hạ tầng thực tế chỉ được thực hiện khi có chỉ thị rõ ràng và cấp quyền tại các vòng tích hợp tiếp theo.

Hồ sơ Revision 03 và thư mục `work/phase7/local-integration-offline-adapter03/` đã sẵn sàng để bàn giao cho Codex Reviewer thẩm định.
