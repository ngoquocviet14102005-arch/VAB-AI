# Báo Cáo Nghiệm Thu Đợt 01 Bổ Sung (Batch 01 Follow-up Review)

**Ngày thực hiện**: 28/10/2026  
**Dự án**: VAB Intelligence (`D:\VAB AI`)  
**Người thực hiện**: Antigravity Flash 3.8  
**Nhánh Git**: `phase-5d-delegation` (HEAD: `bfa884b`)  
**Căn cứ đối chiếu**:
- Báo cáo kiểm tra độc lập Codex: `C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\outputs\VAB-AI-batch01-verification-2026-10-28.md`
- Bộ test tái hiện độc lập Codex: `C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\work\batch01-independent.test.ts`
- Canonical Tasks: `T224, T249, T253, T255`  
**Bản chất dự án**: Prototype độc lập sử dụng dữ liệu tổng hợp (synthetic fixtures); không phải hệ thống được VietABank phê duyệt, nghiệm thu hoặc đưa vào vận hành chính thức.

---

## 1. Nguyên Nhân & Khắc Phục Triệt Để 3 Vấn Đề (B01-1 – B01-3)

### 1.1. B01-1 · Ánh xạ thiếu các mã lỗi nghiệp vụ thực từ Service
- **Nguyên nhân**:
  - `KNOWN_ADMIN_DOMAIN_ERRORS` ban đầu chỉ bao quát một số lỗi của delegation mà chưa rà soát toàn bộ các `throw new Error(...)` thực tế trong `admin-service.ts` và `delegation-service.ts`.
  - Khi `adminService.simulateAccess` ném `USER_NOT_FOUND` hoặc `DOCUMENT_NOT_FOUND`, helper coi đó là lỗi bất ngờ và trả về mã `500 INTERNAL_SERVER_ERROR` thay vì mã `404 Not Found` với thông báo thân thiện.
  - Tương tự, khi `delegationService.createDelegation` ném các lỗi kiểm tra thẩm quyền như `DELEGATOR_LACKS_ACCESS_SCOPE`, helper không nhận diện được và trả về 500 thay vì mã `400 Bad Request`.
- **Giải pháp khắc phục**:
  - Đối chiếu toàn bộ mã lỗi literal throw từ `src/modules/admin/application/admin-service.ts` và `src/modules/authorization/application/delegation-service.ts`.
  - Bổ sung 10 mã admin lookup/validation và 6 mã delegation authority vào `KNOWN_ADMIN_DOMAIN_ERRORS`:
    - **404 Not Found**: `USER_NOT_FOUND`, `DOCUMENT_NOT_FOUND`, `ORG_UNIT_NOT_FOUND`, `OWNER_ORG_UNIT_NOT_FOUND`, `POSITION_NOT_FOUND`.
    - **400 Bad Request**: `INVALID_ORG_UNIT_ID`, `INVALID_POSITION_ID`, `INVALID_FUNCTIONAL_ROLE_ID`, `INVALID_RESTRICTED_GROUP_ID`, `INVALID_USER_ID`, `DELEGATOR_LACKS_ORG_AUTHORITY`, `DELEGATOR_LACKS_POSITION_AUTHORITY`, `DELEGATOR_LACKS_ACCESS_SCOPE`, `DELEGATOR_LACKS_ROLE_AUTHORITY`, `DELEGATOR_LACKS_CLEARANCE`, `APPROVER_IDENTITY_MISMATCH`.
  - Toàn bộ thông báo trả về client là chuỗi tiếng Việt cố định, an toàn, không phản ánh các tham số động hay chi tiết role/unit lọt ra ngoài.

### 1.2. B01-2 · Tra cứu map nhận thuộc tính kế thừa và trả HTTP 200
- **Nguyên nhân**:
  - Biểu thức `if (code in KNOWN_ADMIN_DOMAIN_ERRORS)` sử dụng toán tử `in`, khớp với cả các thuộc tính kế thừa từ `Object.prototype` như `constructor`, `toString`, `__proto__`.
  - Khi đó `KNOWN_ADMIN_DOMAIN_ERRORS[code]` trỏ tới hàm prototype (không phải đối tượng `{ message, status }`), khiến `domainError.status` nhận giá trị `undefined`.
  - Trong `NextResponse.json(..., { status: undefined })`, Next.js/Fetch API mặc định coi status là `200 OK`, biến ngoại lệ thành phản hồi thành công giả.
