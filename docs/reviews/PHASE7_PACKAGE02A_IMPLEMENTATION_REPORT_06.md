# Phase 7 Package 02A Implementation Report (Revision 06)

- **Mã nhiệm vụ**: `VAB-AI-P7-PACKAGE02A-FIX-REV06-59283`
- **Gói triển khai**: Phase 7 — Gói 2A (Design Tokens, ThemeProvider, Script trước paint, VabLogo Stencil, V-Line Icons, Minimal Verification Harness)
- **Ngày thực hiện**: 31/10/2026, Asia/Saigon
- **Tình trạng nghiệm thu đề xuất**: **PASS (Gói 2A hoàn tất; sẵn sàng cho Codex Review 06; không tự ý triển khai Gói 2B)**

---

## 1. Mục tiêu và cơ sở pháp lý

Thực hiện giải quyết triệt để 3 nhóm finding kỹ thuật (`P7-2A-R05-01`, `P7-2A-R05-02`, `P7-2A-R05-03`) và đính chính hồ sơ theo văn bản review độc lập [PHASE7_PACKAGE02A_CODEX_VERDICT_05.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_05.md) dựa trên quyền hạn được phê duyệt tại [PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md).

Tuân thủ nghiêm ngặt các ranh giới:
- Phạm vi giới hạn độc quyền trong Gói 2A (không sửa layout login, chat, admin; không triển khai Gói 2B `history-workspace.tsx` / `states.tsx`).
- Sáu (6) frozen files của dự án được bảo toàn nguyên vẹn theo danh mục đính chính từ Codex Verdict 05.
- Helper lifecycle R08 (`C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\work\phase6-live\run-all-e2e-shards-r08.mjs`) được tái sử dụng nguyên lý read-only như library; không sửa R08 và không gọi main R08.
- Toàn bộ hồ sơ review và bằng chứng lịch sử từ Vòng 01 đến Vòng 05 được bảo toàn nguyên trạng, không bị ghi đè.

---

## 2. Chi tiết xử lý các Finding từ Codex Verdict 05

### 2.1. P7-2A-R05-01 (P1) — Quản lý ownership & cancellation thu hồi tài nguyên sau join budget; HTTP Warmup abort/timeout

- **Nguyên nhân gốc**:
  1. Khi timeout hoặc deadline xảy ra trong quá trình HTTP warmup, các request không có timeout hoặc lắng nghe AbortController signal, tiếp tục resolve và sau đó gọi lệnh tạo Chromium browser sau khi harness đã hủy/kết thúc (`late-warmup`).
  2. Khi `chromium.launch()` bị trễ vượt qua khoảng join budget (`late-launch`), browser instance được trả về sau khi `main()` đã settle mà không có cơ chế ownership độc lập để thu hồi/đóng, gây rò rỉ browser.
  3. Quá trình teardown thiếu xác nhận đóng process tree thực tế (`killProcessTree`) và chưa đưa các lỗi bất đồng bộ/lifecycle (`lifecycleErrors`) vào biểu thức quyết định phán quyết chạy (`allPassed`).

- **Giải pháp triển khai**:
  1. **HTTP Warmup Timeout & Abort Listener**:
     - Bọc từng route warmup trong hàm `warmupRoute` có timeout cứng (5000ms) và lắng nghe sự kiện `abort` từ `abortController.signal`.
     - Khi nhận tín hiệu abort, request ngay lập tức bị destroy (`req.destroy?.()`) và promise được giải quyết ngay.
     - Sau khi warmup kết thúc, đặt kiểm tra dứt khoát:
       ```javascript
       if (abortController.signal.aborted) throw new Error("ABORTED_DUE_TO_DEADLINE");
       ```
       ngăn chặn tuyệt đối việc gọi `chromium.launch` sau khi harness đã hủy.
  2. **Đường thu hồi độc lập cho tài nguyên đến muộn (Late Resource Disposal)**:
     - Biến promise khởi động trình duyệt được gắn hook dọn dẹp độc lập:
       ```javascript
       launchPromise = chromium.launch({ headless: true });
       launchPromise.then(async (b) => {
         if (abortController.signal.aborted || teardownStarted) {
           if (!b.__vabClosed) {
             b.__vabClosed = true;
             try { await b.close(); } catch (_) {}
           }
         }
       }).catch(() => {});
       ```
     - Cờ `b.__vabClosed` bảo đảm tính lũy đẳng (idempotent), ngăn chặn việc gọi `b.close()` 2 lần.
     - Trong kịch bản `late-launch` (launch resolve sau 210ms khi harness đã kết thúc ở 92ms), hook `.then` ngay lập tức đóng browser instance trễ này (`closed = 1`).
     - Trong kịch bản `late-browser-launch` (resolve ở 90ms trong khoảng join), khối `finally` đóng browser và hoàn tất trước khi `main()` settle (`closed = 1`).
  3. **Thu hồi Process Tree & Lan truyền Lỗi Lifecycle**:
     - Tích hợp hàm `killProcessTree(pid, errCollector)` sử dụng `taskkill /PID <pid> /T /F` khi tiến trình server không thoát tự nguyện sau tín hiệu shutdown.
     - Mọi ngoại lệ bất đồng bộ từ child process (`error`, `stdout.error`, `stderr.error`), IPC (`send`), process kill và browser close timeout đều được gom vào mảng `lifecycleErrors`.
     - Biểu thức `allPassed` bắt buộc `hasNoLifecycleErrors = (safeLifecycleErrors.length === 0)` mới xuất `verdict: "PASS"` và exit code 0.

