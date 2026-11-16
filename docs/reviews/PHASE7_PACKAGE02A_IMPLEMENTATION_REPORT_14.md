# Báo Cáo Triển Khai Gói 2A (Revision 14)

**Mã Nhiệm Vụ**: `VAB-AI-P7-PACKAGE02A-CLAUDE-REV14`  
**Ngày Thực Hiện**: 2026-11-02 (Asia/Saigon)  
**Trạng Thái Tổng Thể**: **HOÀN TẤT TỰ KIỂM (SELF-CHECK) — BÀN GIAO CODEX REVIEW 14**  
**Trạng Thái Chống Flash**: **`VERIFIED_NO_FLASH_IN_OBSERVED_RENDER_WINDOWS`** (Trạng thái Gói: **PARTIAL / BOUNDED BY CAPTURE CADENCE** — đã thu hồi tuyên bố quá mức `CONFIRMED_ZERO_FLASH` của Rev 13)  
**Quyền Hạn & Ranh Giới**: Chỉ sửa trong phạm vi Gói 2A theo `docs/reviews/PHASE7_PACKAGE02A_AUTHORIZATION_2026-10-30.md`. Giữ nguyên Startup Gate (`R12-01` đã đóng), owned browser worker, identity guard, isolated app root, cùng toàn bộ mã nguồn ứng dụng `src/` đã đạt. Chưa mở Gói 2B hoặc bất kỳ bố cục UI mới nào. Bảo toàn nguyên vẹn 6 tệp đóng băng, R08 read-only và toàn bộ bằng chứng lịch sử.

---

## 1. Đính Chính & Thu Hồi Các Tuyên Bố Của Report 13

Theo đúng kết luận độc lập tại `docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_13.md`, Báo cáo 14 chính thức thu hồi và đính chính các tuyên bố vượt quá bằng chứng của Report 13:

1. **Thu hồi tuyên bố `CONFIRMED_ZERO_FLASH` và “độ nhạy tuyệt đối”**:
   - Trong Rev 13, `anti-flash-verifier.mjs` chỉ lấy mẫu callback `requestAnimationFrame` trên DOM (`CONTINUOUS_FRAME_SAMPLER_SCRIPT`). Như counterexample độc lập của Codex đã chứng minh (`restore dark -> CONTINUOUS_FRAME_SAMPLER_SCRIPT -> invert light -> paint`, phục hồi dark lúc hydration), một callback `rAF` chạy sau sampler vẫn đổi được màu thật mà Chromium vẽ lên màn hình mà sampler không thấy.
   - Ngoài ra, analyzer cũ chấp nhận chuỗi chỉ có mẫu sau hydration (`10000ms`, `10016ms`) và chuỗi có CSS token `--bg`/`--ink` rỗng, đồng thời `package02a-suite.mjs` gán cứng `status: "CONFIRMED_ZERO_FLASH"`.
   - Ảnh `neg-control-flash-detected.png` trong Rev 13 thực chất được chụp sau khi trang đã phục hồi dark (trùng mã băm `848FF3CC...F2C4` với ảnh dark cuối), không chứng minh được khoảnh khắc flash light.
2. **Đính chính regression dọn dẹp `R13-01` trong `tests/helpers.mjs` và `tests/lifecycle-faults.test.mjs`**:
   - Vòng lặp `for (const u of s.unattributedAlive) cleaner.ownRecorded({ pid: u.pid, created: u.created, ... })` trong Rev 13 đọc `created` từ snapshot hiện tại của một PID trần trong tệp registry. Khi descendant cũ đã thoát và PID đó được tiến trình peer tái sử dụng, caller tự cấp ownership giả cho peer rồi `IdentityCleanup` xác minh khớp chính creation time của peer và gửi tín hiệu nhầm.
3. **Phân biệt rõ phạm vi tự kiểm (Self-Check) và kiểm chứng độc lập**:
   - Mọi số đếm PASS trong báo cáo này là kết quả tự kiểm có lưu bằng chứng write-once và mã băm SHA256; phán quyết đóng Gói 2A thuộc thẩm quyền kiểm chứng độc lập của Codex Review 14.

---

## 2. Chi Tiết Khắc Phục Hai Findings Của Codex Review 13

### 2.1. Khắc Phục `P7-2A-R13-01`: Cấm Tuyệt Đối Cấp Ownership Từ PID Chưa Quy Gán

**Tệp cập nhật**:
- `work/phase7/lifecycle/tests/helpers.mjs`
- `work/phase7/lifecycle/tests/lifecycle-faults.test.mjs`
- `work/phase7/lifecycle/tests/lifecycle-aggregate.test.mjs`
- `work/phase7/lifecycle/tests/cleanup-identity.test.mjs`

**Thay đổi kỹ thuật**:
1. **Loại bỏ hoàn toàn nhánh tự nhận ownership (`ownRecorded`) từ `unattributedAlive`**:
   - Đã xóa bỏ vòng lặp `for (const u of s.unattributedAlive) cleaner.ownRecorded(...)` khỏi `lifecycle-faults.test.mjs`.
   - Quét mã nguồn tự động trong `cleanup-identity.test.mjs` đảm bảo không có bất kỳ tệp test nào chuyển `unattributedAlive` vào `ownRecorded`.
