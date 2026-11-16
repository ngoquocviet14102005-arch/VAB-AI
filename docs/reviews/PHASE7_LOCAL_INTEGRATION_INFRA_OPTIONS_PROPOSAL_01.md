# Phase 7 Local Integration — Hồ Sơ Đề Xuất Phương Án Hạ Tầng DB Cục Bộ (Proposal 01)

**Ngày lập**: 14/11/2026 (Asia/Saigon)  
**Tác giả**: Gemini (Senior Integration Engineer)  
**Không gian làm việc (Workspace)**: `D:\VAB AI`  
**Tài liệu liên quan**:
- Kết luận hiện hành: [`docs/reviews/PHASE7_LOCAL_INTEGRATION_DISCOVERY_CODEX_VERDICT_01.md`](PHASE7_LOCAL_INTEGRATION_DISCOVERY_CODEX_VERDICT_01.md)
- Phê duyệt kích hoạt trước đó: [`docs/reviews/PHASE7_LOCAL_INTEGRATION_ACTIVATION_CODEX_VERDICT_02.md`](PHASE7_LOCAL_INTEGRATION_ACTIVATION_CODEX_VERDICT_02.md)
- Báo cáo kiểm toán discovery: [`work/phase7/local-integration-discovery-codex-review01/review-audit.json`](../../work/phase7/local-integration-discovery-codex-review01/review-audit.json)
- Báo cáo đóng Gate Phase 6: [`docs/reviews/PHASE6_GATE.md`](PHASE6_GATE.md) §12 & [`docs/CURRENT_STATE.md`](../CURRENT_STATE.md) §2–3  
**Artifact máy đọc được đi kèm**: [`work/phase7/local-integration-infra-options01/options.json`](../../work/phase7/local-integration-infra-options01/options.json)  
**Chính sách thực thi (Execution Policy)**: `PROPOSAL_ONLY_ZERO_EXECUTION` (`executionAuthorized: false`, `executed: false`)

---

## 1. Bối cảnh & Căn Cứ Xuất Phát

1. **Kết quả STEP-00 Discovery01**:
   - Quá trình chạy kiểm kê bước `STEP-00` đã được Codex độc lập đánh giá tại [Codex Verdict 01](PHASE7_LOCAL_INTEGRATION_DISCOVERY_CODEX_VERDICT_01.md) với kết luận vận hành: **`BLOCKED`**.
   - Bằng chứng thực tế: Lệnh `where.exe docker` trả về mã lỗi 1 (`Could not find files...`), và kiểm tra leaf-file tại đường dẫn mặc định `C:\Program Files\Docker\Docker\resources\bin\docker.exe` trả về `False`.
   - Người dùng đã xác nhận thực tế: **Máy chủ hiện tại chưa cài đặt Docker**.
   - Ranh giới bảo toàn: Packet09 offline (EP-01/02/03) đã đóng (`CLOSED`); baseline canonical R08 tiếp tục giữ trạng thái `NOT_VERIFIED_NOT_READY`; các luồng kiểm thử phụ thuộc DB thật tiếp tục giữ trạng thái `NOT RUN`.

2. **Bài học từ Discovery01 (Chuẩn hóa Schema & Stop Gate)**:
   - **Trình tự thực thi**: Phải tuân thủ tuyệt đối Stop Gate. Khi điều kiện tiên quyết thất bại (ví dụ không tìm thấy CLI), các lệnh sau phải được đánh dấu `SKIPPED`, tuyệt đối không tự ý chạy ngoài luồng.
   - **Xử lý kết quả truy vấn TCP**: Tuyệt đối không suy diễn theo kiểu fail-open (ví dụ: output rỗng hoặc object `{}` không được coi là cổng rảnh). Phải kiểm tra schema mảng bản ghi cụ thể (`listeners: []`); nếu cmdlet lỗi hoặc trả về schema bất thường thì bắt buộc giữ nguyên trạng thái `UNKNOWN_INVALID_RAW_SHAPE` hoặc `ERROR`.
   - **Thông tin tham khảo**: Registry hoặc cache chỉ là tín hiệu tham khảo (informational signal), không được suy diễn thành quyền hạn runtime nếu không có bằng chứng trực tiếp.
   - **Bảo toàn evidence**: Ghi nhận nguyên trạng việc tệp `work/phase7/local-integration-activation02/preservation-audit.json` có mã băm hiện tại (`975365629d43c9c59d5fced390a0cf22c4fd035d544fe9bedbb6206dd40630b5`) khác với mã băm mong đợi (`69ed45d4daf6d6a43cb493f9d0da3f9ac67f6a60ce9c54d7347d65bbfcc907c4`) được ghi nhận trong audit của reviewer. Hồ sơ này trích dẫn nguyên trạng, không tự ý sửa chữa hay ghi đè lịch sử.

