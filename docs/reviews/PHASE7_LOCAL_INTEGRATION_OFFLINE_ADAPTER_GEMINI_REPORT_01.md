# Báo Cáo Triển Khai Adapter/Guards & Kiểm Chứng Offline (Lượt 01)

**Dự án**: VAB Intelligence — Trợ lý AI Ngân Hàng Số Nội Bộ  
**Mã tài liệu**: `docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_01.md`  
**Ngày thực hiện**: 11/11/2026  
**Trạng thái kế hoạch**: **TRIỂN KHAI VÀ KIỂM CHỨNG OFFLINE THÀNH CÔNG (CHƯA ĐƯỢC CẤP QUYỀN CHẠY HẠ TẦNG / TÍCH HỢP THỰC TẾ)**  
**Phạm vi**: Hiện thực hóa độc lập các module adapter, guards, lifecycle, verifier và kịch bản admin smoke dưới dạng Dependency Injection (DI) tại `work/phase7/local-integration-offline-adapter01/`, chứng minh toàn diện hành vi kiểm soát lỗi qua 36 ca kiểm thử offline (36/36 PASS).  
**Bảo toàn mã nguồn**: 252/252 tệp trong `src/` và 456/456 tệp bảo vệ theo baseline dirty giữ nguyên vẹn 100% byte-for-byte SHA-256 so với checkpoint Reviewer 05 (`work/phase7/local-integration-preflight-codex-review05/snapshot-before.json`). Không sửa source/config/e2e gốc, không cài đặt hay bật tắt daemon host, không kết nối cơ sở dữ liệu.

---

## 1. Phân Định Rõ Ràng Các Lớp Hiện Thực (Classification of Deliverables)

Tuân thủ nghiêm ngặt chỉ thị phân định thẩm quyền:

```mermaid
flowchart TD
    subgraph OFFLINE_VERIFIED ["1. Implemented & Offline-Verified (Tại work/.../offline-adapter01/)"]
        A1["guard-and-plan-builder.mjs<br/>(DSN loopback, Path containment, Clean env, Spawn plan)"]
        A2["server-lifecycle.mjs<br/>(Fork IPC, Ownership journal, Graceful shutdown, Force-kill fallback)"]
        A3["corpus-verifier.mjs<br/>(SQL addendum, Pure predicates, Injected now, Counts artifact)"]
        A4["result-and-preservation-guards.mjs<br/>(Playwright JSON parser, Preservation delta, Guarded cleanup)"]
        A5["test-offline-adapters.mjs<br/>(Bộ test suite 36 ca kiểm chứng positive & negative controls: 36/36 PASS)"]
    end

    subgraph PROPOSED ["2. Proposed / Draft (Chưa Promote vào Repo Gốc)"]
        B1["admin-phase7-smoke.spec.draft.ts<br/>(Draft Playwright test dùng admin@demo.local / Profile B; kiểm tra AST cú pháp)"]
        B2["Vị trí scripts/ tương lai<br/>(Chưa ghi hay sửa bất kỳ tệp nào trong scripts/ hay e2e/ của repo)"]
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

## 2. Chi Tiết Triển Khai 5 Hạng Mục Kỹ Thuật

Toàn bộ mã nguồn mới được lưu trữ tập trung tại thư mục: [**`work/phase7/local-integration-offline-adapter01/`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/):

### 2.1. Guard và Plan Builder ([`guard-and-plan-builder.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/guard-and-plan-builder.mjs))
- **Thẩm định DSN synthetic bất biến**:
  - Khớp chính xác tuyệt đối: `postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic`.
  - Từ chối ngay lập tức nếu trỏ vào cổng host 5432 (`HOST_PORT_5432_STRICTLY_PROTECTED`), địa chỉ IP ngoại vi (`FOREIGN_HOST_FORBIDDEN`), database khác (`FOREIGN_DATABASE_FORBIDDEN`), hoặc sai tài khoản người dùng (`INVALID_USER`).
- **Thẩm định APP_URL & RunId**:
  - APP_URL bắt buộc phải là `http://127.0.0.1:3000`.
  - RunId bắt buộc theo định dạng `^p7-synth-run-[a-zA-Z0-9_\-]+$`.