2. **Tách hàm pipeline chuẩn hóa `evaluateScenarioLiveness` & `registerScenarioCleanup` (`tests/helpers.mjs`)**:
   - `evaluateScenarioLiveness({ records, serverPids, workerPids, snapshot })` chỉ coi các bản ghi trong `records.*.recordedIdentities` (do `OwnedChild` / `TreeTracker` ghi nhận tại thời điểm quy gán) là `ownedIdentities`.
   - Các PID xuất hiện trong registry phẳng nhưng không khớp bất kỳ `(pid, created)` nào của owner được đưa vào `unattributedAlive` dưới dạng **dữ liệu chẩn đoán thuần túy**: `{ pid, observedLiveCreated, observedLivePpid, diagnosticOnly: true, ownershipProven: false }` (cố ý không có trường `.created` để ngay cả khi gọi nhầm `ownRecorded` cũng bị từ chối fail-closed).
   - `registerScenarioCleanup(cleaner, scenarioResult, label)` **chỉ** đăng ký `ownedIdentities` vào `IdentityCleanup`; không bao giờ đăng ký `unattributedAlive`.
3. **Fail-Closed đối với tiến trình chưa quy gán**:
   - Cả `lifecycle-faults.test.mjs` (21 kịch bản) và `lifecycle-aggregate.test.mjs` (23 kịch bản) đều kiểm tra `expect(s.unattributedAlive).toEqual([])` trên từng kịch bản và `expect(unattributedFailures).toEqual([])` trong `afterAll`.
4. **6 Kịch Bản Kiểm Thử Hồi Quy Toàn Pipeline (`helper -> caller -> IdentityCleanup`) trong `cleanup-identity.test.mjs`**:
   - **(1) Bound root đã biết (`101`) + descendant PID (`500`) trong registry bị peer tái sử dụng** (đúng counterexample `bound-root-peer-reuse.json` của Codex): `unattributedAlive` ghi nhận chẩn đoán PID `500`, `IdentityCleanup` **không** gọi signal lên PID `500` (`signalsSent === []`).
   - **(2) Stale registry không có owned identities + PID reuse** (đúng counterexample `unattributed-pid-reuse-signalled.json`): `signalsSent === []`.
   - **(3) Identity không xác định / snapshot không khả dụng**: `IdentityCleanup` từ chối gửi tín hiệu (`no-recorded-identity` / `snapshot-unavailable`).
   - **(4) & (5) Tiến trình thật trên OS**: Spawn đồng thời một tiến trình owned thật (ghi nhận `(pid, created)` lúc spawn) và một tiến trình peer thật có PID nằm trong danh sách registry giả lập chưa quy gán -> `cleanup()` chỉ kết thúc đúng tiến trình owned, còn tiến trình peer thật hoàn toàn nguyên vẹn (`alive === true`).
   - **(6) Startup Gate bind-failure qua toàn bộ pipeline `runHarness` thật**: `serverPids === []`, `aliveAtReturn === []`, `unattributedAlive === []`, `0` tín hiệu PID được phát đi.

---

### 2.2. Khắc Phục `P7-2A-R13-02`: Đo Khung Hình Thực Tế Được Render (Rendered PNG Pixels) & Fail-Closed Toàn Diện

**Tệp cập nhật / bổ sung**:
- `work/phase7/lifecycle/anti-flash-verifier.mjs`
- `work/phase7/lifecycle/package02a-suite.mjs`
- `work/phase7/lifecycle/fixtures/anti-flash-visual-worker.mjs`
- `work/phase7/lifecycle/tests/anti-flash.test.mjs`
- `work/phase7/lifecycle/tests/anti-flash-visual.test.mjs`
- `work/phase7/lifecycle/harness-core.mjs`
- `work/phase7/verify-package02a.mjs`

**Thay đổi kỹ thuật**:
1. **Giải mã pixel PNG thuần Node.js (`decodePng` + `inspectRenderedPng`)**:
   - Cài đặt bộ giải mã PNG lossless thuần `node:zlib` hỗ trợ đầy đủ 5 bộ lọc dòng quét PNG (`None`, `Sub`, `Up`, `Average`, `Paeth`) và các kiểu màu 8-bit (`0, 2, 3, 4, 6`).
   - Phân loại màu thực tế đã vẽ trên khung hình theo 2 cấu hình bề mặt minh bạch (không sửa giao diện `src/` trước Gói 2B):
     - `surfaceProfile: "canvas"` (áp dụng cho `/phase7-fixture` và HTML kiểm chứng toàn trang): đối chiếu trực tiếp tỷ lệ pixel nền `--bg` (`#f2f6fc` `[242,246,252]` vs `#0b1423` `[11,20,35]`), `--surface`, và kiểm tra bắt buộc sự hiện diện của pixel chữ/biểu tượng tương phản (`hasRenderedForeground === true`) sau `first-contentful-paint`; từ chối buffer trong suốt hoặc trắng thuần `#ffffff` chưa áp theme (`unthemed-white`).
     - `surfaceProfile: "login-split"` (áp dụng cho `/login` trước Gói 2B, nơi nền `#F5F8FC` và cột trái `#102D5C` còn cố định, chỉ nút `.btn-primary` phản ánh biến `--vab-blue`): đối chiếu pixel nút `.btn-primary` (`#1756a9` `[23,86,169]` ở Light vs `#73b5ff` `[115,181,255]` ở Dark) và coi trạng thái chưa vẽ nút (`unpainted-control`) là lỗi fail-closed.
