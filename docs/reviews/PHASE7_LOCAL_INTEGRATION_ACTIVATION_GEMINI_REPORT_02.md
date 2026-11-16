# Phase 7 Local Integration Activation — Gemini Report 02 (Fix01: Activation Proposal 02)

**Date:** 2026-11-14  
**Author:** Gemini (Senior Integration Engineer)  
**Workspace:** `D:\VAB AI`  
**Target Revision:** `work/phase7/local-integration-activation02/`  
**Execution Policy:** `READONLY_DISCOVERY_ONLY` (Proposal Only / Zero Runtime Execution)  
**Status:** COMPLETE / READY FOR CODEX REVIEW  

---

## 1. Executive Summary

Thực hiện yêu cầu tại [`docs/reviews/PHASE7_LOCAL_INTEGRATION_ACTIVATION_GEMINI_FIX_PROMPT_01.md`](PHASE7_LOCAL_INTEGRATION_ACTIVATION_GEMINI_FIX_PROMPT_01.md) và phản hồi toàn diện [Codex Verdict 01](PHASE7_LOCAL_INTEGRATION_ACTIVATION_CODEX_VERDICT_01.md), báo cáo này đệ trình **Hồ sơ đề xuất kích hoạt hiệu chỉnh Revision 02 (Activation Proposal 02)**.

### Nguyên tắc phạm vi:
- **Không mở lại Packet 10:** Packet 09 đã được chấp nhận tại Codex Verdict 09 với EP-01/02/03 CLOSED. Toàn bộ các checkpoint OA/PFI/UI được giữ nguyên. Không chạy lại các bộ kiểm thử packet hay adapter suites.
- **Không thực thi runtime discovery:** Không tự động chạy bất kỳ lệnh discovery nào; không kết nối DB, không gọi daemon, không mở port.
- **Sửa hẹp đúng 4 findings ACT-01 đến ACT-04:** Tập trung vào hợp đồng lệnh Docker local-only, cơ chế fail-closed cho kiểm kê mạng, đồng bộ symbols/behavior với mã nguồn thực tế, và bổ sung bằng chứng kiểm toán bảo toàn có gắn timestamp lịch sử chính xác.

---

## 2. Chi tiết giải quyết 4 findings ACT-01–04

### ACT-01: Hợp đồng Docker Local-Only (P1)
- **Quy trình Resolve & Fallback:** Bổ sung 2 lệnh đầu tiên: `DISCOVERY-01-DOCKER-CLI-PATH-WHERE` (`where.exe docker`, timeout 5000ms) và `DISCOVERY-02-DOCKER-CLI-FALLBACK-INSPECT` (`powershell Test-Path 'C:\Program Files\Docker\Docker\resources\bin\docker.exe'`, timeout 5000ms).
- **Tái sử dụng Absolute Executable:** Khi Docker CLI được resolve, các lệnh tiếp theo dùng trực tiếp `{resolvedDockerExecutable}`, không gọi lại tên `docker` trôi nổi qua PATH.
- **Cố định Local IPC Endpoint:** Lệnh `DISCOVERY-04` gọi trực tiếp `--host npipe:////./pipe/docker_engine`, cố định giao tiếp IPC qua named pipe cục bộ của Windows, ngăn chặn hoàn toàn việc kế thừa remote host hoặc Docker context ngoại lai.
- **Cô lập biến môi trường:** Áp dụng `envContract` loại bỏ triệt để các biến override (`DOCKER_HOST: null`, `DOCKER_CONTEXT: null`, `DOCKER_TLS_VERIFY: null`, `DOCKER_CERT_PATH: null`), đặt `DOCKER_CONFIG` vào thư mục cô lập, tuyệt đối không đọc credentials riêng tư trong user profile.
- **Làm rõ bản chất giao tiếp:** Hồ sơ ghi nhận rõ `DISCOVERY-04` là giao tiếp IPC qua local named pipe, phân biệt với việc đọc bảng socket TCP.