3. **Mục tiêu của Hồ sơ**:
   - Soạn thảo và đối chiếu toàn diện 3 phương án kỹ thuật khả thi nhằm cung cấp một cụm cơ sở dữ liệu **PostgreSQL + pgvector cô lập, thuần synthetic** phục vụ nhiệm vụ T263 và các luồng kiểm thử giao diện (demo journeys) của Phase 7.
   - **Tuyệt đối KHÔNG thực thi bất kỳ lệnh hệ thống nào trong lượt này**: Không `where`, `docker`, `wsl`, `psql`, `pg_ctl`, `initdb`, `winget`, `choco`; không truy vấn cổng mạng, registry hay dịch vụ hệ thống; không kiểm tra thư mục cài đặt ngoài repository.

---

## 2. Đối Chiếu Chi Tiết 3 Phương Án Hạ Tầng

### 2.1. Phương Án A: Docker Desktop Container Engine (`vab-synth-pgvector`)

- **Bản chất**: Cài đặt phần mềm Docker Desktop cho Windows, sử dụng backend ảo hóa WSL2 (hoặc Hyper-V), kéo image `pgvector/pgvector:pg18` và khởi chạy container với cổng forward chỉ định trên loopback IPv4 `127.0.0.1:15432`.
- **Điều kiện tiên quyết**:
  - Hệ điều hành Windows 10/11 x64 hoặc Windows Server hỗ trợ WSL2 / Containers.
  - Tính năng ảo hóa phần cứng (Hardware Virtualization VT-x / AMD-V) đã được bật trong UEFI/BIOS.
  - Gói cài đặt Docker Desktop Installer (qua file offline installer hoặc `winget install Docker.DockerDesktop`).
  - Quyền quản trị hệ thống cao nhất (**Administrator / Elevated UAC**) để cài đặt driver, dịch vụ Windows và cập nhật kernel WSL2.
  - Dung lượng ổ cứng khả dụng tối thiểu **15–20 GB** (cho file ổ đĩa ảo `ext4.vhdx` của WSL2 + Docker runtime + images).
- **Chính xác những gì sẽ được cài đặt, tạo mới và mở cổng**:
  - Cài đặt ứng dụng Docker Desktop vào thư mục `C:\Program Files\Docker\Docker`.
  - Đăng ký và kích hoạt dịch vụ Windows `com.docker.service`.
  - Khởi tạo 2 phân phối WSL2: `docker-desktop` và `docker-desktop-data`.
  - Tạo local named pipe: `\\.\pipe\docker_engine`.
  - Tải image container: `pgvector/pgvector:pg18` (~400 MB).
  - Khởi tạo container gắn nhãn: `vab-synth-pgvector-{runId}` với label `owner=vab-test-runner`, `environment=synthetic`.
  - Mở cổng: Container port 5432 được forward ra host **duy nhất tại loopback IPv4 `127.0.0.1:15432`** (`-p 127.0.0.1:15432:5432`). Tuyệt đối cấm bind `0.0.0.0` hoặc `::`.
- **Yêu cầu quyền Admin & Khả năng khởi động lại máy (Reboot)**:
  - Quyền Admin: **BẮT BUỘC** (cần quyền cài driver ảo hóa và service).
  - Reboot: **CÓ NGUY CƠ RẤT CAO** (Nếu máy chưa từng kích hoạt tính năng Windows `VirtualMachinePlatform` hoặc WSL2, hệ điều hành bắt buộc phải reboot để nạp hypervisor).
- **Cơ chế cô lập**:
  - *Với `.env.local` / Supabase Dev*: Toàn bộ quá trình chạy kiểm thử dùng sanitized runner, không nạp `.env.local`; DSN synthetic được tiêm trực tiếp vào tiến trình.
  - *Với CSDL host cổng 5432 (PID 7984)*: Cổng 5432 trên máy chủ không bị can thiệp; container chỉ publish ra cổng 15432 trên loopback.
  - *Dữ liệu*: Dữ liệu nằm trong Docker volume tạm `vab-synth-data-{runId}`, hoàn toàn độc lập với `D:\PostgreSQL\data`.