2. **Thu nhận khung hình thực tế qua Chromium CDP (`startRenderedFrameCapture`)**:
   - Kết hợp đồng thời luồng đẩy compositor `Page.startScreencast({ format: "png", everyNthFrame: 1 })` và vòng chụp định kỳ có giới hạn thời gian `Page.captureScreenshot({ format: "png" })` (đảm bảo luôn có mẫu pixel gắn nhãn thời gian `[startMs, endMs]` ngay cả khi trang giữ nguyên màu tĩnh không phát sinh damage compositor mới).
   - Quy đổi đồng bộ toàn bộ mốc chụp về trục `performance.now()` của trang cùng các mốc `firstPaintMs` (`first-paint`), `firstContentfulPaintMs` (`first-contentful-paint`), `firstHydrationMs`, và `hydrationSettledMs`.
   - Tính toán và lưu rõ độ phân giải lấy mẫu (`minDeltaMs`, `medianDeltaMs`, `maxGapMs`, `gapsOver34Ms`, `gapsOver50Ms`), `firstRenderAfterPaintLagMs`, và khoảng hở không quan sát lớn nhất `maxUnobservedRenderGapMs`.
3. **Fail-Closed nghiêm ngặt (`analyzeFrameSequence`, `analyzeAntiFlashCapture`, `deriveAntiFlashSummaryStatus`)**:
   - Thiếu hoặc rỗng `dataTheme`, `hasDarkClass`, `--bg`, `--ink`, thiếu buffer pixel hoặc thiếu chữ tương phản sau FCP -> **`FAIL_INVALID_MEASUREMENT`** (`pass: false`, `measurementOk: false`).
   - Chỉ có mẫu sau hydration, thiếu mẫu rendered nằm trọn trong `[firstPaintMs, firstHydrationMs]`, thiếu mẫu sau `hydrationSettledMs`, hoặc `firstHydrationMs <= firstPaintMs` -> **`INCONCLUSIVE_INSUFFICIENT_COVERAGE`** (`pass: false`, `coverageOk: false`).
   - Bất kỳ mẫu pixel rendered nào hoặc mẫu DOM `rAF` nào lệch màu kỳ vọng -> **`FAIL_FLASH_DETECTED`** (`pass: false`, `flashDetected: true`), trích xuất ngay chính buffer PNG vi phạm đầu tiên (`firstViolatingPng`) để lưu thành tệp ảnh bằng chứng thực chất.
   - Bỏ hoàn toàn chuỗi gán cứng `"CONFIRMED_ZERO_FLASH"`; trạng thái tổng hợp được suy dẫn động qua `deriveAntiFlashSummaryStatus` (yêu cầu đồng thời 100% kịch bản dương tính PASS và cả 4 Negative Controls A/B/C/D hợp lệ).
4. **Bốn (4) Negative Controls Bắt Buộc**:
   - **Negative Control A (`controlA_multiFrameFlash`)**: Tiêm flash sang `light` kéo dài nhiều frame trong cửa sổ trước hydration rồi khôi phục về `dark` trước khi test kết thúc -> Detector trả `FAIL_FLASH_DETECTED` (`renderedViolationCount = 6`, `domViolationCount = 8`), lưu ảnh thật `neg-control-flash-detected.png` mang màu `light` (`SHA256: 9290A69E...144F`, khác hoàn toàn ảnh `neg-control-a-restored-dark.png` màu `dark`).
   - **Negative Control B (`controlB_afterRafBeforePaintFlash` — đúng counterexample của Codex Review 13)**: Sắp đặt thứ tự callback xác định trong mỗi frame trước hydration: `restoreDarkBeforeSample -> CONTINUOUS_FRAME_SAMPLER_SCRIPT -> invertAfterSampleBeforePaint`, rồi khôi phục về `dark` tại hydration. Kết quả thực tế: `domFlashDetected === false` (sampler `rAF` bị làm mù hoàn toàn), nhưng `renderedFlashDetected === true` (`renderedViolationCount = 36`, `detectorStatus = "FAIL_FLASH_DETECTED"`), lưu ảnh thật `neg-control-b-after-raf-flash-detected.png` mang màu `light`.
   - **Negative Control C (`controlC_postHydrationOnlyRejected`)**: Đưa riêng tập mẫu sau hydration từ lượt chạy thật vào bộ phân tích -> bị từ chối với `status = "INCONCLUSIVE_INSUFFICIENT_COVERAGE"` (`coverageOk: false`, `pass: false`).
   - **Negative Control D (`controlD_missingMeasurementRejected`)**: Đưa mẫu có `--bg`/`--ink` rỗng và thiếu rendered frames -> bị từ chối với `status = "FAIL_INVALID_MEASUREMENT"` (`measurementOk: false`, `pass: false`).

---

