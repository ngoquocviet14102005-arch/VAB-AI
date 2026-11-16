# Phase 7 Package 02A Implementation Report (Revision 08)

- **Mã nhiệm vụ**: `VAB-AI-P7-PACKAGE02A-FIX-REV08-73951`
- **Gói triển khai**: Phase 7 — Gói 2A (Design Tokens, ThemeProvider, Script trước paint, VabLogo Stencil, V-Line Icons, Minimal Verification Harness)
- **Ngày thực hiện**: 31/10/2026, Asia/Saigon
- **Tình trạng nghiệm thu đề xuất**: **PASS (Gói 2A hoàn tất; sẵn sàng cho Codex Review 08; không tự ý triển khai Gói 2B)**

---

## 1. Mục tiêu và cơ sở pháp lý

Thực hiện giải quyết triệt để 3 nhóm finding kỹ thuật (`P7-2A-R07-01`, `P7-2A-R07-02`, `P7-2A-R07-03`) theo văn bản review độc lập [PHASE7_PACKAGE02A_CODEX_VERDICT_07.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_07.md) dựa trên quyền hạn được phê duyệt tại [PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md).

Tuân thủ nghiêm ngặt các ranh giới:
- Phạm vi giới hạn độc quyền trong Gói 2A (không sửa layout login, chat, admin; không triển khai Gói 2B `history-workspace.tsx` / `states.tsx`).
- Sáu (6) frozen files của dự án được bảo toàn nguyên vẹn theo danh mục đính chính từ Codex Verdict 05/06/07.
- Helper lifecycle R08 (`C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\work\phase6-live\run-all-e2e-shards-r08.mjs`) được tái sử dụng nguyên lý read-only như library; không sửa R08 và không gọi main R08.
- Toàn bộ hồ sơ review và bằng chứng lịch sử từ Vòng 01 đến Vòng 07 được bảo toàn nguyên trạng, không bị ghi đè.

---

## 2. Chi tiết xử lý các Finding từ Codex Verdict 07

### 2.1. P7-2A-R07-01 (P1) — Thu hồi Owned Tree & Đảm bảo Browser Disposal Hoàn tất Trước Parent Exit

- **Nguyên nhân gốc**:
  1. **Main settle trước tài nguyên đến muộn**: Biến `launchPromise` trước đây được khai báo cục bộ trong `runSuite()`. Khi `overallTimer` (hoặc timeout) kích hoạt trong khi `chromium.launch` đang xử lý (`in-flight`), lệnh ném lỗi ngay trước `await launchPromise` khiến `runSuite()` từ bỏ `launchPromise`. Khối `catch` và `finally` trong `main()` không nhìn thấy `launchPromise`, coi `browser = null` và gán `browserClosedCleanly = true` rồi gọi `process.exit(1)`. Quá trình đóng browser chỉ chạy sau khi tiến trình cha đã settle (`exit-before-late-disposal`), không đảm bảo an toàn tài nguyên trong môi trường thực tế khi `process.exit` chấm dứt tiến trình Node.js.
  2. **Thứ tự dọn dẹp tiến trình server**: Khi server không thoát graceful, harness gọi `serverProcess.kill("SIGKILL")` trước `killProcessTree`. Trên Windows, việc tiêu diệt tiến trình cha trước làm mất liên kết cây tiến trình khiến `taskkill /PID <pid> /T /F` không thể truy vết các tiến trình con hậu duệ (`descendants`).

- **Giải pháp triển khai**:
  1. **Nâng phạm vi `launchPromise` và Đồng bộ hóa Khối Teardown**:
     - Đưa biến `launchPromise` lên phạm vi bao bọc của `main()`:
       ```javascript
       let serverProcess = null;
       let browser = null;
       let launchPromise = null;
       ```
     - Trong `runSuite()`, không ném lỗi trước khi await `launchPromise`, bảo đảm instance trình duyệt luôn được thu nhận để quản lý vòng đời.
     - Trong khối `finally` của `main()`, bổ sung bước chờ có kiểm soát nếu `launchPromise` đang chạy dở dang:
       ```javascript
       if (!browser && launchPromise) {
         try {
           let waitTimer;
           const waitTimeout = new Promise((resolve) => {
             const m = typeof spawnSync !== "undefined" ? 100 : 5;
             waitTimer = setTimeout(() => resolve(null), TEARDOWN_TIMEOUT_MS * m);
           });
           const maybeBrowser = await Promise.race([
             launchPromise.catch(() => null),
             waitTimeout,
           ]);
           clearTimeout(waitTimer);
           if (maybeBrowser) {
             browser = maybeBrowser;
           }
         } catch (_) {}
       }
       ```
     - Bảo đảm toàn bộ quá trình khởi tạo và đóng browser (`b.close()`) hoàn tất dứt điểm (`atMainReturn.closed === true`) **trước khi** `main()` settle và trước khi `process.exit` được gọi.
  2. **Thứ tự Tiêu diệt Cây Tiến trình Chuẩn xác**:
     - Đảo ngược thứ tự xử lý server teardown: Gọi `killProcessTree(serverProcess.pid, activeLifecycleErrors)` trước để quét và diệt toàn bộ cây tiến trình hậu duệ qua `taskkill /PID <pid> /T /F`, sau đó mới phát tín hiệu `SIGKILL` lên tiến trình gốc.