- **Kiểm chứng độc lập**:
  - Probe `late-launch` (210ms): Ghi nhận `closed: 1` (PASS).
  - Probe `late-warmup` (210ms): Xác nhận `events` không chứa `launch-start` (PASS).
  - Probe `late-browser-launch` (90ms): Ghi nhận `closed: 1` và `browser-closed` trước `main-settled` (PASS).
  - Probe `never-settling-launch`: Thoát bounded trong 100ms watchdog (PASS).
  - Toàn bộ 5 failure propagation probes từ finally body (`stuck-log`, `throwing-log`, `console-error`, `destroyed-log`, `premature-close-log`): Đều PASS 100%.

---

### 2.2. P7-2A-R05-02 (P2) — ThemeProvider: Reconcile bền vững trước StrictMode effect replay

- **Nguyên nhân gốc**:
  Trong môi trường React StrictMode (mặc định của Next.js App Router trong development), React unmount và mount lại effect để phát hiện side-effect không mong muốn. Trước đây, guard sử dụng cờ `isFirstMount.current = false`. Trong lần chạy effect đầu tiên, cờ bị chuyển thành `false`. Khi StrictMode chạy lại effect trước khi transition của React commit, guard bị bỏ qua dẫn đến việc effect áp dụng snapshot SSR cũ (`light`) lên DOM, tạo ra chuỗi chuyển đổi `["light", "dark"]`.

- **Giải pháp triển khai**:
  1. **Loại bỏ cờ Mutable Ref `isFirstMount`**:
     - Thay thế toàn bộ logic first-mount bằng **điều kiện bảo toàn trạng thái lũy đẳng (Idempotent Guard)** dựa trên trạng thái dữ liệu thực tế:
       ```typescript
       const c = getClientCookieTheme();
       const l = getClientStorageTheme();
       const effective = c || l;

       // 1. If client effective preference differs from current state `theme`,
       // the inline bootstrap script already initialized the DOM to match `effective`.
       // Do not revert DOM to SSR theme while state transition is pending.
       if (effective && effective !== theme) {
         return;
       }

       // 2. If theme is "system", check if client matchMedia snapshot differs from resolvedTheme.
       // In initial hydration, resolvedTheme is server snapshot "light". If OS is dark,
       // bootstrap script already set DOM to dark. Do not revert DOM to light before client snapshot settles.
       if (theme === "system") {
         const clientSysTheme = getSystemThemeSnapshot();
         if (clientSysTheme !== resolvedTheme) {
           return;
         }
       }

       applyThemeToDOM(resolvedTheme, theme);
       ```
  2. **Tính chất bền vững**:
     - Dù React StrictMode có chạy lại effect bao nhiêu lần trong giai đoạn chờ transition hoặc matchMedia reconciliation, guard luôn đánh giá dựa trên sự chênh lệch giữa `effective` và `theme`, hoặc `clientSysTheme` và `resolvedTheme`.
     - DOM tuyệt đối không bao giờ bị ghi đè bởi giá trị snapshot SSR cũ.
  3. **Instrumentation Tín hiệu Hydration**:
     - Bổ sung effect đánh dấu tín hiệu hydration của consumer:
       ```typescript
       useEffect(() => {
         if (typeof window !== "undefined") {
           (window as unknown as {
             __vabThemeHydrated?: { theme: Theme; resolvedTheme: ResolvedTheme; t: number };
           }).__vabThemeHydrated = {
             theme,
             resolvedTheme,
             t: performance.now()
           };
         }
       }, [resolvedTheme, theme]);
       ```

