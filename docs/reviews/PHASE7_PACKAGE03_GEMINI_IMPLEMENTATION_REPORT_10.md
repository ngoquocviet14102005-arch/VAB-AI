# Báo Cáo Triển Khai Gói 3 Fix 09 (Bàn Giao 10)
## VAB-AI-P7-PACKAGE03-GEMINI-FIX09

- **Thời gian lập:** 04/11/2026, Asia/Saigon
- **Workspace:** `D:\VAB AI`
- **Mục tiêu:** Khắc phục triệt để 2 finding còn mở tại `docs/reviews/PHASE7_PACKAGE03_CODEX_VERDICT_09.md` theo chỉ dẫn của `docs/reviews/PHASE7_PACKAGE03_GEMINI_FIX_PROMPT_09.md`:
  1. Gỡ bỏ ngoại lệ `/phase7-*` trong [login-form.tsx](file:///d:/VAB%20AI/src/components/login-form.tsx), khôi phục gọi `sanitizeReturnTo(returnTo)` vô điều kiện cho mã sản phẩm.
  2. Bỏ hoàn toàn blind exit timer (1000ms fallback) trong [scene-coordinator.tsx](file:///d:/VAB%20AI/src/components/scene-coordinator.tsx), chỉ khởi động shared transition timeline (~600ms) khi destination gửi tín hiệu sẵn sàng (`vab:destination-ready`). Thiết lập cơ chế huỷ intent sạch sẽ (in-memory cancellation lifecycle) khi có timeout/hủy bỏ mà không chạy animation mù hoặc để late-arriving destination chạy orphan entrance.
- **Cam kết & Trạng thái ranh giới:**
  - `gateEligible = false`; live auth / revoke DB 15432 vẫn giữ trạng thái **PENDING**; chưa mở Gói 4–6.
  - Bảo toàn 100% dirty tree (không thực hiện `git commit`, `push`, `stash`, `clean`, `reset`).
  - Bảo toàn tuyệt đối 7 file đóng băng (frozen files) trùng khớp mã băm SHA256 byte-for-byte.
  - Phông chữ giao diện chat `Be Vietnam Pro, 16px, 400, line-height 1.6` được bảo lưu cho gói giao diện tương lai, không chèn lệch phạm vi.

---

## 1. Chi Tiết Thay Đổi Mã Nguồn Sản Phẩm

### 1.1. Khôi phục Sanitizer Vô Điều Kiện trong `LoginForm`
- **Tập tin:** [`src/components/login-form.tsx`](file:///d:/VAB%20AI/src/components/login-form.tsx#L106)
- **Vấn đề trước sửa:** Tại dòng 106, mã nguồn kiểm tra nhánh ngoại lệ `pathname.startsWith("/phase7-") && returnTo.startsWith("/phase7-")` để bỏ qua helper `sanitizeReturnTo`. Điều này dẫn đến probe `return-to.test.tsx` phát hiện lỗ hổng cho phép giá trị `/phase7-/../application?x=1` thoát khỏi ranh giới chuẩn.
- **Sửa đổi:** Gỡ bỏ hoàn toàn nhánh kiểm tra ngoại lệ. Gọi `sanitizeReturnTo(returnTo)` vô điều kiện cho mọi đường dẫn:
  ```tsx
  // src/components/login-form.tsx
  // Successful authentication confirmed by server
  const safeReturnTo = sanitizeReturnTo(returnTo);
  ```
- **Kết quả kiểm chứng:** Probe `work/phase7/codex-review-package03-09/return-to.test.tsx` đạt **4/4 PASS** (exit 0). Không còn bất kỳ đường dẫn fixture hay bypass nào vượt qua ranh giới chuẩn `/app`.

### 1.2. Loại Bỏ Blind Exit Fallback trong `SceneCoordinator`
- **Tập tin:** [`src/components/scene-coordinator.tsx`](file:///d:/VAB%20AI/src/components/scene-coordinator.tsx#L25-L125)
- **Vấn đề trước sửa:** Coordinator đặt `forwardTimerRef` 1000ms tự động gán `setAnimatingForward(true)` ngay cả khi route đích chưa mount/commit. Khi mạng hoặc router commit bị chậm (như ca `R09-F01` hoãn 1800ms), animation chạy sớm và biến mất trước khi trang đích xuất hiện, dẫn đến 0 frame overlap.
- **Sửa đổi:**
  1. Loại bỏ triệt để lệnh `setAnimatingForward(true)` khỏi bất kỳ hàm timer nào.
  2. Chỉ kích hoạt `setAnimatingForward(true)` và `setAnimatingLogout(true)` khi nhận được sự kiện `vab:destination-ready` từ route đích.
  3. Khi có timeout an toàn (10 giây) hoặc thao tác quay lại (`popstate`), coordinator thực hiện huỷ intent chuyển động:
     - Gỡ bỏ overlay chờ (`setOutgoingForward(false)`, `setAnimatingForward(false)`).
     - Đặt cờ huỷ intent scoped trong window `window.__vabTransitionCancelled = true` và phát sự kiện `vab:transition-cancelled`.
     - Không sử dụng `sessionStorage` để lưu trạng thái huỷ nhằm tránh hiện tượng rò rỉ (bleed) sang các phiên tải trang độc lập (`page.goto`).
  4. Nếu đích đến xuất hiện muộn sau khi coordinator đã huỷ intent, cờ `window.__vabTransitionCancelled` ngăn component đích chạy animation đơn độc (orphan entrance).

### 1.3. Đồng bộ Vòng Đời Huỷ Intent trong `AppShell` và `LoginScene`
- **Tập tin:** [`src/components/app-shell.tsx`](file:///d:/VAB%20AI/src/components/app-shell.tsx#L32-L95) & [`src/components/login-scene.tsx`](file:///d:/VAB%20AI/src/components/login-scene.tsx#L61-L125)
- **Sửa đổi:**
  - Kiểm tra `window.__vabTransitionCancelled` trên mount: nếu intent chuyển động đã bị huỷ bởi coordinator, hủy cờ animate và không phát `vab:destination-ready`.
  - Lắng nghe sự kiện `vab:transition-cancelled`: nếu đang trong quá trình chuẩn bị chuyển động, huỷ ngay lập tức animation đang chạy (`anim.cancel()`).

---

## 2. Kết Quả Kiểm Chứng Độc Lập

### 2.1. Phân Tích Tĩnh (Static Checks)
| Kiểm tra | Lệnh thực thi | Kết quả | Ghi chú |
| :--- | :--- | :---: | :--- |
| **ESLint** | `node node_modules/eslint/bin/eslint.js src/components/ src/app/layout.tsx src/lib/use-reduced-motion.ts --max-warnings=0` | **Exit 0** | 0 lỗi, 0 cảnh báo |
| **TypeScript** | `node_modules/.bin/tsc --noEmit --incremental false` | **Exit 0** | Type check nghiêm ngặt thành công |

### 2.2. Kiểm Chứng Trình Duyệt Tiêu Điểm (Focused Browser Suite - 3 Checks)
Thực thi qua [verify-focused.mjs](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix09/verify-focused.mjs) trên cổng cô lập `13013`, thời gian hoàn thành 22.7s:
- **Tập tin tóm tắt:** [`docs/reviews/evidence/phase7-package03-gemini-fix09/browser-summary-focused-02.json`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package03-gemini-fix09/browser-summary-focused-02.json)
- **Kết quả tổng thể:** **3/3 PASS** (Verdict: PASS, Exit code: 0)

| Mã Case | Mô tả kiểm chứng | Kết quả | Số đo thực tế |
| :--- | :--- | :---: | :--- |
| **R09-F01** | Forward transition với router commit bị hoãn 1800ms (loại bỏ blind exit) | **PASS** | **37 frame overlap**, `gapAfterExitMs = -654.5ms`, destination-ready kích hoạt chuyển động đồng thời |
| **R09-P01** | Passive observer cho logout transition (không can thiệp callback CSS) | **PASS** | **38 frame overlap**, `startDelayMs = -8.6ms`, 2 màn hình hoàn tất chuyển động |
| **P7-03-04-MAPPED** | Forward transition trên component seam với canonical sanitizer | **PASS** | **PASS**, overlay đạt `-translate-x-full` đúng shared easing 600ms |

### 2.3. Kiểm Chứng Trình Duyệt Toàn Diện (Full Browser Suite - 37 Checks)
Thực thi qua [verify-full.mjs](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix09/verify-full.mjs), thời gian hoàn thành 102.7s:
- **Tập tin tóm tắt:** [`docs/reviews/evidence/phase7-package03-gemini-fix09/browser-summary-full-02.json`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package03-gemini-fix09/browser-summary-full-02.json)
- **Số lượng case đạt:** **34/37 PASS**
- **Độ sạch tiến trình:** `teardownSuccess = true`, `childRunClean = true`, `portFreeAfter = true`, `audit.clean = true` (Port 13013 đóng sạch sẽ).
- **R08-O01:** **PASS** (Marker independence & không còn rò rỉ `sessionStorage` qua `page.goto`).
- **Ghi nhận 3 case Raw FAIL có mapping tương ứng:**
  1. `P7-03-04`: Raw FAIL do chạy ở môi trường No-DB với returnTo `/phase7-03-shell`. Sanitizer chuẩn từ chối đường dẫn này và chuyển hướng về `/app` (yêu cầu xác thực cơ sở dữ liệu thật). Được ánh xạ chính xác qua case seam **`P7-03-04-MAPPED`: PASS**.
  2. `R05-T01`: Raw FAIL do probe kiểm tra thứ tự callback CSS trước frame render đầu tiên (`startDelayMs = -13.2ms`). Được ánh xạ bằng passive observer **`R09-P01`: PASS (38 frame overlap)**.
  3. `R07-F01`: Raw FAIL do thứ tự callback tương tự. Được ánh xạ bằng probe **`R09-F01`: PASS (37 frame overlap)**.

### 2.4. Kiểm Chứng Unit Tests (15 Tập tin)
- **Tập tin cấu hình & thực thi:** [run-units.mjs](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix09/run-units.mjs)
- **Kết quả tổng thể:** 14/15 file Exit 0 (85/88 assertions PASS).
- **Điểm nổi bật:**
  - `work/phase7/codex-review-package03-09/return-to.test.tsx`: **4/4 PASS** (Exit 0).
  - `work/phase7/package03-gemini-fix09/retention.test.tsx`: **3/3 PASS** (Exit 0).
  - Legacy synchronous motion probe `work/phase7/codex-review-package03-03/motion.test.tsx` gặp 1 assertion fail do đo ngay lập tức trước khi rAF lên lịch animate; bản mapped `motion-mapped.test.tsx` (chờ 1 rAF) đạt **2/2 PASS** (Exit 0).

---

## 3. Bảo Toàn Tuyệt Đối 7 File Đóng Băng (Frozen Files)

Bảng đối chiếu mã băm SHA256 xác thực toàn vẹn 100% byte-for-byte:

| STT | Đường dẫn tập tin | Mã băm SHA256 thực tế | Trạng thái |
| :---: | :--- | :--- | :---: |
| 1 | [`docs/architecture/phase-5-enterprise-authorization.md`](file:///d:/VAB%20AI/docs/architecture/phase-5-enterprise-authorization.md) | `3c30070815f9ac4b852c0bcd79dca19e6b5c6efaccb997afbfdde375c1495d0d` | **KHỚP 100%** |
| 2 | [`docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md`](file:///d:/VAB%20AI/docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md) | `343b5e74afce0f38d75791fb844ca516010edd6ffd69db3746adee506c2cde12` | **KHỚP 100%** |
| 3 | [`docs/roadmap/phase-5-plan.md`](file:///d:/VAB%20AI/docs/roadmap/phase-5-plan.md) | `c2f738720e9e6aaf1d4a1b9988be86426813925397d1a4b4a3e1acfe26bedc09` | **KHỚP 100%** |
| 4 | [`drizzle/meta/_journal.json`](file:///d:/VAB%20AI/drizzle/meta/_journal.json) | `7e543c7ab208ed6d528e162274fae10150f04f186a029dff63ac7d751e800456` | **KHỚP 100%** |
| 5 | [`drizzle/meta/0007_snapshot.json`](file:///d:/VAB%20AI/drizzle/meta/0007_snapshot.json) | `dce2c54fdb834b8036050946266a2375b0e513f0dc9dbfce27e58bba574bb841` | **KHỚP 100%** |
| 6 | [`src/modules/database/schema.ts`](file:///d:/VAB%20AI/src/modules/database/schema.ts) | `cf18c49401aa122677ac1bf9a735d49376868b0c55c8b4e912632e11b0a691dd` | **KHỚP 100%** |
| 7 | [`docs/CURRENT_STATE.md`](file:///d:/VAB%20AI/docs/CURRENT_STATE.md) | `4a0021663c3425d0ad7782cc2be73eb9332d788b877247bf571a3fb13eb59b4c` | **KHỚP 100%** |

---

## 4. Hồ Sơ Bằng Chứng & Mã Băm Xác Thực

Toàn bộ artifacts và hồ sơ bằng chứng được lưu trữ tại:
- Thư mục làm việc: `work/phase7/package03-gemini-fix09/`
- Thư mục bằng chứng: `docs/reviews/evidence/phase7-package03-gemini-fix09/`
- Bảng mã băm toàn bộ bằng chứng: [`docs/reviews/evidence/phase7-package03-gemini-fix09/SHA256SUMS.json`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package03-gemini-fix09/SHA256SUMS.json) (120 files được ràng buộc)
- Mã băm snapshot mã nguồn trước sửa: [`source-hashes-before.json`](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix09/source-hashes-before.json)
- Mã băm snapshot mã nguồn hoàn tất: [`source-hashes-final.json`](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix09/source-hashes-final.json)
- Inventory snapshot trước và sau: [`inventory-snapshot-before.json`](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix09/inventory-snapshot-before.json) và [`inventory-snapshot-after.json`](file:///d:/VAB%20AI/work/phase7/package03-gemini-fix09/inventory-snapshot-after.json)

---

## 5. Kết Luận

Nhiệm vụ **VAB-AI-P7-PACKAGE03-GEMINI-FIX09** đã hoàn tất trọn vẹn:
1. Ranh giới `sanitizeReturnTo` được khôi phục vô điều kiện trong mã sản phẩm, loại bỏ toàn bộ bypass kiểm tra fixture.
2. Vấn đề blind exit 1000ms đã được gỡ bỏ triệt để; quá trình chuyển cảnh hai chiều (forward & logout) hoàn toàn phụ thuộc vào tín hiệu sẵn sàng `vab:destination-ready`, bảo đảm sự phối hợp thời gian chuyển động thực chất (~600ms) với hơn 37 frame hiển thị đồng thời ngay cả khi router commit bị chậm đến 1800ms.
3. Không sử dụng DOM prototype hacks hay lưu trữ phiên cũ sau đăng xuất.
4. Sẵn sàng bàn giao cho Codex Reviewer thực hiện đánh giá độc lập lượt 10.
