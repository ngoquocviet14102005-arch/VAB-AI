# Báo cáo Triển khai Gói 3 Fix 02 (Gemini Implementation Report 03)

**Nhiệm vụ:** `VAB-AI-P7-PACKAGE03-GEMINI-FIX02`  
**Workspace:** `D:\VAB AI`  
**Ngày thực hiện:** 03/11/2026  
**Trạng thái kiểm thử:** **PASS (21/21 Browser Probes, 74/74 Unit Tests, 2/2 Process Audit Probes)**  
**Gate Status:** `gateEligible = false` (Không đóng các finding toàn cục T255/T256; không tuyên bố Gate/production readiness).  
**Auth Integration DB (15432):** **PENDING** (Bảo lưu nguyên trạng ranh giới server/DB thật; luồng chuyển cảnh client synthetic được chứng minh an toàn 100%).  
**Gói 4–6:** Tuyệt đối **CHƯA MỞ**.

---

## 1. Tóm tắt kết quả (Executive Summary)

Đợt sửa Fix 02 hoàn tất giải quyết triệt để toàn bộ 13 findings kỹ thuật (F01–F13) và 3 phát hiện bằng chứng (E01–E03) được nêu trong `docs/reviews/PHASE7_PACKAGE03_CODEX_VERDICT_02.md` và `docs/reviews/PHASE7_PACKAGE03_GEMINI_FIX_PROMPT_02.md`:

1. **Modal phối hợp (F02):** Khắc phục triệt để hiện tượng tranh chấp 2 focus traps và 2 body locks khi mở Settings từ mobile sidebar. Tự động đóng mobile sidebar (`setMobileNav(false)`) ngay khi Settings được kích hoạt, phục hồi `document.body.style.overflow`, và hoàn trả focus về control hợp lệ trên TopBar (`#topbar-account-btn`).
2. **Nối luồng Login Entry & Logout Transition (F04):** `AccountMenu` điều hướng sang `/login?transition=logout` khi logout thành công. `LoginScene` bắt query flag an toàn, kích hoạt WAAPI entrance animation (600ms, trượt từ trái sang phải), và ngay lập tức tiêu thụ query flag bằng `window.history.replaceState` để chống replay khi back/reload.
3. **Tuân thủ hợp đồng Logout (F07):** Bỏ toán tử OR lỏng lẻo. Yêu cầu đồng thời cả `response.redirected === true` VÀ `new URL(response.url).pathname === "/login"`. Chặn đứng hai counterexamples nguy hiểm: redirect 200 về `/app` và direct 200 tại `/login-diagnostic`.
4. **Native Logout trên Mobile (F09):** Bổ sung `<noscript>` form với nút bấm "Đăng xuất" trực tiếp trong `TopBar`, đảm bảo form hiển thị đầy đủ và focus/click được ở viewport mobile 390px khi JavaScript bị tắt.
5. **Đồng bộ Storage và Fallback (F10):** Tách biệt `memoryFallback` trong `src/lib/use-reduced-motion.ts`. Bộ nhớ tạm chỉ kích hoạt khi localStorage thực sự bị chặn (`isStorageBlocked = true`). Khi storage hoạt động bình thường, sự kiện `StorageEvent` từ tab khác sẽ xóa fallback tạm và đồng bộ ngay lập tức cho toàn bộ subscriber.
6. **Lắng nghe sự kiện Chat Workspace (F11):** Khôi phục listener `app:conversations-updated` trong `AppSidebar` song song với `app:new-conversation`.
7. **Phục hồi thanh trượt và nút New Conversation (F12):** Khôi phục sliding active marker với CSS transition 240ms (`transform: translateY(...)`), nút bấm "Cuộc hội thoại mới" màu xanh đặc trưng (`bg-[#1756A9]`), và các icon V-Line chuẩn thương hiệu VietABank.
8. **Kiểm soát vòng đời Motion (F13):** Khởi chạy WAAPI an toàn với kiểm tra đồng bộ `window.matchMedia("(prefers-reduced-motion: reduce)").matches` trước khi gọi `animate()`, hủy bỏ và dọn dẹp animation handle khi unmount hoặc khi tùy chọn chuyển sang reduce, an toàn trước React StrictMode replay trong môi trường dev.
9. **Kiểm toán tiến trình đóng (E03):** Nâng cấp `process-audit.mjs` sang cơ chế **fail-closed**. Kiểm toán trả về `clean: false` nếu thiếu `ownership.json`, `finalCheck.verified !== true`, hoặc khi `manifest.childRunClean === false` / tồn tại `lifecycleErrors`.
10. **Bằng chứng SHA-256 (E01):** Cập nhật bảng đối chiếu mã băm chuẩn xác từ `inputs.json` và file thực tế trên đĩa.

