# BÁO CÁO TRIỂN KHAI PHASE 7 — GÓI 2A (REVISION 15)

- **Mã nhiệm vụ**: `VAB-AI-P7-PACKAGE02A-CLAUDE-REV15`
- **Ngày thực hiện**: `2026-11-02`
- **Phạm vi**: Xử lý tập trung duy nhất finding `P7-2A-R14-01` (P2) từ `docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_14.md` theo chỉ thị tại `docs/reviews/PHASE7_PACKAGE02A_CLAUDE_FIX_PROMPT_15.md`.
- **Ranh giới tuân thủ**:
  - Giữ nguyên 100% mã nguồn sản phẩm (`src/components/theme-provider.tsx`, `src/components/theme-script.ts`, brand components, CSP, auth, API, guards) và toàn bộ 30 tệp lifecycle/cleanup/fault/aggregate đã đạt ở Review 14 (xác nhận bằng bảng băm SHA256 mục 6.2).
  - Bảo toàn nguyên trạng `docs/reviews/PHASE7_PACKAGE02A_IMPLEMENTATION_REPORT_14.md`, `docs/reviews/evidence/phase7-package02a-rev14/`, `work/phase7/codex-review-package02a-14/`, `docs/reviews/evidence/phase7-package02a-codex-review-14/`, 6 tệp đóng băng (frozen files) và toàn bộ hồ sơ lịch sử.
  - Dừng nghiêm ngặt tại ranh giới Gói 2A để bàn giao Codex review độc lập; chưa mở Gói 2B hoặc các gói bố cục UI.

---

## 1. Đính Chính Chính Thức Con Số Gap Của Report 14 (`P7-2A-R14-01`)

Trong `PHASE7_PACKAGE02A_IMPLEMENTATION_REPORT_14.md`, chỉ số `worstUnobservedRenderGapMs = 74.6 ms` (và các `maxUnobservedRenderGapMs` theo từng kịch bản từ `26.5 ms` đến `74.6 ms`) **được đính chính và thu hồi** vì công thức cũ tại `work/phase7/lifecycle/anti-flash-verifier.mjs` tính:

```js
dead = Math.max(0, postFirstPaintRenders[i].startMs - postFirstPaintRenders[i - 1].endMs);
```

Công thức này mắc ba sai lệch mô hình thời gian:
1. **Với `screencast` (`Page.screencastFrame`)**: `startMs` là mốc hoán đổi khung hình của compositor (`evt.metadata.timestamp`), còn `endMs` là thời điểm tiến trình Node nhận sự kiện qua CDP/IPC (`Date.now()`). Một ảnh PNG đơn lẻ chụp tại `swapMs` **không** chứng minh trạng thái pixel liên tục trong suốt đoạn trễ truyền tải `[swapMs, deliveryMs]`. Trừ `previous.endMs` khiến độ trễ IPC càng cao thì khoảng mù báo cáo càng nhỏ giả tạo (ví dụ hai frame swap cách nhau `160 ms` tại `40 ms` và `200 ms` kèm `100 ms` trễ IPC bị báo thành `200 - 140 = 60 ms`). Ngoài ra, nhánh fallback cũ gán `startEpochMs = endEpochMs` khi thiếu `metadata.timestamp` làm mất thông tin bất định trước thời điểm nhận.
2. **Với `cdp-screenshot` (`Page.captureScreenshot`)**: `[startMs, endMs]` (`[requestMs, responseMs]`) là khoảng bất định chứa **một** thời điểm chụp đơn lẻ chưa biết `t_i ∈ [requestMs, responseMs]`, không phải độ phủ pixel liên tục trên toàn đoạn `[requestMs, responseMs]` và cũng không được phép giả định chụp đúng tại trung điểm `(startMs + endMs) / 2`.
3. **Biên cửa sổ quan sát**: Chưa tính cận trên bảo thủ tại biên đầu từ `firstPaintMs` đến cận muộn nhất của mẫu đầu tiên (`U_1 - firstPaintMs`) và biên cuối đến `hydrationSettledMs` / `declaredWindowEndMs`.

> **Bản chất đính chính**: Việc thu hồi con số `74.6 ms` của Report 14 là đính chính **cận trên độ nhạy thời gian của bộ đo**, **không phải** bằng chứng sản phẩm VAB AI bị flash. Trong cả dữ liệu Rev 14 lẫn lượt chạy CLI cô lập thật ở Rev 15, mọi mẫu DOM `rAF` và mọi khung PNG giải mã thực tế trước/sau hydration trên 6 kịch bản dương tính đều có `0` vi phạm màu/theme (`flashDetected = false`). Sau khi sửa sang cận trên bảo thủ ở Rev 15, trên CLI ứng dụng thật giá trị cận trên bảo thủ trên toàn bộ 6 kịch bản dương tính là **`worstUnobservedRenderGapMs = 186.3 ms`** (từng kịch bản từ **`92.7 ms`** đến **`186.3 ms`**, xem Bảng 4.2).

---

## 2. Thiết Kế Sửa Đổi Mô Hình Thời Gian & Cận Trên Bảo Thủ (`anti-flash-verifier.mjs`)