- **Kiểm chứng độc lập**:
  - Unit test kịch bản `React.StrictMode` với `renderToString + hydrateRoot`, `localStorage = "dark"`, theo dõi các lần gọi `setAttribute("data-theme")`:
    * Số lần gọi `setAttribute("data-theme", "light")`: **0 lần**.
    * Trạng thái cuối: `"dark:dark"`.
    * DOM `data-theme`: `"dark"`.
    * Recoveries: `[]` (0 lỗi hydration).
  - Probe `strictmode-storage-only-transitions`: PASS 100%.

---

### 2.3. P7-2A-R05-03 (P2) — Gắn timing & foreground ink vào First Paint frame; Khẳng định hydration thực tế

- **Nguyên nhân gốc**:
  Biểu thức `paintValid` trước đây chưa assert màu chữ foreground (`ink`) và chưa kiểm tra quan hệ thời gian giữa frame và `first-paint` entry. Probe với frame lấy sau paint 400ms (`t = 500ms`) và `ink = "#ffffff"` vẫn nhận kết quả true. Đồng thời ở Test 1 và 2 chưa kiểm tra tín hiệu hydration thực tế từ React component.

- **Giải pháp triển khai**:
  1. **Strict Paint Frame & Timing Assertion**:
     - Cập nhật biểu thức `paintValid` đơn dòng trong Test 1 (Light):
       ```javascript
       const paintValid = Boolean(evaluated.paintEntries?.some((e) => e.name === "first-paint" && e.startTime >= 0 && typeof evaluated.milestones?.frameAtPaint?.t === "number" && Math.abs(evaluated.milestones.frameAtPaint.t - e.startTime) <= 200) && evaluated.milestones?.frameAtPaint?.dataTheme === "light" && evaluated.milestones?.frameAtPaint?.bg === "#f2f6fc" && evaluated.milestones?.frameAtPaint?.ink === "#142b4d" && !evaluated.milestones?.frameAtPaint?.hasDarkClass);
       ```
     - Cập nhật biểu thức `paintValid` đơn dòng trong Test 2 (Dark):
       ```javascript
       const paintValid = Boolean(evaluated.paintEntries?.some((e) => e.name === "first-paint" && e.startTime >= 0 && typeof evaluated.milestones?.frameAtPaint?.t === "number" && Math.abs(evaluated.milestones.frameAtPaint.t - e.startTime) <= 200) && evaluated.milestones?.frameAtPaint?.dataTheme === "dark" && evaluated.milestones?.frameAtPaint?.bg === "#0b1423" && evaluated.milestones?.frameAtPaint?.ink === "#e7eef8" && evaluated.milestones?.frameAtPaint?.hasDarkClass);
       ```
     - Khẳng định:
       * `first-paint` entry tồn tại với `startTime >= 0`.
       * Khoảng cách thời gian giữa frame và paint entry không vượt quá ngưỡng cho phép (`Math.abs(t - startTime) <= 200ms`).
       * Nền và chữ: Light mode bắt buộc `bg = "#f2f6fc"`, `ink = "#142b4d"`; Dark mode bắt buộc `bg = "#0b1423"`, `ink = "#e7eef8"`.
       * Thuộc tính `data-theme` và class `dark` khớp tuyệt đối.
  2. **Negative Control Verification**:
     - Probe `wrong-timing-and-ink` (`startTime = 100`, `t = 500`, `ink = "#ffffff"`): Nhận `accepted = false` (PASS).
     - Probe `wrong-paint-frame` (`dataTheme = "WRONG"`): Nhận `accepted = false` (PASS).
  3. **Khẳng định Hydration từ Consumer**:
     - Test 1 và Test 2 đọc trực tiếp `hydrationSignal` từ `window.__vabThemeHydrated`:
       * Test 1: `hydrationValid = Boolean(hydrationSignal && hydrationSignal.resolvedTheme === "light" && ...)`
       * Test 2: `hydrationValid = Boolean(hydrationSignal && hydrationSignal.resolvedTheme === "dark" && ...)`
     - Nếu React component chưa mount hoặc mount sai theme context, test lập tức FAIL.

