# Báo cáo Kỹ thuật Gemini — Offline Adapter & Guards / Fix03 (Revision 04)

**Thời điểm:** 11/11/2026, Asia/Saigon  
**Không gian làm việc:** `D:\VAB AI` (Windows, PowerShell, Node.js v24.15.0)  
**Tập trung sửa đổi:** `work/phase7/local-integration-offline-adapter04/`  
**Cơ sở kiểm chuẩn kế thừa:** `docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_CODEX_VERDICT_03.md` và `work/phase7/local-integration-offline-adapter-codex-review03/`

---

## 1. Tóm tắt điều hành & Cam kết ranh giới an toàn

Thực hiện theo yêu cầu tại **Prompt Gemini — Offline Adapter / Fix03, khôi phục contract và sửa residual**, lượt này đã:
1. **Khôi phục toàn bộ các hợp đồng kỹ thuật gốc** từ Plan 05 và Revision 02 mà Revision 03 vô tình làm thất lạc (DSN Plan 05, per-step spawn plans, full corpus row predicates, clean-test-data synthetic query).
2. **Khắc phục toàn diện 27 counterexamples/regressions** do Codex Reviewer phát hiện trong Verdict 03.
3. **Cung cấp bằng chứng mutation thực thụ**: Loại bỏ guard thực tế (`embedding_provider !== 'fake'`) trong bản sao module implementation (`corpus-verifier.mutated.mjs`), chứng minh rằng chính bộ test suite chính thống phát hiện regression và thoát với mã lỗi thực tế **exit code 1**.
4. **Bảo toàn 100% baseline dirty**: 252/252 tệp `src/` và 557/557 tệp baseline được bảo toàn nguyên vẹn byte-for-byte SHA-256.

### Cam kết ranh giới:
- **Tuyệt đối không kết nối DB** (cả host 5432 lẫn 15432).
- **Tuyệt đối không khởi động Docker** daemon/container.
- **Không khởi động Next.js server**, không chạy Playwright browser thực tế, không gọi live AI.
- **Không promote mã vào thư mục gốc** (`scripts/`, `e2e/`, `drizzle/`, `src/`, config).
- **Không ghi đè** lên các thư mục làm việc và bằng chứng lịch sử (adapter01, adapter02, adapter03, reviewer01..03).

---

## 2. Chi tiết khôi phục hợp đồng & Sửa đổi kỹ thuật (OA-01 đến OA-05)

### OA-01: Khôi phục DSN Plan 05, Per-Step Structured Plans & Realpath Fail-Closed
- **Khôi phục DSN Plan 05:** Khôi phục giá trị chuẩn xác `postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic` và `http://127.0.0.1:3000`.
- **Thẩm định DSN nghiêm ngặt:** Hàm `validateSyntheticDatabaseUrl` bắt buộc khớp chính xác hostname `127.0.0.1` (từ chối `localhost`), port `15432`, user `vab_test_runner`, password `SyntheticDevOnly!2026`, db `vab_integration_synthetic`. Đặc biệt: **từ chối mọi query options** (ví dụ `?sslmode=require`).
- **Khôi phục Per-Step Structured Plans:** Thay thế stub generic seed bằng cấu trúc spawn plan thực sự theo từng bước:
  - `STEP-05-SEED-BASE-DATA`: `node --import ./scripts/node-os-userinfo-shim.mjs --import tsx scripts/seed.ts`
  - `STEP-06-SEED-PHASE5B-DATA`: `node --import ./scripts/node-os-userinfo-shim.mjs --import tsx scripts/seed-phase5b.ts`
  - `STEP-07-BACKFILL-FAKE-EMBEDDINGS`: `node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/embed-backfill.ts --fake`, truyền `countsArtifactPath`, `options: { cwd: repoRoot, shell: false }`.
  - `STEP-07B-VERIFY-POSTBACKFILL-CORPUS-VECTOR`: `node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/verify-backfill-readiness.mjs`
  - `STEP-09`, `STEP-10`, `STEP-11`: Kế hoạch chạy Playwright test với mảng đối số rời rạc, `--project=chromium`, `--output`, `options: { shell: false }`.
  - **Từ chối bước không xác định:** Bất kỳ stepId lạ nào đều trả về `{ valid: false, error: 'UNRECOGNIZED_STEP_...' }`.
