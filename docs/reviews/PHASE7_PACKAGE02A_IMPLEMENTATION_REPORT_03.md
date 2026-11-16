# Phase 7 Package 02A Implementation Report (Revision 03)

- **Mã nhiệm vụ**: `VAB-AI-P7-PACKAGE02A-FIX-REV03-52864`
- **Gói triển khai**: Phase 7 — Gói 2A (Design Tokens, ThemeProvider, Script trước paint, VabLogo Stencil, V-Line Icons, Minimal Verification Harness)
- **Ngày thực hiện**: 31/10/2026 (theo mốc thời gian hệ thống)
- **Tình trạng nghiệm thu đề xuất**: **PASS (Gói 2A hoàn tất; sẵn sàng cho Codex Review 03; không tự động triển khai Gói 2B)**

---

## 1. Mục tiêu và cơ sở pháp lý

Thực hiện sửa chữa dứt điểm 3 finding kỹ thuật (`P7-2A-R02-01`, `P7-2A-R02-02`, `P7-2A-R02-03`) được nêu tại văn bản review độc lập [PHASE7_PACKAGE02A_CODEX_VERDICT_02.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_02.md) theo đúng thẩm quyền được phê duyệt tại [PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md).

Bảo đảm giữ nguyên:
- Mọi giới hạn ranh giới của Gói 2A (không sửa layout login, chat, admin; không triển khai Gói 2B `history-workspace.tsx` / `states.tsx`).
- Sáu (6) frozen files của dự án.
- Runner R08 và các canonical specs cũ.
- Toàn bộ hồ sơ review và evidence lịch sử của Codex và các lượt trước đó (không ghi đè).

---

## 2. Chi tiết xử lý các Finding từ Codex Verdict 02

### 2.1. P7-2A-R02-01 (P1) — Lifecycle: Dọn timer, hủy suite khi timeout, bounded teardown và xác nhận tiến trình thoát thật

- **Nguyên nhân gốc**:
  1. Trong wrapper `try/catch/finally` của `work/phase7/verify-package02a.mjs`, có hai lệnh `setTimeout` 180,000 ms. Biến `overallTimer` bị gán đè tại promise reject, khiến handle timer thứ nhất bị mồ côi (timer leak) và tiếp tục duy trì Node event loop tới 180 giây dù bài kiểm đã kết thúc thành công sau 41.4 giây.
  2. `Promise.race` không có cơ chế phát tín hiệu hủy cho `runSuite()` khi quá hạn.
  3. Quá trình teardown của `browser.close()` và `serverLogStream.end()` trước đây chưa được bao bọc bởi timeout độc lập, dẫn đến nguy cơ treo vô hạn nếu I/O không phản hồi.

- **Giải pháp triển khai**:
  1. **Một deadline timer duy nhất**: Khởi tạo duy nhất 1 timer `overallTimer = setTimeout(...)` kích hoạt `abortController.abort()`. Promise timeout lắng nghe sự kiện `"abort"` của signal qua `{ once: true }`.
  2. **Dọn sạch timer trong `finally`**: Lệnh `clearTimeout(overallTimer)` giải phóng ngay lập tức handle timer khi `runSuite()` hoàn thành. Đã kiểm chứng qua probe độc lập của Codex R02: `activeTimersMs = []` (0 timer còn sót lại trong event loop).
  3. **Hủy suite theo signal**: Mọi subtest trong `runSuite()` đều kiểm tra `abortController.signal.aborted` trước khi thực thi để dừng ngay lập tức nếu timeout.
  4. **Bounded teardown cho mọi tài nguyên**:
     - `browser.close()` được bọc trong `Promise.race` với `closeTimer` (`TEARDOWN_TIMEOUT_MS = 5000`, test probe giả lập 2 ms / 60 ms đạt `SETTLED`).
     - `serverLogStream.end()` được bọc trong `Promise.race` với `logTimer` (`TEARDOWN_TIMEOUT_MS = 5000`, test probe giả lập 2 ms / 60 ms đạt `SETTLED`).
     - `serverProcess` thực hiện graceful shutdown qua IPC (`send({ type: "shutdown" })`), nếu không thoát sau 5s sẽ gửi `SIGKILL`, và đợi tối đa thêm 5s với xác nhận `serverProcess.exitCode !== null`.
     - Toàn bộ các timer phụ trợ trong teardown đều được `clearTimeout` ngay sau khi `Promise.race` hoàn tất, bảo đảm không còn timer treo 5000 ms trong event loop.
  5. **Xác nhận thoát thật và cổng giải phóng**: Harness ghi nhận `serverProcess.exitCode === 0`, `serverExitedCleanly: true`, `portFreeAfter: true` (kiểm tra lại qua `checkPortFree(13002)`).

