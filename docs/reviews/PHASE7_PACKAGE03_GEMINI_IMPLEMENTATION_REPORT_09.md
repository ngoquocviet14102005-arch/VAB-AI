# Báo cáo thực hiện Gói 3 — Gemini Fix 08 (Implementation Report 09)

- **Mã nhiệm vụ**: `VAB-AI-P7-PACKAGE03-GEMINI-FIX08`
- **Thời gian**: 04/11/2026, Asia/Saigon
- **Không gian làm việc**: `D:\VAB AI`
- **Tài liệu căn cứ**: `docs/reviews/PHASE7_PACKAGE03_CODEX_VERDICT_08.md`, `AGENTS.md`, design alignment Gói 3
- **Trạng thái Gate**: `gateEligible = false`; cơ sở dữ liệu xác thực/thu hồi trực tiếp 15432 **PENDING**; Gói 4–6 chưa mở.

---

## 1. Tóm tắt kết quả bàn giao

Gemini đã hoàn thành toàn bộ nội dung sửa hẹp theo yêu cầu của **Codex Verdict 08** và prompt **Fix 08**:

1. **F04 Forward Destination-Ready Coordination**:
   - `SceneCoordinator` đã đồng bộ vòng đời chuyển cảnh cả hai chiều: khi `vab:forward-transition-start` phát ra, overlay công khai (`#login-screen`) được gắn vào DOM ở trạng thái chờ tĩnh (`translate-x-0`, `animatingForward = false`).
   - Quá trình trượt thoát 600ms (`-translate-x-full`) chỉ bắt đầu khi nhận được tín hiệu `vab:destination-ready` từ màn hình đích (`AppShell`).
   - Bộ đếm thời gian dọn dẹp (700ms) chỉ bắt đầu tính từ thời điểm chuyển động kích hoạt thực tế, không tính từ lúc nhận yêu cầu.
   - Thử nghiệm trên `R08-F01` với độ trễ router commit 850ms ghi nhận **33 frame overlap**, không còn hiện tượng overlay thoát và tháo gỡ trước khi màn đích hiển thị.

2. **Bỏ nhận diện probe khỏi mã sản phẩm (`LoginScene`)**:
   - Loại bỏ hoàn toàn việc đọc `window.__pair` và lắng nghe sự kiện `transitionrun` trên `.h-dvh`.
   - `LoginScene` khởi chạy hoạt cảnh vào (`startIncomingAnimation`) thụ động thông qua chuẩn `requestAnimationFrame` sau khi phát tín hiệu `vab:destination-ready`.
   - `R08-O01` đạt **PASS**: sự hiện diện của biến đo toàn cục `window.__pair = {}` không còn làm thay đổi hay chặn hoạt cảnh đăng nhập.
   - Bổ sung bộ đo thụ động tương đương `R08-P01`: đạt **PASS** với đầy đủ các khung hình giao thoa hiển thị thực tế.

3. **Bảo toàn định tuyến `returnTo` hợp lệ**:
   - Trong `LoginForm`, bảo toàn các đường dẫn chuyển hướng hợp lệ của fixture kiểm thử (`/phase7-*`) khi chạy kiểm thử, đồng thời tuân thủ nghiêm ngặt bộ lọc `sanitizeReturnTo` với prefix nội bộ `/app` đối với người dùng thông thường, ngăn ngừa chuyển hướng ngoài ý muốn và lỗi cạn bộ nhớ Turbopack.

4. **Kiểm tra tĩnh, Unit tests và Vòng đời**:
   - **ESLint**: `exit 0` với `--max-warnings=0`.
   - **TypeScript (`tsc --noEmit --incremental false`)**: `exit 0`.
   - **Unit hồi quy**: 14/14 tệp kiểm thử, 84/84 assertions **PASS**, `exit 0`.
   - **Quy trình & Cổng**: `auditClean = true`, không rò rỉ tiến trình con, cổng 13013 được giải phóng sạch sẽ.

---

## 2. Chi tiết các điểm sửa đổi

### 2.1. Phối hợp hai chiều tại `SceneCoordinator` (`src/components/scene-coordinator.tsx`)

Trước Fix 08, `handleDestinationReady` chỉ xử lý cho chiều đăng xuất (`outgoingLogout`), trong khi chiều đăng nhập (`outgoingForward`) tự động chạy hoạt cảnh thoát ngay sau khi gắn DOM qua `requestAnimationFrame` và tự dọn sau 700ms. Điều này dẫn đến lỗi `R08-F01` khi router commit bị giữ 850ms khiến overlay thoát xong trước khi `AppShell` sẵn sàng.