### 2.1. Phân tách ngữ nghĩa thời gian theo nguồn mẫu
Trong [`analyzeAntiFlashCapture`](work/phase7/lifecycle/anti-flash-verifier.mjs) và [`startRenderedFrameCapture`](work/phase7/lifecycle/anti-flash-verifier.mjs):
- **`screencast` có `evt.metadata.timestamp` hợp lệ (`swapTimestampKnown: true`)**:
  - Phân loại `temporalKind = "frame-swap-point"`.
  - Biểu diễn điểm thời gian chụp tức thời chính xác `[L_i, U_i] = [swapMs, swapMs]` (`timingUncertaintyMs = 0`).
  - Thời điểm Node nhận frame (`deliveryMs = endMs`) và `deliveryLatencyMs = endMs - startMs` chỉ được lưu riêng trong telemetry (`screencastDeliveryLatency`), tuyệt đối không tham gia thu hẹp khoảng trống giữa các lần render. Tăng `endMs` mà không thêm frame giữ `maxUnobservedRenderGapMs` **bất biến**.
- **`screencast` thiếu hoặc lệch `evt.metadata.timestamp` (`swapTimestampKnown: false`)**:
  - Trong `onScreencastFrame`, không còn ngầm coi `endEpochMs` là thời điểm swap đã biết; gắn cờ tường minh `swapTimestampKnown: false` (`temporalKind = "delivery-only-unknown-swap"`).
  - Vì thời điểm swap thực trước `deliveryMs` không có cận dưới, [`computeConservativeRenderGapBounds`](work/phase7/lifecycle/anti-flash-verifier.mjs) trả `upperBoundStatus = "UNKNOWN"`, `upperBoundUnknownReason = "screencast_frame_missing_swap_timestamp"`, và `maxUnobservedRenderGapMs = null`. Hàm tổng hợp [`deriveAntiFlashSummaryStatus`](work/phase7/lifecycle/anti-flash-verifier.mjs) xuất `coverageBoundConfidence = "PARTIAL_UNKNOWN_UPPER_BOUND"` và `worstUnobservedRenderGapMs = null`, không bịa số nhỏ.
- **`cdp-screenshot` (`Page.captureScreenshot`)**:
  - Phân loại `temporalKind = "request-response-bracket"`.
  - Biểu diễn khoảng bất định `[L_i, U_i] = [requestMs, responseMs]` chứa đúng một thời điểm chụp chưa biết `t_i ∈ [L_i, U_i]` với `timingUncertaintyMs = responseMs - requestMs`.
  - Xóa bỏ hoàn toàn phép lấy trung điểm `(startMs + endMs) / 2` trong `samplingResolution.renderedFrames` (`midpointAssumedExact: false`).
  - Đếm và công bố số lần gọi `Page.captureScreenshot` bị lỗi/timeout sau khi điều hướng đã commit thông qua `droppedScreenshotPolls`.

### 2.2. Thuật toán nghiệm đúng cận trên bảo thủ (`computeConservativeRenderGapBounds`)
Xét cửa sổ quan sát đã khai báo `[W_start, W_end]` với `W_start = firstPaintMs`, mốc ổn định hydration `W_settled = hydrationSettledMs`, và `W_end = max(W_settled, max_i U_i)` trên tập các mẫu hợp lệ sau `firstPaintMs` có khoảng bất định hữu hạn `{[L_1, U_1], ..., [L_n, U_n]}`:
- Một khoảng mở `(a, b) ⊆ [W_start, W_end]` có thể không chứa bất kỳ thời điểm chụp thực `t_i ∈ [L_i, U_i]` nào dưới lựa chọn bất lợi nhất (adversarial realization) **khi và chỉ khi** với mọi mẫu `i ∈ {1..n}` đều thỏa `L_i <= a` hoặc `U_i >= b` (tức không tồn tại mẫu `i` nào có toàn bộ khoảng bất định `[L_i, U_i]` nằm lọt hẳn bên trong `(a, b)`).
- Cực đại hóa `b - a` trên tập điểm tới hạn hữu hạn `a ∈ {W_start} ∪ {L_i}` và `b ∈ {W_end} ∪ {U_j}` (`b > a`) cho nghiệm đúng chính xác (`exact supremum`) `maxUnobservedRenderGapMs` cùng cửa sổ tệ nhất `worstGapWindow = { startMs, endMs, gapUpperBoundMs }`, xử lý tự nhiên cả:
  - Điểm swap tức thời (`L_i = U_i`),
  - Khoảng bất định screenshot kéo dài hoặc chồng lấp (`overlappingBracketPairs`),
  - Khoảng trễ biên đầu từ `firstPaintMs` (`leadingBoundaryGapUpperBoundMs`, đồng thời gán cho `firstRenderAfterPaintLagMs`, tách bạch với cận sớm `firstRenderAfterPaintEarliestMs`),
  - Khoảng trống biên cuối tới `hydrationSettledMs` (`trailingHydrationGapUpperBoundMs`, `hydrationWindowGapUpperBoundMs`) và tới `W_end` (`trailingBoundaryGapUpperBoundMs`).
- Giữ nguyên 100% ngưỡng màu pixel, phân loại phase render và điều kiện lọc frame hiện hữu (không đổi threshold hay phân loại phase để né mẫu thử).

---

## 3. Tái Hiện Lỗi Trước Khi Sửa & Kiểm Chứng Sau Khi Sửa

