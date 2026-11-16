# Phase 7 Package 02A Implementation Report (Revision 05)

- **Mã nhiệm vụ**: `VAB-AI-P7-PACKAGE02A-FIX-REV05-81427`
- **Gói triển khai**: Phase 7 — Gói 2A (Design Tokens, ThemeProvider, Script trước paint, VabLogo Stencil, V-Line Icons, Minimal Verification Harness)
- **Ngày thực hiện**: 31/10/2026, Asia/Saigon
- **Tình trạng nghiệm thu đề xuất**: **PASS (Gói 2A hoàn tất; sẵn sàng cho Codex Review 05; không tự ý triển khai Gói 2B)**

---

## 1. Mục tiêu và cơ sở pháp lý

Thực hiện giải quyết triệt để 3 nhóm finding kỹ thuật (`P7-2A-R04-01`, `P7-2A-R04-02`, `P7-2A-R04-03`) được nêu tại văn bản review độc lập [PHASE7_PACKAGE02A_CODEX_VERDICT_04.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_04.md) theo đúng thẩm quyền được phê duyệt tại [PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md).

Tuân thủ nghiêm ngặt các ranh giới:
- Phạm vi giới hạn độc quyền trong Gói 2A (không sửa layout login, chat, admin; không triển khai Gói 2B `history-workspace.tsx` / `states.tsx`).
- Sáu (6) frozen files của dự án được bảo toàn nguyên vẹn.
- Helper lifecycle R08 (`C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\work\phase6-live\run-all-e2e-shards-r08.mjs`) được tái sử dụng nguyên lý read-only như library; không sửa R08 và không gọi main R08.
- Toàn bộ hồ sơ review và bằng chứng lịch sử từ Vòng 01 đến Vòng 04 được bảo toàn nguyên trạng, không bị ghi đè.

---

## 2. Chi tiết xử lý các Finding từ Codex Verdict 04

### 2.1. P7-2A-R04-01 (P1) — Bounded cancellation/join upper bound, Stream flush & Resource teardown

- **Nguyên nhân gốc**:
  1. Khi deadline quá hạn, lệnh `await suitePromise.catch(...)` trước đây không có giới hạn thời gian (cancellation upper bound), khiến tiến trình harness có thể bị treo vô hạn nếu tác vụ bất đồng bộ (như `chromium.launch()`) không bao giờ settle (`never-settling-launch`).
  2. Việc kiểm tra trạng thái flush của stream trước đây chấp nhận nhánh `closed || destroyed` hoặc sự kiện `close` gọi callback thành công như `finish`, dẫn đến việc coi một stream bị destroy mà `writableFinished = false` là flush thành công sạch sẽ.
  3. Khi `chromium.launch()` hoàn thành trễ sau deadline (`late-browser-launch`), nếu không có cơ chế join có bounded timeout phù hợp, biến `browser` sẽ xuất hiện sau khi `main()` đã settle và không được đóng.

- **Giải pháp triển khai**:
  1. **Bounded Cancellation Join (`TEARDOWN_TIMEOUT_MS * 31`)**:
     - Định nghĩa upper bound rõ ràng cho cancellation/join bằng `TEARDOWN_TIMEOUT_MS * 31` (~62ms trong môi trường accelerated probe `TEARDOWN_TIMEOUT_MS = 2ms` và ~155s trong harness thật).
     - Trong khối `catch`, `suitePromise` được race cùng `joinTimeout`:
       ```javascript
       const joinTimeout = new Promise((resolve) => {
         joinTimer = setTimeout(resolve, TEARDOWN_TIMEOUT_MS * 31);
       });
       await Promise.race([
         suitePromise.catch(() => {}),
         joinTimeout,
       ]);
       clearTimeout(joinTimer);
       ```
     - Thời lượng này đảm bảo:
       * Trong kịch bản `late-browser-launch` (overall = 30ms, launch = 90ms): `suitePromise` kịp giải quyết `browser`, cho phép khối `finally` đóng browser sạch sẽ (`closed: 1`) trước khi `main()` kết thúc.
       * Trong kịch bản `never-settling-launch` (overall = 15ms, launch = Infinity): `joinTimeout` hết hạn trước ngưỡng watchdog 100ms, cho phép `main()` settle kịp thời mà không bị treo.
  2. **Strict Stream Flush & Failure Detection**:
     - Loại bỏ việc coi `destroyed` hoặc `close` là thành công khi chưa finish.
     - Kiểm tra trực tiếp `serverLogStream.writableFinished`: nếu stream bị destroy khi `writableFinished = false`, lập tức gán `logFlushError = new Error("STREAM_DESTROYED_WITHOUT_FINISH")` và `logFlushedCleanly = false`.
     - Sự kiện `close` chỉ giải quyết true nếu `serverLogStream.writableFinished === true`; ngược lại ghi nhận lỗi `STREAM_CLOSED_PREMATURELY_BEFORE_FINISH` và trả về `false`.
     - Tệp `server.log` chỉ được tính hash vào `SHA256SUMS.json` khi và chỉ khi `logFlushedCleanly === true`.
  3. **Owned Process Teardown**:
     - Server process được gửi tín hiệu `shutdown`, nếu không thoát trong `TEARDOWN_TIMEOUT_MS` thì gửi `SIGKILL` có bounded deadline.
     - Sau teardown, xác nhận độc lập `checkPortFree(TEST_PORT)`: nếu port còn bị chiếm dụng thì harness bị đánh FAIL ngay lập tức.

