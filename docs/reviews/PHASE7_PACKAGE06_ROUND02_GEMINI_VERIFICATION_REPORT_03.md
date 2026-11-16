# Báo cáo Kiểm chứng Gói 6 — Lượt 2 / Fix02: Hoàn thiện Console-Error Guard & Bàn giao Toàn vẹn (Report 03)

> **Bối cảnh & Trạng thái Checkpoint:**
> - Căn cứ kết luận từ [PHASE7_PACKAGE06_ROUND02_CODEX_VERDICT_02.md](file:///D:/VAB%20AI/docs/reviews/PHASE7_PACKAGE06_ROUND02_CODEX_VERDICT_02.md):
>   - **R2-02 (Delegation Keyboard Lifecycle & Teardown)**: **CLOSED**.
>   - **R2-03 (Reduced Motion Protocol & Settings-Drawer Settlement)**: **CLOSED**.
>   - **R2-01 (Knowledge Lifecycle & Request/Runtime Guards)**: Các phần request ledger, HTTP 500 allowlist, và window runtime error guard đã được nghiệm thu; chỉ còn **console-error guard** cần hoàn thiện trên cả 3 bộ kiểm chứng.
> - Lượt 1 (P6-01, P6-02, P6-03, P6-04) và các gói tiền nhiệm (Gói 5 / P5-01/02/03, Visual Fix07 / R07-01/R07-02, F06) giữ nguyên trạng thái **CLOSED**.
> - **Bảo toàn mã nguồn sản phẩm:** Toàn bộ 252 tập tin trong thư mục `src/` được bảo toàn nguyên vẹn 100% SHA-256 đối chiếu trực tiếp với `snapshot-before.json` của reviewer (0 file bị sửa, 0 file thêm mới, 0 file bị xóa).
> - **Phạm vi UI/No-DB:** Tuyệt đối không khởi chạy PostgreSQL (5432/15432), không truy cập live session server, không gọi live cloud/LLM.

---

## 1. Tóm tắt Kết quả Thực thi Fix02 (Clean Controls & Negative Witnesses)

Tại Fix02, toàn bộ 3 bộ kiểm chứng đều được trang bị bộ thu thập lỗi console (`consoleErrors`), kiểm tra khẳng định độc lập, đưa vào kết quả có cấu trúc và bắt buộc thoát mã lỗi thực tế (`exit 1`) khi có lỗi console phát sinh.

| Nhóm kiểm chứng | Script & Cờ thực thi | Checks | Trạng thái | Exit code | Artifacts & Exit Log |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **R2-01: Knowledge Control** | `verify-knowledge-gap-states.mjs` (Control) | 21/21 | **PASS** | `0` | [`knowledge-gap.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/knowledge-gap.exit.json) |
| **R2-01: Console Error Witness** | `verify-knowledge-gap-states.mjs --inject-console-error` | 20/21 | **FAIL** | `1` | [`knowledge-console-error.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/knowledge-console-error.exit.json) |
| **R2-01: Unexpected Fetch Witness** | `verify-knowledge-gap-states.mjs --inject-unexpected-fetch` | 19/21 | **FAIL** | `1` | [`knowledge-unexpected-fetch.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/knowledge-unexpected-fetch.exit.json) |
| **R2-01: Runtime Error Witness** | `verify-knowledge-gap-states.mjs --inject-runtime-error` | 19/21 | **FAIL** | `1` | [`knowledge-runtime-error.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/knowledge-runtime-error.exit.json) |
| **R2-02: Delegation Control** | `verify-delegation-keyboard-lifecycle.mjs` (Control) | 15/15 | **PASS** | `0` | [`delegation-lifecycle.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/delegation-lifecycle.exit.json) |
| **R2-02: Console Error Witness** | `verify-delegation-keyboard-lifecycle.mjs --inject-console-error` | 14/15 | **FAIL** | `1` | [`delegation-console-error.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/delegation-console-error.exit.json) |
| **R2-02: Omitted Teardown Witness** | `verify-delegation-keyboard-lifecycle.mjs --inject-omitted-teardown` | 13/15 | **FAIL** | `1` | [`delegation-omitted-teardown.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/delegation-omitted-teardown.exit.json) |
| **R2-03: Motion Protocol Control** | `verify-reduced-motion-protocol.mjs` (Control) | 20/20 | **PASS** | `0` | [`reduced-motion.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/reduced-motion.exit.json) |
| **R2-03: Console Error Witness** | `verify-reduced-motion-protocol.mjs --inject-console-error` | 19/20 | **FAIL** | `1` | [`motion-console-error.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/motion-console-error.exit.json) |
| **Preservation Audit** | `preservation-audit.mjs` (252 source & exact mirror compare) | — | **PASS** | `0` | [`preservation.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/preservation.exit.json) |

**Tổng cộng Control Checks:** **56/56 checks đạt PASS (100%)**, exit code `0`.  
**Tổng cộng Negative Witnesses:** **6/6 ca bắt lỗi chính xác và thoát nonzero (exit code 1)**.

---

## 2. Chi tiết Kỹ thuật Khắc phục Console-Error Guard

### 2.1. Thiết kế Bộ Thu Thập và Khẳng định Console Error Đồng Nhất
Trên cả 3 runner:
[`verify-knowledge-gap-states.mjs`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/verify-knowledge-gap-states.mjs),  
[`verify-delegation-keyboard-lifecycle.mjs`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/verify-delegation-keyboard-lifecycle.mjs),  
[`verify-reduced-motion-protocol.mjs`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/verify-reduced-motion-protocol.mjs):

1. **Serialization an toàn tuyệt đối:**
   Hàm `serializeConsoleArg` xử lý an toàn các đối tượng `Error` (giữ nguyên tên, thông điệp và stack trace), các đối tượng JSON lồng nhau và các kiểu dữ liệu nguyên thủy; bọc trong khối `try/catch` để ngăn việc collector tự ném lỗi làm mất witness.
2. **Khẳng định độc lập:**
   Bổ sung check khẳng định chuyên biệt:
   `checks.push({ name: 'Harness console guard: no console.error calls recorded during execution', pass: consoleErrors.length === 0 });`
3. **Tham gia Aggregate & Quyết định Exit Code thực tế:**
   Nếu `consoleErrors.length > 0`, biến cờ `allPassed` bị gán `false`, thông báo lỗi `[FAIL] Console Errors Detected: N` được ghi ra stdout, và mã thoát của tiến trình `process.exitCode` bắt buộc chuyển thành `1`.
4. **Lưu trữ vào Results JSON:**
   Mảng `consoleErrors` được ghi đầy đủ vào tệp JSON kết quả (`*-results.json`) để phục vụ đối soát tự động.
5. **Dọn dẹp an toàn trong `finally`:**
   Hàm gốc `origConsoleError` được khôi phục tại khối `finally`, đảm bảo không gây ô nhiễm môi trường Node.js.

### 2.2. Kiểm chứng Negative Witnesses Thực tế
- Khi chạy với `--inject-console-error`:
  - Lệnh `console.error('REVIEWER_CONSOLE_ERROR_WITNESS')` được kích hoạt khi collectors đang hoạt động.
  - Cả 3 suite đều ghi nhận witness vào `consoleErrors`, assertion `Harness console guard...` thất bại, aggregate `allPassed` chuyển thành `false`, và runner thoát với mã **`1`**:
    - Knowledge: [`knowledge-console-error.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/knowledge-console-error.exit.json) (status: 1)
    - Delegation: [`delegation-console-error.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/delegation-console-error.exit.json) (status: 1)
    - Motion: [`motion-console-error.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/motion-console-error.exit.json) (status: 1)
- Khi chạy Clean Control (không có cờ injection):
  - Toàn bộ flow Knowledge (kể cả phản hồi synthetic HTTP 500), Delegation keyboard lifecycle, và Motion hook/host settlement đều **hoàn toàn không gọi `console.error`**.
  - `consoleErrors` rỗng (`[]`), check console guard đạt **PASS**, và toàn bộ 3 runner thoát sạch sẽ với mã **`0`**.

---

## 3. Danh mục Artifacts & Bằng chứng Lineage

Tất cả các tập tin thực thi, kết quả kiểm tra có cấu trúc, exit status, stdout và stderr logs được lưu trữ đầy đủ và đồng bộ đối xứng giữa hai thư mục:
- Thư mục làm việc: [`work/phase7/package06-round02-gemini-fix02/`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/)
- Thư mục bằng chứng đối xứng: [`docs/reviews/evidence/phase7-package06-round02-verification03/`](file:///D:/VAB%20AI/docs/reviews/evidence/phase7-package06-round02-verification03/)

```
work/phase7/package06-round02-gemini-fix02/
├── safe-run.mjs
├── verify-knowledge-gap-states.mjs
├── knowledge-gap.exit.json                     (status: 0, PASS)
├── knowledge-gap.stdout.log
├── knowledge-gap.stderr.log
├── knowledge-gap-results.json
├── knowledge-console-error.exit.json           (status: 1, FAIL witness)
├── knowledge-console-error.stdout.log
├── knowledge-console-error.stderr.log
├── knowledge-console-error-results.json
├── knowledge-unexpected-fetch.exit.json        (status: 1, FAIL witness)
├── knowledge-unexpected-fetch.stdout.log
├── knowledge-unexpected-fetch.stderr.log
├── knowledge-unexpected-fetch-results.json
├── knowledge-runtime-error.exit.json           (status: 1, FAIL witness)
├── knowledge-runtime-error.stdout.log
├── knowledge-runtime-error.stderr.log
├── knowledge-runtime-error-results.json
├── verify-delegation-keyboard-lifecycle.mjs
├── delegation-lifecycle.exit.json              (status: 0, PASS)
├── delegation-lifecycle.stdout.log
├── delegation-lifecycle.stderr.log
├── delegation-lifecycle-results.json
├── delegation-console-error.exit.json          (status: 1, FAIL witness)
├── delegation-console-error.stdout.log
├── delegation-console-error.stderr.log
├── delegation-console-error-results.json
├── delegation-omitted-teardown.exit.json       (status: 1, FAIL witness)
├── delegation-omitted-teardown.stdout.log
├── delegation-omitted-teardown.stderr.log
├── delegation-omitted-teardown-results.json
├── verify-reduced-motion-protocol.mjs
├── reduced-motion.exit.json                    (status: 0, PASS)
├── reduced-motion.stdout.log
├── reduced-motion.stderr.log
├── reduced-motion-protocol-results.json
├── motion-console-error.exit.json              (status: 1, FAIL witness)
├── motion-console-error.stdout.log
├── motion-console-error.stderr.log
├── motion-console-error-results.json
├── round02-fix02-coverage-manifest.json
├── preservation-audit.mjs
├── preservation.exit.json                      (status: 0, PASS)
├── preservation.stdout.log
├── preservation.stderr.log
├── round02-fix02-preservation-audit.json
└── screenshots/
    └── settings-drawer-reduced-motion-illustration.png
```

---

## 4. Báo cáo Bảo toàn Toàn vẹn Mã Nguồn (`src/`)

Script kiểm tra bảo toàn độc lập [`preservation-audit.mjs`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix02/preservation-audit.mjs) đã nạp toàn bộ danh mục SHA-256 từ `work/phase7/package06-round02-codex-review02/snapshot-before.json` và so sánh từng file:

- **Tổng số tập tin trong `src/`:** Đúng **252** files.
- **Số tập tin bị thiếu (Missing):** **0**
- **Số tập tin thêm mới (Extra):** **0**
- **Số tập tin sai lệch băm (Mismatched SHA-256):** **0**
- **Trạng thái đối soát:** `FULL_SOURCE_PRESERVED_EXACT` (khớp 100% từng byte).
- **Trạng thái đồng bộ thư mục Mirror:** Đúng **47/47 files** trong `workDir` đồng nhất tuyệt đối về cấu trúc relative path và mã băm SHA-256 với `mirrorDir`.
- **Kiểm tra TypeScript:** `npx tsc --noEmit --incremental false` hoàn tất sạch sẽ với 0 lỗi.

---

## 5. Danh mục Gaps Được Khai Báo Minh Bạch (NOT RUN)

Tuân thủ nguyên tắc trung thực kỹ thuật, các hạng mục sau được bảo lưu trạng thái **NOT RUN**:

1. **PostgreSQL Database Engine & Live Migrations (`NOT RUN`):**
   - Không chạy database engine trên cổng 5432/15432 trong môi trường UI tĩnh cô lập.
2. **Live Application Authentication & Session Server (`NOT RUN`):**
   - Dữ liệu người dùng và phiên đăng nhập được cung cấp qua synthetic mock tại ranh giới component; không kết nối live session server.
3. **Live External LLM & Vector Embeddings API (`NOT RUN`):**
   - Ngoài phạm vi client cô lập.
4. **Browser Consumer Animation & Layout Interpolation (`NOT RUN`):**
   - Hành vi chuyển động của consumer được đo lường tại cấp độ giao thức/settlement DOM trong JSDOM; việc bundle mã nguồn đầy đủ lên trình duyệt để đo CSS interpolation / frame rate thực tế chưa được thực thi và không thuộc phạm vi gói này.

---

## 6. Kết luận

Gói 6 Lượt 2 / Fix02 đã hoàn tất toàn diện:
- Finding R2-01 console-error guard đã được giải quyết trọn vẹn trên cả 3 suite kiểm chứng (Control PASS / exit 0, Negative witness FAIL / actual exit 1).
- R2-02 và R2-03 tiếp tục giữ vững trạng thái CLOSED đã được reviewer nghiệm thu.
- Mã nguồn sản phẩm `src/` được bảo toàn nguyên vẹn 100% byte-for-byte.
- Toàn bộ 47 artifacts, exit logs, và bằng chứng đối xứng đã sẵn sàng để Codex thực hiện review đóng lượt 2.