## 3. Kết Quả Thực Thi Thực Tế (Raw Exit, Duration & Nhật Ký Lượt Chạy)

### 3.1. Bảng Tổng Hợp Các Lệnh Kiểm Chứng Cuối (Trên Mã Nguồn Bàn Giao Cuối Cùng)

| Hạng Mục Kiểm Thử | Lệnh Thực Thi | Raw Exit | Wall Duration | Kết Quả | Bằng Chứng Lưu Trữ |
|:---|:---|:---:|:---:|:---:|:---|
| **1. Lifecycle + Cleanup Pipeline + Anti-Flash Unit + Chromium Visual Controls** | `node node_modules/vitest/vitest.mjs run --config work/phase7/lifecycle/vitest.config.mts ...` (6 files) | **0** | `27,741 ms` | **71/71 PASS** | `test-units-final/results.json` |
| **2. Lifecycle Process-Fault Scenarios** | `node node_modules/vitest/vitest.mjs run --config work/phase7/lifecycle/vitest.config.mts work/phase7/lifecycle/tests/lifecycle-faults.test.mjs` | **0** | `262,154 ms` | **21/21 PASS** | `test-faults/results.json` |
| **3. Lifecycle Aggregate Protocol & Isolation** | `node node_modules/vitest/vitest.mjs run --config work/phase7/lifecycle/vitest.config.mts work/phase7/lifecycle/tests/lifecycle-aggregate.test.mjs` | **0** | `220,479 ms` | **23/23 PASS** | `test-agg/results.json` |
| **4. Theme & Brand UI Unit Tests** | `npx vitest run src/components/theme-provider.test.tsx src/components/brand/vab-logo.test.tsx` | **0** | `8,885 ms` | **17/17 PASS** | `theme-ui/results.json` |
| **5. CLI Ứng Dụng Thật (`verify-package02a.mjs`)** | `node work/phase7/verify-package02a.mjs` | **0** | `61,180 ms` | **8/8 PASS** | `harness-cli/manifest.json` (`phase7-package02a-2026-11-02T05-26-16-055Z`) |
| **6. ESLint Toàn Bộ Lifecycle, CLI & Theme** | `npx eslint work/phase7/verify-package02a.mjs work/phase7/lifecycle src/components/theme-provider.tsx src/components/theme-script.ts` | **0** | `9,754 ms` | **PASS** (output rỗng) | Đã xác minh trên bản cuối |
| **7. TypeScript Repository Typecheck** | `npx tsc --noEmit --incremental false` | **0** | `11,496 ms` | **PASS** (output rỗng) | Bao phủ `.ts/.tsx` trong `tsconfig.json` |
| **TỔNG HỢP CÁC TEST ĐỘC LẬP (KHÔNG CỘNG LƯỢT CHẠY LẠI)** | `71 unit/visual + 21 fault + 23 aggregate + 17 theme/brand + 8 CLI` | **0** | - | **140 PASS / 0 FAIL** | Hậu kiểm `Win32_Process`: **0 tiến trình rò rỉ** |

### 3.2. Ghi Nhận Trung Thực Lượt Chạy Chẩn Đoán Ban Đầu Đã Bảo Toàn (Write-Once)

Trong quá trình chạy kiểm chứng chính thức vào `rev14`, có hai lượt chạy trung gian được giữ nguyên hoàn toàn (không xóa, không ghi đè):
1. **Lượt CLI đầu tiên** (`docs/reviews/evidence/phase7-package02a-2026-11-02T05-22-21-775Z`, đồng thời lưu bản sao tại `docs/reviews/evidence/phase7-package02a-rev14/harness-cli-initial-css-delay-fail/`):
   - Kết quả: `RAW_EXIT=1`, `DURATION_MS=69284`, `7/8 PASS`, `1 FAIL` (`P7-2A-01`), `teardownSuccess=true`, `childRunClean=true`.
   - Nguyên nhân gốc: Pattern làm trễ hydration ban đầu dùng `**/_next/static/chunks/**`, vô tình làm trễ cả tệp stylesheet `.css` của Next.js dev server khoảng `120 ms` trong lần tải lạnh đầu tiên của `/login`. Bộ kiểm pixel rendered đã bắt chính xác 2 frame (`982.5 ms–1069.2 ms`) khi nút `.btn-primary` chưa nhận rule CSS (`observedTheme: "unpainted-control"`), và `deriveAntiFlashSummaryStatus` lập tức đánh `anti-flash-summary.json` thành `"status": "FAIL"` (`allPositivePassed: false`).
   - Khắc phục: Thu hẹp bộ lọc route chỉ làm trễ bundle JavaScript hydration (`**/_next/static/chunks/**/*.js`, giữ nguyên tải CSS tự nhiên) và sắp xếp đơn điệu `renderMidTimes` trong `anti-flash-verifier.mjs`. Lượt chạy tiếp theo (`phase7-package02a-2026-11-02T05-26-16-055Z`) đạt `8/8 PASS`, `RAW_EXIT=0`, `DURATION_MS=61180`.