- **Cưỡng chế bao hàm đường dẫn tuyệt đối (Absolute Containment) & Chống Traversal**:
  - Chuẩn hóa toàn bộ đường dẫn qua `path.resolve()`.
  - Ngăn chặn mọi hành vi leo thư mục (`..` traversal) hoặc trỏ sang các phiên chạy khác (`work/phase7/runs/other-run`).
  - Hỗ trợ hàm `verifyRealpathContainment()` thẩm tra đường dẫn thực của symbolic link / directory junction trước khi thực hiện thao tác ghi/xóa.
- **Danh sách biến môi trường cho phép tường minh (Child Env Allowlist)**:
  - Hàm `buildChildEnv()` trích xuất duy nhất các biến phục vụ ứng dụng (`NODE_ENV`, `PORT`, `APP_URL`, `DATABASE_URL`, `OBJECT_STORAGE_LOCAL_ROOT`, `ENABLE_DEMO_AUTH=false`, `AI_PROVIDER=fake`, `AI_MODEL`, `EMBEDDING_PROVIDER=fake`, `EMBEDDING_MODEL`, `LIVE_AI_ENABLED=false`, `OBSERVABILITY=off`, `AUTH_SECRET`, `AUTH_COOKIE_NAME`, `E2E_LOGIN_RATE_LIMIT=100`) và các biến tối thiểu của Windows (`SystemRoot`, `PATHEXT`, `TEMP`, `TMP`, `COMSPEC`, `PATH`).
  - **Loại bỏ triệt để**: Toàn bộ secrets cá nhân, cloud API keys (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `AWS_*`), DSN máy chủ host, và các biến không nằm trong danh mục allowlist.
- **Xây dựng kế hoạch gọi lệnh (Spawn Plan Builder)**:
  - Thiết lập `shell: false` trên toàn bộ các lệnh con.
  - Các tham số có chứa khoảng trắng như `--output=D:\VAB AI\work\phase7\runs\{runId}\reports\test-results` được giữ nguyên vẹn thành một phần tử đơn lẻ trong mảng `args`.
  - Cung cấp chuỗi lệnh shell có bọc nháy kép chuẩn xác (`--output="D:\VAB AI\..."`) phục vụ ghi log và hiển thị cho người dùng.
  - Chuẩn hóa lệnh Bootstrap Backfill chạy in-process:
    `node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/embed-backfill.ts --fake`.
- **Không có tác dụng phụ khi import (Zero Side Effects on Import)**:
  - Module là tập hợp các hàm thuần túy; việc import module tuyệt đối không tự ý khởi tạo tiến trình, không kết nối mạng, và không ghi tệp.

### 2.2. Vòng Đời Server với Dependency Injection ([`server-lifecycle.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/server-lifecycle.mjs))
- **Nhật ký sở hữu tiến trình con (Child Ownership Journal)**:
  - Khởi tạo lớp `ChildOwnershipJournal` ghi nhận bộ định danh: `{ pid, runId, spawnedAt, expectedAppUrl, status }`.
  - **Nguyên tắc an toàn**: Tuyệt đối không chỉ đọc PID từ một tệp đơn lẻ để thực hiện kill tiến trình. Quá trình dọn dẹp bắt buộc phải đối chiếu xem PID có tồn tại trong nhật ký và thuộc quyền sở hữu của đúng `runId` hiện tại hay không. Nếu phát hiện PID lạ hoặc không rõ nguồn gốc, hệ thống lập tức từ chối can thiệp (`FOREIGN_OR_UNOWNED_PROCESS_REJECTED`).
- **Khởi động server & Giám sát Readiness**:
  - Hỗ trợ dependency injection: hàm tạo tiến trình `forkFn` và hàm kiểm tra readiness `checkReadinessFn`.
  - Trường hợp khởi động thất bại hoặc thăm dò HTTP readiness quá hạn (readiness timeout):
    - Cập nhật nhật ký sang trạng thái `STARTUP_FAILED`.
    - Chỉ gửi tín hiệu dừng/hủy duy nhất tới tiến trình con vừa tạo.
    - Tuyệt đối không dọn dẹp hoặc can thiệp vào tài nguyên/tiến trình của phiên khác.