Mọi lượt chạy đều ghi ra đường dẫn write-once riêng biệt dưới `docs/reviews/evidence/phase7-package02a-rev15/`, giữ nguyên cả các lượt chạy lỗi cấu hình trung gian, không ghi đè và không cộng gộp số test giữa các lần chạy.

### 3.1. Nhật ký đầy đủ từng lượt thực thi (không cộng lặp rerun)

| Thứ tự | Mục tiêu chạy | Thư mục bằng chứng (`docs/reviews/evidence/phase7-package02a-rev15/...`) | Exit Code | Thời lượng thực | Kết quả & Giải thích trung thực |
|:---:|:---|:---|:---:|---:|:---|
| 1 | Thử chạy repro trước khi sửa (cấu hình `.mts` ngoài workspace) | `pre-fix-repro/` | `1` | `< 1,000 ms` | Lỗi nạp `vitest/config` từ tệp `.mts` đặt trong thư mục scratch ngoài repo. Giữ nguyên `exit-code.txt` không ghi đè. |
| 2 | **Tái hiện `P7-2A-R14-01` trước khi sửa code** (`reviewer.test.mjs -t "maximum unobserved gap"`) | `pre-fix-reviewer-repro/` | **`1` (FAIL)** | `875 ms` | Tái hiện chính xác lỗi: swap `40 ms` & `200 ms` kèm `100 ms` delivery latency bị tính `maxUnobservedRenderGapMs = 60` (`AssertionError: expected 60 to be greater than or equal to 160`). |
| 3 | Chạy lại `reviewer.test.mjs` sau khi sửa (thiếu biến môi trường `P7_LIFECYCLE_EVIDENCE_DIR`) | `post-fix-reviewer-probe/` | `1` | `1,926 ms` | Đặt nhầm tên biến thành `PHASE7_PROBE_OBS_DIR` nên `record()` trong `helpers.mjs` từ chối ghi. Giữ nguyên toàn bộ log/JSON không ghi đè. |
| 4 | **Kiểm chứng độc lập toàn bộ `reviewer.test.mjs` của Codex sau khi sửa** | `post-fix-reviewer-probe-v2/` | **`0` (PASS)** | `2,025 ms` | **6/6 tests PASS**: ca `maximum unobserved gap...` trả đúng `maxUnobservedRenderGapMs = 160` (`worstGapWindow = [40, 200]`), 5 ca còn lại tiếp tục PASS; thư mục `work/phase7/codex-review-package02a-14/` không bị chạm tới. |
| 5 | **Bộ kiểm thử Anti-Flash Unit + Real Chromium Visual Controls** (`anti-flash.test.mjs` + `anti-flash-visual.test.mjs`) | `anti-flash-tests/` | **`0` (PASS)** | `19,289 ms` | **19/19 tests PASS** (`18` unit tests bao gồm 4 ca hồi quy mới của `R14-01` + `1` kiểm thử Chromium thật trong owned worker bắt đúng Negative Control A & B, `aliveAtReturn = []`, `unattributedAlive = []`). |
| 6 | **Kiểm tra tĩnh mục tiêu (`ESLint` + `tsc --noEmit`)** | `static-checks/` | **`0` / `0`** | `10,868 ms` / `14,801 ms` | `npx eslint` trên các tệp Gói 2A/lifecycle/theme đạt `exit 0`; `npx tsc --noEmit --incremental false` toàn repo đạt `exit 0`. |
| 7 | **CLI ứng dụng Next.js + Chromium cô lập thật** (`node work/phase7/verify-package02a.mjs`) | `harness-cli/` (bản gốc write-once tại `phase7-package02a-2026-11-02T07-05-56-819Z`) | **`0` (PASS)** | `57,453 ms` | **8/8 kịch bản PASS**, `teardownSuccess = true`, `childRunClean = true`, `pageErrors = 0`, `consoleErrors = 0`, `lifecycleErrors = 0`. |
| 8 | **Hậu kiểm tiến trình OS (`Win32_Process`)** | `post-run-process-audit.json` & `post-run-process-audit-clean.json` | **`0`** | `< 1,000 ms` | Bản đầu khớp chính `powershell.exe` đang chạy câu lệnh kiểm tra (`PID 3020`, giữ nguyên); bản loại trừ `$PID` của trình kiểm xác nhận **`leakedCount = 0`** tiến trình con còn sống. |

### 3.2. Lý do không chạy lại 21 fault scenarios và 23 aggregate scenarios
Theo đúng mục 4 của `docs/reviews/PHASE7_PACKAGE02A_CLAUDE_FIX_PROMPT_15.md` (*"Không chạy lại toàn bộ 21 fault/23 aggregate nếu không đổi lifecycle/cleanup"*):
- Toàn bộ 30 tệp thuộc cơ chế lifecycle, Startup Gate, owned worker, isolation, process-tree, cleanup identity và mã nguồn ứng dụng (`harness-core.mjs`, `owned-child.mjs`, `process-tree.mjs`, `browser-worker.mjs`, `next-server-entry.mjs`, `isolation.mjs`, `helpers.mjs`, `identity-cleanup.mjs`, `lifecycle-faults.test.mjs`, `lifecycle-aggregate.test.mjs`, `src/...`) **giữ nguyên 100% từng byte** so với Revision 14 (đối chiếu SHA256 tại Mục 6.2).
- Thay đổi của Revision 15 chỉ nằm gói gọn trong bộ phân tích anti-flash và tiêu đề CLI (`anti-flash-verifier.mjs`, `package02a-suite.mjs`, `verify-package02a.mjs`, `anti-flash.test.mjs`).