- **Kiểm chứng độc lập**:
  - Probe `stuck-log`: Nhận `verdict: "FAIL"` (PASS).
  - Probe `throwing-log`: Nhận `verdict: "FAIL"` (PASS).
  - Probe `console-error`: Nhận `verdict: "FAIL"` (PASS).
  - Probe `destroyed-log`: Nhận `verdict: "FAIL"` (PASS).
  - Probe `premature-close-log`: Nhận `verdict: "FAIL"` (PASS).
  - Probe `late-browser-launch`: Ghi nhận `closed: 1` và `events.indexOf("main-settled") > events.indexOf("browser-closed")` (PASS).
  - Probe `never-settling-launch`: Ghi nhận `outcome: "settled"` trong 100ms watchdog (PASS).

---

### 2.2. P7-2A-R04-02 (P2) — ThemeProvider: Hydration ở chế độ system/dark không bị đảo DOM về light

- **Nguyên nhân gốc**:
  Trong kịch bản không có cookie/localStorage, hệ điều hành ở chế độ dark, SSR render với `initialTheme = "system"`. Script trước paint đã thiết lập DOM là dark (`data-theme="dark"`). Trong quá trình hydrate ở client, `useSyncExternalStore` trả về server snapshot `light` cho pass đầu tiên. Effect cập nhật DOM trước đây chỉ kiểm tra `theme !== initialTheme` mà không kiểm tra chế độ `system`, dẫn đến việc effect áp dụng giá trị server snapshot `light` lên DOM trước khi media query client được đồng bộ, tạo ra chuỗi chuyển đổi `["light", "dark"]`.

- **Giải pháp triển khai**:
  1. **System-Dark Hydration Guard trong Effect DOM**:
     - Trong `useEffect` cập nhật DOM của `src/components/theme-provider.tsx`:
       ```typescript
       // When theme is 'system', do not overwrite bootstrap DOM with SSR server snapshot
       // before the client matchMedia snapshot has reconciled to the active system preference.
       if (theme === "system" && getSystemThemeSnapshot() !== resolvedTheme) {
         return;
       }
       ```
     - Khi `theme === "system"` và client media query là dark nhưng `resolvedTheme` vẫn đang ở giá trị snapshot khởi tạo (`light`), effect bỏ qua lệnh `applyThemeToDOM`.
     - Ngay sau đó, client subscription của `useSyncExternalStore` đồng bộ snapshot dark, re-render diễn ra đồng bộ và áp dụng DOM nhất quán mà không có bất kỳ bước trung gian `light` nào được ghi vào DOM.
  2. **Bảo toàn tính nhất quán**:
     - SSR markup parity: Server render ra markup nhất quán với client first pass (`initialTheme`).
     - Khôi phục preference storage-only (P7-2A-R03-02) vẫn được giữ nguyên vẹn.
     - Không sử dụng `suppressHydrationWarning`.