- **Realpath Fail-Closed:** Khi `fs.realpathSync` ném lỗi (ví dụ `FAKE_EACCES_REALPATH`), hàm `verifyAncestorRealpathContainment` lập tức báo lỗi `REALPATH_RESOLUTION_FAILED` mà **không dùng lexical fallback**. Hàm `loadArtifactWithBoundaryCheck` từ chối đọc file nếu realpath không xác thực được (`fakeReads: 0`).

### OA-02: Independent Startup Deadline, Early Exit & Leaked Timer Prevention
- **Independent Startup Deadline:** Tách timer deadline (`deadlineTimer`) thành timer độc lập chạy song song với vòng lặp polling probe. Khi probe promise bị treo vĩnh viễn (`new Promise(() => {})`), deadline timer vẫn bắn bình thường và hủy tiến trình con, trả về `STARTUP_READINESS_TIMEOUT` mà không bị treo.
- **Xử lý Child Early Exit:** Gắn listener `onEarlyExit` cho sự kiện `child.on('exit')` ngay từ khi khởi động. Nếu tiến trình con chết sớm (ví dụ exit 2) trước khi readiness hoàn tất, `startServer` lập tức kết luận thất bại với `CHILD_EXITED_EARLY_2`, không để lọt readiness giả mạo sau đó.
- **Xóa sạch Confirmation Timer khi Synchronous Kill Exit:** Khi `child.kill('SIGKILL')` kích hoạt exit đồng bộ, listener `onExit` xử lý ngay lập tức, xóa confirmation timer và đánh dấu `settled = true`. Sau khi `child.kill` trả về, manager kiểm tra `if (settled) return;` để không cấp phát timer mới thừa thãi (`pendingTimers === 0`).
- **Synchronous startServer Resolution:** Loại bỏ từ khóa `async` thừa trên khai báo phương thức `startServer` để trả về promise trực tiếp, đảm bảo microtask unwrap chuẩn xác không làm trễ trạng thái settle của promise.

### OA-03: Khôi phục Full Row Predicates, Strict Integer Counts & Invocation Check
- **Khôi phục toàn bộ Predicates của Corpus Row:**
  - `chunk_index === 0` (hoặc `ordinal === 0`).
  - `embedding_provider === 'fake'`.
  - `embedding_model === 'deterministic-hash-v1'`.
  - `has_vector === true` (kiểm tra kiểu boolean nghiêm ngặt `=== true`, từ chối truthy `'yes'`).
  - `embedding_dimensions === 1536` và `vector_dim === 1536`.
- **Chuẩn hóa Counts Schema:** Các trường `ready`, `skipped`, `failed` bắt buộc phải là số nguyên hữu hạn không âm (`Number.isInteger(x) && Number.isFinite(x) && x >= 0`). Từ chối số thực `0.5`, `NaN`, `Infinity`, và số âm `-1`. Trường `failed` bắt buộc bằng 0.
- **Khớp invocationId:** Nếu `runContext.invocationId` tồn tại, artifact bắt buộc phải có `invocationId` khớp chính xác.
- **Đồng hồ thẩm định Fail-Closed:** Nếu `options.now` hoặc `runContext.now` sai định dạng (`NaN`), lập tức từ chối với lỗi `INVALID_EVALUATION_CLOCK_TIME`, tuyệt đối không bỏ qua bước so sánh artifact tương lai.

