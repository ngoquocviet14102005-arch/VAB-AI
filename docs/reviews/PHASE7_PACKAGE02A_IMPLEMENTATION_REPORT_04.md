# Phase 7 Package 02A Implementation Report (Revision 04)

- **Mã nhiệm vụ**: `VAB-AI-P7-PACKAGE02A-FIX-REV04-37618`
- **Gói triển khai**: Phase 7 — Gói 2A (Design Tokens, ThemeProvider, Script trước paint, VabLogo Stencil, V-Line Icons, Minimal Verification Harness)
- **Ngày thực hiện**: 31/10/2026, Asia/Saigon
- **Tình trạng nghiệm thu đề xuất**: **PASS (Gói 2A hoàn tất; sẵn sàng cho Codex Review 04; không tự động triển khai Gói 2B)**

---

## 1. Mục tiêu và cơ sở pháp lý

Thực hiện giải quyết triệt để 3 nhóm finding kỹ thuật (`P7-2A-R03-01`, `P7-2A-R03-02`, `P7-2A-R03-03`) được nêu tại văn bản review độc lập [PHASE7_PACKAGE02A_CODEX_VERDICT_03.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_03.md) theo đúng thẩm quyền được phê duyệt tại [PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md).

Tuân thủ nghiêm ngặt các ranh giới:
- Phạm vi giới hạn riêng trong Gói 2A (không sửa layout login, chat, admin; không triển khai Gói 2B `history-workspace.tsx` / `states.tsx`).
- Sáu (6) frozen files của dự án được bảo toàn nguyên vẹn.
- Helper lifecycle R08 (`C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\work\phase6-live\run-all-e2e-shards-r08.mjs`) được tái sử dụng nguyên lý read-only như library; không sửa R08 và không gọi main R08.
- Toàn bộ hồ sơ review và bằng chứng lịch sử từ Vòng 01 đến Vòng 03 được bảo toàn nguyên trạng, không bị ghi đè.

---

## 2. Chi tiết xử lý các Finding từ Codex Verdict 03

### 2.1. P7-2A-R03-01 (P1) — Failure propagation, Log flush & Late resource cancellation join

- **Nguyên nhân gốc**:
  1. Trong harness cũ, khi `serverLogStream.end()` bị timeout hoặc ném lỗi ngoại lệ (ví dụ `EIO`), khối lệnh bắt lỗi catch rồi resolve dẫn đến `teardownSuccess` vẫn ghi nhận đạt và manifest vẫn xuất PASS. Tệp `server.log` vẫn được tính mã băm khi chưa chứng minh log hoàn tất sạch sẽ.
  2. Mảng `safeConsoleErrors` được đếm trong manifest nhưng không tham gia vào biểu thức phán quyết `allPassed`. Khi có lỗi hydration console.error, harness vẫn xuất kết quả PASS sai thực tế.
  3. Khi deadline timer quá hạn, `Promise.race` giải quyết ngay và tiến hành teardown trong khi `runSuite()` vẫn có tác vụ bất đồng bộ đang pending (ví dụ `chromium.launch()`). Browser được tạo muộn bị mồ côi (orphan) sau khi main wrapper đã hoàn tất.