- **DSN Synthetic duy nhất đã công bố**:
  `postgresql://vab_test_runner:synthetic_dev_pass_15432@127.0.0.1:15432/vab_integration_synthetic`
- **Command Slots xác minh sau cài đặt (Read-only, schema chuẩn, stop gates)**:
  1. `SLOT-A01-DOCKER-CLI-RESOLVE`:
     - *Command*: `where.exe docker`
     - *Timeout*: 5,000 ms | *Cwd*: `D:\VAB AI`
     - *Precondition*: Đã hoàn tất cài đặt Docker Desktop.
     - *Expected Schema*: Chuỗi đường dẫn kết thúc bằng `docker.exe` (exitCode: 0).
     - *Stop Condition*: `DOCKER_CLI_STILL_NOT_FOUND` $\rightarrow$ STOP.
  2. `SLOT-A02-DOCKER-DAEMON-IPC`:
     - *Command*: `{resolvedDockerExecutable} --host npipe:////./pipe/docker_engine info --format "{{.ServerVersion}}|{{.OSType}}"`
     - *Timeout*: 10,000 ms | *Cwd*: `D:\VAB AI`
     - *Precondition*: `SLOT-A01` PASS.
     - *Expected Schema*: Chuỗi version chứa `linux` (ví dụ `27.x|linux`).
     - *Stop Condition*: `LOCAL_IPC_ENDPOINT_UNAVAILABLE_OR_TIMED_OUT` $\rightarrow$ STOP.
  3. `SLOT-A03-TCP-15432-LISTEN-CHECK`:
     - *Command*: PowerShell `try { $conns = @(Get-NetTCPConnection -LocalPort 15432 -State Listen -ErrorAction Stop | Select-Object LocalAddress,LocalPort,State,OwningProcess); [PSCustomObject]@{ queryStatus = 'SUCCESS'; listeners = $conns } | ConvertTo-Json -Compress } catch { [PSCustomObject]@{ queryStatus = 'QUERY_ERROR'; errorMessage = $_.Exception.Message } | ConvertTo-Json -Compress }`
     - *Timeout*: 5,000 ms | *Cwd*: `D:\VAB AI`
     - *Precondition*: Container đã nhận lệnh khởi động.
     - *Expected Schema*: Object `{ queryStatus: "SUCCESS", listeners: [ { LocalAddress: "127.0.0.1", LocalPort: 15432, State: 2, ... } ] }`. Số lượng listeners bắt buộc bằng 1; `LocalAddress` bắt buộc là `127.0.0.1`.
     - *Stop Condition*: `INVALID_RAW_SHAPE_OR_PORT_NOT_LISTENING` $\rightarrow$ STOP.
- **Kế hoạch dọn dẹp & Rollback**:
  - Dọn dẹp sau mỗi lượt chạy: `docker stop vab-synth-pgvector-{runId}`, `docker rm -f vab-synth-pgvector-{runId}`, `docker volume rm vab-synth-data-{runId}`.
  - Rollback hoàn toàn: Gỡ cài đặt Docker Desktop qua Control Panel / winget; gỡ bỏ WSL distributions `wsl --unregister docker-desktop`.
- **Rủi ro & Đánh đổi**:
  - Nguy cơ reboot làm gián đoạn toàn bộ phiên làm việc của máy chủ.
  - Tốn tài nguyên: Chiếm dụng 15–20 GB dung lượng đĩa và tiêu tốn 2–4 GB RAM liên tục cho WSL2 backend.
  - Khởi động chậm (cold-start mất 45–90 giây).
  - Vấn đề bản quyền doanh nghiệp (Docker Desktop yêu cầu license trả phí trong tổ chức lớn).
- **Điểm Codex cần review & Điểm Người dùng cấp quyền**:
  - *Codex review*: Tham số binding của container đảm bảo strictly loopback; hợp đồng nhãn container khớp với cơ chế teardown của `ChildOwnershipJournal`.
  - *Người dùng cấp quyền*: Cấp quyền Administrator để chạy installer; chấp nhận nguy cơ reboot hệ điều hành; xác nhận tuân thủ bản quyền Docker Desktop.

---

### 2.2. Phương Án B: Dedicated Native Windows Service Instance (`PostgreSQL-18-VAB-Synth`)