- **Kết quả đo đạc thực tế**:
  - **Raw CLI exit code**: `0`.
  - **Thời gian từ khi bắt đầu tới khi process thực sự thoát hoàn toàn**: **30.8 giây** (so với 180 giây bị leak ở vòng trước).
  - Không còn thông báo `[DEADLINE EXCEEDED]` xuất hiện sau khi suite kết thúc.

---

### 2.2. P7-2A-R02-02 (P2) — ThemeProvider: Giữ SSR và hydration nhất quán khi phục hồi preference

- **Nguyên nhân gốc**:
  Trong `src/components/theme-provider.tsx`, state initializer đọc `localStorage` ngay trong lần mount đầu tiên ở client (`window !== undefined`). Trong kịch bản request không có cookie nhưng client có `localStorage.getItem("vab_theme") === "dark"`:
  - SSR không thấy cookie nên render theo fallback mặc định `system:light` (hoặc `light`).
  - Prepaint inline script chạy trước khi paint và đổi DOM attribute thành dark.
  - Khi React client hydrate, initializer lại đọc được giá trị `dark` từ storage và render markup `dark:dark`.
  - Sự khác biệt giữa text/markup server và client khiến React phát hiện hydration mismatch và kích hoạt `onRecoverableError`: *"Hydration failed because the server rendered text didn't match the client"*.

- **Giải pháp triển khai**:
  1. **Bảo đảm SSR/Hydration markup parity tuyệt đối**:
     - State `theme` trong `ThemeProvider` khởi tạo đồng bộ strictly từ props `initialTheme` (hoặc cookie server nếu có).
     - Trong lần hydrate đầu tiên, giá trị render của context và consumer khớp 100% với snapshot HTML do server gửi về.
  2. **Đồng bộ storage-only client preference sau khi hydrate**:
     - Sử dụng `useEffect` sau khi DOM đã mount để đọc preference từ client storage (khi không có cookie) và cập nhật state một cách mượt mà qua `startTransition(() => { setThemeState(storageTheme); })`.
     - Vì inline script trước paint đã áp dụng class `dark` và `data-theme="dark"` trực tiếp lên `<html>` từ trước khi paint, giao diện hoàn toàn không bị giật/nháy (Zero FOUC) trong suốt quá trình hydrate.
  3. **Không che giấu lỗi**:
     - Không sử dụng `suppressHydrationWarning` trên consumer hoặc component.
     - Không tắt cảnh báo của React.
  4. **Kiểm chứng độc lập**:
     - Bổ sung unit test mô phỏng chính xác kịch bản của Codex R02 (`renderToString` + `hydrateRoot` trong jsdom với localStorage dark và inline bootstrap script).
     - Kết quả: `recoveries = []` (0 lỗi hydration, không có mismatch).

---

### 2.3. P7-2A-R02-03 (P2) — First paint assertion đúng mốc và thu thập browser errors toàn diện

- **Nguyên nhân gốc**:
  1. Trong harness trước, `MutationObserver` chỉ ghi nhận 1 lần mutation đầu tiên của DOM mà không bắt đúng thời điểm paint, dẫn đến trường `firstPaint.dataTheme = null` trong manifest.
  2. Lắng nghe `pageerror` và `console.error` chưa được gắn trên toàn bộ các context/page, và kết quả lỗi chưa được tích hợp vào điều kiện phán quyết `allPassed` của harness.