### OA-04: Exact Canonical File Identity, Single Result & Mandatory Schema
- **Canonical Exact File Identity:** Ràng buộc so khớp tệp chính xác tuyệt đối theo đường dẫn tương đối chuẩn hóa (`actFileNorm === expFileNorm`). Từ chối tệp ở thư mục lạ (ví dụ `unapproved/e2e/chat.spec.ts`) dù có hậu tố giống nhau.
- **Bắt buộc đúng 1 Execution Result:** Mảng `test.results` bắt buộc phải có độ dài đúng bằng 1 (`length === 1`). Từ chối bài test có 2 lần chạy (`results.length === 2`) kể cả khi cả 2 lần đều passed và retry 0.
- **Mandatory Expected Identity Schema:** Mỗi đối tượng trong `expectedIdentities` bắt buộc phải có đủ 4 trường: `file` (string), `line` (integer), `title` (string), `project` (string). Thiếu bất kỳ trường nào đều bị từ chối (`INCOMPLETE_EXPECTED_IDENTITY_SCHEMA`).
- **Mutation Regression Proof:** Thay vì đảo assertion trong harness, đã tạo bản sao module `corpus-verifier.mutated.mjs` loại bỏ guard kiểm tra provider (`embedding_provider !== 'fake'`). Bộ suite chính thống chạy và phát hiện đúng lỗi `[FAIL] [OA-03:CorpusVerifier] wrong embedding provider rejected`, tổng kết ghi `33/34 PASSED, 1 FAILED` và tiến trình con thoát thực tế với **exit code 1**.

### OA-05: Mandatory Context & DB Executor, Strict Residuals & Source-Bound Query
- **Bắt buộc Authentic runContext:** `executeGuardedCleanup` yêu cầu `runContext` phải là đối tượng hợp lệ do factory tạo (`isRunContext(runContext)`), và `runId` phải khớp với `runContext.runId`. Nếu thiếu hoặc sai, từ chối ngay lập tức trước khi gọi bất kỳ callback DB/container nào (`dbCalls === 0`, `containerCalls === 0`).
- **Bắt buộc dbExecutor:** Thiếu `dbExecutor` không bao giờ được coi là pass (`MISSING_DB_EXECUTOR_FUNCTION`).
- **Không ép kiểu Residuals:** Các giá trị `residual_delegations`, `residual_docs`, `residual_cases` bắt buộc phải là kiểu `number` nguyên. Các giá trị `null`, `false`, `""` bị từ chối trực tiếp, không bị hàm ép kiểu biến thành số 0.
- **Khôi phục Source-Bound Synthetic Query:** Khôi phục đúng câu lệnh truy vấn từ `scripts/clean-test-data.mjs` và Revision 02:
  ```sql
  SELECT 
    (SELECT count(*)::integer FROM temporary_delegations WHERE reason LIKE 'E2E Phase 5D %') AS residual_delegations,
    (SELECT count(*)::integer FROM documents WHERE title LIKE 'Synthetic E2E SOP %') AS residual_docs,
    (SELECT count(*)::integer FROM cases WHERE title = 'E2E identity review' OR title LIKE 'Mobile audit %') AS residual_cases;
  ```
  Truy vấn trực tiếp `temporary_delegations`, `documents` và `cases` khớp với schema thực tế của dự án.

---

## 3. Bảng Regression Ledger (Mapping Hợp đồng → Implementation → Kết quả)

Bảng đối chiếu toàn diện được lưu trữ dưới dạng JSON tại [`regression-ledger.json`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter04/regression-ledger.json):