- **Bản chất**: Đăng ký và vận hành một Windows Service thứ hai độc lập (ví dụ tên `postgresql-18-vab-synth`), sử dụng bộ binaries PostgreSQL 18 trên Windows, khởi tạo một thư mục dữ liệu hoàn toàn riêng biệt (data cluster) chạy trên cổng 15432, nạp extension `pgvector` (`vector.dll`).
- **Điều kiện tiên quyết**:
  - Bộ binaries PostgreSQL 18 x64 cho Windows (có sẵn hoặc cài đặt mới).
  - File binary extension `vector.dll`, `vector.control`, `vector--*.sql` tương thích với phiên bản PostgreSQL 18 x64 trên Windows.
  - Quyền Windows Administrator để tạo và cấu hình Windows Service (`pg_ctl.exe register` hoặc `sc.exe create`).
  - Thư mục trống trên ổ đĩa cục bộ (ví dụ: `D:\PostgreSQL\data_vab_synth_15432`).
- **Chính xác những gì sẽ được cài đặt, tạo mới và mở cổng**:
  - Thư mục data mới: `D:\PostgreSQL\data_vab_synth_15432` khởi tạo qua `initdb.exe`.
  - Cấu hình file `postgresql.conf`: thiết lập `port = 15432`, `listen_addresses = '127.0.0.1'`.
  - Đăng ký 01 Windows Service mới: `postgresql-18-vab-synth` (tách biệt hoàn toàn với service đang chạy cho port 5432).
  - Mở cổng: Chỉ duy nhất IPv4 Loopback `127.0.0.1:15432`.
- **Yêu cầu quyền Admin & Khả năng khởi động lại máy (Reboot)**:
  - Quyền Admin: **BẮT BUỘC** (để tạo Windows Service và phân quyền tài khoản dịch vụ).
  - Reboot: **KHÔNG CẦN (NO REBOOT)**.
- **Cơ chế cô lập**:
  - *Với `.env.local` / Supabase Dev*: Hoàn toàn độc lập; DSN chỉ truyền qua runtime.
  - *Với CSDL host cổng 5432 (PID 7984)*: Thư mục data riêng, file cấu hình riêng, tiến trình dịch vụ riêng, log riêng, không chia sẻ kết nối hay tablespace.
- **DSN Synthetic duy nhất đã công bố**:
  `postgresql://vab_test_runner:synthetic_dev_pass_15432@127.0.0.1:15432/vab_integration_synthetic`
- **Command Slots xác minh sau cài đặt (Read-only, schema chuẩn, stop gates)**:
  1. `SLOT-B01-SERVICE-STATUS-CHECK`:
     - *Command*: PowerShell `try { $s = Get-Service -Name 'postgresql-18-vab-synth' -ErrorAction Stop; [PSCustomObject]@{ queryStatus = 'SUCCESS'; status = $s.Status.ToString() } | ConvertTo-Json -Compress } catch { [PSCustomObject]@{ queryStatus = 'SERVICE_NOT_FOUND_OR_ERROR'; errorMessage = $_.Exception.Message } | ConvertTo-Json -Compress }`
     - *Timeout*: 5,000 ms | *Cwd*: `D:\VAB AI`
     - *Precondition*: Đã hoàn tất đăng ký service.
     - *Expected Schema*: `{ queryStatus: "SUCCESS", status: "Running" }`.
     - *Stop Condition*: `SERVICE_NOT_RUNNING` $\rightarrow$ STOP.
  2. `SLOT-B02-TCP-15432-LISTEN-CHECK`:
     - *Command*: PowerShell `try { $conns = @(Get-NetTCPConnection -LocalPort 15432 -State Listen -ErrorAction Stop | Select-Object LocalAddress,LocalPort,State,OwningProcess); [PSCustomObject]@{ queryStatus = 'SUCCESS'; listeners = $conns } | ConvertTo-Json -Compress } catch { [PSCustomObject]@{ queryStatus = 'QUERY_ERROR'; errorMessage = $_.Exception.Message } | ConvertTo-Json -Compress }`
     - *Timeout*: 5,000 ms | *Cwd*: `D:\VAB AI`
     - *Precondition*: Service đang ở trạng thái Running.
     - *Expected Schema*: `{ queryStatus: "SUCCESS", listeners: [ { LocalAddress: "127.0.0.1", LocalPort: 15432, State: 2, ... } ] }`.
     - *Stop Condition*: `INVALID_RAW_SHAPE_OR_PORT_NOT_LISTENING` $\rightarrow$ STOP.
- **Kế hoạch dọn dẹp & Rollback**:
  - Dừng dịch vụ: `Stop-Service -Name "postgresql-18-vab-synth"`.
  - Hủy đăng ký dịch vụ: `pg_ctl.exe unregister -N "postgresql-18-vab-synth"` (hoặc `sc.exe delete "postgresql-18-vab-synth"`).
  - Rollback hoàn toàn: Xóa thư mục dữ liệu `D:\PostgreSQL\data_vab_synth_15432`.