2. **Lượt `test-units` trước khi sửa 1 dòng sắp xếp `renderMidTimes`** (`docs/reviews/evidence/phase7-package02a-rev14/test-units/`): đạt `71/71 PASS` (`RAW_EXIT=0`, `DURATION_MS=24456`). Sau khi sửa 1 dòng sắp xếp `renderMidTimes`, toàn bộ 71 tests được chạy lại vào thư mục mới `test-units-final/` (`71/71 PASS`, `RAW_EXIT=0`, `DURATION_MS=27741`); không cộng trùng hai lượt này vào tổng 140 tests.

---

## 4. Bảng Số Liệu Quan Sát Rendered-Frame & Giới Hạn Phạm Vi (`R13-02`)

Trích xuất từ `docs/reviews/evidence/phase7-package02a-rev14/harness-cli/anti-flash-summary.json` (`SHA256: ACA4CC6FD6E29445FEACB2B6760D3DBE8CFF8D3453BE2B0BAA6DAA7197CC3A9B`):

### 4.1. Sáu (6) Kịch Bản Dương Tính Trên Ứng Dụng Thật

| Kịch Bản | Route / Profile | First Paint -> Hydration | Mẫu DOM `rAF` (Trước / Sau Hyd.) | Mẫu Pixel Rendered Sau FP (Trước / Boundary / Sau Hyd.) | Median Render Interval | Max Unobserved Render Gap | Vi Phạm (Render / DOM) | Kết Quả |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| `firstVisitOsLight` | `/phase7-fixture` (`canvas`) | `172.0 -> 535.6 ms` (`363.6 ms`) | `66` (`23 / 43`) | `54` (`12 / 2 / 40`) | `17.0 ms` | `32.6 ms` | `0 / 0` | **PASS** |
| `firstVisitOsLightLogin` | `/login` (`login-split`) | `420.0 -> 801.5 ms` (`381.5 ms`) | `71` (`22 / 49`) | `35` (`9 / 1 / 25`) | `30.0 ms` | `26.3 ms` | `0 / 0` | **PASS** |
| `firstVisitOsDarkDelayedHydration` | `/phase7-fixture` (`canvas`) | `188.0 -> 697.1 ms` (`509.1 ms`) | `81` (`31 / 50`) | `49` (`14 / 3 / 32`) | `24.2 ms` | `35.5 ms` | `0 / 0` | **PASS** |
| `firstVisitOsDarkDelayedHydrationLogin` | `/login` (`login-split`) | `192.0 -> 783.2 ms` (`591.2 ms`) | `93` (`36 / 57`) | `39` (`13 / 2 / 24`) | `34.9 ms` | `74.6 ms` | `0 / 0` | **PASS** |
| `savedPreferenceStorageDarkOsLight` | `/phase7-fixture` (`canvas`) | `200.0 -> 605.4 ms` (`405.4 ms`) | `72` (`25 / 47`) | `41` (`11 / 2 / 28`) | `25.3 ms` | `35.4 ms` | `0 / 0` | **PASS** |
| `cookieDarkStorageLightConflict` | `/phase7-fixture` (`canvas`) | `212.0 -> 619.7 ms` (`407.7 ms`) | `69` (`25 / 44`) | `41` (`11 / 1 / 29`) | `24.1 ms` | `36.5 ms` | `0 / 0` | **PASS** |

### 4.2. Bốn (4) Negative Controls Trong Cùng Lượt Chạy

| Negative Control | Mục Tiêu Kiểm Chứng | `domFlashDetected` | `renderedFlashDetected` | Trạng Thái Detector | Ảnh Chụp Tại Khoảnh Khắc Flash | Hợp Lệ? |
|:---|:---|:---:|:---:|:---:|:---|:---:|
| **Control A** (`controlA_multiFrameFlash`) | Flash nhiều frame rồi tự khôi phục về `dark` trước khi test kết thúc | `true` (`8` mẫu) | `true` (`6` mẫu) | `FAIL_FLASH_DETECTED` | `neg-control-flash-detected.png` (`observedTheme="light"`) | **PASS** |
| **Control B** (`controlB_afterRafBeforePaintFlash`) | Đảo sang `light` **sau** callback `rAF` sampler nhưng **trước** paint, khôi phục `dark` lúc hydration | **`false`** (bị che mắt) | **`true`** (`36` mẫu) | `FAIL_FLASH_DETECTED` | `neg-control-b-after-raf-flash-detected.png` (`observedTheme="light"`) | **PASS** |
| **Control C** (`controlC_postHydrationOnlyRejected`) | Chỉ cung cấp các mẫu sau hydration | `false` | `false` | `INCONCLUSIVE_INSUFFICIENT_COVERAGE` (`coverageOk=false`) | Không áp dụng | **PASS** |
| **Control D** (`controlD_missingMeasurementRejected`) | Chuỗi mẫu có token `--bg`/`--ink` rỗng & thiếu pixel frame | `false` | `false` | `FAIL_INVALID_MEASUREMENT` (`measurementOk=false`) | Không áp dụng | **PASS** |

### 4.3. Giới Hạn Kỹ Thuật Chưa Kiểm / Không Khẳng Định Quá Mức

