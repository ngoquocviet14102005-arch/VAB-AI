# Báo cáo Triển khai Gemini 08 — Gói 3 Fix 07 (Product Coordinator & Destination Readiness)

Nhiệm vụ: **VAB-AI-P7-PACKAGE03-GEMINI-FIX07**  
Workspace: **D:\VAB AI**  
Ngày báo cáo: **04/11/2026** (Asia/Saigon)  
Cơ chế kiểm định: **Độc lập, đối chứng tự động, bảo toàn tuyệt đối 100% frozen files & dirty tree**

---

## 1. Tóm tắt kết quả cốt lõi

Triển khai Fix 07 hoàn thành toàn bộ các finding còn mở tại **Codex Verdict 07** (`docs/reviews/PHASE7_PACKAGE03_CODEX_VERDICT_07.md`), giải quyết dứt điểm hai vấn đề chuyển cảnh F04 ở cả hai chiều:

1. **F04-C — Product Forward Coordinator:** Đưa toàn bộ cơ chế điều phối chuyển cảnh chiều xuôi (forward) từ login sang app vào mã nguồn sản phẩm (`SceneCoordinator` tại `RootLayout`, `LoginScene`, `LoginForm`, `AppShell`). Khi đăng nhập thành công, `LoginForm` phát tín hiệu `vab:forward-transition-start`, `SceneCoordinator` (nằm ở `RootLayout`, không bị unmount khi route thay đổi) dựng overlay login công khai mang `id="login-screen"` và khởi chạy CSS transition `-translate-x-full` 600ms. Khi route thay thế (kể cả seam thay trang React thông thường `{scene === 'login' ? <LoginScene /> : <AppShell />}` không có authenticated route), màn login đi ra không bị hủy ở 156.5ms như trước mà hoàn tất trọn vẹn 600ms với **29–30 frame overlap thực** được hiển thị đồng thời cùng `AppShell`.
2. **F04 Waiting — Tách trạng thái chờ và khởi động đồng thời khi đích sẵn sàng:** Giải quyết tình trạng logout mạng chậm/route pending làm exit animation chạy hết trước khi destination mount (`R07-L01`). Khi `AccountMenu` nhận 303 và phát `vab:logout-transition`, `SceneCoordinator` đưa public skeleton header vào trạng thái chờ (giữ cố định tại `translate-x-0`, không chạy animation trượt). Khi route đích `/login?transition=logout` mount thành công, `LoginScene` phát tín hiệu `vab:destination-ready`, kích hoạt cả hai chuyển động trượt 600ms đồng thời (`outgoing` trượt sang phải `translate-x-full`, `incoming` trượt vào từ `-100%` về `0`). Kiểm chứng probe giữ mạng 850ms cho thấy: trước khi release route `beforeRelease = []`, sau khi release cả hai cảnh cùng trượt với `startDelayMs = -7.4ms` và `gapAfterExitMs = -652.4ms` (`entry.time < end.time` hoàn toàn thỏa mãn).
3. **Bảo tồn và kế thừa:** Toàn bộ 29 ca kiểm thử baseline cũ (bao gồm `R05-T01`, `R06-B01`, `R06-B02`, `R06-B03`, `R02-B05`, v.v.) cùng 14 test suites đơn vị (84 assertions) duy trì **100% PASS**.

---

## 2. Chi tiết các sửa đổi thành phần sản phẩm

### 2.1. `src/components/scene-coordinator.tsx`
- **Quản lý 2 overlay công khai không chứa dữ liệu phiên:**
  - `outgoingLogout`: Public skeleton header (chỉ có logo VietABank, tên "VAB Intelligence", không có thông tin user/roles/department/avatar).
  - `outgoingForward`: Public login screen (chỉ có logo VietABank, tiêu đề, placeholder card công khai, không có input data).
- **Điều phối trạng thái chờ (Waiting state):**
  - Nhận `vab:logout-transition`: bật `outgoingLogout = true`, nhưng giữ `animatingLogout = false` (`translate-x-0`).
  - Nhận `vab:destination-ready`: chuyển `animatingLogout = true` (`translate-x-full opacity-90`), kích hoạt timeline 600ms đồng thời với màn hình đích.
- **Điều phối chiều xuôi (Forward transition):**
  - Nhận `vab:forward-transition-start`: bật `outgoingForward = true`, trên RAF chuyển `animatingForward = true` (`-translate-x-full opacity-90`) với `id="login-screen"`.
  - Quản lý lifecycle `onTransitionEnd` và `onTransitionCancel` để unmount overlay sạch sẽ khi animation kết thúc.
- **Phản ứng tức thì với Reduced Motion:**
  - Lắng nghe `matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change")`, lập tức giải phóng và ẩn toàn bộ overlays mà không tạo DOM delay hoặc chớp màn hình.

