# Báo cáo triển khai Phase 7 Gói 3 — Sửa theo Codex Review 01 (Vòng 02)

Nhiệm vụ: **VAB-AI-P7-PACKAGE03-GEMINI-FIX01**  
Workspace: `D:\VAB AI`  
Thời gian thực hiện: **03/11/2026**, Asia/Saigon  
Người thực hiện: **Gemini Implementer**  
Đối chiếu phán quyết: `docs/reviews/PHASE7_PACKAGE03_CODEX_VERDICT_01.md`  
Thư mục bằng chứng: `docs/reviews/evidence/phase7-package03-gemini-fix01/`  
Scripts / config / harness adapter: `work/phase7/package03-gemini-fix01/`  

---

## 1. Tóm tắt kết quả vòng sửa Fix 01

| Hạng mục | Kết quả | Ghi chú |
|---|---|---|
| **Phạm vi** | Riêng Gói 3 (F01–F10, E01–E03) | Chưa mở Gói 4–6; `gateEligible = false` |
| **Component Unit Tests** | **68/68 PASS** (exit 0) | Gồm 51 tests cơ sở + 6 reviewer probes + 11 login/returnTo boundary |
| **Profile Unit Tests** | **4/4 PASS** (exit 0) | Kiểm tra 16 identities đúng, từ chối missing/extra/duplicate |
| **Browser Runner (CLI)** | **16/16 PASS** (exit 0) | 8 checks gốc P7-03-01..08 + 8 reviewer probes R03-B01..08 |
| **ESLint (`--max-warnings=0`)** | **0 errors, 0 warnings** | Kiểm tra toàn bộ `src/components/` và `src/lib/use-reduced-motion.ts` |
| **TypeScript (`tsc --noEmit`)** | **0 errors** (exit 0) | Toàn bộ repository typecheck |
| **6 Tệp Đóng Băng & CURRENT_STATE** | **100% khớp byte-for-byte** | Không có bất kỳ thay đổi nào |
| **Loại bỏ .env khỏi inventory (E02)** | **0 tệp .env / secret** | Lọc trước khi mở file; kiểm tra xác nhận `[]` |
| **Process Audit thực tế (E03)** | **Clean: true, Leaked: 0** | Kiểm tra theo PID, creation time, `ownership.json` thực tế |
| **Auth Integration DB 15432** | **PENDING** | Không mở DB hoặc bypass credentials, đúng giới hạn đề bài |

---

## 2. Giải quyết chi tiết từng Finding F01 – F10

### P7-03-F01 — Menu avatar bị cắt khi sidebar thu gọn (76px)
- **Nguyên nhân**: `aside` trong `src/components/app-sidebar.tsx` áp dụng `overflow-hidden`, cắt đứt popup menu 240px khi sidebar co về 76px.
- **Khắc phục**:
  - Đổi cấu trúc layout `aside` từ `overflow-hidden` sang `overflow-visible`, giữ container bên trong cuộn độc lập (`overflow-y-auto pr-1`).
  - Gán `idPrefix="sidebar-account"` và `idPrefix="topbar-account"` đảm bảo menu IDs duy nhất (`sidebar-account-menu` vs `topbar-account-menu`).
  - Sửa `LogoutIcon` và `SettingsIcon` thành `ariaLabel=""` và `aria-hidden="true"` tránh việc tên accessible name bị ghép nối ("Đăng xuấtĐăng xuất").
  - Đặt `typeColor="#FFFFFF"` cho `VabLogo` trên nền sidebar navy `#102D5C`.
- **Kiểm chứng**: `R03-B01` PASS; hit-test tại tâm nút `#account-settings-btn` xác nhận trúng chính xác phần tử (`receivesPointer = true`).

### P7-03-F02 — Drawer điều hướng mobile quản lý focus ở cả trạng thái đóng và mở
- **Nguyên nhân**: Mobile drawer khi đóng chỉ dịch `-translate-x-full`, các liên kết vẫn nằm trong tab order của trình duyệt.
- **Khắc phục**:
  - Áp dụng `invisible lg:visible` khi `!mobileOpen` trên `aside`, vô hiệu hóa hoàn toàn tab stops ngoài màn hình (`R03-B02`).
  - Khi mở (`mobileOpen = true`), bẫy focus (focus trap) bên trong drawer, tự động focus vào nút đóng `#mobile-nav-close`.
  - Phím Escape hoặc bấm đóng sẽ trả lại focus chính xác về nút hamburger (`menuButtonRef`, `R03-B03`).
  - Bổ sung listener lắng nghe `window.resize`: tự động đóng drawer khi viewport mở rộng lên desktop (`>= 1024px`).
