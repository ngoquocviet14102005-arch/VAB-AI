# Gói Bàn Giao Kỹ Thuật Dự Án VAB Intelligence (Technical Handoff Package)

**Tài liệu**: Hướng dẫn cài đặt, cấu hình, kiểm thử và vận hành nguyên mẫu kỹ thuật  
**Dự án**: VAB Intelligence (`D:\VAB AI`)  
**Phiên bản mã nguồn**: Nhánh `phase-7` (HEAD commit `eff5ff8`)  
**Ngày lập**: 16/11/2026  
**Phạm vi áp dụng**: Nguyên mẫu độc lập (standalone prototype) trên dữ liệu tổng hợp (synthetic fixtures); không phải hệ thống đã được VietABank nghiệm thu, phê duyệt hay vận hành chính thức.

---

## Mục lục

1. [Yêu cầu hệ thống](#1-yêu-cầu-hệ-thống)
2. [Quy trình cài đặt sạch từ đầu trên Windows](#2-quy-trình-cài-đặt-sạch-từ-đầu-trên-windows)
   - 2.1. Lấy mã nguồn và cài đặt dependencies
   - 2.2. Thiết lập biến môi trường (.env.local)
   - 2.3. Dựng hạ tầng PostgreSQL và pgvector (Docker & Native)
   - 2.4. Khởi tạo lược đồ cơ sở dữ liệu (Migrations)
   - 2.5. Nạp dữ liệu giả lập (Seed Data)
   - 2.6. Khởi tạo Vector Embeddings (Backfill)
   - 2.7. Khởi động ứng dụng và đăng nhập kiểm thử
3. [Quy trình chạy kiểm thử (Quality Gates)](#3-quy-trình-chạy-kiểm-thử-quality-gates)
   - 3.1. Kiểm tra kiểu TypeScript & Lint
   - 3.2. Kiểm thử Vitest (Component, Offline & Database)
   - 3.3. Kiểm thử trình duyệt Playwright E2E
4. [Cấu hình AI & Ràng buộc mã nguồn](#4-cấu-hình-ai--ràng-buộc-mã-nguồn)
   - 4.1. Bảng ma trận các nhà cung cấp AI & Embeddings
   - 4.2. Ràng buộc kiểm soát fail-closed trong mã nguồn
   - 4.3. Cấu hình định tuyến Gemini đa tầng và bộ model cố định
   - 4.4. Quy định không gian vector 1536 chiều và backfill
   - 4.5. Chạy bản build production (standalone)
   - 4.6. Provider `compatible` và cổng không hỗ trợ structured output
   - 4.7. Staging nhanh trên máy cá nhân (Tailscale Funnel)
5. [Dọn dẹp, Rollback & Xử lý sự cố thường gặp](#5-dọn-dẹp-rollback--xử-lý-sự-cố-thường-gặp)
   - 5.1. Dừng dịch vụ và dọn dẹp môi trường
   - 5.2. Sự cố xung đột cổng mạng (Port Conflict)
   - 5.3. Sự cố bị đá về trang đăng nhập (/login) do rate limit
   - 5.4. Sự cố thiếu extension pgvector khi migrate
   - 5.5. Sự cố máy chủ lạnh (Cold Start) khi chạy visual tests

---

## 1. Yêu cầu hệ thống

Hệ thống được thiết kế và kiểm chứng thực tế trên môi trường Windows Server / Windows 11 với các yêu cầu kỹ thuật tối thiểu sau:

| Thành phần | Yêu cầu phiên bản | Ghi chú & Nguồn sự thật |
| :--- | :--- | :--- |
| **Hệ điều hành** | Windows 10/11 x64 hoặc Windows Server 2022 | Môi trường phát triển và kiểm thử thực tế của dự án. |
| **Node.js** | `>= 22.0.0 LTS` | Ràng buộc trong `package.json` (`engines.node: ">=22.0.0"`). |
| **Package Manager** | `npm >= 10` | Đi kèm với Node.js 22 LTS. |
| **Python** | `3.11.x – 3.13.x` | Yêu cầu để thiết lập 3 môi trường ảo cô lập (`.venv-presidio`, `.venv-docling`, `.venv-reranker`). |
| **PostgreSQL** | `18.6` (Native) hoặc `17.x` (Docker) | Hỗ trợ chuẩn extension `pgvector` phục vụ tìm kiếm vector tương đồng. |
| **pgvector** | `v0.8.7` | Cần thiết lập cho kiểu dữ liệu `vector(1536)` và chỉ mục HNSW/GIN. |
| **Build Tools** | Visual Studio Build Tools (MSVC C++) | Cần thiết nếu biên dịch extension `pgvector` native từ mã nguồn trên Windows (`nmake /F Makefile.win`). |

---

## 2. Quy trình cài đặt sạch từ đầu trên Windows

### 2.1. Lấy mã nguồn và cài đặt dependencies

Mở PowerShell tại thư mục làm việc mong muốn (ví dụ `D:\`):

```powershell
git clone <repository_url> "D:\VAB AI"
Set-Location -Path "D:\VAB AI"
git checkout phase-7
npm ci
```

> [!NOTE]
> Lệnh `npm ci` cài đặt chính xác các phiên bản dependency đã khóa trong file `package-lock.json`, bảo đảm không làm biến động cây phụ thuộc.

### 2.2. Thiết lập biến môi trường (.env.local)

Khởi tạo tệp `.env.local` từ mẫu `.env.example`:

```powershell
Copy-Item -Path ".env.example" -Destination ".env.local"
```

Giải thích chi tiết các nhóm biến môi trường trong `.env.local` (tuyệt đối không điền khóa bảo mật thật vào tài liệu hoặc commit vào Git):

#### Nhóm 1: Cơ sở dữ liệu & Xác thực (Core DB & Auth)
- `DATABASE_URL`: Chuỗi kết nối PostgreSQL. Ví dụ: `postgres://vab_test_runner:<password>@127.0.0.1:15432/vab_integration_synthetic` (khi dùng cụm native cổng 15432) hoặc `postgres://vab:vab_dev_only@localhost:5432/vab_intelligence` (khi dùng Docker cổng 5432).
- `AUTH_SECRET`: Khóa bí mật ký JWT phiên đăng nhập (chuỗi ngẫu nhiên $\ge 32$ ký tự, tạo bằng: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`).
- `AUTH_COOKIE_NAME`: Tên cookie lưu token phiên làm việc (mặc định: `vab_session`).
- `AUTH_SESSION_HOURS`: Thời hạn hiệu lực của phiên làm việc tính bằng giờ (mặc định: `8`).
- `ENABLE_DEMO_AUTH`: Cho phép cơ chế bypass xác thực demo ngoài môi trường production (`true` / `false`). Lưu ý: bắt buộc đặt `true` khi chạy suite kiểm thử quản trị `admin.spec.ts`.
- `NEXT_PUBLIC_APP_URL` & `APP_URL`: Địa chỉ gốc của ứng dụng (mặc định: `http://localhost:3000` hoặc `http://127.0.0.1:3000`). Bắt buộc phải trùng khớp với Origin của trình duyệt để vượt qua lớp bảo vệ CSRF `verifyRequestOrigin`.

#### Nhóm 2: Lưu trữ tệp & Tải lên (Object Storage)
- `OBJECT_STORAGE_LOCAL_ROOT`: Đường dẫn thư mục lưu trữ nhị phân cục bộ (mặc định: `.data/storage`).
- `STORAGE_SIGNING_SECRET`: Khóa bí mật tạo token tải tệp tạm thời ($\ge 32$ ký tự).
- `MAX_DOCUMENT_BYTES`: Dung lượng tối đa cho phép tải lên (mặc định: `26214400` bytes = 25 MB).
- `DOCUMENT_CHUNK_SIZE`: Kích thước đoạn phân tách văn bản (mặc định: `1800` ký tự).
- `DOCUMENT_CHUNK_OVERLAP`: Kích thước đoạn gối đầu giữa các chunk (mặc định: `180` ký tự).

#### Nhóm 3: Nhà cung cấp AI & Embeddings (AI Provider Configuration)
- `AI_PROVIDER`: Nhà cung cấp mô hình ngôn ngữ (`fake`, `gemini`, `openai`, `compatible`, `compatible-internal`). Mặc định phát triển: `fake`.
- `AI_MODEL`: Tên mô hình chính (khi dùng fake: `deterministic-grounded-v1`).
- `LIVE_AI_ENABLED`: Cờ kích hoạt gọi API AI thực tế bên ngoài (`false` cho chế độ offline/fake; `true` khi dùng Gemini/OpenAI live).
- `EMBEDDING_PROVIDER`: Nhà cung cấp vector embedding (`fake`, `gemini`, `openai`, `compatible`). Mặc định phát triển: `fake`.
- `EMBEDDING_MODEL`: Tên mô hình embedding (khi dùng fake: `deterministic-hash-v1`).
- `EMBEDDING_DIMENSION`: Chiều không gian vector (cố định bắt buộc: `1536`).
- `AI_INTERNAL_APPROVED`: Cổng phê duyệt bắt buộc khi sử dụng `AI_PROVIDER=compatible-internal` (`false` / `true`).

#### Nhóm 4: Cấu hình Gemini đa tầng (Gemini Adaptive Tiered Configuration)
- `GEMINI_API_KEY`: Khóa API Google Gemini (chỉ lưu phía máy chủ).
- `AI_DEFAULT_MODEL`: `gemini-3.5-flash-lite` (tầng mặc định).
- `AI_DEFAULT_THINKING_LEVEL`: `medium`.
- `AI_PREMIUM_MODEL`: `gemini-3.8-flash` (tầng cao cấp cho câu hỏi phức tạp).
- `AI_PREMIUM_THINKING_LEVEL`: `high`.
- `AI_FALLBACK_MODEL`: `gemini-3.1-flash-lite` (tầng dự phòng khi mạng lỗi).

#### Nhóm 5: Môi trường ảo Python phụ trợ (Isolated Python Adapters - Tùy chọn)
- `DOCLING_PYTHON_PATH`: Đường dẫn tệp `python.exe` trong `.venv-docling` (mặc định tự nhận diện tại `.venv-docling\Scripts\python.exe`).
- `PRESIDIO_PYTHON_PATH`: Đường dẫn tệp `python.exe` trong `.venv-presidio` (mặc định tự nhận diện tại `.venv-presidio\Scripts\python.exe`).
- `RERANKER_PYTHON_PATH`: Đường dẫn tệp `python.exe` trong `.venv-reranker` (mặc định tự nhận diện tại `.venv-reranker\Scripts\python.exe`).
- `DOCUMENT_PARSER`: Bộ phân tích tài liệu (`legacy` hoặc `docling`).
- `PII_GUARD`: Cổng bảo vệ PII (`off` hoặc `presidio`).
- `RERANKER`: Bộ tái xếp hạng RAG (`legacy` hoặc `bge`).

### 2.3. Dựng hạ tầng PostgreSQL và pgvector

Dự án cung cấp 2 phương án thiết lập cơ sở dữ liệu:

#### Phương án A: Sử dụng Docker Desktop (PostgreSQL 17)
Nếu máy trạm có cài đặt Docker Desktop:
```powershell
docker compose up -d postgres
```
Lệnh này khởi động container PostgreSQL 17 đã tích hợp sẵn `pgvector`, lắng nghe tại cổng mặc định `5432`.

#### Phương án B: Thiết lập Native Userland trên Windows (PostgreSQL 18.6 — Đã dùng thực tế ở Phase 7)
Phương án này được thực hiện trực tiếp trong không gian userland để không phụ thuộc vào Docker và không làm gián đoạn cổng PostgreSQL mặc định:

1. **Sao chép binaries PostgreSQL 18.6**:
   Sao chép các thư mục `bin`, `lib`, `share` **và `include`** (cần cho bước biên dịch pgvector: `Makefile.win` tìm `postgres.h` ở `$(PGROOT)\include\server` và `postgres.lib` ở `$(PGROOT)\lib`) từ bản cài đặt PostgreSQL 18 hệ thống sang thư mục làm việc cô lập:
   ```powershell
   New-Item -ItemType Directory -Force -Path "D:\VAB AI-infra\pg18"
   Copy-Item -Recurse "C:\Program Files\PostgreSQL\18\bin" "D:\VAB AI-infra\pg18\bin"
   Copy-Item -Recurse "C:\Program Files\PostgreSQL\18\lib" "D:\VAB AI-infra\pg18\lib"
   Copy-Item -Recurse "C:\Program Files\PostgreSQL\18\share" "D:\VAB AI-infra\pg18\share"
   Copy-Item -Recurse "C:\Program Files\PostgreSQL\18\include" "D:\VAB AI-infra\pg18\include"
   ```
   *(Đã kiểm chứng bởi reviewer: nếu thiếu `include`, `nmake /F Makefile.win` với `PGROOT=D:\VAB AI-infra\pg18` thất bại `fatal error C1083: Cannot open include file: 'postgres.h'`. Cách đã dùng thật ở Phase 7: build với `PGROOT=C:\Program Files\PostgreSQL\18` rồi chép `vector.dll` vào `lib`, `vector.control` và `vector--*.sql` vào `share\extension` của bản sao.)*

2. **Biên dịch extension pgvector v0.8.7 bằng MSVC**:
   - Tải mã nguồn pgvector tag `v0.8.7`:
     ```powershell
     git clone --depth 1 --branch v0.8.7 https://github.com/pgvector/pgvector "D:\VAB AI-infra\src\pgvector"
     ```
   - Mở cửa sổ **x64 Native Tools Command Prompt for VS 2022**, di chuyển tới thư mục mã nguồn và biên dịch:
     ```cmd
     cd /d "D:\VAB AI-infra\src\pgvector"
     set "PGROOT=D:\VAB AI-infra\pg18"
     nmake /F Makefile.win
     nmake /F Makefile.win install
     ```
     *(Kết quả tạo file `vector.dll` 285.696 bytes cài vào `D:\VAB AI-infra\pg18\lib`, các file control/sql cài vào `D:\VAB AI-infra\pg18\share\extension`).*

3. **Khởi tạo cụm CSDL (initdb) trên cổng cô lập 15432**:
   ```powershell
   # Tạo file tạm chứa mật khẩu và khởi tạo cụm dữ liệu
   Set-Content -Path "D:\VAB AI-infra\pw.tmp" -Value "vab_dev_password_2026"
   & "D:\VAB AI-infra\pg18\bin\initdb.exe" -U postgres -E UTF8 --locale=C -A scram-sha-256 --pwfile="D:\VAB AI-infra\pw.tmp" -D "D:\VAB AI-infra\pgdata_15432"
   Remove-Item "D:\VAB AI-infra\pw.tmp"

   # Cấu hình cổng 15432 và chỉ lắng nghe trên 127.0.0.1
   Add-Content -Path "D:\VAB AI-infra\pgdata_15432\postgresql.conf" -Value "`nlisten_addresses = '127.0.0.1'`nport = 15432"
   ```

4. **Khởi động cụm CSDL**:
   ```powershell
   & "D:\VAB AI-infra\pg18\bin\pg_ctl.exe" -D "D:\VAB AI-infra\pgdata_15432" -l "D:\VAB AI-infra\pgdata_15432\server.log" start
   ```

5. **Tạo Role, Database và kích hoạt extension vector**:
   ```powershell
   # Đăng nhập bằng psql tạo role và database
   & "D:\VAB AI-infra\pg18\bin\psql.exe" -p 15432 -U postgres -c "CREATE ROLE vab_test_runner WITH LOGIN SUPERUSER PASSWORD 'vab_dev_password_2026';"
   & "D:\VAB AI-infra\pg18\bin\psql.exe" -p 15432 -U postgres -c "CREATE DATABASE vab_integration_synthetic OWNER vab_test_runner;"
   & "D:\VAB AI-infra\pg18\bin\psql.exe" -p 15432 -U vab_test_runner -d vab_integration_synthetic -c "CREATE EXTENSION IF NOT EXISTS vector;"
   ```

### 2.4. Khởi tạo lược đồ cơ sở dữ liệu (Migrations)

Chạy bộ di chuyển lược đồ của Drizzle ORM (bao gồm 9 file migrations từ `0000_phase_1_foundation.sql` đến `0008_session_version.sql`):

```powershell
npm run db:migrate
```

Lệnh sẽ tạo 37 bảng nghiệp vụ trong schema `public` và bảng quản lý phiên bản `drizzle.__drizzle_migrations`.

### 2.5. Nạp dữ liệu giả lập (Seed Data)

Nạp dữ liệu mẫu tổng hợp (toàn bộ là dữ liệu nhân tạo, tuân thủ an toàn thông tin ngân hàng):

```powershell
npm run db:seed:all
```

*Lệnh trên tương đương với chạy tuần tự:*
1. `npm run db:seed`: Nạp dữ liệu nền tảng Phase 1–4 (**4 người dùng** cơ bản, **12 tài liệu**, phân quyền V1; reviewer đo trên DB trống: 4 users / 12 documents / 0 org_units). Sau khi chạy tiếp bước 2, tổng là 12 users / 19 documents / 32 org_units.
2. `npm run db:seed:phase5b`: Nạp khung cơ cấu tổ chức doanh nghiệp Phase 5B (26 đơn vị `OFFICIAL_SKELETON`, 6 đơn vị thí điểm `PILOT_DEMO`, 13 vị trí chức danh, 9 vai trò chức năng, 4 nhóm giới hạn, 8 người dùng demo và 7 tài liệu quản trị V2).

> **Chốt chặn an toàn:** cả `scripts/seed.ts` và `scripts/seed-phase5b.ts` từ chối chạy khi `NODE_ENV=production` (báo `Refusing to seed synthetic demo accounts when NODE_ENV=production.`) vì mọi tài khoản demo dùng chung mật khẩu `DemoOnly!2026`. Chỉ đặt `ALLOW_DEV_SEED=true` khi cố ý nạp dữ liệu tổng hợp vào một môi trường chạy kiểu production nội bộ.

### 2.6. Khởi tạo Vector Embeddings (Backfill)

Tạo vector embedding giả lập (1536 chiều) cho toàn bộ các đoạn văn bản đủ điều kiện tra cứu:

```powershell
npm run embed:backfill -- --fake
```

Kết quả kỳ vọng: `{"ready":18,"skipped":0,"failed":0}` (18 chunk tài liệu tổng hợp được tính toán và lưu trữ embedding).

### 2.7. Khởi động ứng dụng và đăng nhập kiểm thử

Khởi động máy chủ Next.js phát triển:

```powershell
npm run dev
```

Mở trình duyệt truy cập `http://localhost:3000/login`.

Danh sách đầy đủ 12 tài khoản demo tổng hợp (mật khẩu dùng chung: `DemoOnly!2026`, đều có mật khẩu băm bcrypt trong DB synthetic để đăng nhập trực tiếp với `ENABLE_DEMO_AUTH=false`):

**4 Tài khoản cơ bản (Phase 1–4, `scripts/seed.ts`):**
- `employee@demo.local`: Nhân viên Phòng Vận hành (`An Nguyễn`, `Operations`, `EMPLOYEE`).
- `manager@demo.local`: Trưởng phòng Vận hành (`Minh Trần`, `Operations`, `MANAGER`).
- `admin@demo.local`: Quản trị viên CNTT (`Linh Phạm`, `IT`, `ADMIN`).
- `credit.employee@demo.local`: Chuyên viên Khối Tín dụng (`Hà Lê`, `Credit`, `EMPLOYEE`).

**8 Tài khoản Pilot KHDN (Phase 5B, `scripts/seed-phase5b.ts` — cập nhật Package B):**
- `head.khdn.sme@demo.local`: Trưởng phòng KHDN SME (`Hùng Nguyễn Văn`, `CONFIDENTIAL`, `CREDIT_APPROVER`).
- `deputy.khdn.sme@demo.local`: Phó phòng KHDN SME (`Mai Trần Thị`, `CONFIDENTIAL`, `CREDIT_REVIEWER`).
- `rm.khdn@demo.local`: Chuyên viên QHKH SME (`Nam Lê Hoàng`, `INTERNAL`, `RELATIONSHIP_MANAGER`).
- `analyst.credit@demo.local`: Chuyên viên Phân tích tín dụng SME (`Tuấn Phạm Minh`, `CONFIDENTIAL`, `CREDIT_ANALYST`).
- `employee.khdn@demo.local`: Nhân viên KHDN (`Hà Đỗ Thu`, `INTERNAL`, không có vai trò chức năng).
- `sysadmin@demo.local`: Quản trị hệ thống (`Admin Hệ Thống`, Khối CNNH, `INTERNAL`, `SYSTEM_ADMIN` — truy cập `/app/admin`).
- `auditor@demo.local`: Kiểm toán viên nội bộ (`Toán Vũ Kiểm`, `RESTRICTED`, `AUDITOR`, nhóm giới hạn `INTERNAL_AUDIT`).
- `retail.staff@demo.local`: Chuyên viên QHKH Khối KHCN (`Lẻ Bùi Khách`, `INTERNAL`, `RELATIONSHIP_MANAGER`).

---

## 3. Quy trình chạy kiểm thử (Quality Gates)

### 3.1. Kiểm tra kiểu TypeScript & Lint

```powershell
# 1. Kiểm tra biên dịch TypeScript nghiêm ngặt (0 lỗi)
npm run typecheck

# 2. Kiểm tra quy tắc mã nguồn ESLint
npm run lint
```

> [!WARNING]
> Hiện trạng lệnh `npm run lint` (`eslint . --max-warnings=0`) đang ghi nhận **1 error và 7 warnings** (nợ kỹ thuật từ commit `2741110` ở các file quản trị `src/components/admin/`). Đây là phát hiện đang mở (Finding R-06).

### 3.2. Kiểm thử Vitest (Component, Offline & Database)

```powershell
# 1. Kiểm thử toàn bộ 15 test files giao diện React Component (109 tests đạt)
npx vitest run src/components

# 2. Kiểm thử bộ test cô lập offline (59 files / 569 tests đạt, 80 tests DB skip an toàn)
node scripts/run-full-suite.mjs

# 3. Kiểm thử tích hợp cơ sở dữ liệu (yêu cầu DATABASE_URL trỏ vào CSDL kiểm thử cô lập)
npm run test:db
```

### 3.3. Kiểm thử trình duyệt Playwright E2E

Hệ thống E2E gồm 7 file spec chức năng chính và 1 file chuyên dụng chụp ảnh tham chiếu:

> [!IMPORTANT]
> **Quy tắc an toàn khi chạy Playwright**:
> 1. **Giới hạn tốc độ đăng nhập in-memory**: Ứng dụng giới hạn tối đa 8 lần đăng nhập trên mỗi phiên bản tiến trình máy chủ. Do đó, khi chạy các file E2E tuần tự, **bắt buộc phải dừng và khởi động lại tiến trình máy chủ Next.js giữa mỗi file spec** để tránh tình trạng test sau bị từ chối đăng nhập và đá về `/login`.
> 2. **Demo Auth không còn bắt buộc (cập nhật 22/11/2026)**: `seed-phase5b.ts` đã cấp mật khẩu cho `sysadmin@demo.local` và 7 tài khoản pilot, nên `admin.spec.ts` chạy được với `ENABLE_DEMO_AUTH=false` (34/34 đã đo ở chế độ này). Chỉ bật `true` nếu CSDL của bạn chưa chạy `npm run db:seed:all` bản mới.
> 2b. **`visual.spec.ts` cần CSDL sạch**: ca `visual · cases` kỳ vọng danh sách Tình huống rỗng; các spec khác (`phase4`, `interaction-audit`) để lại tình huống. Hãy dựng lại CSDL (migrate + `db:seed:all` + `embed:backfill -- --fake`) trước khi chạy `visual`, hoặc chạy `visual` đầu tiên trên DB vừa dựng.
> 3. **Tuyệt đối KHÔNG chạy `e2e/capture.spec.ts`**: File này chuyên dùng để ghi đè bộ ảnh chụp tham chiếu trong `docs/ui-reference/final`.

Khởi động máy chủ kiểm thử tại một cửa sổ terminal riêng:
```powershell
$env:ENABLE_DEMO_AUTH="true"
$env:AI_PROVIDER="fake"
$env:LIVE_AI_ENABLED="false"
$env:APP_URL="http://127.0.0.1:3000"
node scripts/playwright-server.mjs
```

Tại terminal thứ hai, thực thi từng file spec:

```powershell
# 1. Kiểm thử xác thực & phân quyền đăng nhập, gồm đăng nhập tài khoản pilot (4/4 PASS)
npx playwright test e2e/auth.spec.ts

# 2. Kiểm thử quản lý tài liệu, upload & tải về (4/4 PASS)
npx playwright test e2e/documents.spec.ts

# 3. Kiểm thử kiểm toán tương tác, navigation & mobile (5/5 PASS)
npx playwright test e2e/interaction-audit.spec.ts

# 4. Kiểm thử luồng nghiệp vụ Phase 4 & vụ việc (1/1 PASS)
npx playwright test e2e/phase4.spec.ts

# 5. Kiểm thử trò chuyện RAG, trích dẫn & xem nguồn (3/3 PASS)
npx playwright test e2e/chat.spec.ts

# 6. Kiểm thử giao diện quản trị, simulator & ủy quyền (10/10 PASS)
npx playwright test e2e/admin.spec.ts

# 7. Kiểm thử hồi quy thị giác Visual Regression (7/7 PASS)
npx playwright test e2e/visual.spec.ts
```

---

## 4. Cấu hình AI & Ràng buộc mã nguồn

### 4.1. Bảng ma trận các nhà cung cấp AI & Embeddings

Hệ thống hỗ trợ 5 phương thức nhà cung cấp mô hình ngôn ngữ lớn (LLM) và 4 phương thức nhà cung cấp Embeddings (định nghĩa tại `src/modules/ai/application/config.ts` và `src/modules/ai/infrastructure/providers.ts`):

| Giá trị `AI_PROVIDER` | Loại hình | `LIVE_AI_ENABLED` | Yêu cầu API Key | Hỗ trợ Vision | Mô tả & Ranh giới an toàn |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`fake`** (Mặc định) | Cục bộ / Tất định | `false` | Không | Không | Trả về trích đoạn tổng hợp từ các chunk đã được cấp quyền; phục vụ dev/test mà không tốn chi phí. |
| **`gemini`** | Đám mây ngoài | `true` | `GEMINI_API_KEY` | Có | Sử dụng Google Gemini API theo kiến trúc định tuyến đa tầng tự động. |
| **`openai`** | Đám mây ngoài | `true` | `OPENAI_API_KEY` | Có | Sử dụng OpenAI Responses API (`gpt-6-sol`) kèm Structured Outputs. |
| **`compatible`** | HTTP Endpoint ngoài | `true` | Tùy chọn | Không | Kết nối tới máy chủ chuẩn `/chat/completions` tương thích OpenAI (cần `AI_BASE_URL`, `AI_API_KEY`). Được xử lý như dịch vụ ngoài (che PII trước khi gửi). Một số cổng (ví dụ `api.stali.vn`) bỏ qua `response_format: json_schema`, nên provider tự đưa schema vào prompt, trích và kiểm tra JSON, thử lại một lần rồi mới từ chối an toàn (xem §4.6). |
| **`compatible-internal`** | Máy chủ nội bộ bảo mật | `true` | Tùy chọn | Có | Kết nối tới mô hình nội bộ lưu trữ tại On-Premise/VPC của ngân hàng. Bắt buộc có cờ phê duyệt. |

### 4.2. Ràng buộc kiểm soát fail-closed trong mã nguồn

Mã nguồn tại `src/modules/ai/infrastructure/providers.ts` cưỡng chế các bất biến bảo mật bắt buộc sau:

1. **Chặn Fake Provider ở Production**:
   ```typescript
   if (process.env.NODE_ENV === "production" && (config.provider === "fake" || config.embeddingProvider === "fake")) {
     throw new Error("FAKE_PROVIDER_DISABLED_IN_PRODUCTION");
   }
   ```
2. **Khóa an toàn Live AI**:
   Nếu chọn `openai` hoặc `gemini` nhưng `LIVE_AI_ENABLED` không phải `"true"`, hệ thống ném ngoại lệ `LIVE_AI_DISABLED`.
3. **Cổng phê duyệt Nhà cung cấp Nội bộ**:
   Nếu chọn `compatible-internal` nhưng biến môi trường `AI_INTERNAL_APPROVED !== "true"`, hệ thống ném ngoại lệ `INTERNAL_PROVIDER_NOT_APPROVED`.

### 4.3. Cấu hình định tuyến Gemini đa tầng và bộ model cố định

Tại `src/modules/ai/application/config.ts`, hệ thống triển khai cơ chế kiểm tra tính hợp lệ của tên mô hình Gemini. Mọi giá trị sai lệch đều bị từ chối ngay lập tức:

- **Chế độ định tuyến đa tầng (Tiered Routing - Khuyến nghị)**:
  - `AI_DEFAULT_MODEL`: Bắt buộc phải là `gemini-3.5-flash-lite` (sử dụng mức suy nghĩ `medium`).
  - `AI_PREMIUM_MODEL`: Bắt buộc phải là `gemini-3.8-flash` (sử dụng mức suy nghĩ `high`).
  - `AI_FALLBACK_MODEL`: Bắt buộc phải là `gemini-3.1-flash-lite` (chỉ kích hoạt khi gặp sự cố mạng hoặc rate-limit ở tầng mặc định).
  *(Nếu cấu hình giá trị khác, hệ thống sẽ throw lỗi tương ứng: `GEMINI_DEFAULT_MODEL_INVALID`, `GEMINI_PREMIUM_MODEL_INVALID`, v.v.)*.
- **Mô hình Embedding Gemini**:
  - `EMBEDDING_MODEL`: Bắt buộc phải là `gemini-embedding-2`.
  - `EMBEDDING_DIMENSION`: Bắt buộc phải là `1536`.

### 4.4. Quy định không gian vector 1536 chiều và backfill

- Lược đồ cơ sở dữ liệu PostgreSQL quy định cứng cột `embedding` kiểu `vector(1536)`.
- Mọi mô hình embedding (dù là `fake`, `openai` hay `gemini`) đều được chuẩn hóa về đúng 1536 chiều; hệ thống kiểm tra vector nghiêm ngặt (`validateVector`), từ chối vector có chiều không khớp, chứa giá trị `NaN` hoặc vô cực.
- **Ràng buộc khi đổi mô hình embedding**: Không thể kết hợp các vector embedding được tạo ra từ các mô hình hoặc nhà cung cấp khác nhau vào cùng một không gian tìm kiếm. Khi thay đổi biến `EMBEDDING_PROVIDER` hoặc `EMBEDDING_MODEL`, **bắt buộc phải chạy lại toàn bộ quy trình backfill**:
  ```powershell
  npm run embed:backfill
  ```

---

### 4.5. Chạy bản build production (standalone)

```powershell
npm run build
# sao chép tài nguyên tĩnh cạnh server.js (giống Dockerfile)
Copy-Item .next\static .next\standalone\.next\static -Recurse
Copy-Item public .next\standalone\public -Recurse
# biến môi trường tường minh (server standalone không nạp .env.local); ví dụ tối thiểu:
# NODE_ENV=production PORT=3000 HOSTNAME=127.0.0.1 DATABASE_URL=... AUTH_SECRET=<>=32 ký tự> APP_URL=https://<host công khai>
# CSP_ENFORCE=true AI_PROVIDER=<gemini|openai|compatible...> LIVE_AI_ENABLED=true + khóa nhà cung cấp
node .next\standalone\server.js
```

- **Production cấm provider giả** (`FAKE_PROVIDER_DISABLED_IN_PRODUCTION`), cấm `ENABLE_DEMO_AUTH`, cấm `DevFileScanner`; thiếu `LIVE_AI_ENABLED=true` thì chat từ chối an toàn (đã kiểm).
- **`CSP_ENFORCE=true` là bắt buộc khi triển khai thật.** Nếu thiếu, CSP chỉ chạy ở chế độ `Report-Only` (trình duyệt báo cáo nhưng không chặn script lạ), tức là không có lớp chống XSS này.
- **`TRUSTED_PROXY_HOPS`** (mặc định `1`): số proxy đứng trước app (Cloudflare tunnel, Tailscale Funnel, reverse proxy…). Giới hạn đăng nhập theo IP lấy phần tử thứ N tính từ phải của `X-Forwarded-For`, vì phần bên trái do client tự gửi và giả mạo được. Ngoài giới hạn theo IP còn có giới hạn theo tài khoản (20 lần / 15 phút). Bộ đếm nằm trong RAM của một tiến trình: chạy nhiều instance thì cần chuyển sang kho dùng chung (Redis…).
- **`APP_URL` phải là HTTPS khi bật `CSP_ENFORCE=true`:** chỉ thị `upgrade-insecure-requests` chỉ được gửi khi cả hai đúng. Bật enforce trên HTTP thường vẫn chạy được nhưng không có chỉ thị này.
- `next.config.ts` có `outputFileTracingExcludes` để bản standalone không chứa `work/`, `docs/`, `.data/`…; nếu bạn thêm thư mục lớn mới ở gốc repo, kiểm kích thước `.next/standalone` sau khi build (hiện ~41 MB).
- Test `batch04-hardening.test.ts` đọc `.next/prerender-manifest.json`: cần có một bản `next build` trước khi chạy bộ vitest đầy đủ.
- Kết quả smoke production đã ghi ở `docs/reviews/PHASE7_R08_NATIVE_RUN_RECORD_01.md` mục 10.

### 4.6. Provider `compatible` và cổng không hỗ trợ structured output

Cổng như `api.stali.vn` chấp nhận tham số `response_format: json_schema` nhưng không thực thi, nên câu trả lời không khớp schema của ứng dụng và mọi câu hỏi bị từ chối an toàn. `CompatibleLlmProvider` (`src/modules/ai/infrastructure/providers.ts`) xử lý như sau: (1) thêm schema và yêu cầu "chỉ trả một đối tượng JSON, mọi gợi ý phải kèm `citationId`" vào system prompt; (2) trích JSON khỏi code fence/lời dẫn rồi kiểm bằng `answerSchema`; (3) nếu sai thì thử lại đúng một lần kèm lượt sửa lỗi; (4) vẫn sai thì ném `PROVIDER_STRUCTURED_OUTPUT_INVALID` (từ chối an toàn). Test: `src/modules/ai/infrastructure/compatible-provider.test.ts`. Cấu hình: `AI_PROVIDER=compatible`, `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` đúng tên model của cổng.

Đo thực tế ngày 21/11/2026 (12 câu hỏi, pipeline thật, dữ liệu staging; mẫu nhỏ, chỉ mang tính tham khảo): stali `gemini-3.8-flash` hoàn tất 10/12, thời gian trung vị ~14 giây, chậm nhất 45 giây (bị hủy do hết thời gian); Gemini gọi trực tiếp hoàn tất 11/12, trung vị ~2,3 giây, chậm nhất ~5,9 giây.

Từ ngày 23/11/2026 **staging mặc định dùng stali** cho chat (embedding vẫn gọi Gemini trực tiếp); thêm `-GeminiDirect` để gọi Gemini trực tiếp. Cả hai provider đều tự thử lại lỗi tạm thời (5xx, hết thời gian, luồng bị cắt; với stali thêm cả 429) trên cùng model, chờ theo `AI_RETRY_DELAYS_MS` (mặc định `1000,3000` ms); luồng bị cắt được thử lại không stream. Gemini trực tiếp sau đó còn chuyển sang model dự phòng; stali không có model dự phòng. Mã lỗi thật được ghi vào log server và nhật ký kiểm toán (`AI_PROVIDER_FAILURE`, trường `reason`).

### 4.7. Staging nhanh trên máy cá nhân (Tailscale Funnel)

Chỉ để thử nội bộ, **không phải môi trường production**. Scripts ở `scripts/staging/`:

| Script | Việc làm |
| :--- | :--- |
| `start-staging.ps1` (shortcut Desktop "Chay VAB Staging") | Bật PostgreSQL 15432 nếu tắt, build nếu thiếu, chạy `staging-up.ps1 -Funnel`, in link, mở file mật khẩu |
| `staging-up.ps1` | Tạo CSDL riêng `vab_staging`, migrate, seed, đặt **mật khẩu ngẫu nhiên từng tài khoản** (`.staging/credentials.txt`, gitignore), embedding thật; chạy bản standalone `NODE_ENV=production`, `CSP_ENFORCE=true`, `ENABLE_DEMO_AUTH=false`; `-Funnel` dùng Tailscale Funnel (link cố định), mặc định Cloudflare quick tunnel (link ngẫu nhiên); mặc định chat qua stali, `-GeminiDirect` gọi Gemini trực tiếp |
| `staging-down.ps1` / `stop-staging.ps1` | Dừng app và tunnel |

Điều kiện: Tailscale đã đăng nhập và Funnel được bật cho tailnet (`tailscale funnel --bg 3000`); `GEMINI_API_KEY` và `AI_API_KEY` (khóa stali; không cần nếu dùng `-GeminiDirect`) điền trong `.env.local`, script chỉ đọc đúng các tên này. `APP_URL` bắt buộc trùng URL công khai (kiểm tra nguồn gốc yêu cầu), nên script dựng URL trước khi chạy ứng dụng. Máy phải bật và không ngủ thì link mới hoạt động. Dữ liệu vẫn là dữ liệu mẫu; nội dung câu hỏi và đoạn tài liệu mẫu được gửi tới Google Gemini (hoặc stali).

## 5. Dọn dẹp, Rollback & Xử lý sự cố thường gặp

### 5.1. Dừng dịch vụ và dọn dẹp môi trường

#### Dừng cụm PostgreSQL Native
```powershell
& "D:\VAB AI-infra\pg18\bin\pg_ctl.exe" stop -D "D:\VAB AI-infra\pgdata_15432" -m fast
```

#### Dọn dẹp sạch hoàn toàn hạ tầng cục bộ (Xóa toàn bộ CSDL và binaries sao chép)
Sau khi đã dừng cụm CSDL:
```powershell
Remove-Item -Recurse -Force "D:\VAB AI-infra"
```

#### Đặt lại CSDL kiểm thử về trạng thái sạch (Reset Database)
Nếu cần xóa dữ liệu tích lũy sau nhiều lần chạy E2E mà không xóa binaries:
```powershell
& "D:\VAB AI-infra\pg18\bin\psql.exe" -p 15432 -U postgres -c "DROP DATABASE IF EXISTS vab_integration_synthetic WITH (FORCE);"
& "D:\VAB AI-infra\pg18\bin\psql.exe" -p 15432 -U postgres -c "CREATE DATABASE vab_integration_synthetic OWNER vab_test_runner;"
& "D:\VAB AI-infra\pg18\bin\psql.exe" -p 15432 -U vab_test_runner -d vab_integration_synthetic -c "CREATE EXTENSION IF NOT EXISTS vector;"
npm run db:migrate
npm run db:seed:all
npm run embed:backfill -- --fake
```

### 5.2. Sự cố xung đột cổng mạng (Port Conflict)

- **Triệu chứng**: Khi khởi động máy chủ ứng dụng hoặc CSDL, xuất hiện lỗi `EADDRINUSE: address already in use 127.0.0.1:3000` hoặc `could not bind IPv4 address "127.0.0.1": Address already in use (port 15432)`.
- **Khắc phục**:
  ```powershell
  # Tìm tiến trình đang chiếm cổng (ví dụ cổng 3000)
  $conn = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue
  if ($conn) {
    Stop-Process -Id $conn.OwningProcess -Force
    Write-Host "Da giai phong tien trinh chiem cong 3000: $($conn.OwningProcess)"
  }

  # Tìm tiến trình đang chiếm cổng 15432
  $pgConn = Get-NetTCPConnection -LocalPort 15432 -ErrorAction SilentlyContinue
  if ($pgConn) {
    Stop-Process -Id $pgConn.OwningProcess -Force
    Write-Host "Da giai phong tien trinh chiem cong 15432: $($pgConn.OwningProcess)"
  }
  ```

### 5.3. Sự cố bị đá về trang đăng nhập (/login) do rate limit

- **Triệu chứng**: Khi chạy nhiều bài kiểm thử E2E liên tiếp hoặc đăng nhập thử nhiều lần, form đăng nhập báo lỗi hoặc các trang bị chuyển hướng ngược về `/login`.
- **Nguyên nhân**: Bộ nhớ tiến trình của ứng dụng áp dụng bộ đếm giới hạn tốc độ in-memory (tối đa 8 lần thử đăng nhập thất bại/thành công trên mỗi phiên bản máy chủ).
- **Khắc phục**: Khởi động lại tiến trình Node.js máy chủ (`npm run dev` hoặc `scripts/playwright-server.mjs`) để làm mới bộ nhớ rate limiter.

### 5.4. Sự cố thiếu extension pgvector khi migrate

- **Triệu chứng**: Chạy `npm run db:migrate` thất bại với thông báo lỗi: `type "vector" does not exist`.
- **Nguyên nhân**: CSDL `vab_integration_synthetic` mới được tạo nhưng chưa được chạy lệnh `CREATE EXTENSION vector;`.
- **Khắc phục**:
  ```powershell
  & "D:\VAB AI-infra\pg18\bin\psql.exe" -p 15432 -U vab_test_runner -d vab_integration_synthetic -c "CREATE EXTENSION IF NOT EXISTS vector;"
  ```
  Sau đó chạy lại `npm run db:migrate`.

### 5.5. Sự cố máy chủ lạnh (Cold Start) khi chạy visual tests

- **Triệu chứng**: Bài kiểm thử `e2e/visual.spec.ts` (đặc biệt là test `visual · knowledge`) thất bại ngay sau khi máy chủ vừa khởi động, form đăng nhập trả về mã 400.
- **Nguyên nhân**: Trình duyệt điền form đăng nhập trước khi các tệp mã nguồn client-side React hoàn tất quá trình biên dịch Turbopack / Hydration ban đầu của Next.js (máy chủ lạnh).
- **Khắc phục**: Thực hiện chạy test đăng nhập đơn giản trước để làm nóng máy chủ trước khi chạy bộ kiểm thử thị giác:
  ```powershell
  npx playwright test e2e/auth.spec.ts
  npx playwright test e2e/visual.spec.ts
  ```

### 5.6. Sự cố máy chủ dev trả HTTP 500 ở mọi trang ("memory allocation … failed")

- **Triệu chứng**: `next dev` khởi động nhưng mọi trang trả `500`; log có `Node.js subprocess crashed while evaluating loaders [postcss]`, `memory allocation of … bytes failed`, mã thoát `0xc0000409`, import trace `src/app/globals.css`. `eslint .` cũng treo vài phút rồi sập.
- **Nguyên nhân (đã tái hiện ngày 17/11/2026)**: Tailwind v4 tự quét từ gốc dự án khi dùng `@import "tailwindcss";`; thư mục `work/` và `docs/reviews/evidence/` rất lớn (hàng chục nghìn tệp, hàng trăm MB, không bị `.gitignore`) làm PostCSS hết bộ nhớ. ESLint cũng quét `work/` vì chưa nằm trong `globalIgnores`.
- **Đã khắc phục**: `src/app/globals.css` dùng `@import "tailwindcss" source("../");` (chỉ quét `src/`); `eslint.config.mjs` thêm `work/**`, `scratch/**`, `.artifact-runtime/**`, `.vitest/**`, `Prompt/**` vào `globalIgnores` (`npm run lint` nay chạy ~14 giây). Nếu thêm lớp CSS Tailwind ở ngoài `src/`, phải thêm `@source "<đường dẫn>"` tương ứng.