- **Quy trình tắt server an toàn (IPC Shutdown & Force-kill Fallback)**:
  - **Không giả định có shutdown ACK**: Do mã nguồn máy chủ hiện tại (`scripts/playwright-server.mjs:38`) chỉ lắng nghe thông điệp `{ type: 'shutdown' }` rồi đóng server và exit chứ không gửi gói tin xác nhận ACK, adapter không chờ ACK mà chuyển sang theo dõi trực tiếp sự kiện `'exit'` của tiến trình con.
  - Trình tự thực hiện:
    1. Gửi thông điệp IPC: `child.send({ type: 'shutdown' })`.
    2. Chờ sự kiện `'exit'` trong thời hạn an toàn (mặc định 15 giây).
    3. Nếu tiến trình con thoát mã 0 trong thời hạn: Xác nhận tắt máy thành công (`graceful: true, escalated: false`).
    4. Nếu quá thời hạn 15 giây mà tiến trình vẫn chưa thoát: Tự động kích hoạt cơ chế cưỡng chế (escalation fallback) gọi `child.kill('SIGKILL')` duy nhất trên PID đã được xác thực quyền sở hữu (`graceful: false, escalated: true`).

### 2.3. Hợp Đồng Xác Thực Corpus & Khép Kín SQL Addendum ([`corpus-verifier.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/corpus-verifier.mjs))
- **Kế thừa SQL Addendum của Reviewer 05**:
  - Đã sao chép tệp [**`step07b-corpus-query.sql`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/step07b-corpus-query.sql) vào thư mục làm việc mới.
  - **Mã băm SHA-256**: `3F671F7037FCF323E619987F371AA19AECDD4269399D9CF3CE470128B2591F6D`.
  - Sử dụng chính xác cột `c.ordinal AS chunk_index` (khớp với lược đồ thực tế tại `src/modules/database/schema.ts` và `drizzle/0000_phase_1_foundation.sql`), liên kết chuẩn `c.ordinal = 0` và join chính xác `documents`, `document_versions`, `document_chunks`.
- **Đánh giá vị từ bản ghi thuần (Pure Row Predicates)**:
  - Khẳng định tài liệu SOP KYC: Document ID `30000000-0000-4000-8000-000000000001`, Active Version ID `40000000-0000-4000-8000-000000000002`, Ordinal `0`.
  - Trạng thái bắt buộc: `d.status = 'ACTIVE'`, `v.status = 'ACTIVE'`, `c.document_status = 'ACTIVE'`.
  - Tính hợp lệ AI: `d.ai_processing_allowed = true`, `v.processing_status = 'INDEX_READY'`.
  - **Thời hạn hiệu lực phụ thuộc tham số tiêm (`injected now`)**:
    - So sánh `effective_at` và `expires_at` dựa trên giá trị `now` được truyền vào từ bên ngoài (`runContext.now`), **tuyệt đối không cố định ngày hiện tại làm chính sách thời gian chạy (runtime policy)**.
  - **Tính hợp lệ của Vector**:
    - Provider là `fake` (nội bộ, không đòi hỏi sai lệch cờ `external_ai_processing_allowed`).
    - Model là `deterministic-hash-v1`, dimension metadata là 1536.
    - **Giá trị vector thực khác null**: Khẳng định `has_vector === true` và `vector_dim === 1536` trên giá trị dữ liệu thực tế, giải quyết triệt để giới hạn của việc chỉ kiểm tra DDL schema `format_type`.
- **Thẩm định tệp kết quả đếm (Counts Artifact Validation)**:
  - Hàm `validateStep07CountsArtifact()` kiểm tra tệp `{runRoot}/logs/step-07-backfill-counts.json`.
  - Kiểm tra các số đếm `ready`, `skipped`, `failed` bắt buộc là các số nguyên hữu hạn không âm (`Number.isInteger(x) && x >= 0`).
  - Cưỡng chế quy tắc: `failed === 0`.
  - Phân biệt chính sách Fresh Seed (yêu cầu `ready > 0`) và Rerun (chấp nhận `ready === 0` nếu toàn bộ đã sẵn sàng).
  - Kiểm tra tính gắn kết phiên chạy (`runId`) và định danh bước (`STEP-07-BACKFILL-FAKE-EMBEDDINGS`). Từ chối ngay nếu tệp bị lỗi format, chứa số âm, mang `runId` lạ hoặc có lỗi chunk (`failed > 0`).
