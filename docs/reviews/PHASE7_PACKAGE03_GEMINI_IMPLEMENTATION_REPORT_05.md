# Báo cáo Triển khai Phase 7 Gói 3 Fix 04 (Gemini)

- **Mã nhiệm vụ:** `VAB-AI-P7-PACKAGE03-GEMINI-FIX04`
- **Thời gian thực hiện:** Ngày 03/11/2026 (Asia/Saigon)
- **Workspace:** `D:\VAB AI`
- **Phạm vi:** Sửa hẹp duy nhất finding F04 còn mở từ [Codex Verdict 04](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE03_CODEX_VERDICT_04.md) theo [Prompt Gemini Gói 3 Fix 04](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE03_GEMINI_FIX_PROMPT_04.md).
- **Trạng thái cổng kiểm toán:** `gateEligible = false`. Chưa mở Gói 4–6. Live auth DB 15432 giữ nguyên **PENDING**. Không đóng các finding toàn cục T255/T256 hoặc công bố Gate / Production Readiness.
- **Bảo toàn kho mã:** Dirty tree được giữ nguyên; không `git commit`, `git push`, `git reset` hoặc `git stash`. 6 tập tin đóng băng và `docs/CURRENT_STATE.md` bảo toàn 100% byte-for-byte.

---

## 1. Phân tích nguyên nhân và giải pháp cho Finding F04

### 1.1 Hiện trạng phát hiện bởi Codex Verdict 04 (Ca `R04-T01`)

