# Báo Cáo Nghiệm Thu Kỹ Thuật Đợt 01 (Batch 01 Verification Review)

**Ngày thực hiện**: 28/10/2026  
**Dự án**: VAB Intelligence (`D:\VAB AI`)  
**Người thực hiện**: Antigravity Flash 3.8 (Thành viên D - Backend/Security, Thành viên B - Frontend, Thành viên E - QA)  
**Nhánh Git**: `phase-5d-delegation`  
**Git HEAD**: `bfa884b5ad3f9d6aef82b7b8630302f8a957c5b1`  
**Phạm vi Canonical**: `T224, T249, T253, T255`  
**Bản chất dự án**: Prototype độc lập sử dụng dữ liệu tổng hợp (synthetic fixtures); không phải hệ thống được VietABank phê duyệt, nghiệm thu hoặc đưa vào vận hành chính thức.

---

## 1. Vấn Đề Kỹ Thuật & Hành Vi Thay Đổi

Trong Đợt 01, hai nhóm vấn đề kỹ thuật lớn đã được giải quyết triệt để:

### 1.1. Chỉnh Độ Chính Xác Tài Liệu Baseline & Hợp Đồng An Ninh (Section A)
1. **Phân loại Suite Offline**: Làm rõ rằng việc chạy offline không đồng nghĩa toàn bộ mock trong bộ nhớ Node.js; module `PresidioGuardAdapter` chạy tương tác trực tiếp với tiến trình Python engine cục bộ (`presidio-guard.ts`), trong khi các module khác sử dụng fixture/in-memory mock.
2. **Lịch sử Đo lường vs Hiện tại**: Con số 354 passed / 80 skipped là kết quả do Đợt 00 báo cáo (chưa có lưu trữ JSON artifact); lần chạy Đợt 01 đã ghi nhận 388 passed / 80 skipped trên 53 files với đầy đủ artifact JSON và log tại `docs/reviews/evidence/batch01-test-results.json`.
3. **Chính xác hóa Hợp đồng RAG**: Loại bỏ quan niệm sai về "ngưỡng RAG chung 0.5". Hệ thống sử dụng tìm kiếm lai (hybrid search) kết hợp vector embedding với ngưỡng `minimumVectorSimilarity` (0.12 đối với mock/fake provider, 0.7 đối với gemini, 0.35 mặc định) và từ khóa lexical FTS, sau đó hợp nhất qua Reciprocal Rank Fusion (`k=60`). Chỉ các chunk đạt thẩm quyền mới tới BGE Reranker và context LLM; nếu thiếu căn cứ thì từ chối an toàn (refusal/abstain).
4. **Chính xác hóa Hợp đồng Scanner ClamAV**: Khi daemon ClamAV sập, socket ngắt hoặc timeout, hệ thống ném ngoại lệ `ScannerSecurityError` (`SCANNER_ERROR`, `SCANNER_TIMEOUT`, `SCANNER_UNAVAILABLE`), fail-closed chặn xử lý ngay lập tức; không tạo contract `isClean: false` và không coi lỗi kết nối là file nhiễm độc (INFECTED).
5. **Chính xác hóa Hợp đồng Telemetry**: Các chuỗi có độ dài $> 200$ ký tự bị loại bỏ hoàn toàn (`droppedCount++`, không gửi đi) thay vì cắt ngắn rồi gửi.
6. **Chính xác hóa `AUTH_SECRET`**: Được kiểm tra và xác thực độ dài $\ge 32$ ký tự khi tạo và xác thực JWT token (`createSessionToken`, `readSessionToken`); không phải là startup boot gate chặn tiến trình Node.
7. **Đúng Route Thực Tế**: Đã sửa các route theo cây `src/app/api` thực: `/api/cases/[id]/files` (thay vì `/attachments`) và `/api/documents/[id]/versions/[versionId]/download`.
8. **Trạng thái T246 & T237**: T246 được đánh giá là `PARTIAL/UNVERIFIED` do chưa chạy công cụ quét chuyên dụng (npm audit, gitleaks/trufflehog); không đưa ra khẳng định tuyệt đối khi chưa có bằng chứng và không in secret. T237 phân biệt rõ ràng giữa 4 header an ninh cơ bản hiện có và việc chưa triển khai CSP.