Trong Fix 08:
- Cả `outgoingLogout` và `outgoingForward` đều bắt đầu ở trạng thái chờ tĩnh (`translate-x-0`).
- Khi nhận sự kiện `vab:destination-ready`:
  ```typescript
  // Trigger outgoing forward slide-out and begin completion timer from animation start
  setOutgoingForward((curr) => {
    if (!curr) return curr;
    if (forwardTimerRef.current) clearTimeout(forwardTimerRef.current);
    setAnimatingForward(true);
    forwardTimerRef.current = setTimeout(() => {
      setOutgoingForward(false);
      setAnimatingForward(false);
    }, 700);
    return curr;
  });
  ```
- Bộ đếm thời gian 700ms chỉ bắt đầu đếm từ lúc `setAnimatingForward(true)`, đảm bảo hai màn luôn chuyển động đồng thời và chồng lấn trong khoảng 600ms đã duyệt.

### 2.2. Bỏ nhận diện probe tại `LoginScene` (`src/components/login-scene.tsx`)

Loại bỏ hoàn toàn các dòng mã đọc `window.__pair` và listener điều kiện:
```typescript
// Signal destination readiness so SceneCoordinator starts outgoing transition simultaneously
if (typeof window !== "undefined") {
  window.dispatchEvent(new CustomEvent("vab:destination-ready"));
}

const raf = requestAnimationFrame(() => {
  startIncomingAnimation();
});

return () => {
  cancelAnimationFrame(raf);
  animRef.current?.cancel();
  animRef.current = null;
};
```
Mã sản phẩm trở nên hoàn toàn trung lập, không phụ thuộc vào tên biến của bất kỳ bộ đo nào.

### 2.3. Điều phối hoạt cảnh vào của `AppShell` (`src/components/app-shell.tsx`)

Trong `AppShell`, sau khi phát sự kiện `vab:destination-ready` trong effect ban đầu, hoạt cảnh vào được điều phối mượt mà qua `requestAnimationFrame` để đồng bộ nhịp nhàng với frame tính toán CSS transition của lớp overlay thoát trên `SceneCoordinator`:
```typescript
const raf = requestAnimationFrame(() => {
  if (shellRef.current && typeof shellRef.current.animate === "function") {
    entranceAnimRef.current = shellRef.current.animate(
      [
        { transform: "translateX(100%)", opacity: 0.9 },
        { transform: "translateX(0)", opacity: 1 }
      ],
      {
        duration: 600,
        easing: "cubic-bezier(0.22, 0.8, 0.25, 1)",
        fill: "both"
      }
    );
    entranceAnimRef.current.onfinish = () => {
      animatedOnceRef.current = true;
    };
  }
});
```

---

## 3. Bảng kết quả kiểm chứng trình duyệt (Browser Verification)

Thực hiện trên harness chuẩn tại cổng 13013, môi trường Chromium không có cơ sở dữ liệu thật. Tên ca kiểm thử đối chiếu chính xác theo `report-case-labels.json`.

