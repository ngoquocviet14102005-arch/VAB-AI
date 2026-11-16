# Gemini Implementation Report 05 — Gói 4 / Gemini Fix04

- **Task ID**: `VAB-AI-P7-PACKAGE04-GEMINI-FIX04`
- **Thời gian**: 05/11/2026, Asia/Saigon
- **Workspace**: `D:\VAB AI`
- **Mục tiêu**: Khắc phục triệt để khiếm khuyết còn lại của **F06 (Manifest Telemetry Strict Validation & CLI Exit Code Contract)** theo [`PHASE7_PACKAGE04_CODEX_VERDICT_04.md`](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE04_CODEX_VERDICT_04.md).
- **Ràng buộc**: Giữ nguyên toàn bộ mã nguồn UI/source `src/**`; không mở Gói 5–6; không kết nối cơ sở dữ liệu thật (5432 / 15432); duy trì `gateEligible = false`; bảo toàn cây Git dirty.

---

## 1. Phân tích Nguyên nhân & Điểm cải tiến tại Fix04

Ở Fix03, adapter đã truyền thành công lỗi runtime và failure kiểm thử ra `process.exitCode = finalExitCode`. Tuy nhiên, như Reviewer 04 đã chỉ ra trong 3 counterexamples (`partial-error-counters`, `partial-lifecycle-errors`, `null-error-counters`), adapter cũ sử dụng:
```js
if ((m.cspViolationCount || 0) > 0) ...
if ((m.pageErrorsCount || 0) > 0) ...
if ((m.consoleErrorsCount || 0) > 0) ...
if ((m.lifecycleErrors || []).length > 0) ...
```
Các toán tử `|| 0`, `?? 0` và `|| []` đã vô tình xóa nhòa ranh giới giữa **telemetry bị thiếu/null/malformed** và **telemetry thực sự sạch (bằng 0 hoặc mảng rỗng)**. Do đó, manifest không hoàn chỉnh vẫn trả về `finalVerdict = "PASS"` và `finalExitCode = 0`.

### Giải pháp kỹ thuật tại Fix04 ([`work/phase7/package04-gemini-fix04/run-browser.mjs`](file:///d:/VAB%20AI/work/phase7/package04-gemini-fix04/run-browser.mjs)):

1. **Kiểm tra Cấu trúc Manifest & Tests**:
   - `manifest` bắt buộc là một object hợp lệ khác null (`typeof manifestRaw === "object" && manifestRaw !== null && !Array.isArray(manifestRaw)`). Nếu vi phạm, ghi nhận `missing_manifest` và `validationErrors`.
   - `manifest.tests` bắt buộc là Array (`Array.isArray(m.tests)`). Mỗi phần tử phải là object chứa `id` (string) và `status` (string). Kiểm tra đầy đủ expected identities (missing, extra, duplicate) và trạng thái từng test mà không gây crash runtime trước khi xuất diagnostic summary.
2. **Kiểm tra Chặt chẽ Telemetry Counters (`cspViolationCount`, `pageErrorsCount`, `consoleErrorsCount`)**:
   - Bắt buộc tồn tại trong manifest (kiểm tra `propName in m`).
   - Bắt buộc khác `null` và `undefined`.
   - Bắt buộc là số nguyên an toàn, không âm (`typeof val === "number" && Number.isSafeInteger(val) && val >= 0`).
   - PASS chỉ khi cả 3 giá trị đều bằng `0`. Mọi trường hợp thiếu, null, chuỗi, NaN, Infinity, số âm, số thập phân, boolean hay object đều được phân loại là lỗi schema/validation và kích hoạt FAIL (`finalExitCode = 1`). Tuyệt đối không fallback ngầm định thành 0.
3. **Kiểm tra Chặt chẽ Telemetry `lifecycleErrors`**:
   - Bắt buộc tồn tại trong manifest và phải là mảng (`Array.isArray(m.lifecycleErrors)`).
   - PASS chỉ khi mảng rỗng (`val.length === 0`).
   - Missing, null hoặc giá trị khác array (chuỗi, object, số) đều kích hoạt FAIL và ghi nhận lỗi schema/validation. Tuyệt đối không fallback ngầm định thành `[]`.
