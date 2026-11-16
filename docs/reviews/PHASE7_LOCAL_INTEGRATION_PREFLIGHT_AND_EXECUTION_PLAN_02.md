# Báo Cáo Preflight Tích Hợp Local & Kế Hoạch Thực Thi (Bản Sửa Fix01 - Revision 02)

**Dự án**: VAB Intelligence — Trợ lý AI Ngân Hàng Số Nội Bộ  
**Mã tài liệu**: `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_02.md`  
**Ngày thực hiện**: 11/11/2026  
**Trạng thái kế hoạch**: **CHỈ ĐỌC / ĐỀ XUẤT THỰC THI (CHƯA ĐƯỢC CẤP QUYỀN CHẠY)**  
**Phạm vi áp dụng**: Chuẩn bị tích hợp local có xác thực và Database synthetic cho giao diện Phase 7 Redesign.  
**Bảo toàn mã nguồn**: 252/252 tệp trong `src/` giữ nguyên vẹn 100% byte-for-byte SHA-256 so với checkpoint `package06-round02-codex-review03`. Không sửa code sản phẩm, không chạy test/build/migrate/seed, không cài đặt hay bật tắt dịch vụ host.

---

## 1. Kế Thừa Checkpoint & Bối Cảnh Lịch Sử Chuẩn Xác

### 1.1. Kết quả kiểm chứng Gói 6 (Lượt 1 & Lượt 2 UI/No-DB)
Theo các tài liệu đánh giá kỹ thuật chính thức từ Codex:
- **Gói 6 Lượt 1 (Verdict 05 - `PHASE7_PACKAGE06_CODEX_VERDICT_05.md`)**:
  - `P6-01` (**CLOSED**): Thành phần UI xác thực render đúng dữ liệu synthetic qua contracts thật; SourceViewer kích hoạt với trích dẫn thật; không dùng test-only props.
  - `P6-02` (**CLOSED**): Báo cáo Report 05 và Demo Script Draft 05 bao phủ đầy đủ 104 matrix points và 20 interaction checks.
  - `P6-03` (**CLOSED**): **Runner false-PASS guards** (cơ chế chặn test harness báo pass giả tạo khi fixture thiếu hoặc render thất bại; không phải bằng chứng xác thực live của 3 persona).
  - `P6-04` (**CLOSED**): Chuẩn hóa kịch bản demo bám sát năng lực Phase 7.
- **Gói 6 Lượt 2 (Verdict 03 - `PHASE7_PACKAGE06_ROUND02_CODEX_VERDICT_03.md`)**:
  - `R2-01` (**CLOSED**): Input/request thực cập nhật reactive state của JSDOM/React; bổ sung đầy đủ unexpected-fetch guard, runtime-error guard và console-error guard.
  - `R2-02` (**CLOSED**): **Vòng đời Delegation keyboard/listener** (giải phóng event listener sạch sẽ khi unmount; không phải phân lập module tổng quát).
  - `R2-03` (**CLOSED**): **Protocol và settlement hook của Reduced Motion** (chuyển động CSS settle đúng quy chuẩn khi kích hoạt reduced motion; không phải bảo vệ CSP nonce).
  - *Ngoại lệ đã biết*: Reviewer xác nhận 45/47 mirror files khớp SHA-256 (2 tệp audit mirror chỉ khác timestamp giữa 2 lượt chạy, toàn bộ tệp kết quả gốc giữ nguyên).
- **Các gói trước đó**: Gói 5 (`P5-01/02/03`), VisualFix07 (`R07-01/02`) và `F06` đều giữ nguyên trạng thái **CLOSED**.

### 1.2. Giới hạn kỹ thuật lịch sử của Phase 6 Gate & Runner R08
Theo hồ sơ nghiệm thu Gate Phase 6 (`PHASE6_PROTOTYPE_ACCEPTANCE_2026-10-30.md` và `PHASE6_GATE.md`):
- Phase 6 được người dùng nghiệm thu ở **phạm vi prototype với các giới hạn kỹ thuật được ghi nhận**.
- **Runner R08 cũ**:
  - Từng đạt 34/34 PASS trên 8 shards trong lượt chạy độc lập của Codex (190.1s).
  - Trong quá trình phát triển (Claude runs), runner từng gặp lỗi cạn kiệt bộ nhớ ảo Windows (`VirtualAlloc` exhaustion / heap pressure) dẫn đến crash tiến trình Node.js hoặc timeout khi chạy đồng thời nhiều worker. **Nguyên nhân gốc rễ lịch sử (root cause) vẫn chưa được chứng minh.** Do đó, các cấu hình như `workers: 1` và `--max-old-space-size=4096` chỉ là các biện pháp giảm tải đề xuất cần đo đạc thực tế, không thể khẳng định là triệt tiêu hoàn toàn lỗi crash.
  - Cảnh báo đóng luồng stream sớm (`early stream closure warning`) từng xuất hiện ở vòng test r04.
  - Tồn tại độ lệch môi trường AI (`S-PS01-01`): Kế thừa cấu hình `fake AI/embedding`, trong khi các luồng upload tài liệu và AI live thực tế chưa được kiểm thử trong môi trường production.
  - **80 test tích hợp cơ sở dữ liệu** bị bỏ qua (skipped) trong các lượt chạy offline do yêu cầu bắt buộc phải có cụm PostgreSQL + `pgvector` đang hoạt động.
- **Đặc thù Phase 7 Visual**: Do Phase 7 là bản tái thiết kế toàn diện về typography, màu sắc, khoảng cách, bố cục thẻ và luồng thao tác, **dự kiến sẽ có sự sai lệch trực quan (visual diff)** so với ảnh baseline Phase 6. Mức độ sai lệch thực tế cần được đo đạc bằng công cụ so sánh sau khi ứng dụng hoạt động, không thể suy đoán định lượng trước. Việc tách biệt kiểm thử chức năng (functional) khỏi so sánh visual là nguyên tắc bắt buộc.

---

## 2. Kiểm Kê Chỉ Đọc & Các Quan Sát Tĩnh (Phân Loại 4 Trạng Thái)

Mọi ghi nhận trong mục này được phân loại nghiêm ngặt theo 4 mức độ:
- `[VERIFIED]`: Thu được từ việc chạy lệnh kiểm tra trực tiếp qua PowerShell/Node trên máy chủ tại thời điểm quan sát.
- `[SOURCE_DEFAULT]`: Đọc từ mã nguồn, schema Drizzle hoặc cấu hình công khai của dự án.
- `[INFERRED]`: Suy luận logic có căn cứ từ các sự kiện đã được kiểm chứng.
- `[UNKNOWN]`: Trạng thái chưa thể xác định nếu không thăm dò sâu có tác dụng phụ hoặc chưa có thông tin từ người dùng.

