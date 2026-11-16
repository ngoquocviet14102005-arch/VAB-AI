# Báo cáo Kỹ thuật Gemini — Local Integration Execution Packet / Fix01 (Dry-Run Only, Revision 02)

**Thời điểm:** 13/11/2026, Asia/Saigon  
**Không gian làm việc:** `D:\VAB AI` (Windows, PowerShell, Node.js v24.15.0)  
**Thư mục gói thực thi (Work-owned):** [`work/phase7/local-integration-execution-packet02/`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/)  
**Cơ sở kế thừa chuẩn:**
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_01.md` (Verdict 01 — EP-01..03 OPEN)
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_01.md` (Report 01)
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_05.md` (Plan 05)
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_CODEX_VERDICT_06.md` (Verdict 06 — OA-01..05 CLOSED)
- `work/phase7/local-integration-offline-adapter-codex-review06/reviewer-candidate/` (Candidate modules được chấp nhận)
- `work/phase7/local-integration-preflight-codex-review05/step07b-corpus-query.sql` (Addendum query hợp lệ)

---

## 1. Tóm tắt điều hành & Cam kết ranh giới an toàn

Thực hiện theo chỉ đạo tại **Prompt Gemini — Execution Packet / Fix01, dry-run only**, lượt này đã khắc phục dứt điểm 3 phát hiện **EP-01, EP-02, EP-03** do Codex Reviewer chỉ ra trong Verdict 01:

1. **EP-01 — Validation có hiệu lực trước khi xuất kế hoạch (Fail-Closed Integrity):**
   - Ghim mã băm chuẩn (pinned provenance SHA-256) cho toàn bộ 6 file candidate đã được chấp thuận. Kiểm tra đối chiếu toàn bộ 6 files trước khi tạo kế hoạch, không chỉ kiểm tra tồn tại tệp hay riêng tệp SQL.
   - Thẩm định toàn diện `execution-manifest.json`: kiểm tra đúng 13 IDs duy nhất (`STEP-01`..`STEP-12` cộng `STEP-07B`), kiểm tra đồ thị phụ thuộc (DAG, phát hiện chu trình, không tự phụ thuộc, không phụ thuộc tệp ảo), chính sách `DRY_RUN_ONLY`, toàn bộ 13 bước `executed: false`, `canonicalR08Status: "NOT_VERIFIED_NOT_READY"`.
   - Thẩm định hợp đồng mạng & cách ly: cổng giả lập 15432, loopback `127.0.0.1` (loại trừ `0.0.0.0`), cấm triệt để cổng host 5432 (`OUT_OF_SCOPE`), kiểm tra DSN và appUrl.
   - Đồng nhất thư mục: Dùng cùng một canonical `packetDir` để kiểm tra toàn vẹn và tạo `execution-plan.json`. Lỗi thẩm định dẫn đến ngắt ngay lập tức với mã thoát 1, không fallback raw manifest.
   - Giữ nguyên cơ chế khóa thực thi thật: các cờ `--run`, `--execute`, `--live`, `--apply` bị từ chối với actual exit code 1 và thông báo `EXECUTION_NOT_AUTHORIZED_DRY_RUN_ONLY`.

2. **EP-02 — Phục hồi chính xác các liên kết Plan 05 & Bộ chuyển đổi đã chấp thuận:**
   - **Step 01:** Giữ `PROPOSED_INFRASTRUCTURE`, tên container `vab-synth-{runId}`, gắn nhãn `owner=vab-test-runner` và `runId={runId}`, ánh xạ cổng `-p 127.0.0.1:15432:5432`, lưu giữ hợp đồng thu hồi CID và dọn dẹp theo journal.
   - **Step 03 & Step 04:** Step 03 dùng script hiện có `node scripts/migrate.mjs`. Step 04 dùng script hiện có `node scripts/check-database.mjs` với 3 vị từ JSON đã thống nhất (`vectorInstalled`, `vectorColumnValid`, `activeVersionIndexExists`); xóa bỏ hoàn toàn tệp ảo `scripts/verify-schema.ts`.
   - **Tách biệt Persona và Exact Test Identities (AST/Source-bound):** Trích xuất chính xác bộ nhận diện `{file, line, title, project}` từ mã nguồn thực tế:
     - Step 09 (`e2e/chat.spec.ts:2`): title `"login → grounded answer → citation → feedback → persisted history"`, persona `employee@demo.local (Profile B)`.
     - Step 11 (`e2e/auth.spec.ts:15` & `e2e/documents.spec.ts:78`): title `"employee cannot open the admin area"` và `"Employee cannot read or download the restricted security document"`. Xác nhận cả hai đều đăng nhập tài khoản `employee@demo.local` (Profile B), không ghi nhầm admin.
     - Step 10: Tệp draft admin overview spec thuộc gói (`admin-phase7-smoke.spec.draft.ts:17`), title `"Admin login → overview navigation → core metrics and diagnostics inspection"`, giữ nguyên trạng thái `PROPOSED_WORK_OWNED_DRAFT`, persona `admin@demo.local (Profile B)`.
   - **Ánh xạ Artifact Outputs:** Xuất cấu hình môi trường sạch, ánh xạ biến `PLAYWRIGHT_JSON_OUTPUT_NAME` trực tiếp tới `jsonReportFile` của `buildSpawnPlan` và phần tử đầu tiên trong `outputs`.