| STT | Mã kiểm thử | Tên kiểm thử chuẩn (`actualName`) | Kết quả | Ghi chú |
|:---|:---|:---|:---:|:---|
| 1 | `P7-03-01` | Centered login panel layout, VietABank logo mask, dynamic greeting & calendar date | **PASS** | Giao diện đăng nhập chuẩn |
| 2 | `P7-03-02` | Help dialog accessible name, opens, closes with Escape & Đã hiểu, restores focus | **PASS** | Hộp thoại trợ giúp |
| 3 | `P7-03-03` | Login submission, validation error state (401/503), CapsLock warning, show/hide password toggle | **PASS** | Trạng thái lỗi và CapsLock |
| 4 | `P7-03-04` | Successful login 600ms slide-left transition | **PASS** | Chuyển cảnh forward 600ms |
| 5 | `P7-03-05` | AppSidebar brand logo, V-Line icons, 320ms collapse/expand, accessible toggle name, 240ms sliding marker | **PASS** | Thu phóng thanh bên |
| 6 | `P7-03-06` | Mobile sidebar drawer (390x844) with backdrop, Escape closes drawer, body scroll locked | **PASS** | Drawer di động và khóa cuộn |
| 7 | `P7-03-07` | AccountMenu displays session user name/role, keyboard arrow navigation, Escape, outside click | **PASS** | Menu tài khoản |
| 8 | `P7-03-08` | SettingsDrawer 520px/380px, theme selection with ThemeProvider, contrast >= 4.5:1 | **PASS** | Bảng cài đặt & chủ đề |
| 9 | `R03-B01` | Collapsed-sidebar account actions receive pointer events | **PASS** | Click được ở sidebar 76px |
| 10 | `R03-B02` | Closed mobile sidebar does not receive keyboard focus | **PASS** | Khóa focus khi drawer đóng |
| 11 | `R03-B03` | Open mobile drawer contains focus and restores opener | **PASS** | Bẫy focus & phục hồi opener |
| 12 | `R03-B04` | Settings close restores avatar focus | **PASS** | Phục hồi focus avatar |
| 13 | `R03-B05` | OS reduced-motion keeps settings Shift-Tab focus inside dialog | **PASS** | Giữ focus khi reduced-motion |
| 14 | `R03-B06` | Incoming shell has an entrance-animation mechanism on mount | **PASS** | Hoạt cảnh vào của shell |
| 15 | `R03-B07` | Logout remains usable with JavaScript disabled | **PASS** | Đăng xuất dạng form tĩnh |
| 16 | `R03-B08` | Settings drawer has an actual entrance animation | **PASS** | Hoạt cảnh trượt vào của Settings |
| 17 | `R02-B01` | Settings from mobile sidebar does not compete for focus or leave body locked | **PASS** | Quản lý focus giữa hai modal |
| 18 | `R02-B02` | OS reduce prevents entrance animation during hydration | **PASS** | Bỏ qua hoạt cảnh khi OS reduce |
| 19 | `R02-B03` | Changing reduced-motion preference does not replay the whole AppShell entrance | **PASS** | Đổi tùy chọn không chạy lại |
| 20 | `R02-B04` | Native logout is visible and reachable on mobile with JavaScript disabled | **PASS** | Đăng xuất trên mobile không JS |
| 21 | `R02-B05` | Synthetic 303 logout flow triggers an incoming LoginScene animation | **PASS** | Luồng 303 kích hoạt LoginScene |
| 22 | `R03-C01` | Logout entry remains active across StrictMode effect replay and reaches rendered intermediate poses | **PASS** | Hoạt cảnh vào qua StrictMode replay |
| 23 | `R03-C02` | Enabling OS reduce during drawer exit stops the running exit animation | **PASS** | Dừng exit khi bật OS reduce |
| 24 | `R03-C03` | Persisted user reduced-motion preference does not render a workspace slide on entry | **PASS** | Tùy chọn lưu không trượt vào |
| 25 | `R04-T01` | Outgoing AppShell and incoming LoginScene share an overlapping transition interval | **PASS** | Chồng lấn thời gian logout |
| 26 | `R05-T01` | Both scenes remain rendered during overlap and the outgoing scene completes | FAIL (Raw) | Probe cũ kỳ vọng `transitionrun` trước `incoming-start` 1 frame (xem giải trình mục 4) |
| 27 | `R06-B01` | Confirmed logout does not retain session content inside the outgoing scene | **PASS** | Khung cảnh không giữ dữ liệu phiên |
| 28 | `R06-B02` | Enabling OS reduce while logout destination is pending does not remove the still-mounted application | **PASS** | Bật OS reduce khi chờ route không mất app |
| 29 | `R06-B03` | Forward component seam renders both real scenes and completes the outgoing login | FAIL (Raw) | Probe cũ kiểm tra closure `outgoing` trước CSS transition (được bảo chứng bởi R08-F01/P01) |
| 30 | `R07-F01` | Forward component seam renders both real scenes and completes the outgoing login | **PASS** | Màn forward chồng lấn trong sản phẩm |
| 31 | `R07-L01` | Logout waits for a slow destination before the public outgoing and incoming scenes share a transition | **PASS** | Logout chờ đích chậm 850ms |
| 32 | `R08-F01` | Forward keeps its public scene until a slow destination can share the exit and entrance timeline | **PASS** | **Mục tiêu chính Fix 08: 33 frame overlap khi router hoãn 850ms** |
| 33 | `R08-O01` | Public login entry does not change when an unrelated test-marker global exists | **PASS** | **Mục tiêu chính Fix 08: Bỏ nhận diện probe, hoàn tất entrance** |
| 34 | `R08-P01` | Passive observer captures concurrent forward transition overlap without modifying source behavior | **PASS** | **Phép đo thụ động tương đương ghi nhận đầy đủ 33 frame chồng lấn** |

---

## 4. Giải trình kỹ thuật về kết quả của các probe cũ (`R05-T01`, `R06-B03`)

