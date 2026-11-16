# Phase 7 Local Integration Activation — Proposal 02 (Pre-Activation Discovery & Readiness Mapping / Fix01)

**Date:** 2026-11-14  
**Author:** Gemini (Senior Integration Engineer)  
**Workspace:** `D:\VAB AI`  
**Target Proposal:** `work/phase7/local-integration-activation02/`  
**Execution Policy:** `READONLY_DISCOVERY_ONLY` (Proposal Only / Zero Runtime Execution)  
**Status:** PROPOSED / READY FOR CODEX REVIEW  

---

## 1. Bối cảnh, Điểm xuất phát & Khắc phục ACT-01–04

Theo [Codex Verdict 09](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_09.md), **Execution Packet 09 đã được chấp nhận hoàn toàn trong phạm vi kiểm chứng ngoại tuyến (offline)**: EP-01, EP-02, và EP-03 đều CLOSED. Toàn bộ 6 candidate files, 252 source files và 5,628 protected files được bảo toàn nguyên vẹn.

Tuy nhiên, [Codex Verdict 01 về Activation Proposal 01](PHASE7_LOCAL_INTEGRATION_ACTIVATION_CODEX_VERDICT_01.md) đã chỉ ra 4 điểm cần hiệu chỉnh (ACT-01 đến ACT-04) trước khi hồ sơ đủ điều kiện đưa bước đầu tiên (`STEP-00`) ra xin cấp quyền. 

Bản **Proposal 02** này khắc phục triệt để 4 điểm trên:
1. **ACT-01 (Docker local-only contract):** Xác định quy trình resolve đường dẫn CLI Docker (qua `where.exe` và fallback tiêu chuẩn), tái sử dụng absolute executable đã resolve cho các lệnh sau, cố định endpoint IPC cục bộ duy nhất (`--host npipe:////./pipe/docker_engine`), áp dụng hợp đồng biến môi trường cô lập (xóa bỏ `DOCKER_HOST`, `DOCKER_CONTEXT`, `DOCKER_TLS_VERIFY`, `DOCKER_CERT_PATH`, set `DOCKER_CONFIG` độc lập), và làm rõ daemon request là giao tiếp IPC named pipe cục bộ.
2. **ACT-02 (Không fail-open khi discovery lỗi):** Bổ sung `timeoutMs` hữu hạn cho toàn bộ 7 lệnh; thiết kế lệnh truy vấn bảng TCP qua PowerShell với `-ErrorAction Stop` bọc trong `try/catch` có cấu trúc; phân biệt rõ truy vấn lỗi (`queryStatus: 'ERROR'`) với không có kết nối lắng nghe; chỉ đánh giá cổng rảnh khi truy vấn thành công; phân định cụ thể các mã lỗi Docker (`BLOCKED_DOCKER_PERMISSION_DENIED`, `BLOCKED_LOCAL_IPC_ENDPOINT_UNAVAILABLE`, `BLOCKED_LOCAL_DAEMON_INACTIVE`); coi registry Developer Mode và cache Playwright là tín hiệu tham khảo (informational signal only); gom toàn bộ kết quả vào duy nhất 01 file JSON.
3. **ACT-03 (Readiness map đúng symbols & behavior):** Đối chiếu chính xác các symbols từ mã nguồn Packet 09: `verifyCorpusReadiness({ dbQueryFn, ... })`, `ServerLifecycleManager.startServer/stopServer`, `ChildOwnershipJournal` (phân biệt in-memory journal đã có với persistent file journal trên đĩa còn thiếu), làm rõ stdout counts từ script Step 07 và yêu cầu disk-backed artifact store; điều chỉnh lộ trình để chuẩn bị và review bridge thực thi, ownership journal và cleanup trước khi tạo tài nguyên ở Chặng 3; bảo đảm cleanup luôn chạy trên mọi nhánh lỗi qua guarded ownership/ID checks.
4. **ACT-04 (Provenance & bằng chứng bảo toàn):** Trích dẫn chính xác timestamp của bảng kiểm kê lịch sử Preflight 05 là **`2026-11-11T05:21:00Z`**; phân biệt rạch ròi dữ liệu lịch sử và trạng thái chưa đo hiện tại; đối soát bảo toàn theo snapshot 5,628 tệp của Reviewer 09 và lưu bằng chứng kiểm toán tại `work/phase7/local-integration-activation02/preservation-audit.json`.

---

## 2. Đối chiếu đường đi từ Packet09 đến thực thi thật (Readiness Gaps Matrix)

