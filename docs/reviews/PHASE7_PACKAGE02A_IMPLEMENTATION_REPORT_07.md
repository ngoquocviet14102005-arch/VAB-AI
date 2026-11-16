# Phase 7 Package 02A Implementation Report (Revision 07)

- **Mã nhiệm vụ**: `VAB-AI-P7-PACKAGE02A-FIX-REV07-68412`
- **Gói triển khai**: Phase 7 — Gói 2A (Design Tokens, ThemeProvider, Script trước paint, VabLogo Stencil, V-Line Icons, Minimal Verification Harness)
- **Ngày thực hiện**: 31/10/2026, Asia/Saigon
- **Tình trạng nghiệm thu đề xuất**: **PASS (Gói 2A hoàn tất; sẵn sàng cho Codex Review 07; không tự ý triển khai Gói 2B)**

---

## 1. Mục tiêu và cơ sở pháp lý

Thực hiện giải quyết triệt để 3 nhóm finding kỹ thuật (`P7-2A-R06-01`, `P7-2A-R06-02`, `P7-2A-R06-03`) và đính chính hồ sơ theo văn bản review độc lập [PHASE7_PACKAGE02A_CODEX_VERDICT_06.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_06.md) dựa trên quyền hạn được phê duyệt tại [PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md).

Tuân thủ nghiêm ngặt các ranh giới:
- Phạm vi giới hạn độc quyền trong Gói 2A (không sửa layout login, chat, admin; không triển khai Gói 2B `history-workspace.tsx` / `states.tsx`).
- Sáu (6) frozen files của dự án được bảo toàn nguyên vẹn theo danh mục đính chính từ Codex Verdict 05/06.
- Helper lifecycle R08 (`C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\work\phase6-live\run-all-e2e-shards-r08.mjs`) được tái sử dụng nguyên lý read-only như library; không sửa R08 và không gọi main R08.
- Toàn bộ hồ sơ review và bằng chứng lịch sử từ Vòng 01 đến Vòng 06 được bảo toàn nguyên trạng, không bị ghi đè.

---

## 2. Chi tiết xử lý các Finding từ Codex Verdict 06

### 2.1. P7-2A-R06-01 (P1) — Quản lý Close Promise chung cho Browser, Tree-Kill Errors & Toàn diện Lifecycle

- **Nguyên nhân gốc**:
  1. **Đóng trình duyệt khi cancellation chưa xác nhận hoàn tất**: Hook `launchPromise.then` trước đây gán cờ `b.__vabClosed = true` **trước** khi `await b.close()` hoàn tất và nuốt lỗi trong catch block rỗng. Trong `finally`, khi kiểm tra thấy cờ `true`, `closeAction` lập tức trả về `true` mà không đợi lệnh đóng đang chạy và không phát hiện việc close bị treo (`pending-close`) hoặc bị từ chối (`rejected-close`), dẫn đến manifest ghi nhận `teardownSuccess = true, lifecycleErrorsCount = 0` sai thực tế.
  2. **Thất lạc lỗi từ `taskkill`**: Hàm `killProcessTree` gọi `child_process.spawnSync("taskkill", ...)` nhưng không kiểm tra đối tượng kết quả trả về (`res.error`, `res.status`, `res.stderr`). Lỗi thực thi thông thường của `taskkill` (như `{ status: null, error: ETIMEDOUT }` hoặc `{ status: 1, stderr: 'Access is denied' }`) không ném ngoại lệ mà được trả về trong object, khiến `errCollector` rỗng.
  3. **Thiếu thu nhận lỗi IPC & Stream xuyên suốt**: Lệnh `serverProcess.send?.({ type: "shutdown" })` chỉ bắt ngoại lệ đồng bộ, không xử lý callback lỗi bất đồng bộ `(err) => ...`. Stream log máy chủ chỉ lắng nghe lỗi tại thời điểm flush trong `finally`, chưa bắt lỗi xuyên suốt từ lúc tạo stream. Hàm `warmupRoute` khi timeout 5000ms chỉ settle promise mà chưa thực hiện dispose (`req?.destroy?.()`) request đang treo.

