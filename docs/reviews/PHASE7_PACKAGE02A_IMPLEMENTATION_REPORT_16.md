# PHASE 7 — PACKAGE 2A IMPLEMENTATION REPORT (REVISION 16)

- **Mã nhiệm vụ**: `VAB-AI-P7-PACKAGE02A-CLAUDE-REV16`
- **Ngày thực hiện**: `2026-11-02`
- **Workspace**: `D:\VAB AI`
- **Phạm vi**: Đóng duy nhất finding còn mở `P7-2A-R15-01` (P2) từ `docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_15.md` trong phạm vi hẹp của Gói 2A (`login-split` first-paint / cold-render classification & lưu giữ `firstViolatingPng` thật kèm sidecar metadata cho toàn bộ positive scenarios và trạng thái lỗi/chẩn đoán).
- **Trạng thái các hạng mục đã khóa từ các vòng trước**:
  - `P7-2A-R14-01`: **CLOSED** (bảo toàn nguyên vẹn hàm `computeConservativeRenderGapBounds`, đạt cả regression probe vòng 14 và exhaustive oracle `205` bộ dữ liệu của Codex vòng 15).
  - Lifecycle / owned browser worker / startup gate / identity-bound cleanup / isolated app root / theme persistence / brand primitives: **100% byte-identical với Revision 14 & Revision 15** (`30/30` tệp không đổi khớp tuyệt đối SHA256).
  - Gói 2B và mọi gói bố cục UI tiếp theo: **CHƯA MỞ**. Không chỉnh sửa bất kỳ tệp nào trong `src/`.

---

## 1. Chẩn Đoán Thực Nghiệm `P7-2A-R15-01` Trên `login-split`

### 1.1. Phân Tích Lượt Chạy Production Của Codex Vòng 15 (`phase7-package02a-2026-11-02T07-53-28-697Z`)

Trong lượt chạy độc lập `docs/reviews/evidence/phase7-package02a-2026-11-02T07-53-28-697Z` (`7/8 PASS`, `exitCode = 1`, `60,811 ms`), kịch bản `firstVisitOsLightLogin` thất bại với `FAIL_FLASH_DETECTED` do chuỗi frame sau (`milestones`: `firstPaintMs = 584.0 ms`, `firstContentfulPaintMs = 584.0 ms`, `firstHydrationMs = 1027.8 ms`):

| `renderIndex` | `source` | Mốc thời gian (`ms`) | Pha trước khi sửa | `dominantRgb` | `lightAccentRatio` | `darkAccentRatio` | `observedTheme` |
|:---:|:---|:---|:---|:---|:---:|:---:|:---|
| `0` | `cdp-screenshot` | `request = 199.1`, `response = 605.1` | `straddling-first-paint` | `[245, 248, 252]` | `0` | `0` | `unpainted-control` |
| `1` | `screencast` | `swap = 606.3`, `delivery = 617.1` | `pre-hydration-rendered` | `[245, 248, 252]` | `0` | `0` | `unpainted-control` |
| `2` | `screencast` | `swap = 608.6`, `delivery = 620.0` | `pre-hydration-rendered` | `[245, 248, 252]` | `0.0274` (`3,154 px`) | `0` | `light` |
| `3..37` | `screencast` + `cdp-screenshot` | `609.1 .. 1545.1` | `pre/post-hydration-rendered` | `[245, 248, 252]` | `0.0274` (`3,152–3,154 px`) | `0` | `light` |

Kết hợp đối chiếu HTML SSR thực của `/login`, histogram pixel `1280x720` trên `01-light-dcl.png` / `02-dark-dcl.png` và mã nguồn `src/app/login/page.tsx` + `src/components/login-form.tsx` + `src/app/globals.css`, nguyên nhân gốc được chứng minh hoàn toàn bằng dữ liệu:

1. **Không tồn tại lỗi product theme flash trên `/login`**:
   - Chunk HTTP SSR đầu tiên của `/login` trả đồng bộ `<link rel="stylesheet" href="/_next/static/chunks/*_globals_*.css">`, script `<head nonce>` pre-paint thiết lập `data-theme="light"` + `--bg: #f2f6fc`, và toàn bộ DOM `<main class="flex min-h-dvh flex-col lg:flex-row bg-[#F5F8FC]">...<button type="submit" class="btn-primary ...">`.
   - Toàn bộ `65` mẫu DOM `rAF`, bootstrap, `DOMContentLoaded`, `frameAtPaint`, hydration và CSP nonce đều là `light`.
   - Giao diện `/login` trước Gói 2B có nền trái `#102D5C` (`[16, 45, 92]`, `97.09%` nửa trái) và nền phải `#F5F8FC` (`[245, 248, 252]`, `69,690 / 115,200 px = 60.49%`) + card trắng `#FFFFFF` (`39,067 / 115,200 px = 33.91%`) **giống hệt nhau ở cả Light lẫn Dark**; chỉ nút `.btn-primary` (`var(--vab-blue)`: `#1756a9` `[23, 86, 169]` ở Light so với `#73b5ff` `[115, 181, 255]` ở Dark, `~3,154 px`) và viền mảnh `.form-input` (`var(--border)`, `~354 px`) mang tín hiệu phân biệt theme.
