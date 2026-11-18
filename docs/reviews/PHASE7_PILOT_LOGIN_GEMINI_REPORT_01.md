# Báo cáo Bàn giao Kỹ thuật — Phase 7: Tài khoản Pilot KHDN Đăng nhập Thật (Package B)

**Dự án:** VAB AI — Trợ lý Thông minh & Phân quyền Quản trị (`D:\VAB AI`)  
**Nhánh Git:** `phase-7`  
**Ngày thực hiện:** 18/11/2026 (Asia/Saigon)  
**Tác giả:** Gemini (Người viết — Writer)  
**Reviewer độc lập:** Claude  
**Tài liệu tham chiếu:** `docs/reviews/PHASE7_DEMO_CLAUDE_VERDICT_02.md`, `docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md`, `docs/HANDOFF_TECHNICAL.md`, `docs/CURRENT_STATE.md`  
**Bằng chứng thô & Ảnh chụp:** [`work/phase7/pilot01/pilot-results.json`](file:///d:/VAB%20AI/work/phase7/pilot01/pilot-results.json), [`work/phase7/pilot01/`](file:///d:/VAB%20AI/work/phase7/pilot01/) (24 ảnh chụp màn hình kiểm chứng 8 vai trò).

---

## 1. Thay đổi Seed & Bằng chứng Tính Idempotent

### 1.1. Vị trí & Nội dung Thay đổi (`scripts/seed-phase5b.ts`)
* **Tệp sửa đổi:** [`scripts/seed-phase5b.ts:1-58`](file:///d:/VAB%20AI/scripts/seed-phase5b.ts#L1-L58)
* **Chi tiết thực hiện:**
  1. Giữ nguyên lệnh gọi `await seedAllPhase5B(db)` (không sửa bất kỳ tệp nào trong `src/**`).
  2. Băm mật khẩu `"DemoOnly!2026"` bằng `bcryptjs` với cost factor `12` (`await hash("DemoOnly!2026", 12)` — đồng nhất 100% với `scripts/seed.ts:25`).
  3. Cập nhật trường `passwordHash` và `updatedAt` trong bảng `users` cho toàn bộ 8 tài khoản pilot thuộc `KHDN_DEMO_USERS` (`where(inArray(users.id, pilotIds))`).
  4. Tìm role cơ bản `"EMPLOYEE"` trong bảng `roles`; nếu tồn tại, chèn idempotent (`onConflictDoNothing()`) vào bảng `user_roles` cho 7 tài khoản pilot ngoài `sysadmin@demo.local` (`!u.functionalRoleCodes.includes("SYSTEM_ADMIN")`), bảo đảm các tài khoản này có quyền cơ bản `workspace:access` để gọi `/api/chat`.
  5. Không thay đổi bất kỳ UUID, mã người dùng, danh mục đơn vị, chức danh, vai trò chức năng hay gán quyền V2 nào đã có.

### 1.2. Bằng chứng Kiểm chứng Idempotent trên DB Tạm (`vab_pilot_scratch`)
* **Quy trình thực thi:** Khởi tạo DB tạm `vab_pilot_scratch` trên cụm `127.0.0.1:15432` -> chạy `migrate.mjs` -> `seed.ts` -> **chạy `seed-phase5b.ts` Lần 1** -> **chạy `seed-phase5b.ts` Lần 2 liên tiếp** -> `embed-backfill.ts --fake`.
* **Đầu ra thật (cả Lần 1 và Lần 2 đều trả về mã thoát `0`):**
  ```text
  Seeding Phase 5B: Official VAB Skeleton + KHDN Pilot...
  Phase 5B seed completed successfully: {
    officialSkeletonCount: 26,
    positionsCount: 13,
    functionalRolesCount: 9,
    restrictedGroupsCount: 4,
    pilotOrgUnitsCount: 6,
    demoUsersCount: 8,
    demoDocumentsCount: 7,
    pilotPasswordsUpdated: 8
  }
  ```
* **Kiểm chứng bằng Vitest DB Integration Test ([`src/modules/authorization/infrastructure/seed-phase5b.test.ts`](file:///d:/VAB%20AI/src/modules/authorization/infrastructure/seed-phase5b.test.ts)):**
  - Thực thi trên `vab_pilot_scratch` sau khi chạy seed 2 lần: **3/3 tests PASS** (`3.50s`, mã thoát `0`).
  - Xác nhận cả 8 tài khoản pilot có `passwordHash` khớp `compare("DemoOnly!2026", hash) === true`, 7 tài khoản thường có role `EMPLOYEE` trong `user_roles`, và toàn bộ 32 `org_units`, 13 `positions`, 9 `functional_roles`, 4 `restricted_groups`, 8 `user_org_assignments`, 7 `user_functional_role_assignments` được bảo toàn nguyên vẹn.
* Sau khi kiểm chứng hoàn tất, DB tạm `vab_pilot_scratch` đã được xóa bằng `DROP DATABASE IF EXISTS vab_pilot_scratch WITH (FORCE);` (mã thoát `0`).

---

## 2. Kết quả Kiểm tra Thực tế 8 Vai trò Pilot qua Web UI (`ENABLE_DEMO_AUTH=false`)

Toàn bộ 8 tài khoản được kiểm tra trực tiếp trên trình duyệt Chromium thông qua [`work/phase7/pilot01/verify-pilot-roles.mjs`](file:///d:/VAB%20AI/work/phase7/pilot01/verify-pilot-roles.mjs) (chia làm 2 đợt khởi động server để không chạm giới hạn rate limit 8 lần/server) ở chế độ xác thực DB thật `ENABLE_DEMO_AUTH=false`:

| Vai trò & Email | Đăng nhập DB (`ENABLE_DEMO_AUTH=false`) | Điều hướng `/app/admin` | Câu hỏi 1 & Kết quả thật | Câu hỏi 2 & Kết quả thật | Ảnh chụp bằng chứng (`work/phase7/pilot01/`) |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **`rm.khdn@demo.local`**<br>(`Nam Lê Hoàng`, `INTERNAL`, `RELATIONSHIP_MANAGER`) | **OK**<br>-> `/app` | **Bị chặn**<br>(`/app/forbidden`) | **Hỏi Doc B:** *"Hướng dẫn nghiệp vụ nội bộ về quản lý danh mục và tiếp thị khách hàng SME"*<br>-> **`STRONG`** (Trích: `Sổ tay nghiệp vụ Quan hệ Khách hàng Doanh nghiệp SME v1`) | **Hỏi Doc C:** *"Quy định nội bộ về phương pháp chiết khấu dòng tiền và xếp hạng tín dụng?"*<br>-> **Doc C bị chặn 100%** (Không rò rỉ Doc C; chỉ trích dẫn tài liệu chung `Quy trình vận hành chung KHDN v1`) | [`rm_khdn_admin_forbidden.png`](file:///d:/VAB%20AI/work/phase7/pilot01/rm_khdn_admin_forbidden.png)<br>[`rm_khdn_q1.png`](file:///d:/VAB%20AI/work/phase7/pilot01/rm_khdn_q1.png)<br>[`rm_khdn_q2.png`](file:///d:/VAB%20AI/work/phase7/pilot01/rm_khdn_q2.png) |
| **`analyst.credit@demo.local`**<br>(`Tuấn Phạm Minh`, `CONFIDENTIAL`, `CREDIT_ANALYST`) | **OK**<br>-> `/app` | **Bị chặn**<br>(`/app/forbidden`) | **Hỏi Doc C:** *"Quy định nội bộ về phương pháp chiết khấu dòng tiền và xếp hạng tín dụng?"*<br>-> **`STRONG`** (Trích: `Hướng dẫn thẩm định và phân tích tín dụng KHDN SME v1` + Doc A) | **Hỏi Doc G:** *"Tài liệu nội bộ báo cáo kiểm toán độc lập về các sai phạm phát hiện tại các chi nhánh"*<br>-> **Doc G bị chặn 100%** (Không rò rỉ kiểm toán; chỉ trả về Doc A & Doc C) | [`analyst_credit_admin_forbidden.png`](file:///d:/VAB%20AI/work/phase7/pilot01/analyst_credit_admin_forbidden.png)<br>[`analyst_credit_q1.png`](file:///d:/VAB%20AI/work/phase7/pilot01/analyst_credit_q1.png)<br>[`analyst_credit_q2.png`](file:///d:/VAB%20AI/work/phase7/pilot01/analyst_credit_q2.png) |
| **`head.khdn.sme@demo.local`**<br>(`Hùng Nguyễn Văn`, `CONFIDENTIAL`, `CREDIT_APPROVER`) | **OK**<br>-> `/app` | **Bị chặn**<br>(`/app/forbidden`) | **Hỏi Doc C:** *"Quy định nội bộ về phương pháp chiết khấu dòng tiền và xếp hạng tín dụng?"*<br>-> **`STRONG`** (Trích: `Hướng dẫn thẩm định và phân tích tín dụng KHDN SME v1` + Doc A) | **Hỏi Doc G:** *"Tài liệu nội bộ báo cáo kiểm toán độc lập về các sai phạm phát hiện tại các chi nhánh"*<br>-> **Doc G bị chặn 100%** (Chỉ trích dẫn `Báo cáo quản trị định kỳ Khối KHDN v1`) | [`head_khdn_sme_admin_forbidden.png`](file:///d:/VAB%20AI/work/phase7/pilot01/head_khdn_sme_admin_forbidden.png)<br>[`head_khdn_sme_q1.png`](file:///d:/VAB%20AI/work/phase7/pilot01/head_khdn_sme_q1.png)<br>[`head_khdn_sme_q2.png`](file:///d:/VAB%20AI/work/phase7/pilot01/head_khdn_sme_q2.png) |
| **`deputy.khdn.sme@demo.local`**<br>(`Mai Trần Thị`, `CONFIDENTIAL`, `CREDIT_REVIEWER`) | **OK**<br>-> `/app` | **Bị chặn**<br>(`/app/forbidden`) | **Hỏi Doc C:** *"Quy định nội bộ về phương pháp chiết khấu dòng tiền và xếp hạng tín dụng?"*<br>-> **`STRONG`** (Trích: `Hướng dẫn thẩm định và phân tích tín dụng KHDN SME v1` + Doc A) | **Hỏi Doc G:** *"Tài liệu nội bộ báo cáo kiểm toán độc lập về các sai phạm phát hiện tại các chi nhánh"*<br>-> **Doc G bị chặn 100%** (Chỉ trích dẫn `Báo cáo quản trị định kỳ Khối KHDN v1`) | [`deputy_khdn_sme_admin_forbidden.png`](file:///d:/VAB%20AI/work/phase7/pilot01/deputy_khdn_sme_admin_forbidden.png)<br>[`deputy_khdn_sme_q1.png`](file:///d:/VAB%20AI/work/phase7/pilot01/deputy_khdn_sme_q1.png)<br>[`deputy_khdn_sme_q2.png`](file:///d:/VAB%20AI/work/phase7/pilot01/deputy_khdn_sme_q2.png) |
| **`auditor@demo.local`**<br>(`Toán Vũ Kiểm`, `RESTRICTED`, `AUDITOR`, `INTERNAL_AUDIT`) | **OK**<br>-> `/app` | **Bị chặn**<br>(`/app/forbidden`) | **Hỏi Doc G:** *"Tài liệu nội bộ báo cáo kiểm toán độc lập về các sai phạm phát hiện tại các chi nhánh"*<br>-> **`STRONG`** (Trích: `Báo cáo kiểm toán nội bộ chuyên đề rủi ro tín dụng doanh nghiệp v1`) | **Ngoài tri thức:** *"Chính sách hỗ trợ mua nhà ở xã hội năm 2026 của VietABank"*<br>-> **`INSUFFICIENT`** (Từ chối an toàn chuẩn tiếng Việt) | [`auditor_admin_forbidden.png`](file:///d:/VAB%20AI/work/phase7/pilot01/auditor_admin_forbidden.png)<br>[`auditor_q1.png`](file:///d:/VAB%20AI/work/phase7/pilot01/auditor_q1.png)<br>[`auditor_q2.png`](file:///d:/VAB%20AI/work/phase7/pilot01/auditor_q2.png) |
| **`employee.khdn@demo.local`**<br>(`Hà Đỗ Thu`, `INTERNAL`, không role chức năng) | **OK**<br>-> `/app` | **Bị chặn**<br>(`/app/forbidden`) | **Hỏi Doc A:** *"Quy trình vận hành chung nội bộ áp dụng cho Khối Khách hàng Doanh nghiệp VietABank"*<br>-> **`STRONG`** (Trích: `Quy trình vận hành chung KHDN v1`) | **Hỏi Doc G:** *"Tài liệu nội bộ báo cáo kiểm toán độc lập về các sai phạm phát hiện tại các chi nhánh"*<br>-> **Doc G bị chặn 100%** (Chỉ trích dẫn Doc A) | [`employee_khdn_admin_forbidden.png`](file:///d:/VAB%20AI/work/phase7/pilot01/employee_khdn_admin_forbidden.png)<br>[`employee_khdn_q1.png`](file:///d:/VAB%20AI/work/phase7/pilot01/employee_khdn_q1.png)<br>[`employee_khdn_q2.png`](file:///d:/VAB%20AI/work/phase7/pilot01/employee_khdn_q2.png) |
| **`retail.staff@demo.local`**<br>(`Lẻ Bùi Khách`, `Khối KHCN`, `RELATIONSHIP_MANAGER`) | **OK**<br>-> `/app` | **Bị chặn**<br>(`/app/forbidden`) | **Hỏi SOP Operations:** *"How do I verify identity evidence?"*<br>-> **`INSUFFICIENT`** (Bị chặn vì tài liệu thuộc phòng Operations, không thuộc Khối KHCN) | **Hỏi Doc B (KHDN):** *"Hướng dẫn nghiệp vụ nội bộ về quản lý danh mục và tiếp thị khách hàng SME"*<br>-> **`INSUFFICIENT`** (Bị chặn chéo đơn vị dù cùng có vai trò RM) | [`retail_staff_admin_forbidden.png`](file:///d:/VAB%20AI/work/phase7/pilot01/retail_staff_admin_forbidden.png)<br>[`retail_staff_q1.png`](file:///d:/VAB%20AI/work/phase7/pilot01/retail_staff_q1.png)<br>[`retail_staff_q2.png`](file:///d:/VAB%20AI/work/phase7/pilot01/retail_staff_q2.png) |
| **`sysadmin@demo.local`**<br>(`Admin Hệ Thống`, `Khối CNNH`, `SYSTEM_ADMIN`) | **OK**<br>-> `/app` | **Vào được**<br>(`/app/admin`) | **Hỏi SOP Operations:** *"How do I verify identity evidence?"*<br>-> **`INSUFFICIENT`** (Thuộc Khối CNNH, không thuộc Operations) | **Hỏi Doc G:** *"Tài liệu nội bộ báo cáo kiểm toán độc lập về các sai phạm phát hiện tại các chi nhánh"*<br>-> **`INSUFFICIENT`** (Admin IT bị chặn khỏi tài liệu kiểm toán mật) | [`sysadmin_admin_allow.png`](file:///d:/VAB%20AI/work/phase7/pilot01/sysadmin_admin_allow.png)<br>[`sysadmin_q1.png`](file:///d:/VAB%20AI/work/phase7/pilot01/sysadmin_q1.png)<br>[`sysadmin_q2.png`](file:///d:/VAB%20AI/work/phase7/pilot01/sysadmin_q2.png) |

---

## 3. Các Phát hiện (Findings) về Phân quyền & Xác thực

1. **Finding P-01 (Đã xử lý trong `seed-phase5b.ts`): Thiếu role cơ bản `EMPLOYEE` trong `user_roles` cho 7 tài khoản pilot thường.**
   - **Hiện tượng:** Trong [`src/modules/auth/infrastructure/credentials-provider.ts:111-145`](file:///d:/VAB%20AI/src/modules/auth/infrastructure/credentials-provider.ts#L111-L145), `verify()` đọc `user_roles` và `user_functional_role_assignments` rồi lọc qua `ROLE_CODES` (`["EMPLOYEE", "MANAGER", "ADMIN", "SYSTEM_ADMIN"]`). Do `seed-data.ts` chỉ gán `functionalRoleCodes` (như `RELATIONSHIP_MANAGER`, `CREDIT_ANALYST`...) mà không gán `user_roles`, 7 tài khoản pilot ngoài `sysadmin` có `user.roles = []` và sẽ bị HTTP 403 tại `authorizeApi("workspace:access")` của `/api/chat` nếu chỉ thêm `passwordHash`.
   - **Giải pháp đã áp dụng:** Bổ sung gán idempotent role `EMPLOYEE` vào bảng `user_roles` cho 7 tài khoản pilot thường ngay trong `scripts/seed-phase5b.ts`. Giải pháp này không cần sửa `src/**` và không làm thay đổi quyền V2.
2. **Finding P-02 (Hành vi đúng thiết kế V1/V2): `retail.staff` và `sysadmin` bị chặn truy cập `Customer identity verification SOP`.**
   - Khi chạy với `retail.staff@demo.local` (Khối KHCN) hoặc `sysadmin@demo.local` (Khối CNNH), câu hỏi `"How do I verify identity evidence?"` trả về `INSUFFICIENT` (từ chối), khác với `employee@demo.local` (thuộc Khối Operations). Đây là hành vi đúng với chính sách phân quyền theo phòng ban hiện hành.
3. **Finding P-03 (Đặc điểm Hybrid Search khi dùng câu hỏi có từ khóa chung):**
   - Khi `rm.khdn` hỏi về Doc C nhưng câu hỏi chứa từ `"nội bộ"` / `"doanh nghiệp"`, hệ thống chặn 100% Doc C và trả về Doc A (`Quy trình vận hành chung KHDN v1`) vì Doc A nằm trong phạm vi `INTERNAL` của RM và khớp từ khóa chung.

---

## 4. Danh mục Tệp Đã sửa / Tạo mới & Mã băm SHA-256

| Đường dẫn tệp | Trạng thái | Mã băm SHA-256 |
| :--- | :---: | :--- |
| `scripts/seed-phase5b.ts` | Đã sửa | `BF52459445EBFB8644ABA301802A56736317CC569C59D719B7021889A7EA1244` |
| `src/modules/authorization/infrastructure/seed-phase5b.test.ts` | Tạo mới | `302D315ED98002D6EFE5FCC48B5AE86B3E3930C84CEF0DE45CA27D7709FD0DCF` |
| `e2e/auth.spec.ts` | Đã sửa | `50DE454F333AB1120DCD614ADE9185452BF5C90772757D0A96CE9C81CDC80BAD` |
| `docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md` | Đã sửa | `9038DDEEF8B3D6CCF237B3B12D3C66057C2FE30F3140FED903ACC7E48C1C91BC` |
| `docs/HANDOFF_TECHNICAL.md` | Đã sửa | `BFA934D7E1A3977775BB079DFB0993715D0ED7FF6A3BB7564318C25CFDF3203E` |
| `docs/CURRENT_STATE.md` | Đã sửa | `63DC3C1603531313DBAC8FDF8D7BDFA361ECB2AFE1D83004EAF2CB1EDB4C6913` |
| `work/phase7/pilot01/pilot-results.json` | Tạo mới | `770D5965C31C5FB468A1A1C1A49ACCCA3DB0F10A527BFB6DA0A0B188935EB4FB` |
| `work/phase7/pilot01/verify-pilot-roles.mjs` | Tạo mới | `88559944CA07764AD719D86DFC812F3CE35217EBDB1E52976F48417D6F1A5003` |

---

## 5. Lịch sử Lệnh Đã chạy & Mã Thoát (Verification Log)

| Lệnh kiểm tra thực tế | Mã thoát | Kết quả thật |
| :--- | :---: | :--- |
| Chạy 2 lần liên tiếp `seed-phase5b.ts` trên DB tạm `vab_pilot_scratch` | `0` | Cả 2 lần thành công (`pilotPasswordsUpdated: 8`), không lỗi trùng khóa. |
| `vitest run src/modules/authorization/infrastructure/seed-phase5b.test.ts --pool=forks` (trên `vab_pilot_scratch`) | `0` | **1 file / 3 tests PASS** (`3.50s`). |
| `DROP DATABASE IF EXISTS vab_pilot_scratch WITH (FORCE);` | `0` | `DROP DATABASE` (DB tạm đã được xóa). |
| `npx tsc --noEmit` | `0` | 0 lỗi TypeScript trên toàn dự án. |
| `node ./node_modules/eslint/bin/eslint.js scripts/seed-phase5b.ts src/modules/authorization/infrastructure/seed-phase5b.test.ts e2e/auth.spec.ts --max-warnings=0` | `0` | 0 lỗi, 0 cảnh báo ESLint. |
| `node work/phase7/pilot01/verify-pilot-roles.mjs --batch=1` & `--batch=2` (`ENABLE_DEMO_AUTH=false`) | `0` | Kiểm chứng thành công đủ 8/8 tài khoản pilot qua Web UI và lưu 24 ảnh + JSON. |
| `npx playwright test e2e/auth.spec.ts --reporter=list` (Server mới `ENABLE_DEMO_AUTH=false`) | `0` | **4 passed (10.7s)** (bao gồm test đăng nhập `rm.khdn` và chặn `employee.khdn`). |
| `npx playwright test e2e/chat.spec.ts --reporter=list` (Server mới `ENABLE_DEMO_AUTH=false`) | `0` | **1 passed, 2 skipped (3.8s)**. |

---

## 6. Giới hạn Ghi nhận

1. **Hành vi `e2e/chat.spec.ts`:** Trên server khởi động với `ENABLE_DEMO_AUTH=false` và `LIVE_AI_ENABLED=false`, 2 test đầu trong `e2e/chat.spec.ts` ở trạng thái `skipped` theo điều kiện sẵn có của file spec đó, 1 test còn lại (`Sidebar Recent scroll polish`) chạy và đạt `PASS` (`3.1s`).
2. **Trạng thái cơ sở dữ liệu khi bàn giao:** DB synthetic `vab_integration_synthetic` hiện còn lưu các cuộc hội thoại phát sinh từ lần chạy kiểm tra 8 vai trò và `e2e/auth.spec.ts`. Cổng `3000` đã được giải phóng trống hoàn toàn.

---

## 7. Đề xuất & Quyết định Cần Người dùng (Guard cho Production Seed)

* **Vấn đề:** Cả `scripts/seed.ts` và `scripts/seed-phase5b.ts` hiện tại chỉ kiểm tra sự tồn tại của `process.env.DATABASE_URL`, **chưa có cơ chế chặn** khi `NODE_ENV === "production"`. Mật khẩu mẫu `"DemoOnly!2026"` dùng chung cho 12 tài khoản chỉ an toàn cho môi trường dev/synthetic.
* **Đề xuất (chưa tự ý đổi hành vi để tránh rủi ro phá vỡ pipeline seed hiện có):** Người dùng xem xét bổ sung chốt chặn đầu file cho cả hai script seed trong vòng tiếp theo:
  ```ts
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEV_SEED !== "true") {
    throw new Error("Refusing to seed synthetic demo accounts when NODE_ENV=production.");
  }
  ```
* Chuyển tiếp toàn bộ kết quả Package B cho **Claude** thực hiện thẩm định độc lập.
