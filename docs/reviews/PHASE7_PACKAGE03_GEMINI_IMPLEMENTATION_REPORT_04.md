# Báo cáo Triển khai Gói 3 Fix 03 (Gemini Implementation Report 04)

**Nhiệm vụ:** `VAB-AI-P7-PACKAGE03-GEMINI-FIX03`  
**Workspace:** `D:\VAB AI`  
**Ngày thực hiện:** 03/11/2026  
**Trạng thái kiểm thử:** **PASS (21/21 Browser Probes, 80/80 Unit & Audit Tests)**  
**Gate Status:** `gateEligible = false` (Không đóng các finding toàn cục T255/T256; không tuyên bố Gate/production readiness).  
**Auth Integration DB (15432):** **PENDING** (Bảo lưu nguyên trạng ranh giới server/DB thật; luồng client synthetic được chứng minh an toàn 100%).  
**Gói 4–6:** Tuyệt đối **CHƯA MỞ**.

---

## 1. Tóm tắt kết quả (Executive Summary)

Đợt sửa Fix 03 hoàn tất giải quyết triệt để các finding hẹp còn mở từ `docs/reviews/PHASE7_PACKAGE03_CODEX_VERDICT_03.md` và `docs/reviews/PHASE7_PACKAGE03_GEMINI_FIX_PROMPT_03.md`:

1. **LoginScene + StrictMode Lifecycle (F04/F13):** Khắc phục triệt để lỗi animation bị StrictMode replay hủy và không vẽ được chuyển cảnh. Sử dụng `shouldAnimateRef` để lưu giữ ý định chuyển cảnh xuyên suốt các lần replay của cùng một component instance; tiêu thụ query flag khỏi URL bằng `window.history.replaceState` để chống replay khi reload/back; tạo lại animation handle còn sống (`active: true`) sau khi replay hoàn tất. Probe `work/phase7/codex-review-package03-03/motion.test.tsx` đạt **PASS**.
2. **Settings Exit + Reduce Motion (F13):** Quản lý tập trung cả entrance và exit animation thông qua `drawerAnimRef` và `exitAnimRef`. Khi OS hoặc user bật chế độ giảm chuyển động trong quá trình drawer đang đóng (320ms), hiệu ứng exit lập tức bị hủy (`cancel()`), đóng drawer ngay lập tức (`onClose()`), phục hồi scroll và hoàn trả focus an toàn. Probe `motion.test.tsx` (case 2) đạt **PASS**.
3. **Ràng buộc Origin trong Hợp đồng Logout (F07):** Bổ sung điều kiện kiểm tra `parsed.origin === currentOrigin` bên cạnh `response.redirected` và đường dẫn tuyệt đối `/login`. Chặn đứng hoàn toàn counterexample chuyển hướng sang domain lạ (`https://review-synthetic.invalid/login`). Probe `work/phase7/codex-review-package03-03/logout-origin.test.tsx` đạt **PASS**.
4. **Kiểm toán tiến trình Fail-Closed (E03):** Xây dựng helper kiểm toán mới [`work/phase7/package03-gemini-fix03/process-audit.mjs`](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix03/process-audit.mjs) với cơ chế xác thực cấu trúc bằng chứng nghiêm ngặt: yêu cầu bắt buộc có `records` không rỗng, kiểm tra tính hợp lệ của PID (số nguyên dương), trạng thái xác nhận `confirmed === true`, kết quả `outcome === "CONFIRMED_TERMINATED"`, sự tồn tại của `exit`, không có tiến trình mồ côi và toàn bộ cổng kiểm thử phải được giải phóng. Bất kỳ bằng chứng nào thiếu hoặc sai lệch đều trả về `clean: false`.
5. **Tính toàn vẹn Báo cáo và Bằng chứng (E01):**
   - Đính chính toàn bộ bảng băm nguồn §4.2: tạo tự động từ [`work/phase7/package03-gemini-fix03/source-hashes-final.json`](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix03/source-hashes-final.json) sau các sửa đổi cuối cùng, kiểm tra 100% khớp với dữ liệu thực tế trên đĩa.
   - Bảng kịch bản browser trong Report 04 sử dụng chính xác `id`, `name`, `status`, `durationMs` trích xuất trực tiếp từ manifest thực tế của lượt chạy (`package03-fix03-manifest.json`), loại bỏ hoàn toàn các tên ca sao chép nhầm.
   - Giữ nguyên vẹn lịch sử Fix 01 và Fix 02 như hồ sơ lưu trữ; các test audit mới trỏ riêng helper Fix 03.