3. **EP-03 — Bộ điều phối tích hợp độc lập & Cơ chế thu hồi bắt buộc khi lỗi (Guaranteed Unwind, All Fake):**
   - Xây dựng hàm điều phối [`orchestrateIntegrationFlow`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/orchestration.mjs) hỗ trợ Dependency Injection (DI) cho các bộ vận chuyển (transports), kho lưu trữ artifact (`artifactStore`), đồng hồ lượng giá, truy vấn DB, và các bước dọn dẹp.
   - **Cơ chế Wrapper Counts Envelope:** Kết quả của Step 07 được runner wrapper gói thành artifact chuẩn `{ runId, stepId, invocationId, createdAt, ready, skipped, failed: 0, counts }` tại `{runRoot}/logs/step-07-backfill-counts.json`; Step 07B đọc từ kho lưu trữ và xác thực qua `c.validateStep07CountsArtifact(parsedCounts, runContext)`.
   - **Chứng minh Cổng phụ thuộc qua Bộ đếm (Call Counters):** Khi Step 07/07B hoặc Step 08 gặp lỗi, luồng điều phối ngắt ngay lập tức: số lượt gọi Step 08 và các journeys Playwright là **0**.
   - **Khắc phục lỗi bỏ sót dọn dẹp (Reviewer Witness Resolved):** Mọi lỗi journey (kể cả khi kết quả test là `failed`) hoặc ngoại lệ phát sinh trong quá trình chạy đều kích hoạt khối `finally`: tiến trình server giả lập được gửi tín hiệu `shutdown` qua IPC (`observedShutdownMessages >= 1`), container giả lập được thu hồi qua `executeGuardedCleanup`, bảo đảm `cleanupStageReached: true`, đồng thời lỗi nguyên nhân chính (`primaryError`) được giữ nguyên vẹn trong báo cáo audit.

### Cam kết ranh giới an toàn nghiêm ngặt:
- **Tuyệt đối không kết nối live DB** (cổng 5432 bị cấm triệt để; cổng 15432 chỉ là mục tiêu giả định trên loopback `127.0.0.1` trên hồ sơ, chưa được mở).
- **Tuyệt đối không gọi Docker daemon/CLI**, không chạy container, không khởi động server Next.js thật, không spawn trình duyệt Playwright, không gọi API AI ngoại vi.
- **Không sửa đổi mã nguồn sản phẩm**: 252/252 tệp `src/` và 785/785 tệp baseline từ snapshot Reviewer 01 (cùng 714 tệp Reviewer 06) được bảo toàn nguyên vẹn byte-for-byte SHA-256.

---

## 2. EP-01: Validation có hiệu lực trước khi xuất Kế hoạch