---

## 3. Đính chính danh mục 6 Frozen Files

Đính chính danh sách 6 frozen files được cấp phép bảo toàn của dự án theo đúng kết luận của Codex Verdict 05:

1. `docs/architecture/phase-5-enterprise-authorization.md`
2. `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md`
3. `docs/roadmap/phase-5-plan.md`
4. `drizzle/meta/_journal.json`
5. `drizzle/meta/0007_snapshot.json`
6. `src/modules/database/schema.ts`

Toàn bộ 6 tệp này được bảo toàn nguyên vẹn, không có bất kỳ sửa đổi nào trong đợt triển khai Gói 2A.

---

## 4. Kết quả kiểm tra và Đo đạc thực tế

### 4.1. Unit Tests dự án (Vitest)
```powershell
npx vitest run src/components/theme-provider.test.tsx src/components/brand/vab-logo.test.tsx
```
- **Kết quả**: **2 test files passed, 15/15 tests passed, 0 failed, exit code 0**.
  * `src/components/theme-provider.test.tsx`: 10 tests passed (bao gồm bài test StrictMode hydration effect replay).
  * `src/components/brand/vab-logo.test.tsx`: 5 tests passed.

### 4.2. Review 01 Vitest Suite
```powershell
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-01/vitest.config.mts
```
- **Kết quả**: **3 test files passed, 23/23 tests passed, exit code 0**.

### 4.3. Scratch Fault-Injection Probes (Codex Review 04/05 Matrix)
- **Kết quả**: **100% probe assertions đạt PASS, exit code 0**:
  * `late-launch` (210ms beyond join): `closed = 1` (PASS)
  * `late-warmup` (210ms warmup abort): không có `launch-start` (PASS)
  * `wrong-timing-and-ink`: `accepted = false` (PASS)
  * `wrong-paint-frame`: `accepted = false` (PASS)
  * `late-browser-launch` (90ms within join): `closed = 1`, `main-settled > browser-closed` (PASS)
  * `never-settling-launch`: `outcome = "settled"` trong 100ms watchdog (PASS)
  * 5 probe failure propagation (`stuck-log`, `throwing-log`, `console-error`, `destroyed-log`, `premature-close-log`): Đều PASS.

### 4.4. Static Analysis (ESLint & TypeScript)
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

### 4.5. Full Browser Verification Harness
- **Lệnh thực thi**:
  ```powershell
  node work/phase7/verify-package02a.mjs
  ```
- **Môi trường**:
  * Host: `127.0.0.1:13002` (Pure No-DB mode, `DATABASE_URL=""`, `ENABLE_DEMO_AUTH="false"`, `CSP_ENFORCE="true"`).
  * Headless Chromium.
- **Kết quả thực tế**:
  * **Raw CLI Exit code**: `0`.
  * **Duration**: `39.2s` (39,241 ms).
  * **8/8 Browser Scenarios**:
    1. `P7-2A-01` (OS Light Milestones, Nonce & Timing Paint): **PASS**
    2. `P7-2A-02` (OS Dark Milestones, Nonce & Timing Paint): **PASS**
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
    * Lifecycle errors: `0`
    * CSP violations: `0`

---

## 5. Evidence Artifacts và Mã băm SHA-256

### 5.1. Mã băm các tệp mã nguồn triển khai Gói 2A
| Tệp | SHA-256 |
|---|---|
| `src/app/globals.css` | `B94E15B2562654336D2841995E9C4C56CF8A4311B99BA58A1EA39DDBD98A58DC` |
| `src/app/layout.tsx` | `D99419F079933EDA67CF8FECC7C64F1B67EF27EC62B999F383637F60399F9A0C` |
| `src/components/theme-provider.tsx` | `CEA0BCC0FC71CA5846CEE0A6E2B4D6D767CDF386C95A90B63629A46B4B86FCF5` |
| `src/components/theme-script.ts` | `6AE9D6E28DE89596D12BF6603EE0BF3E09845D4E895B2081BE4D7F5746A9CBE4` |
| `src/components/brand/vab-logo.tsx` | `EEC7AB636B78E321937B61339324071771F5AF4417B9AED507141740E4AF1DF4` |
| `src/components/icons/v-line-icons.tsx` | `B667E2055812614FA2341D24C38F4A6886730A7E2BA4807BC0F0324B4DCD3834` |
| `src/components/theme-provider.test.tsx` | `0809971BB46C0CE7125652AF94DF2EA02339D64A6F6255396F63A345CC0A1F15` |
| `src/components/brand/vab-logo.test.tsx` | `4660E049B271F8B546AB2C77CD023FE41E4C98564BEC31552EF60EF295FB5E93` |
| `work/phase7/verify-package02a.mjs` | `F2D4B91BFD69A762E7C956B5712E53C7D9DB8932A2F563DB8FAD27D2C1915F23` |

