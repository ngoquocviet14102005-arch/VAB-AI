# Phase 7 Local Integration Activation — Proposal 01 (Pre-Activation Discovery & Readiness Mapping)

**Date:** 2026-11-14  
**Author:** Gemini (Senior Integration Engineer)  
**Workspace:** `D:\VAB AI`  
**Target Proposal:** `work/phase7/local-integration-activation01/`  
**Execution Policy:** `READONLY_DISCOVERY_ONLY` (Proposal Only / Zero Live Mutations)  
**Status:** PROPOSED / READY FOR CODEX REVIEW  

---

## 1. Bối cảnh & Điểm xuất phát

Theo [Codex Verdict 09](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_09.md), **Execution Packet 09 đã được chấp nhận hoàn toàn trong phạm vi kiểm chứng ngoại tuyến (offline)**:
- **EP-01 CLOSED:** Hợp đồng `EXPECTED_STEP_BINDING_TYPES` 13 bước (11 CLI, 2 function) đã được thẩm định chặt chẽ, 23 probes độc lập đều chặn đúng các lỗi binding/metadata.
- **EP-02 CLOSED:** Đồng nhất nguồn đơn báo cáo Playwright (`built.jsonReportFile === outputs[0]`) và draft spec consumer identity được duy trì.
- **EP-03 CLOSED:** Quy chuẩn hoàn thành tiến trình (`COMMON_PROCESS_REQUIRED_FIELDS`), tách biệt counts Step 07, và dọn dẹp bảo đảm trong khối `finally` đã được kiểm chứng qua 118 ca kiểm thử giả lập.
- **Candidate Modules & Bảo toàn:** 6 candidate files khớp 100% byte-for-byte với `reviewer-candidate06` (SQL SHA-256: `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`), 252 source files và 5,628 baseline files được bảo toàn nguyên vẹn.

Tuy nhiên, kiểm chứng offline **chưa chứng minh tương tác hạ tầng thật hay phân lập runtime**. Các cờ trạng thái tiếp tục giữ nguyên:
- `canonicalR08Status`: **`NOT_VERIFIED_NOT_READY`**
- `allStepsExecuted`: **`false`**
- Bot có DB thật và các hành trình khói Playwright thật: **`NOT RUN`**
- Công thức phân lập AppRoot (`appRoot recipe`): **`PROPOSED_NOT_IMPLEMENTED`**
- Quản trị hệ thống (sysadmin): **`DEFERRED`**

Mục tiêu của đề xuất này là **chuẩn bị bước chạy thật nhỏ nhất tiếp theo** để chuyển tiếp an toàn từ offline packet sang kích hoạt thực tế, tuyệt đối không chạy tắt và không gộp quyền.

---

## 2. Đối chiếu đường đi từ Packet09 đến thực thi thật (Readiness Gaps Matrix)

Để chuyển từ Packet 09 (mô phỏng offline với fake transports và dry-run command data) sang thực thi thật trên máy cục bộ, cần đối chiếu 9 thành phần kiến trúc cốt lõi:

| Thành phần | File / Export hiện có | Mức hiện thực | Điều kiện còn thiếu để chạy thật | Delta hẹp cần làm |
| :--- | :--- | :--- | :--- | :--- |
| **1. Process Transport** | `orchestration.mjs` (`orchestrateIntegrationFlow`), `entrypoint.mjs` (`generateExecutionPlan`) | `IMPLEMENTED_NOT_RUNTIME_VERIFIED` (ở cấp sinh plan); `PROPOSED_NOT_IMPLEMENTED` (ở cấp bridge thực thi tiến trình con thật) | `orchestrateIntegrationFlow` hiện dùng fake transports do caller tiêm vào. Chưa có module thực thi `child_process.spawn` thật bọc timeout, stdio pipe, và chuẩn hóa kết quả thành envelope. | Viết một work-owned process bridge (ví dụ: `real-process-transport.mjs`) gọi lệnh với `shell: false`, bọc timeout, trích xuất exitCode/signal/timedOut/stdout/stderr thành envelope. |
| **2. Completion Envelope & Provenance** | `orchestration.mjs` (`validateProcessCompletion`, `COMMON_PROCESS_REQUIRED_FIELDS`) | `OFFLINE_VERIFIED` | Đã kiểm chứng offline 100% với 118 ca kiểm thử; chỉ cần nguồn dữ liệu thật từ process transport thật. | Không cần sửa logic validation; chỉ cấp nguồn dữ liệu từ real process bridge. |
| **3. Step 07 Counts Producer** | `scripts/embed-backfill.ts`, `orchestration.mjs` (`extractStep07Counts`) | `OFFLINE_VERIFIED` (parser/validator); `IMPLEMENTED_NOT_RUNTIME_VERIFIED` (script chạy thật) | Database synthetic thật (`127.0.0.1:15432`) phải đang chạy để `embed-backfill.ts --fake` kết nối thật và xuất stdout JSON counts. | Cần DB synthetic sẵn sàng; mã parser đã hoàn thiện. |
| **4. SQL / Corpus Transport** | `step07b-corpus-query.sql`, `corpus-verifier.mjs` (`verifyPostBackfillCorpusVector`) | `OFFLINE_VERIFIED` (vị từ 17 tiêu chí); `PROPOSED_NOT_IMPLEMENTED` (kết nối DB client thật) | `verifyPostBackfillCorpusVector` hiện nhận mock client. Cần một module kết nối `pg.Client` thật tới synthetic DB để chạy file SQL và truyền row thật vào hàm thẩm tra. | Viết work-owned real DB query client cho Step 07B. |
| **5. AppRoot Materialization** | `execution-manifest.json` (`appRootIsolationDesign.recipe`), `entrypoint.mjs` (containment check) | `PROPOSED_NOT_IMPLEMENTED` | Recipe hiện mới là đặc tả JSON. Chưa có mã thực tế sao chép config (`package.json`, `tsconfig.json`, `next.config.ts`) và tạo symlink (`node_modules/`, `src/`) trên Windows. | Viết work-owned `approot-materializer.mjs` kiểm tra quyền symlink Windows (Developer Mode) và tạo cấu trúc thư mục isolated `{appRoot}`. |
| **6. Server Lifecycle & Readiness** | `server-lifecycle.mjs` (`startIsolatedAppServer`, `pollServerReadiness`, `guardedServerTeardown`) | `OFFLINE_VERIFIED` (state machine/lifecycle); `IMPLEMENTED_NOT_RUNTIME_VERIFIED` (tiến trình server thật) | Cần AppRoot đã materialize, cổng 3000 rảnh, và script `scripts/playwright-server.mjs` khởi động thành công trên cổng 3000. | Gọi `startIsolatedAppServer` với child process thật và URL probe `http://127.0.0.1:3000`. |
| **7. Playwright Discovery & Reporting** | `admin-phase7-smoke.spec.draft.ts`, `result-and-preservation-guards.mjs` (`parsePlaywrightJsonResults`) | `OFFLINE_VERIFIED` (parser & draft spec identity); `UNKNOWN` (trạng thái browser binary trên host); `PROPOSED_NOT_IMPLEMENTED` (chạy test thật) | Server cổng 3000 đang chạy, tài khoản seed có sẵn, và Playwright Chromium browser binaries khả dụng trên máy cục bộ. | Kiểm tra binary Chromium Playwright trước khi kích hoạt chạy test. |
| **8. Ownership Journal** | `execution-manifest.json` (`containerLifecycleDesign.labels`) | `PROPOSED_NOT_IMPLEMENTED` | Nhãn container đã quy định (`owner=vab-test-runner`, `runId={runId}`). Chưa có file runtime journal ghi nhận resource IDs để bảo đảm cleanup nếu tiến trình điều phối bị crash. | Bổ sung file journal (ví dụ: `{runRoot}/logs/resource-journal.json`) cập nhật khi container/server được spawn. |
| **9. Guarded Cleanup** | `server-lifecycle.mjs` (`guardedServerTeardown`), `orchestration.mjs` (unwind in `finally`) | `OFFLINE_VERIFIED` (unwind logic); `IMPLEMENTED_NOT_RUNTIME_VERIFIED` (lệnh dọn dẹp container/server thật) | Cần lệnh thực thi thật gọi `docker rm -f vab-synth-{runId}` và dừng server PID thật. | Tích hợp lệnh `docker rm -f` vào teardown transport thật. |

---

## 3. Lựa chọn & Hồ sơ bước chạy thật nhỏ nhất tiếp theo

### 3.1. Lý do chọn bước kiểm kê hạ tầng chỉ đọc (Read-Only Discovery)
Dựa trên bảng kiểm kê lịch sử từ Preflight 05 (`work/phase7/local-integration-preflight05/preflight-inventory.json` ghi nhận ngày 13/11/2026):
1. **Docker CLI:** Lịch sử ghi nhận `status: "NOT_ON_PATH"` (`CommandNotFoundException`). Đường dẫn executable hiện **chưa thể chốt tĩnh** (`UNRESOLVED_STATICALLY`).
2. **Docker Daemon:** Trạng thái động chưa đo (`UNKNOWN`).
3. **Cổng 5432:** Host PostgreSQL 18 đang lắng nghe (`0.0.0.0:5432`, PID 8156, policy: `OUT_OF_SCOPE`).
4. **Cổng 15432 & Cổng 3000:** Trạng thái rảnh trong lịch sử cần được tái đo lường ngay trước thực thi.