- **Giải pháp triển khai**:
  1. **Quản lý Close Promise chung (`browser.__closePromise`)**:
     - Tách biệt rõ ràng 3 trạng thái: *started*, *completed*, và *succeeded*.
     - Khi cần đóng trình duyệt (dù từ cancellation hook `launchPromise.then` hay từ khối `finally`), cả hai luồng đều chia sẻ và await cùng một Promise đóng duy nhất trên instance:
       ```javascript
       if (!b.__closePromise) {
         b.__closePromise = (async () => {
           try {
             await b.close();
             b.__closedCleanly = true;
             return true;
           } catch (err) {
             b.__closedCleanly = false;
             lifecycleErrors.push(`[BROWSER CLOSE ERROR]: ${err?.message || err}`);
             return false;
           }
         })();
       }
       ```
     - Trong `finally`, khối dọn dẹp await chính `browser.__closePromise` đua với deadline `TEARDOWN_TIMEOUT_MS`:
       ```javascript
       const closeSettled = await Promise.race([
         browser.__closePromise,
         closeTimeout,
       ]);
       browserClosedCleanly = Boolean(closeSettled && browser.__closedCleanly);
       ```
     - Nếu close không bao giờ giải quyết (`pending-close`), timeout kích hoạt, `closeSettled` là `false`, `teardownSuccess` chuyển thành `false`.
     - Nếu close bị từ chối (`rejected-close`), ngoại lệ được bắt, ghi nhận vào `lifecycleErrors`, `browser.__closedCleanly` là `false`, và `lifecycleErrorsCount > 0`.
  2. **Thu nhận toàn diện lỗi Taskkill Process Tree**:
     - Cập nhật hàm `killProcessTree` để kiểm tra trực tiếp thuộc tính trả về từ `spawnSync`:
       ```javascript
       function killProcessTree(pid, errCollector = null) {
         if (!pid || process.platform !== "win32") return;
         try {
           const res = spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], {
             windowsHide: true,
             encoding: "utf8",
             timeout: 15000,
           });
           if (res?.error) {
             errCollector?.push?.(`[TREE KILL ERROR]: ${res.error.message || res.error}`);
           } else if (typeof res?.status === "number" && res.status !== 0) {
             errCollector?.push?.(`[TREE KILL STATUS ${res.status}]: ${res.stderr || "Non-zero exit"}`);
           }
         } catch (err) {
           errCollector?.push?.(`[TREE KILL ERROR]: ${err?.message || err}`);
         }
       }
       ```
  3. **Hoàn thiện IPC Callback, Stream Error & Warmup Request Disposal**:
     - Lắng nghe callback lỗi bất đồng bộ của IPC `serverProcess.send`:
       ```javascript
       serverProcess.send?.({ type: "shutdown" }, (err) => {
         if (err) activeLifecycleErrors.push(`[IPC SEND CALLBACK ERROR]: ${err.message || err}`);
       });
       ```
     - Gắn listener lỗi cho `serverLogStream` ngay sau khi tạo:
       ```javascript
       serverLogStream.on("error", (err) => {
         lifecycleErrors.push(`[SERVER LOG STREAM ERROR]: ${err?.message || err}`);
       });
       ```
     - Trong `warmupRoute`, hàm timeout thực hiện hủy kết nối socket ngay lập tức:
       ```javascript
       const onTimeout = () => {
         try { req?.destroy?.(); } catch (_) {}
         done();
       };
       const timer = setTimeout(onTimeout, 5000);
       ```

- **Kiểm chứng độc lập**:
  - Probe `pending-close`: Ghi nhận `teardownSuccess: false` (PASS).
  - Probe `rejected-close`: Ghi nhận `lifecycleErrorsCount: 2 > 0` (PASS).
  - Probe `taskkill-result-errors`: Ghi nhận toàn bộ lỗi `{status: null, error: ETIMEDOUT}` và `{status: 1, stderr: 'Access is denied'}` vào collector (PASS).
  - Toàn bộ 5 kịch bản finally (`stuck-log`, `throwing-log`, `console-error`, `destroyed-log`, `premature-close-log`): Đều FAIL sạch sẽ theo đúng thiết kế (PASS).
  - Probe `late-browser-launch` & `never-settling-launch`: Thu hồi tài nguyên hoàn hảo, không còn browser mồ côi (PASS).

---

### 2.2. P7-2A-R06-02 (P2) — Tách biệt Khôi phục Snapshot Ban đầu khỏi Thao tác Người dùng Runtime