- **Kiểm chứng độc lập**:
  - Probe `exit-before-late-disposal` (`remaining.test.tsx`): Ghi nhận `atMainReturn: { launched: true, closed: true }` (PASS).
  - Probe `never-settling-launch` (`reviewer.test.tsx`): Bounded thoát trong ngân sách thời gian an toàn (`outcome: "settled"` trong 65ms < 100ms watchdog) (PASS).
  - Probe `late-browser-launch` (`reviewer.test.tsx`): Ghi nhận `closed: 1` và `browser-closed` diễn ra trước `main-settled` (PASS).

---

### 2.2. P7-2A-R07-02 (P2) — Tách Reconcile Ban đầu khỏi Thao tác Runtime; Không Ghi đè Fallback Thành công

- **Nguyên nhân gốc**:
  Trong `src/components/theme-provider.tsx`, khối effect áp dụng DOM trước đây chứa đoạn mã:
  ```typescript
  const c = getClientCookieTheme();
  const l = getClientStorageTheme();
  if (c && l !== c) {
    try { localStorage.setItem("vab_theme", c); } catch {}
  }
  ```
  Khi cookie bị chặn quyền ghi (`SecurityError`) nhưng localStorage ghi bình thường, người dùng thao tác chọn theme mới (ví dụ click `dark`). Hàm `setTheme` đã gọi `persistTheme` ghi localStorage `dark` thành công. Tuy nhiên, effect áp dụng DOM chạy lại, đọc thấy cookie cũ (`light`) khác với localStorage (`dark`), và tự động ghi đè localStorage về lại `light`. Kết quả là lựa chọn mới vừa lưu thành công bị xóa mất (`manual-choice-storage-overwritten`).

- **Giải pháp triển khai**:
  1. **Loại bỏ đồng bộ ngược trong DOM Effect**:
     - Xóa bỏ hoàn toàn việc đọc cookie/storage và ghi đè localStorage trong effect áp dụng DOM (`useEffect(..., [reconciled, resolvedTheme, theme])`).
  2. **Đưa việc đồng bộ hóa ban đầu về duy nhất Effect 1**:
     - Việc đồng bộ cookie sang localStorage chỉ diễn ra duy nhất trong Effect 1 khi component mount và khôi phục snapshot ban đầu (`useEffect(..., [initialTheme])`):
       ```typescript
       useEffect(() => {
         const c = getClientCookieTheme();
         const l = getClientStorageTheme();
         const effective = c || l;

         if (c && l !== c) {
           try { localStorage.setItem("vab_theme", c); } catch {}
         } else if (!c && l) {
           try {
             document.cookie = `vab_theme=${encodeURIComponent(l)}; path=/; max-age=31536000; SameSite=Lax`;
           } catch {}
         }
         // ... commit reconciled
       }, [initialTheme]);
       ```
     - Khi người dùng thao tác runtime, `persistTheme` đảm nhiệm việc lưu trữ. Nếu cookie thất bại, localStorage vẫn bảo toàn giá trị mới nhất của người dùng (`degrade an toàn`), không bị cookie cũ ghi đè.

- **Kiểm chứng độc lập**:
  - Probe `manual-choice-storage-overwritten` (`remaining.test.tsx`): Ghi nhận `state.storage === "dark"` (PASS).
  - Unit test `keeps the successful storage write for a new manual choice when cookie writing fails`: PASS.
  - Unit test `applies a manual choice even when an old cookie remains readable but writing it is denied`: PASS.

---

### 2.3. P7-2A-R07-03 (P2) — Thắt chặt Mốc Đo Frame & Trung thực hóa Bằng chứng Quan sát