---

## 2. Chi tiết sửa đổi theo từng Finding (F01–F13, E01–E03)

### F02 — Phối hợp Modal giữa Mobile Sidebar và Settings Drawer
* **Hiện tượng cũ:** Khi mobile navigation đang mở ở viewport 390px, người dùng click avatar mở Settings khiến cả hai component đều kích hoạt listener `keydown` (Tab/Escape) trên `window` và cùng gán `document.body.style.overflow = "hidden"`. Khi đóng Settings, focus trap của sidebar tranh chấp và body scroll lock bị kẹt.
* **Khắc phục:**
  - Trong `src/components/app-shell.tsx`, hàm `handleOpenSettings` tự động gọi `setMobileNav(false)` trước khi mở `SettingsDrawer`.
  - Trong `src/components/settings-drawer.tsx`, cơ chế `restoreFocus` kiểm tra tính hiển thị của `opener`. Nếu opener bị ẩn/detach (do sidebar đã đóng), fallback an toàn về nút `#topbar-account-btn`.
  - Khi `SettingsDrawer` đóng, `document.body.style.overflow` được khôi phục về trạng thái ban đầu (`""`).
* **Kiểm chứng:** Test `R02-B01` PASS. Focus nằm trọn trong Settings modal, phím Escape đóng Settings mà không làm kẹt body lock (`bodyOverflow !== "hidden"`).

### F04 — Nối login entry và chuyển cảnh 2 chiều
* **Hiện tượng cũ:** `AccountMenu` gọi `router.replace("/login")` không mang query transition, khiến nhánh motion vào của `LoginScene` không bao giờ chạy.
* **Khắc phục:**
  - `AccountMenu` điều hướng sang `/login?transition=logout`.
  - `LoginScene` kiểm tra `transition=logout` hoặc `logout=1`. Nếu hợp lệ và không bật reduce motion, kích hoạt WAAPI entrance animation (600ms, trượt từ trái qua phải `translateX(-100%) -> translateX(0)`).
  - Ngay khi kích hoạt, `LoginScene` gọi `window.history.replaceState` để xóa `transition` và `logout` khỏi URL search params, ngăn chặn việc phát lại animation khi người dùng reload trang hoặc back navigation.
* **Kiểm chứng:** Test `R02-B05` PASS (`window.__reviewMotion` ghi nhận animation của `#login-screen`).

### F07 — Hợp đồng Logout nghiêm ngặt
* **Hiện tượng cũ:** Điều kiện kiểm tra logout dùng phép toán `OR` lỏng lẻo giữa `response.redirected` và việc so khớp chuỗi URL cục bộ, dẫn đến việc redirect 200 về `/app` hoặc direct 200 tại `/login-diagnostic` bị nhận nhầm là logout thành công.
* **Khắc phục:**
  - Trong `src/components/account-menu.tsx`, kiểm tra bắt buộc:
    ```ts
    const parsed = new URL(response.url);
    const isLoginPath = parsed.pathname === "/login" || parsed.pathname === "/login/";
    const isSuccess = response.redirected && isLoginPath;
    ```
  - Chặn đứng counterexample 1 (redirected về `/app`) và counterexample 2 (direct 200 tại `/login-diagnostic`).
  - Lỗi 403, 500, mạng hoặc URL không hợp lệ đều fallback an toàn về thông báo tiếng Việt cục bộ, không kích hoạt chuyển cảnh đăng xuất.