- **Giải pháp khắc phục**:
  - Thay thế toán tử `in` bằng kiểm tra sở hữu trực tiếp: `Object.hasOwn(KNOWN_ADMIN_DOMAIN_ERRORS, code)`.
  - Bổ sung kiểm tra hợp lệ nghiêm ngặt cho metadata: `typeof entry.status === "number" && entry.status >= 400 && entry.status < 500 && typeof entry.message === "string"`.
  - Các chuỗi `constructor`, `toString`, `__proto__` đều trả về `null` từ `parseDomainError` và được chuyển tới nhánh xử lý lỗi bất ngờ 500 với mã `INTERNAL_SERVER_ERROR`.

### 1.3. B01-3 · Log máy chủ tin trực tiếp `error.name`
- **Nguyên nhân**:
  - Helper trước đây lấy `error.name` từ đối tượng Error và in trực tiếp vào `console.error`: `[AdminApi:${context}] ${errorCode} (${errorTypeName}, ref: ${correlationId})`.
  - Thuộc tính `error.name` có thể bị gán chuỗi tùy ý chứa URL giả mạo, SQL, credentials giả lập hoặc ký tự xuống dòng (`\n`), dẫn đến nguy cơ log injection hoặc rò rỉ sentinel giả định.
- **Giải pháp khắc phục**:
  - Thiết lập danh sách allowlist hữu hạn các tên lỗi chuẩn của ECMAScript/Node: `new Set(["Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError", "URIError", "EvalError"])`.
  - Mọi `error.name` không nằm trong allowlist đều được phân loại an toàn thành nhãn nội bộ cố định: `"CustomError"` (hoặc `"StringError"` / `"NonError"` nếu không phải Error).
  - Khử nhiễm cả `context` và `correlationId`: chỉ chấp nhận chuỗi định danh an toàn tuân thủ `/^[a-zA-Z0-9:_-]{1,64}$/`, nếu không khớp thì thay bằng nhãn generic an toàn (`"admin-handler"` / mã ngẫu nhiên).
  - Đảm bảo 100% `console.error` và `console.warn` không chứa URL, SQL, secret giả hay ký tự xuống dòng.

---

## 2. Danh Sách Tệp Đã Sửa Đổi & Bổ Sung

| STT | Tệp Tin | Loại Thay Đổi | Nội Dung Chi Tiết |
| :---: | :--- | :---: | :--- |
| 1 | `src/modules/admin/application/api-errors.ts` | Sửa đổi | Bổ sung 16 mã lỗi domain service thật; dùng `Object.hasOwn` chặn thuộc tính prototype; phân loại `error.name` theo allowlist cố định; khử nhiễm context/correlationId. |
| 2 | `src/modules/admin/application/api-errors.test.ts` | Sửa đổi | Tích hợp trọn vẹn 8 ca kiểm thử độc lập từ Codex (`batch01-independent.test.ts`), tăng số lượng test từ 8 lên 18 tests (18/18 đạt). |
| 3 | `src/app/api/admin/admin-routes.test.ts` | Sửa đổi | Bổ sung ca test cho `USER_NOT_FOUND`, `DOCUMENT_NOT_FOUND` trên route simulator (404); `DELEGATOR_LACKS_ACCESS_SCOPE` trên route delegations (400); bổ sung bộ test tham số hóa kiểm chứng `authorizeApi("admin:access")` chặn trước I/O trên toàn bộ 13 handlers của 8 routes; tăng số lượng test từ 21 lên 38 tests (38/38 đạt). |
| 4 | `docs/CURRENT_STATE.md` | Sửa đổi | Hiệu chỉnh symbol thực: `createSessionToken`, `readSessionToken` (thay vì `signUserToken`, `verifyUserToken`). |
| 5 | `docs/reviews/2026-10-28-batch01-review.md` | Sửa đổi | Hiệu chỉnh symbol thực: query `orgUnits` trực tiếp qua CSDL (thay vì `getDepartmentList`), `createSessionToken`/`readSessionToken`, log sanitizer allowlist. |
| 6 | `docs/reviews/evidence/batch01-followup-raw.log` | Tạo mới | Transcript stdout/stderr nguyên bản của runner Vitest chạy đợt bổ sung (116,701 bytes). |
| 7 | `docs/reviews/evidence/batch01-followup-test-results.json` | Tạo mới | File kết quả kiểm thử JSON đầy đủ của runner Vitest đợt bổ sung (196,428 bytes). |
| 8 | `docs/reviews/2026-10-28-batch01-followup-review.md` | Tạo mới | Báo cáo nghiệm thu kỹ thuật chi tiết của đợt bổ sung. |