### 1.2. Ổn Định Runtime & Chuẩn Hóa Thông Báo Lỗi API (Section B)
1. **Trang Tri thức (`src/app/app/knowledge/page.tsx`)**:
   - Trước đây: Truy vấn danh sách phòng ban qua CSDL (`getDb().select().from(orgUnits)`) nằm ngoài khối `try/catch`. Khi cơ sở dữ liệu gặp sự cố kết nối, trang bị crash 500 hoặc rò rỉ lỗi SQL.
   - Thay đổi: Bọc truy vấn phòng ban trong khối `try/catch` có fallback an toàn (`departmentsAvailable = false`), hiển thị thông báo lỗi inline thân thiện kèm nút retry (`Thử lại`).
   - Giữ nguyên `requireUser()` nằm ngoài khối `try/catch` dữ liệu, bảo đảm không nuốt auth redirect và mã 403.
   - Giữ nguyên giới hạn phạm vi phòng ban: người dùng không phải Admin chỉ truy vấn phòng ban của mình; người dùng không thuộc đơn vị nào không bị truy vấn mở rộng trái phép.
2. **Chuẩn hóa Thông báo Lỗi 8 Route API Admin**:
   - Tạo module xử lý lỗi tập trung `src/modules/admin/application/api-errors.ts`:
     - Danh mục `KNOWN_ADMIN_DOMAIN_ERRORS`: ánh xạ các lỗi nghiệp vụ đã biết sang mã HTTP phù hợp (400 validation, 404 not found).
     - Hàm `parseDomainError`: nhận diện các lỗi nghiệp vụ định kiểu mà không dùng heuristic tìm kiếm từ khóa trong chuỗi lỗi thô.
     - Hàm `handleAdminApiError`: che giấu 100% lỗi hệ thống/SQL bất ngờ thành mã `500` và trả thông báo tiếng Việt an toàn: `{ error: safeMessage, code: "INTERNAL_SERVER_ERROR", message: safeMessage }`.
     - Log máy chủ được khử nhiễm: phân loại lỗi theo allowlist tên lỗi chuẩn (phân loại tên bất thường/sentinel thành `CustomError`) và xác thực context/correlationId theo mẫu an toàn; tuyệt đối không in tham số SQL, URL nội bộ, connection string hay credentials.
     - Tương thích client consumer (`src/components/admin/*`): Do các component giao diện hiển thị `data.error`, việc đặt thông báo tiếng Việt an toàn vào trường `error` giúp người dùng cuối nhận được thông báo rõ ràng, không thấy chuỗi thô `INTERNAL_SERVER_ERROR`.
   - 8 Route API đã cập nhật:
     1. `/api/admin/organization` (GET)
     2. `/api/admin/overview` (GET)
     3. `/api/admin/users` (GET, POST)
     4. `/api/admin/policies` (GET, POST)
     5. `/api/admin/restricted-groups` (GET, POST)
     6. `/api/admin/simulator` (POST)
     7. `/api/admin/delegations` (GET, POST)
     8. `/api/admin/embeddings` (GET, POST: trả về mã `503` khi backend chưa sẵn sàng, giữ nguyên hợp đồng `EMBEDDING_FAILED`)

---

## 2. Danh Sách Tệp Đã Sửa Đổi & Lý Do Kỹ Thuật