- **Nguyên nhân gốc**:
  Trước đây, effect áp dụng theme lên DOM (`applyThemeToDOM`) thực hiện kiểm tra `const effective = c || l; if (effective && effective !== theme) return;` trên mọi lần render. Khi người dùng click chọn theme (ví dụ `setTheme('dark')`) trong môi trường cookie bị chặn quyền ghi (`SecurityError`), giá trị cookie vẫn giữ nguyên là `'light'`. Do đó, `effective` tiếp tục bằng `'light'` và khác với `theme` (`'dark'`), khiến effect từ chối cập nhật DOM vĩnh viễn, dẫn đến trạng thái lệch pha nghiêm trọng: `context: dark:dark, dom: light`.

- **Giải pháp triển khai**:
  1. **Giới thiệu trạng thái đồng bộ ban đầu (`reconciled`)**:
     - Thêm state `reconciled` vào `ThemeProvider`:
       ```typescript
       const [reconciled, setReconciled] = useState(false);
       ```
     - Effect reconcile ban đầu kiểm tra cookie/localStorage và đặt `setReconciled(true)` thông qua `startTransition`:
       ```typescript
       useEffect(() => {
         const c = getClientCookieTheme();
         const l = getClientStorageTheme();
         const effective = c || l;
         if (effective && effective !== initialTheme) {
           startTransition(() => {
             setThemeState(effective);
             setReconciled(true);
           });
         } else {
           startTransition(() => {
             setReconciled(true);
           });
         }
       }, [initialTheme]);
       ```
  2. **Tách rời thao tác người dùng runtime khỏi cookie veto**:
     - Khi người dùng gọi `setTheme(...)`, hàm lập tức đánh dấu `setReconciled(true)` và cập nhật `themeState`:
       ```typescript
       const setTheme = useCallback((nextTheme: Theme) => {
         setReconciled(true);
         setThemeState(nextTheme);
         persistTheme(nextTheme);
       }, []);
       ```
     - Trong effect áp dụng DOM:
       ```typescript
       useEffect(() => {
         if (!reconciled) return;

         if (theme === "system") {
           const clientSysTheme = getSystemThemeSnapshot();
           if (clientSysTheme !== resolvedTheme) return;
         }

         applyThemeToDOM(resolvedTheme, theme);
       }, [reconciled, resolvedTheme, theme]);
       ```
     - Loại bỏ hoàn toàn việc đọc lại cookie cũ để phủ quyết lựa chọn mới. Thao tác chủ động của người dùng luôn luôn được cập nhật lên Context và DOM ngay lập tức, ngay cả khi cả cookie và localStorage đều bị từ chối ghi (`degrade an toàn`).
  3. **Bảo toàn tính bền vững với StrictMode**:
     - Việc sử dụng `startTransition` và kiểm tra `clientSysTheme !== resolvedTheme` khi `theme === "system"` đảm bảo trong StrictMode effect replay, DOM không bao giờ bị giật về `light` trước khi client matchMedia snapshot ổn định.

- **Kiểm chứng độc lập**:
  - Unit test `applies a manual choice even when an old cookie remains readable but writing it is denied` trong `src/components/theme-provider.test.tsx`: PASS.
  - Probe `manual-choice-cookie-write-denied`: DOM chuyển đúng sang `dark`, context chuyển `dark:dark` (PASS).
  - Probe `strictmode-storage-only-transitions` & `storage-only-hydration`: Không chứa chuỗi chuyển đổi sai màu (PASS).

---

### 2.3. P7-2A-R06-03 (P2) — Thắt chặt Assertion Paint Frame & Khớp Milestone Đo đạc Thực tế

- **Nguyên nhân gốc**:
  Trước đây, biểu thức assertion kiểm tra frame tại thời điểm paint sử dụng `Math.abs(frame.t - firstPaint.startTime) <= 200`. Khoảng dung sai đối xứng này chấp nhận cả những frame được lấy mẫu tới **150ms sau khi first paint đã diễn ra** (ví dụ `t = 250ms`, `first-paint = 100ms`). Một snapshot đúng màu sau 150ms không thể chứng minh frame đầu tiên hiển thị trước đó không bị sai màu hoặc có flash.