- **Giải pháp triển khai**:
  1. **Log Flush Failure Detection & Strict Teardown**:
     - Bọc việc kết thúc `serverLogStream` bằng cờ trạng thái `logFlushedCleanly` và ghi nhận `logFlushError`.
     - Nếu `serverLogStream.end()` ném lỗi ngoại lệ hoặc không hoàn thành trong `TEARDOWN_TIMEOUT_MS`, `logFlushedCleanly` được đặt thành `false`.
     - Biểu thức `teardownSuccess = browserClosedCleanly && serverExitedCleanly && logFlushedCleanly` bắt buộc cả 3 điều kiện phải thành công.
     - Tệp `server.log` chỉ được tính mã băm SHA-256 vào `SHA256SUMS.json` khi `logFlushedCleanly === true`.
  2. **Console Error Propagation**:
     - Đưa kiểm tra `hasNoUnhandledConsoleErrors = (safeConsoleErrors.length === 0)` trực tiếp vào điều kiện `allPassed`.
     - Bất kỳ lỗi console.error không mong muốn nào (ngoại trừ favicon.ico) xuất hiện đều làm cho manifest nhận `verdict = "FAIL"` và tiến trình kết thúc với `process.exit(1)`.
  3. **Cancellation Join & Thu gom tài nguyên đến muộn**:
     - Khi `deadlinePromise` bị từ chối do quá hạn deadline, khối `catch` gọi `abortController.abort()` và ngay lập tức thực hiện `await suitePromise.catch(() => {})` để join và chờ toàn bộ tác vụ in-flight của suite kết thúc/hủy.
     - Đảm bảo biến `browser` sau khi được khởi tạo muộn sẽ được khối `finally` phát hiện và đóng ngay lập tức thông qua `await browser.close()`.
     - Thứ tự thực thi bảo đảm: `launch-start` -> `launch-finished` -> `browser-closed` -> `process-exit-1` -> `main-settled` (sự kiện `browser-closed` luôn xảy ra trước khi `main()` hoàn tất).

- **Kiểm chứng độc lập**:
  - Probe `stuck-log`: Nhận `verdict: "FAIL"` (PASS).
  - Probe `throwing-log` (lỗi EIO): Nhận `verdict: "FAIL"` (PASS).
  - Probe `console-error`: Nhận `verdict: "FAIL"` (PASS).
  - Probe `late-browser-launch`: Ghi nhận `closed: 1` và `events.indexOf("main-settled") > events.indexOf("browser-closed")` (PASS).

---

### 2.2. P7-2A-R03-02 (P2) — ThemeProvider: Khôi phục preference storage-only sau hydrate không làm mất trạng thái

- **Nguyên nhân gốc**:
  Trong lần sửa trước, để bảo đảm markup parity tuyệt đối giữa server và client trong lần hydrate đầu tiên, state `theme` được khởi tạo từ `initialTheme`. Tuy nhiên, khi inline script trước paint phát hiện preference `localStorage = "dark"` (trong khi cookie chưa có), script đã ghi cookie `vab_theme=dark`. Khi component mount, effect kiểm tra điều kiện `!c` bị sai vì `c` lúc này đã tồn tại, dẫn đến việc bỏ qua việc cập nhật state từ storage, và effect tiếp theo đã áp dụng lại giá trị mặc định của SSR lên DOM, đảo ngược kết quả bootstrap.

- **Giải pháp triển khai**:
  1. **Tách biệt Snapshot SSR và Client Preference Reconciliation**:
     - State `theme` trong `ThemeProvider` vẫn khởi tạo đồng bộ strictly từ `initialTheme` để đảm bảo 100% khớp server markup trong pass hydrate đầu tiên, ngăn chặn hoàn toàn lỗi hydration mismatch.
     - Sau khi hydrate, effect kiểm tra preference hiệu lực của client:
       `const c = getClientCookieTheme();`
       `const l = getClientStorageTheme();`
       `const effective = c || l;`
     - Nếu `effective && effective !== initialTheme`, thực hiện `startTransition(() => { setThemeState(effective); })`. Logic này chọn đúng preference hợp lệ kể cả khi cookie do bootstrap vừa thiết lập.
  2. **Chống lật DOM (Zero DOM Flicker Guard)**:
     - Thêm cờ `isFirstMount = useRef(true)` trong effect cập nhật DOM.
     - Nếu ở lần mount đầu tiên mà `effective !== theme` (client preference khác với SSR theme), effect sẽ bỏ qua việc gọi `applyThemeToDOM` với giá trị cũ, bởi vì inline script trước paint đã đưa DOM về đúng theme của client từ trước khi render.
     - Khi transition hoàn tất, re-render cập nhật context sang `dark:dark` và effect áp dụng DOM đồng bộ mà không bao giờ bị lật về `light`.
  3. **Bảo toàn quy tắc ưu tiên**:
     - Cookie `system` vẫn ưu tiên tuyệt đối so với `localStorage` dark (vì `c = "system"` nên `effective = "system"`, bằng với `initialTheme`, không bị chuyển nhầm sang dark).
     - Khi cookie bị chặn hoặc throw SecurityError, fallback về `localStorage` hoạt động an toàn.

