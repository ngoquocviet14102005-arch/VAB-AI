# Phase 7 Local Integration — Hồ Sơ Đề Xuất & Runbook Phương Án C (Proposal 02)

**Ngày lập**: 14/11/2026 (Asia/Saigon)  
**Tác giả**: Gemini (Senior Integration Engineer)  
**Người đánh giá (Reviewer)**: Claude (Verdict 01 + Addendum)  
**Không gian làm việc (Workspace)**: `D:\VAB AI`  
**Phương án được chọn**: **Phương Án C — Userland Ephemeral Standalone Cluster** (Theo quyết định của Người dùng)  
**Chính sách thực thi (Execution Policy)**: `PROPOSAL_ONLY_ZERO_EXECUTION` (`executionAuthorized: false`, `executed: false`)  
**Tài liệu căn cứ có hiệu lực**:
- Kết luận & Addendum Reviewer: [`docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_CLAUDE_VERDICT_01.md`](PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_CLAUDE_VERDICT_01.md)
- Manifest Plan 05 đã chấp nhận: [`work/phase7/local-integration-preflight05/command-plan-manifest.json`](../../work/phase7/local-integration-preflight05/command-plan-manifest.json)
- Báo cáo nền Proposal 01: [`docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_PROPOSAL_01.md`](PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_PROPOSAL_01.md)
- Schema khởi tạo gốc: [`drizzle/0000_phase_1_foundation.sql`](../../drizzle/0000_phase_1_foundation.sql) (dòng 2: `CREATE EXTENSION IF NOT EXISTS "vector"`)  
**Artifact máy đọc được đi kèm**: [`work/phase7/local-integration-infra-options02/runbook-c.json`](../../work/phase7/local-integration-infra-options02/runbook-c.json)

---

## 1. Bối Cảnh, Quyết Định Người Dùng & Các Quan Sát Đã Ghi Nhận

1. **Quyết định của Người dùng**:
   - Người dùng đã chính thức lựa chọn **Phương án C** (Cụm cơ sở dữ liệu PostgreSQL userland, cổng loopback `127.0.0.1:15432`, không đăng ký Windows Service, không sử dụng Docker, không đòi hỏi quyền Administrator và không reboot máy chủ).