- **Giải pháp triển khai**:
  1. **Ràng buộc thời gian frame trước/tại First Paint**:
     - Yêu cầu frame được ghi nhận bởi `requestAnimationFrame` phải nằm tại hoặc trước thời điểm first paint, chỉ cho phép sai lệch tối đa 60ms cho độ trễ hiển thị tự nhiên của pipeline trình duyệt (`t <= e.startTime + 60`), và không được lấy mẫu quá sớm trước paint (`e.startTime - t <= 200`):
       ```javascript
       const paintValid = Boolean(
         evaluated.paintEntries?.some((e) =>
           e.name === "first-paint" &&
           e.startTime >= 0 &&
           typeof evaluated.milestones?.frameAtPaint?.t === "number" &&
           evaluated.milestones.frameAtPaint.t <= e.startTime + 60 &&
           e.startTime - evaluated.milestones.frameAtPaint.t <= 200
         ) &&
         evaluated.milestones?.frameAtPaint?.dataTheme === "light" &&
         evaluated.milestones?.frameAtPaint?.bg === "#f2f6fc" &&
         evaluated.milestones?.frameAtPaint?.ink === "#142b4d" &&
         !evaluated.milestones?.frameAtPaint?.hasDarkClass
       );
       ```
     - Tương tự cho Test 2 (Dark Mode):
       ```javascript
       const paintValid = Boolean(
         evaluated.paintEntries?.some((e) =>
           e.name === "first-paint" &&
           e.startTime >= 0 &&
           typeof evaluated.milestones?.frameAtPaint?.t === "number" &&
           evaluated.milestones.frameAtPaint.t <= e.startTime + 60 &&
           e.startTime - evaluated.milestones.frameAtPaint.t <= 200
         ) &&
         evaluated.milestones?.frameAtPaint?.dataTheme === "dark" &&
         evaluated.milestones?.frameAtPaint?.bg === "#0b1423" &&
         evaluated.milestones?.frameAtPaint?.ink === "#e7eef8" &&
         evaluated.milestones?.frameAtPaint?.hasDarkClass
       );
       ```
  2. **Minh bạch hóa phạm vi tuyên bố (Honest Claim Boundaries)**:
     - Không tuyên bố tuyệt đối hóa "hoàn toàn không có bất kỳ flash nào trong mọi cấu hình phần cứng" vượt quá khả năng đo lường.
     - Tuyên bố kỹ thuật được gắn chặt vào các mốc milestone đo đạc độc lập đã được xác minh:
       - **Bootstrap (Trước Paint)**: Script đồng bộ trong `<head>` đã thiết lập đúng `data-theme` và class tương ứng.
       - **DOMContentLoaded (DCL)**: Các thuộc tính CSS token `--bg` và `--ink` nhất quán với cấu hình theme.
       - **Frame tại First Paint**: Frame `requestAnimationFrame` thu thập tại `t = 222.4ms` (so với `first-paint = 268ms` trong Test 1; và `t = 3694.9ms` so với `first-paint = 3744ms` trong Test 2) có token nền, màu chữ và thuộc tính theme chính xác 100%.
       - **Hydration Settled**: Consumer Context API commit trạng thái khớp với cấu hình, không gây đảo màu DOM.

- **Kiểm chứng độc lập**:
  - Probe `after-paint-frame-accepted` (`t = 250ms`, `paint = 100ms`): Bị từ chối chính xác (`accepted = false`) (PASS).
  - Probe `wrong-paint-frame` & `wrong-timing-and-ink`: Bị loại bỏ chính xác (PASS).
  - Thực tế chạy trình duyệt thật (Test 1 và Test 2): Đều đạt `paintValid = true` với số liệu thực tế từ performance entries (PASS).

---

## 3. Kết quả Kiểm chứng Toàn diện

### 3.1. Targeted ESLint & TypeScript Typecheck
- **ESLint** (8 file app/theme/brand/fixture/test):
  ```powershell
  node node_modules/eslint/bin/eslint.js src/app/layout.tsx src/components/theme-provider.tsx src/components/theme-script.ts src/components/brand/vab-logo.tsx src/components/icons/v-line-icons.tsx src/components/theme-provider.test.tsx src/components/brand/vab-logo.test.tsx "src/app/(test)/phase7-fixture/fixture-client.tsx"
  ```
  - **Exit Code**: `0` (Zero warnings, zero errors).
- **TypeScript Typecheck**:
  ```powershell
  npx tsc --noEmit --incremental false
  ```
  - **Exit Code**: `0` (Zero errors).

