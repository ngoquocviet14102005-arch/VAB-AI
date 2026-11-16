# Báo cáo triển khai & kiểm chứng Phase 7 — Gói 2A

**Ngày thực hiện:** 30/10/2026  
**Mã nhiệm vụ:** `VAB-AI-P7-PACKAGE02A-IMPLEMENT-81746`  
**Trạng thái:** HOÀN THÀNH TRIỂN KHAI VÀ KIỂM CHỨNG GÓI 2A (8/8 TEST PASS)  
**Cờ Gate:** `gateEligible: false` (Phạm vi hẹp Gói 2A; dừng chờ Codex review, không tự chuyển sang Gói 2B–6)

---

## 1. Căn cứ cấp phép & Tài liệu tham chiếu

1. **Cấp phép triển khai:**
   - Quyết định: [PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md).
   - Thẩm quyền: Người dùng chấp thuận riêng Gói 2A theo câu hỏi của Codex (`01a1871d-b0e4-73e3-8038-056f9c9b14d6`).
2. **Kế hoạch áp dụng:**
   - Kế hoạch: [PHASE7_BATCH06_PLAN_DRAFT_REV03.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV03.md) (SHA256: `249E1D1D5200371CFB1FAB9473D19B19A22231E7DFDF26CDB923E399994A7A61`).
3. **Đánh giá & Điều kiện ràng buộc:**
   - Codex Review 04: [PHASE7_BATCH06_PLAN_CODEX_REVIEW_04.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_BATCH06_PLAN_CODEX_REVIEW_04.md) (SHA256: `491AEDB1539AB56CDB20F3ABE78B1930245747BB842093D4E5CAD69E316098F9`).
   - Hướng thiết kế: [PHASE7_UI_DESIGN_ALIGNMENT_01.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_UI_DESIGN_ALIGNMENT_01.md) và bộ nguyên mẫu trong `docs/design-explorations/vab-icons/`.

---

## 2. Chi tiết các file thay đổi & tạo mới

| File | Hành động | Mục đích & Chi tiết triển khai | SHA256 |
| :--- | :--- | :--- | :--- |
| `src/app/globals.css` | Chỉnh sửa | Khai báo bộ design tokens VietABank cho `:root` (Light mode: `--bg: #f2f6fc`, `--surface: #ffffff`, `--ink: #142b4d`, `--muted: #61718a`, `--blue: #1756a9`, `--brand-red: #ec2027`), `:root[data-theme="dark"], .dark` (Dark mode: `--bg: #0b1423`, `--surface: #111f33`, `--ink: #e7eef8`, `--muted: #acbdd5`, `--blue: #73b5ff`), fallback `@media (prefers-color-scheme: dark)`, và bộ tokens icon V-Line (`--icon-accent`, `--icon-ink`, `--icon-wash`, `--icon-paper`, `--icon-fold`). | `B94E15B2562654336D2841995E9C4C56CF8A4311B99BA58A1EA39DDBD98A58DC` |
| `src/components/theme-provider.tsx` | Tạo mới | Component Client React quản lý context theme ba chế độ (`light` / `dark` / `system`). Xử lý persistence đa tầng (Cookie + LocalStorage), đồng bộ đa tab qua `StorageEvent`, lắng nghe thay đổi OS qua `matchMedia("(prefers-color-scheme: dark)")`, và fallback an toàn khi `localStorage` ném ngoại lệ SecurityError. Tuân thủ thứ tự ưu tiên: Cookie hợp lệ thắng khi có xung đột dữ liệu. | `48B1A254155B72362B5227768A82C9171754C8510857851B7BA1F1F4A27A7C28` |
| `src/components/theme-script.ts` | Tạo mới | Module tiện ích độc lập (không có `"use client"`) để Server Component có thể import và thực thi trực tiếp. Chứa hàm `getThemeInlineScript()` sinh mã JavaScript đồng bộ chạy trong `<head>` trước first paint, loại trừ FOUC, gán đúng thuộc tính `data-theme`, `data-color-scheme` và class `.dark` trước khi CSS render. | `FFB72F9C5CE620B40FF079BC0C8674FF0014FB20A6756BCF47EE3A882EBF700E` |
| `src/app/layout.tsx` | Chỉnh sửa | Tích hợp ThemeProvider vào root layout. Server Component đọc request nonce từ header qua `(await headers()).get('x-nonce')`, đọc theme cookie qua `(await cookies()).get('vab_theme')`, chèn script pre-paint có nonce `<script nonce={nonce} dangerouslySetInnerHTML={{ __html: getThemeInlineScript() }} />` trong `<head>`, và gán `suppressHydrationWarning` trên thẻ `<html>`. | `D99419F079933EDA67CF8FECC7C64F1B67EF27EC62B999F383637F60399F9A0C` |
| `src/components/brand/vab-logo.tsx` | Tạo mới | Component `VabLogo` hiển thị nhận diện VietABank bằng kỹ thuật SVG stencil mask từ file raster gốc `public/brand/vietabank-logo.png` (SHA256: `9809833BD0E3BF52774C43A89E24E5999EE037A1003FAB26B9195CE63D9CE4EB`). Tự động sinh ID duy nhất cho bộ lọc và mask qua `useId()`, đảm bảo không trùng lặp ID khi render nhiều instance; hỗ trợ biến đổi màu linh hoạt theo CSS variable `--brand-red` và `--ink`. | `EEC7AB636B78E321937B61339324071771F5AF4417B9AED507141740E4AF1DF4` |
| `src/components/icons/v-line-icons.tsx` | Tạo mới | Bộ icon nhận diện V-Line sắc nét (nét vuông, miter join, đường accent tương phản): `AssistantIcon`, `CaseAnalysisIcon`, `CompareIcon`, `ProcedureIcon`, `SummaryIcon`, `AdminNavIcon`, `SettingsIcon`, `LogoutIcon`. | `B667E2055812614FA2341D24C38F4A6886730A7E2BA4807BC0F0324B4DCD3834` |
| `src/components/theme-provider.test.tsx` | Tạo mới | 7 unit tests kiểm tra toàn diện lifecycle ThemeProvider, hook `useTheme`, ngoại lệ khi gọi ngoài provider, phản ứng khi OS đổi theme, và fallback khi storage bị chặn. | `74E1E3A16361293360EF7893E38EB106E3975EE688321380DD5E41957D83914A` |
| `src/components/brand/vab-logo.test.tsx` | Tạo mới | 5 unit tests kiểm tra rendering của `VabLogo`, tính duy nhất của SVG mask IDs trên nhiều instance, và kiểm tra thuộc tính của toàn bộ các icon V-Line. | `4660E049B271F8B546AB2C77CD023FE41E4C98564BEC31552EF60EF295FB5E93` |
| `work/phase7/verify-package02a.mjs` | Tạo mới | Minimal verification harness Phase 7 chạy tự động trên cổng độc lập 13002 (chế độ Pure No-DB), đo kiểm 8 kịch bản nghiệp vụ theo Review 04, xác thực teardown tiến trình thực tế, và xuất manifest cùng hash chứng cứ. | `6D20669DB8C7F3DEB3F9F6C3127CEE9AB2D96AAC54E69C34244DC6AAD695772C` |