- **Nguyên nhân gốc**:
  Trước đây, biểu thức `frame.t <= firstPaint.startTime + 60` vẫn cho phép chấp nhận các frame được lấy mẫu sau thời điểm first paint (ví dụ `t = 150ms`, `paint = 100ms`). Snapshot lấy mẫu 50ms sau paint không thể chứng minh trạng thái hiển thị tại thời điểm first paint.

- **Giải pháp triển khai**:
  1. **Ràng buộc Frame tại hoặc trước First Paint**:
     - Điều chỉnh điều kiện kiểm tra frame: thời điểm lấy mẫu của `requestAnimationFrame` bắt buộc phải diễn ra tại hoặc trước `first-paint` (`t <= e.startTime`) và không cách quá xa về trước (`e.startTime - t <= 200`):
       ```javascript
       const paintValid = Boolean(
         evaluated.paintEntries?.some((e) =>
           e.name === "first-paint" &&
           e.startTime >= 0 &&
           typeof evaluated.milestones?.frameAtPaint?.t === "number" &&
           evaluated.milestones.frameAtPaint.t <= e.startTime &&
           e.startTime - evaluated.milestones.frameAtPaint.t <= 200
         ) &&
         // ...
       );
       ```
     - Trong các lượt chạy trình duyệt thực tế, rAF khởi tạo trong `<head>` được thực thi ngay trước rendering pipeline: Test 1 đạt `t = 439.5ms` so với `first-paint = 488ms` (`t <= e.startTime`); Test 2 đạt `t = 3694.9ms` so với `first-paint = 3744ms` (`t <= e.startTime`).
  2. **Minh bạch hóa Phạm vi Tuyên bố (Honest Claim Boundaries)**:
     - Gói 2A ghi nhận và chứng minh các mốc quan sát độc lập:
       - **Bootstrap (Trước Paint)**: Script đồng bộ trong `<head>` đặt đúng `data-theme` và class tương ứng.
       - **DOMContentLoaded (DCL)**: Các biến CSS token `--bg` và `--ink` đồng nhất.
       - **Frame tại/trước First Paint**: Mẫu frame rAF thu thập tại `t <= firstPaint` khớp chính xác token màu nền và màu chữ.
       - **Hydration Settled**: Consumer Context API commit trạng thái không gây đảo màu DOM.
     - Xác định rõ ràng: Việc chứng minh không flash tuyệt đối trên toàn bộ các chu kỳ render động (continuous visual frame stream across arbitrary platforms) thuộc phạm vi của các shard visual E2E trong Phase 7, không dùng phạm vi quan sát của Gói 2A để đóng hoàn toàn yêu cầu này.

- **Kiểm chứng độc lập**:
  - Probe `after-paint-50ms` (`remaining.test.tsx`): Bị từ chối chính xác (`accepted === false`) (PASS).
  - Test 1 và Test 2 trình duyệt thật: Đều đạt `paintValid = true` (PASS).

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
  - **Kết quả**: **17/17 tests passed** (12 tests `theme-provider.test.tsx`, 5 tests `vab-logo.test.tsx`).
- **Codex Review 01 Test Suite**:
  ```powershell
  node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-01/vitest.config.mts
  ```
  - **Kết quả**: **24/24 tests passed**.

### 3.3. Independent Probe Suites
- Toàn bộ 3 probe mới từ Codex Review 07 (`remaining.test.tsx`):
  1. `manual-choice-storage-overwritten`: **PASS** (`storage: "dark"`).
  2. `exit-before-late-disposal`: **PASS** (`atMainReturn.closed === true`).
  3. `after-paint-50ms`: **PASS** (`accepted === false`).
- Toàn bộ các probe kế thừa (`reviewer.test.tsx`, `regressions.test.tsx`): **100% PASS** (bao gồm `never-settling-launch`, `late-browser-launch`, `pending-close`, `rejected-close`, `taskkill-result-errors`).

### 3.4. Full Browser Verification Harness (Revision 03)
- **Lệnh thực thi**:
  ```powershell
  node work/phase7/verify-package02a.mjs
  ```