Do đó, **tuyệt đối không thể yêu cầu quyền `docker run` ngay lập tức** khi chưa biết Docker CLI có tồn tại trên PATH hay không, Docker daemon có đang bật hay không, và cổng 15432 có thực sự rảnh hay không. 

Bước chạy thật nhỏ nhất, an toàn nhất và đúng kỹ thuật nhất là: **`STEP-00-READONLY-INFRASTRUCTURE-DISCOVERY`**.

---

### 3.2. Hồ sơ kỹ thuật: `STEP-00-READONLY-INFRASTRUCTURE-DISCOVERY`

- **Tên bước:** `STEP-00-READONLY-INFRASTRUCTURE-DISCOVERY`
- **Mục đích:** Khảo sát và ghi nhận trạng thái thực tế của hệ thống (Docker CLI/daemon, trạng thái các cổng mạng 15432/3000/5432, đặc quyền symlink Windows Developer Mode, và cache trình duyệt Playwright) làm cơ sở dữ liệu thật trước khi đề xuất tạo tài nguyên.
- **Phạm vi tác động:**
  - **Đọc:** System PATH, Docker version/info (nếu có), bảng trạng thái kết nối TCP cục bộ (PowerShell `Get-NetTCPConnection`), registry key Developer Mode (read-only), thư mục cache Playwright.
  - **Ghi:** Duy nhất 01 file JSON kết quả tại `work/phase7/local-integration-activation01/discovery-results.json`. **ZERO sửa đổi** mã nguồn trong `src/`, `scripts/`, `e2e/`, `drizzle/` hay config gốc.
  - **Mạng:** Chỉ đọc bảng TCP socket cục bộ (loopback). **ZERO kết nối mạng bên ngoài, zero socket listening.**
- **Prerequisites:**
  - *Đã biết:* Node.js v24.15.0 khả dụng; PowerShell khả dụng; 252 tệp mã nguồn nguyên vẹn.
  - *Chưa biết (cần đo):* Vị trí Docker CLI; trạng thái hoạt động của Docker engine; trạng thái hiện tại của cổng 15432 và 3000; trạng thái bật Developer Mode của Windows.
- **Danh sách lệnh cụ thể (8 lệnh):**
  1. `where.exe docker` (Xác định vị trí Docker CLI trên PATH; nếu không thấy, ghi nhận `UNRESOLVED` và kiểm tra fallback `C:\Program Files\Docker\Docker\resources\bin\docker.exe`).
  2. `docker --version` (Đọc phiên bản client Docker; chỉ chạy nếu lệnh 1 thành công).
  3. `docker info --format "{{.ServerVersion}}"` (Kiểm tra kết nối daemon engine; chỉ chạy nếu lệnh 1 thành công).
  4. `powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 15432 -ErrorAction SilentlyContinue | Select-Object -Property LocalAddress,LocalPort,State,OwningProcess | ConvertTo-Json -Compress"` (Đo trạng thái cổng 15432).
  5. `powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | Select-Object -Property LocalAddress,LocalPort,State,OwningProcess | ConvertTo-Json -Compress"` (Đo trạng thái cổng 3000).
  6. `powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 5432 -ErrorAction SilentlyContinue | Select-Object -Property LocalAddress,LocalPort,State,OwningProcess | ConvertTo-Json -Compress"` (Xác nhận cách ly cổng 5432 của host).
  7. `powershell -NoProfile -Command "(Get-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock' -Name 'AllowDevelopmentWithoutDevLicense' -ErrorAction SilentlyContinue).AllowDevelopmentWithoutDevLicense"` (Đo quyền Developer Mode tạo symlink Windows).
  8. `powershell -NoProfile -Command "Test-Path (Join-Path $env:LOCALAPPDATA 'ms-playwright')"` (Kiểm tra cache Playwright).
- **Outputs work-owned:**
  - File máy đọc được: `work/phase7/local-integration-activation01/discovery-results.json`
- **Tiêu chí đánh giá (Criteria):**
  - **PASS:** Docker CLI tìm thấy, Docker daemon đang chạy (`docker info` exit 0), cổng 15432 rảnh, cổng 3000 rảnh, và file kết quả được ghi nhận đầy đủ.
  - **BLOCKED:** Docker CLI không tìm thấy (`NO_DOCKER_CLI`) HOẶC Docker daemon không phản hồi (`DOCKER_DAEMON_INACTIVE`) HOẶC cổng 15432/3000 bị chiếm (`PORT_IN_USE`).
  - **FAIL:** Lỗi cú pháp lệnh, crash hệ điều hành, hoặc lỗi không xác định.