Đối chiếu chính xác 9 thành phần kiến trúc từ mã nguồn thật tại `work/phase7/local-integration-execution-packet09/` sang thực thi runtime:

| Thành phần | Symbol / File hiện có trong Packet 09 | Mức hiện thực | Điều kiện còn thiếu để chạy thật | Delta hẹp cần làm |
| :--- | :--- | :--- | :--- | :--- |
| **1. Process Transport** | `orchestration.mjs` (`orchestrateIntegrationFlow`), `entrypoint.mjs` (`generateExecutionPlan`, manifest) | `IMPLEMENTED_NOT_RUNTIME_VERIFIED` (ở cấp sinh plan & validator); `PROPOSED_NOT_IMPLEMENTED` (ở cấp real process executor) | `orchestrateIntegrationFlow` hiện nhận transports do caller tiêm vào (trong test dùng fake callbacks). Chưa có executor gọi `child_process.spawn` thật bọc timeout, stdio pipe, error handling. | Viết một work-owned process bridge (`real-process-transport.mjs`) thực thi lệnh CLI với `shell: false`, timeout, trích xuất exitCode/signal/timedOut/stdout/stderr thành envelope. |
| **2. Completion Envelope & Provenance** | `orchestration.mjs` (`validateProcessCompletion`, `COMMON_PROCESS_REQUIRED_FIELDS`) | `OFFLINE_VERIFIED` | Đã kiểm chứng offline 100% với 118 ca kiểm thử giả lập; chỉ cần nguồn dữ liệu thật từ process transport thật. | Giữ nguyên logic validation hiện có; nối nguồn dữ liệu từ real process bridge. |
| **3. Step 07 Counts Producer** | `scripts/embed-backfill.ts`, `orchestration.mjs` (`extractStep07Counts`) | `OFFLINE_VERIFIED` (parser/validator); `IMPLEMENTED_NOT_RUNTIME_VERIFIED` (script chạy thật) | Script `embed-backfill.ts --fake` xuất JSON counts ra stdout. Orchestration nhận stdout, tạo run/invocation envelope và lưu vào memory `artifactStore`. Cần disk-backed store để ghi ra `{runRoot}/logs/step-07-backfill-counts.json`. | Cần DB synthetic sẵn sàng trên cổng 15432 và disk-backed artifact store adapter để lưu trữ artifact bền vững. |
| **4. SQL / Corpus Transport** | `step07b-corpus-query.sql`, `corpus-verifier.mjs` (`verifyCorpusReadiness`) | `OFFLINE_VERIFIED` (logic 17 vị từ); `PROPOSED_NOT_IMPLEMENTED` (kết nối client DB thật) | Hàm `verifyCorpusReadiness({ dbQueryFn, runContext, countsArtifact })` chấp nhận query callback `dbQueryFn`. Chưa có module kết nối `pg.Client` thật tới synthetic DB để chạy file SQL và truyền row thật vào. | Viết work-owned real DB query client cho Step 07B thực thi SQL query và truyền row vào `verifyCorpusReadiness`. |
| **5. AppRoot Materialization** | `execution-manifest.json` (`isolationArchitecture.appRootIsolationDesign.recipe`), `entrypoint.mjs` | `PROPOSED_NOT_IMPLEMENTED` | Recipe hiện là đặc tả JSON. Chưa có mã thực tế sao chép config (`package.json`, `tsconfig.json`, `next.config.ts`) và tạo symlink/junction (`node_modules/`, `src/`) trên Windows. | Viết work-owned `approot-materializer.mjs` kiểm tra quyền symlink Windows (Developer Mode) và tạo cấu trúc thư mục isolated `{appRoot}`. |
| **6. Server Lifecycle & Readiness** | `server-lifecycle.mjs` (`ServerLifecycleManager.startServer`, `ServerLifecycleManager.stopServer`, `pollReadiness`) | `OFFLINE_VERIFIED` (state machine/lifecycle); `IMPLEMENTED_NOT_RUNTIME_VERIFIED` (tiến trình server thật) | Cần AppRoot đã materialize, cổng 3000 rảnh, và script `scripts/playwright-server.mjs` khởi động thành công trên cổng 3000. | Gọi `ServerLifecycleManager.startServer` với child process thật và URL probe `http://127.0.0.1:3000`. |
| **7. Playwright Discovery & Reporting** | `admin-phase7-smoke.spec.draft.ts`, `result-and-preservation-guards.mjs` (`parsePlaywrightJsonResults`) | `OFFLINE_VERIFIED` (parser & draft spec identity); `UNKNOWN` (trạng thái browser binary trên host); `PROPOSED_NOT_IMPLEMENTED` (chạy test thật) | Server cổng 3000 đang chạy, tài khoản seed có sẵn trong DB synthetic, và Playwright Chromium browser binaries khả dụng trên máy cục bộ. | Kiểm tra binary Chromium Playwright trước khi kích hoạt chạy test. |
| **8. Ownership Journal** | `server-lifecycle.mjs` (`ChildOwnershipJournal`), `execution-manifest.json` (`containerLifecycleDesign.labels`) | `IMPLEMENTED_IN_MEMORY_ONLY` (in-memory tracking); `PROPOSED_NOT_IMPLEMENTED` (persistent storage on disk) | `ChildOwnershipJournal` đã có phương thức in-memory (`isChildOwned`, `recordSpawn`, `recordExit`). Chưa có persistent file backing trên đĩa (`resource-journal.json`) để phục hồi và cleanup khi tiến trình cha bị crash. | Mở rộng `ChildOwnershipJournal` ghi đồng thời ra file journal trên đĩa dưới `{runRoot}`. |
| **9. Guarded Cleanup** | `server-lifecycle.mjs` (`ServerLifecycleManager.stopServer`), `orchestration.mjs` (unwind in `finally`) | `OFFLINE_VERIFIED` (unwind logic); `IMPLEMENTED_NOT_RUNTIME_VERIFIED` (lệnh dọn dẹp container/server thật) | Cần lệnh thực thi thật gọi `docker rm -f vab-synth-{runId}` và dừng server PID thật dựa trên ID/ownership đã đăng ký trong journal. | Tích hợp lệnh dọn dẹp có kiểm tra ownership vào teardown transport thật, áp dụng trên mọi nhánh lỗi. |

