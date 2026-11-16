# Báo Cáo Kỹ Thuật Đợt 04 (Chốt & Hoàn Tất): Phủ Toàn Bộ 22 Mutation Handlers, Bỏ Ngoại Lệ Admin, Sửa Xử Lý Lỗi Logout & Hiệu Chỉnh Audit/Readiness

**Dự án**: VAB Intelligence Assistant (Nguyên mẫu thử nghiệm độc lập / Synthetic Prototype, không phải hệ thống sản xuất chính thức của VietABank)  
**Môi trường thực thi**: Windows 11, Node.js `v24.15.0`, Turbopack / Next.js `16.3.6`, Vitest `v5.0.2`  
**Ngày thực hiện**: 28/10/2026  
**Tham chiếu kế hoạch**: `docs/project-management/Timeline_v2_Canonical.md` (WP6.7 & WP6.10: T237, T239, T240, T246, T247, T248), `docs/EXECUTION_BACKLOG.md`  
**Báo cáo đầu vào đối chiếu**:
- `C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\outputs\VAB-AI-batch04-verification-2026-10-28.md`
- `C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\outputs\VAB-AI-batch04-followup-verification-2026-10-28.md`  
**Bộ test độc lập đối chiếu**:
- `C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\work\batch04-independent.test.ts` (7/7 tests PASS)
- `C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\work\batch04-followup-extra.test.ts` (8/8 tests PASS)  

---

## 1. Tuyên Bố Baseline & Phân Loại Bằng Chứng Minh Bạch

Đợt 04 chốt bổ sung đã giải quyết triệt để 3 phát hiện mã nguồn (`F04-01`, `F04-02`, `F04-03`) và chuẩn hóa toàn bộ các giới hạn/kết luận theo đúng ranh giới thực tế đã quan sát:
1. **F04-01**: Phủ trực tiếp `verifyRequestOrigin(request)` lên toàn bộ 10 mutation handlers còn thiếu, nâng tổng số mutation handlers có direct guard lên **22/22 (100%)**.
2. **F04-02**: Bỏ hoàn toàn ngoại lệ `{ allowMissingProvenance: true }` bật sẵn vô điều kiện ở 6 POST admin handlers. Cập nhật test fixtures sang request hợp lệ có Origin.
3. **F04-03**: Khắc phục lỗi nuốt exception trong route `logout`. Phân biệt rõ ràng lỗi tra cứu phiên (trả 500 an toàn) với phiên vô danh (trả 303 clear cookie). Bổ sung kiểm tra lỗi thu hồi phiên (trả 500, không ghi nhận audit thành công).
4. **Hiệu chỉnh Audit & Readiness**: Ghi nhận chính xác nền tảng/workaround của Next.js SVG Image Optimization RCE (`GHSA-2464-fhr4-w9xw`), xác nhận bản vá upstream 16.4.1 của TypedArray use-cache RCE (`GHSA-673q-mjm6-r5xr`), không hardcode số lượng vulnerability như invariant, chuẩn hóa nhãn kiểm thử `HANDLER_TESTED` và làm rõ các gate runtime PostgreSQL/Browser E2E tiếp tục ở trạng thái **PENDING / NOT RUN**.

### Bảng Phân Loại Bằng Chứng Kỹ Thuật (Evidence Taxonomy)
- **`VERIFIED_CONFIG`**: Đã kiểm chứng qua mã cấu hình thực tế và transpile/evaluate qua TypeScript VM context trong cả 4 môi trường (development/production x report-only/enforce).
- **`VERIFIED_HARNESS`**: Đã kiểm chứng qua test harness cô lập với mock service và synthetic data.
- **`HANDLER_TESTED`**: Đã kiểm chứng ở cấp độ Route Handler trong process nhận `Request` chuẩn và trả `Response`/cookie thực tế với synthetic/mocked context; chưa phải HTTP server/network/browser exploit hay mutation DB thật.
- **`COMPONENT_DOM_TESTED`**: Đã kiểm chứng qua component DOM rendering bằng `@testing-library/react` trong jsdom (kiểm tra render inputs/button; chưa phải browser submit interaction).
- **`NOT RUN / PENDING`**: Các kịch bản cần trình duyệt Playwright E2E thật, multi-user concurrency, hoặc PostgreSQL ACID/rollback trực tiếp trên cơ sở dữ liệu thật.

---

## 2. F04-01: Phủ Kín Toàn Bộ 22 Mutation Handlers (Method-by-Method Matrix)

AST Inventory toàn diện trên toàn bộ các route `src/app/api/**/route.ts` xác nhận có **22 exported mutation handlers**. Tất cả 22/22 handlers hiện đã tích hợp trực tiếp `verifyRequestOrigin(request)` ngay tại cổng vào trước khi thực thi bất kỳ side effect hay business call nào:

| STT | Route Path | Method | Auth & RBAC | Origin Policy | Exemption / Provenance | Positive Control Assertion | Negative Control Assertion | Service-Call Assertion | Trạng Thái Phân Loại |
| :---: | :--- | :---: | :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| **1** | `/api/auth/login` | `POST` | Public | Same-Origin bắt buộc | Không có | 200, Set-Cookie HttpOnly Strict | 403 Forbidden | `credentialsProvider.verify` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **2** | `/api/auth/logout` | `POST` | Session | Same-Origin bắt buộc | Không có | 303 Redirect `/login`, Max-Age=0 | 403 Forbidden | `revokeUserSessions` chỉ gọi khi same-origin & user | **HANDLER_TESTED** |
| **3** | `/api/conversations` | `POST` | `workspace:access` | Same-Origin bắt buộc | Không có | 201 Created | 403 Forbidden | `createConversation` chỉ gọi khi 201 | **HANDLER_TESTED** |
| **4** | `/api/conversations/[id]` | `PATCH` | `workspace:access` | Same-Origin bắt buộc | Không có | 200 OK | 403 Forbidden | `changeConversation` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **5** | `/api/conversations/[id]` | `DELETE` | `workspace:access` | Same-Origin bắt buộc | Không có | 200 OK | 403 Forbidden | `deleteConversation` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **6** | `/api/conversations/[id]/attachments` | `POST` | `workspace:access` | Same-Origin bắt buộc | Không có | 201 Created | 403 Forbidden | `attach` chỉ gọi khi 201 | **HANDLER_TESTED** |
| **7** | `/api/conversations/[id]/feedback` | `POST` | `workspace:access` | Same-Origin bắt buộc | Không có | 200 OK | 403 Forbidden | `submitFeedback` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **8** | `/api/chat` | `POST` | `workspace:access` | Same-Origin bắt buộc | Không có | Stream SSE (200) | 403 Forbidden | `answerStream` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **9** | `/api/cases` | `POST` | `workspace:access` | Same-Origin bắt buộc | Không có | 201 Created | 403 Forbidden | `createCase` chỉ gọi khi 201 | **HANDLER_TESTED** |
| **10** | `/api/cases/[id]` | `PATCH` | `workspace:access` | Same-Origin bắt buộc | Không có | 200 OK | 403 Forbidden | `updateCase` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **11** | `/api/cases/[id]/files` | `POST` | `workspace:access` | Same-Origin bắt buộc | Không có | 201 Created | 403 Forbidden | `uploadCaseFile` chỉ gọi khi 201 | **HANDLER_TESTED** |
| **12** | `/api/cases/[id]/files/[fileId]` | `DELETE` | `workspace:access` | Same-Origin bắt buộc | Không có | 200 OK | 403 Forbidden | `removeCaseFile` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **13** | `/api/documents/upload` | `POST` | `admin:access` | Same-Origin bắt buộc | Không có | 201 Created / 400 | 403 Forbidden | Scanning & upload chỉ chạy khi same-origin | **HANDLER_TESTED** |
| **14** | `/api/documents/[id]` | `PATCH` | `admin:access` | Same-Origin bắt buộc | Không có | 200 OK (payload Zod hợp lệ) | 403 Forbidden | `updateDocumentMetadata` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **15** | `/api/documents/[id]/permissions` | `PUT` | `admin:access` | Same-Origin bắt buộc | Không có | 200 OK (permissions valid) | 403 Forbidden | `replaceDocumentPermissions` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **16** | `/api/documents/[id]/versions/[versionId]/action` | `POST` | `admin:access` | Same-Origin bắt buộc | Không có | 200 OK | 403 Forbidden | `activateDocumentVersion` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **17** | `/api/admin/users` | `POST` | `admin:access` | Same-Origin bắt buộc | **Đã bỏ exception** | 200 OK | 403 Forbidden | `updateUserAssignment` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **18** | `/api/admin/policies` | `POST` | `admin:access` | Same-Origin bắt buộc | **Đã bỏ exception** | 200 OK | 403 Forbidden | `updateDocumentPolicy` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **19** | `/api/admin/delegations` | `POST` | `admin:access` | Same-Origin bắt buộc | **Đã bỏ exception** | 200 OK / 400 domain | 403 Forbidden | `delegationService.create` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **20** | `/api/admin/restricted-groups` | `POST` | `admin:access` | Same-Origin bắt buộc | **Đã bỏ exception** | 200 OK | 403 Forbidden | `updateRestrictedGroupMembership` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **21** | `/api/admin/simulator` | `POST` | `admin:access` | Same-Origin bắt buộc | **Đã bỏ exception** | 200 OK | 403 Forbidden | `simulateAccess` chỉ gọi khi 200 | **HANDLER_TESTED** |
| **22** | `/api/admin/embeddings` | `POST` | `admin:access` | Same-Origin bắt buộc | **Đã bỏ exception** | 200 OK / 503 | 403 Forbidden | `embedEligibleChunks` chỉ gọi khi 200 | **HANDLER_TESTED** |