### 2.1. Bảng Tổng Hợp Quan Sát Tĩnh (Static Observations)

| ID | Đối tượng | Trạng thái | Lệnh kiểm tra / Vị trí tệp | Kết quả quan sát tại thời điểm kiểm tra | Đánh giá & Rủi ro |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **OBS-01** | Cổng 5432 | `[VERIFIED]` | `Get-NetTCPConnection -LocalPort 5432` | `0.0.0.0:5432 LISTENING`, PID 8156 (`postgres.exe`), service `postgresql-x64-18` | **OUT OF SCOPE**. Đang bị chiếm bởi dịch vụ PostgreSQL của host. Tuyệt đối không can thiệp. Trạng thái mang tính thời điểm, phải kiểm tra lại trước khi chạy. |
| **OBS-02** | Cổng 15432 | `[VERIFIED]` | `Get-NetTCPConnection -LocalPort 15432` | Không có kết nối (FREE trên `127.0.0.1`) | Cổng dự kiến cho cụm synthetic DB. Mang tính thời điểm, phải kiểm tra lại trước khi chạy. |
| **OBS-03** | Cổng 3000 | `[VERIFIED]` | `Get-NetTCPConnection -LocalPort 3000` | Không có kết nối (FREE trên `127.0.0.1`) | Cổng dự kiến cho app server. Mang tính thời điểm, phải kiểm tra lại trước khi chạy. |
| **OBS-04** | Docker CLI | `[VERIFIED]` | `Get-Command docker.exe` | `CommandNotFoundException` | Lệnh `docker` không có trên PATH của môi trường hiện tại. |
| **OBS-05** | Docker Engine | `[UNKNOWN]` | Dịch vụ Windows / Registry | Chưa xác định | Việc thiếu CLI trên PATH không chứng minh toàn bộ engine hoặc Desktop vắng mặt trên máy chủ. Giữ trạng thái UNKNOWN. |
| **OBS-06** | WSL Executable | `[VERIFIED]` | `Get-Command wsl.exe` | `C:\WINDOWS\system32\wsl.exe` (v10.0.26100.1) | Tệp thực thi `wsl.exe` có mặt trên hệ điều hành Windows. |
| **OBS-07** | WSL Feature | `[VERIFIED]` | `wsl.exe --list --verbose` | *"The Windows Subsystem for Linux is not installed."* | Tính năng WSL hoặc bản phân phối Linux chưa được kích hoạt/cài đặt. |
| **OBS-08** | Host PG 18 | `[VERIFIED]` | `C:\Program Files\PostgreSQL\18\bin` | `psql.exe` tồn tại | PostgreSQL 18 có mặt trên hệ thống tệp cục bộ. |
| **OBS-09** | Host pgvector | `[VERIFIED]` | `C:\Program Files\PostgreSQL\18\share\extension` | `vector.control` và `vector.dll` không tồn tại | Quan sát hệ thống tệp (không phải câu lệnh SQL): Extension pgvector chưa được chép vào thư mục của PostgreSQL 18 host. |
| **OBS-10** | Công cụ Runtime | `[VERIFIED]` | `node -v; npm -v; playwright` | Node `v24.15.0`, npm `11.12.1`, Playwright `1.63.0` | Khớp chuẩn với môi trường Phase 6 Gate. |
| **OBS-11** | Playwright Browsers | `[VERIFIED]` | `%LOCALAPPDATA%\ms-playwright` | Có `chromium-1243` và `chromium_headless_shell-1243` | Trình duyệt Chromium phục vụ E2E đã có sẵn cục bộ. |
| **OBS-12** | Bảo toàn src/ | `[VERIFIED]` | `work/phase7/local-integration-preflight02/preservation-check.mjs` | 252/252 tệp khớp 100% SHA-256 với checkpoint Round 02 | Mã nguồn sản phẩm không bị thay đổi bất kỳ byte nào. |
| **OBS-13** | Hồ sơ Runner R08 | `[UNKNOWN]` | `outputs/` (không có), `scripts/` (không có) | `R08_PROVENANCE_NOT_VERIFIED` | Thư mục `outputs/` không tồn tại trong checkout hiện tại. Không tìm thấy script sharded R08 trong `scripts/`. Giữ trạng thái NOT READY. |

---

### 2.2. Cơ Chế Xác Thực, Session & Phân Tích Hai Auth Profiles