### ACT-02: Không Fail-Open khi Discovery Lỗi (P1)
- **Timeout hữu hạn:** Toàn bộ 7 lệnh đều có trường `timeoutMs` hữu hạn rõ ràng (5000ms hoặc 10000ms) và precondition cụ thể.
- **Truy vấn bảng TCP có cấu trúc (`DISCOVERY-05`):** Sử dụng PowerShell `Get-NetTCPConnection -State Listen -ErrorAction Stop` bọc trong khối `try/catch`. Nếu cmdlet bị lỗi (lỗi quyền hạn, CIM service, ...), lệnh trả về `queryStatus: 'ERROR'`. Hệ thống kích hoạt `BLOCKED_TCP_QUERY_FAILED`, **tuyệt đối không ngộ nhận output rỗng là cổng rảnh**. Cổng 15432 và 3000 chỉ được xác nhận rảnh khi `queryStatus === 'SUCCESS'` và không có bản ghi listening socket tương ứng.
- **Phân định chính xác các mã lỗi Docker:** Phân biệt rõ `BLOCKED_DOCKER_PERMISSION_DENIED` (Access is denied vào pipe), `BLOCKED_LOCAL_IPC_ENDPOINT_UNAVAILABLE` (pipe không tồn tại), và `BLOCKED_LOCAL_DAEMON_INACTIVE` (daemon không phản hồi hoặc timeout).
- **Tín hiệu tham khảo (Informational Signals):** Lệnh kiểm tra registry Developer Mode (`DISCOVERY-06`) và thư mục cache Playwright (`DISCOVERY-07`) được định nghĩa rõ là tín hiệu tham khảo (informational signal only), không dùng để khẳng định quyền tạo symlink runtime hay khả năng chạy của browser binaries.
- **Xử lý dừng sớm và Output duy nhất:** Nếu dừng sớm do kích hoạt Stop Condition, các lệnh chưa chạy được đánh dấu `status: "SKIPPED"` và lưu đầy đủ vào duy nhất 01 file JSON: `work/phase7/local-integration-activation02/discovery-results.json` theo đúng schema envelope chuẩn.

### ACT-03: Đồng bộ Symbols & Behavior với mã nguồn thật (P2)
- **Đối chiếu mã thực tế:**
  - `corpus-verifier.mjs`: Sử dụng chính xác symbol `verifyCorpusReadiness({ dbQueryFn, runContext, countsArtifact })`, chấp nhận `dbQueryFn` callback.
  - `server-lifecycle.mjs`: Sử dụng chính xác `ServerLifecycleManager.startServer(runContext, options)` và `ServerLifecycleManager.stopServer(child, runId)`.
  - `server-lifecycle.mjs`: Ghi nhận `ChildOwnershipJournal` hiện đã hiện thực đầy đủ cơ chế in-memory (`isChildOwned`, `recordSpawn`, `recordExit`); điểm còn thiếu là cơ chế persistent file backing trên đĩa để phục hồi khi crash.
  - `scripts/embed-backfill.ts`: Ghi nhận script in ra stdout counts; orchestration sinh run/invocation envelope và lưu qua in-memory `artifactStore`. Điểm còn thiếu để chạy thật là disk-backed artifact store adapter để ghi ra file vật lý `{runRoot}/logs/step-07-backfill-counts.json`.
- **Điều chỉnh lộ trình Roadmap:** Đưa **Chặng 2: Chuẩn bị & Review Work-Owned Real Transport Bridge** lên trước Chặng 3 (khởi tạo tài nguyên). Bridge thực thi tiến trình, persistent journal và guarded cleanup phải được chuẩn bị và review trước khi tạo bất kỳ container hay DB synthetic nào.
- **Guarded Cleanup:** Luôn áp dụng trên mọi nhánh lỗi (`finally`), sử dụng guarded ownership/ID checks (xác minh container ID/labels `owner=vab-test-runner` và exact PID đã đăng ký trong `ChildOwnershipJournal`), không xóa mù theo tên hay kill PID chung.