---

## 3. Bằng Chứng Kiểm Tra Thực Tế (Quality Gates)

### 3.1. Kết Quả Đo Lường Thực Tế
```powershell
# 1. TypeScript Strict Typecheck
npm run typecheck
# Lệnh: tsc --noEmit
# Kết quả: Exit code 0, 0 lỗi biên dịch.

# 2. ESLint Quality Check
npm run lint
# Lệnh: eslint . --max-warnings=0
# Kết quả: Exit code 0, 0 errors, 0 warnings.

# 3. Prettier Formatting
npx prettier --check src/modules/admin/application/api-errors.ts src/modules/admin/application/api-errors.test.ts src/app/api/admin/admin-routes.test.ts
# Kết quả: All matched files use Prettier code style.

# 4. 7 Test Suites Liên Quan (Targeted Verification)
npx vitest run src/modules/admin/application/api-errors.test.ts src/app/api/admin/admin-routes.test.ts src/app/app/knowledge/page.test.tsx src/app/app/cases/page.test.tsx src/modules/auth/application/session.test.ts src/modules/authorization/domain/engine-v2.test.ts src/modules/authorization/application/audit-findings-regression.test.ts
# Kết quả: 7 passed / 7 files; 145 passed / 145 tests (0 failed).

# 5. Full Offline Suite với JSON & Raw Output
powershell -NoProfile -Command "npx vitest run --reporter=verbose --reporter=json --outputFile=docs/reviews/evidence/batch01-followup-test-results.json *>&1 | Out-File -FilePath docs/reviews/evidence/batch01-followup-raw.log -Encoding utf8"
# Kết quả:
# Test Files: 44 passed | 9 skipped (53 total)
# Tests:      415 passed | 80 skipped (495 total)
# Duration:   94.97s
# Exit code:  0
```

### 3.2. Bảng Phân Tích Số Lượng Test Đợt 01 So Với Baseline
- **Baseline Đợt 00**: 354 passed, 80 skipped / 50 test files.
- **Đợt 01 Ban đầu**: Đã bổ sung 3 test files với 34 tests thực tế:
  - `knowledge/page.test.tsx`: 5 tests
  - `api-errors.test.ts`: 8 tests
  - `admin-routes.test.ts`: 21 tests
  - *Tổng ban đầu*: 354 + 34 = 388 passed, 80 skipped / 53 files.
- **Đợt 01 Bổ sung (Hôm nay)**:
  - `api-errors.test.ts`: tăng từ 8 lên 18 tests (+10 tests, gồm 8 ca reproduction từ Codex).
  - `admin-routes.test.ts`: tăng từ 21 lên 38 tests (+17 tests: USER_NOT_FOUND, DOCUMENT_NOT_FOUND, DELEGATOR_LACKS_ACCESS_SCOPE và 13 parameterized auth guard tests).
  - *Tổng mới đo được*: 388 + 27 = **415 passed, 80 skipped (0 failed) / 53 test files**.
- Các số liệu được lưu trữ độc lập tại `docs/reviews/evidence/batch01-followup-test-results.json` và `docs/reviews/evidence/batch01-followup-raw.log`.

---

## 4. Trạng Thái Chi Tiết Của Từng Vấn Đề (B01-1 – B01-3)

