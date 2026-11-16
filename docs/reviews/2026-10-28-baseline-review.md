# Báo Cáo Chốt Baseline & Kế Hoạch Thực Thi (Đợt 00)

**Ngày thực hiện**: 28/10/2026  
**Dự án**: VAB Intelligence (`D:\VAB AI`)  
**Người thực hiện**: Antigravity Flash 3.8  
**Nhánh Git**: `phase-5d-delegation`  
**Git HEAD**: `bfa884b5ad3f9d6aef82b7b8630302f8a957c5b1` (canonical timeline freeze, 2026-10-03)  
**Tài liệu tham chiếu**:  
- `docs/project-management/Timeline_v2_Canonical.md` (Mục H, I, J)  
- `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md`  
- `evaluation/reports/phase-5-final-audit.md` (Checkpoint `210e82b`, frozen ngày 03/10/2026)  
- Báo cáo đối chiếu độc lập `VAB-AI-roadmap-review-2026-10-28.md`  
- Báo cáo kiểm toán khắc phục `VAB-AI-Audit-Remediation-Report-v2.md` (27/10/2026)  

---

## 1. Xác Nhận Kho Mã & Trạng Thái Cây Làm Việc (Working Tree)

1. **Vị trí và bản chất dự án**:
   - Thư mục làm việc: `D:\VAB AI`.
   - Đây là một **prototype độc lập sử dụng dữ liệu giả lập (synthetic fixtures)**, phục vụ mục đích nghiên cứu, học thuật và chứng minh giải pháp kỹ thuật; dự án **chưa từng được VietABank đặt hàng, phê duyệt, nghiệm thu hoặc đưa vào vận hành chính thức**.
2. **Trạng thái Git**:
   - Nhánh hiện hành: `phase-5d-delegation`.
   - Commit HEAD: `bfa884b` (`docs: freeze canonical VAB Intelligence project timeline`).
   - Cây làm việc có 35 tệp đã sửa đổi (modified) và các tệp chưa theo dõi (untracked) từ các đợt rà soát trước (gồm các tệp tài liệu quản lý dự án, migration `0008_session_version.sql`, `audit-findings-regression.test.ts`, và `page.test.tsx`).
   - Tuân thủ nghiêm ngặt quy tắc an toàn: Không thực hiện `git clean`, không `git reset`, không chuyển nhánh, không commit hay push code.
3. **Kiểm tra 6 tệp nợ định dạng Prettier**:
   - Đã chạy kiểm tra thực tế: `npx prettier --check` trên 6 tệp được ghi nhận từ Phase 5 Final Audit:
     - `docs/architecture/phase-5-enterprise-authorization.md`
     - `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md`
     - `docs/roadmap/phase-5-plan.md`
     - `drizzle/meta/_journal.json`
     - `drizzle/meta/0007_snapshot.json`
     - `src/modules/database/schema.ts`
   - **Kết quả đo thực tế**: Cả 6 tệp đều hiển thị cảnh báo `[warn] Code style issues found in 6 files`.
   - **Xử lý**: Giữ nguyên toàn bộ 6 tệp; không tự ý chạy reformat hàng loạt các tệp đóng băng lịch sử hoặc tệp do công cụ Drizzle sinh ra để giữ cây diff sạch và minh bạch.

---

## 2. Kết Quả Đo Lường Thực Tế Của Quality Gates

Mọi kết quả dưới đây là số liệu đo được thực tế trên máy trạm tại ngày 28/10/2026, tách biệt rõ ràng giữa các bài test chạy offline trong bộ nhớ và các suite kiểm thử yêu cầu cơ sở dữ liệu sống:

| Quality Gate | Lệnh Thực Hiện | Kết Quả Thực Tế Đo Được | Đánh Giá Kỹ Thuật |
| :--- | :--- | :--- | :--- |
| **TypeScript** | `npm run typecheck`<br>(`tsc --noEmit`) | **PASS (0 lỗi)** | Toàn bộ 214 tệp trong `src`, `scripts`, `evaluation` biên dịch sạch, không có lỗi kiểu dữ liệu. |
| **ESLint** | `npm run lint`<br>(`eslint . --max-warnings=0`) | **PASS (0 lỗi, 0 cảnh báo)** | Đạt tiêu chuẩn chất lượng cao nhất, tuân thủ cấu hình Next.js 16.3.6 và TypeScript rules. |
| **Prettier** | `npx prettier --check <6_files>` | **6 files cảnh báo style** | Giữ nguyên nợ định dạng lịch sử của 6 tệp frozen/generated. |
| **Vitest Offline Suite** | `npx vitest run`<br>*(Không nạp `.env.local`)* | **PASS (41 passed, 9 skipped / 50 files)**<br>**354 tests passed, 80 skipped, 0 failed**<br>*(Báo cáo tại Đợt 00)* | Đạt 100% các suite kiểm thử cô lập/offline tại Đợt 00 (chưa có file log/JSON lưu trữ đầy đủ). Suite offline không đồng nghĩa toàn mock in-memory thuần túy mà Presidio Guard chạy với Python process/engine cục bộ. Đợt 01 đã bổ sung 3 test files, đạt 388 passed / 80 skipped trên 53 files và lưu đầy đủ artifact tại `docs/reviews/evidence/batch01-test-results.json`. |
| **Database Test Suite** | 9 test files phụ thuộc DB sống | **TỰ ĐỘNG SKIP AN TOÀN (80 tests)** | Tự động nhận diện `DATABASE_URL` rỗng và bỏ qua an toàn, bảo vệ Supabase Dev đang dùng không bị ghi đè. |
| **E2E Playwright** | `npm run test:e2e` | **CHƯA CHẠY TRONG ĐỢT 00** | Cần môi trường app server có DB seed cô lập; đợt 00 chỉ thực hiện kiểm tra đọc/offline. |

---

## 3. Kiểm Kê Scripts Cơ Sở Dữ Liệu & Thiết Lập Quy Trình Chạy Offline An Toàn

### 3.1. Phân loại scripts tác động cơ sở dữ liệu
- **Scripts có mutation (Ghi/Xóa DB)**:
  - `npm run db:migrate` (`scripts/migrate.mjs`)
  - `npm run db:seed` (`scripts/seed.ts`)
  - `npm run db:seed:phase5b` (`scripts/seed-phase5b.ts`)
  - `npm run db:seed:all`
  - `npm run embed:backfill` (`scripts/embed-backfill.ts`)
  - `npm run test:db`
  - `npm run test:e2e`
- **Cảnh báo về `npm test`**: Lệnh `npm test` trong `package.json` có cờ `--env-file-if-exists=.env.local`. Nếu `.env.local` chứa kết nối Supabase Dev, việc chạy `npm test` sẽ thực thi các test DB và làm biến đổi dữ liệu trên Supabase Dev!

### 3.2. Quy trình chạy Offline An Toàn (Safe Offline Mode)
- **Lệnh chạy**: `npx vitest run` (không nạp file `.env.local`).
- **Cơ chế bảo vệ**: Khi `process.env.DATABASE_URL` là `undefined`, 9 file kiểm thử phụ thuộc DB sau đây sẽ tự động kích hoạt `describe.skip` và không gửi bất kỳ kết nối mạng hay truy vấn SQL nào:
  1. `src/modules/admin/application/admin-service.test.ts` (13 tests)
  2. `src/modules/ai/phase46-database.test.ts` (3 tests)
  3. `src/modules/authorization/application/delegation-service.test.ts` (18 tests)
  4. `src/modules/authorization/application/policy-loader.test.ts` (3 tests)
  5. `src/modules/cases/phase4-database.test.ts` (10 tests)
  6. `src/modules/conversations/adaptive-conversation-database.test.ts` (11 tests)
  7. `src/modules/conversations/application/observability-boundary.test.ts` (4 tests)
  8. `src/modules/documents/integration/phase2-database.test.ts` (6 tests)
  9. `src/modules/rag/phase3-database.test.ts` (12 tests)