### ACT-04: Provenance & Bằng chứng bảo toàn (P2)
- **Đính chính Timestamp lịch sử:** Ghi nhận chính xác timestamp của bảng kiểm kê Preflight 05 là **`2026-11-11T05:21:00Z`** (thay cho thông tin 13/11 nhầm lẫn trước đó).
- **Phân định nguồn dữ liệu:** Phân biệt rạch ròi dữ liệu lịch sử (Preflight 05) và trạng thái chưa đo hiện tại (`UNMEASURED` / `UNRESOLVED_STATICALLY`).
- **Kiểm toán bảo toàn độc lập:** Viết và thực thi công cụ kiểm toán tĩnh [`static-audit.mjs`](file:///D:/VAB%20AI/work/phase7/local-integration-activation02/static-audit.mjs) đối soát trực tiếp theo snapshot `snapshot-before.json` của Reviewer 09 (5,628 tệp). Xác nhận 100% không đổi, 252 source files nguyên vẹn, 0 đường dẫn thêm vào mã bảo vệ. Kết quả lưu tại [`preservation-audit.json`](file:///D:/VAB%20AI/work/phase7/local-integration-activation02/preservation-audit.json).

---

## 3. Danh mục tài liệu và sản phẩm bàn giao tại Activation 02

| Tài liệu / Sản phẩm | Đường dẫn tệp | Mục đích & Trạng thái |
| :--- | :--- | :--- |
| **Bản đề xuất kích hoạt 02** | [`docs/reviews/PHASE7_LOCAL_INTEGRATION_ACTIVATION_PROPOSAL_02.md`](file:///D:/VAB%20AI/docs/reviews/PHASE7_LOCAL_INTEGRATION_ACTIVATION_PROPOSAL_02.md) | Chi tiết đề xuất đã sửa toàn bộ findings ACT-01 đến ACT-04, gồm 7 lệnh kiểm kê có timeout, ma trận readiness gaps chính xác, và lộ trình an toàn. |
| **Manifest máy đọc được 02** | [`work/phase7/local-integration-activation02/next-step.json`](file:///D:/VAB%20AI/work/phase7/local-integration-activation02/next-step.json) | Cấu trúc JSON chuẩn hóa (schemaVersion 2.0.0, 7 commands có timeoutMs, `executionAuthorized: false`, `executed: false`, schema output envelope, stop conditions, criteria). |
| **Báo cáo kỹ thuật này** | [`docs/reviews/PHASE7_LOCAL_INTEGRATION_ACTIVATION_GEMINI_REPORT_02.md`](file:///D:/VAB%20AI/docs/reviews/PHASE7_LOCAL_INTEGRATION_ACTIVATION_GEMINI_REPORT_02.md) | Tổng kết các hiệu chỉnh kỹ thuật, đối soát tính nhất quán tĩnh và bằng chứng bảo toàn. |
| **Công cụ kiểm toán tĩnh** | [`work/phase7/local-integration-activation02/static-audit.mjs`](file:///D:/VAB%20AI/work/phase7/local-integration-activation02/static-audit.mjs) | Script Node độc lập kiểm tra cú pháp JSON, command count, symbol exports, timestamp và hash-check 5,628 tệp. |
| **Bằng chứng kiểm toán** | [`work/phase7/local-integration-activation02/preservation-audit.json`](file:///D:/VAB%20AI/work/phase7/local-integration-activation02/preservation-audit.json) | Dữ liệu kiểm toán bảo toàn: 5,628 tệp không đổi, 252 source files không đổi, 0 tệp thêm mới vào mã nguồn. |

---

## 4. Kiểm toán tính nhất quán tĩnh (Static Consistency Audit)

Đối chiếu chéo giữa văn bản đề xuất (`PROPOSAL_02.md`) và tệp cấu hình máy đọc được (`next-step.json`):

| Thuộc tính kiểm tra | `next-step.json` | `PROPOSAL_02.md` | Kết quả đối soát |
| :--- | :--- | :--- | :--- |
| **Step ID** | `STEP-00-READONLY-INFRASTRUCTURE-DISCOVERY` | `STEP-00-READONLY-INFRASTRUCTURE-DISCOVERY` | **KHỚP 100%** |
| **Execution Policy** | `READONLY_DISCOVERY_ONLY` | `READONLY_DISCOVERY_ONLY` | **KHỚP 100%** |
| **Cờ thực thi** | `executionAuthorized: false`, `executed: false` | `executionAuthorized: false`, `executed: false` | **KHỚP 100%** |
| **Số lượng lệnh kiểm kê** | 7 lệnh (`commandCount: 7`, `commands.length: 7`) | Đúng 7 lệnh tương ứng | **KHỚP 100%** |
| **Timeout hữu hạn** | Tất cả 7 lệnh đều có `timeoutMs` (5000ms hoặc 10000ms) | Cả 7 lệnh đều ghi rõ timeout tương ứng | **KHỚP 100%** |
| **Docker IPC Endpoint** | `--host npipe:////./pipe/docker_engine` | `--host npipe:////./pipe/docker_engine` | **KHỚP 100%** |
| **Truy vấn bảng TCP** | `Get-NetTCPConnection` có `try/catch` & `-ErrorAction Stop` | Đúng script PowerShell có cấu trúc fail-closed | **KHỚP 100%** |
| **Output duy nhất** | `work/phase7/local-integration-activation02/discovery-results.json` | `work/phase7/local-integration-activation02/discovery-results.json` | **KHỚP 100%** |
| **Điều kiện dừng (Stop Conditions)** | 7 điều kiện cụ thể (kèm permission denied, IPC unavailable, TCP query failed) | Đúng 7 điều kiện tương ứng | **KHỚP 100%** |
| **Tiêu chí đánh giá** | PASS, BLOCKED, FAIL | PASS, BLOCKED, FAIL | **KHỚP 100%** |
| **Nghĩa vụ dọn dẹp** | `required: false` (read-only discovery, zero rollback) | `required: false` (zero rollback) | **KHỚP 100%** |
| **Timestamp lịch sử** | `2026-11-11T05:21:00Z` | `2026-11-11T05:21:00Z` | **KHỚP 100%** |

---

## 5. Xác nhận bảo toàn (Preservation Audit)

Chạy thực tế công cụ `static-audit.mjs` cho kết quả:
```text
=== Static Audit & Preservation Passed Successfully! ===
Protected files checked: 5628 (changed: 0)
Source files checked: 252 (added: 0)
Overall preservation: CLEAN
```
- **Tập bảo toàn kiểm tra:** 5,628 tệp từ snapshot Reviewer 09 (`work/phase7/local-integration-execution-packet-codex-review09/snapshot-before.json`).
- **Mã nguồn trong `src/`:** 252/252 tệp giữ nguyên SHA-256 byte-for-byte.
- **Thư mục mã nguồn được bảo vệ (`src/`, `scripts/`, `e2e/`, `drizzle/`):** 0 tệp thêm mới.
- **Các bằng chứng và gói trước đó:** Giữ nguyên vẹn toàn bộ packet01..09, reviewer01..09, activation01, và reviewer-activation01.

---

## 6. Bàn giao cho Codex Reviewer

Hồ sơ đề xuất kích hoạt Revision 02 đã hoàn thiện đầy đủ, khắc phục triệt để các phát hiện ACT-01 đến ACT-04. Xin bàn giao toàn bộ hồ sơ cho **Codex Reviewer** thẩm định; không tự thực thi bước đầu và không yêu cầu người dùng duyệt quyền trong phiên làm việc này.