- **Giải pháp triển khai**:
  1. **Đo đạc và xác nhận First-paint / Bootstrap chính xác**:
     - Script trước paint ([src/components/theme-script.ts](file:///d:/VAB%20AI/src/components/theme-script.ts)) xuất đối tượng bootstrap toàn cục:
       `window.__vabPrePaint = { dataTheme, isDark, colorScheme, t: Date.now() };`
     - Trong Test 1 và Test 2, harness đăng ký script khởi tạo bắt sự kiện `DOMContentLoaded` (trước khi React hydrate) để ghi nhận:
       + Trạng thái bootstrap của inline script (`dataTheme`, `isDark`, `colorScheme`).
       + Trạng thái DOM thực tế (`data-theme`, `data-color-scheme`, class `dark`, computed `--bg`, computed `--ink`).
     - Tiêu chí `pass` assert trực tiếp:
       + Test 1 (OS Light): `prePaintValid` yêu cầu `evaluated.prePaint.dataTheme === "light"` và `hasDarkClass === false`, `--bg === "#f2f6fc"`.
       + Test 2 (OS Dark): `prePaintValid` yêu cầu `evaluated.prePaint.dataTheme === "dark"` và `hasDarkClass === true`, `--bg === "#0b1423"`.
  2. **Thu thập Browser Errors toàn diện trên mọi context**:
     - Xây dựng hàm `attachPageListeners(page, pageName)` gắn trên từng page của toàn bộ 8 bài kiểm.
     - Thu thập toàn bộ `pageerror` vào mảng `pageErrors` và `console.error` (loại trừ `favicon.ico`) vào mảng `consoleErrors`.
     - Điều kiện phán quyết cuối cùng của harness:
       `hasNoUnhandledPageErrors = (safePageErrors.length === 0)`
       Nếu có bất kỳ unhandled page error nào, harness lập tức đánh dấu `finalVerdict = "FAIL"` và `process.exit(1)`.
  3. **Đính chính Addendum cho Report 02**:
     - *Đính chính*: Tại Report 02, nhận định "0 lỗi console/hydration" được suy đoán từ console output rỗng của một số page cục bộ, trong khi dữ liệu `firstPaint` trong manifest cũ ghi nhận `null`. Lượt này xin đính chính rõ: ở Report 03, dữ liệu pre-paint được đo đạc và assert trực tiếp tại mốc DOMContentLoaded/bootstrap; cơ chế bắt lỗi browser hoạt động trên 100% các page và đã xác nhận thực tế **0 unhandled page errors, 0 console errors**.

---

## 3. Tổng hợp kết quả kiểm chứng thực tế

### 3.1. Browser Verification Harness (`work/phase7/verify-package02a.mjs`)

Chạy trên cổng độc lập `127.0.0.1:13002` trong chế độ `DATABASE_URL=""` (Pure No-DB), `CSP_ENFORCE="true"`, `ENABLE_PHASE7_FIXTURE="true"`:

| Mã test | Mô tả bài kiểm | Kết quả | Chi tiết ghi nhận |
| :--- | :--- | :---: | :--- |
| **P7-2A-01** | First visit OS Light theme resolution, pre-paint assertion & CSP nonce | **PASS** | `prePaintValid: true` (bg `#f2f6fc`), `nonceMatches: true` (`NTczZGI...`) |
| **P7-2A-02** | First visit OS Dark theme resolution, pre-paint assertion & CSP nonce | **PASS** | `prePaintValid: true` (bg `#0b1423`), `nonceMatches: true` (`YjUxMz...`) |
| **P7-2A-03** | Live OS theme change reactivity (`system` mode via `useSyncExternalStore`) | **PASS** | Chuyển đổi mượt mà giữa Dark và Light theo media query của OS |
| **P7-2A-04** | Manual Context API selection & multi-tab storage synchronization | **PASS** | Tab 1 đổi sang dark -> Tab 2 đồng bộ dark -> Tab 2 đổi sang light -> Tab 1 đồng bộ |
| **P7-2A-05** | Graceful fallback khi `localStorage` bị chặn (`SecurityError`) | **PASS** | Fallback an toàn về OS preference, không có unhandled error |
| **P7-2A-06** | Phân giải xung đột Cookie vs `localStorage` (Cookie ưu tiên tuyệt đối) | **PASS** | Subtest A: Cookie `system` thắng localStorage `dark`<br>Subtest B: Cookie `dark` thắng localStorage `light` |
| **P7-2A-07** | CSP Verification với strict header nonce equality và zero violations | **PASS** | Script nonce khớp 100% với header nonce; `cspViolations: 0` |
| **P7-2A-08** | Real VabLogo stencil mask, 8 V-Line icons mounting, computed contrast | **PASS** | Logo SVG có stencil mask; 8 icons SVG hợp lệ; Contrast WCAG AA >= 4.5:1 đạt trên cả Light và Dark |

- **Tổng kết Harness**:
  - **Verdict**: `PASS` (8/8 tests pass).
  - **Unhandled Page Errors**: `0`.
  - **Console Errors**: `0`.
  - **CSP Violations**: `0`.
  - **Teardown Success**: `true`.
  - **Port 13002 Free After**: `true`.
  - **Duration**: `30,788 ms` (30.8 giây).
  - **Raw CLI Exit Code**: `0`.

---

### 3.2. Kiểm chứng Unit Tests & Probe Suites

1. **Unit tests dự án** (`npx vitest run src/components/theme-provider.test.tsx src/components/brand/vab-logo.test.tsx`):
   - **13/13 tests PASS** (ThemeProvider: 8 tests bao gồm kịch bản SSR+hydrate parity; VabLogo: 5 tests).
   - Exit code: `0`.
2. **Codex Review 01 Test Suite** (`node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-01/vitest.config.mts`):
   - **21/21 tests PASS** across 3 test files (bao gồm 8 reviewer probe tests kiểm tra hợp đồng preference và các nhánh lỗi teardown).
   - Exit code: `0`.
3. **Codex Review 02 Probe Suite**:
   - Probe Hydration: Đạt 100% không có recovery error (`recoveries = []`).
   - Probe Stuck Browser: Đạt `SETTLED` trong 2 ms watchdog.
   - Probe Stuck Log: Đạt `SETTLED` trong 2 ms watchdog.
   - Probe Deadline Timer: Đạt `activeTimersMs = []` (0 timer bị leak).
4. **Targeted ESLint**:
   - Lệnh: `npx eslint src/components/theme-provider.tsx src/components/theme-script.ts src/components/brand/vab-logo.tsx src/components/icons/v-line-icons.tsx 'src/app/(test)/phase7-fixture/page.tsx' 'src/app/(test)/phase7-fixture/fixture-client.tsx' src/components/theme-provider.test.tsx`
   - Kết quả: **0 errors, 0 warnings**, exit code: `0`.
5. **TypeScript Typecheck**:
   - Lệnh: `npx tsc --noEmit`
   - Kết quả: **0 errors**, exit code: `0`.

---

## 4. Thư mục bằng chứng (Evidence Directory)

Thư mục bằng chứng mới được tạo tự động:
`docs/reviews/evidence/phase7-package02a-2026-10-30T17-25-07-653Z/`

Bao gồm các tệp tin và mã băm SHA-256:

| Tên tệp tin | SHA-256 Checksum | Mô tả nội dung |
| :--- | :--- | :--- |
| `01-first-visit-os-light.png` | `C60C81AC047DBF39EC8AA3837F917FAB9534F4F34C6409449F6A3E62184AA4CC` | Ảnh chụp màn hình Test 1: OS Light, Pre-paint & Nonce |
| `02-first-visit-os-dark.png` | `848FF3CCE3BA155915AF157522B9608CB3FC89D4D634B121C60C45558784F2C4` | Ảnh chụp màn hình Test 2: OS Dark, Pre-paint & Nonce |
| `03-live-os-theme-change.png` | `3A77D06B7FF6DED12826424DFF71E4A1BA56E47C89FD85F194F9AC5CFF776989` | Ảnh chụp màn hình Test 3: Chuyển đổi theme động theo OS |
| `04-manual-theme-multitab-sync.png` | `ACC15FB66FDA89FEE036B2B1E53E5B75A9E158E691047C3DB0BDA61AF33819CE` | Ảnh chụp màn hình Test 4: Đồng bộ đa tab qua Context |
| `05-storage-blocked-fallback.png` | `D58A5147F0D7125D24AC757FB71D17142BC691549E51BD6CCDB41BEE58EF6F5D` | Ảnh chụp màn hình Test 5: Fallback an toàn khi storage bị chặn |
| `06-cookie-conflict-precedence.png` | `DF8EC12BE2E2C7F951CC9B761815789E48CE79F279994E958298087E29AA95B5` | Ảnh chụp màn hình Test 6: Phân giải xung đột Cookie vs Storage |
| `07-csp-verification.png` | `C60C81AC047DBF39EC8AA3837F917FAB9534F4F34C6409449F6A3E62184AA4CC` | Ảnh chụp màn hình Test 7: Kiểm chứng CSP & Nonce equality |
| `08-brand-components-contrast.png` | `FE8EA798080679D41ECECC31FFE8E47ED27A23E2155758F2ED9D22FA34A3149A` | Ảnh chụp màn hình Test 8: VabLogo, 8 Icons & Độ tương phản |
| `manifest.json` | `FAEB472973E318CA12073F27A6271784727A2EF399C7AD024555161183314593` | Manifest kết quả bài kiểm, cấu hình và thời gian chạy |
| `server.log` | `B276D7A801E794738CFABF8B8B5E80D81C7FE577220350559405A24D4B72F61E` | Toàn bộ log server Next.js trong suốt quá trình chạy |
| `SHA256SUMS.json` | Tự lưu trữ trong thư mục bằng chứng | Bảng đối chiếu mã băm SHA-256 của các tệp tin |

---

## 5. Bảng kê mã băm SHA-256 các tệp mã nguồn và tài liệu liên quan

### 5.1. Tệp mã nguồn và kiểm chứng của Gói 2A

| Đường dẫn tệp | SHA-256 Checksum | Ghi chú |
| :--- | :--- | :--- |
| `src/app/globals.css` | `B94E15B2562654336D2841995E9C4C56CF8A4311B99BA58A1EA39DDBD98A58DC` | Design tokens Light/Dark chuẩn VietABank |
| `src/app/layout.tsx` | `D99419F079933EDA67CF8FECC7C64F1B67EF27EC62B999F383637F60399F9A0C` | Root layout tích hợp ThemeProvider & inline script |
| `src/components/theme-provider.tsx` | `AE201C975BC9E96F0EA9382C62F875A279768AE18EBF30560F83C1D7DA4C8251` | Provider chuẩn SSR/hydrate parity, không mismatch |
| `src/components/theme-script.ts` | `6AE9D6E28DE89596D12BF6603EE0BF3E09845D4E895B2081BE4D7F5746A9CBE4` | Script trước paint, xuất bootstrap metrics |
| `src/components/brand/vab-logo.tsx` | `EEC7AB636B78E321937B61339324071771F5AF4417B9AED507141740E4AF1DF4` | Logo SVG stencil mask VietABank |
| `src/components/icons/v-line-icons.tsx` | `B667E2055812614FA2341D24C38F4A6886730A7E2BA4807BC0F0324B4DCD3834` | 8 V-Line icons độc quyền theo bản mẫu |
| `src/app/(test)/phase7-fixture/page.tsx` | `6BCE82DF39DFA1CF1633D3763DE294EF058F53E9F380254AA56CC9DA844FF4CC` | Fixture server component (chặn trong production) |
| `src/app/(test)/phase7-fixture/fixture-client.tsx` | `18568935B801284750E78EA3E49C9B019F159B20A1F1DAB9D08BDD0C890CD6E0` | Fixture client component gọi real context |
| `src/components/theme-provider.test.tsx` | `E8FBF3F54E97812B124DE7BACFC3DFAA27E7D9611B82E8A952328749250EABC5` | 8 unit tests kiểm chứng preference & hydration |
| `src/components/brand/vab-logo.test.tsx` | `4660E049B271F8B546AB2C77CD023FE41E4C98564BEC31552EF60EF295FB5E93` | 5 unit tests kiểm chứng logo SVG & rendering |
| `work/phase7/verify-package02a.mjs` | `920179DEDF9BA19DA904762F2DA058AA500E6ACC6DF4F5C5CACD23478BE1D85D` | Verification harness vòng 03, bounded lifecycle |

### 5.2. Tệp văn bản và báo cáo review tham chiếu

| Đường dẫn tệp | SHA-256 Checksum |
| :--- | :--- |
| `docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_02.md` | `45834A8826B6561F00A01B3DF3F4CE8816F2EE84CC2D2079F9C156E883802193` |
| `docs/reviews/PHASE7_PACKAGE02A_IMPLEMENTATION_REPORT_02.md` | `C98062A1342D97A8440763AF3757521B746EF4F99527BEC0056A8E92E0C828C8` |
| `docs/reviews/PHASE7_PACKAGE02A_IMPLEMENTATION_REPORT_01.md` | `11B5560B722CDB3BDAD3820CA2F9A9CAD2C7CA184FD41C17A81EA658E0D0D98E` |
| `docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV03.md` | `249E1D1D5200371CFB1FAB9473D19B19A22231E7DFDF26CDB923E399994A7A61` |
| `docs/reviews/PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md` | `44D9FF2A336E92333D0B2E1C900E88AD0C8B63797022369ED931784E5D98736E` |

---

## 6. Giới hạn còn lại và khuyến nghị tiếp theo

1. **Phạm vi hoàn tất**:
   Gói 2A đã hoàn thành 100% các tiêu chuẩn thiết kế và kỹ thuật nền tảng: tokens màu sắc VietABank, ThemeProvider không mismatch, script chống FOUC có nonce CSP, component VabLogo và 8 icon V-Line, cùng harness kiểm chứng có lifecycle an toàn tuyệt đối.
2. **Ranh giới chưa triển khai**:
   - Chưa triển khai Gói 2B (làm sạch `history-workspace.tsx` và `states.tsx`).
   - Chưa triển khai Gói 3 (giao diện đăng nhập mới theo bản mẫu centered/refined).
   - Chưa triển khai Gói 4–6 (giao diện chat, các màn admin, nghiệp vụ).
   - Không tuyên bố toàn bộ ứng dụng đã hỗ trợ Dark Mode hoàn chỉnh ở các trang chức năng.
3. **Đề xuất dừng**:
   Dừng công việc tại đây để Codex thực hiện review độc lập vòng 03. Không tự ý thực hiện các bước tiếp theo khi chưa có verdict và phê duyệt của người dùng.