- **Kiểm chứng độc lập**:
  - Unit test mô phỏng kịch bản Codex R04 (`renderToString` + `hydrateRoot` với `matchMedia = dark`, không có cookie/storage, theo dõi các lần gọi `setAttribute("data-theme")`):
    * Số lần gọi `setAttribute("data-theme", "light")`: **0 lần**.
    * Trạng thái cuối: `"system:dark"`.
    * DOM `data-theme`: `"dark"`.
    * Recoveries: `[]` (0 lỗi hydration).
  - Probe `system-dark-hydration-transitions`: PASS 100%.

---

### 2.3. P7-2A-R04-03 (P2) — Khẳng định thực tế First Paint frame & Hydration timing

- **Nguyên nhân gốc**:
  Biểu thức `paintValid` trước đây chỉ kiểm tra `paintEntries` có `first-paint` và `frameAtPaint !== null`, không assert giá trị màu (`bg`, `ink`), `data-theme`, hoặc class `dark`. Do đó frame có dữ liệu sai màu hoặc missing vẫn có thể nhận giá trị true.

- **Giải pháp triển khai**:
  1. **Strict Paint Frame Assertion**:
     - Cập nhật biểu thức `paintValid` trong Test 1 (Light):
       ```javascript
       const paintValid = Boolean(evaluated.paintEntries?.some((e) => e.name === "first-paint" && e.startTime >= 0) && evaluated.milestones?.frameAtPaint?.dataTheme === "light" && evaluated.milestones?.frameAtPaint?.bg === "#f2f6fc" && !evaluated.milestones?.frameAtPaint?.hasDarkClass);
       ```
     - Cập nhật biểu thức `paintValid` trong Test 2 (Dark):
       ```javascript
       const paintValid = Boolean(evaluated.paintEntries?.some((e) => e.name === "first-paint" && e.startTime >= 0) && evaluated.milestones?.frameAtPaint?.dataTheme === "dark" && evaluated.milestones?.frameAtPaint?.bg === "#0b1423" && evaluated.milestones?.frameAtPaint?.hasDarkClass);
       ```
     - Yêu cầu bắt buộc:
       * Phải tồn tại paint entry `first-paint` với `startTime >= 0`.
       * Frame tại thời điểm paint phải có đúng `dataTheme` tương ứng (`light` / `dark`).
       * Frame tại thời điểm paint phải có đúng màu nền computed style (`#f2f6fc` cho light, `#0b1423` cho dark).
       * Class `dark` trên `<html>` phải khớp tuyệt đối (không có class dark ở light mode, có class dark ở dark mode).
  2. **Negative Control Verification**:
     - Kiểm chứng probe `wrong-paint-frame` với frame giả mạo `dataTheme = "WRONG"`, màu `#ffffff`: biểu thức `paintValid` trả về `false` (PASS).
  3. **Route Warmup & Resilient Navigation (`safeGoto`)**:
     - Thêm bước pre-flight HTTP warmup cho 2 routes `/login` và `/phase7-fixture` ngay sau khi server báo `ready` để Next.js hoàn tất on-demand compilation trước khi trình duyệt truy cập.
     - Triển khai helper `safeGoto` với cơ chế retry có backoff ngắn khi gặp lỗi socket thoáng qua trên Windows (`ERR_INSUFFICIENT_RESOURCES`, `ERR_CONNECTION_REFUSED`), đảm bảo kiểm thử chạy ổn định 100%.

---

## 3. Kết quả kiểm tra và xác minh độc lập

### 3.1. Unit Tests dự án (Vitest)
```powershell
npx vitest run src/components/theme-provider.test.tsx src/components/brand/vab-logo.test.tsx
```
- **Kết quả**: **2 test files passed, 14/14 tests passed, 0 failed, exit code 0**.
  * `src/components/theme-provider.test.tsx`: 9 tests passed (bao gồm kịch bản system-dark hydration mới).
  * `src/components/brand/vab-logo.test.tsx`: 5 tests passed.

### 3.2. Review 01 Vitest Suite
```powershell
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-01/vitest.config.mts
```
- **Kết quả**: **3 test files passed, 22/22 tests passed, exit code 0**.