---

## 4. Chuẩn Hóa Ranh Giới Phạm Vi (Scope Standardization)

- **Phase 1 – 4**: Đã đóng băng (`896d5da`, `3e33e2c`). Các tính năng Chat, Nguồn trích dẫn, Ingestion, BGE Reranker, Presidio Guard, ClamAV harness, Langfuse mock được bảo toàn nguyên vẹn.
- **Phase 5A – 5D**: Đã đóng băng trong phạm vi phân quyền doanh nghiệp kiểm chứng cục bộ (`210e82b`).
  - Gồm: Additive schema, 10-step `AuthorizationEngineV2`, 26 nút Official Skeleton + 6 nút Pilot Demo, Admin Workspace, Permission Simulator dùng chung đường production, và Secure Temporary Delegation.
- **Phase 6**: Hardening bảo mật và đánh giá nội bộ cục bộ (không triển khai hạ tầng cloud/production).
- **Phase 7**: Tinh chỉnh giao diện (Visual Polish), chuẩn hóa copy tiếng Việt và diễn tập demo bằng fixture synthetic.
- **Danh mục hoãn lại / Mở rộng (Deferred Out-of-Scope)**:
  - Microsoft Entra ID / OIDC / MFA.
  - Cụm phân tán Redis.
  - Kho lưu trữ đám mây S3 / MinIO.
  - Tích hợp Core Banking và triển khai ngân hàng chính thức.
  - Enterprise Operations mở rộng: Access Review định kỳ, Audit Explorer trực quan hóa, phân tích từ chối truy cập (denial analytics), thông báo hết hạn chủ động, CRUD định nghĩa đơn vị/nhóm.

---

## 5. Lập Sổ Đăng Ký (Ledger) 62 Nhiệm Vụ Canonical (T222 – T283)

Đã hoàn thành rà soát và lập bảng truy vết chi tiết toàn bộ 62 nhiệm vụ trong `docs/EXECUTION_BACKLOG.md`:
- **Đã có bằng chứng lịch sử**: 4 nhiệm vụ (T231, T238, T243, T258).
- **Có thực hiện mới nhưng chưa đủ nghiệm thu**: 18 nhiệm vụ (T222, T223, T224, T225, T228, T230, T233, T234, T235, T239, T241, T247, T248, T249, T253, T255, T270).
- **Còn thiếu / Chưa triển khai**: 23 nhiệm vụ (T226, T227, T229, T232, T236, T237 [chưa có CSP], T245, T250, T252, T254, T256, T257, T259, T260, T261, T262, T264, T265, T271, T272, T274, T277, T278, T279).
- **Chưa đủ căn cứ xác minh (PARTIAL/UNVERIFIED)**: 1 nhiệm vụ (T246 - chưa quét secret bằng tool formal; không khẳng định repo hoàn toàn không có secret; không in/đọc secret).
- **Bị chặn**: 16 nhiệm vụ (T240, T242, T244, T251, T263, T266, T267, T268, T269, T273, T275, T276, T280, T281, T282, T283) do phụ thuộc DB kiểm thử cô lập hoặc các bước diễn tập trước.

---

## 6. Mô Hình Bề Mặt Đe Dọa & Ma Trận Fail-Closed