---

## 3. Lựa chọn & Hồ sơ kỹ thuật: `STEP-00-READONLY-INFRASTRUCTURE-DISCOVERY`

### 3.1. Căn cứ lựa chọn
Bảng kiểm kê lịch sử từ Preflight 05 (`work/phase7/local-integration-preflight05/preflight-inventory.json` ghi nhận ngày **11/11/2026 lúc 05:21:00Z**):
- **Docker CLI:** Lịch sử ghi nhận `status: "NOT_ON_PATH"` (`CommandNotFoundException`). Đường dẫn executable hiện là `UNRESOLVED_STATICALLY`.
- **Docker Daemon:** Trạng thái động chưa đo (`UNKNOWN`).
- **Cổng 5432:** Host PostgreSQL 18 đang lắng nghe (`0.0.0.0:5432`, PID 8156, policy: `OUT_OF_SCOPE`).
- **Cổng 15432 & Cổng 3000:** Trạng thái lịch sử `NOT_LISTENING` cần được tái đo lường authoritatively trước khi tạo bất kỳ tài nguyên nào.

**Quyết định:** Không gộp việc cài đặt Docker, bật service, pull image, tạo container, migrate, seed, và journeys vào một yêu cầu chung. Bước chạy thực tế nhỏ nhất tiếp theo bắt buộc phải là **`STEP-00-READONLY-INFRASTRUCTURE-DISCOVERY`**.

---

### 3.2. Hồ sơ kỹ thuật chi tiết

- **Tên bước:** `STEP-00-READONLY-INFRASTRUCTURE-DISCOVERY`
- **Mục đích:** Thực hiện kiểm kê chỉ đọc, fail-closed đối với các điều kiện tiên quyết của hệ thống (resolve Docker CLI, kiểm tra kết nối daemon engine qua local IPC named pipe, truy vấn bảng TCP listening cho các cổng 15432/3000/5432, và thu thập tín hiệu tham khảo về Developer Mode và Playwright cache).
- **Phạm vi tác động:**
  - **Đọc:** System PATH, kiểm tra đường dẫn Docker fallback tiêu chuẩn, giao tiếp local IPC với daemon qua named pipe `npipe:////./pipe/docker_engine`, đọc bảng TCP listening qua `Get-NetTCPConnection`, đọc registry Developer Mode, đọc thư mục cache Playwright.
  - **Ghi:** Duy nhất 01 file JSON kết quả tại `work/phase7/local-integration-activation02/discovery-results.json`. **ZERO sửa đổi** mã nguồn trong `src/`, `scripts/`, `e2e/`, `drizzle/` hay config gốc.
  - **Mạng:** Đọc bảng TCP cục bộ (`READ_LOCAL_TCP_TABLE_ONLY`). **ZERO socket listening, ZERO socket connect, ZERO external traffic.**
  - **IPC:** Truy vấn named pipe cục bộ (`LOCAL_NAMED_PIPE_INSPECTION_ONLY`). Cố định `--host npipe:////./pipe/docker_engine`. **ZERO remote daemons, ZERO context overrides.**