---

## 3. F04-02: Bỏ Ngoại Lệ Admin Thiếu Xuất Xứ (Provenance)

### 3.1. Phân Tích Lỗ Hổng & Thay Đổi Triệt Để
- **Nguyên nhân cũ**: 6 endpoint POST admin (`users`, `policies`, `delegations`, `restricted-groups`, `simulator`, `embeddings`) truyền `{ allowMissingProvenance: true }` vô điều kiện. Do đó, request từ trình duyệt không có header `Origin`/`Referer` vẫn được helper coi là `INTERNAL_PROVENANCE` và lọt qua.
- **Biện pháp xử lý**:
  - Gỡ bỏ hoàn toàn `{ allowMissingProvenance: true }` khỏi cả 6 route handlers admin. Hiện tại toàn bộ 6 handlers đều gọi:
    ```typescript
    const originResult = verifyRequestOrigin(request);
    if (!originResult.valid) {
      return NextResponse.json(
        { error: "Forbidden: Invalid request origin.", code: "FORBIDDEN_ORIGIN" },
        { status: 403 }
      );
    }
    ```
  - Tuyệt đối không dựng cơ chế machine authentication giả tạo chỉ để giữ lại bypass option.
- **Hiệu chỉnh Bộ Test Fixtures**:
  - Cập nhật toàn bộ các ca kiểm thử trong `src/app/api/admin/admin-routes.test.ts` sử dụng helper `makePostReq` gửi header `origin: "http://localhost"` và `content-type: "application/json"`, phản ánh chính xác hành vi của trình duyệt quản trị viên hợp lệ.
  - Bổ sung khối kiểm thử chuyên biệt `describe("10. Origin Guard Boundary on Admin POST Endpoints (F04-02)")` chứng minh:
    1. Request thiếu cả `Origin` lẫn `Referer` bị từ chối fail-closed với **403 Forbidden**, service admin **không bao giờ được gọi**.
    2. Request có Origin nước ngoài (`https://evil.example.test`) bị từ chối **403 Forbidden**, service admin **không bao giờ được gọi**.
    3. Request same-origin hợp lệ được phép thực thi và trả mã **200 OK**.

---

## 4. F04-03: Khắc Phục Lỗi Xử Lý Logout (Contract Before & After)

### 4.1. Bảng So Sánh Hợp Đồng Logout (Before vs After)

| Khía Cạnh | Hợp Đồng Cũ (Bị Lỗi Nuốt Exception) | Hợp Đồng Mới (Đã Khắc Phục) |
| :--- | :--- | :--- |
| **Origin Check Mismatch** | Trả 403 | Trả **403 Forbidden**, chặn trước khi tra cứu session hay gọi revoke |
| **Tra cứu Phiên ném Ngoại lệ (DB Error / Context Fault)** | Bị nuốt trong khối `catch {}`, gán `user = null` và trả **303 Redirect** như thể đăng xuất thành công | **Bắt ngoại lệ riêng biệt, trả HTTP 500 (`SESSION_LOOKUP_FAILED`)**, không ghi nhận audit thành công |
| **Người Dùng Vô Danh (`user === null`)** | Trả 303 Redirect `/login`, xóa cookie | **Giữ nguyên hợp đồng an toàn**: Trả **303 Redirect**, Set-Cookie `Max-Age=0`, **không gọi revoke hay audit** |
| **Người Dùng Hợp Lệ Đăng Xuất** | Gọi revoke, ghi audit `LOGOUT`, trả 303 Redirect | Gọi `revokeUserSessions(user.id)`, ghi audit `LOGOUT: SUCCESS`, Set-Cookie `Max-Age=0`, trả **303 Redirect** |
| **Thu Hồi Phiên Thất Bại (`revokeUserSessions` ném lỗi)** | Ném lỗi không kiểm soát hoặc ghi audit sai | **Bắt lỗi riêng biệt, trả HTTP 500 (`REVOCATION_FAILED`)**, không ghi nhận audit thành công |

### 4.2. Bằng Chứng Kiểm Thử Độc Lập & Nội Bộ
- Đạt ca kiểm thử mở rộng của Codex: `work/batch04-followup-extra.test.ts` (test 7 & 8):
  - Tra cứu session ném lỗi $\rightarrow$ `failed = r.status >= 500` đạt giá trị `true`.
  - Phiên vô danh $\rightarrow$ Trả 303, `Set-Cookie` chứa `Max-Age=0`.