| Mã Lỗi | Mô Tả | Trạng Thái Trước Sửa | Trạng Thái Sau Sửa | File / Test Kiểm Chứng |
| :---: | :--- | :---: | :---: | :--- |
| **B01-1** | Thiếu ánh xạ lỗi domain thật từ service | `USER_NOT_FOUND` thành 500;<br>`DELEGATOR_LACKS_ACCESS_SCOPE` thành 500 | **ĐÃ GIẢI QUYẾT TRIỆT ĐỂ**<br>Ánh xạ 404 cho entity not found, 400 cho authority/validation, thông báo cố định an toàn | `api-errors.test.ts` (ca 1, 2, 7)<br>`admin-routes.test.ts` (simulator & delegations tests) |
| **B01-2** | Tra cứu map nhận thuộc tính kế thừa (`constructor`, `toString`, `__proto__`) | Nhận thuộc tính prototype $\rightarrow$ status `undefined` $\rightarrow$ HTTP 200 giả | **ĐÃ GIẢI QUYẾT TRIỆT ĐỂ**<br>`Object.hasOwn` + kiểm tra status $\rightarrow$ trả về `null`, handler trả generic 500 | `api-errors.test.ts` (ca 3 table-driven cho cả 3 thuộc tính) |
| **B01-3** | Log máy chủ tin trực tiếp `error.name` | Chèn `error.name` thô vào log $\rightarrow$ rò rỉ sentinel/URL/SQL/newline | **ĐÃ GIẢI QUYẾT TRIỆT ĐỂ**<br>Allowlist tên lỗi chuẩn; tên lạ biến thành `"CustomError"`; khử nhiễm context & correlationId | `api-errors.test.ts` (ca 4 tiêm sentinel tên lỗi) |

---

## 5. Ranh Giới Môi Trường & Giới Hạn Còn Lại

1. **Database Integration Tests (9 files / 80 tests)**:
   - Tiếp tục được `describe.skip` an toàn do biến `DATABASE_URL` rỗng.
   - Tuyệt đối không chạy lên Supabase Dev đang dùng. Chờ cấu hình instance PostgreSQL test cô lập riêng.
2. **E2E Playwright Browser Tests**:
   - Vẫn ở trạng thái PENDING do yêu cầu app server có database seed fixture chạy thật.
3. **Mock Schema trong Route Tests**:
   - Schema validation trong `admin-routes.test.ts` sử dụng mock `safeParse` để kiểm tra phân nhánh xử lý lỗi ở tầng route handler; đây không phải là chứng minh tích hợp toàn diện của schema Zod trực tiếp trên database.
4. **Quy Tắc Chuyển Đợt**:
   - Toàn bộ công việc Đợt 01 bổ sung đã khép lại an toàn. Không tự ý bắt đầu công việc của Đợt 02 trước khi có chỉ đạo từ phía người dùng.

---

## 6. Checklist Nghiệm Thu Đợt 01 Bổ Sung

- [x] Sửa triệt để B01-1: Ánh xạ đầy đủ các mã lỗi domain từ `admin-service.ts` và `delegation-service.ts` sang 404/400 với thông báo an toàn.
- [x] Sửa triệt để B01-2: Sử dụng `Object.hasOwn` và kiểm tra status range [400, 499], bảo đảm `constructor`, `toString`, `__proto__` không bao giờ trả về HTTP 200.
- [x] Sửa triệt để B01-3: Áp dụng allowlist tên lỗi chuẩn, khử nhiễm context và correlationId, ngăn chặn hoàn toàn sentinel lọt vào log máy chủ.
- [x] Tích hợp đầy đủ 8 ca kiểm thử độc lập từ Codex vào test repo (`api-errors.test.ts`), 8/8 ca đạt 100%.
- [x] Bổ sung test kiểm chứng guard authorization trước I/O trên toàn bộ 13 handlers của 8 routes admin.
- [x] `npm run typecheck` đạt 0 lỗi biên dịch.
- [x] `npm run lint` đạt 0 lỗi, 0 cảnh báo (--max-warnings=0).
- [x] Prettier đạt chuẩn trên tất cả các file mã nguồn mới và sửa đổi.
- [x] Full offline suite đạt: 44 test files passed, 9 skipped; 415 passed, 80 skipped, 0 failed.
- [x] Lưu trữ đầy đủ artifact nguyên bản: `docs/reviews/evidence/batch01-followup-raw.log` và `docs/reviews/evidence/batch01-followup-test-results.json`.
- [x] Đã chuẩn hóa chính xác tên các symbol trong tài liệu (`createSessionToken`/`readSessionToken`, truy vấn trực tiếp qua `getDb()`, log allowlist).
- [x] Không tự ý chuyển sang Đợt 02, giữ nguyên working tree không commit/push.