1. **Giới hạn độ phân giải lấy mẫu rời rạc (Capture Cadence Bound)**: Mặc dù đã kết hợp `Page.startScreencast` (`everyNthFrame: 1`) và `Page.captureScreenshot` định kỳ cùng `rAF` liên tục, khoảng hở không có mẫu rendered lớn nhất trên 6 kịch bản là `worstUnobservedRenderGapMs = 74.6 ms` (trên `/login` dark) và `32.6–36.5 ms` (trên `/phase7-fixture`). Do đó trạng thái được ghi nhận trung thực là `VERIFIED_NO_FLASH_IN_OBSERVED_RENDER_WINDOWS`, không tuyên bố chứng minh toán học cho các xung sub-frame ngắn hơn khoảng lấy mẫu mà compositor không phát frame screencast.
2. **Giới hạn giao diện `/login` trước Gói 2B**: Do Gói 2B chưa được cấp phép mở, `src/app/login/page.tsx` vẫn giữ màu nền tĩnh `#F5F8FC` và `#102D5C`; việc kiểm tra chống flash toàn mặt trang cho các route sản phẩm (`Login`, `App Shell`, `Admin`) sẽ tiếp tục được kiểm chứng khi Gói 2B và các gói bố cục UI tương ứng được mở.
3. **Phạm vi TypeScript**: `npx tsc --noEmit --incremental false` kiểm tra các tệp `.ts`/`.tsx` theo `tsconfig.json`; các tệp `.mjs` trong `work/phase7/` được kiểm tĩnh bằng ESLint và thực thi trực tiếp qua Vitest + CLI.
4. **Không chạm cơ sở dữ liệu & bí mật**: Toàn bộ kiểm chứng chạy với root cô lập, env allowlist tối thiểu, không đọc `.env*`, không kết nối PostgreSQL `5432` (`noDb.tcpScan = clean`).

---

## 5. Lệnh Tái Hiện Độc Lập

```powershell
# 1. Unit + Cleanup Pipeline (R13-01) + Anti-Flash Unit & Real Chromium Visual Controls (R13-02) (71 tests)
$env:P7_LIFECYCLE_EVIDENCE_DIR="D:/VAB AI/docs/reviews/evidence/phase7-package02a-rev14/repro-units"
node node_modules/vitest/vitest.mjs run --config work/phase7/lifecycle/vitest.config.mts work/phase7/lifecycle/tests/cleanup-identity.test.mjs work/phase7/lifecycle/tests/isolation-telemetry.test.mjs work/phase7/lifecycle/tests/child-outcome.test.mjs work/phase7/lifecycle/tests/ownership-unit.test.mjs work/phase7/lifecycle/tests/anti-flash.test.mjs work/phase7/lifecycle/tests/anti-flash-visual.test.mjs

# 2. 21 Process-Fault Scenarios với pipeline cleanup an toàn (21 tests)
$env:P7_LIFECYCLE_EVIDENCE_DIR="D:/VAB AI/docs/reviews/evidence/phase7-package02a-rev14/repro-faults"
node node_modules/vitest/vitest.mjs run --config work/phase7/lifecycle/vitest.config.mts work/phase7/lifecycle/tests/lifecycle-faults.test.mjs

# 3. 23 Aggregate Protocol & Isolation Scenarios (23 tests)
$env:P7_LIFECYCLE_EVIDENCE_DIR="D:/VAB AI/docs/reviews/evidence/phase7-package02a-rev14/repro-agg"
node node_modules/vitest/vitest.mjs run --config work/phase7/lifecycle/vitest.config.mts work/phase7/lifecycle/tests/lifecycle-aggregate.test.mjs

# 4. Theme & Brand UI Unit Tests (17 tests)
npx vitest run src/components/theme-provider.test.tsx src/components/brand/vab-logo.test.tsx

# 5. CLI Ứng Dụng Thật Next.js + Chromium (8 tests)
node work/phase7/verify-package02a.mjs

# 6. Lint & Typecheck
npx eslint work/phase7/verify-package02a.mjs work/phase7/lifecycle src/components/theme-provider.tsx src/components/theme-script.ts
npx tsc --noEmit --incremental false
```

---

## 6. Bảng Mã Băm SHA256 Toàn Diện

### 6.1. Sáu (6) Tệp Đóng Băng (Frozen Files — Khớp Tuyệt Đối 100%)