- **Hợp đồng môi trường (Environment Contract):**
  - Mọi lệnh gọi Docker chạy trong môi trường cô lập, loại bỏ triệt để các biến môi trường overrides:
    ```json
    {
      "DOCKER_HOST": null,
      "DOCKER_CONTEXT": null,
      "DOCKER_TLS_VERIFY": null,
      "DOCKER_CERT_PATH": null,
      "DOCKER_CONFIG": "{isolatedCleanConfigDir}"
    }
    ```
    (Không kế thừa context từ user profile và không đọc credentials riêng tư trong `%USERPROFILE%\.docker\config.json`).
- **Danh sách lệnh cụ thể (7 lệnh, có timeout hữu hạn):**
  1. `DISCOVERY-01-DOCKER-CLI-PATH-WHERE`: `where.exe docker` (timeout: 5000ms, cwd: `D:\VAB AI`, tìm CLI trên system PATH).
  2. `DISCOVERY-02-DOCKER-CLI-FALLBACK-INSPECT`: `powershell -NoProfile -Command "Test-Path 'C:\Program Files\Docker\Docker\resources\bin\docker.exe'"` (timeout: 5000ms, cwd: `D:\VAB AI`, precondition: chỉ chạy khi lệnh 01 trả về actualExitCode !== 0).
  3. `DISCOVERY-03-DOCKER-CLI-VERSION`: `{resolvedDockerExecutable} --version` (timeout: 5000ms, cwd: `D:\VAB AI`, precondition: chỉ chạy khi đã resolve được executable qua lệnh 01 hoặc 02; nếu không, đánh dấu `SKIPPED`).
  4. `DISCOVERY-04-DOCKER-DAEMON-LOCAL-IPC-STATUS`: `{resolvedDockerExecutable} --host npipe:////./pipe/docker_engine info --format "{{.ServerVersion}}|{{.OperatingSystem}}|{{.OSType}}|{{.Architecture}}"` (timeout: 10000ms, cwd: `D:\VAB AI`, cố định local named pipe IPC, precondition: chỉ chạy khi đã resolve được executable; nếu không, đánh dấu `SKIPPED`).
  5. `DISCOVERY-05-TCP-LISTEN-TABLE-QUERY`: Truy vấn bảng TCP listening có cấu trúc, phân biệt rõ ràng lỗi truy vấn với không có bản ghi (timeout: 10000ms, cwd: `D:\VAB AI`):
     ```powershell
     powershell -NoProfile -Command "try { $conns = Get-NetTCPConnection -State Listen -ErrorAction Stop; [PSCustomObject]@{ queryStatus = 'SUCCESS'; totalListening = $conns.Count; port15432 = ($conns | Where-Object { $_.LocalPort -eq 15432 } | Select-Object -Property LocalAddress,LocalPort,State,OwningProcess); port3000 = ($conns | Where-Object { $_.LocalPort -eq 3000 } | Select-Object -Property LocalAddress,LocalPort,State,OwningProcess); port5432 = ($conns | Where-Object { $_.LocalPort -eq 5432 } | Select-Object -Property LocalAddress,LocalPort,State,OwningProcess); } | ConvertTo-Json -Compress -Depth 4 } catch { [PSCustomObject]@{ queryStatus = 'ERROR'; errorMessage = $_.Exception.Message; errorType = $_.Exception.GetType().FullName } | ConvertTo-Json -Compress }"
     ```
  6. `DISCOVERY-06-WINDOWS-SYMLINK-CAPABILITY-SIGNAL`: Truy vấn registry Developer Mode (timeout: 5000ms, cwd: `D:\VAB AI`, ghi nhận tín hiệu tham khảo, không khẳng định quyền symlink runtime):
     ```powershell
     powershell -NoProfile -Command "try { $val = (Get-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock' -Name 'AllowDevelopmentWithoutDevLicense' -ErrorAction Stop).AllowDevelopmentWithoutDevLicense; [PSCustomObject]@{ queryStatus = 'SUCCESS'; developerModeValue = $val; isDeveloperMode = ($val -eq 1) } | ConvertTo-Json -Compress } catch { [PSCustomObject]@{ queryStatus = 'KEY_OR_PERMISSION_ERROR'; errorMessage = $_.Exception.Message } | ConvertTo-Json -Compress }"
     ```
  7. `DISCOVERY-07-PLAYWRIGHT-BROWSER-CACHE-SIGNAL`: Kiểm tra thư mục cache Playwright (timeout: 5000ms, cwd: `D:\VAB AI`, ghi nhận tín hiệu tham khảo, không khẳng định binary launchability):
     ```powershell
     powershell -NoProfile -Command "try { $p = Join-Path $env:LOCALAPPDATA 'ms-playwright'; [PSCustomObject]@{ queryStatus = 'SUCCESS'; cacheDirExists = (Test-Path $p); subDirs = if (Test-Path $p) { @((Get-ChildItem -Path $p -Directory -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name)) } else { @() } } | ConvertTo-Json -Compress } catch { [PSCustomObject]@{ queryStatus = 'ERROR'; errorMessage = $_.Exception.Message } | ConvertTo-Json -Compress }"
     ```