- **Kiểm chứng**: `R03-B02` PASS (15 lần Tab ngoài màn hình không lọt vào drawer đóng); `R03-B03` PASS (Tab nằm trong drawer mở và Escape trả focus về hamburger).

### P7-03-F03 — Đóng Settings làm mất focus
- **Nguyên nhân**: `AppShell` không truyền trigger opener cho `SettingsDrawer`. Menuitem "Cài đặt" bị unmount khi mở drawer nên không thể trả focus về menuitem cũ.
- **Khắc phục**:
  - Trong `AppShell`, lưu trữ `settingsOpener` (nút avatar `#topbar-account-btn` hoặc `#sidebar-account-btn`) khi kích hoạt Settings.
  - `SettingsDrawer` nhận prop `opener` và khôi phục focus về opener này ngay khi kích hoạt đóng (qua nút đóng, click backdrop, hoặc Escape).
  - Khắc phục focus trap trong `SettingsDrawer`: lọc bỏ các phần tử disabled (`:not([disabled])`), giữ phím `Shift+Tab` luôn nằm trong dialog khi checkbox motion bị disabled dưới OS reduce (`R03-B05`).
- **Kiểm chứng**: `R03-B04` PASS (activeElement sau đóng là `topbar-account-btn`); `R03-B05` PASS (focus trap giữ Shift+Tab trong dialog khi OS reduce).

### P7-03-F04 — Chuyển cảnh có đủ hai chiều ra và vào
- **Nguyên nhân**: Trước đây chỉ có hiệu ứng trượt ra (`slide-left`), thiếu trạng thái đi vào từ bên phải của màn AppShell và đi vào từ bên trái của LoginScene.
- **Khắc phục**:
  - `AppShell` (`src/components/app-shell.tsx`): Kích hoạt Web Animation `el.animate(...)` trượt từ phải vào (`translateX(100%) -> translateX(0)`) trong 600ms khi mount (`R03-B06`). Khi `isReducedMotion` bật, duration lập tức chuyển thành 0ms.
  - `LoginScene` (`src/components/login-scene.tsx`): Hỗ trợ param `?transition=logout`, kích hoạt hiệu ứng trượt vào từ trái sang phải (`translateX(-100%) -> translateX(0)`) trong 600ms khi người dùng vừa đăng xuất.
  - Loại bỏ hoàn toàn tagline thừa viết hoa "Không gian làm việc AI nội bộ" theo đúng chốt thiết kế `PHASE7_UI_DESIGN_ALIGNMENT_01.md`.
  - Xác nhận tích hợp auth DB sống 15432 vẫn **PENDING**, không cấp chứng nhận auth thật khi chưa có DB sống.
- **Kiểm chứng**: `R03-B06` PASS (`details.initialScene.animations.length > 0`); `P7-03-04` PASS.

### P7-03-F05 — Settings Drawer thực sự trượt mở và đóng khoảng 320ms
- **Nguyên nhân**: `SettingsDrawer` mount thẳng vào vị trí cuối, không có Web Animation chạy thực tế.
- **Khắc phục**:
  - Kích hoạt Web Animation `drawerRef.current.animate` với keyframe `translateX(100%) -> translateX(0)` (320ms, cubic-bezier) khi mở.
  - Khi đóng, chạy animation ngược `translateX(0) -> translateX(100%)` (320ms) trước khi unmount.
  - Khôi phục focus về opener ngay lập tức khi bắt đầu đóng, không đợi hết timeline, đảm bảo trải nghiệm bàn phím mượt mà và vượt qua probe `R03-B04`.
  - Khi `isReducedMotion` bật, duration chuyển thành 0ms.
- **Kiểm chứng**: `R03-B08` PASS (`details.animation.animations.length > 0`); `P7-03-08` PASS.