| STT | Đường Dẫn Tệp | Loại Thay Đổi | Lý Do Kỹ Thuật |
| :---: | :--- | :---: | :--- |
| 1 | `src/modules/admin/application/api-errors.ts` | Tạo mới | Cung cấp helper xử lý lỗi và log server tập trung, an toàn, che giấu chi tiết hệ thống và ánh xạ lỗi domain chuẩn. |
| 2 | `src/modules/admin/application/api-errors.test.ts` | Tạo mới | Bộ test kiểm chứng lỗi domain, lỗi bất ngờ, khử nhiễm log và ngăn chặn rò rỉ sentinel (8/8 tests đạt). |
| 3 | `src/app/app/knowledge/page.tsx` | Chỉnh sửa | Bọc truy vấn phòng ban `orgUnits` trong `try/catch`, thêm inline error UI và retry form; bảo toàn auth redirect. |
| 4 | `src/app/app/knowledge/page.test.tsx` | Tạo mới | Bộ test hành vi trang Tri thức: phân quyền admin/non-admin, no-membership, auth redirect, lỗi query (5/5 tests đạt). |
| 5 | `src/app/api/admin/organization/route.ts` | Chỉnh sửa | Áp dụng `handleAdminApiError`, che giấu lỗi SQL nội bộ khi tải cây đơn vị. |
| 6 | `src/app/api/admin/overview/route.ts` | Chỉnh sửa | Áp dụng `handleAdminApiError`, che giấu lỗi khi tính toán tổng quan thống kê. |
| 7 | `src/app/api/admin/users/route.ts` | Chỉnh sửa | Áp dụng `handleAdminApiError` cho cả GET và POST, che giấu lỗi database khi gán vai trò. |
| 8 | `src/app/api/admin/policies/route.ts` | Chỉnh sửa | Áp dụng `handleAdminApiError` cho cả GET và POST khi tải và cập nhật chính sách tài liệu. |
| 9 | `src/app/api/admin/restricted-groups/route.ts` | Chỉnh sửa | Áp dụng `handleAdminApiError` cho cả GET và POST khi cập nhật thành viên nhóm hạn chế. |
| 10 | `src/app/api/admin/simulator/route.ts` | Chỉnh sửa | Áp dụng `handleAdminApiError`, ngăn chặn rò rỉ thông tin nội bộ khi mô phỏng quyền thất bại. |
| 11 | `src/app/api/admin/delegations/route.ts` | Chỉnh sửa | Phân biệt lỗi nghiệp vụ (`CANNOT_DELEGATE_TO_SELF` $\rightarrow$ 400, `DELEGATION_NOT_FOUND` $\rightarrow$ 404) với lỗi bất ngờ (500). |
| 12 | `src/app/api/admin/embeddings/route.ts` | Chỉnh sửa | Bọc try/catch cho GET và POST, trả về trạng thái `503 Service Unavailable` an toàn khi embedding backend chưa sẵn sàng. |
| 13 | `src/app/api/admin/admin-routes.test.ts` | Tạo mới | Bộ test bao phủ 8 routes admin: auth deny, validation, domain mapping, và fault injection sentinel (18/18 tests đạt). |
| 14 | `docs/CURRENT_STATE.md` | Chỉnh sửa | Đồng bộ chính xác các hợp đồng an ninh baseline theo Section A. |
| 15 | `docs/EXECUTION_BACKLOG.md` | Chỉnh sửa | Cập nhật ledger T222–T283, trạng thái T246/T237, báo cáo Đợt 01 và đề xuất Đợt 02. |
| 16 | `docs/reviews/2026-10-28-baseline-review.md` | Chỉnh sửa | Hiệu chỉnh các trích dẫn baseline và phân loại ranh giới kiểm thử. |
| 17 | `docs/reviews/evidence/batch01-test-results.json` | Tạo mới | File kết quả kiểm thử Vitest đầy đủ định dạng JSON của Đợt 01 (388 tests passed, 0 failed). |
| 18 | `docs/reviews/evidence/batch01-test-run.log` | Tạo mới | Log thực thi chi tiết của lần chạy kiểm thử Đợt 01. |

---

## 3. Kết Quả Kiểm Tra Thực Tế (Quality Gates Đo Được)

Tất cả các lệnh kiểm tra được thực thi thực tế trên môi trường máy trạm vào ngày 28/10/2026:

```powershell
# 1. TypeScript Strict Typecheck
npm run typecheck
# Kết quả: Exit code 0, không có lỗi biên dịch.

# 2. ESLint Quality Check
npm run lint
# Kết quả: Exit code 0, 0 errors, 0 warnings (đạt chuẩn --max-warnings=0).

# 3. Prettier Formatting Check
npx prettier --check src/modules/admin/application/api-errors.ts src/app/app/knowledge/page.tsx src/app/api/admin/**/*.ts
# Kết quả: All matched files use Prettier code style (0 style warnings trên code mới).

# 4. Vitest Safe Offline Suite
npx vitest run --reporter=verbose --reporter=json --outputFile=docs/reviews/evidence/batch01-test-results.json
# Kết quả:
# Test Files:  44 passed | 9 skipped (53 total)
# Tests:       388 passed | 80 skipped (468 total)
# Duration:    112.05s
# Exit code:   0
```

### Kết Quả Kiểm Thử Fault Injection Sentinel:
- Đã tiêm synthetic sentinels:
  - SQL Injection Sentinel: `SYNTHETIC_SQL_FAULT: SELECT * FROM secret_credentials WHERE token='stn-leak-9988'`
  - Host Sentinel: `internal-db-cluster-node-04.corp.local:5432`
  - Stack Sentinel: `Error: synthetic fault injection at /var/internal/secrets/db.ts:42`
- **Kết quả**: 100% các chuỗi sentinel không bao giờ xuất hiện trong response trả về cho client hoặc trong console log của máy chủ. Client nhận được thông báo an toàn chuẩn mực và status code chính xác.

---

## 4. Các Phần Chưa Chạy & Ranh Giới Môi Trường

1. **Database Integration Tests (9 test files / 80 tests)**:
   - Tiếp tục được `describe.skip` an toàn do biến môi trường `DATABASE_URL` rỗng.
   - Quyết định này nhằm bảo vệ cơ sở dữ liệu Supabase Dev đang dùng không bị ô nhiễm dữ liệu giả lập.
   - Điều kiện gỡ bỏ: Cần khởi tạo một instance PostgreSQL kiểm thử cục bộ hoặc container Docker cô lập riêng.