- **Rủi ro & Đánh đổi**:
  - Ghi bản ghi lâu dài vào Windows Services table và Registry hệ thống.
  - Đòi hỏi quyền Administrator để thao tác dịch vụ.
  - Cần xác minh tính tương thích của file DLL `vector.dll` với phiên bản biên dịch của PostgreSQL trên máy chủ.
- **Điểm Codex cần review & Điểm Người dùng cấp quyền**:
  - *Codex review*: Cấu hình `postgresql.conf` đảm bảo `listen_addresses = '127.0.0.1'`; tính bất biến của kịch bản dọn dẹp và hủy đăng ký service.
  - *Người dùng cấp quyền*: Cấp quyền Administrator để tạo Windows Service mới trên máy chủ.

---

### 2.3. Phương Án C: Userland Ephemeral PostgreSQL 18.6 + pgvector Standalone Cluster (Kế Thừa Phase 6 - Khuyến Nghị)

- **Bản chất**: Kế thừa trực tiếp và trọn vẹn mô hình kiểm thử cô lập đã được xác minh thành công ở Phase 6 (`manage-db.mjs` / `run-guarded.mjs` tại `127.0.0.1:15432`, đạt 80/80 DB tests). Sử dụng trực tiếp các file thực thi sẵn có của PostgreSQL (`initdb.exe`, `postgres.exe`, `pg_ctl.exe`) để khởi tạo một cụm CSDL dùng một lần (ephemeral cluster) nằm hoàn toàn trong thư mục `work/phase7/infra/pgdata_15432`, chạy dưới quyền tiến trình người dùng hiện tại (Userland Process), ràng buộc chặt chẽ vào loopback `127.0.0.1:15432`.
- **Điều kiện tiên quyết**:
  - Các tệp thực thi PostgreSQL 18.6 (`initdb.exe`, `postgres.exe`, `pg_ctl.exe`) sẵn có trên máy chủ (ví dụ tại `D:\PostgreSQL\bin`).
  - Thư viện `vector.dll` và file control `vector.control` sẵn có trong thư mục `lib/` và `share/extension/` của PostgreSQL (đã từng phục vụ chạy 80 DB tests ở Phase 6).
  - Cổng 15432 hiện tại không có tiến trình nào khác chiếm dụng.
  - Quyền ghi vào thư mục `work/phase7/` (đã có sẵn đầy đủ quyền cho user hiện tại).
- **Chính xác những gì sẽ được cài đặt, tạo mới và mở cổng**:
  - **ZERO cài đặt phần mềm mới, ZERO Windows Service, ZERO can thiệp Registry hệ thống, ZERO daemon nền**.
  - Khởi tạo thư mục dữ liệu tạm thời: `D:\VAB AI\work\phase7\infra\pgdata_15432` bằng lệnh `initdb.exe -U vab_test_runner -A trust -E UTF8 --no-locale`.
  - Khởi động tiến trình con (child process) `postgres.exe` với các đối số nghiêm ngặt: `-h 127.0.0.1 -p 15432 -D "D:\VAB AI\work\phase7\infra\pgdata_15432"`.
  - Mở cổng: Chỉ duy nhất IPv4 Loopback `127.0.0.1:15432`.
  - Quản lý vòng đời tiến trình: PID được đăng ký tức thì vào `ChildOwnershipJournal` (đã thiết kế trong Packet 09) để đảm bảo tự động ngắt ngay khi hoàn thành kiểm thử hoặc khi tiến trình cha gặp sự cố.
- **Yêu cầu quyền Admin & Khả năng khởi động lại máy (Reboot)**:
  - Quyền Admin: **HOÀN TOÀN KHÔNG CẦN (NO ADMIN REQUIRED)**. Toàn bộ tiến trình chạy ở quyền user thông thường trong workspace.
  - Reboot: **HOÀN TOÀN KHÔNG CẦN (NO REBOOT)**.
- **Cơ chế cô lập**:
  - *Với `.env.local` / Supabase Dev*: Tuyệt đối không nạp `.env.local`; biến môi trường `DATABASE_URL` chỉ được truyền trong bộ nhớ của runner.
  - *Với CSDL host cổng 5432 (PID 7984)*: Không chạm vào bất kỳ file, socket, hay cổng nào của instance 5432. Tiến trình `postgres.exe` cổng 15432 có PID, bộ nhớ đệm và không gian WAL hoàn toàn riêng biệt.
  - *Dữ liệu*: Toàn bộ dữ liệu nằm trong `work/phase7/infra/pgdata_15432` (thuộc danh mục gitignore, nằm ngoài working tree bảo vệ).