---

## 3. Kết quả kiểm chứng thực tế

### 3.1. Unit Tests (Vitest)
- **Lệnh thực thi:** `npx vitest run src/components/theme-provider.test.tsx src/components/brand/vab-logo.test.tsx`
- **Kết quả:** 12/12 tests PASS (100%).
  * `src/components/theme-provider.test.tsx`: 7 passed (64ms).
  * `src/components/brand/vab-logo.test.tsx`: 5 passed (72ms).

### 3.2. Browser E2E Minimal Harness (Playwright Chromium trên cổng 13002)
- **Lệnh thực thi:** `node work/phase7/verify-package02a.mjs`
- **Thời gian hoàn thành:** 53.5s
- **Tiến trình:** Next.js server khởi tạo độc lập trên PID sở hữu riêng; sau khi hoàn tất teardown exit code 0; cổng 13002 được giải phóng hoàn toàn (`portFreeAfter: true`).
- **Chi tiết 8/8 kịch bản:**

| Mã Test | Tên kịch bản | Tiêu chí đánh giá | Kết quả thực tế | Trạng thái | Ảnh chứng cứ |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `P7-2A-01` | First visit OS Light | Trình duyệt giả lập OS Light, không có cookie/storage trước đó. | `data-theme: "light"`, `data-color-scheme: "system"`, không có class `.dark`, `--bg: #f2f6fc`, `--ink: #142b4d`. | **PASS** | `01-first-visit-os-light.png` |
| `P7-2A-02` | First visit OS Dark | Trình duyệt giả lập OS Dark, không có cookie/storage trước đó. | `data-theme: "dark"`, `data-color-scheme: "system"`, có class `.dark`, `--bg: #0b1423`, `--ink: #e7eef8`. | **PASS** | `02-first-visit-os-dark.png` |
| `P7-2A-03` | Live OS theme change | Đổi trực tiếp `colorScheme` từ light sang dark rồi quay về light khi theme đang ở `system`. | Lắng nghe qua `matchMedia` listener; DOM tự động cập nhật class `.dark` và `data-theme` tương ứng ngay lập tức mà không cần reload. | **PASS** | `03-live-os-theme-change.png` |
| `P7-2A-04` | Manual selection & persistence | Người dùng chọn Dark thủ công khi OS đang Light, sau đó reload; chọn Light thủ công khi OS đang Dark, sau đó reload. | Lựa chọn thủ công thắng OS scheme; sau reload giá trị `data-theme` và class `.dark` duy trì chính xác; cookie và localStorage đều lưu đúng. | **PASS** | `04-manual-theme-persistence.png` |
| `P7-2A-05` | Storage blocked fallback | Trình duyệt chặn `localStorage` (ném `SecurityError: The operation is insecure`). | Không phát sinh uncaught exception; script pre-paint và ThemeProvider fallback an toàn về `matchMedia` và giải quyết đúng theme dark theo OS. | **PASS** | `05-storage-blocked-fallback.png` |
| `P7-2A-06` | Cookie vs LocalStorage conflict | Xung đột dữ liệu: Cookie là `dark` (từ SSR) trong khi LocalStorage là `light`. | Cookie có quyền ưu tiên cao nhất (SSR source of truth); theme giải quyết thành `dark`, class `.dark` hiện diện, và LocalStorage được đồng bộ lại theo Cookie. | **PASS** | `06-cookie-conflict-precedence.png` |
| `P7-2A-07` | Strict CSP (`CSP_ENFORCE=true`) | Máy chủ bật `CSP_ENFORCE=true`. Script pre-paint nhận nonce từ request header. | Script inline trong `<head>` có thuộc tính `nonce` khớp header; số lượng vi phạm CSP (`securitypolicyviolation`) ghi nhận là **0**; số lỗi CSP console là **0**. | **PASS** | `07-csp-verification.png` |
| `P7-2A-08` | Computed Contrast Ratios | Tính toán tỷ lệ tương phản WCAG ($L_1+0.05)/(L_2+0.05)$ trên các cặp màu tokens chính. | Tất cả 10/10 cặp màu đều đạt ngưỡng WCAG AA $\ge 4.5:1$ (chi tiết bên dưới). | **PASS** | `08-brand-tokens-contrast.png` |