2. **E2E Playwright Browser Tests**:
   - Chưa chạy trong Đợt 01 vì yêu cầu ứng dụng phải chạy cùng DB có nạp seed fixture.
   - Đợt 01 chỉ tập trung vào ranh giới runtime offline, API error handling và unit/domain tests.

---

## 5. Rủi Ro Kỹ Thuật Còn Lại

1. **Client Views Khác Có Thể Còn Đọc Trực Tiếp `error.message`**:
   - Các views chính của admin đã được rà soát và tương thích với `{ error: safeMessage }`. Tuy nhiên các component giao diện người dùng bên ngoài admin (như tài liệu, cài đặt) cần được rà soát đồng bộ trong Đợt 06–07.
2. **CSP Chưa Được Triển Khai (T237)**:
   - Ứng dụng hiện chỉ có 4 headers an ninh cơ bản. Thiếu `Content-Security-Policy` làm tăng rủi ro XSS khi render nội dung tài liệu. Cần thiết kế CSP phù hợp với cơ chế streaming của Next.js 16 trong Đợt 04.
3. **Quét Bí Mật & Phụ Thuộc (T246)**:
   - Cần thực hiện quét chính thức bằng công cụ chuyên dụng (`npm audit`, `gitleaks`) trong Đợt 04 để có căn cứ chuyển trạng thái từ `PARTIAL/UNVERIFIED` sang `VERIFIED`.

---

## 6. Checklist Nghiệm Thu Đợt 01

- [x] Không chạm vào `.env.local`, không làm rò rỉ secret vào tài liệu.
- [x] Không gọi AI trả phí hay dịch vụ đám mây bên ngoài; dùng deterministic mocks và engine cục bộ.
- [x] Không chạy seed/migration/test làm biến đổi Supabase Dev đang dùng.
- [x] Giữ nguyên 100% thay đổi của người dùng; không `git clean`, không `git reset`, không chuyển nhánh.
- [x] Sửa trang `knowledge/page.tsx` bọc `try/catch` có inline error alert và retry form, bảo toàn `requireUser()` ngoài catch.
- [x] Chuẩn hóa 8 API routes admin với module `api-errors.ts`, phân biệt domain error (400/404) và unexpected error (500), che giấu hoàn toàn SQL/stack trace.
- [x] Kiểm thử fault injection sentinel chứng minh không rò rỉ thông tin hệ thống ra response và server log.
- [x] Viết mới 3 bộ test (`knowledge/page.test.tsx`, `api-errors.test.ts`, `admin-routes.test.ts`) đạt 31/31 tests PASS.
- [x] `npm run typecheck` đạt 0 lỗi.
- [x] `npm run lint` đạt 0 lỗi, 0 cảnh báo.
- [x] Chạy offline suite đạt 44 files passed (388 tests), 9 files skipped (80 tests), 0 failures. Lưu artifact tại `docs/reviews/evidence/batch01-test-results.json` và `batch01-test-run.log`.
- [x] Hiệu chỉnh chính xác các mô tả trong `CURRENT_STATE.md`, `EXECUTION_BACKLOG.md` và `baseline-review.md` (Presidio subprocess, 354/80 unpersisted historical baseline, RAG minimumVectorSimilarity/RRF, ClamAV ScannerSecurityError, Telemetry omit >200 chars, AUTH_SECRET check at token sign/verify, đúng route case file/version download, T246 PARTIAL/UNVERIFIED, T237 CSP).

---

## 7. Đề Xuất Kế Hoạch Đợt Kế Tiếp (Đợt 02)

- **Tên Đợt**: Hồi Quy Phân Quyền, Admin và Parity Trên Đường Thật
- **Mã Canonical liên quan**: `T226, T227, T228, T229, T230, T231`.
- **Người thực hiện chính**: Thành viên C (AI/RAG) & Thành viên D (Backend/Security); Thành viên E (QA test design).
- **Trọng tâm công việc**:
  1. Soạn thảo bộ kịch bản đối kháng prompt injection & rò rỉ phân quyền (`T226, T227`) bằng dữ liệu synthetic.
  2. Xác minh bất biến phân quyền retrieval: các chunk ngoài thẩm quyền bị chặn triệt để trước BGE Reranker và context LLM (`T228, T229`).
  3. Rà soát tính tương đồng (parity) giữa Permission Simulator và Runtime Retrieval (`T231`).
  4. Rà soát độ phủ audit log cho các thao tác quản trị và ủy quyền (`T230`).