---

## 4. Kết Quả Đo Thực Tế Trên CLI Ứng Dụng Thật (`verify-package02a.mjs`)

### 4.1. Tổng quan Verdict & Negative Controls (`harness-cli/anti-flash-summary.json`)
- **Trạng thái tổng hợp**: `VERIFIED_NO_FLASH_IN_OBSERVED_RENDER_WINDOWS`
- **Độ tin cậy cận trên**: `CONSERVATIVE_UPPER_BOUND` (`allPositivePassed = true`, `allNegativeControlsValid = true`)
- **Cận trên khoảng mù tệ nhất toàn cục (`worstUnobservedRenderGapMs`)**: **`186.3 ms`** (`worstHydrationWindowGapUpperBoundMs = 186.3 ms`)
- **4 Negative Controls bắt buộc**:
  - `controlA_multiFrameFlash`: `controlValid = true`, `detectorStatus = "FAIL_FLASH_DETECTED"`, `renderedViolationCount = 6`, `domViolationCount = 8`, ảnh chụp thật khoảnh khắc flash `neg-control-flash-detected.png` có `observedTheme = "light"`, ảnh sau khôi phục `neg-control-a-restored-dark.png` có `observedTheme = "dark"`.
  - `controlB_afterRafBeforePaintFlash`: `controlValid = true`, `detectorStatus = "FAIL_FLASH_DETECTED"`, `domFlashDetected = false` (bộ lấy mẫu `rAF` bị che mắt có chủ đích), `renderedFlashDetected = true` (`renderedViolationCount = 32`), ảnh flash thật `neg-control-b-after-raf-flash-detected.png` là `"light"` và ảnh khôi phục `neg-control-b-restored-dark.png` là `"dark"`.
  - `controlC_postHydrationOnlyRejected`: `controlValid = true`, từ chối mẫu chỉ có sau hydration với `INCONCLUSIVE_INSUFFICIENT_COVERAGE`.
  - `controlD_missingMeasurementRejected`: `controlValid = true`, từ chối mẫu rỗng token/thiếu pixel với `FAIL_INVALID_MEASUREMENT`.

### 4.2. Bảng chi tiết mốc thời gian & cận trên bảo thủ của 6 kịch bản dương tính

| Kịch bản (`scenarios.*`) | `firstPaintMs` → `hydrationSettledMs` (`ms`) | Mẫu DOM `rAF` (trước / sau hyd) | Mẫu PNG sau FP (trước / biên / sau hyd) | Khoảng swap screencast `maxGapMs` (`ms`) | Độ trễ nhận screencast `median / max` (`ms`) | Độ rộng ngoặc screenshot `median / max` (`ms`) | Poll lỗi / timeout (`dropped`) | Cận trên bảo thủ `maxUnobservedRenderGapMs` (`ms`) | Cửa sổ cực đại `worstGapWindow` (`ms`) |
|:---|---:|---:|---:|---:|---:|---:|---:|---:|:---|
| `firstVisitOsLight` | `196.0` → `533.1` | `67` (`21` / `46`) | `49` (`10` / `2` / `37`) | `98.2` | `9.7` / `57.3` | `37.5` / `89.0` | `0` | **`96.9`** | `[393.6, 490.5]` |
| `firstVisitOsLightLogin` | `640.0` → `1047.7` | `75` (`27` / `48`) | `40` (`9` / `1` / `30`) | `123.7` | `8.6` / `126.4` | `49.0` / `115.0` | `1` | **`122.9`** | `[867.3, 990.2]` |
| `firstVisitOsDarkDelayedHydration` | `184.0` → `683.0` | `84` (`29` / `55`) | `57` (`16` / `2` / `39`) | `150.7` | `9.8` / `69.2` | `37.0` / `132.0` | `0` | **`148.7`** | `[476.3, 625.0]` |
| `firstVisitOsDarkDelayedHydrationLogin` | `188.0` → `751.1` | `92` (`33` / `59`) | `37` (`11` / `1` / `25`) | `186.3` | `17.9` / `69.8` | `75.0` / `208.0` | `1` | **`186.3`** | `[463.2, 649.5]` |
| `savedPreferenceStorageDarkOsLight` | `168.0` → `462.6` | `63` (`19` / `44`) | `56` (`11` / `1` / `44`) | `101.8` | `4.8` / `50.0` | `28.0` / `99.0` | `0` | **`100.7`** | `[321.7, 422.4]` |
| `cookieDarkStorageLightConflict` | `160.0` → `449.7` | `64` (`18` / `46`) | `55` (`10` / `1` / `44`) | `94.0` | `4.9` / `55.6` | `27.0` / `102.0` | `1` | **`92.7`** | `[310.3, 403.0]` |