2. **Các sự kiện và hiện trạng đã được Reviewer (Claude) ghi nhận thực tế (read-only)**:
   - **Thư mục `D:\PostgreSQL`**: Đây là **thư mục DATA** của cụm CSDL host đang chạy trên cổng 5432 (tiến trình PID 7984), chứa `PG_VERSION`=18, `base`, `global`, `pg_hba.conf`, **hoàn toàn KHÔNG có thư mục `bin/`**. Thư mục này thuộc diện bảo vệ nghiêm ngặt (`OUT_OF_SCOPE_PROTECTED`) — tuyệt đối không truy cập, không đọc nội dung, không ghi dữ liệu.
   - **Binaries PostgreSQL 18.6**: Tọa lạc tại thư mục cài đặt hệ thống `C:\Program Files\PostgreSQL\18\bin` (gồm đầy đủ `postgres.exe`, `initdb.exe`, `pg_ctl.exe`, `psql.exe`).
   - **Hiện trạng extension `pgvector`**: Chưa được cài đặt trong `C:\Program Files\PostgreSQL\18` (không có `vector.dll` trong `lib/`, không có `vector.control` trong `share/extension/`), và không tìm thấy bản phân phối nào trong kho mã `D:\VAB AI`.
   - **Rào cản quyền Admin**: Việc ghi file hoặc cài đặt extension vào `C:\Program Files\` bắt buộc phải có quyền Administrator. Do đó, để giữ vững cam kết "Phương án C không cần quyền Admin", hệ thống bắt buộc phải vận hành trên một **bản sao binaries trong không gian Userland**.
3. **Mục tiêu của Proposal 02**:
   - Xây dựng một **Runbook thực thi chi tiết** cho Phương án C, giải quyết triệt để bài toán thiếu `pgvector` mà không cần quyền Admin.
   - Sửa chữa toàn diện 8 điểm lưu ý (findings) **IO-01 đến IO-08** theo đúng yêu cầu tại [Claude Verdict 01](PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_CLAUDE_VERDICT_01.md).
   - Thiết lập đầy đủ các command slots (kèm schema, timeout, điều kiện dừng) cho mọi bước biến đổi và vòng đời CSDL.
   - Phân định rõ thứ tự từng chặng (stages) và các điểm quyết định Người dùng cần cấp quyền văn bản riêng trước khi thực thi.

---

## 2. Giải Quyết Bài Toán `pgvector` Không Cần Quyền Administrator

Do file migration nền tảng `drizzle/0000_phase_1_foundation.sql` (dòng 2) yêu cầu bắt buộc:
```sql
CREATE EXTENSION IF NOT EXISTS "vector";
```
Phương án C chỉ khả thi khi cụm PostgreSQL 18.6 có khả năng nạp thư viện `vector.dll`. Để thực hiện điều này mà **không cần quyền Administrator**:

### 2.1. Kiến Trúc Bản Sao Binaries Trong Userland (Userland Binary Replica)
Sao chép các thư mục thực thi cần thiết (`bin/`, `lib/`, `share/`) từ `C:\Program Files\PostgreSQL\18\` sang một thư mục độc lập thuộc quyền sở hữu của người dùng hiện tại (Userland).

**So sánh và lựa chọn vị trí thư mục Userland:**
- **Lựa chọn 1 (Khuyến nghị số 1): `D:\VAB AI-infra\pg18\`** (Nằm ngoài repo `D:\VAB AI`):
  - *Ưu điểm*: Cách ly hoàn toàn khỏi cây thư mục Git. Không gây ô nhiễm `git status`, không có nguy cơ lọt hàng nghìn file nhị phân vào Git commit, và **hoàn toàn không cần sửa đổi file `.gitignore`** (vốn là file kho mã được bảo vệ nghiêm ngặt).
  - *Nhược điểm*: Nằm ở thư mục đồng cấp trên ổ đĩa `D:\`.
- **Lựa chọn 2: `D:\VAB AI\work\phase7\infra\pg18\`** (Nằm trong repo):
  - *Phân tích*: Reviewer đã kiểm tra `git check-ignore` (Finding IO-04) và xác nhận thư mục `work/` **chưa nằm trong `.gitignore`**. Nếu copy binaries và tạo data dir tại đây, hàng nghìn file sẽ hiện lên trong `git status` và có nguy cơ bị `git add` nhầm. Để khắc phục, bắt buộc phải có một hành động xin phép Người dùng để sửa `.gitignore` thêm rule `work/`.
- **Kết luận**: Hồ sơ này **chọn Lựa chọn 1 (`D:\VAB AI-infra\`) làm vị trí mặc định**, đảm bảo 100% tính toàn vẹn của kho mã Git và không cần sửa `.gitignore`.

### 2.2. Nguồn Cung Cấp & Quy Trình Nạp `pgvector` Tương Thích
Các tệp cần thiết của extension `pgvector` cho Windows x64:
- `lib/vector.dll` (~150–300 KB): Thư viện C biên dịch liên kết động.
- `share/extension/vector.control` (~1 KB): Tệp khai báo thông tin extension.
- `share/extension/vector--*.sql` (ví dụ `vector--0.8.0.sql` hoặc `vector--0.7.4.sql`, ~40–80 KB): Script định nghĩa kiểu dữ liệu và hàm toán tử vector.

**3 Nguồn khả dĩ để có được `pgvector` cho PostgreSQL 18.6 x64:**
1. **Nguồn 1 (Ưu tiên cao nhất - Bản lưu trữ từ Phase 6)**: Ở Phase 6, hệ thống đã từng chạy thành công cụm PostgreSQL 18.6 + pgvector 0.8.7. Người dùng có thể đã lưu trữ gói nhị phân này tại một thư mục cục bộ. Nếu có, Người dùng chỉ cần cung cấp đường dẫn hoặc copy vào thư mục chuẩn bị.
2. **Nguồn 2 (Release dựng sẵn từ cộng đồng / CI uy tín)**: Tải bản nhị phân dựng sẵn (pre-built binary) cho Windows x64 từ release chính thức của pgvector hoặc workflow CI GitHub Actions có chữ ký/mã băm đã kiểm chứng.
3. **Nguồn 3 (Tự biên dịch từ mã nguồn - Build from source)**: Biên dịch từ mã nguồn repo `pgvector/pgvector` bằng MSVC C++ Build Tools (`nmake`) sử dụng header từ `C:\Program Files\PostgreSQL\18\include` và thư viện liên kết `postgres.lib`. Phương án này đòi hỏi máy chủ đã có sẵn công cụ phát triển C++.

**Nguyên tắc cấp quyền nghiêm ngặt đối với `pgvector`:**
- **Trợ lý tuyệt đối KHÔNG tự ý tải file từ Internet**: Mỗi lần tiếp nhận, tải hoặc sao chép file extension là một hành động độc lập cần Người dùng cấp quyền riêng.
- Trong hồ sơ và lệnh thực thi, phải ghi rõ: Tên file chính xác, Nguồn gốc xuất xứ, Kích thước dự kiến, Cách kiểm tra mã băm SHA256, và Ai là người thực hiện (Người dùng tự copy hoặc cấp lệnh cho trợ lý).
- **Tuyên bố tính khả thi**: Nếu không có sẵn file nhị phân `vector.dll` tương thích và Người dùng không có công cụ biên dịch, Phương án C sẽ tạm thời bị chặn (BLOCKED) tại chặng nạp extension.

---

## 3. Khắc Phục Toàn Diện 8 Findings (IO-01 Đến IO-08)

| Mã Finding | Mức Độ | Nội Dung Yêu Cầu & Cách Khắc Phục Trong Proposal 02 |
| :--- | :---: | :--- |
| **IO-01** | **P1** | **Đồng nhất duy nhất một DSN chuẩn theo Plan 05**: Loại bỏ hoàn toàn DSN mang password `synthetic_dev_pass_15432` hoặc phát biểu "hoặc có password...". Sử dụng chuẩn xác một DSN duy nhất khớp với `command-plan-manifest.json` của Plan 05:<br>`postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic` |
| **IO-02** | **P1** | **Khắc phục triệt để lỗi fail-open tại `SLOT-C05` (trước là C02)**: Thay thế hoàn toàn `-ErrorAction SilentlyContinue` bằng `-ErrorAction Stop`. Lệnh được bọc trong khối `try/catch` có cấu trúc. Schema yêu cầu rõ ràng: chỉ khi truy vấn thành công và mảng `listeners` rỗng (`listenerCount: 0, listeners: []`) mới xác nhận cổng rảnh. Mọi lỗi cmdlet đều trả về `queryStatus: 'QUERY_ERROR'` hoặc `UNKNOWN_INVALID_RAW_SHAPE` và kích hoạt dừng ngay lập tức. |
| **IO-03** | **P2** | **Loại bỏ phát biểu "kế thừa 100% Phase 6"**: Ghi nhận thực tế rằng thư mục `work/phase6-live/` không còn trong repo và DB cũ mang tên `vab_phase6_test`. Sửa lại chính xác thành: *"Kế thừa mô hình kiến trúc kiểm thử cô lập trên cổng 15432 tương tự Phase 6, nhưng đây là một cụm CSDL mới (`vab_integration_synthetic`), cần được dựng lại từ đầu và kiểm chứng độc lập"*. |
| **IO-04** | **P2** | **Sửa khẳng định sai về gitignore**: Không tuyên bố thư mục data thuộc diện gitignore khi file `.gitignore` chưa có rule. Khắc phục bằng cách đặt toàn bộ binaries và data tại `D:\VAB AI-infra\` (ngoài repo `D:\VAB AI`), loại trừ 100% nguy cơ ô nhiễm Git mà không cần sửa file `.gitignore`. |
| **IO-05** | **P2** | **Bổ sung đầy đủ 16 command slots cho mọi bước thay đổi**: Thiết kế chi tiết từ kiểm tra binaries nguồn, copy binaries, nạp pgvector, kiểm tra cổng rảnh, initdb, cấu hình cluster, start postgres, kiểm tra listener, tạo role/DB, cài extension vector, chạy migration Drizzle 0000–0008, nạp seed, đến dừng cụm và dọn dẹp. Khớp auth giữa `initdb -A scram-sha-256` và DSN có password `SyntheticDevOnly!2026`. |
| **IO-06** | **P3** | **Khai báo trung thực về các lệnh đã chạy**: Không phát biểu "100% không chạy lệnh" sai thực tế. Báo cáo ghi nhận rõ ràng lệnh nội bộ `node -e` đã chạy để tính toán mã băm SHA256 phục vụ đối soát bàn giao. |
| **IO-07** | **P1** | **Đính chính vị trí binaries và bảo vệ `D:\PostgreSQL`**: Ghi nhận đúng quan sát của Claude: `D:\PostgreSQL` là thư mục DATA của tiến trình PID 7984 (cổng 5432), thuộc diện bảo vệ nghiêm ngặt `OUT_OF_SCOPE_PROTECTED`, tuyệt đối không đụng tới. Binaries nguồn thực sự nằm ở `C:\Program Files\PostgreSQL\18\bin`. |
| **IO-08** | **P1** | **Giải quyết thiếu `pgvector` không cần Admin**: Xây dựng giải pháp sao chép binaries sang Userland và bổ sung `vector.dll` vào thư mục userland với quy trình phê duyệt nguồn và kiểm tra mã băm SHA256 độc lập. |

---

## 4. Lộ Trình Phân Chặng (Stages) & Quy Trình Cấp Quyền Văn Bản

Quá trình triển khai và vận hành Phương án C được chia thành **7 chặng tuần tự**. Mỗi chặng bắt buộc phải có văn bản phê duyệt của Người dùng trước khi thực thi:

```mermaid
flowchart TD
    S0["Chặng 0: Khảo Sát & Xác Nhận Nguồn Binaries (Read-Only)"] -->|Người dùng duyệt vị trí| S1["Chặng 1: Sao Chép Binaries & Tích Hợp pgvector Vào Userland"]
    S1 -->|Người dùng duyệt nạp pgvector| S2["Chặng 2: Khởi Tạo CSDL Cô Lập & Khởi Động Tiến Trình Loopback"]
    S2 -->|Người dùng duyệt khởi động| S3["Chặng 3: Tạo Role, Database & Kích Hoạt Extension vector"]
    S3 -->|Người dùng duyệt tạo DB| S4["Chặng 4: Áp Dụng Drizzle Migrations (0000–0008) & Seed Data"]
    S4 -->|Người dùng duyệt nạp data| S5["Chặng 5: Chạy Smoke Verification Sẵn Sàng Bàn Giao Journeys"]
    S5 -->|Hoàn tất kiểm thử T263| S6["Chặng 6: Dừng Tiến Trình & Dọn Dẹp Hoàn Trả (Teardown)"]
