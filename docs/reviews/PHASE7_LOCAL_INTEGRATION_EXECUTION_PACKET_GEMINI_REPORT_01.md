# Báo cáo Kỹ thuật Gemini — Local Integration Execution Packet / Lượt 01 (Dry-Run Only)

**Thời điểm:** 12/11/2026, Asia/Saigon  
**Không gian làm việc:** `D:\VAB AI` (Windows, PowerShell, Node.js v24.15.0)  
**Thư mục gói thực thi (Work-owned):** `work/phase7/local-integration-execution-packet01/`  
**Cơ sở kế thừa chuẩn:**
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_05.md` (Plan 05)
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_CODEX_VERDICT_06.md` (Verdict 06 — OA-01..05 CLOSED)
- `work/phase7/local-integration-offline-adapter-codex-review06/reviewer-candidate/` (Candidate modules được chấp nhận)
- `work/phase7/local-integration-preflight-codex-review05/step07b-corpus-query.sql` (Addendum query hợp lệ)

---

## 1. Tóm tắt điều hành & Cam kết ranh giới an toàn (Safety Commitments)

Thực hiện theo chỉ đạo tại **Prompt Gemini — Local Integration Execution Packet / Lượt01, dry-run only**, lượt này đã hoàn thành việc đóng gói các module đã được Codex kiểm chứng và chấp thuận thành một **Execution Packet độc lập, work-owned** với hợp đồng mặc định **chỉ chạy dry-run**:

1. **Kế thừa 100% Reviewer Candidate từ Review 06:**
   - Toàn bộ các tệp adapter, guards, draft spec, SQL addendum và fixtures được sao chép nguyên vẹn byte-for-byte từ thư mục `reviewer-candidate/` của Reviewer 06.
   - Khẳng định tính tương thích tuyệt đối: module `guard-and-plan-builder.mjs` giải quyết đường dẫn draft admin spec tương ứng ngay tại vị trí work-owned hiện tại thông qua `import.meta.dirname`, loại bỏ hoàn toàn nguy cơ phụ thuộc đường dẫn ngoại lai.