> **Nhận xét kỹ thuật**: Trong `firstVisitOsLightLogin`, độ trễ IPC của screencast lên tới `126.4 ms`, và trong `firstVisitOsDarkDelayedHydrationLogin`, ngoặc bất định `Page.captureScreenshot` rộng tới `208.0 ms`. Công thức mới không bao giờ lấy `126.4 ms` hay `208.0 ms` trừ vào khoảng cách giữa hai mẫu; trái lại, chỉ khi một ngoặc `[requestMs, responseMs]` nằm gọn hoàn toàn bên trong khoảng giữa hai lần swap (ví dụ `firstVisitOsLight`: khoảng swap `98.2 ms` được thu hẹp hợp lệ còn `96.9 ms` nhờ một screenshot hoàn tất trọn vẹn bên trong khoảng đó) thì cận trên mới giảm đúng theo định lý bao hàm.

---

## 5. Giới Hạn Còn Lại & Lệnh Tái Hiện Độc Lập

### 5.1. Giới hạn kỹ thuật trung thực
1. **Độ phân giải theo nhịp chụp CDP người dùng không can thiệp phần cứng**: Với trang tĩnh không phát sinh thay đổi bề mặt compositor liên tục, `Page.screencastFrame` không phát sinh frame mới trên mỗi chu kỳ quét màn hình VSync, còn vòng lặp `Page.captureScreenshot` qua CDP tốn `22 ms – 208 ms` mỗi lượt khứ hồi PNG. Do đó, bộ xác minh chứng minh không có flash trên toàn bộ chuỗi mẫu `rAF` + PNG thu được và cung cấp cận trên toán học bảo thủ `worstUnobservedRenderGapMs = 186.3 ms` (không khẳng định `CONFIRMED_ZERO_FLASH` tuyệt đối dưới ngưỡng `186.3 ms` nếu giả định có biến cố đổi pixel tự khôi phục mà không kích hoạt compositor screencast frame).
2. **Căn chỉnh đồng hồ giữa tiến trình Node và Renderer**: Mốc `requestMs`/`responseMs` của `Page.captureScreenshot` và `evt.metadata.timestamp` của CDP được quy chiếu về trục `performance.now()` của trang thông qua hiệu chuẩn `originEpochMs = pageTimeline.nowEpoch - pageTimeline.nowPerf` khi kết thúc phiên chụp; sai số lệch đồng hồ cấp độ vài mili-giây của IPC nằm trong dung sai `5 ms` đầu `first-paint` đã công bố.
3. **Phạm vi kiểm thử vòng 15**: Không chạy lại 21 kịch bản process-fault và 23 kịch bản aggregate của vòng 14 vì không có bất kỳ dòng mã lifecycle/cleanup nào thay đổi (băm SHA256 khớp 100%).

### 5.2. Lệnh tái hiện cho Reviewer
```powershell
# 1. Chạy unit tests + Chromium rendered-frame negative controls (19 tests)
$env:P7_LIFECYCLE_EVIDENCE_DIR = "D:\VAB AI\work\phase7\runs\reviewer-rev15-obs"
npx vitest run --config work/phase7/lifecycle/vitest.config.mts work/phase7/lifecycle/tests/anti-flash.test.mjs work/phase7/lifecycle/tests/anti-flash-visual.test.mjs

# 2. Chạy CLI xác minh cô lập thật Gói 2A (8 kịch bản)
node work/phase7/verify-package02a.mjs

# 3. Kiểm tra ESLint và Typecheck
npx eslint work/phase7/verify-package02a.mjs work/phase7/lifecycle src/components/theme-provider.tsx src/components/theme-script.ts
npx tsc --noEmit --incremental false
```

---

## 6. Bảng Đối Chiếu SHA256 Đầy Đủ

### 6.1. Sáu Tệp Đóng Băng (Frozen Files) & Hồ Sơ Vòng 14 Được Bảo Toàn