- **Output duy nhất:** `work/phase7/local-integration-activation02/discovery-results.json` (chứa toàn bộ kết quả của 7 lệnh, bao gồm `status`, `actualExitCode`, `signal`, `timedOut`, `stdout`, `stderr`, và `metadata`).
- **Điều kiện dừng (Stop Conditions):**
  - `NO_DOCKER_CLI`: Lệnh 01 fail và Lệnh 02 trả về false $\rightarrow$ STOP, báo cáo `BLOCKED_NO_DOCKER_CLI`.
  - `DOCKER_PERMISSION_DENIED`: Lệnh 04 báo lỗi "Access is denied" vào named pipe $\rightarrow$ STOP, báo cáo `BLOCKED_DOCKER_PERMISSION_DENIED`.
  - `LOCAL_IPC_ENDPOINT_UNAVAILABLE`: Lệnh 04 báo lỗi named pipe không tồn tại $\rightarrow$ STOP, báo cáo `BLOCKED_LOCAL_IPC_ENDPOINT_UNAVAILABLE`.
  - `LOCAL_DAEMON_INACTIVE`: Lệnh 04 bị timeout hoặc daemon không phản hồi $\rightarrow$ STOP, báo cáo `BLOCKED_LOCAL_DAEMON_INACTIVE`.
  - `TCP_QUERY_FAILED`: Lệnh 05 trả về `queryStatus !== 'SUCCESS'` hoặc exitCode !== 0 $\rightarrow$ STOP, báo cáo `BLOCKED_TCP_QUERY_FAILED` (fail-closed, tuyệt đối không ngộ nhận cổng rảnh).
  - `PORT_15432_IN_USE`: Lệnh 05 thành công nhưng `port15432 !== null` $\rightarrow$ STOP, báo cáo `BLOCKED_PORT_15432_IN_USE` kèm PID chiếm dụng.
  - `PORT_3000_IN_USE`: Lệnh 05 thành công nhưng `port3000 !== null` $\rightarrow$ STOP, báo cáo `BLOCKED_PORT_3000_IN_USE` kèm PID chiếm dụng.
  - *Lưu ý:* Khi bất kỳ Stop Condition nào kích hoạt, tiến trình ghi nhận các lệnh đã chạy và đánh dấu `SKIPPED` cho các lệnh chưa chạy, lưu file `discovery-results.json` rồi dừng lại; không tự ý tiếp tục.
- **Tiêu chí đánh giá:**
  - **PASS:** Docker executable được resolve; local Docker daemon phản hồi thành công qua local IPC named pipe (Lệnh 04 exit 0); truy vấn TCP thành công với cả cổng 15432 và 3000 rảnh; và `discovery-results.json` được ghi nhận đầy đủ.
  - **BLOCKED:** Bất kỳ Stop Condition nào kích hoạt. Môi trường giữ nguyên trạng không thay đổi.
  - **FAIL:** Lỗi không xử lý được hoặc crash tiến trình runner.
- **Dọn dẹp (Cleanup):**
  - Bước này hoàn toàn chỉ đọc, không tạo tiến trình nền hay container, không mở socket. **Không cần rollback.**

---

## 4. Trình tự các chặng tiếp theo (Roadmap to DB-Backed Journeys)

Để đảm bảo an toàn tuyệt đối, cơ chế bridge thực thi tiến trình, persistent resource journal và guarded cleanup phải được chuẩn bị và review **trước khi** tạo bất kỳ tài nguyên thật nào:

```mermaid
flowchart TD
    S0["Chặng 1: Kiểm kê hạ tầng chỉ đọc (STEP-00) [ĐANG ĐỀ XUẤT]"] -->|"PASS (Docker OK, Ports Free)"| S1["Chặng 2: Chuẩn bị & Review Work-Owned Real Transport Bridge [CHƯA CẤP QUYỀN]"]
    S0 -->|"BLOCKED"| B0["DỪNG: Báo cáo & Hướng dẫn người dùng"]
    S1 -->|"Bridge, Journal & Cleanup reviewed OK"| S2["Chặng 3: Khởi tạo cụm Synthetic PostgreSQL + pgvector (Steps 01-02) [CHƯA CẤP QUYỀN]"]
    S2 -->|"Guarded spawn OK"| S3["Chặng 4: Migrate, Seed & Vector Backfill (Steps 03-07B) [CHƯA CẤP QUYỀN]"]
    S3 -->|"17 vị từ Corpus PASS"| S4["Chặng 5: Materialize AppRoot & Start Server (Step 08) [CHƯA CẤP QUYỀN]"]
    S4 -->|"Readiness 127.0.0.1:3000 PASS"| S5["Chặng 6: Thực thi 3 Smoke Journeys (Steps 09-11) [CHƯA CẤP QUYỀN]"]
    S5 --> S6["Chặng 7: Teardown, Cleanup & Kiểm toán Bảo toàn (Step 12) [CHƯA CẤP QUYỀN]"]

    S2 -.->|"Mọi nhánh lỗi"| CL["Guarded Teardown in finally (xác minh ID/ownership)"]
    S3 -.->|"Mọi nhánh lỗi"| CL
    S4 -.->|"Mọi nhánh lỗi"| CL
    S5 -.->|"Mọi nhánh lỗi"| CL
```

### Nguyên tắc xử lý rủi ro hạ tầng:
- Nếu Docker daemon không khả dụng, dừng và đề xuất phương án (ví dụ: bật Docker Desktop, bật WSL2 backend).
- **Tuyệt đối không tự ý chuyển hướng kết nối sang PostgreSQL cổng 5432 của máy chủ (host) hoặc các dịch vụ đám mây.** Ranh giới phân lập bắt buộc phải là synthetic cluster độc lập.
- Mọi thao tác dọn dẹp (cleanup) đều áp dụng cơ chế **guarded ownership checks** (xác minh container ID/labels `owner=vab-test-runner` và exact PID đã đăng ký trong `ChildOwnershipJournal`), tuyệt đối không xóa mù theo tên hay kill PID chung.

---

## 5. Câu đề nghị cấp quyền cụ thể (Authorization Request)

> [!IMPORTANT]
> **ĐỀ NGHỊ CẤP QUYỀN (AUTHORIZATION REQUEST FOR STEP-00):**  
> *"Đề nghị người dùng cấp quyền thực thi **duy nhất** bước kiểm kê hạ tầng chỉ đọc: `STEP-00-READONLY-INFRASTRUCTURE-DISCOVERY`.*  
> ***Tác động thực tế:*** *Hoàn toàn CHỈ ĐỌC (read-only); không tạo container, không sửa đổi file mã nguồn, không bật/tắt dịch vụ hệ thống, không mở cổng mạng; tác động duy nhất là giao tiếp IPC với named pipe local `npipe:////./pipe/docker_engine`, đọc bảng TCP listening cục bộ qua `Get-NetTCPConnection`, và lưu 01 file JSON kết quả tại `work/phase7/local-integration-activation02/discovery-results.json`.*  
> ***Lệnh tham chiếu:*** *7 lệnh đã định nghĩa: `where.exe docker`, kiểm tra đường dẫn Docker fallback tiêu chuẩn, `docker --version`, `docker info` (cố định local IPC), truy vấn có cấu trúc bảng TCP listening, kiểm tra registry Developer Mode, và kiểm tra thư mục cache Playwright.*  
> ***Hành động sau khi hoàn tất:*** *Dừng lại, lưu kết quả kiểm kê, và trình Codex Reviewer duyệt trước khi đề xuất Chặng 2."*

*(Lưu ý: Câu đề nghị trên được lưu trữ trong hồ sơ để Codex thẩm tra tính chặt chẽ. Chưa yêu cầu người dùng phê duyệt trực tiếp trong phiên làm việc này).*