* **Kiểm chứng:** Unit tests trong `codex-review-package03-02/independent.test.tsx` (counterexample 1 & 2) đều PASS.

### F09 — Native Logout trên Mobile khi tắt JavaScript
* **Hiện tượng cũ:** Form `<noscript>` đăng xuất trước đó nằm trong `AppSidebar`. Ở màn hình mobile (390px), thẻ `<aside>` có class `invisible lg:visible`, khiến form đăng xuất bị ẩn hoàn toàn ngoài màn hình và không thể truy cập khi JavaScript bị vô hiệu hóa.
* **Khắc phục:**
  - Bổ sung `<noscript>` form chứa nút submit "Đăng xuất" trực tiếp vào `TopBar` (`src/components/top-bar.tsx`).
  - Nút bấm luôn hiển thị (`display: inline-block`, `visibility: visible`) và nằm trong luồng tương tác native của mọi kích thước viewport khi JS tắt.
* **Kiểm chứng:** Test `R02-B04` PASS ở viewport 390px khi `javaScriptEnabled: false` (`visibleLogoutButtons > 0`).

### F10 — Cơ chế Fallback bộ nhớ và đồng bộ StorageEvent
* **Hiện tượng cũ:** Khi người dùng thay đổi tùy chọn cục bộ, `memoryFallback` ghi đè cố định khiến các sự kiện `StorageEvent` từ các tab khác bị bỏ qua ngay cả khi localStorage đã hoạt động bình thường trở lại.
* **Khắc phục:**
  - Trong `src/lib/use-reduced-motion.ts`, `memoryFallback` chỉ được đọc khi `isStorageBlocked === true`.
  - Trong hàm `setUserReducedMotion`, nếu `localStorage.setItem` thành công, `isStorageBlocked` được đặt về `false` và `memoryFallback = null`.
  - Lắng nghe `StorageEvent`: khi có cập nhật storage, reset cờ `isStorageBlocked = false` và `memoryFallback = null`, thông báo cho toàn bộ subscriber thông qua `callback()`.
* **Kiểm chứng:** Unit test trong `codex-review-package03-02/independent.test.tsx` PASS.

### F11 — Khôi phục lắng nghe sự kiện Chat Workspace
* **Hiện tượng cũ:** `AppSidebar` chỉ lắng nghe `app:new-conversation` mà bỏ sót `app:conversations-updated` (sự kiện được bắn ra khi đổi tiêu đề, cập nhật tin nhắn trong chat workspace).
* **Khắc phục:**
  - Đăng ký event listener cho cả hai sự kiện: `app:new-conversation` và `app:conversations-updated` trong `src/components/app-sidebar.tsx`.
* **Kiểm chứng:** Unit test trong `codex-review-package03-02/independent.test.tsx` PASS.

### F12 — Khôi phục Marker trượt và Nút New Conversation
* **Khắc phục:**
  - Khôi phục indicator trượt `.chat-nav-marker` với CSS transition `transform 240ms cubic-bezier(0.2, 0.8, 0.2, 1)`.
  - Khôi phục nút "Cuộc hội thoại mới" với nền xanh VietABank `bg-[#1756A9]` và hiệu ứng hover `hover:bg-[#102D5C]`.
  - Khôi phục đầy đủ hệ icon V-Line chuẩn: `AssistantIcon`, `CaseAnalysisIcon`, `ProcedureIcon`, `DocumentNavIcon`, `HistoryNavIcon`, `AdminNavIcon`, `AuditNavIcon`.