Tệp [`entrypoint.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/entrypoint.mjs) được thiết kế lại toàn diện nhằm ngăn chặn mọi trường hợp bỏ sót kiểm tra hoặc fallback sai quy định:

### 1. Bảng Kiểm kê Checksum 6 Candidate Files (Pinned Provenance):
Hàm `validatePacketIntegrity(dir)` tính toán SHA-256 và so khớp với bảng mã băm đã được Verdict 06 chấp thuận:

| Tệp tin Candidate | Pinned SHA-256 Checksum | Trạng thái thẩm tra |
| :--- | :--- | :---: |
| `guard-and-plan-builder.mjs` | `d50fc627845d602d0f28de3f489f5933b2f8af4f6453f2dcc2423ceafb71e4b5` | MATCH |
| `server-lifecycle.mjs` | `4c333fd66c52c10cee252c8fd17029c917c29ebccf36262c5b88c652d605ed5e` | MATCH |
| `corpus-verifier.mjs` | `8b16e4a3dcdb7c7fbc56f2a00db8a5601227302d4d5d73c6c1c61c916591351d` | MATCH |
| `result-and-preservation-guards.mjs` | `eb2ad4296212b571f485b816ec4ec2bbe7a9195223b2ea2faea09c47f6d55902` | MATCH |
| `admin-phase7-smoke.spec.draft.ts` | `8c29077ddfe0fda30167824e80fbc2e3dcc07c0adf940e33ec93ce6c09127fd0` | MATCH |
| `step07b-corpus-query.sql` | `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d` | MATCH |

### 2. Các Kiểm soát Âm tính (Negative Controls) đã được Kiểm chứng:
Tất cả các ca thử nghiệm tiêu cực dưới đây đều được thẩm định tự động trong [`test-packet.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/test-packet.mjs) và bảo đảm trả về lỗi rõ ràng và **actual exit code 1** khi gọi qua CLI:

| Trường hợp kiểm soát âm tính (Negative Control) | Lỗi trả về từ Validator | Mã thoát CLI |
| :--- | :--- | :---: |
| Mảng `steps: []` rỗng | `INVALID_STEP_COUNT` (expected: 13, actual: 0) | `1` |
| Thiếu bước trong danh sách 13 bước | `INVALID_STEP_COUNT` hoặc `MISSING_EXPECTED_STEP_ID` | `1` |
| Trùng lặp Step ID | `DUPLICATE_STEP_ID: STEP-01-PREREQ-CLUSTER-SPAWN` | `1` |
| Phát hiện chu trình phụ thuộc (Cycle: A->B->A) | `DEPENDENCY_CYCLE_DETECTED` | `1` |
| Phụ thuộc vào Step không tồn tại | `UNKNOWN_DEPENDENCY` | `1` |
| Chính sách bị đổi thành `ALLOW_LIVE` | `INVALID_EXECUTION_POLICY` | `1` |
| Cờ `executed: true` xuất hiện trong bước | `STEP_EXECUTED_FLAG_MUST_BE_FALSE` | `1` |
| Thay đổi nội dung module candidate (kể cả comment) | `CANDIDATE_HASH_MISMATCH` | `1` |
| Thay đổi nội dung query SQL addendum | `CANDIDATE_HASH_MISMATCH` | `1` |
| Cổng host bị đổi sang 5432 hoặc xuất hiện `0.0.0.0` | `STEP_01_COMMAND_CONTAINS_FORBIDDEN_HOST_5432_OR_NON_LOOPBACK` | `1` |
| Cổng giả lập bị cấu hình sai khác 15432 | `INVALID_SYNTHETIC_PORT` | `1` |
| DSN chứa cổng 5432 hoặc thiếu cổng 15432 | `INVALID_TARGET_SYNTHETIC_DSN` | `1` |

### 3. Đồng nhất Canonical Packet Directory:
Hàm `generateExecutionPlan(options)` sử dụng cùng một biến `canonicalDir = path.resolve(options.packetDir || packetDir)` cho cả ba tác vụ: (1) kiểm tra toàn vẹn, (2) nạp các module adapter tương ứng qua `pathToFileURL`, và (3) đọc/ghi tệp manifest và kế hoạch thực thi. Không còn hiện tượng kiểm tra thư mục này nhưng lại nạp manifest từ thư mục khác.

---

## 3. EP-02: Phục hồi Liên kết Plan 05 & Bộ chuyển đổi đã Chấp thuận

Tệp [`execution-manifest.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/execution-manifest.json) và kế hoạch được tạo [`execution-plan.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/execution-plan.json) đã được đối chiếu và chuẩn hóa 100% với Plan 05:

### 1. Phục hồi Lệnh Step 01 (Cluster Provisioning):
- Lệnh xuất ra:
  ```powershell
  docker run -d --name vab-synth-{runId} --label owner=vab-test-runner --label runId={runId} -p 127.0.0.1:15432:5432 -e POSTGRES_DB=vab_integration_synthetic -e POSTGRES_USER=vab_test_runner -e POSTGRES_PASSWORD=SyntheticDevOnly!2026 pgvector/pgvector:pg17
  ```
- Ranh giới an toàn: Chỉ xuất dữ liệu lệnh, gắn nhãn sở hữu `runId` phục vụ kiểm tra và dọn dẹp theo journal, tuyệt đối không chạy lệnh Docker.