- **Điều kiện dừng (Stop Conditions):**
  - Nếu gặp bất kỳ tiêu chí **BLOCKED** nào, tiến trình **DỪNG NGAY LẬP TỨC**, báo cáo nguyên nhân và đề xuất phương án cho người dùng (ví dụ: khởi động Docker Desktop, giải phóng cổng), không tiếp tục bất kỳ hành động nào khác.
- **Cơ chế dọn dẹp (Cleanup):**
  - Do là bước **hoàn toàn chỉ đọc**, không tạo tiến trình nền, không tạo container, không mở socket. **Không cần dọn dẹp hay rollback.**

---

## 4. Trình tự các chặng tiếp theo (Roadmap to DB-Backed Journeys)

Sau khi bước kiểm kê hạ tầng chỉ đọc hoàn tất, lộ trình chuyển đổi gồm các chặng kế tiếp như sau (tất cả các chặng sau đều **CHƯA ĐƯỢC PHÉP**):

```mermaid
flowchart TD
    S0["Chặng 1: Kiểm kê hạ tầng chỉ đọc (STEP-00) [ĐANG ĐỀ XUẤT]"] -->|"PASS (Docker OK, Ports Free)"| S1["Chặng 2: Khởi tạo hạ tầng Synthetic (Steps 01-02) [CHƯA CẤP QUYỀN]"]
    S0 -->|"BLOCKED (Thiếu Docker/Daemon tắt)"| B0["DỪNG: Báo cáo & Hướng dẫn người dùng"]
    S1 -->|"Spawn vab-synth container OK"| S2["Chặng 3: Xây dựng Real Transport Bridge [CHƯA CẤP QUYỀN]"]
    S2 -->|"Bridge hoàn tất"| S3["Chặng 4: Migrate, Seed & Vector Backfill (Steps 03-07B) [CHƯA CẤP QUYỀN]"]
    S3 -->|"17 vị từ Corpus PASS"| S4["Chặng 5: Materialize AppRoot & Start Server (Step 08) [CHƯA CẤP QUYỀN]"]
    S4 -->|"Readiness 127.0.0.1:3000 PASS"| S5["Chặng 6: Thực thi 3 Smoke Journeys (Steps 09-11) [CHƯA CẤP QUYỀN]"]
    S5 --> S6["Chặng 7: Teardown, Cleanup & Kiểm toán Bảo toàn (Step 12) [CHƯA CẤP QUYỀN]"]
```

### Nguyên tắc xử lý rủi ro hạ tầng:
- Nếu Docker daemon không chạy được trên máy cục bộ, dừng và đề xuất các lựa chọn thực tế (ví dụ: bật WSL2 backend, khởi động Docker Desktop).
- **Tuyệt đối không tự ý chuyển hướng kết nối sang PostgreSQL cổng 5432 của máy chủ (host) hoặc các dịch vụ đám mây (cloud databases).** Ranh giới phân lập bắt buộc phải là synthetic cluster độc lập.

---

## 5. Câu đề nghị cấp quyền cụ thể (Authorization Request)

> [!IMPORTANT]
> **ĐỀ NGHỊ CẤP QUYỀN (AUTHORIZATION REQUEST FOR STEP-00):**  
> *"Đề nghị người dùng cấp quyền thực thi **duy nhất** bước kiểm kê hạ tầng chỉ đọc: `STEP-00-READONLY-INFRASTRUCTURE-DISCOVERY`.*  
> ***Tác động thực tế:*** *Hoàn toàn CHỈ ĐỌC (read-only); không tạo container, không sửa đổi file mã nguồn, không bật/tắt dịch vụ hệ thống, không mở cổng mạng; tác động ghi duy nhất là lưu 01 file JSON kết quả tại `work/phase7/local-integration-activation01/discovery-results.json`.*  
> ***Lệnh tham chiếu:*** *`where.exe docker`, `docker --version`, `docker info --format "{{.ServerVersion}}"`, và 5 lệnh kiểm tra cổng TCP / registry / filesystem qua PowerShell.*  
> ***Hành động sau khi hoàn tất:*** *Dừng lại, lưu kết quả kiểm kê, và trình Codex Reviewer duyệt trước khi đề xuất Chặng 2."*

*(Lưu ý: Câu đề nghị trên được lưu trữ trong hồ sơ để Codex thẩm tra tính chặt chẽ. Chưa yêu cầu người dùng phê duyệt trực tiếp trong phiên làm việc này).*