2. **Vì sao xuất hiện `unpainted-control` tại `swapMs = 606.3 ms` ở lượt cold first-visit**:
   - `warmupRoutes` chỉ gọi `http.get("/login")` (HTML), nên `firstVisitOsLightLogin` là trình duyệt đầu tiên yêu cầu `/_next/static/chunks/*_globals_*.css` (kích hoạt biên dịch PostCSS/Tailwind on-demand kéo `firstPaintMs` tới `584.0 ms`) đồng thời là lần đầu Chromium + SwiftShader khởi tạo tile rasterization.
   - Tại `swapMs = 606.3 ms`, `dominantRgb = [245, 248, 252]` chứng minh CSS và `<main class="bg-[#F5F8FC]">` **đã được vẽ** (không phải `about:blank` `#FFFFFF` và không phải `--bg` gốc `#f2f6fc` `[242, 246, 252]`), nhưng tile con chứa nút `.btn-primary` hoàn tất raster và swap ở compositor chậm hơn **`2.3 ms`** tại `swapMs = 608.6 ms` (`renderIndex 2`).
3. **Hai lỗ hổng phân loại và một lỗ hổng lưu bằng chứng trong verifier cũ**:
   - **Lỗ hổng 1 (Mất bằng chứng PNG ở positive scenarios)**: `startRenderedFrameCapture` đã trả về `firstViolatingPng`, nhưng `package02a-suite.mjs` chỉ ghi `firstViolatingPng` cho Negative Control A & B, bỏ rơi buffer PNG `606.3 ms` của `firstVisitOsLightLogin`.
   - **Lỗ hổng 2 (Đánh đồng trạng thái chưa vẽ control với wrong-theme flash)**: `analyzeAntiFlashCapture` kiểm tra `pixelAnalysis.observedTheme !== expectedTheme` cho mọi frame sau `firstPaintMs`, biến `"unpainted-control"` (0 pixel sai theme, control nhạy theme chưa kịp swap) thành `FAIL_FLASH_DETECTED`.
   - **Lỗ hổng 3 (Conflation trong `inspectRenderedPng` cho `login-split` ở `tolerance = 6`)**: Logic cũ chỉ quét nửa phải và gộp `rgbNear([245, 248, 252], 6) || rgbNear([255, 255, 255], 6)` thành `"unpainted-control"`. Vì `--bg` Light `#f2f6fc` `[242, 246, 252]` cách `[245, 248, 252]` chỉ `3` đơn vị (`<= 6`), một flash nền gốc Light `#f2f6fc` thật trước khi `<main>` vẽ trong bài kiểm tra Dark (hoặc trang trắng `about:blank` `#FFFFFF` toàn khung, hoặc nền gốc Dark `#0b1423`) bị trộn lẫn với `"unpainted-control"` / `"ambiguous"`.

---

## 2. Thiết Kế Bản Sửa Hẹp (`P7-2A-R15-01`) & Tuân Thủ Anti-Bypass

### 2.1. Tách Bạch Ba Trạng Thái Trên `surfaceProfile: "login-split"` (`work/phase7/lifecycle/anti-flash-verifier.mjs`)

Giữ nguyên `tolerance = 6` cho các token màu theme và giữ nguyên 100% `computeConservativeRenderGapBounds`. Bộ phân loại `inspectRenderedPng` cho `login-split` nay quét cả nửa trái (`0 <= x < width/2`, bỏ góc dev badge `72x72`) và nửa phải (`width/2 <= x < width`), tách biệt chính xác `#F5F8FC` (`[245, 248, 252]`, `tol = 1`) khỏi `--bg` Light `#f2f6fc` (`[242, 246, 252]`, `tol = 1`), `--bg` Dark `#0b1423` (`tol = 6`) và `#FFFFFF` thuần:

| Nhóm trạng thái | Phân loại `inspectRenderedPng` (`login-split`) | Quyết định của `analyzeAntiFlashCapture` | Ý nghĩa kiểm chứng |
|:---|:---|:---|:---|
| **Confirmed Right-Theme** | `observedTheme === expectedTheme` (`"light"` `#1756a9` hoặc `"dark"` `#73b5ff` `>= 12 px`, không xung đột nền gốc đối lập), `themeConfirmed: true` | Tính vào `preHydrationRenders` / `postHydrationRenders` và neo biên cho `computeConservativeRenderGapBounds` | Control nhạy theme đã thực sự hiển thị đúng theme trên màn hình |
| **(a) Wrong-Theme Pixels** | Nút sai theme (`"dark"` khi kỳ vọng `"light"`, `"light"` khi kỳ vọng `"dark"`), nền gốc lộ sai theme (`"exposed-dark-bg"` `#0b1423` khi kỳ vọng `"light"`, `"exposed-light-bg"` `#f2f6fc` khi kỳ vọng `"dark"`), hoặc `"unthemed-white"` `#FFFFFF` khi kỳ vọng `"dark"` | Đẩy vào `renderedViolations` → **`FAIL_FLASH_DETECTED`** (`pass = false`) ở cả post-FP lẫn `straddling-first-paint` (trừ `#FFFFFF` trước FP) | Mọi flash sai theme thật trên cả control lẫn nền `html/body` đều bị bắt chặt |
| **(b) Pre-Control-Paint Indeterminate** | `"unpainted-control"` (shell `#F5F8FC` / `#102D5C` đã vẽ nhưng `.btn-primary` chưa vẽ, `0` pixel sai theme) hoặc nền gốc khớp `expectedTheme` trước khi `<main>` vẽ, xảy ra **trước/trùng** frame confirmed đầu tiên (`rawEarliestMs <= firstConfirmedThemeUpperMs` với bất biến thứ tự giao hàng bất đồng bộ) | Gán `phase = "pre-control-paint-indeterminate"`, `themeConfirmed = false`: **KHÔNG** báo flash giả, **KHÔNG** tính vào `preHydrationRenders` / `postHydrationRenders` / `postFirstPaintRenders` | Nếu thiếu frame confirmed đúng theme trong `(FP, hydration]` hoặc sau hydration → **`INCONCLUSIVE_INSUFFICIENT_COVERAGE`** (`pass = false`); khoảng mù `leadingBoundaryGapUpperBoundMs` / `maxUnobservedRenderGapMs` tính tới frame confirmed thật đầu tiên (không bao giờ bị thu nhỏ giả tạo bởi frame `unpainted-control`) |
| **(c) Measurement / Classifier Error** | PNG hỏng/trong suốt (`invalid-buffer`), đồng thời có cả hai màu nút (`conflicting-accents`), phân bố pixel lạ (`ambiguous-unclassified`), `"unthemed-white"` `#FFFFFF` sau `firstPaintMs` khi kỳ vọng `"light"`, hoặc frame `unpainted-control` xuất hiện **sau** khi nút đúng theme đã từng vẽ (`rawEarliestMs > firstConfirmedThemeUpperMs`) | Đẩy vào `renderedMeasurementErrors` → **`FAIL_INVALID_MEASUREMENT`** (`pass = false`) | Fail-closed trước mọi lỗi đo lường, trộn buffer hoặc hiện tượng mất control sau khi đã vẽ |

### 2.2. Lưu Giữ `firstViolatingPng` Thật & Sidecar Metadata Cho Toàn Bộ Scenarios (`anti-flash-verifier.mjs` + `package02a-suite.mjs`)

- Mở rộng `startRenderedFrameCapture(...).stop()` trích xuất trực tiếp từ mảng `renderedFrames` gốc (tuyệt đối không chụp lại màn hình muộn sau khi trang đã đổi trạng thái):
  - `firstViolatingPng`: buffer PNG gốc + `renderIndex`, `source`, timing (`swapMs`/`deliveryMs` hoặc `requestMs`/`responseMs`, `startMs`, `endMs`, `phase`), `expectedTheme`, `observedTheme`, `themeClassification`, `counts`, `ratios`.
  - `firstMeasurementErrorPng`: buffer PNG gốc + sidecar metadata của frame đầu tiên gây `FAIL_INVALID_MEASUREMENT`.
  - `inconclusiveDiagnosticPngs`: các frame biên thực tế kèm danh sách `renderedCoverageIssues` khi `INCONCLUSIVE_INSUFFICIENT_COVERAGE`.
  - `indeterminatePreControlPngs`: tối đa 3 frame PNG + JSON thực tế có `phase === "pre-control-paint-indeterminate"` (lưu ngay cả khi kịch bản `PASS` để kiểm toán độc lập).
- Bổ sung hàm dùng chung `persistRenderedCaptureArtifacts(scenarioSlug, captureOut, { evidenceDir, filmstripDir })` ghi write-once (`{ flag: "wx" }`, UTF-8 chuẩn không BOM) và gắn `retainedArtifacts` trực tiếp vào `anti-flash-summary.json` cho **cả 6 positive scenarios** (`01-first-visit-os-light-login`, `01-first-visit-os-light-fixture`, `02-first-visit-os-dark-login`, `02-first-visit-os-dark-fixture`, `04-saved-pref-storage-dark-os-light`, `06-cookie-dark-storage-light-conflict`) lẫn **Negative Control A & B**.

