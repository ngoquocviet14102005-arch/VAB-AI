# Báo Cáo Preflight Tích Hợp Local & Kế Hoạch Thực Thi (Phần Cứng & Dịch Vụ Cô Lập)

**Dự án**: VAB Intelligence — Trợ lý AI Ngân Hàng Số Nội Bộ  
**Mã tài liệu**: `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_01.md`  
**Ngày thực hiện**: 11/11/2026  
**Trạng thái kế hoạch**: **CHỈ ĐỌC / ĐỀ XUẤT THỰC THI (CHƯA ĐƯỢC CẤP QUYỀN CHẠY)**  
**Phạm vi áp dụng**: Chuẩn bị tích hợp local có xác thực và Database synthetic cho giao diện Phase 7 Redesign.  
**Bảo toàn mã nguồn**: 252/252 tệp trong `src/` giữ nguyên vẹn 100% byte-for-byte SHA-256. Không có bất kỳ lệnh sửa code, start DB, start app server, migrate/seed hay test E2E nào được thực thi trong lượt này.

---

## 1. Kế Thừa Checkpoint & Bối Cảnh Lịch Sử

### 1.1. Kết quả kiểm chứng Gói 6 (Lượt 1 & Lượt 2 UI/No-DB)
Theo các tài liệu đánh giá kỹ thuật chính thức từ Codex:
- **Gói 6 Lượt 1 (Verdict 05 - `PHASE7_PACKAGE06_CODEX_VERDICT_05.md`)**:
  - Đạt trạng thái **PASS TOÀN DIỆN**.
  - Bốn finding kiểm thử được đóng chính thức:
    - `P6-01` (**CLOSED**): Thành phần UI xác thực render đúng dữ liệu synthetic qua contracts, SourceViewer hiển thị trích dẫn thật, không dùng test-only props.
    - `P6-02` (**CLOSED**): Báo cáo kiểm chứng Report 05 và Demo Script Draft 05 bao phủ đầy đủ 104 matrix points và 20 interaction checks.
    - `P6-03` (**CLOSED**): Ranh giới bảo mật và session được chứng minh với 3 danh tính cấm truy cập (unauthenticated, non-admin, non-manager).
    - `P6-04` (**CLOSED**): Kịch bản demo chuẩn hóa bám sát năng lực Phase 7.
- **Gói 6 Lượt 2 (Verdict 03 - `PHASE7_PACKAGE06_ROUND02_CODEX_VERDICT_03.md`)**:
  - Đạt trạng thái **PASS TOÀN DIỆN**.
  - Ba finding nâng cao được đóng chính thức:
    - `R2-01` (**CLOSED**): Input/request thực cập nhật reactive state của JSDOM/React; bổ sung đầy đủ unexpected-fetch guard, runtime-error guard và console-error guard.
    - `R2-02` (**CLOSED**): Ranh giới module cô lập, mock đơn nhiệm không rò rỉ seam.
    - `R2-03` (**CLOSED**): Tối ưu hóa chuyển động, hỗ trợ đầy đủ `prefers-reduced-motion` và bảo vệ CSP nonce.
- **Các gói trước đó**: Gói 5 (`P5-01/02/03`), VisualFix07 (`R07-01/02`) và `F06` đều giữ nguyên trạng thái **CLOSED**.

### 1.2. Giới hạn kỹ thuật lịch sử của Phase 6 Gate & Runner R08
Theo hồ sơ nghiệm thu Gate Phase 6 (`PHASE6_PROTOTYPE_ACCEPTANCE_2026-10-30.md` và `PHASE6_GATE.md`):
- Phase 6 được người dùng nghiệm thu ở **phạm vi prototype với các giới hạn kỹ thuật được ghi nhận**.
- **Runner R08 cũ**:
  - Codex từng chạy độc lập đạt 34/34 PASS trên 8 shards trong 190.1s.
  - Tuy nhiên, trong quá trình phát triển (Claude runs), runner từng gặp lỗi cạn kiệt bộ nhớ ảo Windows (`VirtualAlloc` exhaustion / heap pressure) dẫn đến crash tiến trình Node.js hoặc timeout khi chạy đồng thời nhiều worker.
  - Vấn đề stream đóng sớm (`early stream closure warning`) từng xuất hiện ở vòng test r04.
  - Tồn tại độ lệch môi trường AI (`S-PS01-01`): Môi trường smoke lịch sử kế thừa cấu hình `fake AI/embedding`, trong khi các luồng upload tài liệu và AI live thực tế chưa được kiểm thử trong môi trường production.
  - **80 test tích hợp cơ sở dữ liệu** bị bỏ qua (skipped) trong các lượt chạy offline do yêu cầu bắt buộc phải có cụm PostgreSQL + `pgvector` đang hoạt động.
- **Đặc thù Phase 7 Redesign**: Giao diện người dùng trong Phase 7 là một cuộc tái thiết kế toàn diện về typography, màu sắc, khoảng cách, bố cục thẻ và luồng thao tác. Do đó, 7 test visual snapshot cũ (`visual.spec.ts`) **chắc chắn sẽ báo lệch diff 100%** nếu so sánh với ảnh baseline của Phase 6. Việc tách biệt kiểm thử chức năng (functional) khỏi so sánh visual là nguyên tắc bắt buộc.