### 3.2. Unit Test Suites (Vitest)
- **Package 2A Test Suite**:
  ```powershell
  npx vitest run src/components/theme-provider.test.tsx src/components/brand/vab-logo.test.tsx
  ```
  - **Kết quả**: **16/16 tests passed** (11 tests `theme-provider.test.tsx`, 5 tests `vab-logo.test.tsx`).
- **Codex Review 01 Test Suite**:
  ```powershell
  node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-01/vitest.config.mts
  ```
  - **Kết quả**: **24/24 tests passed**.

### 3.3. Independent Probe Suites
- Toàn bộ 5 failure scenarios từ Codex Review 06 (`regressions.test.tsx`):
  1. `manual-choice-cookie-write-denied`: **PASS** (DOM = dark).
  2. `pending-close`: **PASS** (`teardownSuccess = false`).
  3. `rejected-close`: **PASS** (`lifecycleErrorsCount = 2 > 0`).
  4. `taskkill-result-errors`: **PASS** (100% captured).
  5. `after-paint-frame-accepted`: **PASS** (`accepted = false`).
- Toàn bộ các probe kế thừa (`stuck-log`, `throwing-log`, `console-error`, `destroyed-log`, `premature-close-log`, `late-browser-launch`, `never-settling-launch`): **PASS**.

### 3.4. Full Browser Verification Harness (Revision 03)
- **Lệnh thực thi**:
  ```powershell
  node work/phase7/verify-package02a.mjs
  ```
- **Thời gian chạy**: **37.2 giây** (Manifest `durationMs`: `37178`).
- **Raw CLI Exit Code**: **0**.
- **Kết quả 8/8 Tests**:
  - `P7-2A-01` (First visit OS Light: Bootstrap, DCL, Paint, Hydration, Nonce): **PASS**
  - `P7-2A-02` (First visit OS Dark: Bootstrap, DCL, Paint, Hydration, Nonce): **PASS**
  - `P7-2A-03` (Live OS theme change when theme === 'system'): **PASS**
  - `P7-2A-04` (Manual Context API selection & Multi-tab synchronization): **PASS**
  - `P7-2A-05` (Graceful fallback when localStorage is blocked): **PASS**
  - `P7-2A-06` (Cookie vs localStorage conflict resolution — Cookie precedence): **PASS**
  - `P7-2A-07` (CSP Verification — CSP_ENFORCE=true, Nonce equality, Zero violations): **PASS**
  - `P7-2A-08` (Real VabLogo stencil mask, 8 V-Line icons, WCAG AA Contrast >= 4.5:1): **PASS**
- **Teardown & Isolation**:
  - `Browser closed: true`
  - `Server exited with code 0, signal null`
  - `Port 13002 free after teardown: true`
  - `Unhandled Page Errors`: `0`
  - `Console Errors`: `0`
  - `Lifecycle Errors`: `0`

---

## 4. Bảng Mã Băm SHA256 Toàn Diện

### 4.1. Mã nguồn Gói 2A
| Đường dẫn file | SHA256 Hash |
| :--- | :--- |
| `src/components/theme-provider.tsx` | `AFC98E6525B3AF6C79EDF635F66A1704A4840B71C45FE1810BA2287D0A76A787` |
| `src/components/theme-provider.test.tsx` | `52B79EEDED49B7E065AED2E455A4CB8C6572D35E72CD82ABFA9FC5C3E72989BC` |
| `src/components/theme-script.ts` | `6AE9D6E28DE89596D12BF6603EE0BF3E09845D4E895B2081BE4D7F5746A9CBE4` |
| `src/components/brand/vab-logo.tsx` | `EEC7AB636B78E321937B61339324071771F5AF4417B9AED507141740E4AF1DF4` |
| `src/components/brand/vab-logo.test.tsx` | `4660E049B271F8B546AB2C77CD023FE41E4C98564BEC31552EF60EF295FB5E93` |
| `src/components/icons/v-line-icons.tsx` | `B667E2055812614FA2341D24C38F4A6886730A7E2BA4807BC0F0324B4DCD3834` |
| `src/app/layout.tsx` | `D99419F079933EDA67CF8FECC7C64F1B67EF27EC62B999F383637F60399F9A0C` |
| `src/app/(test)/phase7-fixture/fixture-client.tsx` | `18568935B801284750E78EA3E49C9B019F159B20A1F1DAB9D08BDD0C890CD6E0` |
| `work/phase7/verify-package02a.mjs` | `4EF849788C396EA1DEBF83E38CFBFF36E50BA3645BB1D9136B0B54E1986047EE` |