- **Ghi chú phân định minh bạch**:
  - Bản ghi output ghi rõ: `"OFFLINE VERIFIED / PROPOSED IMPLEMENTATION. Passing static in-memory checks does NOT constitute database readiness PASS."` (Khẳng định việc vượt qua kiểm tra offline chưa đồng nghĩa với việc cơ sở dữ liệu thực tế đã sẵn sàng).

### 2.4. Kết Quả & Bảo Toàn Ranh Giới ([`result-and-preservation-guards.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/result-and-preservation-guards.mjs))
- **Trình phân tích kết quả Playwright JSON**:
  - Không dựa vào text của list reporter hoặc chỉ dựa vào mã thoát 0 của tiến trình.
  - Phân tích trực tiếp cây suites trong tệp báo cáo JSON của Playwright.
  - Đối chiếu số lượng test được chọn và thực thi:
    - Step 09 yêu cầu đúng 1 test (`chat.spec.ts:2`), Step 11 yêu cầu đúng 2 tests.
    - Tự động báo FAIL nếu số lượng test được chọn bằng 0 (`ZERO_SELECTION_DETECTED`).
    - Tự động báo FAIL nếu có bất kỳ test nào bị skip ngoài ý muốn (`UNEXPECTED_SKIP_DETECTED`).
    - Tự động báo FAIL nếu có test bị retry hoặc flaky (`RETRIES_OR_FLAKY_DETECTED`).
    - Tự động báo FAIL nếu mã thoát tiến trình khác 0 (`PROCESS_EXIT_NON_ZERO`).
- **Cơ chế kiểm toán bảo toàn Delta (Preservation Delta Guard)**:
  - Hàm `verifyPreservationDelta()` đối chiếu snapshot baseline với snapshot hiện tại:
    - Phát hiện tệp bị xóa: Ghi nhận vào `missingFiles`.
    - Phát hiện tệp bị sửa đổi: Ghi nhận vào `modifiedFiles` (bảo vệ tuyệt đối nội dung các tệp vốn dirty trong working tree).
    - Phát hiện tệp mới tạo ngoài allowlist: Ghi nhận vào `unauthorizedAdditions`.
- **Dọn dẹp có bảo vệ & Khẳng định Database (Injected Cleanup)**:
  - Thực thi câu lệnh truy vấn khẳng định DB sau khi dọn dẹp qua `dbExecutor` giả lập:
    `SELECT (SELECT count(*)... delegations), (SELECT count(*)... docs), (SELECT count(*)... cases)`.
  - Khẳng định cả 3 chỉ số đều bằng 0; nếu phát hiện dữ liệu rác còn tồn đọng sẽ lập tức trả về lỗi.
  - Thực hiện lệnh dừng và xóa container qua `containerExecutor` giả lập sau khi đã xác thực quyền sở hữu `runId`.

### 2.5. Đề Xuất Admin Smoke ([`admin-phase7-smoke.spec.draft.ts`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/admin-phase7-smoke.spec.draft.ts))
- Tạo tệp kịch bản dự thảo độc lập tại thư mục làm việc mới.
- Sử dụng tài khoản base admin: `admin@demo.local` với mật khẩu `DemoOnly!2026` (được seed với mã băm bcrypt đầy đủ ở Bước 05).
- Định hướng hành trình: Đăng nhập $\rightarrow$ `/app` $\rightarrow$ truy cập `/app/admin` $\rightarrow$ kiểm tra hiển thị tab Tổng quan (Overview) và thẻ thống kê.
- **Tuyên bố giới hạn phạm vi**:
  - Kịch bản cũ `e2e/admin.spec.ts:33` đòi hỏi `sysadmin@demo.local` (có `passwordHash: null`) tiếp tục được đánh dấu là `BLOCKED_DEFERRED_UNTIL_SEED_REVIEWED`.
  - Các luồng Cases, logout, hoặc kiểm toán toàn diện API tiếp tục được tuyên bố là chưa bao phủ (uncovered).
  - Tệp draft này chỉ được thẩm định cú pháp qua TypeScript AST, tuyệt đối không chạy qua Playwright discovery hay trình duyệt thực.