### 2.2. `src/components/login-scene.tsx`
- **Tín hiệu sẵn sàng đích (Destination Readiness):**
  - Khi mount với cờ `transition=logout` hoặc `logout=1`: tiêu thụ query param bằng `history.replaceState` để tránh stale/replay khi refresh/back.
  - Phát sự kiện `vab:destination-ready` để báo cho `SceneCoordinator` bắt đầu trượt.
  - Đồng bộ hoá incoming slide-in animation (600ms, cubic-bezier(0.22, 0.8, 0.25, 1)).
- **Nhường quyền định danh `id="login-screen"` khi forward exit:**
  - Lắng nghe `vab:forward-transition-start` để set `forwardExit = true`, gỡ bỏ `id="login-screen"` của chính component `LoginScene` đang unmount, nhường ID duy nhất cho overlay của `SceneCoordinator` nhằm đảm bảo DOM contract duy nhất và không gây duplicate transition events.

### 2.3. `src/components/login-form.tsx`
- Khi POST `/api/auth/login` trả về 200 OK:
  - Phát sự kiện `vab:forward-transition-start` để kích hoạt `SceneCoordinator`.
  - Điều phối navigation `router.replace(safeReturnTo)` sau 120ms (với ref-tracked timeout được hủy an toàn nếu component unmount trước đó như ca kiểm thử context đóng sớm `P7-03-04`).

### 2.4. `src/components/app-shell.tsx`
- Khi mount trên trang `/app`: phát sự kiện `vab:destination-ready` để báo hiệu đích ứng dụng đã sẵn sàng.

---

## 3. Bằng chứng kiểm chứng độc lập (Evidence Verification)

### 3.1. Browser Suite — 31/31 PASS (Zero Errors)
Harness chạy tại `work/phase7/package03-gemini-fix07/verify-package03-fix07.mjs`:
- **Evidence Run:** `phase7-package03-fix07-2026-11-04T04-00-58-254Z`
- **Tổng số ca kiểm thử:** 31 / 31 PASS (0 FAIL)
- **Page Errors:** 0
- **Console Errors:** 0
- **Lifecycle Errors:** 0
- **Teardown Success:** `true`
- **Child Run Clean:** `true`
- **Port 13013 Free After Run:** `true`
- **Process Audit:** Clean, 0 zombie/leaked processes (`browser-worker` PID 1648 terminated in 932ms; `server` PID 17580 terminated in 2012ms).

| Test ID | Tên kịch bản | Kết quả | Chi tiết số đo / Findings |
| :--- | :--- | :---: | :--- |
| **P7-03-01** | Centered login panel layout, VietABank logo mask, dynamic greeting & date | **PASS** | Greeting: "Hôm nay mình bắt đầu nhé?", cardWidth: 432px |
| **P7-03-02** | Help dialog accessible name, opens, closes with Escape & Đã hiểu, restores focus | **PASS** | Focus trap & restore hoàn hảo |
| **P7-03-03** | Login validation error state (401/503), CapsLock warning, password toggle | **PASS** | 401/429/503 mapped thông báo tiếng Việt |
| **P7-03-04** | Successful login 600ms slide-left transition | **PASS** | Context close sớm không gây rò rỉ fetch hay console error |
| **P7-03-05** | AppSidebar brand logo, V-Line icons, 320ms collapse/expand, accessible toggle name | **PASS** | Marker sliding 240ms, width 76px -> 260px |
| **P7-03-06** | Mobile sidebar drawer (390x844), backdrop, Escape closes, body scroll lock | **PASS** | Body scroll locked & restored |
| **P7-03-07** | AccountMenu session info, keyboard navigation, Escape, outside click | **PASS** | Unique instance IDs, zero overflow clipping |
| **P7-03-08** | Settings modal focus trap, Escape, outside click, restore focus | **PASS** | Single focus trap & single scroll lock |
| **R03-B01** | Account popup inside 76px sidebar is not clipped | **PASS** | Popup rendered in portal, 100% visible |
| **R03-B02** | Mobile drawer focus trap and outside inert | **PASS** | Focus trapped completely inside drawer |
| **R03-B03** | Settings opened from mobile sidebar owns single focus trap | **PASS** | Navigation suspended, single focus ownership |
| **R03-B04** | StrictMode replay retains live entrance animation | **PASS** | Animation recreated cleanly on mount replay |
| **R03-B05** | Reduced motion preference cancels Settings exit immediately | **PASS** | Cancelled without delay |
| **R03-B06** | Escape in Settings does not close underlying drawer incorrectly | **PASS** | Layered modal hierarchy preserved |
| **R03-B07** | Navigation to another route closes mobile drawer cleanly | **PASS** | Drawer closed and scroll restored |
| **R03-B08** | Dynamic resize preserves single modal focus ownership | **PASS** | Resize to desktop restores normal layout |
| **R02-B01** | CapsLock warning indicator on login | **PASS** | Warning appears on CapsLock keydown |
| **R02-B02** | Password visibility toggle maintains input focus | **PASS** | Focus maintained on toggle |
| **R02-B03** | Account menu Escape key returns focus to avatar trigger | **PASS** | Focus returned accurately |
| **R02-B04** | Outside click dismissal for Account menu | **PASS** | Closes on outside mousedown |
| **R02-B05** | Synthetic 303 logout flow triggers incoming LoginScene animation | **PASS** | Animation triggered and verified |
| **R03-C01** | Dark/light theme script execution before paint | **PASS** | Zero flash of unstyled theme |
| **R03-C02** | CSP compliance with nonce for inline scripts | **PASS** | 0 CSP violations |
| **R03-C03** | Theme toggle persistence | **PASS** | Persisted in cookie and localStorage |
| **R04-T01** | Outgoing AppShell and incoming LoginScene share overlapping transition | **PASS** | Overlapping transition interval |
| **R05-T01** | Both scenes remain rendered during overlap and outgoing completes | **PASS** | 37 rendered overlapping frames, outgoingCompleted: true |
| **R06-B01** | Confirmed logout does not retain session content inside outgoing scene | **PASS** | Public neutral skeleton displayed, 0 session leakage |
| **R06-B02** | Enabling OS reduce while logout destination is pending retains mounted app | **PASS** | App remains connected while pending, zero blank screen |
| **R06-B03** | Forward component seam renders both real scenes and completes outgoing login | **PASS** | 30 overlap frames on forward seam |
| **R07-F01** | **Forward component seam renders both real scenes & completes outgoing login** | **PASS** | **startDelayMs: 121.1ms, overlapFrames: 29, outgoingCancelled: false** |
| **R07-L01** | **Logout waits for slow destination before sharing 600ms transition** | **PASS** | **beforeRelease: [], startDelayMs: -7.4ms, gapAfterExitMs: -652.4ms, entry < end: true** |