---

## 2. Kiểm Kê Chỉ Đọc Môi Trường & Codebase Hiện Tại

Bảng phân loại mức độ tin cậy của thông tin:
- `[ĐÃ XÁC NHẬN]`: Thu được từ việc chạy lệnh kiểm tra trực tiếp qua PowerShell/Node trên máy chủ.
- `[SUY LUẬN CÓ CĂN CỨ]`: Đọc từ mã nguồn, schema Drizzle hoặc cấu hình công khai của dự án.
- `[CHƯA BIẾT/THIẾU ĐIỀU KIỆN]`: Yêu cầu cấu hình thêm hoặc người dùng phải phê duyệt/cung cấp.

### 2.1. Môi trường mạng, dịch vụ & daemons

| Thành phần | Trạng thái ghi nhận | Phân loại | Chi tiết kỹ thuật & Đánh giá rủi ro |
| :--- | :--- | :--- | :--- |
| **Cổng 5432** | **LISTENING** (`0.0.0.0:5432`) | `[ĐÃ XÁC NHẬN]` | Đang bị chiếm bởi tiến trình `postgres.exe` (PID 8156) thuộc dịch vụ Windows `postgresql-x64-18`. **TUYỆT ĐỐI KHÔNG** dùng cổng này cho test tích hợp để tránh ghi đè dữ liệu cục bộ của máy host. |
| **Cổng 15432** | **FREE** (Chưa mở) | `[ĐÃ XÁC NHẬN]` | Trống hoàn toàn trên loopback `127.0.0.1`. Thích hợp làm cổng cô lập cho cụm PostgreSQL synthetic. |
| **Cổng 3000** | **FREE** (Chưa mở) | `[ĐÃ XÁC NHẬN]` | Trống hoàn toàn trên `127.0.0.1`. Sẵn sàng cho máy chủ Next.js dev server. |
| **Cổng 8080** | **FREE** (Chưa mở) | `[ĐÃ XÁC NHẬN]` | Trống hoàn toàn. |
| **Docker Engine** | **NOT INSTALLED** | `[ĐÃ XÁC NHẬN]` | Lệnh `docker` trả về `CommandNotFoundException`. Không có Docker CLI/Daemon trong PATH. |
| **WSL** | **NOT INSTALLED** | `[ĐÃ XÁC NHẬN]` | Windows Subsystem for Linux chưa được cài đặt trên máy chủ. |
| **Host PostgreSQL** | **Đang chạy** (Service `postgresql-x64-18`) | `[ĐÃ XÁC NHẬN]` | Bản cài đặt PostgreSQL 18 tại `C:\Program Files\PostgreSQL\18`. Kiểm tra thư mục extension `share\extension` và `lib`: **KHÔNG CÓ extension pgvector (`vector.control`, `vector.dll`)**. |
| **Node.js** | **v24.15.0** | `[ĐÃ XÁC NHẬN]` | Khớp hoàn toàn với phiên bản chuẩn hóa từ Phase 6 Gate. |
| **npm** | **11.12.1** | `[ĐÃ XÁC NHẬN]` | Hoạt động bình thường. |
| **Playwright** | **1.63.0** | `[ĐÃ XÁC NHẬN]` | Cài đặt trong `node_modules/@playwright/test`. |
| **Browser Binaries** | **PRESENT** | `[ĐÃ XÁC NHẬN]` | Đã có sẵn `chromium-1243` và `chromium_headless_shell-1243` tại `C:\Users\admin\AppData\Local\ms-playwright`. |

> [!CAUTION]
> **Điểm nghẽn hạ tầng then chốt (`CHƯA BIẾT/THIẾU ĐIỀU KIỆN`)**:
> 1. Máy chủ hiện **chưa có Docker**, do đó không thể khởi động container `pgvector/pgvector:pg17` tự động theo file `docker-compose.yml`.
> 2. PostgreSQL 18 của Windows trên máy chủ **chưa cài extension pgvector**.
> 3. Migration `0000_phase_1_foundation.sql` yêu cầu bắt buộc `CREATE EXTENSION IF NOT EXISTS "vector";`. Nếu chạy migration vào PostgreSQL không có pgvector, lệnh sẽ lỗi ngay lập tức.
> 
> **Phương án giải quyết đề xuất**: Xem chi tiết tại Mục 3.1 và Mục 5.

---

### 2.2. Cơ chế xác thực và phiên làm việc (Session)