Đã hoàn thành xây dựng và bổ sung vào `docs/CURRENT_STATE.md`:
- **6 Bề mặt đe dọa**:
  1. *Upload Gateway (`/api/documents/upload`, `/api/cases/[id]/files`)*: Kiểm tra magic bytes, chặn dev scanner ở prod, ClamAV ném `ScannerSecurityError` fail-closed (không dùng contract `isClean: false`).
  2. *Chat & RAG Engine (`/api/chat`, `/api/cases`)*: Routing tất định, Candidate Discovery dùng vector (`minimumVectorSimilarity`: 0.12 fake, 0.7 gemini, 0.35 default) + lexical FTS và RRF fusion (k=60), chỉ chuyển authorized chunks tới BGE/LLM, Presidio che PII, từ chối an toàn khi thiếu nguồn.
  3. *Source Viewer (`/api/documents/[id]`, `/api/documents/[id]/versions/[versionId]/download`, `/api/cases/[id]/files`)*: `RESOURCE_ACCESS` mode giữ nguyên các bước phân quyền 3–10, kiểm tra quyền download.
  4. *Admin Workspace (`/app/admin/*`, `/api/admin/*`)*: `requirePermission("admin:access")`, transaction bảo toàn `orgUnitId` của vai trò, `SYSTEM_ADMIN` không có quyền xem nội dung nghiệp vụ, xử lý lỗi tập trung che giấu SQL/stack trace.
  5. *Delegation*: Thẩm quyền người ủy quyền bị giới hạn, cấm ủy quyền nhóm hạn chế, hết hạn tức thì tại lúc authorization.
  6. *Telemetry*: Khử nhiễm dữ liệu, whitelist thuộc tính, loại bỏ chuỗi $>200$ ký tự (drop thay vì truncate), băm SHA-256 user ID.
- **Ma trận Fail-Closed**: Định rõ hành vi bắt buộc khi thiếu cấu hình (AUTH_SECRET kiểm tra khi ký/xác thực token, DATABASE_URL, ENABLE_DEMO_AUTH), lỗi tải policy V2 (từ chối ngay, không fallback V1), lỗi tải ACL V1, và lỗi dịch vụ ngoài.

---

## 7. Tài Liệu Đã Thiết Lập & Bàn Giao

Trong Đợt 00, ba tài liệu chuẩn hóa đã được tạo lập:
1. `docs/CURRENT_STATE.md`: Báo cáo chi tiết hiện trạng kỹ thuật, kết quả đo lường, kiểm kê scripts, mô hình bề mặt đe dọa và ma trận fail-closed.
2. `docs/EXECUTION_BACKLOG.md`: Sổ đăng ký 62 nhiệm vụ canonical, danh mục hoãn lại, cấu trúc 10 đợt thực thi và kế hoạch chi tiết cho Đợt 01.
3. `docs/reviews/2026-10-28-baseline-review.md`: Báo cáo tổng hợp kết quả nghiệm thu Đợt 00.

---

## 8. Đề Xuất Chi Tiết Cho Đợt 01

- **Tên Đợt**: Ổn định Trạng Thái Lỗi Runtime & Chuẩn Hóa Thông Báo API.
- **Mã Canonical**: `T224, T249, T253, T255`.
- **Người thực hiện**: Thành viên D (Backend/Security) & Thành viên B (Frontend); Thành viên E (QA review).
- **Phạm vi tệp chỉnh sửa**:
  1. `src/app/app/knowledge/page.tsx` (bọc truy vấn departments trong `try/catch`, thêm inline error UI an toàn tương tự `cases/page.tsx`).
  2. `src/app/api/admin/organization/route.ts` (chuẩn hóa response lỗi `{ error: "INTERNAL_SERVER_ERROR" }`, log server sanitized).
  3. `src/app/api/admin/policies/route.ts` (chuẩn hóa response lỗi, che giấu lỗi SQL nội bộ).
  4. `src/app/api/admin/users/route.ts` (chuẩn hóa response lỗi khi lưu gán vai trò).
- **Tiêu chí nghiệm thu Đợt 01**:
  - `npm run typecheck` đạt 0 lỗi.
  - `npm run lint` đạt 0 lỗi, 0 cảnh báo.
  - `npx vitest run` offline đạt 100% không suy giảm.
  - Không còn route admin nào để lộ `error.message` thô ra client.