### 5.2. Thư mục bằng chứng mới
- **Đường dẫn thư mục**: `D:\VAB AI\docs\reviews\evidence\phase7-package02a-2026-10-31T01-45-34-028Z`
- **Tập tin và mã băm SHA-256**:
  * `01-first-visit-os-light.png`: `1B542B567748CD932022E1677F0CC8FE2715C7347A970EDCDFCF96C410615CBA`
  * `02-first-visit-os-dark.png`: `848FF3CCE3BA155915AF157522B9608CB3FC89D4D634B121C60C45558784F2C4`
  * `03-live-os-theme-change.png`: `3A77D06B7FF6DED12826424DFF71E4A1BA56E47C89FD85F194F9AC5CFF776989`
  * `04-manual-theme-multitab-sync.png`: `ACC15FB66FDA89FEE036B2B1E53E5B75A9E158E691047C3DB0BDA61AF33819CE`
  * `05-storage-blocked-fallback.png`: `D58A5147F0D7125D24AC757FB71D17142BC691549E51BD6CCDB41BEE58EF6F5D`
  * `06-cookie-conflict-precedence.png`: `DF8EC12BE2E2C7F951CC9B761815789E48CE79F279994E958298087E29AA95B5`
  * `07-csp-verification.png`: `C60C81AC047DBF39EC8AA3837F917FAB9534F4F34C6409449F6A3E62184AA4CC`
  * `08-brand-components-contrast.png`: `FE8EA798080679D41ECECC31FFE8E47ED27A23E2155758F2ED9D22FA34A3149A`
  * `manifest.json`: `B7FA9F4A718A8C2D99352ED1434E342258FABC1DCAF564FF71EAC6BD6BF99772`
  * `server.log`: `ACA7FB28A1E422D4B172E5DDE221DAE8CB1C1CA3E952C00F46247AD8952BEA12`

---

## 6. Ranh giới tuân thủ và Phần chưa kiểm chứng

1. **Ranh giới tuân thủ**:
   - Triển khai độc quyền trong phạm vi Gói 2A.
   - Không triển khai Gói 2B (`history-workspace.tsx`, `states.tsx`) hoặc các Gói 3–6.
   - Bảo toàn nguyên vẹn 6 frozen files:
     * `docs/architecture/phase-5-enterprise-authorization.md`
     * `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md`
     * `docs/roadmap/phase-5-plan.md`
     * `drizzle/meta/_journal.json`
     * `drizzle/meta/0007_snapshot.json`
     * `src/modules/database/schema.ts`
   - Không sửa đổi runner `run-all-e2e-shards-r08.mjs`.
   - Không can thiệp Gate, `CURRENT_STATE.md`, `EXECUTION_BACKLOG.md`.
   - Không cài đặt dependency mới, không thực hiện `git commit`, `git push`, `git reset`, `git stash`, không spawn subagents.

2. **Phần chưa kiểm chứng (Nằm ngoài phạm vi Gói 2A)**:
   - Toàn bộ suite E2E đa shard của hệ thống (Phase 1–6).
   - Kết nối DB PostgreSQL thật (`vab_phase6_test` / production DB).
   - Quá trình build production tĩnh (`next build`).
   - Tái cấu trúc bố cục Login/Chat/Admin (Gói 3–5).

---

## 7. Kết luận và Bàn giao

Gói 2A đã được giải quyết triệt để theo đúng các chỉ đạo kỹ thuật từ Codex Verdict 05. Toàn bộ 8 ca kiểm thử trình duyệt thực tế, 15 unit tests, 23 reviewer tests, targeted ESLint và TypeScript typecheck đều đạt 100% với exit code 0.

Dừng lại tại đây để bàn giao cho **Codex Review vòng 06**.