### 4.2. Thư mục Bằng chứng (`docs/reviews/evidence/phase7-package02a-2026-10-31T02-06-30-157Z`)
| Tên file bằng chứng | SHA256 Hash |
| :--- | :--- |
| `01-first-visit-os-light.png` | `1B542B567748CD932022E1677F0CC8FE2715C7347A970EDCDFCF96C410615CBA` |
| `02-first-visit-os-dark.png` | `848FF3CCE3BA155915AF157522B9608CB3FC89D4D634B121C60C45558784F2C4` |
| `03-live-os-theme-change.png` | `3A77D06B7FF6DED12826424DFF71E4A1BA56E47C89FD85F194F9AC5CFF776989` |
| `04-manual-theme-multitab-sync.png` | `ACC15FB66FDA89FEE036B2B1E53E5B75A9E158E691047C3DB0BDA61AF33819CE` |
| `05-storage-blocked-fallback.png` | `D58A5147F0D7125D24AC757FB71D17142BC691549E51BD6CCDB41BEE58EF6F5D` |
| `06-cookie-conflict-precedence.png` | `DF8EC12BE2E2C7F951CC9B761815789E48CE79F279994E958298087E29AA95B5` |
| `07-csp-verification.png` | `C60C81AC047DBF39EC8AA3837F917FAB9534F4F34C6409449F6A3E62184AA4CC` |
| `08-brand-components-contrast.png` | `FE8EA798080679D41ECECC31FFE8E47ED27A23E2155758F2ED9D22FA34A3149A` |
| `manifest.json` | `501DF3F3B8C4D72A73CB51A86D40614B8DF7D607639F49813E8220F7C7706C56` |
| `server.log` | `E4E563D6C0470B02749FB102C64C7731277F7F253DC78D1EC111C35037B94444` |
| `SHA256SUMS.json` | `331BB55022E39AA592BA666E7FFED7E2F36B7F22CF9D8326CB0071DCAB39237E` |

### 4.3. Sáu (6) Frozen Files (Bảo toàn Nguyên vẹn)
| Đường dẫn frozen file | SHA256 Hash | Trạng thái |
| :--- | :--- | :--- |
| `docs/architecture/phase-5-enterprise-authorization.md` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | Khớp 100% |
| `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | Khớp 100% |
| `docs/roadmap/phase-5-plan.md` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | Khớp 100% |
| `drizzle/meta/_journal.json` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | Khớp 100% |
| `drizzle/meta/0007_snapshot.json` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | Khớp 100% |
| `src/modules/database/schema.ts` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | Khớp 100% |

---

## 5. Giới hạn Kỹ thuật & Bàn giao Codex Review 07

1. **Phạm vi Đo lường Milestone**:
   - Các phép đo first-paint, DCL, và bootstrap được thực hiện bởi Chromium Playwright dựa trên `performance.getEntriesByType("paint")` và `requestAnimationFrame`.
   - Kết quả xác nhận các thuộc tính token (`--bg`, `--ink`, `data-theme`, `classList`) khớp 100% tại các thời điểm quan sát. Tuyên bố chống flash được định nghĩa chuẩn xác theo các mốc đo đạc này, không ngoại suy cho các nền tảng trình duyệt ngoài phạm vi kiểm thử của Gói 2A.
2. **Kỷ luật Ranh giới Gói**:
   - Gói 2A đã hoàn thành 100% mục tiêu nền tảng (Foundation): Tokens, ThemeProvider, Script trước paint có nonce, Logo VietABank SVG Stencil Mask, 8 V-Line Icons, và Verification Harness.
   - Không tự ý triển khai Gói 2B (Sidebar Navigation, History Workspace, Status Badges) hoặc chỉnh sửa giao diện các trang nghiệp vụ (Login, Chat, Admin).
3. **Sẵn sàng Bàn giao**:
   - Toàn bộ source code, test suites, harness, và evidence directory mới đã sẵn sàng.
   - Bàn giao mã nguồn cho Codex tiến hành độc lập thực hiện Review Vòng 07.