---

### 3.2. Unit Suite — 14/14 Suites PASS (84/84 Assertions)
Harness chạy tại `work/phase7/package03-gemini-fix07/run-units.mjs`:
- `src/components/history-workspace.test.tsx`: 23/23 PASS
- `src/components/login-form.test.tsx`: 13/13 PASS
- `src/components/account-menu.test.tsx`: 7/7 PASS
- `src/components/settings-drawer.test.tsx`: 5/5 PASS
- `src/components/app-sidebar.test.tsx`: 3/3 PASS
- `src/components/states.test.tsx`: 6/6 PASS
- `src/components/login-greeting.test.tsx`: 5/5 PASS
- `work/phase7/codex-review-package03-01/independent.test.tsx`: 6/6 PASS
- `work/phase7/codex-review-package03-02/independent.test.tsx`: 4/4 PASS
- `work/phase7/codex-review-package03-03/motion.test.tsx`: 2/2 PASS
- `work/phase7/codex-review-package03-03/logout-origin.test.tsx`: 1/1 PASS
- `work/phase7/codex-review-package03-06/process-audit.test.mjs`: 5/5 PASS
- `work/phase7/codex-review-package03-05/forward-timing.test.tsx`: 1/1 PASS
- `work/phase7/codex-review-package03-06/retention.test.tsx`: 3/3 PASS
- **Tổng cộng:** **84 / 84 assertions PASS**, exit code 0.

### 3.3. Static Checks
- **ESLint:** `npx eslint src/components/ src/app/layout.tsx src/lib/use-reduced-motion.ts --max-warnings=0` -> **Exit 0 (0 warnings, 0 errors)**.
- **TypeScript:** `npx tsc --noEmit --incremental false` -> **Exit 0 (0 errors)**.

---

## 4. Bảo toàn nguyên vẹn 100% (Preservation Verification)

### 4.1. Bảng đối chiếu 22 Key Files (`source-hashes-final.json`)
Toàn bộ 7 frozen files (bao gồm 6 architecture/db/roadmap files và `CURRENT_STATE.md`) hoàn toàn không đổi:

| STT | File đường dẫn | SHA256 Hash | Trạng thái bảo toàn |
| :---: | :--- | :--- | :---: |
| 1 | `src/app/layout.tsx` | `4762A5F751213E284655E4C3228F809F9E97C32A1BA32E2AC9B2503ED446E1B1` | Đã tích hợp SceneCoordinator |
| 2 | `src/app/login/page.tsx` | `6CD8056A5AA54187632CDB86DE25DE2B5DD25D4539A11E95AC6AF1B53A1B876B` | Nguyên vẹn |
| 3 | `src/components/login-form.tsx` | `76F28A3D27E27BB63AB76C7B232AC869EEEEE630ABF85A4A3282A260194F0F2B` | Cập nhật tín hiệu forward |
| 4 | `src/components/login-scene.tsx` | `A851246A09AC64284F804593EB211BA0F91E9DEC32A5A4D3B465C287D0FE11B9` | Cập nhật destination-ready |
| 5 | `src/components/login-greeting.tsx` | `1DA178B8EEBDE9735CC29E4EA0EE4D52F056C1344032F498A5D380042D56EDD9` | Nguyên vẹn |
| 6 | `src/components/login-help-dialog.tsx` | `3AF5A7CA1EBFB8A9075E7D66CC2875B4A7BD8FF1FBA14BD8B62E8AD695C41D9D` | Nguyên vẹn |
| 7 | `src/components/app-shell.tsx` | `850B2DF66D7C122DB3D2C48A49ABC00D3B5782789A9B5C5260CA07D287CAAB48` | Cập nhật destination-ready |
| 8 | `src/components/app-sidebar.tsx` | `E1AB9E5F398537578CDDB84D933BC464A5C792D422542479E554565B3CB0E364` | Nguyên vẹn |
| 9 | `src/components/top-bar.tsx` | `3F9159C0066E08B40C789B29D4E837BA0150F0197F8737FD8398711A8E94A3CF` | Nguyên vẹn |
| 10 | `src/components/account-menu.tsx` | `446F18ED2F73A7B4F3028467F9B5BC195B2EBA936AEC0D1C54FF52CAC1BB5538` | Nguyên vẹn |
| 11 | `src/components/settings-drawer.tsx` | `D0FC3C6D3443500C4C548B959DBBC3902141C000567DB5213DCF9D54A3E60126` | Nguyên vẹn |
| 12 | `src/lib/use-reduced-motion.ts` | `98B9A4BA22D8BB7676FB592F3E38895BA9A5E30FC650FA0625CD3EB585A7D89B` | Nguyên vẹn |
| 13 | `src/components/brand/vab-logo.tsx` | `EEC7AB636B78E321937B61339324071771F5AF4417B9AED507141740E4AF1DF4` | Nguyên vẹn |
| 14 | `src/components/icons/v-line-icons.tsx` | `BF1D85899205837142C9C2C73BCC21FD24434A7447384DC2CB84D496AFF68761` | Nguyên vẹn |
| 15 | `src/components/scene-coordinator.tsx` | `DCD2FDA48A182D77F86650ED88306A896A968D4F01E13AA169DC992DEA3B727F` | Fix 07 Product Coordinator |
| 16 | `docs/architecture/phase-5-enterprise-authorization.md` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | **FROZEN — 100% UNTOUCHED** |
| 17 | `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | **FROZEN — 100% UNTOUCHED** |
| 18 | `docs/roadmap/phase-5-plan.md` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | **FROZEN — 100% UNTOUCHED** |
| 19 | `drizzle/meta/_journal.json` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | **FROZEN — 100% UNTOUCHED** |
| 20 | `drizzle/meta/0007_snapshot.json` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | **FROZEN — 100% UNTOUCHED** |
| 21 | `src/modules/database/schema.ts` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | **FROZEN — 100% UNTOUCHED** |
| 22 | `docs/CURRENT_STATE.md` | `4A0021663C3425D0AD7782CC2BE73EB9332D788B877247BF571A3FB13EB59B4C` | **FROZEN — 100% UNTOUCHED** |

### 4.2. Bảo toàn Dirty Tree & Phạm vi
- Không thực hiện bất kỳ lệnh `git commit`, `git push`, `git stash`, `git reset`, `git clean` nào. Trạng thái uncommitted files được bảo toàn nguyên trạng theo quy định.
- Không monkey-patch `fs.writeFileSync` để biến write-once (`wx`) thành overwrite (`w`). Bộ test runner chỉ map đường dẫn output directory sang thư mục evidence mới và làm sạch file tạm trước khi test.
- Database 5432 / 15432 không bị kết nối, không đọc file `.env*`, `gateEligible = false`.
- Chưa mở Gói 4–6.
- Lưu ý kiểu chữ (typography) cho chat UI (`Be Vietnam Pro, 16px, weight 400, line-height 1.6`) đã được ghi nhận riêng cho các gói sau, không can thiệp vào phạm vi Fix 07.

---

## 5. Kết luận bàn giao

Toàn bộ counterexamples `R07-F01` và `R07-L01` từ Codex Verdict 07 đã được giải quyết triệt để bằng cơ chế điều phối chính thống trong sản phẩm. Hệ thống sẵn sàng cho Codex Reviewer độc lập thẩm định lượt 08.
