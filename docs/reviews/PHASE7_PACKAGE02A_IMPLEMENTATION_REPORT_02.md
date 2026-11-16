# Báo cáo triển khai & kiểm chứng Phase 7 — Gói 2A (Revision 02)

**Ngày thực hiện:** 30/10/2026  
**Mã nhiệm vụ:** `VAB-AI-P7-PACKAGE02A-FIX-96521`  
**Căn cứ nhiệm vụ:** Tiếp tục sửa Gói 2A trong quyền đã cấp theo phán quyết [PHASE7_PACKAGE02A_CODEX_VERDICT_01.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_01.md).  
**Trạng thái:** HOÀN THÀNH XỬ LÝ TOÀN BỘ 5 FINDING (P7-2A-R01-01 ĐẾN P7-2A-R01-05).  
**Kết quả kiểm tra:** 
- **ESLint Targeted:** 0 error, 0 warning (Exit 0).
- **TypeScript Typecheck (`tsc --noEmit`):** 0 error (Exit 0).
- **Vitest Probe & Unit:** 20/20 PASS (gồm 8/8 probe tests của Codex và 12/12 unit tests).
- **Browser E2E Harness (`verify-package02a.mjs`):** 8/8 PASS trên cổng độc lập 13002 (Pure No-DB, CSP strict nonce).
**Cờ Gate:** `gateEligible: false` (Phạm vi hẹp Gói 2A; dừng chờ Codex review lại, không tự mở Gói 2B).

---

## 1. Chi tiết xử lý 5 finding từ Codex Verdict 01