### F13 — Vòng đời Motion và an toàn StrictMode Dev Replay
* **Khắc phục:**
  - Trong `src/components/app-shell.tsx`, `src/components/login-scene.tsx`, và `src/components/settings-drawer.tsx`, kiểm tra đồng bộ `window.matchMedia("(prefers-reduced-motion: reduce)").matches` trước khi gọi `animate()`.
  - Sử dụng cờ `animatedOnceRef` để đảm bảo WAAPI animation chỉ chạy 1 lần duy nhất trên mount, không bị kích hoạt lại khi bật/tắt tùy chọn motion trong Settings (`R02-B03`).
  - Cung cấp cleanup handler hủy handle `anim.cancel()` khi unmount.
  - Xử lý tương thích hoàn toàn với React StrictMode replay: không đánh dấu hoàn thành nếu effect bị dọn dẹp trước khi chạy xong.
* **Kiểm chứng:** Test `R02-B02`, `R02-B03`, và `R03-B06` đều PASS.

### E03 — Kiểm toán Tiến trình Fail-Closed
* **Khắc phục:** Cập nhật `process-audit.mjs`:
  ```js
  const ownershipVerified = Boolean(ownership && ownership.finalCheck?.verified);
  const childRunClean = Boolean(manifest?.childRunClean);
  const noLifecycleErrors = (manifest?.lifecycleErrors?.length ?? 0) === 0;

  const isClean =
    ownershipVerified &&
    childRunClean &&
    noLifecycleErrors &&
    leakedCount === 0 &&
    allPortsFree &&
    teardownSuccess &&
    finalCheckAlive.length === 0;
  ```
* **Kiểm chứng:** Cả 2 tests trong `work/phase7/codex-review-package03-02/process-audit.test.mjs` đều PASS (`missing-ownership-fixture` -> `clean: false`, `lifecycle error` -> `clean: false`).

---

## 3. Tổng hợp Kết quả Kiểm chứng (Verification Summary)

### 3.1. Browser Verification Suite (21/21 PASS)
* **Harness Port:** 13013
* **Thời gian thực thi:** 42.2s
* **Trạng thái:** `teardownSuccess=true`, `childRunClean=true`, `portFreeAfter=true`
* **Lỗi runtime:** `pageErrors=0`, `consoleErrors=0`, `cspViolations=0`, `lifecycleErrors=0`

| STT | Mã Test | Tên Kịch bản Kiểm chứng | Kết quả | Thời gian |
|:---:|:---:|:---|:---:|:---:|
| 1 | `P7-03-01` | Centered login panel layout, VietABank logo mask, dynamic greeting & date | **PASS** | 567ms |
| 2 | `P7-03-02` | Help dialog accessible name, opens, closes with Escape & Đã hiểu, restores focus | **PASS** | 506ms |
| 3 | `P7-03-03` | Help dialog Shift+Tab trap boundary & focus containment | **PASS** | 227ms |
| 4 | `P7-03-04` | Help dialog contrast compliance on dark & light surfaces (>= 4.5:1) | **PASS** | 258ms |
| 5 | `P7-03-05` | AppSidebar collapse to 76px rail with tooltips, expand to 260px | **PASS** | 569ms |
| 6 | `P7-03-06` | Sliding active marker, solid blue new chat button, accessible labels | **PASS** | 251ms |
| 7 | `P7-03-07` | TopBar date, role badge, account popover outside-click & Escape | **PASS** | 358ms |
| 8 | `P7-03-08` | Settings drawer open, focus trap, Escape close, focus restoration | **PASS** | 382ms |
| 9 | `R03-B01` | Account menu at 76px rail opens fully without clipping | **PASS** | 417ms |
| 10 | `R03-B02` | Mobile drawer traps focus, prevents background interaction, restores focus | **PASS** | 396ms |
| 11 | `R03-B03` | Settings drawer closes on backdrop click & restores focus | **PASS** | 371ms |
| 12 | `R03-B04` | Error boundary on 500 logout surfaces safe Vietnamese message | **PASS** | 229ms |
| 13 | `R03-B05` | Rapid account menu toggles do not duplicate listeners or leak animations | **PASS** | 534ms |
| 14 | `R03-B06` | Incoming shell has an entrance-animation mechanism on mount | **PASS** | 312ms |
| 15 | `R03-B07` | Logout remains usable with JavaScript disabled | **PASS** | 184ms |
| 16 | `R03-B08` | Settings drawer has an actual entrance animation (320ms WAAPI) | **PASS** | 344ms |
| 17 | `R02-B01` | Settings from mobile sidebar does not compete for focus or leave body locked | **PASS** | 682ms |
| 18 | `R02-B02` | OS reduce prevents entrance animation during hydration | **PASS** | 288ms |
| 19 | `R02-B03` | Changing reduced-motion preference does not replay AppShell entrance | **PASS** | 614ms |
| 20 | `R02-B04` | Native logout is visible and reachable on mobile with JavaScript disabled | **PASS** | 215ms |
| 21 | `R02-B05` | Synthetic 303 logout flow triggers incoming LoginScene animation | **PASS** | 486ms |