### 2. Phục hồi Lệnh Step 03 & Step 04:
- **Step 03:** Liên kết trực tiếp với script hiện có trong repository:
  ```json
  "executable": "node",
  "args": ["scripts/migrate.mjs"],
  "envContract": "CLEAN_ALLOWLIST_WITH_SYNTHETIC_DSN"
  ```
- **Step 04:** Liên kết với script kiểm tra database hiện có:
  ```json
  "executable": "node",
  "args": ["scripts/check-database.mjs"],
  "predicatesContract": [
    "vectorInstalled === true",
    "vectorColumnValid === true",
    "activeVersionIndexExists === true"
  ]
  ```
  Loại bỏ hoàn toàn tham chiếu tệp ảo `scripts/verify-schema.ts`.

### 3. Tách biệt Persona & Exact Test Identities:
Phân định rạch ròi giữa persona kiểm thử và danh tính kỹ thuật `{file, line, title, project}` được trích xuất bằng đọc mã nguồn/AST tĩnh:

| Step ID | Spec File & Line | Exact Test Title | Project | Persona Contract |
| :--- | :--- | :--- | :--- | :--- |
| **STEP-09** | `e2e/chat.spec.ts:2` | `"login → grounded answer → citation → feedback → persisted history"` | `chromium` | `employee@demo.local` (Profile B DB-backed) |
| **STEP-10** | `admin-phase7-smoke.spec.draft.ts:17` | `"Admin login → overview navigation → core metrics and diagnostics inspection"` | `chromium` | `admin@demo.local` (Profile B DB-backed, PROPOSED) |
| **STEP-11 (A)** | `e2e/auth.spec.ts:15` | `"employee cannot open the admin area"` | `chromium` | `employee@demo.local` (Profile B DB-backed) |
| **STEP-11 (B)** | `e2e/documents.spec.ts:78` | `"Employee cannot read or download the restricted security document"` | `chromium` | `employee@demo.local` (Profile B DB-backed) |

> [!NOTE]
> Khắc phục điểm sai sót trước đó: Step 11 nay xác định rõ cả hai bài kiểm tra (`auth.spec.ts:15` và `documents.spec.ts:78`) đều sử dụng persona nhân viên (`employee@demo.local`), không ghi nhầm admin.

### 4. Ánh xạ Đầy đủ Cấu hình Xuất Artifact:
- `PLAYWRIGHT_JSON_OUTPUT_NAME` trong `options.env` được nối chính xác tới `jsonReportFile` của `buildSpawnPlan` (ví dụ: `work/phase7/runs/{runId}/reports/step-09-execute-journey-01-chat-smoke-results.json`).
- `outputs[0]` luôn trùng khớp tuyệt đối với đường dẫn tệp JSON kết quả này, bảo đảm tính nhất quán giữa đơn vị sản sinh (producer) và đơn vị tiêu thụ (consumer).
- Biến môi trường tuân thủ danh sách cho phép (allowlist), loại trừ triệt để `.env` gốc và các ambient secrets.

---

## 4. EP-03: Work-Owned Orchestration & Guaranteed Unwind

Xây dựng module điều phối [`orchestration.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/orchestration.mjs) và cập nhật [`fake-composition.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/fake-composition.mjs) nhằm đảm bảo mọi luồng thực thi (thành công hay thất bại) đều đi qua cùng một kiến trúc:

```mermaid
flowchart TD
    Try["Bắt đầu Điều phối (Try Block)"] --> S1["Stage 1: Context & Invariants Gate"]
    S1 --> S2["Stage 2: Plan Generation Gate"]
    S2 --> S3["Step 01: Docker Spawn (Fake CID registered in Journal)"]
    S3 --> S4["Step 02: TCP Ping & Vector Probe"]
    S4 --> S5["Step 03: Apply Migrations"]
    S5 --> S6["Step 04: Verify Schema (3 Predicates)"]
    S6 --> S7["Step 05 & 06: Data Seeding"]
    S7 --> S8["Step 07: Embed Backfill (Runner Wrapper generates Counts Envelope)"]
    S8 --> S9["Step 07B: Corpus Readiness Gate (SQL Addendum + 17 Predicates)"]
    S9 --> S10["Step 08: App Server Spawn under Lifecycle Manager"]
    S10 --> S11["Steps 09, 10, 11: Playwright Journeys Execution"]
    S11 --> Finally["Khối Bắt buộc Thu hồi (Finally Block)"]
    
    Fail["Lỗi / Exception bất kỳ (Step 07/07B/Server/Journey)"] --> Catch["Ghi nhận primaryError"]
    Catch --> Finally
    
    Finally --> CleanServer{"Server PID acquired?"}
    CleanServer -- Có --> StopServer["Gửi IPC shutdown / Thu hồi Server"]
    CleanServer -- Không --> CleanCont{"Container ID acquired?"}
    StopServer --> CleanCont
    CleanCont -- Có --> StopCont["executeGuardedCleanup: Dừng & Xóa Container"]
    CleanCont -- Không --> PreCont["executeGuardedCleanup: Ghi nhận N/A theo Journal"]
    StopCont --> Preserve["Preservation Delta Check"]
    PreCont --> Preserve
    Preserve --> End["Kết thúc: Báo cáo Audit & Giữ nguyên primaryError"]
```