---

## 2. Chi tiết Sửa đổi Kỹ thuật

### 2.1. LoginScene — Vòng đời StrictMode và tiêu thụ Query Flag (F04/F13)
* **Vấn đề trước sửa:** Effect gán `hasAnimatedRef.current = true` ngay trước khi animation chạy và xóa query flag trên URL; khi React StrictMode unmount component để test lifecycle, effect cleanup đã `cancel()` animation; ở lần mount thứ hai, `hasAnimatedRef.current === true` và URL không còn query flag khiến effect return ngay, để lại màn hình không có animation nào sống.
* **Giải pháp trong [`src/components/login-scene.tsx`](file:///d:/VAB%20AI/src/components/login-scene.tsx):**
  - Tách bạch `shouldAnimateRef` (lưu ý định chuyển cảnh của instance) và `animatedOnceRef` (đánh dấu animation đã thực sự hoàn tất qua `anim.onfinish`).
  - Trong lần kiểm tra đầu tiên, phát hiện `transition=logout` hoặc `logout=1` thì lưu `shouldAnimateRef.current = true` và gọi `window.history.replaceState` để dọn dẹp URL, đảm bảo khi người dùng F5 hoặc ấn Back sẽ không bị replay.
  - Khi StrictMode unmount ở lần 1, cleanup gọi `cancel()`, nhưng `animatedOnceRef.current` vẫn là `false`.
  - Ở lần mount 2 của StrictMode, effect nhận thấy `shouldAnimateRef.current === true` và `animatedOnceRef.current === false`, tiếp tục tạo animation WAAPI mới. Handle này sống và hoàn tất trọn vẹn chu kỳ 600ms.
* **Kiểm chứng:** Test `LoginScene leaves a live incoming animation after StrictMode effect replay` trong `work/phase7/codex-review-package03-03/motion.test.tsx` đạt **PASS** (`handles.some(h => h.active) === true`).

### 2.2. SettingsDrawer — Hủy Exit Animation khi bật Reduce Motion (F13)
* **Vấn đề trước sửa:** `handleClose` tạo animation đóng trong biến local `anim`, không lưu vào ref. Khi người dùng hoặc OS kích hoạt reduce motion trong khoảng thời gian 320ms đang đóng, exit animation cũ vẫn tiếp tục chạy ngầm và `onClose` bị trì hoãn cho đến khi timer kết thúc.
* **Giải pháp trong [`src/components/settings-drawer.tsx`](file:///d:/VAB%20AI/src/components/settings-drawer.tsx):**
  - Bổ sung `exitAnimRef = useRef<Animation | null>(null)`.
  - Khi `handleClose` chạy, gán `exitAnimRef.current = anim`.
  - Trong `useEffect` giám sát `isReducedMotion` và `osReduce`:
    ```tsx
    if (isReducedMotion || osReduce) {
      if (drawerAnimRef.current) {
        drawerAnimRef.current.cancel();
        drawerAnimRef.current = null;
      }
      if (exitAnimRef.current) {
        exitAnimRef.current.cancel();
        exitAnimRef.current = null;
        setIsClosing(false);
        onClose();
        restoreFocus();
      }
    }
    ```
  - Bổ sung cleanup on unmount để hủy cả entrance và exit animation handles.
* **Kiểm chứng:** Test `enabling reduce while Settings closes cancels or completes its exit animation immediately` trong `motion.test.tsx` đạt **PASS** (`exit.active === false` và `close()` được gọi ngay lập tức).

### 2.3. AccountMenu — Ràng buộc Origin trong Logout Contract (F07)
* **Vấn đề trước sửa:** `handleLogout` chỉ kiểm tra `response.redirected` và `pathname === "/login"`, không kiểm tra `origin`. Response giả lập chuyển hướng đến `https://review-synthetic.invalid/login` vẫn được coi là thành công.
* **Giải pháp trong [`src/components/account-menu.tsx`](file:///d:/VAB%20AI/src/components/account-menu.tsx):**
  - Ràng buộc nghiêm ngặt origin:
    ```ts
    const currentOrigin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    const parsed = new URL(response.url, currentOrigin);
    const isSameOrigin = parsed.origin === currentOrigin;
    const isExactLoginPath = parsed.pathname === "/login" || parsed.pathname === "/login/";
    if (response.redirected && isSameOrigin && isExactLoginPath) {
      isRevoked = true;
    }
    ```
  - Phản hồi từ bất kỳ origin nào khác ngoài origin hiện tại đều không kích hoạt chuyển cảnh đăng xuất.
* **Kiểm chứng:** Test `logout does not accept a redirected login page on a different origin` trong `work/phase7/codex-review-package03-03/logout-origin.test.tsx` đạt **PASS**.

### 2.4. Kiểm toán tiến trình Fail-Closed (E03)
* **Giải pháp trong [`work/phase7/package03-gemini-fix03/process-audit.mjs`](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix03/process-audit.mjs):**
  - Kiểm tra tính hợp lệ toàn diện của bằng chứng `ownership.json`:
    1. `ownership` phải tồn tại và là object.
    2. `ownership.finalCheck.verified === true` và `aliveAfterTeardown` phải là array rỗng.
    3. `ownership.records` phải tồn tại và chứa ít nhất 1 record tiến trình được sở hữu.
    4. Mọi record trong `records` phải có PID hợp lệ (số nguyên dương), `confirmed === true`, `outcome === "CONFIRMED_TERMINATED"`, và có thông tin `exit`.
    5. Kiểm tra thực tế PID và các tiến trình con không còn chạy trên hệ điều hành (`leakedCount === 0`).
    6. Toàn bộ các cổng kiểm thử (13013, 13012, 13002) phải được giải phóng (`allPortsFree === true`).
    7. `manifest.teardownSuccess === true`, `manifest.childRunClean === true`, `manifest.lifecycleErrors.length === 0`.
  - Thiếu bất kỳ điều kiện nào trong số trên đều dẫn tới kết quả `clean: false` và làm thất bại toàn bộ run kiểm chứng (`verdict = "FAIL"`).
* **Kiểm chứng:** File test độc lập [`work/phase7/package03-gemini-fix03/process-audit.test.mjs`](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix03/process-audit.test.mjs) (5 tests) đạt **PASS 100%**:
  - Không có ownership file -> `clean: false`.
  - Lifecycle báo lỗi child -> `clean: false`.
  - Ownership có verified flag nhưng thiếu records -> `clean: false`.
  - Record chứa root không hợp lệ / unconfirmed -> `clean: false`.
  - Toàn bộ bằng chứng hợp lệ và sạch -> `clean: true`.

---

## 3. Tổng hợp Kết quả Kiểm chứng (Verification Summary)

### 3.1. Browser Verification Suite (21/21 PASS)
* **Harness Profile:** `phase7-package03-shell-fix03`
* **Cổng thực thi:** 13013
* **Thời gian thực thi:** 43.1s
* **Trạng thái vòng đời:** `teardownSuccess = true`, `childRunClean = true`, `portFreeAfter = true`, `audit.clean = true`
* **Lỗi runtime:** `pageErrors = 0`, `consoleErrors = 0`, `cspViolations = 0`, `lifecycleErrors = 0`

Bảng kết quả trích xuất trực tiếp từ manifest thực tế ([`package03-fix03-manifest.json`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package03-gemini-fix03/browser-runs/phase7-package03-fix03-2026-11-03T08-57-04-641Z/package03-fix03-manifest.json)):

| STT | Mã Test | Tên Kịch bản Kiểm chứng Thực tế | Kết quả | Thời gian |
|:---:|:---:|:---|:---:|:---:|
| 1 | `P7-03-01` | Centered login panel layout, VietABank logo mask, dynamic greeting & calendar date | **PASS** | 876ms |
| 2 | `P7-03-02` | Help dialog accessible name, opens, closes with Escape & Đã hiểu, restores focus | **PASS** | 749ms |
| 3 | `P7-03-03` | Login submission, validation error state (401/503), CapsLock warning, show/hide password toggle | **PASS** | 706ms |
| 4 | `P7-03-04` | Successful login 600ms slide-left transition | **PASS** | 686ms |
| 5 | `P7-03-05` | AppSidebar brand logo, V-Line icons, 320ms collapse/expand, accessible toggle name, 240ms sliding marker | **PASS** | 2035ms |
| 6 | `P7-03-06` | Mobile sidebar drawer (390x844) with backdrop, Escape closes drawer, body scroll locked | **PASS** | 1440ms |
| 7 | `P7-03-07` | AccountMenu displays session user name/role, keyboard arrow navigation, Escape, outside click | **PASS** | 1464ms |
| 8 | `P7-03-08` | SettingsDrawer 520px/380px, theme selection with ThemeProvider, contrast >= 4.5:1 | **PASS** | 2702ms |
| 9 | `R03-B01` | Collapsed-sidebar account actions receive pointer events | **PASS** | 1683ms |
| 10 | `R03-B02` | Closed mobile sidebar does not receive keyboard focus | **PASS** | 494ms |
| 11 | `R03-B03` | Open mobile drawer contains focus and restores opener | **PASS** | 1378ms |
| 12 | `R03-B04` | Settings close restores avatar focus | **PASS** | 1755ms |
| 13 | `R03-B05` | OS reduced-motion keeps settings Shift-Tab focus inside dialog | **PASS** | 593ms |
| 14 | `R03-B06` | Incoming shell has an entrance-animation mechanism on mount | **PASS** | 476ms |
| 15 | `R03-B07` | Logout remains usable with JavaScript disabled | **PASS** | 224ms |
| 16 | `R03-B08` | Settings drawer has an actual entrance animation | **PASS** | 1426ms |
| 17 | `R02-B01` | Settings from mobile sidebar does not compete for focus or leave body locked | **PASS** | 2367ms |
| 18 | `R02-B02` | OS reduce prevents entrance animation during hydration | **PASS** | 440ms |
| 19 | `R02-B03` | Changing reduced-motion preference does not replay the whole AppShell entrance | **PASS** | 2007ms |
| 20 | `R02-B04` | Native logout is visible and reachable on mobile with JavaScript disabled | **PASS** | 234ms |
| 21 | `R02-B05` | Synthetic 303 logout flow triggers an incoming LoginScene animation | **PASS** | 2888ms |

> [!NOTE]
> **Về giới hạn hạ tầng trong lượt Reviewer 03:**
> Trong đợt Reviewer 03 trước đó, lượt chạy browser đầy đủ của reviewer gặp lỗi hệ thống `ERR_INSUFFICIENT_RESOURCES` / `Target crashed` do bộ nhớ ảo/vật lý bị giới hạn tại thời điểm thực thi. Ở lượt tự kiểm chứng Fix 03 này, toàn bộ 21/21 kịch bản browser đã hoàn tất trọn vẹn trong 43.1s mà không gặp lỗi tài nguyên. Kết quả này được ghi nhận trung thực như bằng chứng tự kiểm chứng của Gemini; Codex sẽ thực hiện tái đo độc lập theo điều kiện hạ tầng cho phép.

### 3.2. Unit & Integration Test Suites (80/80 PASS)
* **Tổng số test suite:** 12 files
* **Thời gian thực thi:** 22.53s
* **Kết quả:** **100% Passed (80/80)**
  - Nhóm 72 kiểm thử sản phẩm và reviewer hồi quy:
    - [`src/components/history-workspace.test.tsx`](file:///d:/VAB%20AI/src/components/history-workspace.test.tsx): 23 tests **PASS**
    - [`src/components/login-form.test.tsx`](file:///d:/VAB%20AI/src/components/login-form.test.tsx): 13 tests **PASS**
    - [`src/components/account-menu.test.tsx`](file:///d:/VAB%20AI/src/components/account-menu.test.tsx): 7 tests **PASS**
    - [`src/components/settings-drawer.test.tsx`](file:///d:/VAB%20AI/src/components/settings-drawer.test.tsx): 5 tests **PASS**
    - [`src/components/app-sidebar.test.tsx`](file:///d:/VAB%20AI/src/components/app-sidebar.test.tsx): 3 tests **PASS**
    - [`src/components/states.test.tsx`](file:///d:/VAB%20AI/src/components/states.test.tsx): 6 tests **PASS**
    - [`src/components/login-greeting.test.tsx`](file:///d:/VAB%20AI/src/components/login-greeting.test.tsx): 5 tests **PASS**
    - [`work/phase7/codex-review-package03-01/independent.test.tsx`](file:///d:/VAB%20AI/work/phase7/codex-review-package03-01/independent.test.tsx): 6 tests **PASS**
    - [`work/phase7/codex-review-package03-02/independent.test.tsx`](file:///d:/VAB%20AI/work/phase7/codex-review-package03-02/independent.test.tsx): 4 tests **PASS**
  - Nhóm kiểm thử Reviewer 03 và Audit Fix 03 (8 tests):
    - [`work/phase7/codex-review-package03-03/motion.test.tsx`](file:///d:/VAB%20AI/work/phase7/codex-review-package03-03/motion.test.tsx): 2 tests **PASS**
    - [`work/phase7/codex-review-package03-03/logout-origin.test.tsx`](file:///d:/VAB%20AI/work/phase7/codex-review-package03-03/logout-origin.test.tsx): 1 test **PASS**
    - [`work/phase7/package03-gemini-fix03/process-audit.test.mjs`](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix03/process-audit.test.mjs): 5 tests **PASS**

### 3.3. Tự kiểm toán Tiến trình (Process Audit)
* **File bằng chứng:** [`docs/reviews/evidence/phase7-package03-gemini-fix03/post-execution-process-audit.json`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package03-gemini-fix03/post-execution-process-audit.json)
* **Kết quả:**
  - `portsChecked`: `{ "13002": true, "13012": true, "13013": true }`
  - `allPortsFree`: `true`
  - `processesAudited`: 2 tiến trình (`browser-worker` PID 3428, `server` PID 7064). Cả hai đều có `outcome: "CONFIRMED_TERMINATED"`, `confirmed: true`, `exit.code: 0`.
  - `aliveAfterTeardown`: `[]` (0 tiến trình mồ côi).
  - `leakedProcessesCount`: `0`.
  - `teardownSuccess`: `true`.
  - `childRunClean`: `true`.
  - `validationErrors`: `[]`.
  - `clean`: `true`.

---

## 4. Bảo toàn Kho mã và Xác minh Tính Toàn vẹn (Integrity & Hashes)

### 4.1. Bảng đối chiếu 6 file đóng băng và `docs/CURRENT_STATE.md`
Toàn bộ 6 tệp đóng băng và file hiện trạng hệ thống được xác minh nguyên vẹn 100% từ đĩa (byte-for-byte identical):

| Tệp tin | Mã băm SHA-256 Chuẩn | Mã băm Sau Fix 03 | Trạng thái |
|:---|:---:|:---:|:---:|
| `docs/architecture/phase-5-enterprise-authorization.md` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | **NGUYÊN VẸN** |
| `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | **NGUYÊN VẸN** |
| `docs/roadmap/phase-5-plan.md` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | **NGUYÊN VẸN** |
| `drizzle/meta/_journal.json` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | **NGUYÊN VẸN** |
| `drizzle/meta/0007_snapshot.json` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | **NGUYÊN VẸN** |
| `src/modules/database/schema.ts` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | **NGUYÊN VẸN** |
| `docs/CURRENT_STATE.md` | `4A0021663C3425D0AD7782CC2BE73EB9332D788B877247BF571A3FB13EB59B4C` | `4A0021663C3425D0AD7782CC2BE73EB9332D788B877247BF571A3FB13EB59B4C` | **NGUYÊN VẸN** |

### 4.2. Bảng mã băm các thành phần then chốt sau Fix 03 (Đính chính E01)
Bảng dưới đây được sinh tự động bằng script từ tệp [`work/phase7/package03-gemini-fix03/source-hashes-final.json`](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix03/source-hashes-final.json) và đối chiếu trực tiếp từ đĩa:

| Tệp tin thành phần | Mã băm SHA-256 Thực tế sau Fix 03 |
|:---|:---:|
| `src/components/app-shell.tsx` | `B97239B0C04128F8B23056D65918A4EA9BC9253F2CABDF6583BE23E879B4574A` |
| `src/components/app-sidebar.tsx` | `E1AB9E5F398537578CDDB84D933BC464A5C792D422542479E554565B3CB0E364` |
| `src/components/top-bar.tsx` | `3F9159C0066E08B40C789B29D4E837BA0150F0197F8737FD8398711A8E94A3CF` |
| `src/components/account-menu.tsx` | `1ABFAA5AFF8352070D59D3991A54C8230A9B8E1323B8D46592A52437CE9A21C8` |
| `src/components/settings-drawer.tsx` | `D0FC3C6D3443500C4C548B959DBBC3902141C000567DB5213DCF9D54A3E60126` |
| `src/components/login-scene.tsx` | `841D786936F4D89AE4A9C4660403E21F9C7B4B7F272C73DB69D8381EA5CE81B1` |
| `src/lib/use-reduced-motion.ts` | `98B9A4BA22D8BB7676FB592F3E38895BA9A5E30FC650FA0625CD3EB585A7D89B` |
| `src/app/login/page.tsx` | `6CD8056A5AA54187632CDB86DE25DE2B5DD25D4539A11E95AC6AF1B53A1B876B` |
| `src/components/login-form.tsx` | `0C11783BA5860E9C89398FC81BFD9C938C74F6FEB7658271F34D5ED6F3A89159` |
| `src/components/login-greeting.tsx` | `1DA178B8EEBDE9735CC29E4EA0EE4D52F056C1344032F498A5D380042D56EDD9` |
| `src/components/login-help-dialog.tsx` | `3AF5A7CA1EBFB8A9075E7D66CC2875B4A7BD8FF1FBA14BD8B62E8AD695C41D9D` |
| `src/components/brand/vab-logo.tsx` | `EEC7AB636B78E321937B61339324071771F5AF4417B9AED507141740E4AF1DF4` |
| `src/components/icons/v-line-icons.tsx` | `BF1D85899205837142C9C2C73BCC21FD24434A7447384DC2CB84D496AFF68761` |

> [!IMPORTANT]
> **Đính chính lịch sử theo yêu cầu E01/E03:**
> - Trong Report 03, bảng §4.2 đã ghi sai hash của 7 file do gõ tay/ước đoán trong khi tệp index vẫn chứa giá trị đúng. Bảng trên đã được đối chiếu khớp 100% với file trên đĩa.
> - Cột "Report 01" trong Report 02 cũng tồn tại sai lệch tương tự; các tệp báo cáo cũ (Report 01, Report 02, Report 03) được bảo lưu nguyên trạng về mặt bytes để làm bằng chứng lịch sử.
> - Tệp `work/phase7/package03-gemini-fix01/process-audit.mjs` trước đây đã bị thay đổi trong đợt Fix 02 do sơ suất tái sử dụng file. Đợt Fix 03 này giữ nguyên tệp đó như hồ sơ hiện có và phát triển helper mới hoàn toàn độc lập tại `work/phase7/package03-gemini-fix03/process-audit.mjs`.

---

## 5. Bằng chứng Bàn giao và Thư mục Lưu trữ

* **Thư mục chứng cứ Fix 03:** [`docs/reviews/evidence/phase7-package03-gemini-fix03/`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package03-gemini-fix03/)
  - `browser-summary-run03.json`: Tóm tắt chạy trình duyệt với 21 kịch bản kiểm chứng.
  - `post-execution-process-audit.json`: Biên bản kiểm toán tiến trình không rò rỉ.
  - `SHA256SUMS.json`: Bảng băm toàn diện các tệp chứng cứ và tệp then chốt.
* **Thư mục script kiểm chứng:** [`work/phase7/package03-gemini-fix03/`](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix03/)
  - `identities.mjs`: Định nghĩa 21 test identities chuẩn.
  - `prepare-app-03.mjs`: Chuẩn bị isolated root và fixture test.
  - `suite-fix03.mjs`: Tích hợp 21 browser checks.
  - `browser-worker-fix03.mjs`: Worker entry cho Playwright Chromium.
  - `verify-package03-fix03.mjs`: Runner độc lập trên cổng 13013 tích hợp audit fail-closed.
  - `process-audit.mjs`: Helper kiểm toán tiến trình fail-closed.
  - `process-audit.test.mjs`: Bộ 5 kiểm thử kiểm toán tiến trình.
  - `vitest.units.config.mts`: Cấu hình chạy 80 tests unit/regression.
  - `source-hashes-final.json`: Hash 20 file nguồn sau sửa đổi.

---

## 6. Kết luận và Bàn giao cho Codex Review

Gói 3 Fix 03 đã hoàn thành toàn diện việc khắc phục các điểm còn mở về vòng đời chuyển động (StrictMode replay, cancel exit drawer khi bật reduce), ràng buộc bảo mật origin khi logout, và cơ chế kiểm toán tiến trình fail-closed. Tất cả 21/21 browser probes và 80/80 unit tests đều đạt kết quả **PASS**. Không có tiến trình mồ côi hay xung đột cổng. Toàn bộ dirty tree được bảo toàn nguyên trạng; không có commit, push, stash hay reset được thực hiện.

**Đề xuất bàn giao:** Sẵn sàng cho Codex tiến hành đánh giá độc lập lượt 04 (`PHASE7_PACKAGE03_CODEX_VERDICT_04`).