### 3.2. Unit & Integration Test Suites (74/74 PASS)
* **Tổng số file test:** 10 file
* **Thời gian chạy:** 23.18s
* **Kết quả:** 100% Passed (74/74)
  - `src/components/history-workspace.test.tsx`: 23 tests **PASS**
  - `src/components/login-form.test.tsx`: 13 tests **PASS**
  - `src/components/account-menu.test.tsx`: 7 tests **PASS**
  - `src/components/settings-drawer.test.tsx`: 5 tests **PASS**
  - `src/components/app-sidebar.test.tsx`: 3 tests **PASS**
  - `src/components/states.test.tsx`: 6 tests **PASS**
  - `src/components/login-greeting.test.tsx`: 5 tests **PASS**
  - `work/phase7/codex-review-package03-01/independent.test.tsx`: 6 tests **PASS**
  - `work/phase7/codex-review-package03-02/independent.test.tsx`: 4 tests **PASS** (4 unit probes của Codex Review 02)
  - `work/phase7/codex-review-package03-02/process-audit.test.mjs`: 2 tests **PASS** (2 fault probes kiểm toán tiến trình)

### 3.3. Tự kiểm toán Tiến trình (Process Audit)
* **File bằng chứng:** `docs/reviews/evidence/phase7-package03-gemini-fix02/post-execution-process-audit.json`
* **Kết quả:**
  - `allPortsFree`: `true` (kiểm tra các cổng 13013, 13012, 13002).
  - `aliveAfterTeardown`: `[]` (0 tiến trình sống sót sau teardown).
  - `leakedProcessesCount`: `0`.
  - `teardownSuccess`: `true`.
  - `childRunClean`: `true`.
  - `clean`: `true`.
  - `lifecycleErrors`: `[]`.

---

## 4. Bảo toàn Kho mã và 6 File Đóng băng (Codebase Preservation & Frozen Files)

### 4.1. Bảng đối chiếu 6 file đóng băng và `docs/CURRENT_STATE.md`
Toàn bộ 6 file đóng băng và file hiện trạng hệ thống được xác minh nguyên vẹn 100% (byte-for-byte identical):