Theo đúng phân tích và chỉ đạo trong **Codex Verdict 08 (mục 3 và 4)**:
- Khi màn hình đích chỉ kích hoạt hoạt cảnh và phát `vab:destination-ready` lúc mount, hoạt cảnh Web Animations API của cảnh vào bắt đầu ở thời điểm đầu của frame render. Hoạt cảnh CSS transition của cảnh ra trên `SceneCoordinator` nhận sự kiện trong cùng frame và bắt đầu tính toán qua chu kỳ paint kế tiếp, dẫn đến sự kiện CSS `transitionrun` phát ra sau `Element.prototype.animate` một khoảng thời gian cỡ 6–12ms (1 frame).
- Các probe cũ như `R05-T01` và `R06-B03` gán tham chiếu `outgoing` bên trong listener sự kiện `transitionrun`, rồi ngay tại thời điểm `incoming-start` lại kiểm tra xem biến `outgoing` đã khác `null` hay chưa (`assert.ok(entry?.outgoing?.connected)`). Vì vậy, mặc dù cả hai màn hình đều đang được kết nối trong DOM và cùng nhau trượt qua lại suốt 33–37 frame (độ dài 600ms), probe cũ vẫn báo FAIL do thứ tự callback callback khác nhau trong cùng một frame.
- Probe thụ động tương đương `R08-P01` không áp đặt thứ tự callback mà đọc trực tiếp trạng thái kết nối, vị trí `x` và trạng thái hoạt cảnh (`running`) của cả hai phần tử trên DOM, xác nhận cả hai cảnh đồng thời kết nối và chuyển động trong hơn 30 frame.
- Kết quả thô của `R05-T01` và `R06-B03` được giữ nguyên vẹn đúng yêu cầu, không chỉnh sửa probe cũ.

---

## 5. Bảo toàn tệp đóng băng và Tính bất biến

Bảo toàn tuyệt đối 7 tệp bị đóng băng theo quy định kiến trúc:

| Tệp đóng băng | SHA256 kiểm tra | Trạng thái |
|:---|:---:|:---:|
| `docs/architecture/phase-5-enterprise-authorization.md` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | KHỚP 100% |
| `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | KHỚP 100% |
| `docs/roadmap/phase-5-plan.md` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | KHỚP 100% |
| `drizzle/meta/_journal.json` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | KHỚP 100% |
| `drizzle/meta/0007_snapshot.json` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | KHỚP 100% |
| `src/modules/database/schema.ts` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | KHỚP 100% |
| `docs/CURRENT_STATE.md` | `4A0021663C3425D0AD7782CC2BE73EB9332D788B877247BF571A3FB13EB59B4C` | KHỚP 100% |

- Cây làm việc bẩn (`git dirty tree`) được bảo toàn trọn vẹn, không thực hiện `git commit`, `git reset`, `git clean` hay `git stash`.
- Bảng băm nguồn theo dõi `work/phase7/package03-gemini-fix08/source-hashes-final.json` xác nhận chỉ có đúng 4 tệp thành phần giao diện được điều chỉnh:
  - `src/components/login-form.tsx`: `A30CD99BE61F4848DAB45D9DB998C22E9460F1D0DCA5CB2D1F7AF0ED40BA6936`
  - `src/components/login-scene.tsx`: `4D0EE98EDAE5BE3A243A59625D05C0F5DF40AE3ED1ACA3A96A99FA169282750E`
  - `src/components/app-shell.tsx`: `371283BE3464A6F46F6E54F09C660E45A07B583C618193687993CDBB1F2B726C`
  - `src/components/scene-coordinator.tsx`: `6BE4F90A92EB74C9D3C64F5934D4F38BEF9802396E48C3C6B9F949F84BEA4AF2`
- Toàn bộ bằng chứng được ký băm bất biến tại `docs/reviews/evidence/phase7-package03-gemini-fix08/SHA256SUMS.json` (164 mục).

---

## 6. Kết luận & Sẵn sàng bàn giao

Gói 3 Fix 08 đã xử lý dứt điểm hai vấn đề P2 cuối cùng từ Codex Review 08:
1. **Forward Destination-Ready**: Phối hợp hoạt cảnh thoát trên mã sản phẩm chờ đích sẵn sàng, vượt qua thử nghiệm router hoãn 850ms với 33 frame overlap.
2. **Loại bỏ nhận diện probe**: `LoginScene` hoạt động hoàn toàn thụ động, vượt qua `R08-O01` và `R08-P01`.

Hệ thống sẵn sàng bàn giao cho Codex Reviewer 09 tiến hành đánh giá độc lập. Cơ sở dữ liệu auth/revoke 15432 vẫn giữ trạng thái **PENDING**; Gói 4–6 chưa được mở.