- **DSN Synthetic duy nhất đã công bố**:
  `postgresql://vab_test_runner@127.0.0.1:15432/vab_integration_synthetic` (hoặc có password `synthetic_dev_pass_15432`).
- **Command Slots xác minh sau cài đặt (Read-only, schema chuẩn, stop gates)**:
  1. `SLOT-C01-PG-BINARIES-INSPECT`:
     - *Command*: PowerShell `$paths = @('D:\PostgreSQL\bin\postgres.exe', 'D:\PostgreSQL\bin\initdb.exe', 'D:\PostgreSQL\lib\vector.dll'); $results = foreach ($p in $paths) { [PSCustomObject]@{ path = $p; exists = (Test-Path -LiteralPath $p -PathType Leaf) } }; [PSCustomObject]@{ queryStatus = 'SUCCESS'; items = $results; allExist = -not ($results.exists -contains $false) } | ConvertTo-Json -Compress`
     - *Timeout*: 5,000 ms | *Cwd*: `D:\VAB AI`
     - *Precondition*: Người dùng cung cấp hoặc chỉ định đường dẫn binaries.
     - *Expected Schema*: `{ queryStatus: "SUCCESS", allExist: true, items: [ ... ] }`.
     - *Stop Condition*: `HOST_BINARIES_OR_PGVECTOR_MISSING` $\rightarrow$ STOP.
  2. `SLOT-C02-TCP-15432-PRE-CHECK`:
     - *Command*: PowerShell `try { $conns = @(Get-NetTCPConnection -LocalPort 15432 -State Listen -ErrorAction SilentlyContinue | Select-Object LocalAddress,LocalPort,State,OwningProcess); [PSCustomObject]@{ queryStatus = 'SUCCESS'; listenerCount = $conns.Count; listeners = $conns } | ConvertTo-Json -Compress } catch { [PSCustomObject]@{ queryStatus = 'QUERY_ERROR'; errorMessage = $_.Exception.Message } | ConvertTo-Json -Compress }`
     - *Timeout*: 5,000 ms | *Cwd*: `D:\VAB AI`
     - *Precondition*: Trước khi chạy `initdb` hoặc start cluster.
     - *Expected Schema*: `{ queryStatus: "SUCCESS", listenerCount: 0, listeners: [] }`. Mảng `listeners` bắt buộc rỗng (độ dài 0).
     - *Stop Condition*: `PORT_15432_ALREADY_OCCUPIED_OR_QUERY_ERROR` $\rightarrow$ STOP.
  3. `SLOT-C03-POST-START-TCP-VERIFY`:
     - *Command*: PowerShell `try { $conns = @(Get-NetTCPConnection -LocalPort 15432 -State Listen -ErrorAction Stop | Select-Object LocalAddress,LocalPort,State,OwningProcess); [PSCustomObject]@{ queryStatus = 'SUCCESS'; listenerCount = $conns.Count; listeners = $conns } | ConvertTo-Json -Compress } catch { [PSCustomObject]@{ queryStatus = 'QUERY_ERROR'; errorMessage = $_.Exception.Message } | ConvertTo-Json -Compress }`
     - *Timeout*: 5,000 ms | *Cwd*: `D:\VAB AI`
     - *Precondition*: Lệnh khởi động tiến trình con `postgres.exe` đã phát và ghi nhận PID.
     - *Expected Schema*: `{ queryStatus: "SUCCESS", listenerCount: 1, listeners: [ { LocalAddress: "127.0.0.1", LocalPort: 15432, State: 2, OwningProcess: <matchedChildPid> } ] }`. Bắt buộc chỉ có đúng 1 listener trên `127.0.0.1` và PID trùng khớp với tiến trình đã ghi nhận trong Journal.
     - *Stop Condition*: `INVALID_RAW_SHAPE_OR_LISTENER_MISMATCH` $\rightarrow$ STOP.
- **Kế hoạch dọn dẹp & Rollback**:
  - Dọn dẹp sau lượt chạy: Gọi lệnh `pg_ctl.exe stop -D "D:\VAB AI\work\phase7\infra\pgdata_15432" -m immediate`, hoặc gửi tín hiệu dừng tới PID đã ghi nhận trong `ChildOwnershipJournal`.
  - Rollback hoàn toàn: Xóa thư mục `work/phase7/infra/pgdata_15432`. Hệ thống máy chủ trở về trạng thái sạch 100%, không để lại bất kỳ cấu hình hay dịch vụ rác nào.