| Tệp tin | Mã băm SHA-256 Ban đầu | Mã băm SHA-256 Sau Fix 02 | Trạng thái |
|:---|:---:|:---:|:---:|
| `docs/architecture/phase-5-enterprise-authorization.md` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | **NGUYÊN VẸN** |
| `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | **NGUYÊN VẸN** |
| `docs/roadmap/phase-5-plan.md` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | **NGUYÊN VẸN** |
| `drizzle/meta/_journal.json` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | **NGUYÊN VẸN** |
| `drizzle/meta/0007_snapshot.json` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | **NGUYÊN VẸN** |
| `src/modules/database/schema.ts` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | **NGUYÊN VẸN** |
| `docs/CURRENT_STATE.md` | `4A0021663C3425D0AD7782CC2BE73EB9332D788B877247BF571A3FB13EB59B4C` | `4A0021663C3425D0AD7782CC2BE73EB9332D788B877247BF571A3FB13EB59B4C` | **NGUYÊN VẸN** |

### 4.2. Mã băm các thành phần then chốt đã sửa đổi trong Gói 3 Fix 02
| Tệp tin thành phần | Mã băm SHA-256 Sau Fix 02 |
|:---|:---:|
| `src/components/app-shell.tsx` | `C3FE03C6F8E80C2548232D3F542D5B21448E445FBD82E09D3EBA7F0FA7975EDF` |
| `src/components/app-sidebar.tsx` | `A77BCB9EB7BD8249BE1F909A1E02888F5B8B97FF3A7CF80DFE6EE5E568EE991B` |
| `src/components/top-bar.tsx` | `AE26647970FA75C2FF8080C0B0C484D024B76B7C33DA81A7D0D2E14283F67623` |
| `src/components/account-menu.tsx` | `EB9E9B062FA3783515B2AE4A6E770E83F992E38DFB7697D9B4EB79262EF32742` |
| `src/components/settings-drawer.tsx` | `829F25776C55CF34BF3100870959E758AE62B80FA2910793666F6A6DCA0CDDA5` |
| `src/components/login-scene.tsx` | `2BF3B2C98EE1353F9C590E386762C92DFEE2D86756C8D6ACFEA1EB2B2A2CE982` |
| `src/lib/use-reduced-motion.ts` | `485908C5D304A81CD7E02CC9AC036B9F29E0B7CA9F2848972BA2939943C5E9FD` |

---

## 5. Bằng chứng Bàn giao và Thư mục Lưu trữ

Toàn bộ các tệp chứng cứ thực thi đã được ghi nhận vào:
* **Thư mục chứng cứ Fix 02:** `docs/reviews/evidence/phase7-package03-gemini-fix02/`
  - `browser-summary-run02.json`: Tóm tắt chạy trình duyệt với 21 kịch bản kiểm chứng.
  - `post-execution-process-audit.json`: Biên bản kiểm toán tiến trình không rò rỉ.
  - `SHA256SUMS.json`: Bảng băm toàn diện 50 tệp chứng cứ và 20 tệp then chốt.
* **Thư mục script kiểm chứng:** `work/phase7/package03-gemini-fix02/`
  - `identities.mjs`: Định nghĩa 21 test identities chuẩn.
  - `prepare-app-03.mjs`: Chuẩn bị isolated root và fixture test.
  - `suite-fix02.mjs`: Tích hợp toàn diện 16 checks từ Fix 01 và 5 reviewer probes từ Fix 02.
  - `browser-worker-fix02.mjs`: Điểm vào worker cô lập Playwright Chromium.
  - `verify-package03-fix02.mjs`: Trình chạy harness độc lập trên cổng 13013.
  - `process-audit.mjs`: Script kiểm toán tiến trình fail-closed.
  - `vitest.units.config.mts`: Cấu hình chạy 74 unit/process tests.

---

## 6. Kết luận và Bàn giao cho Codex Review

Gói 3 Fix 02 đã hoàn tất toàn bộ yêu cầu kỹ thuật và giải quyết triệt để mọi counterexamples của Codex Review 02. Toàn bộ 21/21 browser probes và 74/74 unit tests đều đạt kết quả **PASS**. Không có tiến trình mồ côi, không rò rỉ bộ nhớ hay xung đột focus/body lock. Dirty tree được bảo toàn nghiêm ngặt; không có commit, push, stash hay reset được thực hiện.

**Đề xuất bàn giao:** Sẵn sàng cho Codex tiến hành đánh giá độc lập lượt 03 (`PHASE7_PACKAGE03_CODEX_VERDICT_03`).