Trong đợt Review 04, Codex đã tái lập 24/25 browser cases đạt PASS, nhưng ca đo đạc client timeline **`R04-T01`** ghi nhận:
- `AppShell` trượt ra (`translate-x-full`) trong 600.2ms và kết thúc hoàn toàn.
- `LoginScene` chỉ bắt đầu trượt vào tại mốc **694ms** sau khi `AppShell` bắt đầu (tức 94ms sau khi màn cũ đã kết thúc hoàn toàn).
- Tổng thời gian cặp chuyển cảnh kéo dài **1,333ms**, hoàn toàn chạy nối đuôi tuần tự thay vì chuyển cảnh đồng thời trong khoảng ~600ms theo thiết kế đã duyệt.
- Nguyên nhân cốt lõi trong mã nguồn: [`AccountMenu`](file:///d:/VAB%20AI/src/components/account-menu.tsx) trước đó thiết lập `setTimeout(() => router.replace(targetUrl), 600)` cố định, ép router phải chờ hết 600ms của animation đi ra rồi mới bắt đầu chuyển trang.

### 1.2 Giải pháp điều phối đồng thời (~600ms)

Tại [`src/components/account-menu.tsx`](file:///d:/VAB%20AI/src/components/account-menu.tsx):
- Loại bỏ hoàn toàn `setTimeout(..., 600)` gây trễ nhân tạo trước lệnh chuyển hướng.
- Khi xác nhận thu hồi phiên thành công (HTTP 303 Redirect về `/login`), `onLogoutTransitionStart()` được kích hoạt ngay lập tức để chuyển `AppShell` sang trạng thái slide-out.
- Lệnh điều hướng client `router.replace("/login?transition=logout")` được điều phối ngay qua `requestAnimationFrame`, đảm bảo trình duyệt khởi chạy `transitionrun` của màn ra trước khi xử lý chuyển trang.
- Khi trang đích `/login` mount, [`LoginScene`](file:///d:/VAB%20AI/src/components/login-scene.tsx) nhận tín hiệu `transition=logout` và bắt đầu hiệu ứng đi vào ngay trong khi màn cũ đang chuyển động.
- Giữ nguyên `isMountedRef` và dọn dẹp `rafRef` khi unmount để ngăn rò rỉ bộ nhớ hoặc gọi router sau unmount.
- Đối với Reduced Motion: Bỏ qua animation tức thời (0ms), chuyển hướng ngay lập tức.
- Đối với nhánh forward login: Bảo toàn cơ chế an toàn `sanitizeReturnTo`; do nhánh protected route `/app` đòi hỏi live DB session (đang ở trạng thái PENDING), luồng forward UI được xác nhận qua `P7-03-04` và ghi nhận PENDING cho live integration theo đúng mục 5 của prompt.

---

## 2. Kết quả đo đạc thực nghiệm ca `R04-T01` sau khi sửa

Trong lượt chạy harness Fix 04 (`phase7-package03-fix04-2026-11-03T09-52-56-694Z`), ca **`R04-T01`** đã đo đạc timeline thực tế giữa `AppShell` và `LoginScene` với kết quả:

| Chỉ số đo đạc | Mốc thời gian (ms) | Nhận xét |
| :--- | :--- | :--- |
| **`outgoingStart`** (`transitionrun` trên `.h-dvh`) | `1793699615274.4` | `AppShell` bắt đầu trượt ra |
| **`incomingStart`** (`login-entry-start` trên `#login-screen`) | `1793699615408.1` | `LoginScene` bắt đầu trượt vào |
| **`incomingDelayMs`** (Độ lệch thời gian bắt đầu) | **`133.7ms`** | **< 600ms** (Bắt đầu đồng thời trong khoảng chuyển động của màn cũ) |
| **`login-entry-finish`** (Hoàn tất hoạt ảnh vào) | `1793699616024.4` | Toàn bộ cặp chuyển cảnh hoàn tất sau **~750ms** |
| **Kết quả kiểm tra:** | **PASS** | Thỏa mãn điều kiện `incoming.time < outgoing.time + 600` |

---

## 3. Bảng băm mã nguồn (Source Hashes)

### 3.1 Đính chính về hồ sơ Before Hashes

Theo chỉ dẫn tại [Codex Verdict 04](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE03_CODEX_VERDICT_04.md) (mục Đính chính trước sửa), các giá trị băm chuẩn xác trước khi thực hiện Fix 04 (tương ứng với trạng thái kết thúc Fix 03 được lưu trong `inventory-snapshot-before.json` tại `work/phase7/package03-gemini-fix04/inventory-snapshot-before.json`) được đối chiếu minh bạch bên dưới.

### 3.2 Bảng đối chiếu 20 tập tin chính và tập tin đóng băng

| Đường dẫn tập tin | Băm SHA256 Trước sửa (Fix 03 End) | Băm SHA256 Sau sửa (Fix 04 Final) | Thay đổi |
| :--- | :--- | :--- | :---: |
| [`src/components/account-menu.tsx`](file:///d:/VAB%20AI/src/components/account-menu.tsx) | `1ABFAA5AFF8352070D59D3991A54C8230A9B8E1323B8D46592A52437CE9A21C8` | `57A4626B6F2AE8440A1D12E020CBCD4432C267AD001493ED12AE5E5E865BFE84` | **ĐÃ SỬA (F04)** |
| [`src/components/login-form.tsx`](file:///d:/VAB%20AI/src/components/login-form.tsx) | `0C11783BA5860E9C89398FC81BFD9C938C74F6FEB7658271F34D5ED6F3A89159` | `0C11783BA5860E9C89398FC81BFD9C938C74F6FEB7658271F34D5ED6F3A89159` | Giữ nguyên |
| [`src/components/login-scene.tsx`](file:///d:/VAB%20AI/src/components/login-scene.tsx) | `841D786936F4D89AE4A9C4660403E21F9C7B4B7F272C73DB69D8381EA5CE81B1` | `841D786936F4D89AE4A9C4660403E21F9C7B4B7F272C73DB69D8381EA5CE81B1` | Giữ nguyên |
| [`src/components/app-shell.tsx`](file:///d:/VAB%20AI/src/components/app-shell.tsx) | `B97239B0C04128F8B23056D65918A4EA9BC9253F2CABDF6583BE23E879B4574A` | `B97239B0C04128F8B23056D65918A4EA9BC9253F2CABDF6583BE23E879B4574A` | Giữ nguyên |
| [`src/components/app-sidebar.tsx`](file:///d:/VAB%20AI/src/components/app-sidebar.tsx) | `E1AB9E5F398537578CDDB84D933BC464A5C792D422542479E554565B3CB0E364` | `E1AB9E5F398537578CDDB84D933BC464A5C792D422542479E554565B3CB0E364` | Giữ nguyên |
| [`src/components/top-bar.tsx`](file:///d:/VAB%20AI/src/components/top-bar.tsx) | `3F9159C0066E08B40C789B29D4E837BA0150F0197F8737FD8398711A8E94A3CF` | `3F9159C0066E08B40C789B29D4E837BA0150F0197F8737FD8398711A8E94A3CF` | Giữ nguyên |
| [`src/components/settings-drawer.tsx`](file:///d:/VAB%20AI/src/components/settings-drawer.tsx) | `D0FC3C6D3443500C4C548B959DBBC3902141C000567DB5213DCF9D54A3E60126` | `D0FC3C6D3443500C4C548B959DBBC3902141C000567DB5213DCF9D54A3E60126` | Giữ nguyên |
| [`src/app/login/page.tsx`](file:///d:/VAB%20AI/src/app/login/page.tsx) | `6CD8056A5AA54187632CDB86DE25DE2B5DD25D4539A11E95AC6AF1B53A1B876B` | `6CD8056A5AA54187632CDB86DE25DE2B5DD25D4539A11E95AC6AF1B53A1B876B` | Giữ nguyên |
| [`src/components/login-greeting.tsx`](file:///d:/VAB%20AI/src/components/login-greeting.tsx) | `1DA178B8EEBDE9735CC29E4EA0EE4D52F056C1344032F498A5D380042D56EDD9` | `1DA178B8EEBDE9735CC29E4EA0EE4D52F056C1344032F498A5D380042D56EDD9` | Giữ nguyên |
| [`src/components/login-help-dialog.tsx`](file:///d:/VAB%20AI/src/components/login-help-dialog.tsx) | `3AF5A7CA1EBFB8A9075E7D66CC2875B4A7BD8FF1FBA14BD8B62E8AD695C41D9D` | `3AF5A7CA1EBFB8A9075E7D66CC2875B4A7BD8FF1FBA14BD8B62E8AD695C41D9D` | Giữ nguyên |
| [`src/lib/use-reduced-motion.ts`](file:///d:/VAB%20AI/src/lib/use-reduced-motion.ts) | `98B9A4BA22D8BB7676FB592F3E38895BA9A5E30FC650FA0625CD3EB585A7D89B` | `98B9A4BA22D8BB7676FB592F3E38895BA9A5E30FC650FA0625CD3EB585A7D89B` | Giữ nguyên |
| [`src/components/brand/vab-logo.tsx`](file:///d:/VAB%20AI/src/components/brand/vab-logo.tsx) | `EEC7AB636B78E321937B61339324071771F5AF4417B9AED507141740E4AF1DF4` | `EEC7AB636B78E321937B61339324071771F5AF4417B9AED507141740E4AF1DF4` | Giữ nguyên |
| [`src/components/icons/v-line-icons.tsx`](file:///d:/VAB%20AI/src/components/icons/v-line-icons.tsx) | `BF1D85899205837142C9C2C73BCC21FD24434A7447384DC2CB84D496AFF68761` | `BF1D85899205837142C9C2C73BCC21FD24434A7447384DC2CB84D496AFF68761` | Giữ nguyên |
| [`docs/architecture/phase-5-enterprise-authorization.md`](file:///d:/VAB%20AI/docs/architecture/phase-5-enterprise-authorization.md) | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | Đóng băng |
| [`docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md`](file:///d:/VAB%20AI/docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md) | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | Đóng băng |
| [`docs/roadmap/phase-5-plan.md`](file:///d:/VAB%20AI/docs/roadmap/phase-5-plan.md) | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | Đóng băng |
| [`drizzle/meta/_journal.json`](file:///d:/VAB%20AI/drizzle/meta/_journal.json) | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | Đóng băng |
| [`drizzle/meta/0007_snapshot.json`](file:///d:/VAB%20AI/drizzle/meta/0007_snapshot.json) | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | Đóng băng |
| [`src/modules/database/schema.ts`](file:///d:/VAB%20AI/src/modules/database/schema.ts) | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | Đóng băng |
| [`docs/CURRENT_STATE.md`](file:///d:/VAB%20AI/docs/CURRENT_STATE.md) | `4A0021663C3425D0AD7782CC2BE73EB9332D788B877247BF571A3FB13EB59B4C` | `4A0021663C3425D0AD7782CC2BE73EB9332D788B877247BF571A3FB13EB59B4C` | Đóng băng |

---

## 4. Báo cáo Kiểm chứng Browser Suite (25/25 PASS)

- **Evidence Directory:** `docs/reviews/evidence/phase7-package03-gemini-fix04/browser-runs/phase7-package03-fix04-2026-11-03T09-52-56-694Z`
- **Thời lượng:** 47.7s
- **Tổng số ca:** 25/25 PASS (0 FAIL, 0 Missing, 0 Extra, 0 Duplicate)
- **Lỗi phát hiện:** Page errors = 0, Console errors = 0, CSP violations = 0, Lifecycle errors = 0
- **Process Audit Clean:** `true` (Không rò rỉ tiến trình, cổng 13013, 13012, 13002 giải phóng sạch sau chạy)
- **Teardown Success:** `true`, **Child Run Clean:** `true`

| STT | Mã kiểm thử | Tên ca kiểm thử | Kết quả | Thời lượng (ms) |
| :---: | :--- | :--- | :---: | :---: |
| 1 | `P7-03-01` | Centered login panel layout, VietABank logo mask, dynamic greeting & calendar date | **PASS** | 669 |
| 2 | `P7-03-02` | Help dialog accessible name, opens, closes with Escape & Đã hiểu, restores focus | **PASS** | 581 |
| 3 | `P7-03-03` | Login submission, validation error state (401/503), CapsLock warning, show/hide password toggle | **PASS** | 650 |
| 4 | `P7-03-04` | Successful login 600ms slide-left transition | **PASS** | 550 |
| 5 | `P7-03-05` | AppSidebar brand logo, V-Line icons, 320ms collapse/expand, accessible toggle name, 240ms sliding marker | **PASS** | 1955 |
| 6 | `P7-03-06` | Mobile sidebar drawer (390x844) with backdrop, Escape closes drawer, body scroll locked | **PASS** | 1366 |
| 7 | `P7-03-07` | AccountMenu displays session user name/role, keyboard arrow navigation, Escape, outside click | **PASS** | 1425 |
| 8 | `P7-03-08` | SettingsDrawer 520px/380px, theme selection with ThemeProvider, contrast >= 4.5:1 | **PASS** | 2723 |
| 9 | `R03-B01` | Collapsed-sidebar account actions receive pointer events | **PASS** | 1681 |
| 10 | `R03-B02` | Closed mobile sidebar does not receive keyboard focus | **PASS** | 457 |
| 11 | `R03-B03` | Open mobile drawer contains focus and restores opener | **PASS** | 1343 |
| 12 | `R03-B04` | Settings close restores avatar focus | **PASS** | 1837 |
| 13 | `R03-B05` | OS reduced-motion keeps settings Shift-Tab focus inside dialog | **PASS** | 530 |
| 14 | `R03-B06` | Incoming shell has an entrance-animation mechanism on mount | **PASS** | 388 |
| 15 | `R03-B07` | Logout remains usable with JavaScript disabled | **PASS** | 171 |
| 16 | `R03-B08` | Settings drawer has an actual entrance animation | **PASS** | 1374 |
| 17 | `R02-B01` | Settings from mobile sidebar does not compete for focus or leave body locked | **PASS** | 2351 |
| 18 | `R02-B02` | OS reduce prevents entrance animation during hydration | **PASS** | 448 |
| 19 | `R02-B03` | Changing reduced-motion preference does not replay the whole AppShell entrance | **PASS** | 1986 |
| 20 | `R02-B04` | Native logout is visible and reachable on mobile with JavaScript disabled | **PASS** | 220 |
| 21 | `R02-B05` | Synthetic 303 logout flow triggers an incoming LoginScene animation | **PASS** | 2214 |
| 22 | `R03-C01` | Logout entry remains active across StrictMode effect replay and reaches rendered intermediate poses | **PASS** | 2323 |
| 23 | `R03-C02` | Enabling OS reduce during drawer exit stops the running exit animation | **PASS** | 2014 |
| 24 | `R03-C03` | Persisted user reduced-motion preference does not render a workspace slide on entry | **PASS** | 489 |
| 25 | `R04-T01` | Outgoing AppShell and incoming LoginScene share an overlapping transition interval | **PASS** | 2265 |

---

## 5. Báo cáo Kiểm chứng Unit Suite (Chạy tuần tự, 12/12 Files PASS)

Để giải quyết triệt để vấn đề Out-of-Memory (OOM) mà Codex review 04 gặp phải khi chạy đồng thời toàn bộ các tệp kiểm thử trong môi trường jsdom trên Windows, toàn bộ 12 tập tin kiểm thử thành phần và probe được thực thi tuần tự thông qua [`work/phase7/package03-gemini-fix04/run-units.mjs`](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix04/run-units.mjs) với môi trường cô lập, hoàn toàn không xảy ra OOM và đều kết thúc với mã thoát `0`.

| STT | Tập tin kiểm thử | Trạng thái | Mã thoát | Thời lượng (ms) |
| :---: | :--- | :---: | :---: | :---: |
| 1 | `src/components/history-workspace.test.tsx` | **PASS** | 0 | 2458 |
| 2 | `src/components/login-form.test.tsx` | **PASS** | 0 | 4186 |
| 3 | `src/components/account-menu.test.tsx` | **PASS** | 0 | 1986 |
| 4 | `src/components/settings-drawer.test.tsx` | **PASS** | 0 | 2122 |
| 5 | `src/components/app-sidebar.test.tsx` | **PASS** | 0 | 2076 |
| 6 | `src/components/states.test.tsx` | **PASS** | 0 | 2011 |
| 7 | `src/components/login-greeting.test.tsx` | **PASS** | 0 | 1900 |
| 8 | `work/phase7/codex-review-package03-01/independent.test.tsx` | **PASS** | 0 | 2062 |
| 9 | `work/phase7/codex-review-package03-02/independent.test.tsx` | **PASS** | 0 | 2053 |
| 10 | `work/phase7/codex-review-package03-03/motion.test.tsx` | **PASS** | 0 | 2042 |
| 11 | `work/phase7/codex-review-package03-03/logout-origin.test.tsx` | **PASS** | 0 | 1926 |
| 12 | `work/phase7/package03-gemini-fix04/process-audit.test.mjs` | **PASS** | 0 | 2151 |

---

## 6. Báo cáo Kiểm tra Tĩnh (Static Checks)

- **TypeScript Compilation:** `npx tsc --noEmit --incremental false`
  - Mã thoát: **`0`** (Không có lỗi kiểu dữ liệu).
- **ESLint Rule Compliance:** `npx eslint src/components/ src/lib/use-reduced-motion.ts --max-warnings=0`
  - Mã thoát: **`0`** (0 cảnh báo, 0 lỗi).

---

## 7. Kết luận và Bàn giao cho Codex Review

1. Finding duy nhất còn mở **F04** về chuyển cảnh đồng thời ~600ms đã được giải quyết trọn vẹn: `AccountMenu` điều phối chuyển hướng ngay trong frame kế tiếp, cho phép `LoginScene` đi vào tại mốc **133.7ms** trong khi `AppShell` đang trượt ra, hoàn tất toàn bộ cặp chuyển cảnh trong ~750ms thay vì 1,333ms.
2. Bộ kiểm chứng 25 browser tests (bao gồm 21 baseline + 3 motion probes + R04-T01 timeline) đạt **100% PASS** với 0 console errors, 0 page errors, 0 CSP violations, audit clean và giải phóng port triệt để.
3. Bộ kiểm chứng unit tuần tự đạt **12/12 files PASS** sạch sẽ không còn lỗi OOM.
4. Dirty tree, 6 tập tin đóng băng và `docs/CURRENT_STATE.md` được bảo toàn nguyên vẹn.
5. Toàn bộ bằng chứng được ghi tại [`docs/reviews/evidence/phase7-package03-gemini-fix04/`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package03-gemini-fix04/) và mã kịch bản tại [`work/phase7/package03-gemini-fix04/`](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix04/).
6. Sẵn sàng bàn giao cho Codex Review độc lập lượt 05. Chưa mở Gói 4–6.
