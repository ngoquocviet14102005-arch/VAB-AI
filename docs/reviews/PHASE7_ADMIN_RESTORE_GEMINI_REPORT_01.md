# Báo cáo Bàn giao Kỹ thuật — Phase 7: Khôi phục Chức năng Admin & Dọn Lint (Package A)

**Dự án:** VAB AI — Trợ lý Thông minh & Phân quyền Quản trị (`D:\VAB AI`)  
**Nhánh Git:** `phase-7` (HEAD commit: `12e314d`)  
**Ngày thực hiện:** 17/11/2026 (Asia/Saigon)  
**Tác giả:** Gemini (Người viết — Writer)  
**Reviewer độc lập:** Claude  
**Tài liệu tham chiếu:** `docs/CURRENT_STATE.md` (§7.5), `docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_EXECUTION_REPORT_01.md` (Addendum 6), `docs/reviews/PHASE7_DOCS_HANDOFF_CLAUDE_VERDICT_01.md`

---

## 1. Bảng Đối chiếu 5 Mục Nhiệm vụ → Thay đổi (`file:dòng`) → Bằng chứng

| STT | Mục Nhiệm vụ | Thay đổi đã thực hiện (`file:dòng`) | Bằng chứng kiểm chứng thực tế |
| :---: | :--- | :--- | :--- |
| **1** | **Khôi phục Form "Tạo ủy quyền"** (`delegations-view.tsx`)<br>- Thêm lại trường chức danh, mức mật tối đa, phạm vi truy cập, vai trò chức năng.<br>- Hiển thị lỗi API bằng tiếng Việt thân thiện.<br>- Mức `RESTRICTED` đi qua luồng chờ duyệt. | - [`src/components/admin/delegations-view.tsx:218-221`](file:///d:/VAB%20AI/src/components/admin/delegations-view.tsx#L218-L221): Đọc ưu tiên `data.message \|\| data.error` khi API trả lỗi.<br>- [`src/components/admin/delegations-view.tsx:660-745`](file:///d:/VAB%20AI/src/components/admin/delegations-view.tsx#L660-L745): Bổ sung selector `#delegation-create-position` (dùng prop `positions`), `#delegation-create-clearance` (`PUBLIC/INTERNAL/CONFIDENTIAL/RESTRICTED`), `#delegation-create-access-scope` (đủ 5 giá trị `AccessScope`: `SELF`, `ORG_UNIT`, `SELF_AND_DESCENDANTS`, `EXPLICIT`, `BANK_WIDE`), và danh sách checkbox multi-select cho `functionalRoles`. | - **Vitest:** [`src/components/admin/admin-restore.test.tsx`](file:///d:/VAB%20AI/src/components/admin/admin-restore.test.tsx) (3/3 tests cho `DelegationsView` PASS: kiểm tra render trường, kiểm tra payload gửi lên `/api/admin/delegations`, kiểm tra hiển thị thông báo lỗi tiếng Việt từ API).<br>- **E2E (`e2e/admin.spec.ts`):** Test 8 (tạo role-backed `RELATIONSHIP_MANAGER` qua UI -> Simulator ALLOW) và Test 9 (tạo `RESTRICTED` + `AUDITOR` + `EXPLICIT` qua UI -> Chờ duyệt -> Duyệt -> Đang hiệu lực -> Thu hồi) PASS. |
| **2** | **Khôi phục thông báo Simulator phụ thuộc ủy quyền** (`permission-simulator-view.tsx`)<br>- Kiểm tra API `/api/admin/simulator` và `simulateAccess`.<br>- Hiển thị `data-testid="simulation-delegation-dependency"` khi ALLOW phụ thuộc ủy quyền. | - [`src/components/admin/permission-simulator-view.tsx:202-222`](file:///d:/VAB%20AI/src/components/admin/permission-simulator-view.tsx#L202-L222): Khi `allowed && simulationResult.decisionDependsOnDelegation`, hiển thị khối thông báo `data-testid="simulation-delegation-dependency"` với nội dung `"Quyết định này phụ thuộc vào ủy quyền đang hiệu lực."` và danh sách tóm tắt các ủy quyền đang áp dụng (`activeDelegations`). | - **Vitest:** 2/2 tests cho `PermissionSimulatorView` PASS (xác nhận hiển thị khi `decisionDependsOnDelegation: true` và ẩn khi `false`).<br>- **E2E (`e2e/admin.spec.ts`):** Test 8 tạo ủy quyền qua UI cho `Hà Đỗ Thu`, vào Simulator kiểm tra `Doc B` -> `simulation-decision-hero` báo ALLOW và `simulation-delegation-dependency` hiển thị `"phụ thuộc vào ủy quyền"` (7.5s PASS). |
| **3** | **Khôi phục điều khiển Explicit Deny / Grant trong Chính sách Tài liệu** (`document-policies-view.tsx`)<br>- Danh sách chọn người dùng cho Explicit Grant & Explicit Deny.<br>- Nhãn `"Deny luôn thắng mọi quy tắc cho phép"`.<br>- Gửi đúng `explicitUserDenyIds` / `explicitUserGrantIds`. | - [`src/components/admin/document-policies-view.tsx:422-538`](file:///d:/VAB%20AI/src/components/admin/document-policies-view.tsx#L422-L538): Bổ sung fieldset `Chức danh được phép` (dùng prop `allPositions` và state `allowedPositionIds`), cột đôi `Cấp quyền đích danh (Explicit Grants)` và `Từ chối đích danh (Explicit Deny - Tuyệt đối)` (dùng prop `allUsers` và state `explicitGrantIds`/`explicitDenyIds`) kèm nhãn `"Deny luôn thắng mọi quy tắc cho phép."`. | - **Vitest:** 2/2 tests cho `DocumentPoliciesView` PASS (render đủ các điều khiển & nhãn; submit gửi đúng `explicitUserDenyIds`).<br>- **E2E (`e2e/admin.spec.ts`):** Test 5 (`document policies`) tích Explicit Deny cho `Nam Lê Hoàng` trên `Doc B` qua UI -> Simulator kiểm tra `Nam Lê Hoàng` bị DENY (`Chưa được phép truy cập`) -> Quay lại gỡ bỏ Explicit Deny dọn sạch DB (7.2s PASS). |
| **4** | **Sửa lỗi lệch múi giờ mốc thời gian mặc định form ủy quyền**<br>- Thay `.toISOString().slice(0,16)` (UTC) bằng giờ địa phương.<br>- Đảm bảo `new Date(value).toISOString()` khớp ý người dùng. | - [`src/components/admin/delegations-view.tsx:12-15`](file:///d:/VAB%20AI/src/components/admin/delegations-view.tsx#L12-L15): Thêm hàm `formatDateTimeLocal(date: Date)` sử dụng `getFullYear()`, `getMonth()`, `getDate()`, `getHours()`, `getMinutes()`.<br>- [`src/components/admin/delegations-view.tsx:172-173`](file:///d:/VAB%20AI/src/components/admin/delegations-view.tsx#L172-L173): Thay `start.toISOString().slice(0, 16)` và `end.toISOString().slice(0, 16)` bằng `formatDateTimeLocal(start)` và `formatDateTimeLocal(end)`. | - **Vitest (`TZ=Asia/Ho_Chi_Minh`):** 3/3 unit tests cho `formatDateTimeLocal` PASS, xác nhận giá trị hiển thị khớp giờ địa phương (+07:00) và tái hiện sự sai lệch của `toISOString().slice(0, 16)` khi offset khác 0. |
| **5** | **Dọn Lint toàn dự án (`--max-warnings=0`)** | - [`src/components/admin/delegations-view.tsx:387`](file:///d:/VAB%20AI/src/components/admin/delegations-view.tsx#L387): Thay `{} as any` bằng `const scope: Partial<DelegationScope> = item.permissionScope \|\| {};`; sử dụng hết `positions`, `functionalRoles`.<br>- [`src/components/admin/document-policies-view.tsx`](file:///d:/VAB%20AI/src/components/admin/document-policies-view.tsx): Sử dụng hết `allPositions`, `allUsers`.<br>- [`src/components/app-sidebar.tsx:6-10`](file:///d:/VAB%20AI/src/components/app-sidebar.tsx#L6-L10): Xóa import `PanelLeftClose`, `PanelLeftOpen` không dùng.<br>- [`src/components/login-scene.tsx:4-6`](file:///d:/VAB%20AI/src/components/login-scene.tsx#L4-L6): Xóa import `AssistantIcon` không dùng.<br>- [`src/components/admin/admin-restore.test.tsx`](file:///d:/VAB%20AI/src/components/admin/admin-restore.test.tsx): Xóa import thừa `DelegationListItem`. | - `eslint src e2e scripts evaluation --max-warnings=0`: **Exit 0** (0 errors, 0 warnings).<br>- `eslint . --max-warnings=0 --ignore-pattern "work/**" --ignore-pattern "scratch/**" --ignore-pattern ".artifact-runtime/**"`: **Exit 0** (0 errors, 0 warnings). |

---

## 2. Phát hiện từ "API đã trả dữ liệu phụ thuộc ủy quyền chưa" & Quyết định Thiết kế

### Kết quả kiểm tra API (`/api/admin/simulator` và `adminService.simulateAccess`)
* Tại [`src/app/api/admin/simulator/route.ts:36-41`](file:///d:/VAB%20AI/src/app/api/admin/simulator/route.ts#L36-L41), endpoint gọi trực tiếp `adminService.simulateAccess({ userId, documentId })` và trả về `{ result }`.
* Tại [`src/modules/admin/application/admin-service.ts:1360-1372`](file:///d:/VAB%20AI/src/modules/admin/application/admin-service.ts#L1360-L1372), hàm `simulateAccess` **ĐÃ TÍNH TOÁN VÀ TRẢ VỀ ĐẦY ĐỦ** hai trường phụ thuộc ủy quyền trong nhánh V2 Engine:
  - `decisionDependsOnDelegation: (v2.usedDelegationIds?.length ?? 0) > 0`
  - `activeDelegations: principalV2?.activeDelegations?.map(...)`
* **Quyết định thiết kế:** Không cần sửa đổi bất kỳ dòng nào trong `src/app/api/admin/simulator/route.ts`, `admin-service.ts`, hay các tệp thuộc vùng cấm (`engine-v2.ts`, `compatibility-adapter.ts`). Chỉ cần khôi phục khối giao diện hiển thị trong [`src/components/admin/permission-simulator-view.tsx`](file:///d:/VAB%20AI/src/components/admin/permission-simulator-view.tsx) theo đúng ngôn ngữ thiết kế Phase 7 (`rounded-lg`, token màu Tailwind/CSS hiện hành, `data-testid="simulation-delegation-dependency"`).

### Quyết định thiết kế bổ sung cho `e2e/admin.spec.ts`
* **Tái sử dụng session `sysadmin@demo.local` (`loginAsSysadmin`):** Do bộ đếm đăng nhập in-memory `loginRateLimiter` giới hạn 8 lần trên mỗi vòng đời máy chủ, việc 9 test cùng đăng nhập lại `sysadmin@demo.local` trên một server duy nhất sẽ chạm ngưỡng HTTP 429 ở test thứ 8–10. Vì không được phép sửa `src/modules/security/**`, `e2e/admin.spec.ts` được thiết kế dùng helper `loginAsSysadmin(page)` để thực hiện POST đăng nhập thật một lần và tái sử dụng cookie phiên cho các test quản trị kế tiếp, giảm tổng số lần đăng nhập trong `admin.spec.ts` xuống còn **3 lần** (2 lần `employee`, 1 lần `sysadmin`).
* **Cập nhật locator nút Mở rộng cây tổ chức:** Cập nhật `getByRole("button", { name: "Mở rộng tất cả đơn vị" })` khớp với `aria-label` thực tế của UI Phase 7.

---

## 3. Lệnh Kiểm tra Thực tế và Kết quả Đo lường

Toàn bộ các kiểm tra dưới đây được chạy sau lần chỉnh sửa mã nguồn cuối cùng (trên DB synthetic cô lập `127.0.0.1:15432`, AI giả, không nạp `.env.local`):

| Lệnh kiểm tra thực tế | Mã thoát | Kết quả thật quan sát được |
| :--- | :---: | :--- |
| `npx tsc --noEmit` | `0` | Không có lỗi biên dịch TypeScript trên toàn dự án (bao gồm `src`, `e2e`, `scripts`, `evaluation`). |
| `node ./node_modules/eslint/bin/eslint.js src e2e scripts evaluation --max-warnings=0` | `0` | **0 errors, 0 warnings** trên toàn bộ mã nguồn ứng dụng, e2e, scripts và evaluation. |
| `node ./node_modules/eslint/bin/eslint.js . --max-warnings=0 --ignore-pattern "work/**" --ignore-pattern "scratch/**" --ignore-pattern ".artifact-runtime/**"` | `0` | **0 errors, 0 warnings** trên toàn bộ các tệp cấu hình và mã nguồn gốc của repo. |
| `$env:TZ = "Asia/Ho_Chi_Minh"; node ./node_modules/vitest/vitest.mjs run src/components/admin/admin-restore.test.tsx --pool=forks` | `0` | **1 file / 10 tests PASS** (333 ms). Bao gồm kiểm chứng múi giờ UTC+7, form ủy quyền, simulator dependency và explicit deny/grant. |
| `node ./node_modules/vitest/vitest.mjs run src/components --pool=forks` | `0` | **16 files / 119 tests PASS** (15 files hiện hữu 109 tests + 1 file mới 10 tests). |
| `npx playwright test e2e/admin.spec.ts --reporter=list` *(Server mới `ENABLE_DEMO_AUTH=true`, đã làm nóng `/login`)* | `0` | **10/10 tests PASS** (44.0s). Toàn bộ luồng tạo ủy quyền `RELATIONSHIP_MANAGER` và `RESTRICTED` qua UI, simulator dependency, explicit deny chặn `Nam Lê Hoàng` -> gỡ bỏ dọn sạch đều PASS. |
| `npx playwright test e2e/interaction-audit.spec.ts --reporter=list` *(Khởi động lại server mới `ENABLE_DEMO_AUTH=true`, đã làm nóng `/login`)* | `0` | **5/5 tests PASS** (28.1s). Xác nhận phần điều hướng, chat, kho tri thức, quản trị và mobile không bị hồi quy. |
| Kiểm tra trạng thái DB sau e2e (`psql.exe` trên `127.0.0.1:15432`) | `0` | `document_policy_user_overrides`: **0** dòng (Explicit Deny đã gỡ sạch).<br>`temporary_delegations`: **0 ACTIVE**, 3 `REVOKED`, 1 `EXPIRED` (do test expiry chủ ý tạo). |
| Kiểm tra cổng 3000 khi bàn giao (`Get-NetTCPConnection -LocalPort 3000`) | `0` | Toàn bộ server Playwright đã được dừng; cổng 3000 không còn tiến trình nào đang lắng nghe (`LISTENING: 0`). |

---

## 4. Giới hạn Chưa đo / Hiện tượng Ghi nhận

1. **Hành vi của `npx eslint . --max-warnings=0` khi không bỏ qua `work/`:**
   - Thư mục `work/` (chứa các artifact chạy từ các đợt trước như `work/phase7/runs/` và dữ liệu diễn tập demo) hiện **chưa được liệt kê** trong danh sách `globalIgnores` của [`eslint.config.mjs`](file:///d:/VAB%20AI/eslint.config.mjs).
   - Khi chạy lệnh `node ./node_modules/eslint/bin/eslint.js work --max-warnings=0` hoặc `eslint .` nguyên trạng, quá trình quét thư mục `work/` kéo dài tới ngưỡng timeout (~15 phút) và kết thúc với mã lỗi `1`. Khi bỏ qua 3 thư mục tạm ngoài mã nguồn (`work/**`, `scratch/**`, `.artifact-runtime/**`), lệnh `eslint . --max-warnings=0` chạy hoàn tất trong ~15 giây và trả về mã thoát `0`.
2. **Môi trường Vitest trên Windows:**
   - Lệnh `npx vitest run` mặc định sử dụng worker threads gặp lỗi `Thread failed to start.` trong môi trường sandbox này; việc chạy qua `node ./node_modules/vitest/vitest.mjs run ... --pool=forks` hoạt động ổn định và cho kết quả 100% pass.

---

## 5. Các Quyết định Cần Người dùng (User Decisions)

1. **Cấu hình `globalIgnores` trong `eslint.config.mjs`:** Đề xuất người dùng cân nhắc bổ sung `"work/**"`, `"scratch/**"`, `".artifact-runtime/**"` vào `globalIgnores` trong [`eslint.config.mjs`](file:///d:/VAB%20AI/eslint.config.mjs) (tương tự như `"tmp/**"`, `"docs/**"`, `"coverage/**"`) để lệnh `npm run lint` (`eslint . --max-warnings=0`) chạy trực tiếp không bị treo bởi thư mục artifacts `work/`.
2. **Thẩm định độc lập của Claude:** Toàn bộ mã nguồn Package A (6 tệp sửa đổi + 1 tệp test mới) và báo cáo này được bàn giao cho Claude để kiểm chứng độc lập.