---

## 4. Bảng tính tỷ lệ tương phản computed (WCAG AA $\ge 4.5:1$)

Các giá trị dưới đây được đo thực tế từ CSS computed styles trên Chromium:

| Nền (Background) | Chữ / Thành phần | Màu sắc thực tế | Tỷ lệ tương phản thực tế | Tiêu chuẩn WCAG AA | Kết luận |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Light Canvas** (`#f2f6fc`) | Văn bản chính (`--ink`) | `#142b4d` | **13.06 : 1** | $\ge 4.5:1$ | **ĐẠT** |
| **Light Surface** (`#ffffff`) | Văn bản chính (`--ink`) | `#142b4d` | **14.17 : 1** | $\ge 4.5:1$ | **ĐẠT** |
| **Light Surface** (`#ffffff`) | Văn bản phụ (`--muted`) | `#61718a` | **4.96 : 1** | $\ge 4.5:1$ | **ĐẠT** |
| **Light Canvas** (`#f2f6fc`) | Văn bản phụ (`--muted`) | `#61718a` | **4.57 : 1** | $\ge 4.5:1$ | **ĐẠT** |
| **Light Surface** (`#ffffff`) | Nhận diện thương hiệu (`--blue`) | `#1756a9` | **7.14 : 1** | $\ge 4.5:1$ | **ĐẠT** |
| **Dark Canvas** (`#0b1423`) | Văn bản chính (`--ink`) | `#e7eef8` | **15.79 : 1** | $\ge 4.5:1$ | **ĐẠT** |
| **Dark Surface** (`#111f33`) | Văn bản chính (`--ink`) | `#e7eef8` | **14.19 : 1** | $\ge 4.5:1$ | **ĐẠT** |
| **Dark Surface** (`#111f33`) | Văn bản phụ (`--muted`) | `#acbdd5` | **8.67 : 1** | $\ge 4.5:1$ | **ĐẠT** |
| **Dark Canvas** (`#0b1423`) | Văn bản phụ (`--muted`) | `#acbdd5` | **9.66 : 1** | $\ge 4.5:1$ | **ĐẠT** |
| **Dark Surface** (`#111f33`) | Nhận diện thương hiệu (`--blue`) | `#73b5ff` | **7.72 : 1** | $\ge 4.5:1$ | **ĐẠT** |

> [!NOTE]
> Mọi cặp token được kiểm tra đều vượt ngưỡng tối thiểu $4.5:1$, giải quyết triệt để rủi ro thiếu tương phản ở cấp độ nền tảng thiết kế.

---

## 5. Thư mục bằng chứng & Bảng mã băm SHA256

- **Thư mục lưu trữ:** `docs/reviews/evidence/phase7-package02a-2026-10-30T16-08-36-494Z/`