| Đường Dẫn Tệp | SHA256 Hash | Trạng Thái |
|:---|:---|:---:|
| `docs/architecture/phase-5-enterprise-authorization.md` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | Khớp 100% |
| `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | Khớp 100% |
| `docs/roadmap/phase-5-plan.md` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | Khớp 100% |
| `drizzle/meta/_journal.json` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | Khớp 100% |
| `drizzle/meta/0007_snapshot.json` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | Khớp 100% |
| `src/modules/database/schema.ts` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | Khớp 100% |

### 6.2. Toàn Bộ Tệp Nguồn Gói 2A, Lifecycle & Kiểm Thử (Revision 14)

| Đường Dẫn Tệp | SHA256 Hash | Ghi Chú Thay Đổi |
|:---|:---|:---|
| `work/phase7/verify-package02a.mjs` | `8F004AEEA5F80E4198E9C9262AB8AC7B8A8052983D39F61DEDC819E76190E469` | Cập nhật tiêu đề Revision 14 |
| `work/phase7/lifecycle/anti-flash-verifier.mjs` | `A2A912EBC04ADE2F6C59EF18421B528FD2951EBAB2C45F981039AE8B0DA327C5` | Sửa `R13-02`: giải mã PNG, chụp CDP, fail-closed & dynamic status |
| `work/phase7/lifecycle/browser-worker.mjs` | `9F7656B0CED92593ECD50D871B71B4E6318B6DC933361A985D3135B762DFDD02` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/child-outcome.mjs` | `E6B21CE26755AEAF781194C3A7B45995EC2BD872C6603A614F7EAD5BEDB9D0B2` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/DESIGN.md` | `32D49DEBB0C12BF595F36AD2FD242093D0070629188A955BBAE744FDACA604C9` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/fixtures/anti-flash-visual-worker.mjs` | `DF19F42BC1493A7A80810FF16B9911446390477A521CFC414CC2CAD12BABC3AA` | Mới (`R13-02`): worker Chromium thật cho Control + Neg A + Neg B |
| `work/phase7/lifecycle/fixtures/fake-server.mjs` | `F5C8B3484C30084102AD4685FBDE9B04C690076E4C002B32F452A7AB1F34D167` | Giữ nguyên Startup Gate Rev 13 |
| `work/phase7/lifecycle/fixtures/fault-worker.mjs` | `66F0D4F1D8E41CFBC6383648BBA89CD9621F1E4B09A5425F8CD7AA230985E23D` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/fixtures/protocol-worker.mjs` | `3FF517E3B1B12E21E7AACE2A1DD4ACADE030E6DA494AB1D6178C122746B1AFF3` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/fixtures/standin.mjs` | `2B82E9B5BE369BD683A71E5F851F364EFABD29CE1FCB17B034AE5DBACB68023C` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/fixtures/telemetry-probe.mjs` | `C61E8851FD0A217D2D6ABDD46E6A0C90BE231F04CED66A06A93B9160B53FF8A5` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/harness-core.mjs` | `BCC8FAEF96F15F039306A8D16C32029D7E9DF2391BE346010BBEE6087308DBEC` | Cập nhật `revision: 14`; giữ nguyên Startup Gate |
| `work/phase7/lifecycle/isolation-telemetry.mjs` | `6628E8A95A3E518CB328707B8525078A64A2875B2D28639A807E22AEE9C2641F` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/isolation.mjs` | `FF3A115E1EBB243B7916586441887D9BF517FFC193FEFB3E5E052028503D9023` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/lifecycle-config.mjs` | `DE77A6EA73A131BE8650D1B4AE59749B5F31B17F4ECDEF42B9C5622D223DF4D5` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/next-server-entry.mjs` | `F623F2A1BBD66AA41CD8B0362134BD70666EB0027CFD028E97117D301B00B02C` | Giữ nguyên Startup Gate Rev 13 |
| `work/phase7/lifecycle/owned-child.mjs` | `D504A65A4A05C6E5B75EAB86110407BA13AD4FDDA89734494D72326443AD41AB` | Giữ nguyên Startup Gate Rev 13 |
| `work/phase7/lifecycle/package02a-suite.mjs` | `9FDAE9A7E44F309805F7C8EB88FA5D7D9E4ABE9514D7206CA6366E3B0BE6EEE7` | Sửa `R13-02`: đo rendered frames + 4 Negative Controls + dynamic summary |
| `work/phase7/lifecycle/process-tree.mjs` | `CF6ED7258D0DD7B8212129DA066D3C567C4B8E90C4570E565F647B7FE05002E4` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/tests/anti-flash-visual.test.mjs` | `93179BBE2F337C031667843F14A4F0E836CF7F5788AEDE60B7F59D393121AAC8` | Mới (`R13-02`): test Chromium thật cho Control A & Control B |
| `work/phase7/lifecycle/tests/anti-flash.test.mjs` | `7FDF08C8F3C799E9D8F89EE0CEAC983C7727D20316A9E6D1C6C11506387ABA94` | Mở rộng lên 14 unit tests (PNG codec, coverage, missing tokens, dynamic summary) |
| `work/phase7/lifecycle/tests/child-outcome.test.mjs` | `8E170B3AC13AA30F0A9E6E8A30EBD04AE7B9FFA59B4C19635D564809BBCAB3B0` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/tests/cleanup-identity.test.mjs` | `8CA1AFB8C8747EEFFFEFFF3873B75713E6F32D2063546252DD59F1A54C9A2ABF` | Sửa `R13-01`: bổ sung 5 tests bao phủ 6 kịch bản pipeline |
| `work/phase7/lifecycle/tests/helpers.mjs` | `E3D829CA9240035E128C0D8FE901FE93E50334339A01F1F6133797E229D8AEC7` | Sửa `R13-01`: tách `evaluateScenarioLiveness` & `registerScenarioCleanup` |
| `work/phase7/lifecycle/tests/identity-cleanup.mjs` | `D4FEBDFA6977A120AC4EBB5C5762F134AB6BA200FB253E2703A5BEFF8942D93C` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/tests/isolation-telemetry.test.mjs` | `566B555C5A359D79AF850BB00B546F0D87FDAA8E1A068D0165AD501DA78A2B10` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/tests/lifecycle-aggregate.test.mjs` | `1A4116D16E78DBFAA86B635EC2BD2DEA77F1051E606B8513FC7351F40BAAF59D` | Sửa `R13-01`: dùng `registerScenarioCleanup` + assert `unattributedAlive === []` |
| `work/phase7/lifecycle/tests/lifecycle-faults.test.mjs` | `72648305BD79FA36006901DD4784100B771A7C5BA19257B5092AFAD3D5519D9A` | Sửa `R13-01`: xóa bỏ `unattributedAlive -> ownRecorded`, fail-closed |
| `work/phase7/lifecycle/tests/ownership-unit.test.mjs` | `53358FC55F692E00BF1BDE7D36255762687C609DAB4DC7576962D559AE2A60D3` | Giữ nguyên từ Rev 13 |
| `work/phase7/lifecycle/vitest.config.mts` | `ADE67C279823AE9F628FF606A4925989BC5F0E7E935382EFB457EB3164664A02` | Giữ nguyên từ Rev 13 |
| `src/components/theme-provider.tsx` | `9184EE5FD98F70DAC93963103E2637434722818F3AC730D588ADCDEBBB1318AA` | Không sửa đổi (đã đạt) |
| `src/components/theme-script.ts` | `6AE9D6E28DE89596D12BF6603EE0BF3E09845D4E895B2081BE4D7F5746A9CBE4` | Không sửa đổi (đã đạt) |
| `src/components/theme-provider.test.tsx` | `C9AB694E0710FBB13D83D641BC4B942B26CCB066CD37F811FF35390BE5A99B8D` | Không sửa đổi (đã đạt) |
| `src/components/brand/vab-logo.test.tsx` | `4660E049B271F8B546AB2C77CD023FE41E4C98564BEC31552EF60EF295FB5E93` | Không sửa đổi (đã đạt) |

### 6.3. Bằng Chứng Trọng Tâm & Chỉ Mục `SHA256SUMS.json` (206 Tệp)

| Đường Dẫn Tệp | SHA256 Hash | Ý Nghĩa |
|:---|:---|:---|
| `docs/reviews/evidence/phase7-package02a-rev14/SHA256SUMS.json` | `64DE1F5F5EBB3B6A309DBB9946B19D8410C59182535EC3040A4D7A5EEA87B0B7` | Chỉ mục băm toàn bộ 206 tệp bằng chứng trong `rev14` |
| `docs/reviews/evidence/phase7-package02a-rev14/harness-cli/manifest.json` | `A65C58EAC1E8C8753AD59501FDE7C8C001E244DF0A5944E89E42F1F13E7D8C32` | Manifest CLI đạt `8/8 PASS` (`exit 0`, `61,056 ms`) |
| `docs/reviews/evidence/phase7-package02a-rev14/harness-cli/anti-flash-summary.json` | `ACA4CC6FD6E29445FEACB2B6760D3DBE8CFF8D3453BE2B0BAA6DAA7197CC3A9B` | Chuỗi rendered PNG frames + DOM `rAF` + 4 Negative Controls |
| `docs/reviews/evidence/phase7-package02a-rev14/harness-cli/filmstrip/neg-control-flash-detected.png` | `9290A69E414529192A0B897B265482E39BCF2000DC98C616E37FA68472FA144F` | Ảnh chụp thật khoảnh khắc flash `light` của Negative Control A |
| `docs/reviews/evidence/phase7-package02a-rev14/harness-cli/filmstrip/neg-control-b-after-raf-flash-detected.png` | `9290A69E414529192A0B897B265482E39BCF2000DC98C616E37FA68472FA144F` | Ảnh chụp thật khoảnh khắc flash `light` sau callback `rAF` (Negative Control B) |
| `docs/reviews/evidence/phase7-package02a-rev14/harness-cli/filmstrip/neg-control-b-restored-dark.png` | `D58A5147F0D7125D24AC757FB71D17142BC691549E51BD6CCDB41BEE58EF6F5D` | Ảnh khôi phục `dark` sau hydration của Negative Control B |
| `docs/reviews/evidence/phase7-package02a-rev14/harness-cli-initial-css-delay-fail/manifest.json` | `61431330F1D9938D6F1C2F766BCF54E989DB7E46B4F356213DD86EF23799B0F3` | Lượt CLI đầu tiên (`7/8 PASS`, `exit 1`) được bảo toàn nguyên trạng |
| `docs/reviews/evidence/phase7-package02a-rev14/post-run-process-audit.json` | `7A85B026EFE079A3AA87F0D1E265CACA8D401505E1F372042EA2F98BB7E85421` | Hậu kiểm `Win32_Process`: `matchingProcesses: []` (0 tiến trình rò rỉ) |

---

## 7. Kết Luận Bàn Giao

Revision 14 đã xử lý đầy đủ và đúng trọng tâm hai findings `P7-2A-R13-01` và `P7-2A-R13-02` của Codex Review 13 mà không làm suy giảm Startup Gate, kiến trúc owned browser worker, identity guard, hay tính cô lập môi trường. Toàn bộ mã nguồn và bằng chứng dừng nghiêm ngặt tại ranh giới Gói 2A để bàn giao cho Codex Review 14.