Dựa trên kiểm tra mã nguồn tại [session.ts](file:///d:/VAB%20AI/src/modules/auth/application/session.ts) và [credentials-provider.ts](file:///d:/VAB%20AI/src/modules/auth/infrastructure/credentials-provider.ts):

1. **Cấu trúc Cookie & Token (`[SOURCE_DEFAULT]`)**:
   - Tên cookie: `vab_session` (hoặc cấu hình qua `AUTH_COOKIE_NAME`).
   - Token HMAC chứa: `userId`, `email`, `firstName`, `lastName`, `roles`, `departmentIds`, `departmentCodes`, `sessionVersion`.

2. **Hai Auth Profiles Khác Biệt & Nhánh Fallback Cần Chú Ý**:
   - **Profile A — Chế độ Tương thích Demo (`ENABLE_DEMO_AUTH="true"`)**:
     - *Cơ chế*: Khi `DATABASE_URL` không có hoặc khi kết nối cơ sở dữ liệu gặp lỗi, `credentialsProvider` tự động fallback trả về tài khoản từ bảng map `demoUsers` trong bộ nhớ nếu mật khẩu là `"DemoOnly!2026"`. Tương tự, `validateSessionUser` cũng có nhánh `catch` trả về nguyên vẹn `tokenUser` mà không kiểm tra trạng thái `active` hay `sessionVersion` trong cơ sở dữ liệu!
     - *Hệ quả kiểm thử*: **Đăng nhập thành công ở Profile A KHÔNG ĐỒNG NGHĨA với việc xác thực đã được cơ sở dữ liệu bảo chứng (DB-backed).** Một test case chỉ kiểm tra đăng nhập thành công có thể tạo ra kết quả "false integration PASS" nếu database đang gặp sự cố.
   - **Profile B — Chế độ Tích hợp Cơ sở dữ liệu Thực (`ENABLE_DEMO_AUTH="false"` hoặc kiểm tra DB assertion)**:
     - *Cơ chế*: Đòi hỏi bảng `users` phải có bản ghi khớp email, trạng thái `active: true`, so sánh mật khẩu qua `bcrypt.compare(password, user.passwordHash)`, kiểm tra `sessionVersion` của token không được nhỏ hơn `user.sessionVersion`, và nạp lại quyền hạn/phòng ban từ `user_roles` và `user_departments`.
     - *Điểm nghẽn tài khoản `sysadmin@demo.local` (`[SOURCE_DEFAULT]`)*: Trong mã nguồn nạp dữ liệu Phase 5B ([seed-data.ts:1165-1172](file:///d:/VAB%20AI/src/modules/authorization/infrastructure/seed-data.ts#L1165-L1172)), `sysadmin@demo.local` được chèn vào bảng `users` **mà không hề có trường `passwordHash`** (`passwordHash` nhận giá trị `null`). Do đó, nếu tắt demo auth (`ENABLE_DEMO_AUTH="false"`), `sysadmin@demo.local` **hoàn toàn không thể đăng nhập bằng mật khẩu**!
     - *Giải pháp đề xuất*: Đối với các đợt chạy smoke kiểm thử Phase 7 ban đầu, đề xuất sử dụng tài khoản `admin@demo.local` (đã có sẵn `passwordHash` hợp lệ trong base seed), hoặc bổ sung fixture cập nhật mật khẩu cho `sysadmin` ở đợt thực thi được cấp phép sau. Hiện tại phần bổ sung này được đánh dấu là **`IMPLEMENTATION_REQUIRED / NOT READY`**.

3. **Phân Biệt Các Nhánh Từ Chối Truy Cập (Denial Branches) & Audit Log**:
   - Trong [api-authorization.ts](file:///d:/VAB%20AI/src/modules/auth/application/api-authorization.ts), hàm `authorizeApi(permission)` xử lý 3 nhánh hoàn toàn độc lập:
     - **Chưa đăng nhập (401)**: Trả về HTTP 401 với thân JSON: `{ error: "Authentication required." }`.
     - **Không đủ quyền hạn (403 Role/Permission Guard)**: Trả về HTTP 403 với thân JSON: `{ error: "You do not have permission." }` (chuỗi văn bản thuần túy, **không có** trường `code: "PERMISSION_DENIED"`). Đồng thời ghi nhận vào `audit_logs` sự kiện:
       ```json
       {
         "actorId": "<userId>",
         "action": "PERMISSION_DENIED",
         "resourceType": "permission",
         "resourceId": "<permission_code>",
         "outcome": "DENIED"
       }
       ```
     - **Sai nguồn gốc yêu cầu (403 Origin Guard)**: Được xử lý riêng biệt bởi [origin-guard.ts](file:///d:/VAB%20AI/src/modules/security/application/origin-guard.ts), trả về HTTP 403 với `{ error: "Forbidden: Invalid request origin." }` hoặc `{ error: "FORBIDDEN_ORIGIN" }`. Việc kiểm thử phân quyền bắt buộc phải phân biệt rõ nhánh lỗi thẩm quyền với nhánh lỗi nguồn gốc.

---

## 3. Chuỗi Phụ Thuộc Dữ Liệu & Kiểm Tra Độ Sẵn Sàng (Readiness Chain)

Để một hệ thống tích hợp cục bộ có thể phục vụ đầy đủ cả 3 hành trình (Chat grounded, Admin RBAC, Guard denial), chuỗi nạp dữ liệu và kiểm tra phải tuân thủ nghiêm ngặt theo sơ đồ phụ thuộc dưới đây:

```mermaid
flowchart TD
    A["1. Drizzle Migrations (0000-0008)"] -->|Tạo 31+ tables, 14 enums, extension vector| B["2. check-database.mjs (Post-Migration)"]
    B -->|vectorInstalled=true, chunksTableExists=true| C["3. Base Seed (scripts/seed.ts)"]
    C -->|Tạo departments, roles, base users, demo docs, chunks| D["4. Phase 5B Seed (scripts/seed-phase5b.ts)"]
    C -->|Chunks có status PENDING| E["5. Fake Embedding Backfill (scripts/embed-backfill.ts --fake)"]
    D -->|Tạo org tree, restricted groups, policies V2, sysadmin| F["6. Hoàn tất sẵn sàng dữ liệu cho Admin"]
    E -->|Chunks chuyển sang status READY với 1536-dim vector| G["7. Hoàn tất sẵn sàng dữ liệu cho Chat Grounded"]
    F & G --> H["8. Sẵn sàng Khởi động Ứng dụng"]
```

### 3.1. Chi tiết từng khâu trong chuỗi phụ thuộc

1. **Khâu 1 — Drizzle Migrations (`drizzle/`)**:
   - Quản lý bởi nhật ký `drizzle/meta/_journal.json` gồm 9 tệp migration từ `0000_phase_1_foundation.sql` đến `0008_session_version.sql`.
   - *Lưu ý kỹ thuật*: 9 tệp migration này **không phải là 9 bảng**, mà định nghĩa hơn 31 bảng dữ liệu, 14 kiểu enum PostgreSQL, các chỉ mục unique/partial và yêu cầu 2 extensions hệ thống (`pgcrypto`, `vector`).
2. **Khâu 2 — Kiểm tra độ sẵn sàng qua `scripts/check-database.mjs`**:
   - *Hành vi cần đặc biệt lưu ý*: Script này **chỉ đặt exit code 1 khi xảy ra ngoại lệ không bắt được (uncaught exception)**. Nếu kết nối database thành công, script luôn thoát với exit code 0 kể cả khi toàn bộ các trường boolean như `vectorInstalled` hay `chunksTableExists` là `false`!
   - Do đó, việc kiểm tra điều kiện dừng (stop condition) **không thể chỉ dựa vào exit code 0**, mà bắt buộc phải phân tích cú pháp JSON xuất ra để kiểm chứng các vị từ cấu trúc (structured predicates):
     - **Trước khi migrate**: `connected === true` và `vectorAvailable === true`.
     - **Sau khi migrate**: `connected === true`, `vectorInstalled === true`, `chunksTableExists === true`, `versionsTableExists === true`, và `vectorColumnValid === true`.
     - **Sau khi nạp vector**: Chunks phải có vector hợp lệ và trạng thái `READY`.
3. **Khâu 3 — Base Seed (`scripts/seed.ts`)**:
   - Nạp các bảng nền tảng: `departments`, `roles`, 4 tài khoản base (`employee`, `manager`, `admin`, `credit.employee`) có bcrypt passwordHash của `"DemoOnly!2026"`.
   - Nạp tài liệu KYC/SOP mẫu và các đoạn văn bản phân đoạn (`document_chunks`).
   - *Khoảng trống dữ liệu*: Base seed chèn các chunk với `embedding: null` và `embeddingStatus: 'PENDING'`. Nếu không có bước backfill vector, câu truy vấn tìm kiếm tương đồng vector trong Chat sẽ trả về 0 kết quả!
   - *Ranh giới lưu trữ tệp*: `seed.ts` đọc biến `OBJECT_STORAGE_LOCAL_ROOT`. Nếu biến này thiếu, nó sẽ tự động ghi các tệp tài liệu mẫu vào `.data/storage` thuộc thư mục làm việc hiện tại (`process.cwd()`). Do đó, launcher bắt buộc phải gán biến này trỏ vào thư mục lưu trữ thuộc phiên chạy (`run-owned storage`).
4. **Khâu 4 — Phase 5B Enterprise Seed (`scripts/seed-phase5b.ts`)**:
   - Nạp khung cơ cấu tổ chức ngân hàng (Official Skeleton), các đơn vị thí điểm KHDN, 4 nhóm hạn chế (Restricted Groups), chính sách tài liệu V2 và tài khoản `sysadmin@demo.local`.
   - *Khoảng trống dữ liệu*: `sysadmin@demo.local` chưa có trường `passwordHash`.
5. **Khâu 5 — Fake Embedding Backfill (`scripts/embed-backfill.ts --fake`)**:
   - Thực thi hàm `embedEligibleChunks` với nhà cung cấp `FakeEmbeddingProvider`.
   - Tính toán vector nhúng 1536 chiều bằng thuật toán băm xác định sha256 (`deterministic-hash-v1`) cho tất cả các chunk có trạng thái `PENDING`, đồng thời cập nhật trạng thái sang `READY`. Đây là điều kiện tiên quyết bắt buộc để bài test chat có câu trả lời trích dẫn mạnh (STRONG grounded answer).

---

## 4. Danh Mục AST 34 Test Cases, R08 Provenance & Tương Thích Giao Diện

### 4.1. Danh Mục Phân Tích AST Chuẩn Xác (Đã Khắc Phục 9 Lỗi Nhận Diện Persona)

Bằng cách phân tích Cây Cú Pháp Trừu Tượng (AST) qua thư viện TypeScript compiler chính thức (`typescript.createSourceFile`), toàn bộ 34 test cases trong thư mục `e2e/` đã được lập danh mục chính xác, loại bỏ hoàn toàn lỗi nhận diện do chuỗi con (`admin@` bị khớp trước `sysadmin@`):

| ID | Tệp kiểm thử | Dòng | Tiêu đề test case | Persona thực tế gọi trong mã nguồn | Phân loại phụ thuộc | Ghi chú DB Skip & Hành vi |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| **E2E-01** | `admin.spec.ts` | 12 | security boundary: regular employee cannot access admin workspace | `employee@demo.local` | DB State (Admin/RBAC) | `databaseSkip: false`, không vào cases |
| **E2E-02** | `admin.spec.ts` | 33 | admin overview: sysadmin can access and inspect system metrics | `sysadmin@demo.local` | DB State (Admin/RBAC) | `databaseSkip: false`, không vào cases |
| **E2E-03** | `admin.spec.ts` | 46 | organization tree: distinguishes official skeleton from pilot demo | `sysadmin@demo.local` | DB State (Admin/RBAC) | `databaseSkip: false`, không vào cases |
| **E2E-04** | `admin.spec.ts` | 62 | users and assignments: inspects users, positions, clearance and scopes | `sysadmin@demo.local` | DB State (Admin/RBAC) | `databaseSkip: false`, không vào cases |
| **E2E-05** | `admin.spec.ts` | 98 | document policies: displays V2 policies and enforces absolute deny rule | `sysadmin@demo.local` | DB State (Admin/RBAC) | `databaseSkip: false`, không vào cases |
| **E2E-06** | `admin.spec.ts` | 120 | restricted groups: renders all 4 groups with anti-bypass security warnings | `sysadmin@demo.local` | DB State (Admin/RBAC) | `databaseSkip: false`, không vào cases |
| **E2E-07** | `admin.spec.ts` | 141 | permission simulator: evaluates exact access path and renders 10-step audit trace | `sysadmin@demo.local` | DB State (Admin/RBAC) | `databaseSkip: false`. **Lệch selector nút bấm** |
| **E2E-08** | `admin.spec.ts` | 221 | create, simulator dependency, revoke, and employee route protection | `sysadmin@demo.local`<br>`employee@demo.local` | DB State (Admin/Delegation) | `databaseSkip: false` |
| **E2E-09** | `admin.spec.ts` | 261 | restricted delegation requires approval and supports rejection | `sysadmin@demo.local` | DB State (Admin/Delegation) | `databaseSkip: false` |
| **E2E-10** | `admin.spec.ts` | 301 | expired delegation is detected and rendered read-only | `sysadmin@demo.local` | DB State (Admin/Delegation) | `databaseSkip: false` |
| **E2E-11** | `auth.spec.ts` | 11 | basic login reaches the workspace | `employee@demo.local` | DB / Demo Auth Session | `databaseSkip: false` |
| **E2E-12** | `auth.spec.ts` | 15 | employee cannot open the admin area | `employee@demo.local` | DB / Demo Auth Session | `databaseSkip: false` |
| **E2E-13** | `auth.spec.ts` | 20 | admin can open the admin area | `admin@demo.local` | DB / Demo Auth Session | `databaseSkip: false` |
| **E2E-14** | `capture.spec.ts` | 51 | capture all final screenshots | *(Điền email trực tiếp form)* | Visual Capture | Chụp ảnh lưu màn hình; không assert |
| **E2E-15** | `chat.spec.ts` | 2 | login → grounded answer → citation → feedback → persisted history | *(Điền email trực tiếp form)* | DB + Fake AI Stream | `databaseSkip: true`. **Không vào Cases, không logout** |
| **E2E-16** | `chat.spec.ts` | 29 | History scroll, restore selected conversation, and composer state | *(Điền email trực tiếp form)* | DB + Fake AI Stream | `databaseSkip: true`. **Không vào Cases, không logout** |
| **E2E-17** | `chat.spec.ts` | 102 | Sidebar Recent scroll polish across viewports | *(Điền email trực tiếp form)* | DB + Fake AI Stream | `databaseSkip: false`. Không assert logout |
| **E2E-18** | `documents.spec.ts` | 14 | Admin can open the document governance workspace | `admin@demo.local` | DB State (Docs/Permissions) | `databaseSkip: false` |
| **E2E-19** | `documents.spec.ts` | 24 | Admin uploads, creates a version, and activates it | `admin@demo.local` | DB State (Docs/Permissions) | `databaseSkip: false` |
| **E2E-20** | `documents.spec.ts` | 78 | Employee cannot read or download the restricted security document | `employee@demo.local` | DB State (Docs/Permissions) | `databaseSkip: false` |
| **E2E-21** | `documents.spec.ts` | 106 | Credit employee is isolated from Operations and restricted IT documents | `credit.employee@demo.local` | DB State (Docs/Permissions) | `databaseSkip: false` |
| **E2E-22** | `interaction-audit.spec.ts` | 28 | login, shell navigation, disabled-feature cleanup and logout | *(Dùng helper mặc định)* | DB State (Audit/Interaction) | `databaseSkip: false`. **Có kiểm tra logout** |
| **E2E-23** | `interaction-audit.spec.ts` | 77 | chat controls work end-to-end with disabled research control | *(Dùng helper mặc định)* | DB State (Audit/Interaction) | `databaseSkip: false` |
| **E2E-24** | `interaction-audit.spec.ts` | 186 | knowledge filters, reset and authorized source opening work | *(Dùng helper mặc định)* | DB State (Audit/Interaction) | `databaseSkip: false` |
| **E2E-25** | `interaction-audit.spec.ts` | 216 | admin, audit, document refresh and settings controls are functional | `admin@demo.local` | DB State (Audit/Interaction) | `databaseSkip: false` |
| **E2E-26** | `interaction-audit.spec.ts` | 246 | mobile navigation, chat history and case detail drawers support touch | *(Dùng helper mặc định)* | DB State (Audit/Interaction) | `databaseSkip: false` |
| **E2E-27** | `phase4.spec.ts` | 13 | Phase 4 source reauthorization, case workflow, files and search | `employee@demo.local`<br>`credit.employee@demo.local` | DB State (Cases/Delegation) | `databaseSkip: true`. Có kiểm tra Cases |
| **E2E-28** | `visual.spec.ts` | 27 | visual · login | *(Điền email trực tiếp form)* | Visual Snapshot | `databaseSkip: false`. So sánh pixel cũ |
| **E2E-29** | `visual.spec.ts` | 33 | visual · empty chat | *(Điền email trực tiếp form)* | Visual Snapshot | `databaseSkip: true`. So sánh pixel cũ |
| **E2E-30** | `visual.spec.ts` | 46 | visual · conversational answer | *(Điền email trực tiếp form)* | Visual Snapshot | `databaseSkip: true`. So sánh pixel cũ |
| **E2E-31** | `visual.spec.ts` | 59 | visual · grounded answer | *(Điền email trực tiếp form)* | Visual Snapshot | `databaseSkip: true`. So sánh pixel cũ |
| **E2E-32** | `visual.spec.ts` | 73 | visual · knowledge | *(Điền email trực tiếp form)* | Visual Snapshot | `databaseSkip: true`. So sánh pixel cũ |
| **E2E-33** | `visual.spec.ts` | 82 | visual · cases | *(Điền email trực tiếp form)* | Visual Snapshot | `databaseSkip: true`. Có vào Cases |
| **E2E-34** | `visual.spec.ts` | 98 | visual · mobile chat | *(Điền email trực tiếp form)* | Visual Snapshot | `databaseSkip: true`. So sánh pixel cũ |

**Phân bổ tổng số lượng test**:
- Tổng số test trong `e2e/`: **34 test cases** (8 tệp).
- Kiểm thử chức năng (Non-visual & Non-capture): **26 test cases**.
- Kiểm thử Visual Snapshot: **7 test cases**.
- Kiểm thử Visual Capture: **1 test case**.

---

### 4.2. Trạng Thái Nguồn Gốc Hồ Sơ R08 (R08 Provenance Status)
- Hồ sơ Gate lịch sử (`PHASE6_GATE.md`) dẫn chiếu bằng chứng của runner R08 vào thư mục `outputs/...`. Tuy nhiên, trong checkout hiện tại, thư mục `outputs/` **hoàn toàn không tồn tại**.
- Trong thư mục `scripts/`, tệp `run-e2e.mjs` là một launcher đơn giản (fork tiến trình kế thừa toàn bộ biến môi trường hiện tại và dọn dẹp theo tiền tố tiêu đề); tệp `run-full-suite.mjs` là runner Vitest offline cho unit/integration tests. Không có bất kỳ tệp kịch bản nào quản lý sharded E2E runner của R08 trong thư mục này.
- Do đó, trạng thái chính thức được xác lập là: **`R08_PROVENANCE_NOT_VERIFIED / NOT READY`**.
- **Quy tắc phân định phạm vi**: Đợt kiểm thử tích hợp Phase 7 đề xuất mới (gồm 3 hành trình cốt lõi và 26 functional tests) là một **hồ sơ kiểm thử mới độc lập**, không được gọi là chạy bộ hồi quy R08 lịch sử. Việc khôi phục hoặc thẩm tra bộ R08 canonical được hoãn lại cho đến khi có chỉ thị và bằng chứng lưu trữ đầy đủ.

---

### 4.3. Bảng Đối Chiếu Tương Thích Tĩnh (Static Compatibility Map)

Việc kiểm tra tĩnh mã nguồn giữa các assertions trong `e2e/` và các component của Phase 7 cho thấy:

1. **Khả năng tương thích tốt (Compatible Selectors)**:
   - Form đăng nhập ([login-form.tsx](file:///d:/VAB%20AI/src/components/login-form.tsx)): Vẫn duy trì cả `id="email"`, `aria-label="Email nội bộ"` và `aria-label="Đăng nhập an toàn"`. Các lệnh tìm trường email và nút đăng nhập trong `auth.spec.ts` và `chat.spec.ts` hoàn toàn tương thích.
   - Thẻ hiển thị phản hồi AI ([assistant-response.tsx](file:///d:/VAB%20AI/src/components/assistant-response.tsx)): Duy trì cấu trúc hiển thị citation badge và callback mở `SourceViewer`.
2. **Điểm không tương thích cần thích ứng (Adaptation Required)**:
   - **Trình mô phỏng phân quyền ([permission-simulator-view.tsx:154](file:///d:/VAB%20AI/src/components/admin/permission-simulator-view.tsx#L154))**: Nút gửi yêu cầu mô phỏng trong Phase 7 mang nhãn hiển thị là **`"Kiểm tra truy cập"`** (khi submit đổi thành `"Đang kiểm tra..."`). Tuy nhiên, test case `admin.spec.ts:155` lại tìm nút có nhãn `"Chạy mô phỏng"`. Nếu chạy nguyên trạng, test này chắc chắn sẽ fail do không tìm thấy nút bấm.
   - **Bảng vết đánh giá 10 bước ([permission-simulator-view.tsx:201](file:///d:/VAB%20AI/src/components/admin/permission-simulator-view.tsx#L201))**: Component mới render danh sách có thứ tự `<ol className="admin-steps">` với số bước động tùy thuộc vào kết quả đánh giá (các nhãn trạng thái `"Đáp ứng"`, `"Chưa đáp ứng"`, `"Bỏ qua"`), không render bảng HTML tĩnh với tiêu đề *"Nhật ký 10 Bước Đánh giá Quyết định (Authorization Audit Trace)"*. Test case sẽ cần thích ứng với cấu trúc DOM mới mà không được sửa ngược lại component sản phẩm.
3. **Phân tích độ bao phủ thực tế của 3 Hành Trình**:
   - **Hành trình 1 (Employee)**: Tệp [chat.spec.ts](file:///d:/VAB%20AI/e2e/chat.spec.ts) chỉ kiểm tra luồng login -> chat stream -> citation -> feedback -> persisted history. Cả 3 test trong tệp này **hoàn toàn không truy cập `/app/cases` và không kiểm tra đăng xuất (logout)**! Để kiểm tra trọn vẹn hành trình 1, cần bổ sung assertion điều hướng sang cases và gọi logout (hiện được ghi nhận là `PROPOSED_NOT_IMPLEMENTED`).
   - **Hành trình 3 (Guard Denial)**: Trong Plan 01, việc dùng lệnh grep `employee cannot|isolation|boundary` chỉ chọn được duy nhất **1 test case** (`auth.spec.ts:15: employee cannot open the admin area`) do chữ "Employee" trong `documents.spec.ts` viết hoa và từ "isolated" khác với "isolation". Trong kế hoạch sửa đổi Plan 02, các test case được chỉ định đích danh theo tệp và số dòng (hoặc test title đầy đủ), không dùng regex mơ hồ.

---

## 5. Thiết Kế Kiến Trúc Cách Ly, Child Launcher & Pre-Command Guards

> [!IMPORTANT]
> Toàn bộ kiến trúc và kịch bản dưới đây được **thiết kế nhằm bảo đảm cách ly tối đa và ngăn chặn rò rỉ bí mật**. Các module launcher và guards này hiện mang trạng thái **`IMPLEMENTATION_REQUIRED`** (chưa được viết hay thực thi trong lượt này).

### 5.1. Thiết Kế Danh Sách Biến Môi Trường Cho Phép (Child-Env Allowlist)

Thay vì kế thừa biến môi trường từ shell hiện hữu, mọi tiến trình con (child process) khi được khởi chạy bắt buộc phải được tạo với một đối tượng môi trường hoàn toàn mới (`cleanEnv`) chỉ chứa duy nhất 15 biến môi trường cho phép:

```text
1.  NODE_ENV="development"
2.  PORT="3000"
3.  APP_URL="http://127.0.0.1:3000"
4.  DATABASE_URL="postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic"
5.  OBJECT_STORAGE_LOCAL_ROOT="work/phase7/runs/{runId}/storage/"
6.  ENABLE_DEMO_AUTH="true"
7.  AI_PROVIDER="fake"
8.  AI_MODEL="deterministic-grounded-v1"
9.  EMBEDDING_PROVIDER="fake"
10. EMBEDDING_MODEL="deterministic-hash-v1"
11. LIVE_AI_ENABLED="false"
12. OBSERVABILITY="off"
13. AUTH_SECRET="e2e-only-secret-that-is-at-least-32-characters-long"
14. AUTH_COOKIE_NAME="vab_session"
15. E2E_LOGIN_RATE_LIMIT="100"
```
Toàn bộ các biến môi trường khác của hệ thống, các khóa cloud (`OPENAI_API_KEY`, `GEMINI_API_KEY`, `LANGFUSE_*`), chuỗi kết nối host database hoặc cấu hình `.env` mặc định đều bị loại bỏ hoàn toàn.

---

### 5.2. Thiết Kế Thư Mục Thực Thi Cô Lập (Isolated appRoot)

Next.js có cơ chế tự động nạp tệp `.env*` thông qua hàm `@next/env` `loadEnvConfig(dir)`. Nếu Next.js được khởi động trực tiếp với `dir` là thư mục gốc của repository (`D:\VAB AI`), nó sẽ tự động đọc các tệp `.env` hoặc `.env.local` đang có của nhà phát triển, phá vỡ tính cô lập.

**Giải pháp thiết kế isolated appRoot**:
- Trước khi khởi động app server, một thư mục phiên làm việc sạch sẽ được tạo tại: `work/phase7/runs/{runId}/app-root/`.
- Thư mục này chỉ chứa các liên kết tượng trưng (symlinks/junctions trên Windows) trỏ tới các thư mục mã nguồn không chứa bí mật:
  - `src/` -> `D:\VAB AI\src\`
  - `public/` -> `D:\VAB AI\public\`
  - `node_modules/` -> `D:\VAB AI\node_modules\`
  - `package.json`, `next.config.ts`, `tsconfig.json`
- **Tuyệt đối không liên kết** các tệp `.env`, `.env.local`, `.env.development.local`, `.git/` hoặc các tệp bí mật.
- Khi Next.js chạy bên trong `app-root/`, hàm `loadEnvConfig` sẽ không tìm thấy bất kỳ tệp `.env` nào và chỉ sử dụng đúng 15 biến môi trường được truyền qua đối tượng `cleanEnv`.

---

### 5.3. Định Danh Phiên Chạy (Run Identity) & Quản Lý Vòng Đời

Mỗi đợt chạy tích hợp được cấp phát một mã định danh duy nhất: `runId = "p7-synth-run-" + timestamp`.
1. **Container Cơ sở dữ liệu**:
   - Tên container: `vab-synth-{runId}`.
   - Nhãn container: `--label owner=vab-test-runner --label runId={runId}`.
   - Khi khởi động, container ID được ghi vào tệp: `work/phase7/runs/{runId}/container-id.txt`.
   - Lệnh dọn dẹp bắt buộc phải đối chiếu nhãn và container ID trong nhật ký sở hữu trước khi dừng; **tuyệt đối không chạy lệnh `docker stop/rm` theo tên tĩnh hoặc xóa container của người khác**.
2. **Tiến trình Máy chủ (App Server Process)**:
   - Được khởi chạy dưới quyền kiểm soát của child launcher với tùy chọn `-WindowStyle Hidden` trên Windows.
   - Toàn bộ luồng xuất chuẩn được chuyển hướng ra tệp log chuyên biệt:
     - `stdout` -> `work/phase7/runs/{runId}/logs/server-stdout.log`
     - `stderr` -> `work/phase7/runs/{runId}/logs/server-stderr.log`
   - Mã tiến trình (PID) được ghi vào tệp: `work/phase7/runs/{runId}/server.pid`.
   - **Tín hiệu sẵn sàng (Readiness Probe)**: Thăm dò HTTP GET `http://127.0.0.1:3000/login` định kỳ 500ms; xác nhận sẵn sàng khi nhận mã HTTP 200 trong vòng tối đa 30 giây (không dựa vào IPC giả lập).
   - **Dừng tiến trình có kiểm soát (Graceful Shutdown)**: Gửi tín hiệu `SIGTERM` tới đúng PID được ghi trong `server.pid`, chờ tối đa 15 giây để đóng kết nối và giải phóng cổng; chỉ gửi `SIGKILL` nếu tiến trình không phản hồi sau thời gian chờ.

---

### 5.4. Lớp Bảo Vệ Tiền Lệnh (Pre-Command Guards)

Trước bất kỳ lệnh nào có khả năng kết nối mạng hoặc ghi tệp hệ thống, một hàm kiểm tra tiền lệnh (`preCommandGuard`) sẽ thẩm tra các bất biến sau và lập tức từ chối thực thi (fail-fast) nếu phát hiện sai lệch:
1. `DSN Host` phải chính xác là `127.0.0.1`.
2. `DSN Port` phải chính xác là `15432`.
3. `DSN Database` phải chính xác là `vab_integration_synthetic`.
4. `DSN User` phải chính xác là `vab_test_runner`.
5. `APP_URL` phải chính xác là `http://127.0.0.1:3000`.
6. `OBJECT_STORAGE_LOCAL_ROOT` phải bắt đầu bằng đường dẫn `work/phase7/runs/{runId}/storage/`.
7. **Xác nhận Port 5432**: Cụm PostgreSQL 18 host và cổng 5432 được tuyên bố là **`OUT OF SCOPE`**, không được phép xuất hiện trong bất kỳ chuỗi kết nối nào của đợt chạy.

---

## 6. Kế Hoạch Thực Thi Từng Bước Sửa Đổi (PROPOSED - NOT EXECUTED)

> [!WARNING]
> Toàn bộ các bước dưới đây là **kịch bản đề xuất chi tiết phục vụ thẩm định**. Hiện tại các bước này **CHƯA ĐƯỢC CHẠY** (`executed: false`).

| Bước | Mã bước & Phân đoạn | Lệnh PowerShell / Script đề xuất | Ràng buộc môi trường & Thư mục | Điều kiện tiên quyết | Tiêu chí dừng theo vị từ cấu trúc (Structured Predicate) | Kế hoạch Rollback | Trạng thái sẵn sàng |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **01** | `STEP-01-PREREQ-CLUSTER-SPAWN`<br>*(Khởi tạo cụm DB)* | `docker run -d --name vab-synth-{runId} --label owner=vab-test-runner --label runId={runId} -p 127.0.0.1:15432:5432 -e POSTGRES_DB=vab_integration_synthetic -e POSTGRES_USER=vab_test_runner -e POSTGRES_PASSWORD=SyntheticDevOnly!2026 pgvector/pgvector:pg17` | `cwd: D:\VAB AI`<br>Env: None inherited | Docker engine khả dụng; Cổng 15432 FREE trên 127.0.0.1 | `docker inspect` xác nhận container trạng thái `running` và mang nhãn `runId={runId}`; lưu container ID vào `container-id.txt`. | `docker stop <id>; docker rm -v <id>` | `NOT_READY`<br>*(Thiếu Docker CLI)* |
| **02** | `STEP-02-VERIFY-VECTOR-AVAILABLE`<br>*(Kiểm tra extension khả dụng)* | `node scripts/check-database.mjs` | `cwd: D:\VAB AI`<br>Env: Allowlist trỏ tới 15432 | Bước 01 hoàn tất; Guard thẩm tra DSN | Phân tích stdout JSON: **`connected === true` VÀ `vectorAvailable === true`**. *(Lưu ý: Không chỉ dựa vào exit 0)* | Không cần rollback | `DEPENDS_ON_STEP_01` |
| **03** | `STEP-03-APPLY-MIGRATIONS`<br>*(Chạy migrations)* | `node scripts/migrate.mjs` | `cwd: D:\VAB AI`<br>Env: Allowlist trỏ tới 15432 | Bước 02 đạt `vectorAvailable === true` | Exit code 0 VÀ output chứa `"Database migrations completed."` | Drop database và tạo lại | `DEPENDS_ON_STEP_02` |
| **04** | `STEP-04-VERIFY-POSTMIGRATION`<br>*(Kiểm tra schema sau migrate)* | `node scripts/check-database.mjs` | `cwd: D:\VAB AI`<br>Env: Allowlist trỏ tới 15432 | Bước 03 hoàn tất | Phân tích stdout JSON: **`vectorInstalled === true` VÀ `vectorColumnValid === true` VÀ `activeVersionIndexExists === true`**. | Không cần rollback | `DEPENDS_ON_STEP_03` |
| **05** | `STEP-05-SEED-BASE-DATA`<br>*(Nạp dữ liệu cơ bản)* | `npx tsx scripts/seed.ts` | `cwd: D:\VAB AI`<br>Env: Allowlist + `OBJECT_STORAGE_LOCAL_ROOT=work/phase7/runs/{runId}/storage/` | Bước 04 schema đạt chuẩn; Guard thẩm tra storage root | Exit code 0; Tệp được tạo trong `storage/` thuộc runId; **không có tệp ghi vào `.data/storage/` của repo**. | `node scripts/clean-test-data.mjs` | `DEPENDS_ON_STEP_04` |
| **06** | `STEP-06-SEED-PHASE5B-DATA`<br>*(Nạp dữ liệu tổ chức & RBAC)* | `npx tsx scripts/seed-phase5b.ts` | `cwd: D:\VAB AI`<br>Env: Allowlist trỏ tới 15432 | Bước 05 hoàn tất | Exit code 0 VÀ output chứa `"Phase 5B seed completed successfully"`. | `node scripts/clean-test-data.mjs` | `DEPENDS_ON_STEP_05`<br>*(sysadmin thiếu passwordHash)* |
| **07** | `STEP-07-BACKFILL-FAKE-EMBEDDINGS`<br>*(Tạo vector nhúng fake)* | `npx tsx scripts/embed-backfill.ts --fake` | `cwd: D:\VAB AI`<br>Env: Allowlist + `EMBEDDING_PROVIDER=fake` | Bước 05 hoàn tất | Exit code 0 VÀ output JSON xác nhận `failed === 0` và `processed > 0`. Chunks chuyển trạng thái `READY`. | Không cần rollback | `DEPENDS_ON_STEP_05` |
| **08** | `STEP-08-START-ISOLATED-SERVER`<br>*(Khởi động app server cô lập)* | Khởi chạy qua Proposed Child Launcher | `cwd: work/phase7/runs/{runId}/app-root/`<br>Env: 15 biến trong Allowlist | Bước 06 và 07 hoàn tất; Cổng 3000 FREE; `app-root` sạch | HTTP GET `http://127.0.0.1:3000/login` trả về mã 200 trong vòng 30s; lưu PID vào `server.pid`. | Dừng tiến trình theo PID | `IMPLEMENTATION_REQUIRED` |
| **09** | `STEP-09-EXECUTE-JOURNEY-01`<br>*(Smoke Hành trình 1 - Chat)* | `node ./node_modules/@playwright/test/cli.js test e2e/chat.spec.ts:2 --project=chromium --reporter=list` | `cwd: D:\VAB AI`<br>Env: Playwright tiêu chuẩn | Bước 08 app server HTTP 200 | Test `login → grounded answer → citation...` pass (exit code 0). *(Lưu ý: Chưa bao gồm cases/logout)* | `cleanSyntheticTestData()` | `DEPENDS_ON_STEP_08` |
| **10** | `STEP-10-EXECUTE-JOURNEY-02`<br>*(Smoke Hành trình 2 - Admin)* | `node ./node_modules/@playwright/test/cli.js test e2e/admin.spec.ts:33 --project=chromium --reporter=list` | `cwd: D:\VAB AI`<br>Env: Playwright tiêu chuẩn | Bước 08 app server HTTP 200; Bước 06 seed hoàn tất | Test `admin overview: sysadmin can access...` pass (exit code 0). | Không cần rollback | `DEPENDS_ON_STEP_08` |
| **11** | `STEP-11-EXECUTE-JOURNEY-03`<br>*(Smoke Hành trình 3 - Guard)* | `node ./node_modules/@playwright/test/cli.js test e2e/auth.spec.ts:15 e2e/documents.spec.ts:78 --project=chromium --reporter=list` | `cwd: D:\VAB AI`<br>Env: Playwright tiêu chuẩn | Bước 08 app server HTTP 200 | Cả 2 test chặn truy cập trái phép đều pass (exit code 0). Chỉ định đích danh dòng, không dùng grep mơ hồ. | Không cần rollback | `DEPENDS_ON_STEP_08` |
| **12** | `STEP-12-TEARDOWN-AND-CLEANUP`<br>*(Dọn dẹp có xác thực quyền)* | Thực thi quy trình dọn dẹp theo quyền sở hữu `runId` | `cwd: D:\VAB AI` | Kết thúc đợt chạy hoặc khi xảy ra lỗi | 1. App PID từ `server.pid` đã kết thúc.<br>2. Cụm synthetic container mang nhãn `runId` đã dừng và xóa.<br>3. Cổng 15432 đóng hoàn toàn.<br>4. Cổng 5432 host nguyên vẹn. | Buộc dừng chỉ đối với PID và Container ID sở hữu | `IMPLEMENTATION_REQUIRED` |

- **Toàn bộ 12 bước trên đều được đánh dấu**: `executed: false`.

---

## 7. Ba Quyền Hạn Độc Lập & Phạm Vi Đề Xuất Tối Thiểu

Để bảo đảm tính minh bạch tuyệt đối và tuân thủ nguyên tắc an toàn của dự án ngân hàng, ba phạm vi thẩm quyền sau được tách biệt rõ ràng:

```mermaid
graph LR
    subgraph A["Quyền 1: Thẩm Quyền Hạ Tầng (Infrastructure)"]
        A1["Cài đặt Docker Desktop hoặc Kích hoạt Dịch vụ"]
    end
    subgraph B["Quyền 2: Thẩm Quyền Triển Khai (Implementation)"]
        B1["Viết Child Launcher Cô Lập"]
        B2["Viết Pre-Command Guards"]
        B3["Cập nhật Seed Password cho sysadmin"]
        B4["Thích ứng Selector Trình Mô Phỏng"]
    end
    subgraph C["Quyền 3: Thẩm Quyền Thực Thi (Execution)"]
        C1["Khởi động Container Cổng 15432"]
        C2["Thực thi Migrations & Seed"]
        C3["Khởi động App Server & Chạy E2E Tests"]
    end
```

> [!CAUTION]
> **Tuyên bố ranh giới thẩm quyền**:
> 1. **Việc người dùng hoặc Codex xem xét và phê duyệt bản kế hoạch này (Plan 02) KHÔNG đồng nghĩa với việc tự động cấp quyền cài đặt phần mềm hay quyền thực thi các lệnh.**
> 2. Đợt làm việc này hoàn toàn dừng lại ở bước lập hồ sơ và thiết kế phương án.
> 3. Khi bước vào giai đoạn tiếp theo, đề xuất phạm vi xin cấp quyền đầu tiên nhỏ nhất là:
>    - **Phạm vi xin cấp quyền 1 (Triển khai Adapter/Guards)**: Viết launcher cô lập, pre-command guards và tạo thư mục chạy an toàn; kiểm tra dry-run tĩnh trước khi xin cấp quyền khởi động dịch vụ.

---

## 8. Hồ Sơ Bàn Giao & Bằng Chứng Bảo Toàn

### 8.1. Danh mục các tệp bàn giao trong lượt Fix01:
1. **Báo cáo tổng hợp**: [PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_02.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_02.md)
2. **Kiểm kê máy đọc (Revision 02)**: [preflight-inventory.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight02/preflight-inventory.json)
3. **Danh mục AST 34 Test Cases chuẩn xác**: [e2e-specs-detailed.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight02/e2e-specs-detailed.json)
4. **Quan sát tĩnh (4 trạng thái)**: [static-observations.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight02/static-observations.json)
5. **Bản đồ tương thích giao diện**: [static-compatibility-map.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight02/static-compatibility-map.json)
6. **Kế hoạch lệnh 12 bước cô lập**: [command-plan-manifest.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight02/command-plan-manifest.json)
7. **Chứng nhận bảo toàn mã nguồn**: [preservation-check.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight02/preservation-check.json) và [preservation-src-hashes.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight02/preservation-src-hashes.json)

### 8.2. Kết quả kiểm toán bảo toàn:
- **0** tệp trong `src/` bị sửa đổi (252/252 tệp giữ nguyên vẹn 100% SHA-256).
- **0** lệnh tích hợp được thực thi (`executed: false` trên toàn bộ 12 bước).
- **0** thông tin nhạy cảm hay bí mật thực tế bị đọc hoặc ghi ra tệp.
- Các liên kết tệp nội bộ đều được kiểm tra tính tồn tại và hợp lệ.
