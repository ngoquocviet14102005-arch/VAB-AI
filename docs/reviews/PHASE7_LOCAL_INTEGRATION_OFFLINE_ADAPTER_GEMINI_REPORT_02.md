# Báo Cáo Triển Khai Adapter/Guards & Kiểm Chứng Offline (Lượt 02 - Fix01)

**Dự án**: VAB Intelligence — Trợ lý AI Ngân Hàng Số Nội Bộ  
**Mã tài liệu**: `docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_02.md`  
**Ngày thực hiện**: 11/11/2026  
**Trạng thái kế hoạch**: **TRIỂN KHAI VÀ KIỂM CHỨNG OFFLINE THÀNH CÔNG (CHƯA ĐƯỢC CẤP QUYỀN CHẠY HẠ TẦNG / TÍCH HỢP THỰC TẾ)**  
**Phạm vi**: Khép kín toàn bộ 5 nhóm phát hiện OA-01 đến OA-05 từ [Codex Verdict 01](file:///d:/VAB%20AI/docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_CODEX_VERDICT_01.md) và tái hiện / khắc phục triệt để 21 trường hợp lỗi từ reviewer probes. Toàn bộ code và bằng chứng mới được lưu tại `work/phase7/local-integration-offline-adapter02/`.  
**Bảo toàn mã nguồn**: 252/252 tệp trong `src/` và 473/473 tệp bảo vệ theo baseline dirty giữ nguyên vẹn 100% byte-for-byte SHA-256 so với checkpoint Reviewer 01 (`work/phase7/local-integration-offline-adapter-codex-review01/snapshot-before.json`). Không sửa source/config/e2e gốc, không cài đặt hay bật tắt daemon host, không kết nối cơ sở dữ liệu.

---

## 1. Phân Định Thẩm Quyền & Trạng Thái Các Lớp Hiện Thực

```mermaid
flowchart TD
    subgraph OFFLINE_VERIFIED ["1. Implemented & Offline-Verified (Tại work/.../offline-adapter02/)"]
        A1["guard-and-plan-builder.mjs<br/>(createValidatedRunContext, Segment containment, Ancestor realpath, Strict child env)"]
        A2["server-lifecycle.mjs<br/>(Child handle binding, Enforced readiness deadline, Strict exit codes, Confirmed escalation)"]
        A3["corpus-verifier.mjs<br/>(Zero-placeholder SQL transport, Strict typed dates, Freshness check, Owned artifact loader)"]
        A4["result-and-preservation-guards.mjs<br/>(Required actualExitCode, Identity set matching, Global errors check, Fail-closed cleanup)"]
        A5["test-offline-adapters.mjs & test-negative-witness.mjs<br/>(Suite 42 tests: 42/42 PASS; Negative witness actual exit 1 confirmed)"]
    end

    subgraph PROPOSED ["2. Proposed / Draft (Chưa Promote vào Repo Gốc)"]
        B1["admin-phase7-smoke.spec.draft.ts<br/>(Draft Playwright test bám sát source-bound AdminFrame/Metrics; AST verified 0 diagnostics)"]
        B2["Vị trí scripts/ tương lai<br/>(Toàn bộ adapter nằm trong work/phase7/.../adapter02/, chưa promote vào scripts/ gốc)"]
    end

    subgraph UNVERIFIED_RUNTIME ["3. Unverified Runtime / Chưa Cấp Quyền (Scope Bị Chặn)"]
        C1["Docker CLI / Engine Container<br/>(UNKNOWN / NOT READY - Chưa cài đặt/chạy)"]
        C2["PostgreSQL Synthetic Loopback 15432<br/>(Chưa chạy container, chưa kết nối)"]
        C3["Host PostgreSQL 5432<br/>(STRICTLY OUT_OF_SCOPE - Tuyệt đối bảo vệ)"]
        C4["Next.js Server & Playwright Browser<br/>(Chưa khởi động tiến trình thật)"]
    end

    OFFLINE_VERIFIED -.->|Sẵn sàng tích hợp khi được duyệt| PROPOSED
    PROPOSED -.->|Cần cấp quyền hạ tầng riêng| UNVERIFIED_RUNTIME
```

---

## 2. Giải Pháp Khép Kín 5 Nhóm Phát Hiện OA-01 – OA-05

### 2.1. OA-01: Ngữ Cảnh Chạy Hợp Lệ & Ranh Giới Bảo Vệ Tường Minh ([`guard-and-plan-builder.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/guard-and-plan-builder.mjs))
- **Nhà máy ngữ cảnh chạy chuẩn hóa (`createValidatedRunContext`)**:
  - Nhận `repoRoot` và `runId` hợp lệ (theo regex `^p7-synth-run-[a-zA-Z0-9_\-]+$`), tự động phát sinh và đóng băng (freeze) các đường dẫn gốc bất biến: `runRoot`, `appRoot`, `storageRoot`, `logsDir`, `reportsDir`, `testOutputDir`, `countsArtifactPath`.
  - **Chặn đứng việc giả mạo ngữ cảnh**: Caller tuyệt đối không thể tự chọn `repoRoot` hay thư mục `src/` làm `runRoot` (khắc phục hoàn toàn witness 1 và witness 3 trong probe của reviewer).
- **Kiểm tra bao hàm theo phân đoạn (`validatePathSegmentContainment`)**:
  - Chuẩn hóa đường dẫn qua `path.resolve()` và kiểm tra bao hàm theo phân đoạn thư mục (`normTarget === normBase || normTarget.startsWith(normBase + path.sep)`).
  - **Chặn đứng lỗ hổng Prefix-Sibling**: Ngăn chặn hoàn toàn việc đường dẫn `D:/owned/run-evil/new.txt` vượt qua bộ lọc của `D:/owned/run` (khắc phục witness 19).
- **Thẩm tra Realpath của tổ tiên gần nhất (`verifyAncestorRealpathContainment`)**:
  - Đối với các tệp đầu ra chưa tồn tại, hàm tự động lùi dần để tìm tổ tiên gần nhất đang tồn tại trên hệ số tệp và kiểm tra `fs.realpathSync`, đảm bảo không có junction/symlink nào trỏ ra ngoài sandbox `runRoot`.
- **Cưỡng chế đường dẫn báo cáo Playwright JSON trong Env con**:
  - Hàm `buildChildEnv` bắt buộc nhận `runContext`. Nếu tùy chọn `playwrightJsonOutputName` được truyền vào, hàm sẽ thẩm tra tính bao hàm nghiêm ngặt bên trong `reportsDir`; nếu trỏ ra ngoài (ví dụ `outside-report.json`), lập tức ném lỗi từ chối (khắc phục witness 2).
- **Ráp lệnh (Spawn Plan Builder)**:
  - Bắt buộc nhận `runContext`, tự động liên kết `countsArtifactPath` vào đúng thư mục `logsDir` của phiên chạy. Tham số có khoảng trắng (`--output=D:\VAB AI\...`) được giữ nguyên vẹn trong mảng `args` với `shell: false`.

### 2.2. OA-02: Vòng Đời Server Chờ Bằng Chứng & Xác Thực Thực Thể ([`server-lifecycle.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/server-lifecycle.mjs))
- **Gắn kết thực thể tiến trình trong Nhật ký (`ChildOwnershipJournal`)**:
  - Nhật ký không chỉ lưu PID mà lưu trực tiếp tham chiếu đối tượng tiến trình con thực tế: `entry.childHandle === child`.
  - **Chặn đứng việc mạo danh PID (Impostor Child Rejection)**: Nếu một đối tượng tiến trình khác mạo danh cùng PID được truyền vào `stopServer`, adapter lập tức từ chối can thiệp (`FOREIGN_OR_UNOWNED_CHILD_HANDLE_REJECTED`) (khắc phục witness 7).
- **Ràng buộc phụ thuộc Readiness & Quản lý Deadline độc lập**:
  - Khởi động server bắt buộc phải có hàm kiểm tra readiness (`checkReadinessFn`); nếu thiếu sẽ báo lỗi ngay mà không tự tiện báo thành công (khắc phục witness 4).
  - Tự động thiết lập bộ đếm thời gian deadline qua đồng hồ được tiêm (`this.clock.setTimeout`). Nếu probe bị treo hoặc không hoàn tất trong thời hạn, manager tự động kích hoạt timeout, hủy tiến trình con và trả về `{ success: false, error: "STARTUP_READINESS_TIMEOUT" }` (khắc phục witness 8).
  - Lắng nghe trực tiếp các sự kiện `'exit'` và `'error'` của tiến trình con trong giai đoạn khởi động để bắt kịp thời các trường hợp crash sớm.
- **Dừng server chuẩn xác & Không bịa mã thoát**:
  - Gửi thông điệp IPC `{ type: 'shutdown' }` và theo dõi trực tiếp sự kiện `'exit'` (không chờ gói ACK vì server không hỗ trợ).
  - **Mã thoát khác 0 là thất bại**: Nếu tiến trình thoát với mã khác 0 (ví dụ exit 2), hệ thống báo cáo chính xác `success: false, error: "CHILD_EXIT_NON_ZERO_2"` chứ không báo thành công (khắc phục witness 5).
  - **Xác nhận cưỡng chế (Escalation Confirmation)**: Khi quá hạn 15s, adapter gọi `child.kill('SIGKILL')`. Nếu hàm kill trả về `false` hoặc tiến trình vẫn không chịu thoát, adapter báo lỗi `KILL_SIGNAL_FAILED` hoặc `CHILD_DID_NOT_EXIT_AFTER_KILL`, **tuyệt đối không bịa đặt mã thoát 137 hay tín hiệu SIGKILL giả tạo** (khắc phục witness 6).
  - Dọn dẹp toàn bộ listeners và timers ở tất cả các nhánh rẽ.

### 2.3. OA-03: Provenance Tệp Đếm, Xác Thực Dữ Liệu & Giao Thức SQL ([`corpus-verifier.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/corpus-verifier.mjs))
- **Provenance & Freshness của Tệp Đếm Step 07**:
  - Tệp đếm bắt buộc phải có `runId` và `stepId: "STEP-07-BACKFILL-FAKE-EMBEDDINGS"` (khắc phục witness 9).
  - Kiểm tra độ tươi (`freshness`): Nếu tệp mang timestamp cũ hơn thời điểm khởi chạy của phiên hiện tại, adapter lập tức từ chối (`STALE_COUNTS_ARTIFACT_PREDATES_CURRENT_RUN`) (khắc phục witness 10).
  - **Chính sách Fresh Seed**: Bắt buộc số lượng chunk sẵn sàng `ready > 0` (từ chối trường hợp `ready: 0, skipped: 1`) (khắc phục witness 11).
  - Tách biệt rõ ràng giữa việc tải tệp có bảo vệ (`loadOwnedCountsArtifact` chỉ đọc từ `context.countsArtifactPath`) và hàm phân tích dữ liệu thuần trong bộ nhớ (`validateStep07CountsArtifact`).
- **Vị từ bản ghi nghiêm ngặt (Strict Row Predicates)**:
  - Kiểm tra kiểu ngày hợp lệ: Nếu `expires_at` hoặc `effective_at` mang chuỗi không hợp lệ (như `'not-a-date'`), hàm từ chối ngay lập tức (`INVALID_EXPIRES_AT_DATE`) (khắc phục witness 12).
  - Khẳng định boolean nghiêm ngặt (`ai_processing_allowed === true`) và chunk document status bắt buộc `=== 'ACTIVE'`, **loại bỏ hoàn toàn fallback sang document_status**.
  - Kiểm tra giá trị vector thực khác null và có đúng 1536 chiều.
- **Khớp nối giao thức SQL Addendum**:
  - Nhận diện số lượng placeholder trong câu lệnh SQL (`step07b-corpus-query.sql` có 0 placeholder do các UUID và ordinal 0 đã được inlined).
  - Gọi `dbQueryFn(sql)` không truyền tham số mảng, giải quyết triệt để lỗi mismatch số lượng tham số tiêm vào truy vấn không placeholder (khắc phục witness 13).

### 2.4. OA-04: Trình Phân Tích Kết Quả & Cơ Chế Chốt Lỗi Runner ([`result-and-preservation-guards.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/result-and-preservation-guards.mjs))
- **Thẩm tra kết quả Playwright JSON nghiêm ngặt**:
  - Yêu cầu bắt buộc phải có `actualExitCode`; nếu thiếu hoặc khác 0 sẽ báo FAIL ngay lập tức (khắc phục witness 18).
  - Kiểm tra lỗi toàn cục (`report.errors`): Nếu có lỗi teardown toàn cục hoặc nạp config thất bại, lập tức báo FAIL (`GLOBAL_REPORT_ERRORS_DETECTED`) (khắc phục witness 17).
  - Bắt buộc kiểm tra trạng thái từng test: Phát hiện test bị `interrupted` (khắc phục witness 14) hoặc `unknown` (khắc phục witness 15) lập tức báo FAIL.
  - Bắt buộc kiểm tra số lượng: `passedTests.length === totalSelected` (không chỉ dựa vào `failed === 0`).
  - Thẩm tra tập định danh test (`expectedIdentities`): Đối chiếu chính xác `file`, `title`, `line`; từ chối các test lạ chạy ngoài danh mục dù có cùng số lượng (khắc phục witness 16).
- **Cơ chế chốt lỗi thực tế của Runner (Failure Exit Enforcement)**:
  - Bộ chạy test [**`test-offline-adapters.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/test-offline-adapters.mjs) cưỡng chế gán `process.exitCode = 1` bất cứ khi nào có test thất bại (`failed > 0`).
  - Bổ sung kịch bản kiểm chứng độc lập [**`test-negative-witness.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/test-negative-witness.mjs): Kịch bản cố tình kích hoạt lỗi bảo vệ và chứng minh tiến trình **thực sự thoát với exit code 1** cùng báo cáo máy đọc `failed: 1`.
- **Dự thảo Admin Smoke Specification ([`admin-phase7-smoke.spec.draft.ts`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/admin-phase7-smoke.spec.draft.ts))**:
  - Được kiểm chứng cú pháp qua TypeScript AST thật (`ts.createSourceFile`), khẳng định **0 parse diagnostics**.
  - Thiết lập các locator bám sát 100% mã nguồn thực tế: Tiêu đề `Quản trị hệ thống` từ `AdminFrame`, dải chỉ số `admin-metrics` với `Người dùng` và `Đơn vị tổ chức` từ `AdminOverviewView`, và tiêu đề `Chẩn đoán & Chỉ số Nền tảng` từ `AdminOverviewPage`.
  - Loại bỏ hoàn toàn fallback lỏng lẻo sang thẻ `main` hay tab tùy chọn.

### 2.5. OA-05: Dọn Dẹp An Toàn Mặc Định Đóng (Fail-Closed Cleanup) ([`result-and-preservation-guards.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/result-and-preservation-guards.mjs))
- **Bắt buộc kiểm tra quyền sở hữu Container qua Nhật ký**:
  - Không có nhật ký hoặc container chưa được đăng ký quyền sở hữu sẽ bị từ chối ngay lập tức (`UNOWNED_CONTAINER_REJECTED`) mà không gọi callback executor.
- **Thẩm tra kết quả DB không chấp nhận rỗng**:
  - Câu lệnh khẳng định DB sau cleanup bắt buộc phải trả về bản ghi có thật chứa các trường số nguyên hữu hạn; nếu DB trả về mảng rỗng `[]`, adapter lập tức báo FAIL (`DB_ASSERTION_EMPTY_RESULT_NOT_ACCEPTABLE_AS_ZERO`) chứ không coi là số 0 (khắc phục witness 20).
- **Kiểm tra kết quả thực thi của Container Executor**:
  - Thẩm tra kết quả trả về của `containerExecutor`: Nếu trả về `{ success: false, exitCode: 1 }` (dù không ném exception), hệ thống ghi nhận lỗi và đánh dấu container chưa được dọn dẹp thành công.
- **Bắt buộc hoàn tất toàn bộ nghĩa vụ dọn dẹp (Complete Obligations)**:
  - Nếu kịch bản yêu cầu dọn dẹp container (`requireContainer: true`), việc thiếu containerId hoặc container chưa được xóa hoàn toàn sẽ khiến tổng thể cleanup báo FAIL (`REQUIRED_CONTAINER_ID_MISSING`) (khắc phục witness 21).

---

## 3. Bằng Chứng Kiểm Thử Tự Động (42/42 PASSED)

Bộ kiểm thử toàn diện [**`test-offline-adapters.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/test-offline-adapters.mjs) đã chạy và vượt qua toàn bộ 42 ca kiểm thử positive controls và negative witnesses:

```text
=== Starting Offline Adapter Verification Suite (Revision 02) ===
[PASS] [GuardAndPlanBuilder] Valid context derives canonical immutable roots
[PASS] [GuardAndPlanBuilder] createValidatedRunContext rejects malformed runId
[PASS] [GuardAndPlanBuilder] createValidatedRunContext prevents picking repoRoot or src as runRoot
[PASS] [GuardAndPlanBuilder] Rejects host port 5432 as strictly protected
[PASS] [GuardAndPlanBuilder] Rejects foreign host in DSN
[PASS] [GuardAndPlanBuilder] Rejects foreign database name in DSN
[PASS] [GuardAndPlanBuilder] Accepts exact synthetic loopback DSN
[PASS] [GuardAndPlanBuilder] Rejects non-3000 APP_URL
[PASS] [GuardAndPlanBuilder] Accepts exact loopback 3000 APP_URL
[PASS] [GuardAndPlanBuilder] Rejects path traversal escaping runRoot
[PASS] [GuardAndPlanBuilder] Rejects path belonging to foreign runRoot
[PASS] [GuardAndPlanBuilder] Rejects prefix sibling directory bypass
[PASS] [GuardAndPlanBuilder] buildChildEnv strictly rejects JSON report path outside reportsDir
[PASS] [GuardAndPlanBuilder] Child env strips foreign secrets and preserves allowlisted vars
[PASS] [GuardAndPlanBuilder] buildSpawnPlan binds countsArtifactPath strictly under context logsDir
[PASS] [GuardAndPlanBuilder] Spawn plan preserves discrete output arg and provides quoted shell command
[PASS] [ServerLifecycle] Startup fails when readiness checker dependency is missing
[PASS] [ServerLifecycle] Manager enforces readiness deadline and terminates child on hanging probe
[PASS] [ServerLifecycle] Graceful IPC shutdown succeeds on exit 0
[PASS] [ServerLifecycle] Shutdown non-zero exit code 2 is reported as failure
[PASS] [ServerLifecycle] Failed kill reports failure and does NOT fabricate exit code 137
[PASS] [ServerLifecycle] Rejects impostor child object reference even with matching PID
[PASS] [CorpusVerifier] Accepts valid SOP row with non-null 1536 vector
[PASS] [CorpusVerifier] Rejects counts artifact missing runId or stepId provenance
[PASS] [CorpusVerifier] Rejects stale counts artifact predating current run
[PASS] [CorpusVerifier] Fresh seed rejects ready count equal to 0 even if skipped > 0
[PASS] [CorpusVerifier] Strictly rejects invalid non-null expires_at date string
[PASS] [CorpusVerifier] Integrated verifier calls zero-placeholder SQL without params matching addendum contract
[PASS] [ResultAndPreservationGuards] Result parser accepts valid run with matching identities and exit 0
[PASS] [ResultAndPreservationGuards] Result parser rejects interrupted status with 0 passed
[PASS] [ResultAndPreservationGuards] Result parser rejects unknown status with 0 passed
[PASS] [ResultAndPreservationGuards] Result parser rejects mismatched test identity set even with matching count
[PASS] [ResultAndPreservationGuards] Result parser rejects report containing global errors
[PASS] [ResultAndPreservationGuards] Result parser rejects expectation without actualExitCode
[PASS] [ResultAndPreservationGuards] Preservation delta rejects sibling prefix additions outside segment boundary
[PASS] [GuardedCleanup] Cleanup rejects empty DB query result as not acceptable as zero
[PASS] [GuardedCleanup] Cleanup rejects unowned container without calling container executor
[PASS] [GuardedCleanup] Cleanup reports failure when container executor returns failure
[PASS] [GuardedCleanup] Cleanup fails when required container teardown is missing
[PASS] [GuardedCleanup] Cleanup succeeds when residual rows == 0 and owned container removed
[PASS] [AdminSmokeProposal] Admin smoke draft parses with zero TypeScript parse diagnostics
[PASS] [AdminSmokeProposal] Admin smoke draft has source-bound overview assertions without generic main fallback

=== Offline Adapter Test Summary (Rev 02): 42/42 PASSED, 0 FAILED ===
```
Chi tiết máy đọc được ghi tại [**`offline-test-results.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/offline-test-results.json).

---

## 4. Kiểm Chứng Exit Code 1 Trên Negative Witness

Để giải quyết triệt để yêu cầu tại OA-04 về việc chứng minh runner thực sự dừng với mã lỗi khi có assertion thất bại, tệp độc lập [**`test-negative-witness.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/test-negative-witness.mjs) đã được chạy:
- **Lệnh thực thi**: `node work/phase7/local-integration-offline-adapter02/test-negative-witness.mjs`
- **Mã thoát thực tế (Actual Exit Code)**: **`1`** (Xác nhận thoát với mã lỗi).
- **Báo cáo máy đọc sinh ra**: [**`negative-witness-report.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/negative-witness-report.json) ghi nhận `totalTests: 1, passed: 0, failed: 1, allPassed: false`.

---

## 5. Nghiệm Thu Bảo Toàn Mã Nguồn & Baseline Dirty

Kiểm toán tự động thực hiện qua script [**`preservation-check.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/preservation-check.mjs) đối chiếu trực tiếp với snapshot Reviewer 01:
- **Tập tin mã nguồn sản phẩm (`src/`)**: **252/252 tệp** giữ nguyên vẹn 100% byte-for-byte SHA-256 (`EXACT_MATCH`).
- **Tập tin bảo vệ theo baseline dirty**: **473/473 tệp** (bao gồm 102 tệp vốn đang modified từ các giai đoạn trước, các kịch bản test, script và cấu hình gốc) giữ nguyên vẹn 100% byte-for-byte SHA-256 (`EXACT_MATCH`).
- **Quy tắc thư mục sinh ra**: Duy nhất thư mục làm việc mới `work/phase7/local-integration-offline-adapter02/` và tệp báo cáo này được tạo mới. Không có bất kỳ tệp nào bị thêm, xóa hay sửa đổi trong các thư mục gốc của repository.
- **Trạng thái kết luận**: **`PASS_DIRTY_BASELINE_PRESERVED`**.

---

## 6. Danh Mục Hồ Sơ Bàn Giao (Lượt 02)

1. [**`docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_02.md`**](file:///d:/VAB%20AI/docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_02.md): Báo cáo triển khai và kiểm chứng offline chi tiết Revision 02.
2. [**`work/phase7/local-integration-offline-adapter02/step07b-corpus-query.sql`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/step07b-corpus-query.sql): SQL Addendum của Reviewer 05 (`c.ordinal AS chunk_index`, SHA256: `3F671F7037FCF323E619987F371AA19AECDD4269399D9CF3CE470128B2591F6D`).
3. [**`work/phase7/local-integration-offline-adapter02/guard-and-plan-builder.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/guard-and-plan-builder.mjs): Module Guard và Plan Builder (createValidatedRunContext, segment containment, ancestor realpath, clean env, spawn plan).
4. [**`work/phase7/local-integration-offline-adapter02/server-lifecycle.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/server-lifecycle.mjs): Module quản lý vòng đời server (Child handle identity binding, readiness deadline enforcement, strict non-zero exit handling, confirmed escalation).
5. [**`work/phase7/local-integration-offline-adapter02/corpus-verifier.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/corpus-verifier.mjs): Module xác thực corpus SOP (Zero-placeholder SQL transport, typed dates, counts freshness & provenance, strict boolean/chunk statuses).
6. [**`work/phase7/local-integration-offline-adapter02/result-and-preservation-guards.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/result-and-preservation-guards.mjs): Module phân tích Playwright JSON report (Required actualExitCode, exact identity set matching, global errors check), preservation segment delta, và cleanup fail-closed.
7. [**`work/phase7/local-integration-offline-adapter02/admin-phase7-smoke.spec.draft.ts`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/admin-phase7-smoke.spec.draft.ts): Dự thảo kịch bản Playwright smoke cho `admin@demo.local` theo Profile B với source-bound assertions (AdminFrame, metrics, diagnostics).
8. [**`work/phase7/local-integration-offline-adapter02/test-offline-adapters.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/test-offline-adapters.mjs): Bộ test suite thực thi 42 ca kiểm thử offline (42/42 PASS).
9. [**`work/phase7/local-integration-offline-adapter02/offline-test-results.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/offline-test-results.json): Báo cáo máy đọc chi tiết 42/42 test cases đạt.
10. [**`work/phase7/local-integration-offline-adapter02/test-negative-witness.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/test-negative-witness.mjs): Kịch bản kiểm chứng negative witness thoát với actual exit code 1.
11. [**`work/phase7/local-integration-offline-adapter02/negative-witness-report.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/negative-witness-report.json): Báo cáo máy đọc của negative witness (failed: 1, actual exit: 1).
12. [**`work/phase7/local-integration-offline-adapter02/preservation-check.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/preservation-check.mjs): Script đối chiếu mã băm toàn bộ 473 tệp baseline.
13. [**`work/phase7/local-integration-offline-adapter02/preservation-check.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter02/preservation-check.json): Bằng chứng nghiệm thu bảo toàn 252 tệp source và 473 tệp baseline dirty (`PASS_DIRTY_BASELINE_PRESERVED`).

---

## 7. Điểm Dừng & Bàn Giao Review

- Đã giải quyết triệt để cả 5 hạng mục OA-01 đến OA-05 theo đúng các yêu cầu kỹ thuật nghiêm ngặt nhất.
- Bàn giao hồ sơ Lượt 02 cho Codex Reviewer thẩm định.
- **Quyền hạ tầng và integration execution tiếp tục được phân tách nghiêm ngặt**, dừng tại đây chờ kết quả review tiếp theo mà không tự tiện thực thi các bước nằm ngoài quyền hạn.