- Đạt 5 ca kiểm thử chi tiết trong `batch04-hardening.test.ts`:
  - `production logout POST: clears session cookie, calls revokeUserSessions and redirects 303` (PASS)
  - `production logout POST: cross-origin attempt rejected with 403 before revoking session` (PASS)
  - `production logout POST: session lookup failure returns 500 without redirecting 303 or recording SUCCESS audit` (PASS)
  - `production logout POST: anonymous request (null user) clears cookie with 303 without calling revoke` (PASS)
  - `production logout POST: revocation failure returns 500 without reporting success` (PASS)

---

## 5. Rà Soát Phụ Thuộc, Platform Observations & Giới Hạn Nghiệm Thu

### 5.1. Bằng Chứng Phân Tích Lỗ Hổng Phụ Thuộc (`npm audit`)
- Tệp JSON thô: [`docs/reviews/evidence/npm-audit-raw.json`](file:///d:/VAB%20AI/docs/reviews/evidence/npm-audit-raw.json)
- Mã băm SHA-256 của `package-lock.json`: `83CA11D1DD07B112140351F8EE53DBD9E47DE25E0BEF09C9495BE13912E26071`
- Phân biệt rõ ràng: Báo cáo ghi nhận **11 gói phụ thuộc (vulnerable packages)** chịu ảnh hưởng từ các thông báo bảo mật, không đồng nhất với 11 advisories độc lập.
- Kiểm thử trong `batch04-hardening.test.ts` đã được hiệu chỉnh: **Không hardcode số lượng lỗ hổng như một bất biến sản phẩm (product invariant)** vì cơ sở dữ liệu advisory từ npm thay đổi theo thời gian; kiểm tra tính toàn vẹn cấu trúc của artifact.

### 5.2. Đánh Giá Khả Năng Tiếp Cận & Biện Pháp Giảm Thiểu Cụ Thể (Platform-Specific Analysis)
1. **[GHSA-2464-fhr4-w9xw](https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw) — Next.js Image Optimization SVG RCE (Critical)**:
   - *Mô tả & Điều kiện khai thác từ Vercel*: Lỗ hổng RCE thông qua API tối ưu hóa hình ảnh nội bộ của Next.js khi xử lý tệp SVG độc hại. Vercel công bố lỗ hổng ảnh hưởng trên môi trường **glibc Linux** và khuyến nghị nâng cấp `sharp >= 0.35.5`.
   - *Quan sát thực tế trên kho mã nguồn*:
     - Gói `sharp` cài đặt hiện tại trong `package-lock.json` là **0.35.5** (đã đạt mốc mitigation khuyến nghị).
     - Môi trường review/phát triển hiện hành là **Windows 11** (không chạy glibc Linux native).
     - Tệp `Dockerfile` của dự án sử dụng base image `node:22-alpine` (**musl libc**, không phải glibc Linux).
     - Cấu hình tải lên của dự án giới hạn định dạng tài liệu ngân hàng (PDF, DOCX, XLSX).
   - *Phân loại trạng thái*: **MITIGATED (LOCAL / SNAPSHOT) / CONDITIONAL (DEPLOYMENT)**. Các môi trường triển khai thực tế trên Linux glibc nếu có trong tương lai bắt buộc phải kích hoạt mitigation `sharp >= 0.35.5` hoặc cô lập container.
2. **[GHSA-673q-mjm6-r5xr](https://github.com/vercel/next.js/security/advisories/GHSA-673q-mjm6-r5xr) — Next.js `use cache` Function Returning TypedArray RCE (Critical)**:
   - *Mô tả & Điều kiện*: RCE khi sử dụng directive thử nghiệm `use cache` trong App Router mà hàm trả về nhiều TypedArray.
   - *Quan sát thực tế*: Toàn bộ mã nguồn dự án hiện **không sử dụng directive `use cache`** và không có hàm nào trả về TypedArray từ App Router cache.
   - *Tình trạng bản vá từ Upstream*: Nhà phát hành Vercel đã phát hành bản vá chính thức tại **Next.js 16.4.1** và khuyến nghị nâng cấp. Do đó, hệ thống ghi nhận trung thực là **đã có bản vá upstream** chứ không ghi “chờ upstream”.
   - *Kế hoạch khắc phục (Remediation Plan)*:
     - *Owner*: Lead Platform / Tech Lead Phase 6.
     - *Release Gate*: Kế hoạch nâng cấp Next.js từ `16.3.6` lên `16.4.1` tối thiểu cần được kiểm tra tương thích lockfile, `eslint-config-next`, Next.js internal docs và chạy trọn vẹn regression suite trước khi áp dụng. Không sử dụng `npm audit fix --force`.
   - *Phân loại trạng thái*: **OPEN / CONDITIONAL (Unreached in current source)**.
3. **Các Advisory Còn Lại**:
   - `GHSA-cjq9-62q9-8jv4` (Next.js Image SSRF - High): **MITIGATED** (chỉ tải static image nội bộ).
   - `GHSA-p3m5-59mp-jv5r` (Next.js Server Actions DoS - High): **MITIGATED** (các mutation chuyển toàn bộ sang Route Handlers có rate-limit).
   - `GHSA-3w37-wq28-93x7` (Next.js Draft Mode - Moderate): **CONDITIONAL** (không dùng Draft Mode).
   - `GHSA-4jqv-mc3x-m676` (Next.js Pages Router ISR Cache Poisoning - Moderate): **CONDITIONAL** (chỉ dùng App Router).
   - `GHSA-mrhx-c7xc-m3w5` (Zod Collection ReDoS/Memory - High): **MITIGATED** (toàn bộ payload request có Zod schema giới hạn kích thước tối đa: text max 180-4000 ký tự, max 4 attachments).
   - `GHSA-587h-7wmj-h5pm` (Vite dev server Windows bypass - High): **CONDITIONAL (DEV ONLY)** (chỉ chạy trong Vitest local).

### 5.3. Làm Rõ Các Tuyên Bố Về CSP, Giao Diện & Kiến Trúc
1. **CSP Report-Only**:
   - Cấu hình `next.config.ts` hiện tại phát ra `Content-Security-Policy-Report-Only` theo khuyến nghị của Next.js 16.3.6 docs để tránh làm vỡ client hydration do inline scripts build-time chưa có nonce.
   - Làm rõ: Cấu hình hiện tại **chưa có directive `report-uri` hay `report-to`** và hệ thống **chưa có endpoint `/api/csp-report`**; không đưa ra tuyên bố sai lệch về việc thu thập báo cáo CSP.
2. **Kiểm Thử DOM Form Đăng Nhập (`COMPONENT_DOM_TESTED`)**:
   - Tệp test `src/components/login-form.test.tsx` kiểm chứng việc render thành công các trường Email, Password và nút Đăng nhập trong DOM jsdom.
   - Làm rõ: Đây là smoke test cấu trúc DOM của component, **chưa phải kiểm thử tương tác gõ phím/submit thực tế trên trình duyệt thật (Playwright browser)**.
3. **Chính Sách Lưu Trữ & Phân Quyền Cơ Sở Dữ Liệu**:
   - Đề xuất lưu trữ audit log 365 ngày và dọn dẹp quarantine 30 ngày là **DRAFT / Bản Thảo Đề Xuất Chờ Quyết Định**, chưa phải quy định bắt buộc phải triển khai daemon/cron tự động xóa trong phạm vi prototype.
   - Cơ chế thu hồi quyền `UPDATE`/`DELETE` trên bảng `audit_logs` đối với role `app_user` là nguyên tắc an ninh lý thuyết; việc xác minh trực tiếp trên PostgreSQL tiếp tục giữ trạng thái **PENDING** chờ môi trường database kiểm thử cô lập.

---

## 6. Tổng Hợp Đo Lường Quality Gates & Đối Chiếu Độc Lập

| Bộ Kiểm Tra / Quality Gate | Lệnh Thực Thi | Kết Quả Đo Lường | Đánh Giá & Ghi Chú |
| :--- | :--- | :--- | :--- |
| **Independent Verification** *(Codex 7 checks)* | `node vitest.mjs run --config .../batch04-independent.config.mjs` | **7/7 passed (100%)** | 7 ca kiểm tra biên độc lập cũ đạt 100%. |
| **Follow-up Extra Suite** *(Codex 8 checks)* | `node vitest.mjs run --config .../batch04-followup-extra.config.mjs` | **8/8 passed (100%)** | 4 ca fail cũ (admin provenance, DELETE conv, PUT permissions, logout exception) đều đã chuyển thành **PASS**. |
| **Batch 04 Targeted Tests** | `npx vitest run src/.../batch04-hardening.test.ts` | **49/49 passed (100%)** | Bao phủ toàn diện CSP VM, 22 mutation handlers, session expiry, logout failure contract, audit schema. |
| **Admin Route Handlers** | `npx vitest run src/.../admin-routes.test.ts` | **41/41 passed (100%)** | Đã cập nhật fixtures hợp lệ; 3 tests origin boundary admin đạt. |
| **Login DOM Component** | `npx vitest run src/components/login-form.test.tsx` | **1/1 passed (100%)** | DOM smoke test render các input form (`COMPONENT_DOM_TESTED`). |
| **TypeScript Strict** | `npm run typecheck` (`tsc --noEmit`) | **PASS (0 errors)** | Không lỗi kiểu dữ liệu ở chế độ strict. |
| **ESLint Standard** | `npm run lint` (`eslint . --max-warnings=0`) | **PASS (0 warnings)** | Đạt tiêu chuẩn chất lượng mã nguồn cao nhất. |
| **Full Offline Suite** | `node scripts/run-full-suite.mjs --batch=batch04-close` | **536 passed, 80 skipped / 0 failed (58 test files)** | Chạy cô lập, hoàn tất exit code 0; lưu trữ tại `docs/reviews/evidence/batch04-close-raw.log` và `docs/reviews/evidence/batch04-close-test-results.json`; bảo toàn toàn bộ batch04 và batch04-followup raw/JSON. |

---

## 7. Kết Luận Đợt 04 Ban Đầu

1. Toàn bộ 3 vấn đề mã nguồn (`F04-01`, `F04-02`, `F04-03`) đã được xử lý tận gốc và được chứng minh bằng cả suite độc lập của Codex (7/7 checks cũ + 8/8 checks mới = 15/15 tests) và suite nội bộ repo (109/109 tests liên quan).
2. Toàn bộ 22 exported mutation handlers đã có direct Origin guard call; không còn bất kỳ exception bypass nào không có căn cứ.
3. Toàn bộ các kết luận về advisory, CSP, DOM smoke và readiness đã được hiệu chỉnh chính xác theo ranh giới thực tế đã quan sát.

---

## 8. Phụ Lục Kỹ Thuật Bổ Sung: Xử Lý Triệt Để PII Error Diagnostics (`PII-DIAG-01`), Allowlist Taxonomy Thực Sự & Phân Loại Memory Tách Biệt

### 8.1. Bối Cảnh & Hai Vấn Đề Phân Loại Chẩn Đoán Lỗi (DIAG-A & DIAG-B)
Trong đợt đối chiếu chốt PII diagnostics, bộ probe mở rộng của Codex (`work/probe-batch04-allowlist.cjs`) phát hiện hai khoảng trống chẩn đoán:
1. **DIAG-A (Regex kiểm ký tự không phải allowlist giá trị)**:
   - Trước đây `presidio-guard.ts` kiểm tra `errorType` qua regex ký tự `/^[A-Za-z0-9_]{1,50}$/`. Một worker trả về `errorType` chứa sentinel (ví dụ `SYNTHETIC_PII_0912345678`) vẫn lọt qua regex và đi vào `PiiGuardError.message` và `details`.
   - Tương tự, `child.on("error")` gán trực tiếp `err.code` và các catch block gán `err.name` mà không qua bảng đối chiếu giá trị cho phép.
2. **DIAG-B (`isMemoryError: false` bị nhận nhầm thành MemoryError)**:
   - Khi worker trả về JSON `{ "error": "...", "errorType": "ValueError", "isMemoryError": false }`, regex `/MemoryError/i.test(stdoutStr)` quét toàn bộ chuỗi JSON thô và vô tình khớp với **chính tên khóa `"isMemoryError"`**.
   - Hậu quả: Lỗi thông thường (`ValueError`) bị nhận nhầm là lỗi bộ nhớ, kích hoạt 3 lần spawn và 2 lần trễ backoff (1,200ms + 2,400ms) thay vì thoát fail-closed ngay ở lần 1.

### 8.2. Giải Pháp Khắc Phục Triệt Để & Cơ Chế Zero-Leak Diagnostics

#### 1. Allowlist Taxonomy Định Sẵn Cho Toàn Bộ Metadata Lỗi (DIAG-A)
- **Tập hợp Allowlist Cố Định**: Xây dựng các bảng định danh an toàn duy nhất:
  - `ALLOWED_WORKER_ERROR_TYPES`: `MemoryAllocationFailure`, `MemoryError`, `ValueError`, `TypeError`, `KeyError`, `RuntimeError`, `ImportError`, `ModuleNotFoundError`, `AttributeError`, `IndexError`, `FileNotFoundError`, `TimeoutError`, `GuardReturnedError`, `JSONDecodeError`, `SystemExit`, `KeyboardInterrupt`, `Exception`.
  - `ALLOWED_SPAWN_CODES`: `ENOENT`, `EACCES`, `EPERM`, `EINVAL`, `EPIPE`, `ETIMEDOUT`, `ECONNREFUSED`, `ECONNRESET`, `ENOTFOUND`, `EBADF`, `EMFILE`, `ENFILE`, `ESRCH`, `ECHILD`, `SPAWN_ERROR`.
  - `ALLOWED_ERROR_NAMES`: `Error`, `TypeError`, `RangeError`, `ReferenceError`, `SyntaxError`, `URIError`, `EvalError`, `AbortError`, `TimeoutError`, `PythonProcessError`, `PiiGuardError`.
- **Hàm Chuẩn Hóa Chung**:
  - `sanitizeWorkerErrorType(raw)`: Chỉ cho phép các kiểu trong allowlist worker; mọi chuỗi lạ/chứa sentinel map về `"PROCESS_ERROR"`.
  - `sanitizeSpawnErrorCode(raw)`: Chỉ cho phép mã spawn Node.js chuẩn; mã lạ map về `"SPAWN_ERROR"`.
  - `sanitizeErrorName(raw)`: Tên lỗi JavaScript lạ map về `"UNKNOWN_ERROR"`.
  - `sanitizeExitCode(raw)`: Chỉ nhận số nguyên hợp lệ (`Number.isInteger`) hoặc `null`.
  - `sanitizeReasonTaxonomy(raw, exitCode)`: Đảm bảo mọi chuỗi reason công khai đều thuộc taxonomy cho phép hoặc có dạng `EXIT_<integer>`; tuyệt đối không bao giờ phản chiếu chuỗi đầu vào của worker.
- **Tự Khử Khuẩn Trong `PythonProcessError`**: Constructor tự động chuẩn hóa `errorType` qua `sanitizeReasonTaxonomy`, triệt tiêu hoàn toàn khả năng rò rỉ kể cả khi khởi tạo lỗi trực tiếp.
- **Hiệu Chỉnh Regression Suite**:
  - Ca kiểm thử cũ kỳ vọng giữ nguyên `CustomWorkerValidationError` tùy ý đã được thay bằng ca kiểm tra: identifier chứa sentinel lạ được map về `"PROCESS_ERROR"` và không rò rỉ sentinel.
  - Bổ sung ca kiểm thử: Giá trị taxonomy đã biết (như `ValueError`, `ENOENT`) được bảo tồn chính xác.

#### 2. Phân Loại Memory Độc Lập Từ JSON Đã Parse (DIAG-B)
- **Xử lý Structured Envelope Riêng Biệt**:
  - Khi stdout chứa JSON hợp lệ: Sử dụng trực tiếp giá trị boolean `parsedErr.isMemoryError`.
  - Nếu `isMemoryError === true`: Đánh dấu `isMemError = true` và `errorType = "MemoryAllocationFailure"`.
  - Nếu `isMemoryError === false`: Đánh dấu `isMemError = false` và `errorType = sanitizeWorkerErrorType(parsedErr.errorType)`.
  - **Tuyệt đối không quét regex `/MemoryError/` trên chuỗi JSON thô** khi đã có envelope hợp lệ.
- **Fallback Stderr / Unstructured**:
  - Chỉ quét regex bộ nhớ trên `errText` (hoặc `stdoutStr` khi JSON parse thất bại) trong trường hợp tiến trình đổ vỡ trước khi kịp phát ra JSON envelope.
- **Hợp Đồng Thử Lại Chính Xác**:
  - Non-memory error (`isMemoryError: false`, `ValueError`, lỗi cú pháp, spawn failure, timeout): **Đúng 1 lần spawn, 0 backoff**, fail-closed ngay lập tức.
  - Transient memory error (`isMemoryError: true` hoặc stderr `MemoryError`): Thử lại tối đa 2 lần (tổng 3 lần spawn) với backoff 1,200ms và 2,400ms.
  - Persistent memory exhaustion: Thất bại sau 3 lần, ném `PREVENTED_PII_LEAK_ON_GUARD_FAILURE`.

### 8.3. Phân Loại Chi Tiết Bộ Test: Real Engine vs Mock/Injected Harness

Để phản ánh chính xác bản chất kiểm thử (không gán nhầm cả file là engine run):

1. **Tests chạy Python Presidio Engine thật** (yêu cầu môi trường Python `.venv-presidio`):
   - **15 tests** trong `presidio-guard.test.ts`: Kiểm tra tính sẵn sàng thực tế (`--check`), nhận dạng định danh thật (CCCD, CMND, STK, số thẻ, MST, IP, email, SĐT, đa thực thể), chống dương tính giả với ngày tháng/tiền tệ/mã số.
   - **20 tests** trong `batch03-security-telemetry.test.ts`: 24-case Vietnamese/English corpus benchmark thật, threshold filtering, multi-entity banking strings.
2. **Tests kiểm tra Adapter Contract, Failure Isolation & Injected Streams** (không chạy engine thật):
   - **15 tests** trong `presidio-guard.test.ts`: 3 tests noop mode, 1 test factory, 2 tests fail-closed cơ bản, và 9 tests chuyên biệt `PII-DIAG-01` dùng Dependency Injection `spawnProcess` (kiểm tra sentinel echo ở errorType/spawnCode/stderr, memory retry, persistent exhaustion, timeout fail-closed, allowlisted preservation).
   - **7 tests** trong `batch03-security-telemetry.test.ts`: Cô lập lỗi telemetry sync/async (startTrace, providerCall, retrieval, authorization, reranking, complete, fail) và InMemoryObservabilityAdapter sanitizer.
   - **4 tests** trong `provider-boundary.test.ts`: Chứng minh ranh giới outbound provider masking với fake LLM `external=true`.
3. **Đối Chiếu Độc Lập Qua Codex Probe (`probe-batch04-allowlist.cjs`)**:
   - Chạy 9 kịch bản trên mã nguồn adapter thực tế qua Node VM:
     - `success`: 1 spawn, masked `<PII_PHONE>`, zero sentinel.
     - `memory_then_success`: 2 spawns, backoff [1200ms], masked `<PII_PHONE>`, zero sentinel.
     - `memory_exhausted`: 3 spawns, backoff [1200ms, 2400ms], fail-closed, zero sentinel.
     - `error_echo`: 1 spawn, 0 backoff, zero sentinel.
     - `error_echo_batch`: 1 spawn, 0 backoff, zero sentinel.
     - `structured_type_echo`: 1 spawn, 0 backoff, map về `PROCESS_ERROR`, zero sentinel.
     - `structured_type_echo_batch`: 1 spawn, 0 backoff, map về `PROCESS_ERROR`, zero sentinel.
     - `spawn_code_echo`: 1 spawn, 0 backoff, map về `SPAWN_ERROR`, zero sentinel.
     - `structured_nonmemory`: 1 spawn, 0 backoff, map về `ValueError`, zero sentinel.
   - Kết quả: **9/9 scenarios PASS**, lưu tại `work/batch04-diagnostics-review/presidio-allowlist-probe.json`.

### 8.4. Bảng Tổng Hợp Đo Lường Chốt Toàn Bộ Đợt 04 (Final Verification Matrix)

| Hạng Mục Kiểm Tra | Lệnh Thực Thi / Nguồn Bằng Chứng | Kết Quả Đo Lường | Trạng Thái Phân Loại |
| :--- | :--- | :--- | :--- |
| **Codex Independent Check** | `batch04-independent.test.ts` | **7/7 passed (100%)** | `VERIFIED_HARNESS` |
| **Codex Follow-up Extra** | `batch04-followup-extra.test.ts` | **8/8 passed (100%)** | `HANDLER_TESTED` |
| **Codex Allowlist Probe** | `probe-batch04-allowlist.cjs` | **9/9 passed (100%)**; Zero sentinel; đúng số lần spawn & backoff | `VERIFIED_HARNESS` |
| **Presidio Guard Unit Suite** | `presidio-guard.test.ts` | **30/30 passed (100%)** (15 engine thật + 15 adapter/injected) | `REAL_RUNTIME` + `VERIFIED_HARNESS` |
| **Provider Boundary Suite** | `provider-boundary.test.ts` | **4/4 passed (100%)** | `VERIFIED_HARNESS` |
| **Security Telemetry Suite** | `batch03-security-telemetry.test.ts` | **27/27 passed (100%)** (20 engine thật + 7 isolation/mock) | `REAL_RUNTIME` + `VERIFIED_HARNESS` |
| **Batch 04 Hardening Suite** | `batch04-hardening.test.ts` | **49/49 passed (100%)** | `HANDLER_TESTED` |
| **Admin Route Handlers** | `admin-routes.test.ts` | **41/41 passed (100%)** | `HANDLER_TESTED` |
| **Login DOM Component** | `login-form.test.tsx` | **1/1 passed (100%)** | `COMPONENT_DOM_TESTED` |
| **TypeScript Strict Check** | `npm run typecheck` (`tsc --noEmit`) | **PASS (0 errors)** | `VERIFIED_CONFIG` |
| **ESLint Quality Check** | `npm run lint` (`eslint . --max-warnings=0`) | **PASS (0 warnings)** | `VERIFIED_CONFIG` |
| **Full Offline Suite (Sanitized)** | `node scripts/run-full-suite.mjs --batch=batch04-diag-close` | **548 passed, 80 skipped / 0 failed (58 test files)**; Exit code: 0; `batch04-diag-close-raw.log` & `batch04-diag-close-test-results.json` | `FULL_SUITE_OFFLINE` |

---

## 9. Xác Nhận Dừng & Bàn Giao

1. Hai vấn đề trong bộ phân loại chẩn đoán PII (`DIAG-A` và `DIAG-B`) đã được khắc phục hoàn toàn tại gốc.
2. Metadata chẩn đoán sử dụng allowlist giá trị taxonomy thực sự; không có bất kỳ chuỗi người dùng, unparsed worker identifier, hay sentinel nào có thể lọt vào thông báo lỗi, details, hay serialization (Zero-Leak Guarantee).
3. Lỗi thông thường (`isMemoryError: false`) không còn bị kích hoạt retry lặp; ngân sách thử lại và per-attempt timeout được duy trì đúng cam kết.
4. Toàn bộ 548 tests offline đạt 100%, typecheck và lint đạt chuẩn cao nhất.
5. **Dừng thực thi tại đây**: Không tự ý chuyển sang Đợt 05, chờ chỉ đạo tiếp theo từ người dùng.