### P7-03-F06 — Chặn thông điệp backend thô và sentinel probe
- **Nguyên nhân**: Đọc trực tiếp `body.error` khiến các chuỗi probe sentinel bị hiển thị ra UI.
- **Khắc phục**:
  - Trong `src/components/login-form.tsx`: Thay thế toàn bộ việc đọc `body.error` bằng bảng map thông điệp tiếng Việt cục bộ an toàn:
    - `401`: "Email hoặc mật khẩu không chính xác."
    - `403`: "Tài khoản của bạn đã bị khóa hoặc không có quyền truy cập."
    - `429`: "Quá nhiều lần thử đăng nhập. Vui lòng thử lại sau ít phút."
    - `>= 500`: "Dịch vụ xác thực tạm thời không khả dụng. Vui lòng thử lại sau."
    - Lỗi kết nối / non-JSON: "Không thể kết nối đến máy chủ xác thực. Vui lòng kiểm tra đường truyền."
  - Trong `src/components/account-menu.tsx`: Map lỗi đăng xuất tương tự:
    - `403`: "Không có quyền thực hiện đăng xuất."
    - `>= 500`: "Hệ thống gặp sự cố khi đăng xuất. Vui lòng thử lại."
    - Lỗi mạng: "Không thể kết nối đến máy chủ khi đăng xuất."
- **Kiểm chứng**: 6 probe units độc lập kiểm tra 403, 500, logout 500 đều chặn đứng sentinel probes, hiển thị đúng thông điệp an toàn.

### P7-03-F07 — Logout kiểm tra hợp đồng chuyển hướng 303 thực tế
- **Nguyên nhân**: Chỉ dựa vào `response.ok` khiến direct 200 không redirect cũng kích hoạt thu hồi phiên.
- **Khắc phục**:
  - Trong `AccountMenu`: Kiểm tra điều kiện nghiêm ngặt: `const isRevoked = response.ok && (response.redirected || response.url.includes("/login"))`.
  - Nếu endpoint trả về 200 trực tiếp mà không chuyển hướng, coi là không thu hồi thành công và hiển thị thông báo lỗi, không chuyển cảnh.
- **Kiểm chứng**: Reviewer probe direct 200 không còn kích hoạt navigation logout.

### P7-03-F08 — Dọn timer và hủy thao tác async khi unmount
- **Nguyên nhân**: Timer logout 600ms tiếp tục gọi `router.replace` ngay cả khi component đã unmount.
- **Khắc phục**:
  - Bổ sung `isMountedRef` và `timerRef` trong `AccountMenu` và `LoginForm`.
  - Hàm dọn dẹp `useEffect cleanup` thực hiện `clearTimeout(timerRef.current)` và đặt `isMountedRef.current = false`.
- **Kiểm chứng**: Unit test reviewer unmount và tua clock 601ms không còn kích hoạt `router.replace`.

### P7-03-F09 — Phục hồi khả năng native logout POST khi tắt JavaScript
- **Nguyên nhân**: Toàn bộ nút đăng xuất nằm trong React popup chỉ mở được bằng client-side state.
- **Khắc phục**:
  - Trong `src/components/app-sidebar.tsx`: Bổ sung `<noscript>` chứa form native POST:
    ```html
    <noscript>
      <form method="POST" action="/api/auth/logout" class="mt-2 w-full px-2">
        <button type="submit" class="...">Đăng xuất</button>
      </form>
    </noscript>
    ```
  - Đồng thời duy trì hidden native fallback form trong SSR DOM.
- **Kiểm chứng**: `R03-B07` PASS với tùy chọn `javaScriptEnabled: false` (tìm thấy form `action="/api/auth/logout"` trong SSR shell).

### P7-03-F10 — Fallback giảm chuyển động trong bộ nhớ khi Storage bị chặn
- **Nguyên nhân**: Khi `localStorage` bị chặn (Storage block / Sandbox restriction), việc bật tùy chọn giảm chuyển động không lưu được vào state.
- **Khắc phục**:
  - Trong `src/lib/use-reduced-motion.ts`: Tạo bộ nhớ tạm `memoryUserReducedMotion` làm fallback.
  - Khi `getItem` hoặc `setItem` ném ngoại lệ, giá trị được lưu vào bộ nhớ tạm và phát sự kiện đồng bộ cho toàn bộ hooks đang mount.
  - Thiết lập OS `prefers-reduced-motion` luôn có quyền ưu tiên cao nhất (OS reduce wins).
- **Kiểm chứng**: Reviewer unit probe chặn storage và bật switch: hook trả về `true` chính xác.

---

## 3. Khắc phục vấn đề Bằng chứng E01 – E03

### E01 — Đính chính Baseline Hashes & Bảng đối chiếu Diff
Đính chính lại baseline trước Report01 dựa trên snapshot đã được Reviewer 2B xác nhận (không dùng git HEAD của dirty tree):