- **Kiểm chứng độc lập**:
  - Unit test mô phỏng kịch bản của Codex R03 (`renderToString` + `hydrateRoot` trong jsdom với `localStorage = "dark"` và inline script):
    * Markup server: `<p>system:light</p>`.
    * Client text sau hydrate: `"dark:dark"`.
    * DOM `data-theme`: `"dark"`.
    * Recoveries: `[]` (0 lỗi hydration).
    * `localStorage` và `cookie`: Giữ nguyên `"dark"`.
  - Toàn bộ 8 unit tests trong `src/components/theme-provider.test.tsx` đạt PASS 100%.

---

### 2.3. P7-2A-R03-03 (P2) — Tách bạch và đo đạc chính xác các mốc Bootstrap, DCL, First Paint & Hydration Settled

- **Nguyên nhân gốc**:
  Trước đây, listener trong test chỉ lắng nghe sự kiện `DOMContentLoaded` và gán nhãn đây là "first paint", đồng thời chưa assert cụ thể các giá trị màu và marker tại từng mốc thời gian độc lập.

- **Giải pháp triển khai**:
  Harness tại Test 1 (Light) và Test 2 (Dark) đã phân định rõ ràng thành **4 mốc thời gian độc lập**:
  1. **Mốc 1 — Bootstrap Execution**:
     - Do inline script trong `<head>` thực thi đồng bộ trước khi bất kỳ thẻ body nào được parse.
     - Xuất đối tượng bootstrap: `window.__vabPrePaint = { dataTheme, isDark, colorScheme, t }`.
     - Xác nhận: Test 1 có `dataTheme: "light"`, `isDark: false`; Test 2 có `dataTheme: "dark"`, `isDark: true`.
  2. **Mốc 2 — DOM at DOMContentLoaded (DCL)**:
     - Ghi nhận trạng thái DOM tại sự kiện `DOMContentLoaded`: `window.__milestones.dcl`.
     - Xác nhận thuộc tính `data-theme`, class `dark`, và computed styles:
       * Test 1 (Light): `bg = "#f2f6fc"`, `ink = "#142b4d"`, `hasDarkClass = false`.
       * Test 2 (Dark): `bg = "#0b1423"`, `ink = "#e7eef8"`, `hasDarkClass = true`.
  3. **Mốc 3 — Paint Timing & Rendered Frame at Paint**:
     - Thu thập qua `performance.getEntriesByType("paint")` lấy mốc `first-paint` và `first-contentful-paint`.
     - Đăng ký `requestAnimationFrame` trước khi render khung hình hiển thị đầu tiên (`window.__milestones.frameAtPaint`) để đo style và theme thực tế tại thời điểm paint.
     - Xác nhận: Cả `first-paint` entry và snapshot frame đều khớp chính xác với theme chỉ định.
  4. **Mốc 4 — Hydration Settled**:
     - Đo đạc sau khi mạng ổn định (`networkidle`) và toàn bộ component React đã hydrate hoàn tất.
     - Xác nhận: Context value, DOM attributes và computed style hoàn toàn nhất quán với 3 mốc trước đó, chứng minh không có hiện tượng flash hay đảo màu ở bất kỳ thời điểm nào.
  5. **Đính chính Claim**:
     - Báo cáo và manifest không gọi DOMContentLoaded là first paint.
     - Các mốc được phân loại minh bạch: Bootstrap -> DCL -> Paint Frame & Timing -> Hydration Settled.

---

## 3. Tổng hợp kết quả kiểm chứng thực tế

### 3.1. Browser Verification Harness (`work/phase7/verify-package02a.mjs`)

Thực thi trên cổng độc lập `127.0.0.1:13002` trong môi trường Pure No-DB (`DATABASE_URL=""`), `CSP_ENFORCE="true"`, `ENABLE_PHASE7_FIXTURE="true"`:

| Mã test | Tên bài kiểm | Kết quả | Chi tiết ghi nhận |
| :--- | :--- | :---: | :--- |
| **P7-2A-01** | First visit OS Light: 4 mốc thời gian độc lập & CSP nonce match | **PASS** | `Bootstrap=true`, `DCL=true` (`#f2f6fc`), `Paint=true` (`first-paint` at 10652ms), `Hydration=true`, `Nonce=true` |
| **P7-2A-02** | First visit OS Dark: 4 mốc thời gian độc lập & CSP nonce match | **PASS** | `Bootstrap=true`, `DCL=true` (`#0b1423`), `Paint=true` (`first-paint` at 7056ms), `Hydration=true`, `Nonce=true` |
| **P7-2A-03** | Live OS system theme change reactivity (`system` mode qua matchMedia) | **PASS** | Phản ứng tức thì khi media query thay đổi giữa Dark và Light |
| **P7-2A-04** | Manual Context API selection & multi-tab storage synchronization | **PASS** | Chuyển đổi thủ công đồng bộ xuyên suốt qua các tab và lưu trữ |
| **P7-2A-05** | Graceful fallback khi `localStorage` bị chặn (SecurityError) | **PASS** | Fallback an toàn về OS preference, không có unhandled error |
| **P7-2A-06** | Phân giải xung đột Cookie vs `localStorage` (Cookie ưu tiên tuyệt đối) | **PASS** | Cookie `system` thắng storage `dark`; Cookie `dark` thắng storage `light` |
| **P7-2A-07** | CSP Verification với strict header nonce equality và 0 violations | **PASS** | Header nonce khớp 100% với script nonce; `cspViolations: 0` |
| **P7-2A-08** | Real VabLogo stencil mask, 8 V-Line icons mounting & WCAG AA contrast | **PASS** | Logo SVG mask hợp lệ; 8 icons SVG hợp lệ; Contrast ratio >= 4.5:1 đạt trên cả nền sáng và tối |

- **Chỉ số vận hành Harness**:
  - **Verdict**: `PASS` (8/8 tests pass).
  - **Unhandled Page Errors**: `0`.
  - **Console Errors**: `0`.
  - **CSP Violations**: `0`.
  - **Teardown Success**: `true` (`browserClosedCleanly: true`, `serverExitedCleanly: true`, `logFlushedCleanly: true`).
  - **Port 13002 Free After**: `true`.
  - **Raw CLI Duration**: **61.6 giây**.
  - **Raw CLI Exit Code**: **0**.

---

### 3.2. Kiểm chứng Unit Tests & Probe Suites

1. **Unit tests dự án** (`src/components/theme-provider.test.tsx`, `src/components/brand/vab-logo.test.tsx`):
   - **13/13 tests PASS** (ThemeProvider: 8 tests; VabLogo: 5 tests).
   - Exit code: `0`.
2. **Codex Review 01 Test Suite** (`work/phase7/codex-review-package02a-01/vitest.config.mts`):
   - **21/21 tests PASS** across 3 test files.
   - Exit code: `0`.
3. **Codex Review 03 Probe Suite**:
   - Probe `storage-only-hydration`: **PASS** (`text: "dark:dark"`, `dataTheme: "dark"`, `recoveries: []`).
   - Probe `stuck-log`: **PASS** (`verdict: "FAIL"`).
   - Probe `throwing-log`: **PASS** (`verdict: "FAIL"`).
   - Probe `console-error`: **PASS** (`verdict: "FAIL"`).
   - Probe `late-browser-launch`: **PASS** (`closed: 1`, `main-settled` sau `browser-closed`).
4. **Targeted ESLint**:
   - Lệnh: `npx eslint src/components/theme-provider.tsx src/components/theme-script.ts src/components/brand/vab-logo.tsx src/components/icons/v-line-icons.tsx 'src/app/(test)/phase7-fixture/page.tsx' 'src/app/(test)/phase7-fixture/fixture-client.tsx' src/components/theme-provider.test.tsx`
   - Kết quả: **0 errors, 0 warnings**, exit code: `0`.
5. **TypeScript Typecheck**:
   - Lệnh: `npx tsc --noEmit`
   - Kết quả: **0 errors**, exit code: `0`.