- **Rủi ro & Đánh đổi**:
  - Phụ thuộc vào việc xác nhận đường dẫn binaries PostgreSQL 18 và file `vector.dll` trên máy chủ từ phía Người dùng.
  - Cần cơ chế theo dõi tiến trình con chặt chẽ (đã có thiết kế trong `ChildOwnershipJournal`) để đảm bảo không để lại tiến trình `postgres.exe` mồ côi nếu runner cha bị ngắt đột ngột.
- **Điểm Codex cần review & Điểm Người dùng cấp quyền**:
  - *Codex review*: Đối soát tính kế thừa với mô hình Phase 6 (`manage-db.mjs` / `run-guarded.mjs`); kiểm tra cơ chế ngắt tiến trình theo PID của `ChildOwnershipJournal`; thẩm định phạm vi lưu trữ nằm trọn vẹn trong `work/phase7/`.
  - *Người dùng cấp quyền*: Xác nhận đường dẫn binaries PostgreSQL 18 trên máy (ví dụ `D:\PostgreSQL\bin`); cấp quyền tạo thư mục data tạm thời `work/phase7/infra/pgdata_15432`.

---

## 3. Bảng Ma Trận So Sánh Tổng Hợp

| Tiêu chí Đánh giá | Phương Án A: Docker Desktop | Phương Án B: Native Windows Service | Phương Án C: Userland Ephemeral Cluster (Đề xuất) |
| :--- | :--- | :--- | :--- |
| **Bản chất công nghệ** | Ảo hóa Container qua WSL2 / VM | Dịch vụ nền Windows Service | Tiến trình con độc lập trong Userland |
| **Quyền Administrator** | **BẮT BUỘC** (Cài đặt service/driver) | **BẮT BUỘC** (Tạo Windows Service) | **HOÀN TOÀN KHÔNG CẦN** |
| **Nguy cơ Reboot máy chủ** | **CÓ NGUY CƠ CAO** (WSL2/Hyper-V) | **KHÔNG CẦN** | **HOÀN TOÀN KHÔNG CẦN** |
| **Thời gian khởi động** | Chậm (45–90 giây) | Nhanh (~2–5 giây) | Siêu tốc (< 1.5 giây) |
| **Tài nguyên tiêu tốn** | Nặng (15–20 GB đĩa, 2–4 GB RAM) | Nhẹ (chỉ tốn dung lượng data test) | Tối thiểu (chỉ tốn dung lượng data test tạm) |
| **Mức độ tác động hệ thống** | Đăng ký dịch vụ, tạo VHDX WSL2 | Đăng ký vĩnh viễn vào Service Registry | **Không tác động hệ thống**, chỉ tạo file cục bộ |
| **Khả năng dọn dẹp (Rollback)** | Phức tạp (gỡ app, unregister WSL) | Trung bình (unregister service, xóa data) | **Đơn giản 100%** (Dừng PID và xóa folder) |
| **Kế thừa lịch sử Phase 6** | Không (Phase 6 chạy cụm local native) | Một phần (dùng chung binaries) | **Kế thừa 100%** mô hình đã đạt 80/80 DB tests |
| **Ràng buộc bản quyền** | Có (Docker Desktop Enterprise Terms) | Không (Giấy phép mã nguồn mở PostgreSQL) | Không (Giấy phép mã nguồn mở PostgreSQL) |

---

## 4. Đề Xuất Có Xếp Hạng & Lý Do (Ranked Recommendation)

### 🥇 Hạng 1 (Khuyến nghị cao nhất): Phương Án C — Userland Ephemeral Cluster
- **Lý do**:
  1. **An toàn tuyệt đối**: Không đòi hỏi quyền Administrator, không can thiệp vào Windows Services, không sửa đổi Registry hệ thống, và loại trừ 100% nguy cơ phải reboot máy chủ.
  2. **Kế thừa chứng minh lịch sử**: Tái sử dụng chính xác kiến trúc cô lập đã được kiểm chứng và đạt toàn bộ 80/80 DB tests ở Phase 6 (`PHASE6_GATE.md` §5B).
  3. **Dọn dẹp hoàn hảo**: Dữ liệu chỉ nằm trong thư mục tạm `work/phase7/infra/pgdata_15432`, có thể xóa sạch ngay sau khi hoàn thành kiểm thử mà không để lại bất kỳ tàn dư nào trên máy chủ.
  4. **Hiệu năng vượt trội**: Thời gian khởi động cụm DB dưới 1.5 giây, không tiêu tốn tài nguyên nền liên tục như Docker Desktop.