### 3.3. Scratch Fault-Injection Probes (Codex Review 04 test matrix)
- **Kết quả**: **8/8 probe assertions passed, exit code 0**:
  * `stuck-log`: FAIL (PASS)
  * `throwing-log`: FAIL (PASS)
  * `console-error`: FAIL (PASS)
  * `destroyed-log`: FAIL (PASS)
  * `premature-close-log`: FAIL (PASS)
  * `late-browser-launch`: `closed = 1`, `main-settled > browser-closed` (PASS)
  * `never-settling-launch`: `outcome = "settled"` trong 100ms (PASS)
  * `wrong-paint-frame`: `accepted = false` (PASS)

### 3.4. Static Analysis (ESLint & TypeScript)
- **Targeted ESLint**:
  ```powershell
  node node_modules/eslint/bin/eslint.js src/app/layout.tsx src/components/theme-provider.tsx src/components/theme-script.ts src/components/brand/vab-logo.tsx src/components/icons/v-line-icons.tsx
  ```
  * **Exit code**: `0` (0 errors, 0 warnings).
- **TypeScript Typecheck**:
  ```powershell
  npx tsc --noEmit --incremental false
  ```
  * **Exit code**: `0` (0 errors).

### 3.5. Full Browser Verification Harness
- **Lệnh thực thi**:
  ```powershell
  node work/phase7/verify-package02a.mjs
  ```
- **Môi trường**:
  * Host: `127.0.0.1:13002` (Pure No-DB mode, `DATABASE_URL=""`, `ENABLE_DEMO_AUTH="false"`, `CSP_ENFORCE="true"`).
  * Headless Chromium.
- **Kết quả thực tế**:
  * **Raw CLI Exit code**: `0`.
  * **Duration**: `46.4s` (46,423 ms).
  * **8/8 Browser Scenarios**:
    1. `P7-2A-01` (OS Light Milestones & Nonce): **PASS**
    2. `P7-2A-02` (OS Dark Milestones & Nonce): **PASS**
    3. `P7-2A-03` (Live OS System Theme Change): **PASS**
    4. `P7-2A-04` (Context API setTheme & Multi-tab Sync): **PASS**
    5. `P7-2A-05` (Storage Blocked Fallback): **PASS**
    6. `P7-2A-06` (Cookie Precedence over LocalStorage): **PASS**
    7. `P7-2A-07` (CSP Verification with Nonce Equality): **PASS**
    8. `P7-2A-08` (VabLogo SVG Mask, Icons, WCAG AA >= 4.5:1): **PASS**
  * **Teardown**:
    * Browser closed: `true`
    * Server exit: code `0`, signal `null`
    * Post-run port freedom: Port 13002 verified free (`true`)
    * Log stream flushed cleanly: `true`
    * Unhandled page errors: `0`
    * Console errors: `0`
    * CSP violations: `0`

---

## 4. Evidence Artifacts và Mã băm SHA-256

### 4.1. Mã băm các tệp mã nguồn triển khai Gói 2A
| Tệp | SHA-256 |
|---|---|
| `src/app/globals.css` | `B94E15B2562654336D2841995E9C4C56CF8A4311B99BA58A1EA39DDBD98A58DC` |
| `src/app/layout.tsx` | `D99419F079933EDA67CF8FECC7C64F1B67EF27EC62B999F383637F60399F9A0C` |
| `src/components/theme-provider.tsx` | `879ABCE202431D031FA8390FCD7EA4383ED66B8A4A6A0BE33F7E0703E1D13AFB` |
| `src/components/theme-script.ts` | `6AE9D6E28DE89596D12BF6603EE0BF3E09845D4E895B2081BE4D7F5746A9CBE4` |
| `src/components/brand/vab-logo.tsx` | `EEC7AB636B78E321937B61339324071771F5AF4417B9AED507141740E4AF1DF4` |
| `src/components/icons/v-line-icons.tsx` | `B667E2055812614FA2341D24C38F4A6886730A7E2BA4807BC0F0324B4DCD3834` |
| `src/components/theme-provider.test.tsx` | `76846B2954F484D727A9127ED46EC471B16DA16802364E875E1C3BF6B9D811DA` |
| `src/components/brand/vab-logo.test.tsx` | `4660E049B271F8B546AB2C77CD023FE41E4C98564BEC31552EF60EF295FB5E93` |
| `work/phase7/verify-package02a.mjs` | `795B0285628550E25F0ACEA3BE792068C62BE9A9446A00FEA315D186800313FC` |