| Hợp đồng Kỹ thuật | Module Hiện thực | Hành vi Tích cực (Positive) | Hành vi Tiêu cực (Negative) | Trạng thái |
|---|---|---|---|:---:|
| **OA-01-DSN** | `guard-and-plan-builder.mjs` | Chấp nhận exact Plan 05 DSN literal loopback 15432. | Từ chối localhost, sai password, hoặc query parameter `?sslmode=require`. | **CLOSED** |
| **OA-01-PLANS** | `guard-and-plan-builder.mjs` | Sinh cấu trúc spawn plan chi tiết từng bước với mảng args và `shell: false`. | Từ chối stepId không xác định (`UNRECOGNIZED-STEP`) với `valid: false`. | **CLOSED** |
| **OA-01-REALPATH** | `guard-and-plan-builder.mjs` | Xác nhận đường dẫn hợp lệ khi realpath thành công. | Fail closed trước I/O khi realpath gặp lỗi, không fallback lexical. | **CLOSED** |
| **OA-02-STARTUP-DEADLINE** | `server-lifecycle.mjs` | Khởi động thành công khi probe sẵn sàng trong hạn. | Độc lập deadline timer tự động kích hoạt hủy child khi probe bị treo. | **CLOSED** |
| **OA-02-EARLY-EXIT** | `server-lifecycle.mjs` | Child duy trì chạy ổn định tới khi sẵn sàng. | Child chết sớm (exit 2) lập tức làm thất bại startServer. | **CLOSED** |
| **OA-02-SYNC-KILL** | `server-lifecycle.mjs` | Thoát IPC sạch với 0 timer và 0 listener rò rỉ. | Kill đồng bộ dọn dẹp sạch confirmation timer, để lại 0 timer treo. | **CLOSED** |
| **OA-03-CORPUS-PREDICATES** | `corpus-verifier.mjs` | Chấp nhận chunk row thỏa mãn đủ điều kiện nghiệp vụ. | Từ chối provider sai, model sai, ordinal khác 0, vector non-boolean. | **CLOSED** |
| **OA-03-COUNTS-SCHEMA** | `corpus-verifier.mjs` | Chấp nhận counts là số nguyên không âm và failed=0. | Từ chối số thập phân 0.5, NaN, Infinity, số âm, hoặc sai invocationId. | **CLOSED** |
| **OA-03-CLOCK-VALIDATION** | `corpus-verifier.mjs` | Thẩm định timestamp với đồng hồ hiện hành hợp lệ. | Đồng hồ lỗi lập tức fail closed, không bỏ qua kiểm tra artifact tương lai. | **CLOSED** |
| **OA-04-FILE-IDENTITY** | `result-and-preservation-guards.mjs`| Khớp đường dẫn tương đối chuẩn xác `e2e/chat.spec.ts`. | Từ chối file ở thư mục lạ `unapproved/e2e/chat.spec.ts`. | **CLOSED** |
| **OA-04-SINGLE-EXECUTION** | `result-and-preservation-guards.mjs`| Chấp nhận test có đúng 1 execution result và retry=0. | Từ chối test có 2 execution results dù cả hai đều pass. | **CLOSED** |
| **OA-04-IDENTITY-SCHEMA** | `result-and-preservation-guards.mjs`| Chấp nhận expected identity có đủ file, line, title, project. | Từ chối expected identity thiếu bất kỳ trường nào trong 4 trường trên. | **CLOSED** |
| **OA-05-CONTEXT-GATE** | `result-and-preservation-guards.mjs`| Chấp nhận cleanup khi có authentic runContext và khớp runId. | Thiếu context hoặc sai runId lập tức fail trước khi gọi DB callback (dbCalls=0).| **CLOSED** |
| **OA-05-MANDATORY-DB** | `result-and-preservation-guards.mjs`| Thực thi dbExecutor và xác thực kết quả dòng trả về. | Thiếu hàm dbExecutor lập tức kết luận thất bại assertion. | **CLOSED** |
| **OA-05-STRICT-RESIDUALS** | `result-and-preservation-guards.mjs`| Chấp nhận các cột residual là số nguyên bằng 0. | Từ chối các giá trị null, false, '' mà không tự ép kiểu về 0. | **CLOSED** |
| **OA-05-SYNTHETIC-QUERY** | `result-and-preservation-guards.mjs`| Thực thi đúng câu truy vấn `temporary_delegations`, `documents`, `cases`. | Truy vấn khớp mã nguồn clean-test-data, không dùng bảng delegations lạ. | **CLOSED** |

---

## 4. Bằng chứng Thực thi Kiểm chuẩn (Exit Codes & Outputs)