4. **Bảo tồn Dữ liệu Diagnostic trong Summary**:
   - Trường `validationErrors` được bổ sung trong `browser-summary.json` để liệt kê chi tiết mọi vi phạm hợp đồng schema.
   - Khi counter bị thiếu hoặc null, summary không công bố số `0` giả mạo mà ghi nhận `null`, phân biệt rõ ràng giữa "không có số liệu" và "số liệu đo được bằng 0".
5. **Đảm bảo Tính Toàn vẹn của Exit Code Contract**:
   - `process.exitCode = finalExitCode` được gán ở cuối adapter sau khi hoàn tất toàn bộ cleanup và ghi file summary, không gọi `process.exit()` sớm làm gián đoạn I/O, không nuốt ngoại lệ.

---

## 2. Kết quả Negative Contract Subprocess Suite (46 Scenarios)

Chúng tôi đã thiết lập bộ kiểm thử độc lập [`work/phase7/package04-gemini-fix04/check-runner-contract.mjs`](file:///d:/VAB%20AI/work/phase7/package04-gemini-fix04/check-runner-contract.mjs) sử dụng child process thực thụ (`spawnSync`) và dependency doubles tường minh qua [`adapter-child.mjs`](file:///d:/VAB%20AI/work/phase7/package04-gemini-fix04/adapter-child.mjs) (không can thiệp monkeypatch toàn cục).

Tổng cộng **46 kịch bản** đã được kiểm tra:
- **1 kịch bản PASS chuẩn**: actual Node exit = `0`, finalVerdict = `"PASS"`, failureReasons = `[]`.
- **45 kịch bản FAIL**: actual Node exit = `1`, finalVerdict = `"FAIL"`, failureReasons ghi nhận rõ ràng nguyên nhân.
- **Tỉ lệ đạt**: **46/46 PASS (100%)**, 0 false-PASS, 0 false-FAIL.

Báo cáo chi tiết được lưu tại [`docs/reviews/evidence/phase7-package04-gemini-fix04/adapter-contract.json`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package04-gemini-fix04/adapter-contract.json) kèm stdout/stderr logs cho từng kịch bản.

### Đối chiếu 3 Counterexamples từ Reviewer 04:

| Kịch bản | Expected Exit | Actual Exit | Final Verdict | Failure Reasons Ghi nhận | Kết luận |
| :--- | :---: | :---: | :---: | :--- | :---: |
| `partial-error-counters` | 1 | 1 | FAIL | `missing_cspViolationCount`, `missing_pageErrorsCount`, `missing_consoleErrorsCount` | **PASS (Đã đóng)** |
| `partial-lifecycle-errors` | 1 | 1 | FAIL | `missing_lifecycle_errors` | **PASS (Đã đóng)** |
| `null-error-counters` | 1 | 1 | FAIL | `missing_cspViolationCount: field is null`, `missing_pageErrorsCount: field is null`, `missing_consoleErrorsCount: field is null` | **PASS (Đã đóng)** |

### Các nhóm kịch bản bổ sung đã kiểm chứng:
- **Thiếu từng counter riêng lẻ**: `missing-csp-counter`, `missing-page-counter`, `missing-console-counter` $\rightarrow$ Actual exit `1`.
- **Null từng counter riêng lẻ**: `null-csp-counter`, `null-page-counter`, `null-console-counter` $\rightarrow$ Actual exit `1`.
- **Domain & Type không hợp lệ cho counter**:
  - Số âm: `negative-csp-counter` (-1) $\rightarrow$ Actual exit `1`.
  - Số thập phân: `fraction-csp-counter` (1.5) $\rightarrow$ Actual exit `1`.
  - Giá trị đặc biệt: `nan-csp-counter` (NaN), `infinity-csp-counter` (Infinity) $\rightarrow$ Actual exit `1`.
  - Kiểu sai: `string-csp-counter` ("0"), `boolean-csp-counter` (false), `object-csp-counter` ({}) $\rightarrow$ Actual exit `1`.
- **Kiểu sai & Null cho `lifecycleErrors`**:
  - `null-lifecycle-errors` $\rightarrow$ Actual exit `1`.
  - `string-lifecycle-errors`, `number-lifecycle-errors`, `object-lifecycle-errors` $\rightarrow$ Actual exit `1`.
- **Cấu trúc Manifest & Tests dị dạng**:
  - `manifest-not-object`, `manifest-array`, `tests-not-array`, `tests-null`, `tests-malformed-item` $\rightarrow$ Actual exit `1`.
- **Các kịch bản từ Reviewer 04**:
  - `core-verdict-fail`, `core-exit-fail`, `test-fail`, `missing-identity`, `extra-identity`, `duplicate-identity`, `audit-fail`, `audit-exception`, `harness-exception`, `csp-fail`, `page-fail`, `console-fail`, `lifecycle-fail`, `teardown-fail`, `child-fail`, `isolation-fail`, `port-fail`, `missing-manifest` $\rightarrow$ Tất cả đều trả actual exit `1`.

---

## 3. Kết quả Lượt chạy Thực tế Positive Browser CLI

Chúng tôi đã thực thi một lượt chạy trình duyệt thực tế đầy đủ trong môi trường cô lập No-DB trên cổng `13023`:
- **Lệnh chạy**: `node work/phase7/package04-gemini-fix04/run-browser.mjs`
- **Port**: `13023` (xác nhận port free trước và sau lượt chạy)
- **Thời gian chạy**: 38.3s
- **Số lượng tests**: **11/11 PASS** (100% expected identities khớp chính xác, 0 missing, 0 extra, 0 duplicate)
- **Telemetry đo đạc**:
  - `cspViolationCount`: `0`
  - `pageErrorsCount`: `0`
  - `consoleErrorsCount`: `0`
  - `lifecycleErrors`: `[]`
- **Teardown & Audit Tiến trình**:
  - `teardownSuccess`: `true`
  - `childRunClean`: `true`
  - `allPortsFree`: `true` (port 13023 đã giải phóng hoàn toàn)
  - `processesAudited`: Cả 2 tiến trình (`server` PID 18276 và `browser-worker` PID 24368) đều đạt trạng thái `CONFIRMED_TERMINATED`.
  - `leakedProcessesCount`: `0`
  - `audit.clean`: `true`
- **Mã thoát thực tế của hệ điều hành**: **`0`** (`finalVerdict = "PASS"`, `finalExitCode = 0`, `failureReasons = []`, `validationErrors = []`).

Hồ sơ chi tiết được ghi nhận tại:
- [`browser-summary.json`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package04-gemini-fix04/browser-summary.json)
- [`package04-metrics.json`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package04-gemini-fix04/package04-metrics.json)
- Thư mục run: `docs/reviews/evidence/phase7-package04-gemini-fix04/browser-runs/phase7-package04-fix04-2026-11-05T08-21-14-191Z/`

---

## 4. Bảo toàn Mã nguồn & Kế thừa Kiểm thử

Chúng tôi chạy xác thực băm [`work/phase7/package04-gemini-fix04/verify-source-hashes.mjs`](file:///d:/VAB%20AI/work/phase7/package04-gemini-fix04/verify-source-hashes.mjs):
- **33/33 file theo dõi**: Khớp 100% hash so với bản chuẩn Fix02/Reviewer03 (**0 mutations**).
- **250/250 file `src/**`**: Hoàn toàn nguyên vẹn, không có bất kỳ thay đổi nào.
- **Giá trị kế thừa**:
  - 4/4 lifecycle regression tests đạt.
  - 99/99 component unit tests đạt.
  - Lint & Typecheck đạt với exit code 0.
  - 11/11 browser scenarios đã được Reviewer 03 nghiệm thu đạt tiếp tục giữ nguyên hiệu lực.

---

## 5. Đính chính Metadata & Mapping Findings

Theo chỉ dẫn tại [`PHASE7_PACKAGE04_CODEX_VERDICT_04.md`](file:///d:/VAB%20AI/docs/reviews/PHASE7_PACKAGE04_CODEX_VERDICT_04.md), chúng tôi chuẩn hóa lại danh mục mapping finding cho Gói 4 như sau:

- **F01**: Source Viewer & Document Metadata (kết xuất metadata chuẩn, hiển thị nguồn đầy đủ, không cắt xén).
- **F02**: Lifecycle Teardown & Process Isolation (harness cách ly cổng, dọn dẹp tiến trình con không rò rỉ, CSP strict).
- **F03**: Interactive States: Hover & Press Motion (chuyển động card, `hoverY = -3px`, `activeY = 0px` trên Action Cards).
- **F04**: Drawer Tabs Keyboard Navigation & Semantics (Tabs pattern theo chuẩn WAI-ARIA, phím mũi tên Left/Right điều hướng roving tabindex, panel labelling).
- **F05**: Contrast Compliance (Độ tương phản văn bản đạt chuẩn WCAG AA 4.5:1 ở cả Light và Dark mode).
- **F06**: CLI Exit Code Contract & Manifest Telemetry Validation (Adapter phản ánh trung thực mã thoát OS, kiểm duyệt chặt chẽ tính hiện diện và miền giá trị của telemetry trước khi PASS).
- **F07**: Typography & Responsive Viewports (Khai báo font Inter, độ chính xác đơn vị rem/px, tương thích đa viewport 320px – 1440px).

---

## 6. Hồ sơ Bằng chứng & SHA-256 Manifest

Toàn bộ 158 tệp bằng chứng trong thư mục [`docs/reviews/evidence/phase7-package04-gemini-fix04/`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package04-gemini-fix04/) đã được đánh chỉ mục và tính mã băm SHA-256 trong [`SHA256SUMS.json`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-package04-gemini-fix04/SHA256SUMS.json).

Các tệp chủ chốt:
1. `work/phase7/package04-gemini-fix04/run-browser.mjs`: Adapter chính Fix04.
2. `work/phase7/package04-gemini-fix04/adapter-child.mjs`: Harness double độc lập cho kiểm thử hợp đồng subprocess.
3. `work/phase7/package04-gemini-fix04/check-runner-contract.mjs`: Bộ runner 46 kịch bản contract test.
4. `docs/reviews/evidence/phase7-package04-gemini-fix04/adapter-contract.json`: Kết quả chi tiết 46 kịch bản subprocess (100% PASS).
5. `docs/reviews/evidence/phase7-package04-gemini-fix04/browser-summary.json`: Kết quả chi tiết lượt chạy thực tế positive CLI.
6. `docs/reviews/evidence/phase7-package04-gemini-fix04/package04-metrics.json`: Chỉ số tổng hợp của lượt chạy thực tế.
7. `docs/reviews/evidence/phase7-package04-gemini-fix04/SHA256SUMS.json`: Bảng băm toàn vẹn cho 158 tệp evidence.

---

## 7. Giới hạn & Trạng thái Dự án

- **Trạng thái Gói 4**: Toàn bộ yêu cầu F01–F07 đã được hiện thực và kiểm chứng hoàn tất.
- **Ràng buộc duy trì**:
  - `gateEligible = false`.
  - Gói 5–6, cơ sở dữ liệu thật (5432 / 15432) và Gate kiểm duyệt tích hợp **chưa được mở**.
  - Cây làm việc Git tiếp tục giữ trạng thái dirty phục vụ đối chiếu và kiểm tra độc lập từ Codex.

*Nhiệm vụ Fix04 hoàn tất. Sẵn sàng bàn giao cho Codex thực hiện lượt nghiệm thu Verdict 05.*