### 1.1. Finding P7-2A-R01-01 (P1) — Harness lifecycle, teardown & deadline
- **Vị trí sửa:** [`work/phase7/verify-package02a.mjs`](file:///d:/VAB%20AI/work/phase7/verify-package02a.mjs).
- **Các điểm đã khắc phục:**
  1. *Deadline tổng:* Đặt toàn bộ chu trình từ startup đến hết bộ test vào `Promise.race([runSuite(), overallDeadlinePromise])` với thời hạn 180s. Nếu bất kỳ thao tác trình duyệt nào bị treo, harness chủ động chuyển sang khối `finally` teardown.
  2. *Xác thực exit thực tế:* Bỏ hoàn toàn giả định `serverProcess.killed === true` là thành công. Code kiểm tra trực tiếp `serverProcess.exitCode !== null`. Nếu tiến trình chưa thoát, gửi tín hiệu `{ type: "shutdown" }` và chờ trong thời hạn `TEARDOWN_TIMEOUT_MS`. Nếu quá hạn, gửi tiếp `SIGKILL` và tiếp tục race với deadline giới hạn (`killTimeout`), tuyệt đối không dùng `await exitPromise` vô hạn để tránh treo.
  3. *Xử lý lỗi đóng trình duyệt:* Khối `browser.close()` được bắt lỗi độc lập; nếu trình duyệt đóng thất bại (`browserFailure`), gán `browserClosedCleanly = false` và đánh dấu toàn bộ lượt chạy là `FAIL`.
  4. *Ràng buộc cổng sau teardown:* Biến `portFreeAfter` được đưa trực tiếp vào điều kiện `allPassed = testResults.length === 8 && ... && teardownSuccess && portFreeAfter`. Nếu cổng 13002 chưa được giải phóng, kết quả bắt buộc là `FAIL`.
  5. *Đồng bộ log stream:* Thêm thao tác chờ stream ghi file `serverLogStream` hoàn tất (flush) trước khi tiến hành tính toán mã băm SHA256 cho thư mục evidence.
- **Kiểm chứng độc lập:** Vượt qua 100% cả 4/4 probe tests của Codex trong `work/phase7/codex-review-package02a-01/reviewer.test.tsx` (`rejects killed-but-not-exited child`, `browser close failure must fail`, `occupied post-run port must fail`, `no exit even after SIGKILL must settle within deadline`).

### 1.2. Finding P7-2A-R01-02 (P2) — Cookie hợp lệ `system` bị localStorage ghi đè
- **Vị trí sửa:** [`src/components/theme-script.ts`](file:///d:/VAB%20AI/src/components/theme-script.ts) và [`src/components/theme-provider.tsx`](file:///d:/VAB%20AI/src/components/theme-provider.tsx).
- **Các điểm đã khắc phục:**
  1. Chuẩn hóa quy ước: **Cookie hợp lệ (`light`, `dark` hoặc `system`) luôn có quyền ưu tiên cao nhất** so với `localStorage`.
  2. Trong `theme-script.ts`: Khi cookie `vab_theme=system` và `localStorage` chứa giá trị cũ `dark`, biến `c` nhận diện đúng `"system"`, chọn `t = "system"`, và tự động đồng bộ lại `localStorage.setItem('vab_theme', 'system')`.
  3. Trong `theme-provider.tsx`: Hàm lazy initializer của `useState` đọc cookie client trước; khi cookie là `system`, state khởi tạo ngay là `system` và resolve theo `systemTheme` của OS (`light` hoặc `dark`), không bị `storedTheme` trong localStorage ghi đè.
- **Kiểm chứng độc lập:** Vượt qua 2 probe tests của Codex (`prepaint: valid system cookie wins over stale dark localStorage` và `provider: valid system cookie wins over stale dark localStorage`).

### 1.3. Finding P7-2A-R01-03 (P2) — Cookie lỗi làm bootstrap trước paint bỏ dở
- **Vị trí sửa:** [`src/components/theme-script.ts`](file:///d:/VAB%20AI/src/components/theme-script.ts).
- **Các điểm đã khắc phục:**
  1. Tách biệt hoàn toàn try-catch khi truy cập `document.cookie` và khi gọi `decodeURIComponent`. Nếu cookie getter ném ngoại lệ `SecurityError` (do chính sách sandbox) hoặc giá trị cookie chứa ký tự `%` sai định dạng URI, lỗi được bắt cục bộ và bỏ qua giá trị cookie này mà không làm gián đoạn kịch bản.
  2. Script tiếp tục thực thi sang khối đọc `localStorage`. Nếu `localStorage` hợp lệ, script sử dụng giá trị đó để kích hoạt theme trước lần vẽ đầu tiên.
  3. Nếu cả cookie và localStorage đều không khả dụng, script giải quyết an toàn về `"system"` và áp dụng class `.dark` hoặc `data-theme` theo `matchMedia` trước khi CSS render, bảo toàn mục tiêu chống FOUC.
- **Kiểm chứng độc lập:** Vượt qua 2 probe tests của Codex (`prepaint: blocked cookie getter still permits valid localStorage` và `prepaint: malformed cookie falls back to valid storage`).

### 1.4. Finding P7-2A-R01-04 (P2) — Mở rộng kiểm chứng browser trên fixture thật & CSP nonce
- **Vị trí sửa & tạo mới:** 
  - [`src/app/(test)/phase7-fixture/page.tsx`](file:///d:/VAB%20AI/src/app/(test)/phase7-fixture/page.tsx)
  - [`src/app/(test)/phase7-fixture/fixture-client.tsx`](file:///d:/VAB%20AI/src/app/(test)/phase7-fixture/fixture-client.tsx)
  - [`work/phase7/verify-package02a.mjs`](file:///d:/VAB%20AI/work/phase7/verify-package02a.mjs)
- **Các điểm đã khắc phục:**
  1. *Fixture kiểm thử chuyên dụng:* Tạo route `/phase7-fixture` được bảo vệ nghiêm ngặt bằng điều kiện `process.env.NODE_ENV === "production" || process.env.ENABLE_PHASE7_FIXTURE !== "true" -> notFound()`. Tuyệt đối không xuất hiện dưới dạng route debug hoặc thanh công cụ công khai trong sản phẩm.
  2. *Thao tác Context API thật & Đồng bộ đa tab (Test 4):* Fixture cung cấp các nút bấm gọi trực tiếp `useTheme().setTheme('dark')` và `useTheme().setTheme('light')`. Test 4 mở 2 tab thật trong cùng context browser: Tab 1 chuyển Dark -> Tab 2 mở ra nhận Dark -> Tab 2 bấm chuyển Light -> Tab 1 tự động cập nhật về Light thông qua sự kiện `StorageEvent` của trình duyệt.
  3. *Quan sát First Paint (Test 1 & 2):* Sử dụng `addInitScript` và `MutationObserver` ghi nhận trạng thái DOM ngay khi thẻ `<html>` vừa được tạo trước khi React hydrate, chứng minh script trước paint đã gán đúng thuộc tính `data-theme`, `data-color-scheme` và class `.dark`.
  4. *Khớp CSP Nonce thực tế (Test 1, 2, 7):* Trích xuất token nonce từ header `content-security-policy` (`'nonce-<TOKEN>'`) và so sánh trực tiếp với thuộc tính DOM `script.nonce`. Xác nhận `script.nonce === headerNonce`, loại trừ việc đọc nhầm attribute rỗng.
  5. *Render component thương hiệu và đo tương phản thực tế (Test 8):* Mount thực tế `VabLogo` và cả 8 icon V-Line trên trình duyệt. Kiểm tra SVG, defs image base64, tính duy nhất của ID mask/filter, bounding box kích thước hiển thị thật (`width > 0, height > 0`). Đo trực tiếp `getComputedStyle` của các phần tử mẫu văn bản trên thẻ Surface và nền Canvas; tất cả đều đạt $\ge 4.5:1$ mà không dùng fallback hardcoded.

### 1.5. Finding P7-2A-R01-05 (P2) — Đạt chuẩn ESLint và React lifecycle
- **Vị trí sửa:** [`src/components/theme-provider.tsx`](file:///d:/VAB%20AI/src/components/theme-provider.tsx).
- **Các điểm đã khắc phục:**
  1. *Khắc phục `react-hooks/set-state-in-effect`:* Sử dụng API chuẩn `useSyncExternalStore` của React 18/19 để đăng ký và lấy snapshot từ `window.matchMedia("(prefers-color-scheme: dark)")`. Giá trị `resolvedTheme` được suy ra trực tiếp (`theme === "system" ? systemTheme : theme`), không còn gọi `setState` đồng bộ trong top-level của `useEffect`.
  2. *Khắc phục `react-hooks/exhaustive-deps`:* Đưa đầy đủ `[resolvedTheme, theme]` vào dependency array của effect đồng bộ DOM. Effect chỉ làm nhiệm vụ cập nhật hệ thống bên ngoài (DOM attributes và localStorage), tuân thủ hoàn hảo khuyến nghị chính thức của React.
  3. *Kiểm tra lint:* Lệnh targeted ESLint trên toàn bộ các file mới và sửa đổi của Gói 2A chạy thành công: **0 error, 0 warning**.

---

## 2. Danh sách file & Bảng mã băm SHA256

| Đường dẫn file | Vai trò trong Gói 2A | Mã SHA256 |
| :--- | :--- | :--- |
| `src/app/globals.css` | Design tokens VietABank Light/Dark và icon tokens V-Line | `B94E15B2562654336D2841995E9C4C56CF8A4311B99BA58A1EA39DDBD98A58DC` |
| `src/app/layout.tsx` | Root layout tích hợp CSP nonce, script pre-paint và ThemeProvider | `D99419F079933EDA67CF8FECC7C64F1B67EF27EC62B999F383637F60399F9A0C` |
| `src/components/theme-provider.tsx` | ThemeProvider với `useSyncExternalStore`, multi-tab sync, cookie precedence | `C89ABC6473A8D27472D952632A9489DBBB17FDAF7FB112A2969401E4FA49BAF4` |
| `src/components/theme-script.ts` | Script inline trước first paint, cách ly try-catch, chống FOUC | `9FFEED92248273F1E4AA4F03EA5D0726DFB984F8912643C7A8F49AFB998DDF83` |
| `src/components/brand/vab-logo.tsx` | Component Logo VietABank SVG stencil mask với `useId()` | `EEC7AB636B78E321937B61339324071771F5AF4417B9AED507141740E4AF1DF4` |
| `src/components/icons/v-line-icons.tsx` | Bộ 8 icon nhận diện V-Line sắc nét | `B667E2055812614FA2341D24C38F4A6886730A7E2BA4807BC0F0324B4DCD3834` |
| `src/app/(test)/phase7-fixture/page.tsx` | Server component trang fixture kiểm chứng (chặn truy cập ngoài dev/test) | `6BCE82DF39DFA1CF1633D3763DE294EF058F53E9F380254AA56CC9DA844FF4CC` |
| `src/app/(test)/phase7-fixture/fixture-client.tsx` | Client component fixture render Theme controls, VabLogo, Icons, Contrast probes | `18568935B801284750E78EA3E49C9B019F159B20A1F1DAB9D08BDD0C890CD6E0` |
| `src/components/theme-provider.test.tsx` | 7 unit tests kiểm tra ThemeProvider và script inline | `D12C270BF51BD9EBDE8BABF84CF98B3ECE6F98A5E4ED7B5867DAA16F70F10A8E` |
| `src/components/brand/vab-logo.test.tsx` | 5 unit tests kiểm tra Logo mask và bộ icon V-Line | `4660E049B271F8B546AB2C77CD023FE41E4C98564BEC31552EF60EF295FB5E93` |
| `work/phase7/verify-package02a.mjs` | Minimal verification harness (Rev 02) kiểm tra toàn diện 8 kịch bản | `EA08F8303AA883CEB00E6FA8C4D7CED31ADA9537DEA1A33DA18B0BB1167716DE` |

---

## 3. Kết quả kiểm chứng thực tế

### 3.1. Targeted ESLint & Typecheck
- **ESLint:**
  `node node_modules/eslint/bin/eslint.js src/app/layout.tsx src/components/theme-provider.tsx src/components/theme-script.ts src/components/brand/vab-logo.tsx src/components/icons/v-line-icons.tsx "src/app/(test)/phase7-fixture/page.tsx" "src/app/(test)/phase7-fixture/fixture-client.tsx"`  
  -> **Exit 0, 0 error, 0 warning**.
- **Typecheck:**
  `npx tsc --noEmit`  
  -> **Exit 0, 0 error**.

### 3.2. Vitest Suite (Probe của Codex + Unit tests)
- **Lệnh thực thi:**
  `node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-01/vitest.config.mts`
- **Kết quả:** **20/20 PASS (100%)**
  * `work/phase7/codex-review-package02a-01/reviewer.test.tsx`: 8 passed (4 preference probe + 4 teardown probe).
  * `src/components/theme-provider.test.tsx`: 7 passed.
  * `src/components/brand/vab-logo.test.tsx`: 5 passed.

### 3.3. Browser E2E Minimal Harness (Revision 02)
- **Lệnh thực thi:** `node work/phase7/verify-package02a.mjs`
- **Cấu hình:** Cổng độc lập `127.0.0.1:13002`, chế độ **Pure No-DB** (`DATABASE_URL=""`), `CSP_ENFORCE=true`, `ENABLE_PHASE7_FIXTURE=true`.
- **Thời gian hoàn thành:** 52.2s.
- **Tiến trình & Vòng đời:** Server Next.js thoát sạch với mã `0`, signal `null`; cổng 13002 được giải phóng hoàn toàn (`portFreeAfter: true`).

| Mã Test | Mô tả kịch bản | Kết quả thực tế | Trạng thái |
| :--- | :--- | :--- | :---: |
| `P7-2A-01` | First visit OS Light (First paint + Nonce) | First paint: `dataTheme="light"`, no `.dark`. Nonce header khớp DOM `script.nonce`: `YWU0OGQwMzUtM2M3NS00ZjM2LWJkMWEtMTczZWQ0ZWVlY2E4`. | **PASS** |
| `P7-2A-02` | First visit OS Dark (First paint + Nonce) | First paint: `dataTheme="dark"`, has `.dark`. Nonce header khớp DOM `script.nonce`: `Mjc2NDA3MzgtN2U2Zi00OGRkLThkMzMtOWFkN2JjZmJmMTc4`. Token `--bg: #0b1423`. | **PASS** |
| `P7-2A-03` | Live OS theme change reactivity | Chuyển đổi live `colorScheme` giữa light và dark; DOM tự động cập nhật class `.dark` và `data-theme` mượt mà không cần tải lại trang. | **PASS** |
| `P7-2A-04` | Manual Context API selection & Multi-tab sync | Tab 1 bấm `setTheme('dark')` -> Tab 2 mở nhận `'dark'` -> Tab 2 bấm `setTheme('light')` -> Tab 1 tự động đồng bộ `'light'` qua storage event -> Reload Tab 1 giữ nguyên `'light'`. | **PASS** |
| `P7-2A-05` | Storage blocked graceful fallback | Chặn `localStorage` (ném SecurityError); script pre-paint và ThemeProvider không ném uncaught exception, fallback an toàn theo OS media query. | **PASS** |
| `P7-2A-06` | Cookie vs LocalStorage conflict resolution | Subtest A: Cookie `system` vs localStorage `dark` -> Cookie thắng (`system:light`). Subtest B: Cookie `dark` vs localStorage `light` -> Cookie thắng (`dark:dark`). | **PASS** |
| `P7-2A-07` | CSP Verification (`CSP_ENFORCE=true`) | Máy chủ bật strict CSP; token nonce khớp chính xác; ghi nhận **0 vi phạm CSP** (`securitypolicyviolation`) và **0 lỗi console**. | **PASS** |
| `P7-2A-08` | Real VabLogo, Icons & Rendered Contrast | `VabLogo` hiển thị đúng SVG/mask stencil, 8 icon V-Line hiển thị kích thước thật (`width > 0, height > 0`). 10/10 cặp màu render thực tế đều đạt chuẩn WCAG AA $\ge 4.5:1$. | **PASS** |

---

## 4. Thư mục bằng chứng mới & Bảng mã băm SHA256

- **Thư mục chứng cứ mới:** `docs/reviews/evidence/phase7-package02a-2026-10-30T16-27-52-566Z/`  
*(Toàn bộ thư mục chứng cứ cũ của lượt Review 01 được bảo toàn nguyên vẹn, không ghi đè).*

| Tên file bằng chứng | Mô tả | Mã SHA256 |
| :--- | :--- | :--- |
| `01-first-visit-os-light.png` | Ảnh chụp màn hình First visit OS Light | `C60C81AC047DBF39EC8AA3837F917FAB9534F4F34C6409449F6A3E62184AA4CC` |
| `02-first-visit-os-dark.png` | Ảnh chụp màn hình First visit OS Dark | `848FF3CCE3BA155915AF157522B9608CB3FC89D4D634B121C60C45558784F2C4` |
| `03-live-os-theme-change.png` | Ảnh chụp màn hình sau khi OS đổi theme trực tiếp | `3A77D06B7FF6DED12826424DFF71E4A1BA56E47C89FD85F194F9AC5CFF776989` |
| `04-manual-theme-multitab-sync.png` | Ảnh chụp màn hình kiểm tra Context API & đồng bộ đa tab | `ACC15FB66FDA89FEE036B2B1E53E5B75A9E158E691047C3DB0BDA61AF33819CE` |
| `05-storage-blocked-fallback.png` | Ảnh chụp màn hình khi storage bị chặn hoàn toàn | `D58A5147F0D7125D24AC757FB71D17142BC691549E51BD6CCDB41BEE58EF6F5D` |
| `06-cookie-conflict-precedence.png` | Ảnh chụp màn hình giải quyết xung đột cookie vs storage | `DF8EC12BE2E2C7F951CC9B761815789E48CE79F279994E958298087E29AA95B5` |
| `07-csp-verification.png` | Ảnh chụp màn hình xác thực CSP strict nonce | `C60C81AC047DBF39EC8AA3837F917FAB9534F4F34C6409449F6A3E62184AA4CC` |
| `08-brand-components-contrast.png` | Ảnh chụp màn hình fixture mount VabLogo, 8 icon và mẫu tương phản | `FE8EA798080679D41ECECC31FFE8E47ED27A23E2155758F2ED9D22FA34A3149A` |
| `manifest.json` | Manifest kết quả kiểm chứng tự động (`gateEligible: false`) | `AD12E8572CCF589B00887E482F7699F05C6EABB95E36AF3D2F387513C04B22C2` |
| `server.log` | Nhật ký chi tiết tiến trình máy chủ Next.js | `887DC3C13F1FBDF67756FA7C8A85541862FA3AC216A8EED4F8E965B47F1BA5C5` |

---

## 5. Ranh giới tuân thủ & Giới hạn kỹ thuật còn lại

1. **Phạm vi hoàn tất:** Đã giải quyết triệt để 5/5 finding từ Codex Verdict 01 cho riêng Gói 2A.
2. **Các màn hình sản phẩm hiện hữu:** Các component ứng dụng thực tế (Login form, Chat workspace, TopBar, Sidebar, Admin) vẫn giữ nguyên bố cục và literal class styles từ Phase 6; việc chuyển đổi các consumer này thuộc phạm vi các gói tiếp theo (Gói 2B đến Gói 5) sau khi được cấp phép.
3. **Bảo toàn hệ thống:** Không sửa 6 frozen files, không sửa runner R08, không commit/push/reset working tree. Cổng test 13002 đã được đóng sạch.

Báo cáo này được bàn giao để Codex thực hiện review lại Gói 2A. Không tự ý thực hiện Gói 2B.