### 2.3. Đối Chiếu Anti-Bypass

- `tolerance` trong `inspectRenderedPng`: giữ nguyên `6` (và siết chặt `tol = 1` riêng cho tách biệt `#F5F8FC` `[245, 248, 252]` với `#f2f6fc` `[242, 246, 252]`).
- Bỏ qua frame đầu theo chỉ số (`renderIndex === 0` / `1`): **Không** (mọi frame đều đi qua bộ phân loại và kiểm tra lùi/tiến thời gian).
- Trì hoãn thời điểm bắt đầu đo / thêm `sleep` trước capture: **Không**.
- Ép preload / warmup CSS hoặc JS chunk để né cold render: **Không** (`warmupRoutes` giữ nguyên `["/login", "/phase7-fixture"]`).
- Retry cho tới khi xanh: **Không** (CLI chạy đúng 1 lượt duy nhất `cli-execution-01.json` đạt `8/8 PASS`).
- Sửa giao diện `/login` hoặc mở Gói 2B: **Không** (`0` dòng thay đổi trong `src/`).

---

## 3. Bằng Chứng PNG + Metadata Đối Chứng Cho Từng Trạng Thái Trên `login-split`

Toàn bộ 4 trạng thái trên profile `login-split` đã được kiểm chứng bằng Chromium thật bên trong owned browser worker (`work/phase7/lifecycle/fixtures/login-split-visual-worker.mjs` + `work/phase7/lifecycle/tests/login-split-visual.test.mjs`) và lưu giữ nguyên bản tại `docs/reviews/evidence/phase7-package02a-rev16/login-split-controls-run02/`:

1. **Case 1 — Cold progressive `unpainted-control` tiếp nối bởi nút `light` trước hydration (`PASS_OBSERVED_RENDERED_AND_DOM`)**:
   - Mốc đo: `firstPaintMs = 40.0 ms`, `firstHydrationMs = 382.9 ms`.
   - `4` frame đầu (`swapMs = 57.5 ms`, `[58.2, 86.2] ms`, ...) chưa vẽ nút `.btn-primary`, được phân loại `observedTheme = "unpainted-control"`, `phase = "pre-control-paint-indeterminate"`, lưu tại `filmstrip/case1-cold-progressive-pass-indeterminate-pre-control-r3.png` (+ `.json`).
   - Sau khi nút `.btn-primary` (`#1756a9`) xuất hiện trước hydration (`9` frame confirmed `light` trong `(FP, hydration]`, `10` frame sau hydration), kịch bản đạt `PASS_OBSERVED_RENDERED_AND_DOM`, và `leadingBoundaryGapUpperBoundMs = 166.2 ms` (`worstGapWindow = [40.0, 206.2] ms`) — neo bảo thủ tại frame confirmed `light` đầu tiên chứ **không** bị rút ngắn về `57.5 - 40.0 = 17.5 ms`.
2. **Case 2 — Wrong-theme flash trên kịch bản dương tính `login-split` (`FAIL_FLASH_DETECTED` + lưu `firstViolatingPng` thật)**:
   - Nút `.btn-primary` chớp `#73b5ff` (`dark`) trước khi khôi phục `#1756a9` (`light`) trước hydration.
   - Kịch bản trả `FAIL_FLASH_DETECTED` (`pass = false`), lưu đúng buffer vi phạm tại `filmstrip/case2-positive-login-violation-first-violating-frame.png` (+ `.json`, giải mã ra `observedTheme = "dark"`, `#73b5ff`), tách biệt hoàn toàn với ảnh chụp cuối bài `filmstrip/case2-positive-login-restored-final.png` (`observedTheme = "light"`, `#1756a9`).
3. **Case 3 — Chỉ có `unpainted-control` suốt cửa sổ trước hydration (`INCONCLUSIVE_INSUFFICIENT_COVERAGE`)**:
   - `7` frame `pre-control-paint-indeterminate` trước hydration, `renderedPreHydrationFrames = 0` → bị từ chối với `INCONCLUSIVE_INSUFFICIENT_COVERAGE` (`pass = false`, `coverageOk = false`), lưu ảnh biên tại `filmstrip/case3-inconclusive-unpainted-prehydration-inconclusive-frame-r0.png` & `r17.png` (+ `.json`).
4. **Case 4 — Xung đột đồng thời hai màu accent `#1756a9` + `#73b5ff` (`FAIL_INVALID_MEASUREMENT`)**:
   - Bị từ chối với `FAIL_INVALID_MEASUREMENT` (`pass = false`, `measurementOk = false`, `themeClassification = "conflicting-accents"`), lưu ảnh lỗi tại `filmstrip/case4-conflicting-measurement-error-first-measurement-error-frame.png` (+ `.json`).