---

## 4. Thư mục bằng chứng (Evidence Directory)

Thư mục bằng chứng mới được tạo tự động:
`docs/reviews/evidence/phase7-package02a-2026-10-31T01-04-12-220Z/`

Bao gồm các tệp tin và mã băm SHA-256:

| Tên tệp tin | SHA-256 Checksum | Mô tả nội dung |
| :--- | :--- | :--- |
| `01-first-visit-os-light.png` | `1B542B567748CD932022E1677F0CC8FE2715C7347A970EDCDFCF96C410615CBA` | Ảnh chụp Test 1: OS Light, 4 mốc thời gian & CSP Nonce |
| `02-first-visit-os-dark.png` | `848FF3CCE3BA155915AF157522B9608CB3FC89D4D634B121C60C45558784F2C4` | Ảnh chụp Test 2: OS Dark, 4 mốc thời gian & CSP Nonce |
| `03-live-os-theme-change.png` | `3A77D06B7FF6DED12826424DFF71E4A1BA56E47C89FD85F194F9AC5CFF776989` | Ảnh chụp Test 3: Chuyển đổi theme theo matchMedia |
| `04-manual-theme-multitab-sync.png` | `ACC15FB66FDA89FEE036B2B1E53E5B75A9E158E691047C3DB0BDA61AF33819CE` | Ảnh chụp Test 4: Đồng bộ đa tab thủ công |
| `05-storage-blocked-fallback.png` | `D58A5147F0D7125D24AC757FB71D17142BC691549E51BD6CCDB41BEE58EF6F5D` | Ảnh chụp Test 5: Fallback an toàn khi storage bị chặn |
| `06-cookie-conflict-precedence.png` | `DF8EC12BE2E2C7F951CC9B761815789E48CE79F279994E958298087E29AA95B5` | Ảnh chụp Test 6: Phân giải xung đột Cookie vs Storage |
| `07-csp-verification.png` | `C60C81AC047DBF39EC8AA3837F917FAB9534F4F34C6409449F6A3E62184AA4CC` | Ảnh chụp Test 7: Kiểm chứng strict CSP Nonce |
| `08-brand-components-contrast.png` | `FE8EA798080679D41ECECC31FFE8E47ED27A23E2155758F2ED9D22FA34A3149A` | Ảnh chụp Test 8: VabLogo, 8 Icons & Độ tương phản WCAG AA |
| `manifest.json` | `784BF5263158B91A8E3ACDF199EA88EABAAF441F47FAF92E358E48179E3C45AE` | Manifest ghi nhận 4 mốc thời gian, cấu hình và kết quả |
| `server.log` | `FF9A64A65CE65D16DE887A34568B0A333EE0885D7A1ED5A24ADB52125B4CC8B3` | Log server Next.js flush hoàn tất sạch sẽ |
| `SHA256SUMS.json` | Tự lưu trữ trong thư mục bằng chứng | Bảng đối chiếu mã băm SHA-256 nội bộ thư mục bằng chứng |

---

## 5. Bảng kê mã băm SHA-256 các tệp mã nguồn và tài liệu liên quan

### 5.1. Tệp mã nguồn và kiểm chứng của Gói 2A