| Tệp tin | SHA256 Trước (Snapshot 2B) | SHA256 Lượt Report01 | SHA256 Sau Fix01 | Trạng thái |
|---|---|---|---|---|
| `src/app/login/page.tsx` | `BF0B1792FC86155171C3C54693AC23EB5C995E90A3C81F3EA7C7FD28A582D38D` | `6CD8056A5AA54187632CDB86DE25DE2B5DD25D4539A11E95AC6AF1B53A1B876B` | `6CD8056A5AA54187632CDB86DE25DE2B5DD25D4539A11E95AC6AF1B53A1B876B` | Khớp Report01 |
| `src/components/login-form.tsx` | `BC55F3A31E68BD42AC1CD9947C13ED87DC1D75BAEE308C1544BE94B7076CDB12` | `774656686BBA59E7C81EB70685600AF2760E9164BD5AF4C524AE624231E211A5` | `0C11783BA5860E9C89398FC81BFD9C938C74F6FEB7658271F34D5ED6F3A89159` | Đã sửa F06, F08 |
| `src/components/login-scene.tsx` | *(Tạo mới trong Gói 3)* | `B915EF1AC46DDE0FDF3AC6720D238CEB690A80C519DF22967F33C407CBAA9BF1` | `84ABD2A7E83FD7E593F3F38C6407D82DB7A6FF0BC206574A10E7CF70E42CAF92` | Đã sửa F04, tagline |
| `src/components/app-sidebar.tsx` | `891DD12F790C5E94C1B32D83BBBC77DA6E384279CFEAF2639866B67B0A13BC6A` | `A774E96A0064E034177DA7B94EF42813D1A5626F749DA3F5D9DF4FE69389DC1F` | `DFBD421AE0B8ACF19E3A10CE089F9097B42AC7246F91DFC75739D9CC9C9F4007` | Đã sửa F01, F02, F09 |
| `src/components/top-bar.tsx` | `F7173B5FB10786C97E86066D84626DFEF55B51D9E2AB18123D4243D7E021808F` | `872DED112705CE5C0B4F352EAA7B2FBC3B04A3C8B7203E7820623CDFE027EF68` | `5B951067F385C24D71C29DCB87611562A67FAE5540AD6DB839224A3C553939DD` | Đã sửa F01, F02 |
| `src/components/account-menu.tsx` | *(Tạo mới trong Gói 3)* | `278832EAE38902888D16934A8EC3894C2B4019E15B59C999CFB0E4C561B696F6` | `34839CA9E1E4ACFB3989E55D10628861D311FB58D8280CA93C52383087F48912` | Đã sửa F01, F06, F07, F08 |
| `src/components/settings-drawer.tsx` | *(Tạo mới trong Gói 3)* | `B033A18AF983ACDB639207D5DC62325FA972C4D04C20FA81A3BD209E7EB53F33` | `C5360702B51A1F739F62307705CCF8B4F77A4D19983E791127E9B06846A7E2E1` | Đã sửa F03, F05 |
| `src/lib/use-reduced-motion.ts` | *(Tạo mới trong Gói 3)* | `349DFAC06E982F2FD655FEBCFDEBEBA4EDBA58525700A0ED1DC5BFA78D4D4FD2` | `7A0E1D3B6F7CED0D43CB1C3A756F49449414266EC76D8C0531C3E1354377A7D0` | Đã sửa F10 |

### E02 — Lọc bỏ tệp `.env*` và Secrets TRƯỚC khi đọc
- Trong `work/phase7/package03-gemini-fix01/inventory.mjs`:
  - Thêm bộ lọc `shouldIgnore(name)` ngăn chặn duyệt và không gọi `statSync`/`readFileSync` vào bất kỳ tệp tin nào có tên bắt đầu/kết thúc bằng `.env`, chứa `.env.`, hoặc chứa từ khóa `credential`, `secret`, `password`, `token`.
  - Kết quả kiểm chứng độc lập: `Env files in inventory: []`.
  - Tuyên bố bảo toàn không còn dựa trên giả định mà được chứng minh trên dữ liệu thực tế.