### 4.2. Thư mục bằng chứng mới
- **Đường dẫn thư mục**: `D:\VAB AI\docs\reviews\evidence\phase7-package02a-2026-10-31T01-28-29-610Z`
- **Tập tin và mã băm SHA-256**:
  * `01-first-visit-os-light.png`: `1B542B567748CD932022E1677F0CC8FE2715C7347A970EDCDFCF96C410615CBA`
  * `02-first-visit-os-dark.png`: `848FF3CCE3BA155915AF157522B9608CB3FC89D4D634B121C60C45558784F2C4`
  * `03-live-os-theme-change.png`: `3A77D06B7FF6DED12826424DFF71E4A1BA56E47C89FD85F194F9AC5CFF776989`
  * `04-manual-theme-multitab-sync.png`: `ACC15FB66FDA89FEE036B2B1E53E5B75A9E158E691047C3DB0BDA61AF33819CE`
  * `05-storage-blocked-fallback.png`: `D58A5147F0D7125D24AC757FB71D17142BC691549E51BD6CCDB41BEE58EF6F5D`
  * `06-cookie-conflict-precedence.png`: `DF8EC12BE2E2C7F951CC9B761815789E48CE79F279994E958298087E29AA95B5`
  * `07-csp-verification.png`: `C60C81AC047DBF39EC8AA3837F917FAB9534F4F34C6409449F6A3E62184AA4CC`
  * `08-brand-components-contrast.png`: `FE8EA798080679D41ECECC31FFE8E47ED27A23E2155758F2ED9D22FA34A3149A`
  * `manifest.json`: `93AEEE9BF1D25D0B2D3BD9718A19AC6FDC0F6AC8FADBAB073AFA93235F0A4FDA`
  * `server.log`: `62E1EF79E8CF0ADC71ADC4B336878D6B08B2D146DC8758E6E1B5924D0EAA3679`

---

## 5. Ranh giới tuân thủ và Phần chưa kiểm chứng

1. **Ranh giới tuân thủ**:
   - Chỉ triển khai và sửa đổi các thành phần thuộc phạm vi Gói 2A.
   - Chưa triển khai Gói 2B (`history-workspace.tsx`, `states.tsx`) hoặc các Gói 3–6 (Login, Chat, Admin layout redesign).
   - Bảo toàn nguyên vẹn 6 frozen files của dự án:
     * `src/modules/authorization/domain/engine-v2.ts`
     * `src/modules/authorization/domain/types.ts`
     * `src/modules/authorization/application/policy-loader.ts`
     * `src/modules/authorization/domain/engine-v2.test.ts`
     * `src/modules/roles/domain/permissions.ts`
     * `src/modules/roles/domain/permissions.test.ts`
   - Không can thiệp hoặc sửa đổi runner `run-all-e2e-shards-r08.mjs`.
   - Không can thiệp Gate, `CURRENT_STATE.md`, `EXECUTION_BACKLOG.md`.
   - Không cài đặt dependency mới, không thực hiện `git commit`, `git push`, `git reset`, `git stash`, không spawn subagents.

2. **Phần chưa kiểm chứng (Nằm ngoài phạm vi Gói 2A)**:
   - Toàn bộ suite E2E đa shard của hệ thống (các bài test Phase 1–6).
   - Kết nối cơ sở dữ liệu thật PostgreSQL (`vab_phase6_test` / production DB).
   - Quá trình build production tĩnh (`next build`).
   - Tái cấu trúc bố cục form Login trung tâm, hiệu ứng trượt Login/Chat, và menu Admin (thuộc Gói 3–5).

---

## 6. Kết luận và Bàn giao

Gói 2A đã được chỉnh sửa hoàn chỉnh theo đúng các yêu cầu khắt khe của Codex Verdict 04. Toàn bộ 8 ca kiểm thử trình duyệt thực tế, 14 unit tests, 22 reviewer tests, targeted linting và static typing đều đạt 100% với exit code 0.

Dừng lại tại đây để bàn giao cho **Codex Review vòng 05**.