| Đường dẫn tệp | SHA-256 Checksum | Ghi chú |
| :--- | :--- | :--- |
| `src/app/globals.css` | `B94E15B2562654336D2841995E9C4C56CF8A4311B99BA58A1EA39DDBD98A58DC` | Design tokens Light/Dark chuẩn VietABank |
| `src/app/layout.tsx` | `D99419F079933EDA67CF8FECC7C64F1B67EF27EC62B999F383637F60399F9A0C` | Root layout tích hợp ThemeProvider & inline script |
| `src/components/theme-provider.tsx` | `3A51B48724A5FE0822C0CBAB43AABBA605F8AAA63006B8046252A9175BDB3CB4` | ThemeProvider chuẩn SSR/hydrate parity & zero DOM flicker |
| `src/components/theme-script.ts` | `6AE9D6E28DE89596D12BF6603EE0BF3E09845D4E895B2081BE4D7F5746A9CBE4` | Script trước paint, xuất bootstrap metrics |
| `src/components/brand/vab-logo.tsx` | `EEC7AB636B78E321937B61339324071771F5AF4417B9AED507141740E4AF1DF4` | Logo SVG stencil mask VietABank |
| `src/components/icons/v-line-icons.tsx` | `B667E2055812614FA2341D24C38F4A6886730A7E2BA4807BC0F0324B4DCD3834` | 8 V-Line icons độc quyền theo bản mẫu |
| `src/app/(test)/phase7-fixture/page.tsx` | `6BCE82DF39DFA1CF1633D3763DE294EF058F53E9F380254AA56CC9DA844FF4CC` | Fixture server component (chặn trong production) |
| `src/app/(test)/phase7-fixture/fixture-client.tsx` | `18568935B801284750E78EA3E49C9B019F159B20A1F1DAB9D08BDD0C890CD6E0` | Fixture client component gọi real context |
| `src/components/theme-provider.test.tsx` | `E16E7141AA16793A8F56EC7D4752E9DF708AD799BA044AC9B880ECDCBCCEE74B` | 8 unit tests kiểm chứng preference & hydration parity |
| `src/components/brand/vab-logo.test.tsx` | `4660E049B271F8B546AB2C77CD023FE41E4C98564BEC31552EF60EF295FB5E93` | 5 unit tests kiểm chứng logo SVG & rendering |
| `work/phase7/verify-package02a.mjs` | `6B26ADCBFC99CC9A3CA9E214F776A12330C43F0258D17787459C79163FCEB4C4` | Verification harness vòng 04: failure propagation & join |

### 5.2. Tệp văn bản và báo cáo review tham chiếu

| Đường dẫn tệp | SHA-256 Checksum |
| :--- | :--- |
| `docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_03.md` | `6BBED2509B5D794FF4ABC86587792A9CED0AB5C8831627F003F93A0945D2A25C` |
| `docs/reviews/PHASE7_PACKAGE02A_IMPLEMENTATION_REPORT_03.md` | `D0616B10572B7EBAC34E99F233A4ACD22BD192FD832A2D4763AE7DE16338DE01` |
| `docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_02.md` | `45834A8826B6561F00A01B3DF3F4CE8816F2EE84CC2D2079F9C156E883802193` |
| `docs/reviews/PHASE7_PACKAGE02A_IMPLEMENTATION_REPORT_02.md` | `C98062A1342D97A8440763AF3757521B746EF4F99527BEC0056A8E92E0C828C8` |
| `docs/reviews/PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md` | `44D9FF2A336E92333D0B2E1C900E88AD0C8B63797022369ED931784E5D98736E` |
| `docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV03.md` | `249E1D1D5200371CFB1FAB9473D19B19A22231E7DFDF26CDB923E399994A7A61` |

---

## 6. Giới hạn còn lại và dừng chờ Codex Review

1. **Phạm vi hoàn tất**:
   Gói 2A đã được kiện toàn đầy đủ: tokens nhận diện VietABank, ThemeProvider không mismatch và khôi phục đúng preference sau hydrate, script inline có CSP nonce, component VabLogo và 8 icon V-Line, cùng verification harness có khả năng lan truyền lỗi nghiêm ngặt, hủy/join tài nguyên muộn an toàn và đo đạc phân định 4 mốc thời gian rõ ràng.
2. **Ranh giới chưa triển khai**:
   - Chưa triển khai Gói 2B (làm sạch `history-workspace.tsx` và `states.tsx`).
   - Chưa triển khai Gói 3 (giao diện đăng nhập mới).
   - Chưa triển khai Gói 4–6 (giao diện chat, các màn admin, nghiệp vụ).
   - Không tuyên bố toàn bộ ứng dụng đã hỗ trợ Dark Mode hoàn chỉnh ở các trang chức năng.
3. **Đề xuất dừng**:
   Dừng công việc tại đây để Codex thực hiện review độc lập vòng 04. Không tự ý thực hiện các bước tiếp theo khi chưa có verdict và phê duyệt của người dùng.