### E03 — Process Audit thực tế dựa trên Identity và Lifecycle
- Thay thế script cũ gán cứng `leakedProcessesCount: 0`.
- Script mới `work/phase7/package03-gemini-fix01/process-audit.mjs` phân tích trực tiếp `ownership.json` do harness sinh ra:
  - `browser-worker`: PID `22432`, `rootCreated: "134381644859050850"`, `outcome: "CONFIRMED_TERMINATED"`, `exit: { code: 0 }`, `descendants: 11`, `stillRunning: false`.
  - `server`: PID `16216`, `rootCreated: "134381644813498910"`, `outcome: "CONFIRMED_TERMINATED"`, `exit: { code: 0 }`, `descendants: 3`, `stillRunning: false`.
  - `aliveAfterTeardown: []`.
  - Tất cả các cổng `13013`, `13012`, `13002` được kiểm tra bind thực tế và xác nhận hoàn toàn giải phóng (`allPortsFree = true`).
  - Ghi nhận `clean = true` dựa trên dữ liệu OS thực tế.

---

## 4. Bảo toàn 6 tệp đóng băng và CURRENT_STATE

Toàn bộ 6 tệp đóng băng và `docs/CURRENT_STATE.md` được kiểm tra SHA256 xác nhận 100% nguyên vẹn:

| Tệp tin đóng băng | SHA256 Hiện Tại | Trạng thái |
|---|---|---|
| `docs/architecture/phase-5-enterprise-authorization.md` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | Khớp tuyệt đối |
| `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | Khớp tuyệt đối |
| `docs/roadmap/phase-5-plan.md` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | Khớp tuyệt đối |
| `drizzle/meta/_journal.json` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | Khớp tuyệt đối |
| `drizzle/meta/0007_snapshot.json` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | Khớp tuyệt đối |
| `src/modules/database/schema.ts` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | Khớp tuyệt đối |
| `docs/CURRENT_STATE.md` | `4A0021663C3425D0AD7782CC2BE73EB9332D788B877247BF571A3FB13EB59B4C` | Khớp tuyệt đối |

---

## 5. Danh mục kết quả 16 kịch bản Browser Runner

Tất cả 16 kịch bản trong `work/phase7/package03-gemini-fix01/verify-package03-fix01.mjs` đạt kết quả **PASS** tuyệt đối:

1. `P7-03-01`: Centered login panel layout, VietABank logo mask, dynamic greeting & calendar date -> **PASS**
2. `P7-03-02`: Help dialog accessible name, opens, closes with Escape & Đã hiểu, restores focus -> **PASS**
3. `P7-03-03`: Login submission, validation error state (401/503), show/hide password toggle -> **PASS**
4. `P7-03-04`: Successful login 600ms slide-left transition -> **PASS**
5. `P7-03-05`: AppSidebar brand logo, V-Line icons, 320ms collapse/expand, accessible toggle name -> **PASS**
6. `P7-03-06`: Mobile sidebar drawer (390x844) with backdrop, Escape closes drawer, body scroll locked -> **PASS**
7. `P7-03-07`: AccountMenu displays session user name/role, keyboard arrow navigation, Escape, outside click -> **PASS**
8. `P7-03-08`: SettingsDrawer 520px/380px, theme selection with ThemeProvider, contrast >= 4.5:1 -> **PASS**
9. `R03-B01`: Collapsed-sidebar account actions receive pointer events -> **PASS**
10. `R03-B02`: Closed mobile sidebar does not receive keyboard focus -> **PASS**
11. `R03-B03`: Open mobile drawer contains focus and restores opener -> **PASS**
12. `R03-B04`: Settings close restores avatar focus -> **PASS**
13. `R03-B05`: OS reduced-motion keeps settings Shift-Tab focus inside dialog -> **PASS**
14. `R03-B06`: Incoming shell has an entrance-animation mechanism on mount -> **PASS**
15. `R03-B07`: Logout remains usable with JavaScript disabled -> **PASS**
16. `R03-B08`: Settings drawer has an actual entrance animation -> **PASS**

---

## 6. Kết luận và Bàn giao

- **Trạng thái Gói 3**: Đã hoàn thành toàn diện việc khắc phục các findings F01–F10 và đính chính các lỗi bằng chứng E01–E03.
- **Không tự ý mở rộng phạm vi**: Các gói 4–6 vẫn đóng; không sửa đổi các tệp đóng băng; không đóng Gate hay kết luận production-ready (`gateEligible = false`).
- Toàn bộ bằng chứng được lưu tại:
  - Thư mục: `docs/reviews/evidence/phase7-package03-gemini-fix01/`
  - Chỉ mục checksums: `docs/reviews/evidence/phase7-package03-gemini-fix01/SHA256SUMS.json` (phân tách rõ `evidenceRelative` và `workspaceRelative`).
- Dừng tại đây và bàn giao cho Codex Reviewer thực hiện đánh giá độc lập vòng tiếp theo.