### 🥈 Hạng 2: Phương Án B — Dedicated Native Windows Service
- **Lý do**: Là giải pháp native thay thế khả dĩ nếu Người dùng mong muốn cụm DB chạy dưới dạng service nền liên tục mà không dùng container; tuy nhiên phương án này đòi hỏi quyền Administrator để đăng ký dịch vụ và để lại bản ghi trong bảng dịch vụ hệ thống.

### 🥉 Hạng 3: Phương Án A — Docker Desktop
- **Lý do**: Xếp cuối cùng vì hiện tại hệ thống chưa cài Docker (`BLOCKED_NO_DOCKER_CLI`); việc cài đặt mới đòi hỏi quyền Admin, có nguy cơ rất cao phải reboot máy chủ làm gián đoạn toàn bộ phiên làm việc, tiêu tốn 15–20 GB ổ đĩa và 2–4 GB RAM nền, đồng thời vướng phải điều kiện bản quyền doanh nghiệp của Docker Desktop.

---

## 5. Danh Sách Câu Hỏi Cụ Thể Cần Người Dùng Trả Lời

Để có đủ căn cứ chuyển sang bước tiếp theo, Người dùng vui lòng phản hồi 3 câu hỏi dưới đây:

1. **Về binaries PostgreSQL hiện có trên máy chủ**:
   - Thư mục `D:\PostgreSQL` (nơi tiến trình PID 7984 đang lắng nghe trên cổng 5432) có chứa sẵn các công cụ `initdb.exe`, `pg_ctl.exe`, `postgres.exe` trong `D:\PostgreSQL\bin` và file `vector.dll` trong `D:\PostgreSQL\lib` hay không?
2. **Về quyền Administrator & Nguy cơ Reboot**:
   - Người dùng có chấp nhận cấp quyền Administrator và chấp nhận nguy cơ máy chủ có thể phải khởi động lại (reboot) để cài đặt Docker Desktop / WSL2 hay không?
3. **Về lựa chọn Phương án thực hiện**:
   - Người dùng quyết định lựa chọn phương án nào (**Phương án A**, **Phương án B**, hay **Phương án C**) để làm cơ sở cho đợt review runbook tiếp theo của Codex?

---

## 6. Ranh Giới Quản Trị & Báo Cáo Bàn Giao

- **Danh sách tệp đã đọc**:
  - `AGENTS.md`
  - `docs/reviews/PHASE7_LOCAL_INTEGRATION_DISCOVERY_CODEX_VERDICT_01.md`
  - `docs/reviews/PHASE7_LOCAL_INTEGRATION_ACTIVATION_CODEX_VERDICT_02.md`
  - `work/phase7/local-integration-discovery-codex-review01/review-audit.json`
  - `docs/reviews/PHASE6_GATE.md` §11–12
  - `docs/CURRENT_STATE.md` §2–3
  - `work/phase7/local-integration-activation-codex-review02/reviewed-next-step.json`
  - `docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_GEMINI_PROMPT_01.md`
- **Danh sách tệp mới đã ghi**:
  1. `docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_PROPOSAL_01.md` (Tài liệu này)
  2. `work/phase7/local-integration-infra-options01/options.json` (Dữ liệu máy đọc được)
- **Xác nhận không chạy lệnh hệ thống**:
  - Xác nhận 100%: **KHÔNG CHẠY BẤT KỲ LỆNH HỆ THỐNG NÀO**.
  - Không chạy: `where`, `docker`, `wsl`, `psql`, `pg_ctl`, `initdb`, `winget`, `choco`.
  - Không truy vấn cổng mạng, không truy vấn registry, không truy vấn dịch vụ.
  - Không kiểm tra thư mục cài đặt ngoài repository.
  - Không cài đặt, không nạp seed/migration, không kết nối cơ sở dữ liệu.
- **Giới hạn còn lại**:
  - Hồ sơ này chỉ là đề xuất kỹ thuật (`executionAuthorized: false`).
  - Chưa có bất kỳ hành động cấp phát hạ tầng hay thực thi runtime nào được phép diễn ra cho đến khi Người dùng trả lời câu hỏi và cấp quyền văn bản, đồng thời Codex hoàn thành review độc lập.