2. **Execution Packet Manifest & 13 Bước Chi tiết:**
   - Xây dựng tệp định nghĩa đầy đủ [`execution-manifest.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/execution-manifest.json) bao phủ 13 bước (01–12 cộng 07B) bám sát Plan 05 và Verdict 05 SQL addendum.
   - **Tất cả 13 bước đều ở trạng thái `executed: false`** và cờ tổng thể `allStepsExecuted: false`.
   - Ghi nhận chính thức: Trạng thái Canonical R08 là `NOT_VERIFIED_NOT_READY`; các lệnh stock Playwright commands (`npx playwright test e2e/chat.spec.ts:2`) không được xem là giải pháp thay thế đã kiểm chứng cho canonical R08.
   - Bản draft admin spec (`admin-phase7-smoke.spec.draft.ts`) giữ nguyên trạng thái `PROPOSED`.
3. **Entrypoint `--dry-run` & Khóa Thực thi Tuyệt đối:**
   - Entrypoint [`entrypoint.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/entrypoint.mjs) mặc định thực hiện `--dry-run`: kiểm tra toàn vẹn gói mã, kiểm tra checksum của query addendum, xác thực schema manifest, và tạo ra [`execution-plan.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/execution-plan.json) với mã thoát `0`.
   - **Từ chối thực thi thật (Execution Refusal):** Mọi tham số thực thi trực tiếp (`--run`, `--execute`, `--live`, `--apply`) đều bị từ chối ngay lập tức với mã thoát `1` và lỗi chuẩn hóa `EXECUTION_NOT_AUTHORIZED_DRY_RUN_ONLY`.
4. **Offline Fake-Transport Composition (9 Stages Simulation):**
   - Hoàn thành bộ mô phỏng luồng tổng hợp offline [`fake-composition.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/fake-composition.mjs) chứng minh tính kết dính và thông suốt của 13 bước mà không cần gọi bất kỳ transport/child process hay hạ tầng thật nào.
   - Xác nhận cơ chế phân công trách nhiệm: Runner wrapper chịu trách nhiệm tạo phong bì đếm [`step-07-backfill-counts.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/fixtures/step-07-backfill-counts.sample.json) từ kết quả Step 07 để Step 07B đọc và xác thực qua 17 vị từ nghiêm ngặt.
   - Chứng minh cơ chế ngắt dòng (fail-fast halting) khi bước phụ thuộc thất bại và quy trình dọn dẹp an toàn qua lifecycle guards với zero residuals.
5. **Bảo tồn Tuyệt đối Cây làm việc Dirty:**
   - 252/252 tệp `src/` nguyên vẹn 100% (0 changed, 0 added, 0 deleted).
   - 714/714 tệp trong baseline snapshot của Reviewer 06 được bảo toàn byte-for-byte SHA-256.
   - Không thêm bất kỳ tệp nào vào các đường dẫn được bảo vệ (`src/`, `scripts/`, `e2e/`, `drizzle/`, config).

### Cam kết ranh giới an toàn nghiêm ngặt (Strict Boundaries):
- **Cổng 5432 tuyệt đối nằm ngoài phạm vi (OUT_OF_SCOPE):** Mã nguồn adapter/guards chủ động từ chối kết nối tới cổng 5432 fail-closed.
- **Cổng 15432 là mục tiêu giả lập phân định (Synthetic Target):** Chỉ được quy định trên cấu hình loopback `127.0.0.1:15432` cho môi trường kiểm thử tương lai, tuyệt đối chưa được mở hay kết nối ở lượt này.
- **Zero Live Calls:** Tuyệt đối không chạy lệnh Docker (daemon/container), không khởi động server Next.js, không spawn trình duyệt Playwright, không gọi API AI ngoại vi.

---

## 2. Kế thừa Module từ Reviewer Candidate (Provenance & Integrity)

Toàn bộ các thành phần lõi được kế thừa trực tiếp từ `work/phase7/local-integration-offline-adapter-codex-review06/reviewer-candidate/` mà không bị biến đổi bất kỳ byte nào. Bảng kiểm kê mã băm SHA-256 và nguồn gốc:

| Tệp tin | SHA-256 Checksum | Kích thước | Nguồn gốc (Provenance) | Trạng thái kiểm chứng |
| :--- | :--- | :--- | :--- | :--- |
| `admin-phase7-smoke.spec.draft.ts` | `8C29077DDFE0FDA30167824E80FBC2E3DCC07C0ADF940E33EC93CE6C09127FD0` | 2,706 B | Reviewer Candidate 06 | PROPOSED (chưa thực thi) |
| `corpus-verifier.mjs` | `8B16E4A3DCDB7C7FBC56F2A00DB8A5601227302D4D5D73C6C1C61C916591351D` | 14,091 B | Reviewer Candidate 06 | ACCEPTED (17 predicates) |
| `guard-and-plan-builder.mjs` | `D50FC627845D602D0F28DE3F489F5933B2F8AF4F6453F2DCC2423CEAFB71E4B5` | 21,415 B | Reviewer Candidate 06 | ACCEPTED (OA-01 resolved) |
| `result-and-preservation-guards.mjs` | `EB2AD4296212B571F485B816EC4EC2BBE7A9195223B2EA2FAEA09C47F6D55902` | 16,545 B | Reviewer Candidate 06 | ACCEPTED (OA-04/05 resolved) |
| `server-lifecycle.mjs` | `4C333FD66C52C10CEE252C8FD17029C917C29EBCCF36262C5B88C652D605ED5E` | 12,318 B | Reviewer Candidate 06 | ACCEPTED (OA-02 resolved) |
| `step07b-corpus-query.sql` | `3F671F7037FCF323E619987F371AA19AECDD4269399D9CF3CE470128B2591F6D` | 1,032 B | Reviewer Candidate 06 | ACCEPTED (Addendum SQL) |

### Kết quả Tái thẩm tra Độc lập (`candidate-recheck.mjs`):
Chạy bộ kiểm tra `candidate-recheck.mjs` trong môi trường packet mới đạt kết quả **8/8 passed (100%)**:
- Chấp nhận bản draft admin spec được chỉ định chính xác tại thư mục làm việc hiện tại (`work/phase7/local-integration-execution-packet01/admin-phase7-smoke.spec.draft.ts`).
- Từ chối fail-closed khi bản draft cùng tên nằm ngoài thư mục sở hữu của packet (foreign draft path).
- Trạng thái của Step 10 luôn bảo đảm cờ `status: "PROPOSED"`.
- Từ chối toàn bộ spec ngoại lai (chat spec, visual spec) trên Step 10.
- Step 11 bắt buộc đúng cặp target `auth.spec.ts:15` và `documents.spec.ts:78` mà không làm rã chuỗi ký tự.
- Xác nhận toàn bộ 6 tệp mã nguồn trùng khớp 100% SHA-256 với candidate của Reviewer 06.

---

## 3. Execution Packet Manifest & 13 Bước Chi tiết (Plan 05)

Tệp [`execution-manifest.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/execution-manifest.json) chứa cấu trúc định nghĩa chặt chẽ cho toàn bộ 13 bước trong kịch bản tích hợp cục bộ:

```json
{
  "packetId": "p7-local-integration-execution-packet01",
  "policy": "WORK_OWNED_DRY_RUN_DEFAULT_STRICT_INVARIANTS",
  "allStepsExecuted": false,
  "canonicalR08Status": "NOT_VERIFIED_NOT_READY",
  "databaseIsolation": {
    "port5432Status": "OUT_OF_SCOPE_FORBIDDEN",
    "syntheticTargetPort": 15432,
    "syntheticDsnTemplate": "postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic"
  }
}
```

### Bảng Kê 13 Bước Thực thi (Plan 05 Reference):

| Step ID | Tên Bước & Mục đích | Dependencies | Đầu vào / Lệnh dự kiến | Đầu ra mong đợi (Outputs) | Timeout | Executed |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **STEP-01** | Port 15432 probe & Clean Precondition | Không có | TCP probe `127.0.0.1:15432` (cổng phải đóng) | Pre-condition audit log | 5,000 ms | `false` |
| **STEP-02** | Ephemeral DB Container Launch | STEP-01 | `docker run -d --name vab-pg-synth-p7 ... -p 15432:5432` | Container ID ghi vào Journal | 30,000 ms | `false` |
| **STEP-03** | Synthetic DB Readiness Probe | STEP-02 | TCP/Postgres ping loop `127.0.0.1:15432` | DB Connection Established | 30,000 ms | `false` |
| **STEP-04** | Drizzle Migrations Application | STEP-03 | `npx drizzle-kit migrate` (với DATABASE_URL port 15432) | Migration logs & tables created | 60,000 ms | `false` |
| **STEP-05** | Baseline Seed Execution | STEP-04 | `node --loader ts-node/esm scripts/seed.ts` (wrapper) | Seeded admin/user rows | 60,000 ms | `false` |
| **STEP-06** | MinIO/Object Storage Verification | STEP-05 | Object storage bucket probe (local path) | Bucket readiness log | 15,000 ms | `false` |
| **STEP-07** | Embed Backfill Execution | STEP-06 | `node --loader ts-node/esm scripts/embed-backfill.ts` | Process stdout/stderr | 120,000 ms | `false` |
| **STEP-07B**| Corpus Readiness Gate & Counts Verification | STEP-07 | SQL Addendum + `step-07-backfill-counts.json` envelope | `corpus-verification-report.json` | 30,000 ms | `false` |
| **STEP-08** | Next.js Server Start under Lifecycle Guard | STEP-07B | `server-lifecycle.mjs` spawn `next start -p 3000` | Server PID, port, ready log | 60,000 ms | `false` |
| **STEP-09** | Stock Journey 1 Run (Chat Smoke) | STEP-08 | `guard-and-plan-builder.mjs` (`e2e/chat.spec.ts:2`) | `playwright-report-step09.json` | 60,000 ms | `false` |
| **STEP-10** | Proposed Admin Overview Spec | STEP-08 | `guard-and-plan-builder.mjs` (admin draft spec) | `playwright-report-step10.json` | 60,000 ms | `false` |
| **STEP-11** | Regression Multi-Journey Run | STEP-08 | `guard-and-plan-builder.mjs` (`auth` & `documents`) | `playwright-report-step11.json` | 120,000 ms | `false` |
| **STEP-12** | Guarded Teardown & Residual Verification | STEP-08..11 | `result-and-preservation-guards.mjs` (stop server/DB) | `teardown-audit.json`, zero leak | 30,000 ms | `false` |