| Tên file bằng chứng | Mô tả | Mã SHA256 |
| :--- | :--- | :--- |
| `01-first-visit-os-light.png` | Ảnh chụp màn hình First visit OS Light | `C60C81AC047DBF39EC8AA3837F917FAB9534F4F34C6409449F6A3E62184AA4CC` |
| `02-first-visit-os-dark.png` | Ảnh chụp màn hình First visit OS Dark | `848FF3CCE3BA155915AF157522B9608CB3FC89D4D634B121C60C45558784F2C4` |
| `03-live-os-theme-change.png` | Ảnh chụp màn hình sau khi OS đổi theme trực tiếp | `6F6FE9D997979B326FC736BF810246177C444F767FD25B8C4C1C589CEE68BADE` |
| `04-manual-theme-persistence.png` | Ảnh chụp màn hình sau khi chọn theme thủ công và reload | `C60C81AC047DBF39EC8AA3837F917FAB9534F4F34C6409449F6A3E62184AA4CC` |
| `05-storage-blocked-fallback.png` | Ảnh chụp màn hình khi storage bị chặn hoàn toàn | `848FF3CCE3BA155915AF157522B9608CB3FC89D4D634B121C60C45558784F2C4` |
| `06-cookie-conflict-precedence.png` | Ảnh chụp màn hình giải quyết xung đột cookie vs storage | `848FF3CCE3BA155915AF157522B9608CB3FC89D4D634B121C60C45558784F2C4` |
| `07-csp-verification.png` | Ảnh chụp màn hình xác thực CSP strict nonce | `C60C81AC047DBF39EC8AA3837F917FAB9534F4F34C6409449F6A3E62184AA4CC` |
| `08-brand-tokens-contrast.png` | Ảnh chụp màn hình đo đạc contrast ratios | `2A2B8BD6997F952750D46A104056DE136EACBF5F4EDF972E792E691EECD0F3FC` |
| `manifest.json` | Manifest kết quả kiểm chứng tự động (`gateEligible: false`) | `41FE6A8A6DF604C65571C343288EEB040BBC7D04714CCEDB7FA4BBB8C7EED45A` |
| `server.log` | Nhật ký chi tiết tiến trình máy chủ Next.js | `404EB678882A133B3F4CC3B080AF9E98E775BAF30698A1B0C59E9DA3169C54E5` |

---

## 6. Trạng thái Runtime, Process & Database

1. **Chế độ kiểm thử No-DB:**
   - Toàn bộ 8 kịch bản được thực thi hoàn toàn trong chế độ **Pure No-DB** (`DATABASE_URL=""`).
   - Tuyệt đối không kết nối đến PostgreSQL cổng 5432 hoặc database cloud; không đọc `.env`.
2. **Vòng đời tiến trình (Process Lifecycle):**
   - Quản lý tiến trình qua IPC message `{ type: "shutdown" }` gửi tới child process của `scripts/playwright-server.mjs`.
   - Tiến trình máy chủ đã exit với mã trả về `0`, không có tiến trình mồ côi (orphan process).
   - Cổng loopback `127.0.0.1:13002` được kiểm tra và xác nhận hoàn toàn giải phóng (`portFreeAfter: true`).
3. **Bảo toàn Working Tree:**
   - Bảo toàn nguyên vẹn cây thư mục dirty hiện có; không thực hiện `git commit`, `git reset`, `git clean` hay `git stash`.
   - Sáu frozen files được giữ nguyên vẹn 100%.

---

## 7. Ranh giới tuân thủ & Giới hạn kỹ thuật còn lại

> [!WARNING]
> **Giới hạn quan trọng:** Gói 2A chỉ thiết lập **nền tảng design tokens và theme infrastructure**. 
> - **Chưa chuyển đổi các màn hình cụ thể:** Các component hiện hữu (Login card, TopBar, Sidebar, Chat composer, Admin views) vẫn đang chứa nhiều class màu hardcoded (literal styles) từ Phase 6. Việc đổi class `.dark` ở thẻ `<html>` chưa đồng nghĩa toàn bộ các màn hình trên đã hoàn thiện dark mode trực quan.
> - **Chưa thực hiện Gói 2B:** Chưa chỉnh sửa `src/components/history-workspace.tsx` và `src/components/states.tsx` (trạng thái empty, retry, accessibility labels).
> - **Chưa thực hiện Gói 3–6:** Chưa tái cấu trúc bố cục login-centered, animation chuyển cảnh đăng nhập-chat, avatar dropdown settings/logout, hoặc giao diện admin 7 mục.
> - **Dừng lại theo quy định:** Hoàn tất Gói 2A và dừng lại để Codex review toàn bộ code, test và evidence. Không tự ý thực hiện tiếp Gói 2B khi chưa có chỉ đạo.