### 4.1. Main Test Suite (`test-offline-adapters.mjs`)
- **Lệnh thực thi:** `node work/phase7/local-integration-offline-adapter04/test-offline-adapters.mjs`
- **Mã thoát (Exit Code):** `0`
- **Kết quả:** `34/34 PASSED, 0 FAILED`
- **Tệp báo cáo:** [`offline-test-results.json`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter04/offline-test-results.json)

### 4.2. Reviewer Verdict 03 Probe Reproduction (`probe-reproduction.mjs`)
- **Lệnh thực thi:** `node work/phase7/local-integration-offline-adapter04/probe-reproduction.mjs`
- **Mã thoát (Exit Code):** `0`
- **Kết quả đầu ra:**
  ```json
  {
    "controlsPassed": true,
    "controlsCount": 9,
    "witnessesClosed": 27,
    "witnessesReproduced": 0,
    "totalWitnesses": 27
  }
  ```
- **Tệp báo cáo:** [`probe-reproduction-results.json`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter04/probe-reproduction-results.json)
- **Đánh giá:** 100% (27/27) trường hợp counterexamples/regressions từ Verdict 03 đã được đóng hoàn toàn.

### 4.3. Negative Mutation Regression Proof (`test-negative-mutation.mjs`)
- **Lệnh thực thi:** `node work/phase7/local-integration-offline-adapter04/test-negative-mutation.mjs`
- **Phương pháp:** Khởi tạo tiến trình con chạy `test-offline-adapters.mutated.mjs` kết nối với `corpus-verifier.mutated.mjs` (đã bị gỡ bỏ guard kiểm tra `embedding_provider`).
- **Mã thoát của suite con:** `1`
- **Kết quả kiểm chứng:**
  ```text
  [MUTATION RESULT] Actual exit code: 1 (expected: 1)
  [MUTATION RESULT] Suite logged [FAIL]: true
  [MUTATION RESULT] Caught removed provider guard: true
  [MUTATION RESULT] Summary shows 1 FAILED: true
  [MUTATION RESULT] Guard regression proof verified: PASS
  ```
- **Tệp báo cáo:** [`negative-mutation-report.json`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter04/negative-mutation-report.json)

### 4.4. Kiểm tra Bảo toàn Baseline Dirty (`preservation-check.mjs`)
- **Lệnh thực thi:** `node work/phase7/local-integration-offline-adapter04/preservation-check.mjs`
- **Mã thoát (Exit Code):** `0`
- **Kết quả đầu ra:**
  ```text
  Preservation check: sourceClean=true (252 files), preservedClean=true (557 files). Status: PASS_DIRTY_BASELINE_PRESERVED
  ```
- **Tệp báo cáo:** [`preservation-check.json`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter04/preservation-check.json)

---

## 5. Phân định Trạng thái Thẩm định

1. **Đã thẩm định và khép kín trong phạm vi Offline (Verified Offline Fixes):**
   - Đóng toàn bộ 27 reviewer witnesses (Verdict 03) và duy trì tính toàn vẹn của các test case từ Verdict 02.
   - Khôi phục DSN Plan 05 literal và toàn bộ per-step spawn plans.
   - Khôi phục toàn bộ business predicates cho corpus chunk row.
   - Khôi phục câu truy vấn dọn dẹp synthetic source-bound từ `scripts/clean-test-data.mjs`.
   - Chứng minh cơ chế bắt lỗi hồi quy thực thụ qua mutation loại bỏ guard và thoát mã lỗi `exit 1`.
2. **Chưa thẩm định môi trường Runtime thực tế (Runtime-Unverified by Design):**
   - Chưa mở kết nối live PostgreSQL.
   - Chưa khởi động Docker daemon / container.
   - Chưa khởi động Next.js dev/prod server và Playwright browser.
   - Toàn bộ các bước này sẽ chỉ được tiến hành khi Codex Reviewer nghiệm thu offline adapter và có lệnh cấp quyền thực thi runbook tích hợp.

Toàn bộ gói giao nộp Revision 04 tại `work/phase7/local-integration-offline-adapter04/` đã sẵn sàng để Codex Reviewer thẩm định.