### Khẳng định R08 Canonical Status & Admin Spec Status:
- **Canonical R08 Status:** Ghi nhận minh bạch là `NOT_VERIFIED_NOT_READY`. Việc thực thi stock Playwright journey (`e2e/chat.spec.ts:2`) là một smoke check độc lập và không thể thay thế cho bản kiểm chứng chính thức R08 vốn đòi hỏi cơ chế authentication/session mở rộng.
- **Admin Overview Spec:** Được phân loại là `PROPOSED`. Kế hoạch chạy step 10 mang tính chất đề xuất, được cách ly và quản lý bởi cờ trạng thái `status: "PROPOSED"` trong `guard-and-plan-builder.mjs`.

---

## 4. Entrypoint `--dry-run` & Cơ chế Khóa Thực thi

Tệp [`entrypoint.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/entrypoint.mjs) đóng vai trò là giao diện điều khiển duy nhất của gói thực thi:

### Hành vi `--dry-run` Mặc định:
Khi được kích hoạt mà không truyền tham số hoặc truyền cờ `--dry-run`:
```powershell
node work\phase7\local-integration-execution-packet01\entrypoint.mjs --dry-run
```
- Xác thực tính toàn vẹn của manifest: kiểm tra sự hiện diện của 13 bước, cấu trúc database isolation, và cấu hình AppRoot recipe.
- Kiểm tra sự tồn tại và tính hợp lệ của query addendum `step07b-corpus-query.sql` (đối chiếu mã băm `3F671F7037FCF323E619987F371AA19AECDD4269399D9CF3CE470128B2591F6D`).
- Kiểm tra tính nhất quán của đường dẫn draft admin spec.
- Xuất tệp [`execution-plan.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/execution-plan.json) với toàn bộ thông số kế hoạch chi tiết, đánh dấu `allStepsExecuted: false` và thoát an toàn với mã `0`.
- **Tuyệt đối không gọi bất kỳ lệnh hệ thống, socket, docker, hay child process nào.**

### Cơ chế Khóa Thực thi Thật (Execution Refusal):
Nếu có bất kỳ tham số nào yêu cầu kích hoạt chạy trực tiếp (`--run`, `--execute`, `--live`, `--apply`):
```powershell
node work\phase7\local-integration-execution-packet01\entrypoint.mjs --run
```
- Entrypoint lập tức nhận diện cờ bị cấm và kích hoạt quy trình ngắt khẩn cấp.
- In thông điệp lỗi tiêu chuẩn:
  ```text
  [EXECUTION_REFUSED] Execution flags (--run, --execute, --live, --apply) are strictly rejected.
  This packet is work-owned and operates in DRY-RUN mode only.
  Live integration execution requires explicit authorization and dedicated infrastructure sign-off.
  ```
- Trả về mã lỗi: `EXECUTION_NOT_AUTHORIZED_DRY_RUN_ONLY` với **mã thoát (exit code) = 1**.
- Không có bất kỳ kết nối hay tệp ngoài phạm vi nào bị tác động.

---

## 5. Offline Fake-Transport Composition (9 Stages Simulation)