---

## 3. Bằng Chứng Kiểm Thử Offline Có Ý Nghĩa (36/36 PASSED)

Toàn bộ 36 ca kiểm thử positive controls và negative witnesses được thực thi tự động qua tệp [**`test-offline-adapters.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/test-offline-adapters.mjs) và xuất báo cáo máy đọc chi tiết tại [**`offline-test-results.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/offline-test-results.json):

```text
=== Offline Adapter Test Summary: 36/36 PASSED, 0 FAILED ===
```

### Bảng Tổng Hợp Chi Tiết 36 Ca Kiểm Thử

| STT | Nhóm Kiểm Thử | Tên Ca Kiểm Thử (Test Case) | Điều Kiện Kiểm Soát Lỗi Được Thẩm Tra | Kết Quả |
| :---: | :--- | :--- | :--- | :---: |
| 1 | `GuardAndPlanBuilder` | Rejects host port 5432 as strictly protected | Chặn DSN trỏ cổng host 5432 (`HOST_PORT_5432_STRICTLY_PROTECTED`) | **PASS** |
| 2 | `GuardAndPlanBuilder` | Rejects foreign host in DSN | Chặn DSN trỏ IP lạ 192.168.1.100 (`FOREIGN_HOST_FORBIDDEN`) | **PASS** |
| 3 | `GuardAndPlanBuilder` | Rejects foreign database name in DSN | Chặn DSN trỏ cơ sở dữ liệu `prod_database` (`FOREIGN_DATABASE_FORBIDDEN`) | **PASS** |
| 4 | `GuardAndPlanBuilder` | Rejects unauthorized user in DSN | Chặn DSN dùng user `postgres` thay vì `vab_test_runner` | **PASS** |
| 5 | `GuardAndPlanBuilder` | Accepts exact synthetic loopback DSN | Chấp nhận DSN loopback 15432 synthetic hợp lệ | **PASS** |
| 6 | `GuardAndPlanBuilder` | Rejects non-3000 APP_URL | Chặn APP_URL chạy trên cổng 8080 | **PASS** |
| 7 | `GuardAndPlanBuilder` | Accepts exact loopback 3000 APP_URL | Chấp nhận APP_URL `http://127.0.0.1:3000` | **PASS** |
| 8 | `GuardAndPlanBuilder` | Rejects path traversal escaping runRoot | Chặn đường dẫn leo thư mục `..\..\..\outside` | **PASS** |
| 9 | `GuardAndPlanBuilder` | Rejects path belonging to foreign runRoot | Chặn đường dẫn trỏ sang phiên chạy khác `runs/other-run` | **PASS** |
| 10 | `GuardAndPlanBuilder` | Accepts valid nested storage path | Chấp nhận đường dẫn storage hợp lệ trong `runRoot` | **PASS** |
| 11 | `GuardAndPlanBuilder` | Child env allowlist strips foreign secrets | Loại bỏ toàn bộ `OPENAI_*`, `ANTHROPIC_*`, `AWS_*` khỏi env con | **PASS** |
| 12 | `GuardAndPlanBuilder` | Spawn plan preserves discrete output arg and quotes shell | Giữ `--output=D:\VAB AI\...` là 1 argument đơn lẻ; shell bọc nháy kép | **PASS** |
| 13 | `ServerLifecycle` | Graceful IPC shutdown succeeds within deadline | Gửi IPC `{ type: 'shutdown' }` và bắt exit code 0 trong thời hạn | **PASS** |
| 14 | `ServerLifecycle` | Escalates to force kill when shutdown deadline expires | Hết hạn 15s tự động kích hoạt `SIGKILL` trên đúng PID đã xác thực | **PASS** |
| 15 | `ServerLifecycle` | Refuses to terminate unowned foreign PID | Từ chối can thiệp hoặc kill PID không thuộc nhật ký phiên chạy | **PASS** |
| 16 | `ServerLifecycle` | Startup failure updates journal and terminates only owned child | Readiness thất bại tự hủy tiến trình con vừa tạo, không đụng tiến trình khác | **PASS** |
| 17 | `CorpusVerifier` | Accepts valid SOP row with non-null 1536 vector | Chấp nhận bản ghi SOP thỏa mãn đủ 17 điều kiện và vector 1536 | **PASS** |
| 18 | `CorpusVerifier` | Rejects row with null vector value | Từ chối bản ghi có giá trị vector mang `null` (`EMBEDDING_VALUE_NULL`) | **PASS** |
| 19 | `CorpusVerifier` | Rejects wrong vector dimensions | Từ chối bản ghi có kích thước vector 768 chiều thay vì 1536 | **PASS** |
| 20 | `CorpusVerifier` | Rejects superseded Version 1 instead of active Version 2 | Từ chối bản ghi trỏ vào Version 1 cũ thay vì Version 2 | **PASS** |
| 21 | `CorpusVerifier` | Rejects document not yet effective | Từ chối tài liệu có `effective_at` nằm trong tương lai so với `now` | **PASS** |
| 22 | `CorpusVerifier` | Rejects expired document | Từ chối tài liệu có `expires_at` đã hết hạn so với `now` | **PASS** |
| 23 | `CorpusVerifier` | Counts check accepts valid counts artifact | Chấp nhận artifact đếm có `failed === 0` và đúng định danh bước | **PASS** |
| 24 | `CorpusVerifier` | Counts check rejects failed > 0 | Báo lỗi ngay lập tức khi phát hiện có chunk bị lỗi (`failed > 0`) | **PASS** |
| 25 | `CorpusVerifier` | Counts check rejects foreign runId | Từ chối artifact đếm mang `runId` của phiên chạy khác | **PASS** |
| 26 | `CorpusVerifier` | Integrated corpus verifier completes with injected DB transport | Bộ xác thực tích hợp hoàn tất với hàm truy vấn DB giả lập được tiêm vào | **PASS** |
| 27 | `ResultAndPreservationGuards` | Result parser accepts valid 1 selected / 1 passed run | Chấp nhận kết quả Playwright JSON hợp lệ (1 selected / 1 passed / exit 0) | **PASS** |
| 28 | `ResultAndPreservationGuards` | Result parser strictly fails on unexpected skip | Báo lỗi khi phát hiện test bị skip ngoài ý muốn | **PASS** |
| 29 | `ResultAndPreservationGuards` | Result parser strictly fails on zero selection | Báo lỗi khi không có test case nào được chọn chạy (`totalSelected === 0`) | **PASS** |
| 30 | `ResultAndPreservationGuards` | Result parser strictly fails on non-zero exit code | Báo lỗi khi tiến trình test runner trả về mã thoát khác 0 (exit 1) | **PASS** |
| 31 | `ResultAndPreservationGuards` | Preservation delta passes when baseline is untouched | Vượt qua kiểm toán khi cây tệp baseline không có bất kỳ thay đổi nào | **PASS** |
| 32 | `ResultAndPreservationGuards` | Preservation delta detects modified dirty baseline file | Phát hiện chính xác khi có một tệp dirty bị thay đổi nội dung mã băm | **PASS** |
| 33 | `ResultAndPreservationGuards` | Preservation delta detects unauthorized added file | Phát hiện chính xác tệp lạ sinh ra ngoài danh sách allowlist | **PASS** |
| 34 | `ResultAndPreservationGuards` | Cleanup passes when residual rows == 0 and container stopped/removed | Xác nhận cleanup thành công khi dữ liệu rác DB bằng 0 và container đã xóa | **PASS** |
| 35 | `ResultAndPreservationGuards` | Cleanup fails when residual data is detected in DB | Báo lỗi khi truy vấn khẳng định phát hiện còn sót dữ liệu rác trong DB | **PASS** |
| 36 | `AdminSmokeProposal` | Admin smoke proposal draft exists and conforms to Profile B contract | Thẩm định cú pháp AST tệp test draft bám sát hợp đồng Profile B admin | **PASS** |