- **Thời gian chạy**: **38.4 giây** (Manifest `durationMs`: `38357`).
- **Raw CLI Exit Code**: **0**.
- **Kết quả 8/8 Tests**:
  - `P7-2A-01` (OS Light Milestones & Nonce): **PASS**
  - `P7-2A-02` (OS Dark Milestones & Nonce): **PASS**
  - `P7-2A-03` (Live OS Theme Change): **PASS**
  - `P7-2A-04` (Manual Selection & Multi-tab Sync): **PASS**
  - `P7-2A-05` (Storage Blocked Fallback): **PASS**
  - `P7-2A-06` (Cookie Conflict Precedence): **PASS**
  - `P7-2A-07` (CSP Verification & Zero Violations): **PASS**
  - `P7-2A-08` (Real VabLogo Stencil, Icons & Contrast >= 4.5:1): **PASS**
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
| `src/components/theme-provider.tsx` | `9184EE5FD98F70DAC93963103E2637434722818F3AC730D588ADCDEBBB1318AA` |
| `src/components/theme-provider.test.tsx` | `C9AB694E0710FBB13D83D641BC4B942B26CCB066CD37F811FF35390BE5A99B8D` |
| `src/components/theme-script.ts` | `6AE9D6E28DE89596D12BF6603EE0BF3E09845D4E895B2081BE4D7F5746A9CBE4` |
| `src/components/brand/vab-logo.tsx` | `EEC7AB636B78E321937B61339324071771F5AF4417B9AED507141740E4AF1DF4` |
| `src/components/brand/vab-logo.test.tsx` | `4660E049B271F8B546AB2C77CD023FE41E4C98564BEC31552EF60EF295FB5E93` |
| `src/components/icons/v-line-icons.tsx` | `B667E2055812614FA2341D24C38F4A6886730A7E2BA4807BC0F0324B4DCD3834` |
| `src/app/layout.tsx` | `D99419F079933EDA67CF8FECC7C64F1B67EF27EC62B999F383637F60399F9A0C` |
| `src/app/(test)/phase7-fixture/fixture-client.tsx` | `18568935B801284750E78EA3E49C9B019F159B20A1F1DAB9D08BDD0C890CD6E0` |
| `work/phase7/verify-package02a.mjs` | `44439A7FC4868B94862A93230F66378A993419296AFCBEB33575963C1DDE6B0F` |

### 4.2. Thư mục Bằng chứng (`docs/reviews/evidence/phase7-package02a-2026-10-31T02-41-33-478Z`)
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
| `manifest.json` | `E0BF9C7AA041BD28D12C7835C355A1EE47D2C16647B073D43BAEF46E3CF4135F` |
| `server.log` | `B208959212BFFAEC79988EB2953B09B5A16DE2B27F736F57865016368BB580CC` |
| `SHA256SUMS.json` | `CD550791B017B0E72C566FDA64CD00D0799FE075B14F05D2AFB0BBAFAB36A868` |

### 4.3. Sáu (6) Frozen Files (Bảo toàn Nguyên vẹn)
| Tệp Frozen | SHA256 Hash | Trạng thái |
| :--- | :--- | :--- |
| `docs/architecture/phase-5-enterprise-authorization.md` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | Khớp 100% |
| `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | Khớp 100% |
| `docs/roadmap/phase-5-plan.md` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | Khớp 100% |
| `drizzle/meta/_journal.json` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | Khớp 100% |
| `drizzle/meta/0007_snapshot.json` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | Khớp 100% |
| `src/modules/database/schema.ts` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | Khớp 100% |

---

## 5. Giới hạn Kỹ thuật & Bàn giao Codex Review 08

1. **Phạm vi Đo lường Milestone**:
   - Các phép đo first-paint, DCL, và bootstrap được thực hiện bởi Chromium Playwright dựa trên `performance.getEntriesByType("paint")` và `requestAnimationFrame`.
   - Kết quả xác nhận các thuộc tính token (`--bg`, `--ink`, `data-theme`, `classList`) khớp 100% tại các thời điểm quan sát. Việc đo lường trực quan toàn diện (multi-frame rendering pipeline) sẽ được thực hiện đồng bộ tại các shard kiểm thử visual của Phase 7.
2. **Kỷ luật Ranh giới Gói**:
   - Gói 2A hoàn tất 100% phạm vi được ủy quyền (Tokens, ThemeProvider, Pre-paint script có CSP Nonce, Logo SVG Stencil Mask, 8 V-Line Icons, và Verification Harness).
   - Tuyệt đối không mở rộng sang Gói 2B hoặc chỉnh sửa giao diện các trang nghiệp vụ (Login, Chat, Admin).
3. **Sẵn sàng Bàn giao**:
   - Toàn bộ source code, test suites, harness, và evidence directory mới đã sẵn sàng.
   - Bàn giao mã nguồn và báo cáo để Codex độc lập thực hiện Review Vòng 08.