---

## 4. Nhật Ký Thực Thi Đầy Đủ (Raw Exit Codes, Thời Lượng & Các Lượt Lỗi Kỹ Thuật Được Bảo Toàn)

Mọi lệnh kiểm chứng đều được lưu write-once trong `docs/reviews/evidence/phase7-package02a-rev16/` (bao gồm cả các lượt `exit 1` do tham số môi trường/config ban đầu, tuyệt đối không ghi đè):

| STT | Tệp bản ghi trong `phase7-package02a-rev16/` | Lệnh thực thi | Mã thoát (`exitCode`) | Thời lượng (`ms`) | Kết quả & Ghi chú trung thực |
|:---:|:---|:---|:---:|:---:|:---|
| 1 | `lint-typecheck-run.json` | `npx eslint work/phase7/verify-package02a.mjs work/phase7/lifecycle src/components/theme-provider.tsx src/components/theme-script.ts` | `0` | `10,187` | **PASS** (`0` lỗi, `0` cảnh báo) |
| 2 | `lint-typecheck-run.json` | `npx tsc --noEmit --incremental false` | `0` | `14,616` | **PASS** (`0` lỗi kiểu) |
| 3 | `targeted-vitest-run.json` | `npx vitest run --config work/phase7/lifecycle/vitest.config.mts ...` (truyền nhầm tên biến `P7_OBSERVATIONS_DIR` thay vì `P7_LIFECYCLE_EVIDENCE_DIR`) | `1` | `37,890` | Bảo toàn nguyên trạng (`helpers.mjs:record` báo thiếu `P7_LIFECYCLE_EVIDENCE_DIR`) |
| 4 | `targeted-vitest-run-02.json` | `npx vitest run --config work/phase7/lifecycle/vitest.config.mts work/phase7/lifecycle/tests/anti-flash.test.mjs work/phase7/lifecycle/tests/anti-flash-visual.test.mjs work/phase7/lifecycle/tests/login-split-visual.test.mjs` (có `P7_LIFECYCLE_EVIDENCE_DIR`) | `0` | `34,499` | **PASS `24/24` tests** (`3/3` files: `22` unit tests + `3` Chromium `canvas` controls + `4` Chromium `login-split` controls; `aliveAtReturn = []`, `unattributedAlive = []`) |
| 5 | `closed-regression-probes-run.json` | `npx vitest run work/phase7/codex-review-package02a-14/reviewer.test.mjs work/phase7/codex-review-package02a-15/independent.test.mjs` (dùng root `vitest.config.ts` mặc định) | `1` | `1,523` | Bảo toàn nguyên trạng (`No test files found` do `include` mặc định chỉ quét `src/**`) |
| 6 | `closed-regression-probes-run-02.json` | `npx vitest run --config .../scratch/closed-regression.config.mts` (import `vitest/config` ngoài `D:\VAB AI`) | `1` | `1,270` | Bảo toàn nguyên trạng (`ERR_MODULE_NOT_FOUND` cho `vitest/config` từ thư mục scratch) |
| 7 | `closed-regression-probes-run-03.json` | `npx vitest run --config .../scratch/closed-regression.config.mts` (plain config object) | `0` | `1,751` | **PASS `8/8` tests** (`reviewer.test.mjs` `6/6` + `independent.test.mjs` `2/2` gồm exhaustive oracle `205` bộ dữ liệu) |
| 8 | `cli-execution-01.json` (+ `harness-cli/`) | `node work/phase7/verify-package02a.mjs` (thư mục gốc sinh ra: `docs/reviews/evidence/phase7-package02a-2026-11-02T08-45-40-718Z`) | `0` | `50,374` | **PASS `8/8` tests** (`teardownSuccess = true`, `childRunClean = true`, `0` page/console/lifecycle errors, `allPositivePassed = true`, `allNegativeControlsValid = true`, `coverageBoundConfidence = "CONSERVATIVE_UPPER_BOUND"`, `worstUnobservedRenderGapMs = 160.5 ms`) |
| 9 | `post-execution-process-audit.json` | Hậu kiểm `Win32_Process` (loại trừ `PID` trình kiểm) | `0` | `< 1,000` | **`leakedCount = 0`**, `leakedProcesses = []` |

### Phần Chưa Chạy Lại Trong Vòng 16 (Đúng Yêu Cầu Giới Hạn Kiểm Thử)