---

## 4. Nghiệm Thu Bảo Toàn Mã Nguồn & Baseline Dirty

Kiểm toán tự động thực hiện qua script [**`preservation-check.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/preservation-check.mjs) đối chiếu trực tiếp với snapshot Reviewer 05:
- **Tập tin mã nguồn sản phẩm (`src/`)**: **252/252 tệp** giữ nguyên vẹn 100% byte-for-byte SHA-256 (`EXACT_MATCH`).
- **Tập tin bảo vệ theo baseline dirty**: **456/456 tệp** (bao gồm 102 tệp vốn đang modified từ các giai đoạn trước, các kịch bản test, script và cấu hình gốc) giữ nguyên vẹn 100% byte-for-byte SHA-256 (`EXACT_MATCH`).
- **Quy tắc thư mục sinh ra**: Duy nhất thư mục làm việc mới `work/phase7/local-integration-offline-adapter01/` và tệp báo cáo này được tạo mới. Không có bất kỳ tệp nào bị thêm, xóa hay sửa đổi trong các thư mục gốc của repository.
- **Trạng thái kết luận**: **`PASS_DIRTY_BASELINE_PRESERVED`**.

---

## 5. Danh Mục Hồ Sơ Bàn Giao & Phân Định Thẩm Quyền

### 5.1. Danh mục các tệp bàn giao mới
1. [**`docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_01.md`**](file:///d:/VAB%20AI/docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_01.md): Báo cáo triển khai và kiểm chứng offline chi tiết.
2. [**`work/phase7/local-integration-offline-adapter01/step07b-corpus-query.sql`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/step07b-corpus-query.sql): Bản sao SQL addendum của Reviewer 05 (`c.ordinal AS chunk_index`, SHA256: `3f671f7037...`).
3. [**`work/phase7/local-integration-offline-adapter01/guard-and-plan-builder.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/guard-and-plan-builder.mjs): Module kiểm tra DSN, APP_URL, path containment, allowlist env, và spawn plan.
4. [**`work/phase7/local-integration-offline-adapter01/server-lifecycle.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/server-lifecycle.mjs): Module quản lý vòng đời server (IPC shutdown, ownership journal, force-kill escalation).
5. [**`work/phase7/local-integration-offline-adapter01/corpus-verifier.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/corpus-verifier.mjs): Module xác thực corpus SOP, vị từ vector thực 1536 chiều, injected now, và counts artifact Step 07.
6. [**`work/phase7/local-integration-offline-adapter01/result-and-preservation-guards.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/result-and-preservation-guards.mjs): Module phân tích Playwright JSON report, kiểm toán preservation delta, và dọn dẹp có assertion.
7. [**`work/phase7/local-integration-offline-adapter01/admin-phase7-smoke.spec.draft.ts`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/admin-phase7-smoke.spec.draft.ts): Dự thảo kịch bản Playwright smoke cho `admin@demo.local` theo Profile B.
8. [**`work/phase7/local-integration-offline-adapter01/test-offline-adapters.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/test-offline-adapters.mjs): Bộ test suite thực thi 36 ca kiểm thử độc lập.
9. [**`work/phase7/local-integration-offline-adapter01/offline-test-results.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/offline-test-results.json): Kết quả chi tiết 36/36 test cases đạt yêu cầu.
10. [**`work/phase7/local-integration-offline-adapter01/preservation-check.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/preservation-check.mjs): Script đối chiếu mã băm toàn bộ 456 tệp baseline.
11. [**`work/phase7/local-integration-offline-adapter01/preservation-check.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter01/preservation-check.json): Bằng chứng nghiệm thu bảo toàn mã nguồn và baseline dirty.

### 5.2. Điểm dừng & Khuyến nghị tiếp theo
- Nhiệm vụ triển khai adapter/guards và kiểm chứng offline cho Lượt 01 đã **hoàn thành 100% mục tiêu**.
- Toàn bộ các module đều được kiểm chứng độc lập mà không cần kết nối môi trường thực.
- Bàn giao hồ sơ cho Codex Reviewer thẩm định.
- **Quyền hạ tầng và quyền thực thi tích hợp thực tế tiếp tục được tách riêng**; chỉ tiến hành cài đặt hạ tầng hoặc chạy tích hợp khi có chỉ thị rõ ràng tiếp theo.