| Đường Dẫn Tệp | SHA256 Hash | Trạng Thái |
|:---|:---|:---:|
| `docs/architecture/phase-5-enterprise-authorization.md` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | Khớp 100% |
| `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | Khớp 100% |
| `docs/roadmap/phase-5-plan.md` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | Khớp 100% |
| `drizzle/meta/_journal.json` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | Khớp 100% |
| `drizzle/meta/0007_snapshot.json` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | Khớp 100% |
| `src/modules/database/schema.ts` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | Khớp 100% |
| `docs/reviews/PHASE7_PACKAGE02A_IMPLEMENTATION_REPORT_14.md` | `A76B77F6D5143C9C3A53A54EEFC741BCDC1E2F5DA2B914E3677E693BBF4D9B53` | Bảo toàn nguyên trạng |
| `docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_14.md` | `4CF33F31C86D9221DDDFA8CDD48F58039DB2C5797BD320E19F58DCD8BC48FF1D` | Bảo toàn nguyên trạng |
| `docs/reviews/PHASE7_PACKAGE02A_CLAUDE_FIX_PROMPT_15.md` | `B728FE719B774C76F0D189D948455A6E99023766186A20546E77147B86081D73` | Bảo toàn nguyên trạng |
| `docs/reviews/evidence/phase7-package02a-rev14/SHA256SUMS.json` | `64DE1F5F5EBB3B6A309DBB9946B19D8410C59182535EC3040A4D7A5EEA87B0B7` | Bảo toàn nguyên trạng |
| `docs/reviews/evidence/phase7-package02a-codex-review-14/SHA256SUMS.json` | `1C01EF610B5A765CA6DF5B8621AF19B5EE39D5E6147D07BCE3A1C4340ED4260E` | Bảo toàn nguyên trạng |

### 6.2. Toàn Bộ 34 Tệp Nguồn Gói 2A, Lifecycle & Kiểm Thử (Revision 15)

| Đường Dẫn Tệp | SHA256 Hash | Ghi Chú Thay Đổi So Với Rev 14 |
|:---|:---|:---|
| `work/phase7/verify-package02a.mjs` | `5463A17233057074F215FDE03E27C08DD777C763847AC2FE2836D094877BB29B` | Cập nhật tiêu đề banner Revision 15 |
| `work/phase7/lifecycle/anti-flash-verifier.mjs` | `CCD7DBA8C08A3315E9BF095668A2D5A21A3BC492DE006745B10583AAAD4B5F4E` | **Sửa `P7-2A-R14-01`**: tách `swapMs`/`deliveryMs` với ngoặc bất định screenshot, thêm `computeConservativeRenderGapBounds` & `upperBoundStatus=UNKNOWN` |
| `work/phase7/lifecycle/package02a-suite.mjs` | `549E0FB4E1304DE19C0CBD50A688878021A91BED9E0EAB923A6DE5B01538D3D9` | **Sửa `P7-2A-R14-01`**: xuất `coverageBoundConfidence` & `worstHydrationWindowGapUpperBoundMs` vào `anti-flash-summary.json` |
| `work/phase7/lifecycle/tests/anti-flash.test.mjs` | `6471A0D9E0F5E32551DFE4E79ED30216A60CCD9A2870983EAC472E4012D5E353` | **Sửa `P7-2A-R14-01`**: mở rộng từ 14 lên 18 unit tests (swap vs delivery invariance, long/overlapping brackets, window boundaries, unknown swap) |
| `work/phase7/lifecycle/browser-worker.mjs` | `9F7656B0CED92593ECD50D871B71B4E6318B6DC933361A985D3135B762DFDD02` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/child-outcome.mjs` | `E6B21CE26755AEAF781194C3A7B45995EC2BD872C6603A614F7EAD5BEDB9D0B2` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/DESIGN.md` | `32D49DEBB0C12BF595F36AD2FD242093D0070629188A955BBAE744FDACA604C9` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/fixtures/anti-flash-visual-worker.mjs` | `DF19F42BC1493A7A80810FF16B9911446390477A521CFC414CC2CAD12BABC3AA` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/fixtures/fake-server.mjs` | `F5C8B3484C30084102AD4685FBDE9B04C690076E4C002B32F452A7AB1F34D167` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/fixtures/fault-worker.mjs` | `66F0D4F1D8E41CFBC6383648BBA89CD9621F1E4B09A5425F8CD7AA230985E23D` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/fixtures/protocol-worker.mjs` | `3FF517E3B1B12E21E7AACE2A1DD4ACADE030E6DA494AB1D6178C122746B1AFF3` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/fixtures/standin.mjs` | `2B82E9B5BE369BD683A71E5F851F364EFABD29CE1FCB17B034AE5DBACB68023C` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/fixtures/telemetry-probe.mjs` | `C61E8851FD0A217D2D6ABDD46E6A0C90BE231F04CED66A06A93B9160B53FF8A5` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/harness-core.mjs` | `BCC8FAEF96F15F039306A8D16C32029D7E9DF2391BE346010BBEE6087308DBEC` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/isolation-telemetry.mjs` | `6628E8A95A3E518CB328707B8525078A64A2875B2D28639A807E22AEE9C2641F` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/isolation.mjs` | `FF3A115E1EBB243B7916586441887D9BF517FFC193FEFB3E5E052028503D9023` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/lifecycle-config.mjs` | `DE77A6EA73A131BE8650D1B4AE59749B5F31B17F4ECDEF42B9C5622D223DF4D5` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/next-server-entry.mjs` | `F623F2A1BBD66AA41CD8B0362134BD70666EB0027CFD028E97117D301B00B02C` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/owned-child.mjs` | `D504A65A4A05C6E5B75EAB86110407BA13AD4FDDA89734494D72326443AD41AB` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/process-tree.mjs` | `CF6ED7258D0DD7B8212129DA066D3C567C4B8E90C4570E565F647B7FE05002E4` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/tests/anti-flash-visual.test.mjs` | `93179BBE2F337C031667843F14A4F0E836CF7F5788AEDE60B7F59D393121AAC8` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/tests/child-outcome.test.mjs` | `8E170B3AC13AA30F0A9E6E8A30EBD04AE7B9FFA59B4C19635D564809BBCAB3B0` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/tests/cleanup-identity.test.mjs` | `8CA1AFB8C8747EEFFFEFFF3873B75713E6F32D2063546252DD59F1A54C9A2ABF` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/tests/helpers.mjs` | `E3D829CA9240035E128C0D8FE901FE93E50334339A01F1F6133797E229D8AEC7` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/tests/identity-cleanup.mjs` | `D4FEBDFA6977A120AC4EBB5C5762F134AB6BA200FB253E2703A5BEFF8942D93C` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/tests/isolation-telemetry.test.mjs` | `566B555C5A359D79AF850BB00B546F0D87FDAA8E1A068D0165AD501DA78A2B10` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/tests/lifecycle-aggregate.test.mjs` | `1A4116D16E78DBFAA86B635EC2BD2DEA77F1051E606B8513FC7351F40BAAF59D` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/tests/lifecycle-faults.test.mjs` | `72648305BD79FA36006901DD4784100B771A7C5BA19257B5092AFAD3D5519D9A` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/tests/ownership-unit.test.mjs` | `53358FC55F692E00BF1BDE7D36255762687C609DAB4DC7576962D559AE2A60D3` | Không đổi (khớp 100% Rev 14) |
| `work/phase7/lifecycle/vitest.config.mts` | `ADE67C279823AE9F628FF606A4925989BC5F0E7E935382EFB457EB3164664A02` | Không đổi (khớp 100% Rev 14) |
| `src/components/theme-provider.tsx` | `9184EE5FD98F70DAC93963103E2637434722818F3AC730D588ADCDEBBB1318AA` | Không đổi (khớp 100% Rev 14) |
| `src/components/theme-script.ts` | `6AE9D6E28DE89596D12BF6603EE0BF3E09845D4E895B2081BE4D7F5746A9CBE4` | Không đổi (khớp 100% Rev 14) |
| `src/components/theme-provider.test.tsx` | `C9AB694E0710FBB13D83D641BC4B942B26CCB066CD37F811FF35390BE5A99B8D` | Không đổi (khớp 100% Rev 14) |
| `src/components/brand/vab-logo.test.tsx` | `4660E049B271F8B546AB2C77CD023FE41E4C98564BEC31552EF60EF295FB5E93` | Không đổi (khớp 100% Rev 14) |

### 6.3. Bằng Chứng Trọng Tâm & Chỉ Mục `SHA256SUMS.json` Của `rev15` (77 Tệp)

| Đường Dẫn Tệp | SHA256 Hash | Ý Nghĩa |
|:---|:---|:---|
| `docs/reviews/evidence/phase7-package02a-rev15/SHA256SUMS.json` | `EEE400C5BFFDBF00BBBF4B6FE1C57513700B1008114B63B57529CB3C1477F6C4` | Chỉ mục băm toàn bộ 77 tệp bằng chứng trong `rev15` |
| `docs/reviews/evidence/phase7-package02a-rev15/pre-fix-repro/exit-code.txt` | `4355A46B19D348DC2F57C046F8EF63D4538EBB936000F3C9EE954A27460DD865` | Lượt thử config `.mts` ban đầu (`exit 1`), bảo toàn nguyên trạng |
| `docs/reviews/evidence/phase7-package02a-rev15/pre-fix-reviewer-repro/exit-code.txt` | `4355A46B19D348DC2F57C046F8EF63D4538EBB936000F3C9EE954A27460DD865` | Tái hiện lỗi `P7-2A-R14-01` trước khi sửa (`exit 1`, `875 ms`) |
| `docs/reviews/evidence/phase7-package02a-rev15/pre-fix-reviewer-repro/results.json` | `DA2E7C9E8004070B00FA63FD430249594D922E1396E49947A71CCF7ADF7C2132` | Kết quả Vitest trước khi sửa (`expected 60 to be >= 160`) |
| `docs/reviews/evidence/phase7-package02a-rev15/pre-fix-reviewer-repro/observations/independent-screencast-delivery-gap.json` | `91E0644D158EB2CE112382F852AD3E5673D973D8E66F6F7511D81FA12E12B7E2` | Bản ghi `maxUnobservedRenderGapMs = 60` trước khi sửa |
| `docs/reviews/evidence/phase7-package02a-rev15/post-fix-reviewer-probe/exit-code.txt` | `D6745B4D51C93A5818BD3563B790A7524A98AEDEF116AC4EC786B2B324005ED4` | Lượt chạy thiếu biến `P7_LIFECYCLE_EVIDENCE_DIR` (`exit 1`), bảo toàn |
| `docs/reviews/evidence/phase7-package02a-rev15/post-fix-reviewer-probe/results.json` | `28A267C3D003FA360A7FDD00A21C963AB80D2A450E05DF268420150EE799F23B` | JSON lượt chạy thiếu biến môi trường, bảo toàn |
| `docs/reviews/evidence/phase7-package02a-rev15/post-fix-reviewer-probe-v2/exit-code.txt` | `6070F2FB78E2956CF9E2B2FEAA232AEDBABEDF9DFB477D8B8DCFE2620B4382B3` | Xác nhận `reviewer.test.mjs` đạt `6/6 PASS` sau sửa (`exit 0`, `2,025 ms`) |
| `docs/reviews/evidence/phase7-package02a-rev15/post-fix-reviewer-probe-v2/results.json` | `1DD06681C1098583B9FB401133F161AB5B516FAD2BFA632347B58C1169EB34EE` | JSON `6/6 PASS` của `reviewer.test.mjs` |
| `docs/reviews/evidence/phase7-package02a-rev15/post-fix-reviewer-probe-v2/observations/independent-screencast-delivery-gap.json` | `6F127D40BF99D2471F2C7C418ECF631093D34AAF7790D48B88445BB5F381D10D` | Bản ghi `maxUnobservedRenderGapMs = 160` (`[40, 200]`) sau khi sửa |
| `docs/reviews/evidence/phase7-package02a-rev15/anti-flash-tests/exit-code.txt` | `0EDBB79E51765B6E9B459B14255BAB73853D55D953A9DF7FB0DDCF79FFE566AB` | `19/19 PASS` unit + Chromium controls (`exit 0`, `19,289 ms`) |
| `docs/reviews/evidence/phase7-package02a-rev15/anti-flash-tests/results.json` | `527167DFB654EAFA26AA8452B377F13451412C362F89AFC421B10A35359E85C1` | JSON chi tiết 19 tests anti-flash |
| `docs/reviews/evidence/phase7-package02a-rev15/static-checks/eslint-exit-code.txt` | `A987ECB71A50E35217FA4CE410ADE2CAA0A0D83E5BCBCCFC82852E2E564A236D` | `ESLint` đạt `exit 0` (`10,868 ms`) |
| `docs/reviews/evidence/phase7-package02a-rev15/static-checks/typecheck-exit-code.txt` | `665FDAAA4E9C9CEF25D3FAB4F199A1EBCC89405B7952E83512A8B0D49B3CCB40` | `tsc --noEmit --incremental false` đạt `exit 0` (`14,801 ms`) |
| `docs/reviews/evidence/phase7-package02a-rev15/harness-cli/exit-code.txt` | `A663F1DF1799F129815BF90D702936AE417C95336B1874159994FF50347690B1` | CLI cô lập thật đạt `8/8 PASS` (`exit 0`, `57,453 ms`) |
| `docs/reviews/evidence/phase7-package02a-rev15/harness-cli/manifest.json` | `D3A71A108EB4A1486F3AE035825BAA28C68EAE6ECFAB11D723DE87DCACA34093` | Manifest CLI (`teardownSuccess=true`, `childRunClean=true`) |
| `docs/reviews/evidence/phase7-package02a-rev15/harness-cli/anti-flash-summary.json` | `3EBAEC87C88F3F132615C1A56DEB334DF0D52D85DB63314C089A49EA30FAC9DD` | Tổng hợp cận trên bảo thủ (`worstUnobservedRenderGapMs = 186.3 ms`) + 4 Negative Controls |
| `docs/reviews/evidence/phase7-package02a-rev15/harness-cli/ownership.json` | `D46975D927A6D2117EC50FB1C46C51758507F403958FDF28ED7CBE196DC774A8` | Bằng chứng thu hồi toàn bộ cây tiến trình con của CLI |
| `docs/reviews/evidence/phase7-package02a-rev15/harness-cli/isolation.json` | `64C07DEE743550C60949E1D4310661BEFB3E650B66B51A3BAF551A62E71A2A50` | Bằng chứng cô lập app root & cổng mạng của CLI |
| `docs/reviews/evidence/phase7-package02a-rev15/harness-cli/filmstrip/neg-control-flash-detected.png` | `9290A69E414529192A0B897B265482E39BCF2000DC98C616E37FA68472FA144F` | Ảnh chụp thật khoảnh khắc flash `light` của Negative Control A |
| `docs/reviews/evidence/phase7-package02a-rev15/harness-cli/filmstrip/neg-control-a-restored-dark.png` | `D58A5147F0D7125D24AC757FB71D17142BC691549E51BD6CCDB41BEE58EF6F5D` | Ảnh khôi phục `dark` sau hydration của Negative Control A |
| `docs/reviews/evidence/phase7-package02a-rev15/harness-cli/filmstrip/neg-control-b-after-raf-flash-detected.png` | `9290A69E414529192A0B897B265482E39BCF2000DC98C616E37FA68472FA144F` | Ảnh chụp thật khoảnh khắc flash `light` sau callback `rAF` (Negative Control B) |
| `docs/reviews/evidence/phase7-package02a-rev15/harness-cli/filmstrip/neg-control-b-restored-dark.png` | `D58A5147F0D7125D24AC757FB71D17142BC691549E51BD6CCDB41BEE58EF6F5D` | Ảnh khôi phục `dark` sau hydration của Negative Control B |
| `docs/reviews/evidence/phase7-package02a-rev15/post-run-process-audit.json` | `C7C7CC65C396184EB69CBA47E77084924C7815737B97C031C38D686D3FF379C8` | Hậu kiểm `Win32_Process` bản đầu (khớp tự thân `PID 3020` của lệnh PowerShell) |
| `docs/reviews/evidence/phase7-package02a-rev15/post-run-process-audit-clean.json` | `172C804E7B3B5CF281FAF7EF8CC471F011AE22F2121D4422A09D33DD60A1C649` | Hậu kiểm `Win32_Process` loại trừ `$PID` trình kiểm: `leakedCount = 0` |

---

## 7. Kết Luận Bàn Giao

Revision 15 đã đóng đúng và trọn vẹn finding `P7-2A-R14-01`, đính chính minh bạch số liệu cận trên khoảng mù của Report 14 (`74.6 ms` → cận trên bảo thủ `186.3 ms` trên CLI ứng dụng thật), bảo toàn tuyệt đối toàn bộ thành phần đã PASS của vòng 14 và dừng nghiêm ngặt tại ranh giới Gói 2A để bàn giao cho Codex Review 15 độc lập.