Để chứng minh toàn bộ 13 bước kết nối chặt chẽ và tuân thủ các quy tắc guards đã thiết lập, tệp [`fake-composition.mjs`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/fake-composition.mjs) đã được thiết kế và thực thi thành công 9/9 giai đoạn mô phỏng tổng hợp (kết quả lưu tại [`fake-composition-audit.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/fake-composition-audit.json)):

```mermaid
flowchart TD
    S1["Stage 1: Context & Invariants Gate\n(Port 5432 Blocked, 15432 Approved)"] --> S2["Stage 2: Guard & Plan Generation\n(Step 09 node cli, Step 10 PROPOSED, Step 11 dual)"]
    S2 --> S3["Stage 3: Runner Wrapper Step 07 Counts\n(Generates envelope: ready, skipped, failed:0)"]
    S3 --> S4["Stage 4: Corpus Readiness Gate\n(17 Predicates + SQL Addendum Verification)"]
    S4 --> S5["Stage 5: Server Lifecycle Management\n(Spawn, Port Bind, Journal Registration)"]
    S5 --> S6["Stage 6: Journey Result Parsing\n(Playwright JSON exact stats)"]
    S6 --> S7["Stage 7: Dependency Failure Halting\n(Defective Corpus / Server aborts downstream)"]
    S7 --> S8["Stage 8: Guarded Teardown\n(Server stop, DB assertion, zero residual leak)"]
    S8 --> S9["Stage 9: Preservation Delta Verification\n(Zero source delta, 714 baseline intact)"]
```

### Điểm mấu chốt được làm rõ:
1. **Trách nhiệm phát hành phong bì số đếm (Counts Envelope Ownership):**
   - Script gốc `scripts/embed-backfill.ts` thực hiện logic backfill nhưng không tự động phát hành cấu trúc JSON định dạng `{ ready, skipped, failed: 0, runId, stepId, invocationId, createdAt }` mà Step 07B yêu cầu.
   - **Runner wrapper được xác định chính thức là đơn vị chịu trách nhiệm tạo phong bì đếm** này từ kết quả thực thi của Step 07 và lưu tại `{runRoot}/logs/step-07-backfill-counts.json`.
   - Hàm `validateStep07CountsArtifact` của Step 07B sau đó đọc tệp này để đối chiếu với kết quả truy vấn SQL addendum.
2. **Cơ chế ngắt dòng khi lỗi phụ thuộc (Dependency Failure Halting):**
   - Khi Step 07B gặp lỗi (ví dụ corpus readiness = false do sai embedding dimension), runner wrapper lập tức dừng toàn bộ các bước tiếp theo (Step 08..11 không được khởi chạy) và chuyển thẳng tới Step 12 để thực hiện guarded cleanup an toàn.
   - Khi server lifecycle gặp lỗi khởi động (early crash hoặc deadline timeout), runner dừng các bước test ngay lập tức và tiến hành giải phóng tài nguyên.
3. **Quy trình dọn dẹp theo phân kỳ (Phase-based Cleanup):**
   - `executeGuardedCleanup` yêu cầu sự hiện diện của journal hợp lệ của phiên hiện tại.
   - Ở phân kỳ pre-container, hàm ghi nhận `containerStopped: "NOT_APPLICABLE"` và `containerRemoved: "NOT_APPLICABLE"` và gọi DB assertion.
   - Ở phân kỳ active container, hàm yêu cầu containerId hợp lệ và xác thực container thuộc quyền sở hữu của runId hiện tại trước khi thực hiện dọn dẹp.

---

## 6. Entrypoint Mapping & Recipe Boundaries

### Bảng Đối chiếu Phân định Entrypoints:

| Entrypoint / Script | Loại hình | Cơ chế truy cập | Ghi chú & Ranh giới |
| :--- | :--- | :--- | :--- |
| `scripts/seed.ts` | Script gốc (Root) | Read-only | Được gọi thông qua wrapper với env `DATABASE_URL` cổng 15432; không chỉnh sửa tệp gốc. |
| `scripts/embed-backfill.ts` | Script gốc (Root) | Read-only | Được gọi thông qua wrapper; stdout/stderr được wrapper thu thập để tạo counts envelope. |
| `scripts/presidio/guard.py` | Script gốc (Root) | Read-only | Dịch vụ kiểm tra PII phụ trợ; không chỉnh sửa tệp gốc. |
| `entrypoint.mjs` | Wrapper (Work-owned) | Thực thi chính | Điểm vào chính của packet, mặc định `--dry-run`, từ chối cờ thực thi. |
| `guard-and-plan-builder.mjs` | Wrapper (Work-owned) | Thực thi module | Xây dựng options và spawn arguments an toàn cho Playwright. |
| `server-lifecycle.mjs` | Wrapper (Work-owned) | Thực thi module | Quản lý tiến trình server Next.js với deadline độc lập và state machine. |
| `corpus-verifier.mjs` | Wrapper (Work-owned) | Thực thi module | Xác thực 17 vị từ corpus với SQL addendum query và đồng hồ chuẩn hóa. |
| `result-and-preservation-guards.mjs` | Wrapper (Work-owned) | Thực thi module | Phân tích JSON report Playwright và thực hiện cleanup có bảo vệ. |
| `admin-phase7-smoke.spec.draft.ts` | Proposed Draft Spec | Không thực thi | Bản nháp admin smoke spec; giữ nguyên trạng thái `PROPOSED`. |
| `e2e/chat.spec.ts:2` | Stock Spec (Root) | Read-only (Tương lai) | Smoke journey cho Step 09; không thay thế canonical R08. |
| `e2e/auth.spec.ts:15`, `e2e/documents.spec.ts:78` | Stock Specs (Root) | Read-only (Tương lai) | Bộ đôi journey hồi quy cho Step 11; được chỉ định chính xác không rã chuỗi. |

### AppRoot Recipe trên Hồ sơ (Manifest Documentation):
Công thức cấu hình cách ly không gian ứng dụng (`appRoot`) được ghi nhận chi tiết trong manifest để đảm bảo tính bất biến của mã nguồn gốc:
1. **Các tệp cấu hình được sao chép vào `{appRoot}` (Run-owned copies):**
   - `tsconfig.json`
   - `package.json`
   - `next.config.ts`
   *(Nhằm ngăn chặn Next.js tự ý sửa đổi cấu hình gốc của repository)*.
2. **Các liên kết Junction trỏ về repository gốc (Read-only bindings):**
   - `{appRoot}/src` -> `{repoRoot}/src`
   - `{appRoot}/public` -> `{repoRoot}/public`
   - `{appRoot}/node_modules` -> `{repoRoot}/node_modules`
   - `{appRoot}/scripts` -> `{repoRoot}/scripts`
3. **Ranh giới ghi thuộc sở hữu của phiên chạy (Run-owned mutable boundaries):**
   - `{appRoot}/next-env.d.ts` (Next.js generated types)
   - `{appRoot}/.next` (Next.js build/cache directory)
   - `{storageRoot}` (Local object storage)
   - `{logsDir}` (Execution and lifecycle logs)
   - `{reportsDir}` (Test outputs and audit summaries)
4. **Loại trừ tuyệt đối (Exclusions):**
   - Mọi tệp biến môi trường `.env*` trong repo gốc đều bị loại trừ khỏi `{appRoot}`.
   - Thư mục `.git` bị loại trừ hoàn toàn.
5. **Ghi chú bảo mật Junction trên Windows:**
   - Được phân loại chính thức là `PROPOSED_NOT_IMPLEMENTED`. Trong môi trường Windows, việc thực thi Junction enforcement cần sự kiểm tra quyền NTFS đặc thù và được bảo lưu cho các bước tích hợp sau.

---

## 7. Bằng chứng Kiểm chuẩn Tác giả (Author Evidence)

Tất cả các bằng chứng kỹ thuật đã được chạy và kiểm chứng trực tiếp bằng Node.js v24.15.0 trên môi trường PowerShell tại `D:\VAB AI`:

### 1. Tái thẩm tra Reviewer Candidate (`candidate-recheck.mjs`):
- **Kết quả:** **8/8 cases passed (100%)**.
- **Exit code:** `0`.
- Chi tiết: Xác nhận 100% các hợp đồng về draft path resolution, exact target matching, chat spec rejection, visual rejection và SHA-256 equivalence.

### 2. Kiểm tra Entrypoint `--dry-run`:
- **Lệnh:** `node work\phase7\local-integration-execution-packet01\entrypoint.mjs --dry-run`
- **Kết quả:** **Exit code 0**, xuất bản kế hoạch chi tiết [`execution-plan.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/execution-plan.json) bao phủ 13 bước với `allStepsExecuted: false`. Không phát sinh child process hay kết nối mạng.

### 3. Kiểm tra Khóa Thực thi (Execution Refusal):
- **Lệnh:** `node work\phase7\local-integration-execution-packet01\entrypoint.mjs --run`
- **Kết quả:** **Exit code 1**, từ chối an toàn với mã lỗi `EXECUTION_NOT_AUTHORIZED_DRY_RUN_ONLY`.

### 4. Kiểm tra Mô phỏng Tổng hợp Offline (`fake-composition.mjs`):
- **Kết quả:** **9/9 stages passed (100%)**.
- **Exit code:** `0`.
- Lưu trữ bằng chứng tại [`fake-composition-audit.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/fake-composition-audit.json).

### 5. Bộ Kiểm chuẩn Packet Tác giả (`test-packet.mjs`):
- Bao phủ 30 chỉ tiêu kiểm tra cấu trúc manifest, schema, tính toàn vẹn candidate, và các ranh giới an toàn.
- **Kết quả:** **30/30 passed (100%)**.
- **Exit code:** `0`.
- Lưu trữ bằng chứng tại [`test-results.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/test-results.json).

### 6. Bộ Kiểm chuẩn Adapter Toàn diện Kế thừa (`test-offline-adapters.mjs`):
- Chạy toàn bộ 57 bài kiểm tra thuộc 5 nhóm OA-01..OA-05.
- **Kết quả:** **57/57 passed (100%)**.
- **Exit code:** `0`.

### 7. Kiểm chứng Âm bản / Đột biến trên Main Suite (`test-negative-mutation.mjs`):
- **Control Suite Run (Mã chuẩn):** **57/57 passed, exit code 0**.
  - Lưu trữ tại: [`author-control/run-meta.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/author-control/run-meta.json).
- **Defective Suite Run (Bản sao bị làm lỗi - vô hiệu hóa provider check):** **56/57 passed, 1 failed, exit code 1**.
  - Lưu trữ tại: [`author-negative/run-meta.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/author-negative/run-meta.json).

### 8. Kiểm tra Bảo toàn Tuyệt đối Cây làm việc (`preservation-check.mjs`):
- Đối chiếu với snapshot bảo vệ 714 tệp từ Reviewer 06 và 252 tệp `src/`:
  - **Source files count (`src/`)**: 252 tệp (0 modified, 0 added, 0 deleted).
  - **Protected baseline files**: 714 tệp (0 modified, 0 deleted).
  - **Protected paths added (`src`, `scripts`, `e2e`, `drizzle`, config)**: 0 tệp.
  - **Previous reviews snapshots (preflight 01..05, offline 01..06)**: 100% clean.
  - Lưu trữ bằng chứng tại [`preservation-audit.json`](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet01/preservation-audit.json).

---

## 8. Phạm vi Bước Tiếp theo Cần Reviewer Phê duyệt & Kế hoạch Rollback

Việc kích hoạt hạ tầng thực tế tuyệt đối chưa được phép tiến hành ở lượt này. Sau khi Codex Reviewer xem xét và phê duyệt Execution Packet Lượt 01, các bước tiếp theo sẽ được triển khai theo đúng trình tự phân cấp:

### Trình tự Thực thi Hạ tầng Tương lai (Khi được phê duyệt):
1. **Kiểm tra trạng thái rỗi cổng 15432 (Step 01):** Probe TCP bảo đảm không có tiến trình nào chiếm dụng cổng loopback 15432.
2. **Khởi chạy Docker Container Synthetic (Step 02):** Khởi tạo container PostgreSQL độc lập với cờ `--rm` trên cổng 15432 (tuyệt đối không dùng cổng 5432) và đăng ký containerId vào journal.
3. **Chờ DB sẵn sàng (Step 03):** Chạy vòng lặp kiểm tra kết nối với deadline tối đa 30s.
4. **Áp dụng Migration Drizzle (Step 04):** Thực thi schema migration vào database synthetic.
5. **Thực thi Seed & Embed Backfill (Step 05, 07):** Chạy các script chuẩn bị dữ liệu thông qua wrapper; runner wrapper tạo tệp đếm `step-07-backfill-counts.json`.
6. **Xác thực Corpus Gate (Step 07B):** Chạy `corpus-verifier.mjs` với SQL addendum query; ngắt ngay nếu không đạt 17 vị từ.
7. **Khởi động Server Next.js (Step 08):** Tạo không gian `appRoot` theo recipe, spawn tiến trình server trên cổng rỗi với giám sát deadline của `server-lifecycle.mjs`.
8. **Chạy các Journeys Playwright (Step 09, 10, 11):** Thực thi lần lượt Chat Smoke, Proposed Admin Smoke, và Multi-Journey Regression dưới sự giám sát của `guard-and-plan-builder.mjs`.
9. **Guarded Teardown (Step 12):** Thu dọn tiến trình server, dừng và xóa container synthetic, xác nhận zero residual.

### Kế hoạch Rollback Cục bộ:
- Mọi dữ liệu và tệp ghi trong quá trình thực thi đều nằm gọn trong thư mục `{repoRoot}/work/phase7/runs/{runId}/`.
- Nếu có bất kỳ sự cố nào xảy ra, việc rollback chỉ đơn giản bao gồm:
  1. Hủy tiến trình server Next.js nếu đang chạy qua PID lưu trong journal.
  2. Dừng và xóa container Docker synthetic trên cổng 15432 qua container ID trong journal.
  3. Xóa thư mục phiên chạy `work/phase7/runs/{runId}/`.
- **Tuyệt đối không có bất kỳ ảnh hưởng nào tới database sản phẩm, mã nguồn chính, hay cây làm việc git.**