- Không chạy lại đầy đủ `21` kịch bản `lifecycle-faults.test.mjs` và `23` kịch bản `lifecycle-aggregate.test.mjs`, cũng như unit tests `src/components/theme-provider.test.tsx` / `vab-logo.test.tsx`, vì toàn bộ `30` tệp nguồn lifecycle, process ownership, startup gate, identity cleanup, isolation và `src/` **không thay đổi bất kỳ byte nào** so với Revision 14 & Revision 15 (đã xác minh `30/30` SHA256 trong `integrity-audit.json`).
- Bắt chớp liên tục mức phần cứng từng v-sync dưới ngưỡng khoảng mù bảo thủ (`worstUnobservedRenderGapMs = 160.5 ms` trên lượt CLI hiện tại): được báo cáo trung thực bằng `VERIFIED_NO_FLASH_IN_OBSERVED_RENDER_WINDOWS` + `CONSERVATIVE_UPPER_BOUND` (không tuyên bố `CONFIRMED_ZERO_FLASH` tuyệt đối).

---

## 5. Bảng Đối Chiếu SHA256 Đầy Đủ

### 5.1. Sáu Tệp Đóng Băng (Frozen Files) & Hồ Sơ Lịch Sử Được Bảo Toàn

| Đường Dẫn Tệp | SHA256 Hash | Trạng Thái |
|:---|:---|:---:|
| `docs/architecture/phase-5-enterprise-authorization.md` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | Khớp 100% |
| `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | Khớp 100% |
| `docs/roadmap/phase-5-plan.md` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | Khớp 100% |
| `drizzle/meta/_journal.json` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | Khớp 100% |
| `drizzle/meta/0007_snapshot.json` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | Khớp 100% |
| `src/modules/database/schema.ts` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | Khớp 100% |
| `work/phase7/legacy/verify-package02a.rev10.mjs` | `5B96487BADCF6AB79593AB9D229137ACBBB7660F3BD64945A79E7CCAE71D1256` | Bảo toàn nguyên trạng |
| `docs/reviews/PHASE7_PACKAGE02A_IMPLEMENTATION_REPORT_15.md` | `6271BF8ECD08465F33D524243B938622D51895D34010602A768D5E1902961837` | Bảo toàn nguyên trạng |
| `docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_15.md` | `C4D2E0655AC6FEA206A8F080B4216E9A1FFD1EE9B21A6512BE61D005B242FC30` | Bảo toàn nguyên trạng |
| `docs/reviews/evidence/phase7-package02a-rev15/SHA256SUMS.json` | `EEE400C5BFFDBF00BBBF4B6FE1C57513700B1008114B63B57529CB3C1477F6C4` | Bảo toàn nguyên trạng |
| `docs/reviews/evidence/phase7-package02a-2026-11-02T07-53-28-697Z/manifest.json` | `D98AE7E567A376E855FC21E19F690EA5A26F885430D4479E05102EB465BCFC6B` | Bảo toàn nguyên trạng |
| `docs/reviews/evidence/phase7-package02a-2026-11-02T07-53-28-697Z/anti-flash-summary.json` | `59F998D09A4EBFEC189AB6781E5127B7370354901720AC746E5510747915260A` | Bảo toàn nguyên trạng |
| `docs/reviews/evidence/phase7-package02a-codex-review-15/diagnostic-audit.json` | `008A97CE3E6D9C5FB7034A3F7291F5AB1720178AA188ABC976B825FF1083369C` | Bảo toàn nguyên trạng |
| `docs/reviews/evidence/phase7-package02a-codex-review-15/diagnostic-frame-analysis.json` | `B0F2DE1DE46DDEADE9C9CEB9F3D61624F98E1CB9525149EC97884FDF1EB7FDB8` | Bảo toàn nguyên trạng |
| `work/phase7/codex-review-package02a-15/independent.test.mjs` | `BFB89BADD24FF3A0AD68FBB1B757B53842F8B6E60BC67199007C65FD01E14FB7` | Bảo toàn nguyên trạng |
| `work/phase7/codex-review-package02a-15/diagnostic-worker.mjs` | `AFA7FE153DA1146A4F5F4F87E59344CFBE4093702E8D0C82F5D63B9705C41C04` | Bảo toàn nguyên trạng |

### 5.2. Các Tệp Sửa Đổi / Thêm Mới Trong Revision 16 & Xác Nhận 30 Tệp Không Đổi

| Đường Dẫn Tệp | SHA256 Hash | Thay Đổi Trong Revision 16 |
|:---|:---|:---|
| `work/phase7/verify-package02a.mjs` | `371A29BA2D7943DCF1892DA6F07633F9AE921F21E245469AB881935075392E50` | Cập nhật tiêu đề banner Revision 16 |
| `work/phase7/lifecycle/anti-flash-verifier.mjs` | `C8C875BA0B3E2CF27BB7B26C63610A334FCDF74937DB0B6A3A766B8B2C35421C` | **Sửa `P7-2A-R15-01`**: phân tách 3 trạng thái `login-split` trong `inspectRenderedPng` & `analyzeAntiFlashCapture` (giữ nguyên `tolerance = 6` và `computeConservativeRenderGapBounds`), bổ sung `persistRenderedCaptureArtifacts` |
| `work/phase7/lifecycle/package02a-suite.mjs` | `5377E0E32C9AB530450A85752CE00A686B92EEAB856C3B6F9F110FDE336A014D` | **Sửa `P7-2A-R15-01`**: lưu `firstViolatingPng` + sidecar JSON và diagnostic frames cho cả 6 positive scenarios + Negative Control A/B, ghi `retainedArtifacts` vào `anti-flash-summary.json` |
| `work/phase7/lifecycle/tests/anti-flash.test.mjs` | `01C67F2A12F13FEDF480FC152955EA4DF204BF15493D7D7432981BC16FDD6F58` | Mở rộng từ `18` lên `22` unit tests kiểm chứng 3 trạng thái `login-split`, bất biến khoảng mù bảo thủ và lưu giữ PNG/JSON không BOM |
| `work/phase7/lifecycle/fixtures/login-split-visual-worker.mjs` | `1D5E781C9A202019AFD1B0D3277EF609AC05ED544007CD81CDB1CFFD47708554` | **Mới**: Owned Chromium worker kiểm chứng 4 trạng thái thực tế của `login-split` kèm trích xuất PNG + metadata |
| `work/phase7/lifecycle/tests/login-split-visual.test.mjs` | `B18D079C0D6667921DE5902B5054C74FB0BB100CD6CE60513403832D0C7AB2D6` | **Mới**: Bộ test Vitest chạy `login-split-visual-worker.mjs` qua `runHarness` + `IdentityCleanup` |
| Toàn bộ `30` tệp nguồn lifecycle & `src/` còn lại (xem `integrity-audit.json`) | Khớp 100% bảng SHA256 của Report 15 (`allUnchangedIntact = true`) | **Không thay đổi bất kỳ byte nào** (`src/app/login/page.tsx`: `BF0B1792FC86155171C3C54693AC23EB5C995E90A3C81F3EA7C7FD28A582D38D`, `src/components/login-form.tsx`: `BC55F3A31E68BD42AC1CD9947C13ED87DC1D75BAEE308C1544BE94B7076CDB12`, `src/app/globals.css`: `B94E15B2562654336D2841995E9C4C56CF8A4311B99BA58A1EA39DDBD98A58DC`) |

### 5.3. Bằng Chứng Trọng Tâm Trong `docs/reviews/evidence/phase7-package02a-rev16/` (121 Tệp + `SHA256SUMS.json` Không BOM)

| Đường Dẫn Tệp | SHA256 Hash | Ý Nghĩa |
|:---|:---|:---|
| `docs/reviews/evidence/phase7-package02a-rev16/SHA256SUMS.json` | `2FF047C746826CE9D65DBCA279B60A90F0F65EF1A8EE361B7415B6C72E6F4B52` | Chỉ mục SHA256 của toàn bộ `121` tệp bằng chứng `rev16` (ghi bằng Node UTF-8 chuẩn **không BOM**) |
| `docs/reviews/evidence/phase7-package02a-rev16/lint-typecheck-run.json` | `0D1703F6B1D55242466C7D39E2422A12EB31E1DDD4DE561C9EA202E14A30A116` | `ESLint` (`exit 0`, `10,187 ms`) + `tsc --noEmit --incremental false` (`exit 0`, `14,616 ms`) |
| `docs/reviews/evidence/phase7-package02a-rev16/targeted-vitest-run.json` | `C872B089FAC2186F772827C40C87D2BD040636F6150A2D51878CF3A4A6CDB6B6` | Lượt chạy thiếu `P7_LIFECYCLE_EVIDENCE_DIR` (`exit 1`, `37,890 ms`), bảo toàn nguyên trạng |
| `docs/reviews/evidence/phase7-package02a-rev16/targeted-vitest-run-02.json` | `171F44C9A0655BFFE83E4DF565B7ED831901C46DE59265ECA57A711BB7DD87AB` | **`24/24 PASS`** unit + Chromium visual controls (`exit 0`, `34,499 ms`) |
| `docs/reviews/evidence/phase7-package02a-rev16/closed-regression-probes-run-03.json` | `BF1D952A346A617FF6924DFF80DC120381679D3958BDDF037478A629BF592231` | **`8/8 PASS`** regression probes vòng 14 & exhaustive oracle vòng 15 (`exit 0`, `1,751 ms`) |
| `docs/reviews/evidence/phase7-package02a-rev16/cli-execution-01.json` | `EF56A223A93A8FBE7F7D3BA0CCDB8EB1FB0B452338256DD27B1DBB1BF0F8594D` | Bản ghi CLI thực tế `node work/phase7/verify-package02a.mjs` (**`exit 0`**, **`50,374 ms`**, `8/8 PASS`) |
| `docs/reviews/evidence/phase7-package02a-rev16/harness-cli/manifest.json` | `C29ED3BD51C1E754554B64D865DE2489EBC29A9FB15344999ACB923A04A39FF1` | Manifest CLI (`verdict = "PASS"`, `teardownSuccess = true`, `childRunClean = true`, khớp bản gốc tại `phase7-package02a-2026-11-02T08-45-40-718Z`) |
| `docs/reviews/evidence/phase7-package02a-rev16/harness-cli/anti-flash-summary.json` | `FF9E87A4E2A3619891C3FAE5AB364867534E1939FD9D9879355774E851B53A22` | Tổng hợp anti-flash CLI (`VERIFIED_NO_FLASH_IN_OBSERVED_RENDER_WINDOWS`, `worstUnobservedRenderGapMs = 160.5 ms`, kèm `retainedArtifacts`) |
| `docs/reviews/evidence/phase7-package02a-rev16/harness-cli/ownership.json` | `F74A5ACB2DBF9047B478996D058B3EE9E7629E4BE1D5919D6E294E051F679FAA` | Bằng chứng thu hồi toàn bộ tiến trình con owned của CLI |
| `docs/reviews/evidence/phase7-package02a-rev16/harness-cli/isolation.json` | `8CDC8F88B550EAA08DD192580F638FCF97D495967B72EB76E2304523B3B9CFBC` | Bằng chứng cô lập app root & cổng mạng `13002` |
| `docs/reviews/evidence/phase7-package02a-rev16/login-split-controls-run02/login-split-visual-summary.json` | `58A6059664B2268C8140AC7C354F4B7B2E0C7C15C00E7A70885323ED36469BD6` | Tổng hợp 4 kịch bản đối chứng Chromium thật trên `login-split` |
| `docs/reviews/evidence/phase7-package02a-rev16/login-split-controls-run02/filmstrip/case1-cold-progressive-pass-indeterminate-pre-control-r3.png` | `99EEEADA5D8233CCE41C723D9DFA1073E4ADD420A1663E93A3C1D7219A6F6209` | PNG thật trạng thái (b) `unpainted-control` tại `swapMs = 57.5 ms` |
| `docs/reviews/evidence/phase7-package02a-rev16/login-split-controls-run02/filmstrip/case2-positive-login-violation-first-violating-frame.png` | `9E0B1F31E10CA1C45AB67528E006B8016280BF7F568676BC337DE02A030F7810` | PNG thật trạng thái (a) `firstViolatingPng` (`#73b5ff` dark flash trên `login-split`) |
| `docs/reviews/evidence/phase7-package02a-rev16/login-split-controls-run02/filmstrip/case3-inconclusive-unpainted-prehydration-inconclusive-frame-r0.png` | `134E7B06395BF3F2B72038C6759357A8EADA7A6E28297D3FA19C4935FD138146` | PNG thật của lượt bị từ chối `INCONCLUSIVE_INSUFFICIENT_COVERAGE` khi thiếu frame confirmed trước hydration |
| `docs/reviews/evidence/phase7-package02a-rev16/login-split-controls-run02/filmstrip/case4-conflicting-measurement-error-first-measurement-error-frame.png` | `FAD695153D1D3174661BE07E7EFC3472A99A7560EC72861ABF38F1301B3AD52C` | PNG thật trạng thái (c) `FAIL_INVALID_MEASUREMENT` (`conflicting-accents`) |
| `docs/reviews/evidence/phase7-package02a-rev16/post-execution-process-audit.json` | `1836937142AA75890418AFED276B487BB889F43F472E9AC2A0A23296104E8966` | Hậu kiểm `Win32_Process`: `leakedCount = 0` |
| `docs/reviews/evidence/phase7-package02a-rev16/integrity-audit.json` | `0AE6374B2EE2A5065B6DF0028B80AC8AFC90705909D2989A0167545B1EB155FF` | Đối chiếu tự động `6/6` frozen files + `30/30` unchanged files + hồ sơ lịch sử |

---

## 6. Kết Luận Bàn Giao

Revision 16 đã xử lý dứt điểm finding `P7-2A-R15-01` bằng phân tách ngữ nghĩa 3 trạng thái minh bạch trên `login-split` kèm lưu giữ `firstViolatingPng` và diagnostic PNG/metadata thật cho toàn bộ kịch bản mà không nới dung sai, không bỏ qua frame theo chỉ số, không can thiệp giao diện `/login` và không làm suy suyển bất kỳ thành phần nào đã đạt ở các vòng trước. Toàn bộ công việc dừng nghiêm ngặt tại ranh giới Gói 2A để bàn giao cho Codex Review 16 độc lập.