Dựa trên kiểm tra mã nguồn tại [session.ts](file:///d:/VAB%20AI/src/modules/auth/application/session.ts), [credentials-provider.ts](file:///d:/VAB%20AI/src/modules/auth/infrastructure/credentials-provider.ts) và [proxy.ts](file:///d:/VAB%20AI/src/proxy.ts):

1. **Cookie & Ký Token (`[ĐÃ XÁC NHẬN]` & `[SUY LUẬN CÓ CĂN CỨ]`)**:
   - Tên cookie: `vab_session` (hoặc cấu hình qua biến môi trường `AUTH_COOKIE_NAME`).
   - Cấu trúc: Chuỗi mã hóa HMAC chứa payload: `userId`, `email`, `firstName`, `lastName`, `roles`, `departmentIds`, `departmentCodes`, `sessionVersion`.
   - Thuộc tính cookie: `HttpOnly`, `SameSite=Lax`, `Path=/`, thời hạn 8 giờ (`maxAge: 28800`).

2. **Chế độ Demo Auth (`ENABLE_DEMO_AUTH="true"`)**:
   - Khi chạy ở môi trường phát triển/kiểm thử (`NODE_ENV !== "production"`):
     - Mật khẩu đăng nhập cố định cho mọi tài khoản demo là: **`DemoOnly!2026`** (`[ĐÃ XÁC NHẬN]`).
     - Tỷ lệ thử đăng nhập giới hạn có thể mở rộng lên 100 lần qua biến `E2E_LOGIN_RATE_LIMIT=100`.
   - Nếu `DATABASE_URL` chưa kết nối (offline fallback): Hệ thống tự động cấp phát đối tượng `demoUser` trong bộ nhớ mà không chặn người dùng.
   - Khi có `DATABASE_URL` (chế độ tích hợp đầy đủ): Hệ thống truy vấn bảng `users` để kiểm tra cờ `active` và đối chiếu `sessionVersion` (chống token cũ bị thu hồi), đồng thời load lại phân quyền mới nhất từ `user_roles`, `user_functional_role_assignments` và `user_departments`.

3. **Danh sách Persona Synthetic có sẵn trong mã nguồn**:

| Email | Họ tên | Vai trò (Role) | Phòng ban | Cấp độ bảo mật (Clearance) |
| :--- | :--- | :--- | :--- | :--- |
| `employee@demo.local` | An Nguyễn | `EMPLOYEE` | OPERATIONS | `INTERNAL` |
| `manager@demo.local` | Minh Trần | `MANAGER` | OPERATIONS | `INTERNAL` |
| `admin@demo.local` | Linh Phạm | `ADMIN` | IT | `CONFIDENTIAL` |
| `credit.employee@demo.local` | Hà Lê | `EMPLOYEE` | CREDIT | `INTERNAL` |
| `sysadmin@demo.local` | Admin Hệ Thống | `SYSTEM_ADMIN` | IT / SYSTEM | `RESTRICTED` |

4. **Các lớp bảo vệ (Guards) trong ứng dụng**:
   - **Lớp Edge / Middleware ([proxy.ts](file:///d:/VAB%20AI/src/proxy.ts))**: Kiểm tra sự hiện diện của cookie `vab_session` với mọi route bắt đầu bằng `/app`, `/admin`, `/audit`. Nếu thiếu, chuyển hướng 307 về `/login?from=<pathname>`. Tạo CSP nonce ngẫu nhiên bảo vệ chống XSS.
   - **Lớp Server Page Guard ([requireUser()](file:///d:/VAB%20AI/src/modules/auth/application/session.ts#L155))**: Đọc cookie, giải mã token HMAC, kiểm tra trạng thái hoạt động trong DB. Chuyển hướng về `/login` nếu token không hợp lệ.
   - **Lớp Phân Quyền Route ([requirePermission()](file:///d:/VAB%20AI/src/modules/auth/application/session.ts#L161))**: Kiểm tra quyền truy cập (ví dụ: `admin:access`). Nếu người dùng vi phạm:
     - Ghi nhận nhật ký kiểm toán: `auditService.record({ action: "PERMISSION_DENIED", outcome: "DENIED" })`.
     - Chuyển hướng về giao diện từ chối truy cập: `/app/forbidden` (render component `<PermissionDenied />`).
   - **Lớp API Route Handler ([authorizeApi()](file:///d:/VAB%20AI/src/modules/auth/application/api-authorization.ts))**: Kiểm tra origin hợp lệ và vai trò của user; trả về HTTP `403 Forbidden` kèm mã lỗi JSON nếu vi phạm.

---

### 2.3. Cơ sở dữ liệu, Schema & Dữ liệu mẫu (Seed)

1. **Công cụ Migration & Schema (`[ĐÃ XÁC NHẬN]`)**:
   - Sử dụng **Drizzle ORM** với driver `postgres-js`.
   - Vị trí schema: [schema.ts](file:///d:/VAB%20AI/src/modules/database/schema.ts).
   - Thư mục migrations: `drizzle/` gồm 9 tệp migration từ `0000_phase_1_foundation.sql` đến `0008_session_version.sql`.
   - Extensions yêu cầu: `pgcrypto` (hỗ trợ gen_random_uuid) và `vector` (pgvector lưu embedding 1536 chiều).

2. **Dữ liệu mẫu từ kịch bản nạp (`scripts/seed.ts`)**:
   - **Phòng ban**: 7 phòng ban (`OPERATIONS`, `CREDIT`, `RISK`, `COMPLIANCE`, `IT`, `HR`, `DIGITAL_BANKING`).
   - **Vai trò**: 3 vai trò cơ bản (`EMPLOYEE`, `MANAGER`, `ADMIN`) và vai trò hệ thống (`SYSTEM_ADMIN`).
   - **Người dùng**: 4 người dùng mặc định (`employee`, `manager`, `admin`, `credit.employee`) có mật khẩu băm bcrypt của chuỗi `"DemoOnly!2026"`.
   - **Tài liệu & Vector**: Bộ tài liệu mẫu quy trình định danh khách hàng (KYC/SOP), phân đoạn chunks và vector embedding 1536 chiều được tính toán theo hàm băm sha256 (`deterministic-hash-v1`).
   - **Phân quyền tài liệu**: Các quy tắc gán quyền theo phòng ban và cấp độ bảo mật (chặn `EMPLOYEE` xem tài liệu `RESTRICTED`).

3. **Cơ chế dọn dẹp dữ liệu (`scripts/clean-test-data.mjs`)**:
   - Xóa bỏ có chủ đích các bản ghi tạm thời được tạo ra trong quá trình E2E:
     - Các ủy quyền có tiền tố `E2E Phase 5D %`.
     - Các trích dẫn và tài liệu có tiêu đề `Synthetic E2E SOP %`.
     - Các ca xử lý (cases) kiểm thử `E2E identity review` hoặc `Mobile audit %`.
   - Đảm bảo cơ sở dữ liệu có thể lặp lại trạng thái sạch sau mỗi lượt kiểm thử.

---

### 2.4. Danh mục 34 Test Cases E2E của Suite R08

Sau khi phân tích trực tiếp toàn bộ 8 tệp kiểm thử trong thư mục `e2e/`, tổng số 34 test cases được phân bổ và phân loại như sau:

| Tệp kiểm thử | Số test | Phân loại chính | Tài khoản sử dụng | Phụ thuộc DB / Mock |
| :--- | :---: | :--- | :--- | :--- |
| [admin.spec.ts](file:///d:/VAB%20AI/e2e/admin.spec.ts) | 10 | Chức năng Quản trị & RBAC | `sysadmin@demo.local`, `employee@demo.local` | DB (Users, Org, Policies, Delegations) |
| [auth.spec.ts](file:///d:/VAB%20AI/e2e/auth.spec.ts) | 3 | Xác thực & Phân quyền cơ bản | `employee@demo.local`, `admin@demo.local` | DB / Demo Auth Session |
| [chat.spec.ts](file:///d:/VAB%20AI/e2e/chat.spec.ts) | 3 | Trò chuyện AI & Lịch sử hội thoại | `employee@demo.local` | DB + Fake AI Stream (NDJSON) |
| [documents.spec.ts](file:///d:/VAB%20AI/e2e/documents.spec.ts) | 4 | Quản trị tài liệu & Phân lập phòng ban | `admin@demo.local`, `employee@demo.local`, `credit.employee@demo.local` | DB (Documents, Versions, Chunks, Permissions) |
| [interaction-audit.spec.ts](file:///d:/VAB%20AI/e2e/interaction-audit.spec.ts) | 5 | Tương tác giao diện & Nhật ký audit | `employee@demo.local`, `admin@demo.local` | DB + UI State |
| [phase4.spec.ts](file:///d:/VAB%20AI/e2e/phase4.spec.ts) | 1 | Luồng xử lý ca (Case) & Tái xác thực | `employee@demo.local`, `credit.employee@demo.local` | DB (Cases, Files, Citations) |
| [capture.spec.ts](file:///d:/VAB%20AI/e2e/capture.spec.ts) | 1 | Chụp ảnh kiểm toán (Capture) | `employee@demo.local` | UI thuần (Xuất ảnh bằng chứng) |
| [visual.spec.ts](file:///d:/VAB%20AI/e2e/visual.spec.ts) | 7 | Kiểm thử Snapshot trực quan cũ | `employee@demo.local` | So sánh pixel với ảnh baseline Phase 6 |
| **TỔNG CỘNG** | **34** | **26 Functional + 1 Capture + 7 Visual Snapshots** | | |

---

## 3. Phương Án Thực Thi Tích Hợp Local Cụ Thể (CHƯA THỰC THI)

> [!IMPORTANT]
> Toàn bộ phần dưới đây là **bản kế hoạch hành động chi tiết phục vụ rà soát và phê duyệt**. Tuyệt đối không được tự ý thực thi bất kỳ bước nào cho đến khi nhận được chỉ thị bằng văn bản từ người dùng hoặc Codex.

### 3.1. Phương án Database Synthetic Cô Lập

1. **Thông số kết nối cô lập**:
   - Host: `127.0.0.1` (chỉ lắng nghe trên loopback, không mở ra mạng ngoài).
   - Cổng: **`15432`** (tuyệt đối không đụng chạm đến cổng 5432 đang chạy tiến trình của máy chủ).
   - Tên database: `vab_integration_synthetic`.
   - Tên người dùng: `vab_test_runner`.
   - Mật khẩu synthetic: `SyntheticDevOnly!2026`.
   - Chuỗi kết nối hoàn chỉnh:
     ```text
     DATABASE_URL="postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic"
     ```

2. **Giải pháp khởi tạo hạ tầng DB (Xử lý khoảng trống Docker & pgvector)**:
   - **Lựa chọn 1 (Khuyến nghị chuẩn Docker Desktop)**:
     - Cài đặt Docker Desktop trên Windows 11.
     - Chạy container độc lập:
       ```powershell
       docker run -d --name vab-synthetic-postgres -p 127.0.0.1:15432:5432 -e POSTGRES_DB=vab_integration_synthetic -e POSTGRES_USER=vab_test_runner -e POSTGRES_PASSWORD=SyntheticDevOnly!2026 pgvector/pgvector:pg17
       ```
     - Ưu điểm: Đóng gói sẵn PostgreSQL 17 và `pgvector 0.8.0+`, không can thiệp vào registry hay dịch vụ Windows hiện hữu, teardown sạch sẽ trong 1 lệnh.
   - **Lựa chọn 2 (Nếu không thể dùng Docker)**:
     - Tải tệp nhị phân `pgvector` biên dịch sẵn cho PostgreSQL 18 Windows (gồm `vector.dll` đưa vào `C:\Program Files\PostgreSQL\18\lib` và `vector.control`, `vector--*.sql` đưa vào `C:\Program Files\PostgreSQL\18\share\extension`).
     - Tạo cơ sở dữ liệu phụ `vab_integration_synthetic` trực tiếp trong cluster PostgreSQL 18 hiện có qua lệnh SQL: `CREATE DATABASE vab_integration_synthetic;`.
     - *Lưu ý*: Lựa chọn này bắt buộc phải kết nối vào cổng 5432, do đó tiềm ẩn rủi ro tác động nếu không kiểm soát chặt quyền và tiền tố bảng. Lựa chọn 1 vẫn là giải pháp cách ly an toàn nhất.

3. **Quy trình Migration & Seed**:
   - **Bước 1 — Kiểm tra kết nối**: Chạy `node scripts/check-database.mjs` với `DATABASE_URL` trỏ tới cổng 15432 để đảm bảo database sẵn sàng và extension vector đã kích hoạt.
   - **Bước 2 — Chạy Migrations**: Chạy `node scripts/migrate.mjs` áp dụng 9 file migration từ `drizzle/`.
   - **Bước 3 — Nạp dữ liệu mẫu**: Chạy `npx tsx scripts/seed.ts` để nạp người dùng, phòng ban, phân quyền và tài liệu KYC/SOP mẫu.
   - **Bước 4 — Dọn dẹp & Rollback**: Sau khi hoàn thành kiểm thử, thực thi script `node scripts/clean-test-data.mjs` và hủy container synthetic.

---

### 3.2. Ma Trận Kịch Bản Kiểm Thử Tích Hợp Tối Thiểu (3 Hành Trình Cốt Lõi)

Bám sát kịch bản demo đã thống nhất trong [PHASE7_DEMO_SCRIPT_DRAFT_05.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_05.md), thay vì chạy ồ ạt 34 test cases, lượt tích hợp local đầu tiên sẽ tập trung xác minh 3 hành trình cốt lõi sau:

```mermaid
flowchart TD
    subgraph J1["Hành trình 1: Cán bộ tín dụng (Employee)"]
        A1["/login: employee@demo.local"] --> A2["/app: ChatWorkspace"]
        A2 --> A3["Gửi câu hỏi: 'Quy trình xác minh...'"]
        A3 --> A4["Nhận NDJSON Stream + Citation Badge"]
        A4 --> A5["Bấm trích dẫn -> Mở SourceViewer Drawer"]
        A5 --> A6["Điều hướng /app/cases & Xem Lịch sử"]
        A6 --> A7["Đăng xuất -> Về /login"]
    end

    subgraph J2["Hành trình 2: Quản trị viên (Admin / Sysadmin)"]
        B1["/login: admin@demo.local"] --> B2["/app/admin: Overview Metrics"]
        B2 --> B3["Duyệt Cây Cơ Cấu /organization"]
        B3 --> B4["Kiểm tra Danh Sách /users"]
        B4 --> B5["Xem Chính Sách V2 /policies"]
        B5 --> B6["Chạy Simulator Phân Quyền 10-bước"]
        B6 --> B7["Xem & Quản Lý Ủy Quyền /delegations"]
    end

    subgraph J3["Hành trình 3: Ranh Giới Bảo Mật & Phân Quyền"]
        C1["Employee cố truy cập /app/admin"] --> C2["requirePermission chặn -> 403 / Redirect /app/forbidden"]
        C3["Employee gọi API GET /api/admin/overview"] --> C4["authorizeApi trả về HTTP 403 Forbidden"]
        C5["Credit Employee đọc tài liệu IT Restricted"] --> C6["Document Guard chặn -> 403 Forbidden"]
        C2 & C4 & C6 --> C7["Ghi nhận Audit Log: PERMISSION_DENIED"]
    end
```

#### Bảng chi tiết đặc tả 3 Hành trình:

| Tiêu chí | Hành trình 1: Cán bộ tín dụng (Employee) | Hành trình 2: Quản trị viên (Admin) | Hành trình 3: Phân quyền & Từ chối (Guard) |
| :--- | :--- | :--- | :--- |
| **URL khởi đầu** | `/login` -> `/app` | `/login` -> `/app/admin` | `/login` -> trực tiếp truy cập `/app/admin` |
| **Tài khoản** | `employee@demo.local` / `DemoOnly!2026` | `admin@demo.local` / `DemoOnly!2026` | `employee@demo.local` (hoặc `credit.employee`) |
| **Dữ liệu nhập mẫu** | Query: *"Quy trình xác minh thông tin khách hàng cá nhân"* | Chọn Subject: Employee, Resource: KYC Doc, Action: Read trong Simulator | Cố tình truy cập route quản trị hoặc tải tài liệu mật khác phòng ban |
| **API Endpoints gọi** | `POST /api/auth/login`<br>`POST /api/chat` (NDJSON stream)<br>`GET /api/cases`<br>`GET /api/conversations`<br>`POST /api/auth/logout` | `POST /api/auth/login`<br>`GET /api/admin/overview`<br>`GET /api/admin/organization`<br>`GET /api/admin/users`<br>`GET /api/admin/policies`<br>`POST /api/admin/simulator`<br>`GET /api/admin/delegations` | `GET /app/admin` (bị redirect)<br>`GET /api/admin/overview` (nhận 403)<br>`GET /api/documents/[id]` (nhận 403) |
| **Trạng thái DB trước** | Seed sẵn user An Nguyễn, KYC Document và Chunks | Seed sẵn hệ thống chức vụ, 4 nhóm hạn chế, V2 policies | Seed sẵn phân quyền phòng ban độc lập giữa Operations và Credit |
| **Trạng thái DB sau** | Thêm 1 hội thoại trong `conversations`, 2 tin nhắn trong `messages`, nhật ký `LOGIN`, `MESSAGE_CREATE` trong `audit_logs` | Ghi nhận sự kiện `ADMIN_ACCESS` và `SIMULATOR_EVALUATION` trong `audit_logs` | **Không có dữ liệu bị rò rỉ**. Thêm bản ghi `PERMISSION_DENIED` chi tiết (actor, resource, action, DENIED) trong `audit_logs` |
| **Kết quả mong đợi trên UI** | - Tin nhắn user hiện ngay.<br>- Phản hồi assistant stream mượt mà.<br>- Badge trích dẫn `[1]` hiển thị rõ.<br>- Bấm trích dẫn: Drawer `SourceViewer` trượt ra với nội dung trích dẫn thật.<br>- Lịch sử hội thoại lưu đúng title. | - Thẻ số liệu tổng quan (Active Users, Policies, Delegations) hiển thị đúng.<br>- Cây cơ cấu tổ chức hiển thị đúng phân cấp.<br>- Bảng chính sách hiển thị đúng quy tắc Absolute Deny.<br>- Simulator trả về vết 10 bước chi tiết với quyết định cuối cùng. | - Truy cập `/app/admin`: Bị chặn và chuyển hướng ngay về `/app/forbidden` hiển thị component `<PermissionDenied />`.<br>- Gọi API trực tiếp: Nhận JSON `{ error: "Forbidden", code: "PERMISSION_DENIED" }` mã HTTP 403. |

---

### 3.3. Phương Án Đánh Giá & Điều Chỉnh Runner R08

1. **Phân tích tương thích giữa 34 Test cũ và Giao diện Phase 7**:
   - **Nhóm 1 — 26 Functional Tests**:
     - Về mặt logic nghiệp vụ (gửi tin nhắn, lưu DB, từ chối quyền, quản lý tài liệu), toàn bộ nghiệp vụ lõi không thay đổi.
     - *Điểm cần lưu ý về Selectors*: Một số test cũ trong `chat.spec.ts` dùng `getByLabel("Email nội bộ")` hoặc `locator("#email")`. Trong Phase 7 Redesign, component `LoginForm` và `ChatWorkspace` đã được chuẩn hóa theo chuẩn trợ năng (accessible roles, `aria-label`, placeholder chuẩn tiếng Việt). Cần kiểm tra xem các selector này có khớp hoàn toàn với DOM mới hay cần tinh chỉnh selector nhẹ để phản ánh đúng nhãn mới mà không sửa logic sản phẩm.
   - **Nhóm 2 — 7 Visual Snapshot Tests (`visual.spec.ts`)**:
     - Chứa các lệnh `expect(page).toHaveScreenshot(...)` so sánh trực tiếp hình ảnh màn hình với các ảnh baseline tạo từ thời Phase 6.
     - **Khuyến nghị dứt khoát**: **Tách hoàn toàn `visual.spec.ts` ra khỏi đợt chạy tích hợp chức năng**. Phase 7 là bản thiết kế lại giao diện có chủ đích, việc bắt hình ảnh mới khớp với Phase 6 là phi lý và sẽ làm fail test vô ích. Chỉ sinh bộ visual baseline mới sau khi toàn bộ 26 functional tests đã vượt qua và người dùng nghiệm thu giao diện.
   - **Nhóm 3 — 1 Capture Test (`capture.spec.ts`)**:
     - Dùng để chụp ảnh màn hình lưu vào thư mục báo cáo, không so sánh diff. Có thể chạy độc lập ở giai đoạn cuối để xuất evidence phục vụ báo cáo.

2. **Thứ tự thực thi đề xuất**:
   ```text
   Bước 1: Smoke 3 Hành Trình Cốt Lõi (Chat -> Admin -> Guard Denial)
       └──> Bước 2: Chạy 26 Functional E2E Tests (Tuần tự, 1 Worker)
               └──> Bước 3: Đánh giá độ ổn định & Kiểm tra rò rỉ bộ nhớ
                       └──> Bước 4: Chụp ảnh bằng chứng (capture.spec.ts)
                               └──> Bước 5: (Tùy chọn tương lai) Cập nhật Visual Baseline sau khi được duyệt
   ```

3. **Cấu hình kiểm soát tài nguyên tránh lỗi VirtualAlloc Windows**:
   - Sử dụng cờ `workers: 1` trong Playwright (chạy tuần tự từng spec, không chạy song song 8 shards đồng thời trên cùng một máy Windows).
   - Truyền biến môi trường hạn chế rò rỉ bộ nhớ:
     ```powershell
     $env:NODE_OPTIONS = "--max-old-space-size=4096"
     ```
   - Định kỳ gọi `cleanSyntheticTestData()` giữa các suite lớn để tránh phình bảng dữ liệu trong synthetic DB.

---

## 4. Kế Hoạch Thực Thi Từng Bước (Step-by-Step Runbook)

> [!WARNING]
> Đây là **kịch bản mẫu (Runbook)** dự kiến sử dụng khi được cấp quyền thực thi. Hiện tại các lệnh này **CHƯA ĐƯỢC CHẠY**.

Tất cả các biến môi trường phục vụ chạy test phải được cô lập tuyệt đối trong phiên PowerShell, không ghi vào tệp `.env` hay `.env.local` của dự án:

```powershell
# Thiết lập biến môi trường synthetic an toàn trong phiên PowerShell
$env:NODE_ENV = "development"
$env:ENABLE_DEMO_AUTH = "true"
$env:AI_PROVIDER = "fake"
$env:AI_MODEL = "deterministic-grounded-v1"
$env:EMBEDDING_PROVIDER = "fake"
$env:EMBEDDING_MODEL = "deterministic-hash-v1"
$env:LIVE_AI_ENABLED = "false"
$env:OBSERVABILITY = "off"
$env:PORT = "3000"
$env:APP_URL = "http://127.0.0.1:3000"
$env:AUTH_SECRET = "e2e-only-secret-that-is-at-least-32-characters-long"
$env:AUTH_COOKIE_NAME = "vab_session"
$env:E2E_LOGIN_RATE_LIMIT = "100"
$env:DATABASE_URL = "postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic"
```

### Bảng các bước thực thi chi tiết:

| Bước | Mã lệnh PowerShell đề xuất | Điều kiện tiên quyết | Tiêu chí dừng / Kiểm tra kết quả | Kế hoạch rollback |
| :---: | :--- | :--- | :--- | :--- |
| **01** | `docker run -d --name vab-synthetic-postgres -p 127.0.0.1:15432:5432 -e POSTGRES_DB=vab_integration_synthetic -e POSTGRES_USER=vab_test_runner -e POSTGRES_PASSWORD=SyntheticDevOnly!2026 pgvector/pgvector:pg17` | Docker đã được cài đặt; cổng 15432 trống | `docker ps` hiển thị container trạng thái `healthy` hoặc `Up` | `docker stop vab-synthetic-postgres; docker rm -v vab-synthetic-postgres` |
| **02** | `node scripts/check-database.mjs` | Bước 01 hoàn thành; biến `DATABASE_URL` đã trỏ cổng 15432 | Exit code `0`; output xác nhận kết nối TCP và extension `vector` khả dụng | Kiểm tra log container nếu lỗi |
| **03** | `node scripts/migrate.mjs` | Bước 02 pass; database trống | Output: *"Database migrations completed."* Exit code `0` | Drop database và tạo lại |
| **04** | `npx tsx scripts/seed.ts` | Bước 03 pass; 9 migration tables đã tạo | Exit code `0`; không có unhandled rejection | `node scripts/clean-test-data.mjs` |
| **05** | `Start-Process node -ArgumentList "scripts/playwright-server.mjs" -PassThru` | Bước 04 pass; cổng 3000 trống | Log máy chủ xuất hiện: *"Playwright Next.js server ready at http://127.0.0.1:3000"* | Dừng tiến trình bằng `Stop-Process` |
| **06** | `node ./node_modules/@playwright/test/cli.js test e2e/chat.spec.ts --project=chromium --reporter=list` | Máy chủ cổng 3000 phản hồi HTTP 200 | 3/3 test trong `chat.spec.ts` passed (Hành trình 1 đạt) | Gọi `cleanSyntheticTestData()` |
| **07** | `node ./node_modules/@playwright/test/cli.js test e2e/admin.spec.ts --project=chromium --reporter=list` | Hành trình 1 passed | 10/10 test trong `admin.spec.ts` passed (Hành trình 2 đạt) | Gọi `cleanSyntheticTestData()` |
| **08** | `node ./node_modules/@playwright/test/cli.js test e2e/auth.spec.ts e2e/documents.spec.ts -g "employee cannot\|isolation\|boundary" --project=chromium --reporter=list` | Hành trình 2 passed | Toàn bộ guard tests passed (Hành trình 3 đạt) | Không cần rollback |
| **09** | `node ./node_modules/@playwright/test/cli.js test e2e/admin.spec.ts e2e/auth.spec.ts e2e/chat.spec.ts e2e/documents.spec.ts e2e/interaction-audit.spec.ts e2e/phase4.spec.ts --project=chromium --reporter=list` | Cả 3 hành trình cốt lõi đều passed | Toàn bộ 26 functional tests passed; không có crash bộ nhớ | Xem xét log lỗi nếu có selector lệch |
| **10** | `node scripts/clean-test-data.mjs`<br>`docker stop vab-synthetic-postgres`<br>`docker rm -v vab-synthetic-postgres` | Hoàn thành hoặc hủy lượt chạy | Cổng 15432 đóng; container bị xóa hoàn toàn; cổng 5432 nguyên vẹn | Buộc dừng nếu container treo |

- **Thư mục lưu trữ kết quả & logs**: Toàn bộ log và video/trace kiểm thử sẽ được định tuyến vào `work/phase7/local-integration-run01/` để giữ sạch cây thư mục gốc.

---

## 5. Phân Tích Rủi Ro & Các Quyết Định Tiên Quyết

Dưới đây là các rủi ro kỹ thuật chính và các câu hỏi cần sự thống nhất trước khi tiến hành thực thi:

```mermaid
graph TD
    R1["Rủi ro 1: Máy chủ chưa có Docker Engine"] --> D1{"Quyết định 1: Cài đặt Docker Desktop hay dùng PostgreSQL Host?"}
    R2["Rủi ro 2: PostgreSQL 18 host thiếu extension vector"] --> D2{"Quyết định 2: Biên dịch pgvector vào PG 18 hay ưu tiên Docker?"}
    R3["Rủi ro 3: Trùng cổng 5432 với service hệ thống"] --> S3["Giải pháp: Cố định cổng 15432 trên Loopback"]
    R4["Rủi ro 4: Visual snapshot cũ lệch 100% với UI Phase 7"] --> D3{"Quyết định 3: Tách riêng 7 visual tests, chỉ chạy 26 functional tests?"}
    R5["Rủi ro 5: Lỗi VirtualAlloc / Cạn kiệt RAM trên Windows"] --> S5["Giải pháp: Chạy tuần tự workers=1, max-old-space=4096"]
```

### 4 Điểm Cần Quyết Định Trước Khi Cấp Quyền Thực Thi:

1. **Phương án cấp phát hạ tầng Database (`Quyết định 1 & 2`)**:
   - *Lựa chọn Khuyến nghị (A)*: Cài đặt Docker Desktop trên máy chủ Windows để chạy container `pgvector/pgvector:pg17` trên cổng 15432. Đây là phương án an toàn nhất, cô lập 100% với môi trường máy chủ.
   - *Lựa chọn Thay thế (B)*: Người dùng cung cấp hoặc cài đặt extension `pgvector` vào dịch vụ PostgreSQL 18 hiện có (`postgresql-x64-18`) và cho phép tạo database phụ `vab_integration_synthetic` trên cổng 5432.
2. **Xử lý bộ kiểm thử Visual Snapshots (`Quyết định 3`)**:
   - Thống nhất loại trừ 7 test trong [visual.spec.ts](file:///d:/VAB%20AI/e2e/visual.spec.ts) khỏi tiêu chí pass/fail của đợt kiểm thử tích hợp chức năng Phase 7. Bộ visual snapshot mới sẽ được tái lập sau khi functional tests hoàn thành.
3. **Phạm vi chạy ban đầu**:
   - Chạy kiểm chứng 3 hành trình cốt lõi trước (khoảng 15-20 phút), xuất báo cáo nghiệm thu trung gian trước khi quyết định chạy toàn bộ 26 functional tests.
4. **Cơ chế xử lý Selector UI**:
   - Cho phép cập nhật selector kiểm thử trong thư mục `e2e/` (nếu cần) để tương thích với cấu trúc DOM trợ năng mới của Phase 7, tuyệt đối không chỉnh sửa ngược lại mã nguồn sản phẩm trong `src/`.

---

## 6. Hồ Sơ Bàn Giao & Kiểm Tra Tính Toàn Vẹn

### 6.1. Danh mục tệp bàn giao trong lượt preflight này:
1. **Báo cáo tổng hợp**: [PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_01.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_01.md)
2. **Kiểm kê máy đọc**: [preflight-inventory.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight01/preflight-inventory.json)
3. **Chi tiết 34 Test Cases**: [e2e-specs-detailed.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight01/e2e-specs-detailed.json)
4. **Kế hoạch lệnh máy đọc**: [command-plan-manifest.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight01/command-plan-manifest.json)
5. **Chứng nhận bảo toàn mã nguồn**: [preservation-check.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight01/preservation-check.json) và [preservation-src-hashes.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight01/preservation-src-hashes.json)

### 6.2. Cam kết tuân thủ ranh giới:
- **0** tệp mã nguồn trong `src/` bị chỉnh sửa.
- **0** lệnh khởi động DB, app server, seed, migration hoặc kiểm thử E2E được thực thi ngoài phạm vi chỉ đọc.
- **0** thông tin nhạy cảm (secrets, API keys thật) bị đọc hoặc xuất ra báo cáo.
- Toàn bộ hồ sơ sẵn sàng để Codex và Người dùng thẩm định trước khi bước vào giai đoạn tích hợp local.