```

### Chi tiết các chặng:
1. **Chặng 0: Khảo sát & Chuẩn bị Môi trường Userland (Read-Only)**
   - *Mục tiêu*: Xác nhận sự tồn tại của `postgres.exe`, `initdb.exe`, `pg_ctl.exe` tại `C:\Program Files\PostgreSQL\18\bin`.
   - *Quyền cần cấp*: Quyền đọc workspace và kiểm tra sự tồn tại của thư mục nguồn.
2. **Chặng 1: Sao Chép Binaries & Tích Hợp Thư Viện pgvector Vào Userland**
   - *Mục tiêu*: Sao chép `bin/`, `lib/`, `share/` sang `D:\VAB AI-infra\pg18\`; triển khai `vector.dll`, `vector.control`, `vector--*.sql` vào bản sao userland.
   - *Quyền cần cấp*: Quyền tạo thư mục `D:\VAB AI-infra\`, quyền copy binaries và quyền triển khai gói pgvector đã được xác minh SHA256.
3. **Chặng 2: Khởi Tạo Cụm CSDL Cô Lập & Khởi Động Tiến Trình Loopback**
   - *Mục tiêu*: Chạy `initdb.exe` với auth `scram-sha-256`, ghi file cấu hình chỉ bind `127.0.0.1:15432`, khởi động `postgres.exe` qua `pg_ctl.exe start` và ghi nhận PID vào `ChildOwnershipJournal`.
   - *Quyền cần cấp*: Quyền khởi tạo thư mục data tạm thời `pgdata_15432` và quyền spawn tiến trình nền.
4. **Chặng 3: Tạo Role, Database & Kích Hoạt Extension vector**
   - *Mục tiêu*: Tạo role `vab_test_runner` với password `SyntheticDevOnly!2026`, tạo database `vab_integration_synthetic`, kích hoạt `CREATE EXTENSION IF NOT EXISTS vector;` và đối soát `extversion`.
   - *Quyền cần cấp*: Quyền thực thi các câu lệnh DDL/DCL khởi tạo quyền và database.
5. **Chặng 4: Áp Dụng Drizzle Migrations & Seed Dữ Liệu Synthetic**
   - *Mục tiêu*: Chạy `node scripts/migrate.mjs` (nạp 9 migration 0000–0008) và nạp dữ liệu synthetic qua `scripts/seed-phase5b.ts` trỏ vào DSN cổng 15432.
   - *Quyền cần cấp*: Quyền nạp schema và nạp fixture dữ liệu vào CSDL synthetic.
6. **Chặng 5: Chạy Smoke Verification & Sẵn Sàng Bàn Giao Journeys**
   - *Mục tiêu*: Xác minh tính sẵn sàng của CSDL phục vụ cho nhiệm vụ T263 và các kịch bản kiểm thử giao diện Playwright E2E.
   - *Quyền cần cấp*: Nghiệm thu tầng CSDL trước khi mở luồng kiểm thử giao diện.
7. **Chặng 6: Dừng Cụm CSDL & Dọn Dẹp Hoàn Trả (Teardown)**
   - *Mục tiêu*: Dừng tiến trình `postgres.exe` qua `pg_ctl stop -m immediate` và xóa thư mục dữ liệu `pgdata_15432`.
   - *Quyền cần cấp*: Quyền ngắt tiến trình con và xóa dữ liệu tạm thời.

---

## 5. Bảng Danh Mục 16 Command Slots Chi Tiết

Toàn bộ 16 command slots được thiết kế với tiêu chuẩn khắt khe: thực thi trực tiếp qua binary (`shell: false`), có timeout hữu hạn, precondition tường minh, schema đầu ra bắt buộc và Stop Gate fail-closed:

| Mã Slot | Chặng | Lệnh & Tham Số Thực Thi (CLI / Executable) | Cwd & Timeout | Precondition & Expected Output Schema | Stop Condition & Quyền Cần Cấp |
| :--- | :---: | :--- | :---: | :--- | :--- |
| **`SLOT-C00`** | Chặng 0 | `powershell -NoProfile -Command "$files = @('C:\Program Files\PostgreSQL\18\bin\postgres.exe', 'C:\Program Files\PostgreSQL\18\bin\initdb.exe', ...); ..."` | `D:\VAB AI`<br>5,000 ms | **Pre**: Reviewer observation.<br>**Schema**: `{ queryStatus: "SUCCESS", allExist: true }` | **Dừng nếu**: `SOURCE_BINARIES_MISSING`<br>*Quyền*: Read-only workspace. |
| **`SLOT-C01`** | Chặng 1 | `powershell -NoProfile -Command "New-Item -ItemType Directory -Path 'D:\VAB AI-infra\pg18\bin', ... -Force"` | `D:\VAB AI`<br>5,000 ms | **Pre**: Người dùng duyệt vị trí `D:\VAB AI-infra\`.<br>**Schema**: `{ queryStatus: "SUCCESS", created: true }` | **Dừng nếu**: `USERLAND_DIR_CREATION_FAILED`<br>*Quyền*: Stage 1 Userland Copy Auth. |
| **`SLOT-C02`** | Chặng 1 | `robocopy.exe "C:\Program Files\PostgreSQL\18" "D:\VAB AI-infra\pg18" /E /XF *.pdb /R:1 /W:1 /NP /NJH /NJS` | `D:\VAB AI`<br>30,000 ms | **Pre**: `SLOT-C01` PASS.<br>**Schema**: Exit code $\in [0, 1, 2, 3]$ (Robocopy success). | **Dừng nếu**: `ROBOCOPY_FATAL_ERROR` (exit $\ge 8$)<br>*Quyền*: Stage 1 Userland Copy Auth. |
| **`SLOT-C03`** | Chặng 1 | `powershell -NoProfile -Command "Copy-Item 'D:\VAB AI-infra\dist\pgvector\vector.dll' 'D:\VAB AI-infra\pg18\lib\' -Force; ..."` | `D:\VAB AI`<br>5,000 ms | **Pre**: Người dùng đã duyệt nguồn và hash pgvector.<br>**Schema**: `{ queryStatus: "SUCCESS", deployed: true }` | **Dừng nếu**: `PGVECTOR_DEPLOYMENT_FAILED`<br>*Quyền*: Stage 1 pgvector Install Auth. |
| **`SLOT-C04`** | Chặng 1 | `powershell -NoProfile -Command "$p = @('...postgres.exe', '...vector.dll', '...vector.control'); ..."` | `D:\VAB AI`<br>5,000 ms | **Pre**: `SLOT-C02` và `SLOT-C03` hoàn tất.<br>**Schema**: `{ queryStatus: "SUCCESS", allReady: true }` | **Dừng nếu**: `USERLAND_VERIFICATION_FAILED`<br>*Quyền*: Read-only workspace. |
| **`SLOT-C05`** | Chặng 2 | `powershell -NoProfile -Command "try { $conns = @(Get-NetTCPConnection -LocalPort 15432 -State Listen -ErrorAction Stop); ... } catch { ... }"` | `D:\VAB AI`<br>5,000 ms | **Pre**: Trước khi chạy `initdb`.<br>**Schema**: `{ queryStatus: "SUCCESS", listenerCount: 0, listeners: [] }` | **Dừng nếu**: `PORT_15432_OCCUPIED_OR_ERROR`<br>*Quyền*: Read-only workspace. |
| **`SLOT-C06`** | Chặng 2 | `D:\VAB AI-infra\pg18\bin\initdb.exe -D "D:\VAB AI-infra\pgdata_15432" -U postgres -A scram-sha-256 --pwfile=... -E UTF8 --no-locale` | `D:\VAB AI`<br>30,000 ms | **Pre**: `SLOT-C04` PASS và `SLOT-C05` listenerCount = 0.<br>**Schema**: Exit code = 0. | **Dừng nếu**: `INITDB_FAILED`<br>*Quyền*: Stage 2 Initdb & Spawn Auth. |
| **`SLOT-C07`** | Chặng 2 | `powershell -NoProfile -Command "Add-Content '...postgresql.conf' 'listen_addresses = 127.0.0.1\nport = 15432...'; ..."` | `D:\VAB AI`<br>5,000 ms | **Pre**: `SLOT-C06` PASS.<br>**Schema**: `{ queryStatus: "SUCCESS", configured: true }` | **Dừng nếu**: `CONFIGURATION_FAILED`<br>*Quyền*: Stage 2 Initdb & Spawn Auth. |
| **`SLOT-C08`** | Chặng 2 | `D:\VAB AI-infra\pg18\bin\pg_ctl.exe start -D "D:\VAB AI-infra\pgdata_15432" -l "...\server.log" -o "-h 127.0.0.1 -p 15432"` | `D:\VAB AI`<br>15,000 ms | **Pre**: `SLOT-C07` PASS.<br>**Schema**: Exit code = 0. Ghi nhận PID vào Journal. | **Dừng nếu**: `PG_CTL_START_FAILED`<br>*Quyền*: Stage 2 Initdb & Spawn Auth. |
| **`SLOT-C09`** | Chặng 2 | `powershell -NoProfile -Command "try { $conns = @(Get-NetTCPConnection -LocalPort 15432 -State Listen -ErrorAction Stop); ... } catch { ... }"` | `D:\VAB AI`<br>5,000 ms | **Pre**: `SLOT-C08` PASS.<br>**Schema**: `{ listenerCount: 1, listeners: [ { LocalAddress: "127.0.0.1", ... } ] }` | **Dừng nếu**: `LISTENER_NOT_BOUND_OR_INVALID_SHAPE`<br>*Quyền*: Read-only workspace. |
| **`SLOT-C10`** | Chặng 3 | `D:\VAB AI-infra\pg18\bin\psql.exe -h 127.0.0.1 -p 15432 -U postgres -d postgres -c "CREATE ROLE vab_test_runner WITH LOGIN PASSWORD 'SyntheticDevOnly!2026' SUPERUSER; CREATE DATABASE vab_integration_synthetic OWNER vab_test_runner;"` | `D:\VAB AI`<br>10,000 ms | **Pre**: `SLOT-C09` PASS.<br>**Schema**: Exit code = 0. | **Dừng nếu**: `ROLE_OR_DB_CREATION_FAILED`<br>*Quyền*: Stage 3 Schema & DB Init Auth. |
| **`SLOT-C11`** | Chặng 3 | `D:\VAB AI-infra\pg18\bin\psql.exe -h 127.0.0.1 -p 15432 -U vab_test_runner -d vab_integration_synthetic -c "CREATE EXTENSION IF NOT EXISTS vector; SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';"` | `D:\VAB AI`<br>10,000 ms | **Pre**: `SLOT-C10` PASS.<br>**Schema**: Output chứa chuỗi `vector` và `0.8.` (exit code 0). | **Dừng nếu**: `PGVECTOR_INSTALL_OR_VERSION_FAILED`<br>*Quyền*: Stage 3 Schema & DB Init Auth. |
| **`SLOT-C12`** | Chặng 4 | `node scripts/migrate.mjs`<br>*(Env: DATABASE_URL=postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic)* | `D:\VAB AI`<br>30,000 ms | **Pre**: `SLOT-C11` PASS.<br>**Schema**: Exit code = 0 (áp dụng 9 migrations 0000–0008). | **Dừng nếu**: `MIGRATIONS_FAILED`<br>*Quyền*: Stage 4 Migrate & Seed Auth. |
| **`SLOT-C13`** | Chặng 4 | `node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/seed-phase5b.ts`<br>*(Env: DATABASE_URL=...)* | `D:\VAB AI`<br>30,000 ms | **Pre**: `SLOT-C12` PASS.<br>**Schema**: Exit code = 0 (nạp 26 skeleton, 6 pilot demo, policies). | **Dừng nếu**: `SEED_FAILED`<br>*Quyền*: Stage 4 Migrate & Seed Auth. |
| **`SLOT-C14`** | Chặng 6 | `D:\VAB AI-infra\pg18\bin\pg_ctl.exe stop -D "D:\VAB AI-infra\pgdata_15432" -m immediate` | `D:\VAB AI`<br>10,000 ms | **Pre**: Hoàn tất kiểm thử hoặc kích hoạt teardown.<br>**Schema**: Exit code = 0. | **Dừng nếu**: `STOP_CLUSTER_FAILED`<br>*Quyền*: Stage 6 Teardown Auth. |
| **`SLOT-C15`** | Chặng 6 | `powershell -NoProfile -Command "Remove-Item -Path 'D:\VAB AI-infra\pgdata_15432' -Recurse -Force"` | `D:\VAB AI`<br>10,000 ms | **Pre**: `SLOT-C14` PASS (tiến trình đã dừng).<br>**Schema**: `{ queryStatus: "SUCCESS", cleaned: true }` | **Dừng nếu**: `CLEANUP_FAILED`<br>*Quyền*: Stage 6 Teardown Auth. |

---

## 6. Danh Sách Quyết Định Cụ Thể Người Dùng Cần Đưa Ra

Để kích hoạt chặng thực thi đầu tiên, Người dùng vui lòng đưa ra quyết định bằng văn bản đối với 3 nội dung sau:

1. **Về vị trí thư mục Userland**:
   - Người dùng có chấp thuận tạo thư mục `D:\VAB AI-infra\` (ngoài repo) để lưu trữ bản sao binaries và data dir nhằm bảo vệ 100% Git working tree hay không?  
     *(Khuyến nghị: CHẤP THUẬN để tránh sửa `.gitignore`).*
2. **Về nguồn cung cấp gói nhị phân `pgvector`**:
   - Người dùng sẽ tự cung cấp bộ 3 file (`vector.dll`, `vector.control`, `vector--*.sql`) từng dùng ở Phase 6, hay phê duyệt kịch bản tải bản dựng sẵn (pre-built) từ release CI GitHub Actions của cộng đồng với mã băm SHA256 được đối soát trước?
3. **Về cơ chế cấp quyền theo từng chặng**:
   - Người dùng xác nhận nguyên tắc cấp quyền tuần tự từng chặng (Chặng 0 $\rightarrow$ Chặng 1 $\rightarrow$ Chặng 2 $\rightarrow$ ...)?

---

## 7. Ranh Giới Quản Trị & Báo Cáo Bàn Giao

- **Danh sách tệp đã đọc**:
  - `AGENTS.md`
  - `docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_CLAUDE_VERDICT_01.md`
  - `docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_PROPOSAL_01.md`
  - `work/phase7/local-integration-preflight05/command-plan-manifest.json`
  - `docs/reviews/PHASE7_LOCAL_INTEGRATION_DISCOVERY_CODEX_VERDICT_01.md`
  - `drizzle/0000_phase_1_foundation.sql` (dòng 2)
  - `work/phase7/local-integration-infra-options01/options.json`
- **Danh sách tệp mới đã ghi**:
  1. `docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_PROPOSAL_02.md` (Tài liệu này)
  2. `work/phase7/local-integration-infra-options02/runbook-c.json` (Manifest Runbook máy đọc được)
- **Khai báo minh bạch về các lệnh đã chạy**:
  - Không chạy bất kỳ lệnh hệ thống thăm dò hay can thiệp: không `where`, `docker`, `wsl`, `psql`, `pg_ctl`, `initdb`, `winget`, `choco`, `Get-NetTCPConnection`, `Test-Path` ngoài repo; không đọc nội dung `D:\PostgreSQL` hay `C:\Program Files\PostgreSQL`.
  - *Chỉ chạy duy nhất*: 01 lệnh nội bộ `node -e` để tính toán mã băm SHA256 của 2 artifact mới phục vụ việc bàn giao.
- **Giới hạn còn lại**:
  - Bản hồ sơ này chỉ là đề xuất kỹ thuật (`executionAuthorized: false`, `executed: false`).
  - Chưa có bất kỳ hành vi sao chép file, cài đặt extension, khởi tạo CSDL hay mở cổng nào được phép diễn ra cho đến khi Người dùng trả lời câu hỏi và cấp quyền chính thức bằng văn bản cho từng chặng, đồng thời Reviewer (Claude) hoàn thành review độc lập.