### 1. Trách nhiệm Tạo Envelope Số đếm tại Step 07:
- Quá trình chạy Step 07 trả về kết quả số đếm thô (`{ exitCode: 0, ready: 1, skipped: 0, failed: 0 }`).
- **Runner wrapper là đơn vị chịu trách nhiệm cấu trúc hóa phong bì (envelope):**
  ```json
  {
    "runId": "p7-synth-run-sim01",
    "stepId": "STEP-07-BACKFILL-FAKE-EMBEDDINGS",
    "invocationId": "sim-exec-01",
    "createdAt": "2026-11-13T08:00:00.000Z",
    "ready": 1,
    "skipped": 0,
    "failed": 0,
    "counts": { "ready": 1, "skipped": 0, "failed": 0 }
  }
  ```
  và ghi vào đường dẫn chính thức trong kho lưu trữ artifact.
- Step 07B đọc artifact từ store, kiểm tra tính hợp lệ qua hàm `validateStep07CountsArtifact(artifact, runContext)` với đầy đủ kiểm tra thời gian không được lệch tương lai, trước khi gọi `verifyCorpusReadiness`.

### 2. Chứng minh Cổng Phụ thuộc qua Bộ đếm (Call Counters):
Được kiểm chứng qua các bài test độc lập trong `test-packet.mjs`:
- Khi Step 07 backfill thất bại (`failed: 2`): `callCounters.step07B === 0`, `callCounters.step08 === 0`, `callCounters.step09 === 0`, `callCounters.step11 === 0`.
- Khi Step 07B corpus readiness thất bại: `callCounters.step08 === 0`, `callCounters.step09 === 0`, `callCounters.step11 === 0`.
- Khi Step 08 server start thất bại: `callCounters.step09 === 0`, `callCounters.step11 === 0`.

### 3. Khắc phục Dứt điểm Lỗi Thu hồi Tài nguyên (Reviewer Witness Resolved):
- *Hiện tượng trước đó:* Khi reviewer giả lập kết quả journey Step 09 thất bại (`results: [{ status: "failed" }]`), hàm mô phỏng cũ lập tức return trước khi đến Stage 8, khiến số lượt gửi lệnh shutdown là 0 và không thực hiện cleanup.
- *Khắc phục chuẩn xác:* Bọc toàn bộ quy trình trong khối `try ... finally`. Khi Step 09 báo lỗi:
  1. Lỗi được bắt và lưu vào `primaryError = "STEP_09_JOURNEY_FAILED: ..."`
  2. Khối `finally` được kích hoạt ngay lập tức:
     - Tiến trình server đã khởi chạy được gửi thông điệp shutdown: `observedShutdownMessages` tăng lên **1**.
     - Container đã đăng ký trong journal được thu hồi qua `executeGuardedCleanup`: `containerCleanups` tăng lên **2** (stop và rm).
     - Kiểm tra bảo toàn dữ liệu được thực thi.
  3. Báo cáo audit ghi nhận rõ ràng: `cleanupStageReached: true`, `observedShutdownMessages: 1`, và `success: false` (bảo toàn nguyên vẹn lỗi chính của journey).

---

## 5. Bằng chứng Kiểm chuẩn Tác giả (Author Evidence)

Tất cả các bài kiểm tra được chạy trực tiếp bằng Node.js v24.15.0 trên môi trường Windows PowerShell tại `D:\VAB AI`:

### 1. Bộ Kiểm chuẩn Packet Tác giả (`test-packet.mjs`):
- Bao phủ toàn bộ 28 chỉ tiêu kỹ thuật thuộc EP-01, EP-02, EP-03.
- **Kết quả:** **28/28 passed (0 failed)**.
- **Mã thoát (Exit code):** `0`.
- Bằng chứng lưu tại: [`packet-test-results.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/packet-test-results.json).

### 2. Mô phỏng Tổng hợp Hợp nhất (`fake-composition.mjs`):
- Chạy qua toàn bộ 15 giai đoạn điều phối mô phỏng (bao gồm đầy đủ 13 bước và khối teardown).
- **Kết quả:** `success: true`, `stages: 15/15 passed`, `cleanupStageReached: true`, `observedShutdownMessages: 1`.
- **Mã thoát (Exit code):** `0`.
- Bằng chứng lưu tại: [`fake-composition-audit.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/fake-composition-audit.json).

### 3. Bộ Kiểm chuẩn Adapter Toàn diện Main Suite (`test-offline-adapters.mjs`):
- Chạy 57 bài kiểm tra thuộc 5 nhóm OA-01..OA-05.
- **Kết quả:** **57/57 passed (0 failed)**.
- **Mã thoát (Exit code):** `0`.

### 4. Kiểm chứng Đột biến Âm bản Main Suite (`test-negative-mutation.mjs`):
- **Control Suite Run (Mã chuẩn):** `57/57 passed`, actual exit code `0`.
  - Lưu trữ tại: [`author-control/run-meta.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/author-control/run-meta.json) và [`author-control/adapter-results.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/author-control/adapter-results.json).
- **Defective Suite Run (Bản sao bị đột biến vô hiệu hóa provider guard):** `56/57 passed, 1 failed`, actual exit code `1`.
  - Lưu trữ tại: [`author-negative/run-meta.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/author-negative/run-meta.json) và [`author-negative/adapter-results.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/author-negative/adapter-results.json).

### 5. Kiểm tra Bảo toàn Cây làm việc Tuyệt đối (`preservation-check.mjs`):
- Đối chiếu với snapshot 785 tệp từ Reviewer 01 và 714 tệp từ Reviewer 06:
  - **Source files count (`src/`)**: 252 tệp (0 modified, 0 added, 0 deleted).
  - **Reviewer 01 Protected baseline files**: 785 tệp (0 modified, 0 deleted).
  - **Reviewer 06 Protected baseline files**: 714 tệp (0 modified, 0 deleted).
  - **Protected code paths added (`src`, `scripts`, `e2e`, `drizzle`)**: 0 tệp.
  - **Previous snapshots (preflight 01..05, offline 01..06)**: 100% clean.
  - Lưu trữ tại: [`preservation-audit.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet02/preservation-audit.json).

---

## 6. Ranh giới, Trạng thái Chưa Triển khai & Đề xuất Bước tiếp theo

### Các Hạng mục Chưa Triển khai (Not Implemented / Blocked):
1. **Canonical R08 Status:** Vẫn là `NOT_VERIFIED_NOT_READY`. Việc chạy smoke test đơn lẻ trên Playwright không được xem là giải pháp thay thế cho canonical R08.
2. **Admin Overview Spec:** Giữ nguyên trạng thái `PROPOSED_WORK_OWNED_DRAFT`. Chưa từng được kích hoạt trực tiếp trong môi trường live.
3. **Phân quyền Sysadmin:** `sysadmin@demo.local` trong `e2e/admin.spec.ts:33` có `passwordHash: null` và vẫn ở trạng thái `BLOCKED/DEFERRED`.
4. **Phạm vi Ngoài Lề:** Các tính năng `/app/cases`, `logout`, full API-audit, và live AI đều chưa được bao phủ trong smoke scope này.
5. **Công thức AppRoot:** Chỉ lưu trữ trên hồ sơ tài liệu; tuyệt đối chưa tạo junction hay thư mục appRoot thật.

### Bước Thật Nhỏ Nhất Đề xuất Sau khi Codex Phê duyệt:
Sau khi Codex Reviewer phê duyệt Execution Packet Revision 02, bước tiếp cận hạ tầng nhỏ nhất và an toàn nhất là:
- Thực hiện kiểm tra rỗi và khởi tạo **duy nhất** một container PostgreSQL 17 độc lập với cờ `--rm` trên cổng loopback `127.0.0.1:15432` mang nhãn `runId` (tuyệt đối không chạm vào cổng 5432).
- Kế hoạch rollback: Chỉ cần hủy container synthetic này theo CID được lưu trong journal; không có bất kỳ ảnh hưởng nào tới database sản phẩm hay checkout git hiện hành.
