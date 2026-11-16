# Báo cáo Kiểm chứng Gói 6 — Lượt 2 / Fix01: Hoàn thiện Harness, Request/Runtime Guard & Settlement (Report 02)

> **Bối cảnh & Trạng thái Checkpoint:**
> - Căn cứ kết luận từ [PHASE7_PACKAGE06_ROUND02_CODEX_VERDICT_01.md](file:///D:/VAB%20AI/docs/reviews/PHASE7_PACKAGE06_ROUND02_CODEX_VERDICT_01.md): Gói 6 Lượt 1 (P6-01, P6-02, P6-03, P6-04) đã đạt **PASS / CLOSED**. Các gói tiền nhiệm (Gói 5 / P5-01/02/03, Visual Fix07 / R07-01/R07-02, F06) giữ nguyên trạng thái **CLOSED**.
> - Lượt 2 / Fix01 giải quyết triệt để 3 finding **R2-01, R2-02, R2-03** về độ tin cậy của harness, guard giám sát request/runtime, kiểm chứng listener teardown thực tế, và xác minh settlement của consumer SettingsDrawer.
> - **Bảo toàn mã nguồn sản phẩm:** Toàn bộ 252 tập tin trong thư mục `src/` được bảo toàn nguyên vẹn 100% SHA-256 đối chiếu trực tiếp với `snapshot-before.json` của reviewer (0 file bị sửa, 0 file thêm mới, 0 file bị xóa).
> - **Phạm vi UI/No-DB:** Tuyệt đối không khởi chạy PostgreSQL (5432/15432), không truy cập live session server, không gọi live cloud/LLM.

---

## 1. Tóm tắt Kết quả Thực thi Fix01 (Clean Controls & Negative Witnesses)

Để chứng minh harness không rơi vào false-PASS, mỗi bộ kiểm chứng được chạy ở cả hai chế độ: **Clean Control** (đạt PASS / exit 0) và **Negative Witness Injections** (bắt buộc FAIL / exit 1 với witness rõ ràng):

| Nhóm kiểm chứng | Script & Chế độ thực thi | Checks | Kết quả | Exit code | Bằng chứng Exit & Log |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **R2-01: Knowledge Control** | `verify-knowledge-gap-states.mjs` (Control) | 20/20 | **PASS** | `0` | [`knowledge-gap.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/knowledge-gap.exit.json) |
| **R2-01: Unexpected Fetch Witness** | `verify-knowledge-gap-states.mjs --inject-unexpected-fetch` | 19/20 | **FAIL** | `1` | [`knowledge-unexpected-fetch.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/knowledge-unexpected-fetch.exit.json) |
| **R2-01: Runtime Error Witness** | `verify-knowledge-gap-states.mjs --inject-runtime-error` | 19/20 | **FAIL** | `1` | [`knowledge-runtime-error.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/knowledge-runtime-error.exit.json) |
| **R2-02: Delegation Control** | `verify-delegation-keyboard-lifecycle.mjs` (Control) | 14/14 | **PASS** | `0` | [`delegation-lifecycle.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/delegation-lifecycle.exit.json) |
| **R2-02: Omitted Teardown Witness** | `verify-delegation-keyboard-lifecycle.mjs --inject-omitted-teardown` | 12/14 | **FAIL** | `1` | [`delegation-omitted-teardown.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/delegation-omitted-teardown.exit.json) |
| **R2-03: Motion Protocol & Settle** | `verify-reduced-motion-protocol.mjs` (Control) | 19/19 | **PASS** | `0` | [`reduced-motion.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/reduced-motion.exit.json) |
| **Preservation Audit** | `preservation-audit.mjs` (252 files snapshot compare) | — | **PASS** | `0` | [`preservation.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/preservation.exit.json) |

---

## 2. Chi tiết Sửa đổi và Kiểm chứng Theo Từng Finding

### 2.1. R2-01: Input State Tracing, Request Ledger & Runtime Guard
- **Tập tin harness:** [`work/phase7/package06-round02-gemini-fix01/verify-knowledge-gap-states.mjs`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/verify-knowledge-gap-states.mjs)
- **Các điểm đã khắc phục triệt để:**
  1. **Bootstrap JSDOM & React đúng chuẩn:**
     - Thiết lập toàn bộ thuộc tính môi trường DOM trên `globalThis` trước khi nạp `react` và `@testing-library/react`.
     - Loại bỏ `initialItems` khỏi props khởi tạo của [`KnowledgeWorkspace`](file:///D:/VAB%20AI/src/components/knowledge-workspace.tsx). Nhờ đó, trường tìm kiếm khởi tạo với chuỗi rỗng `""`.
     - Thao tác `fireEvent.change` thực sự kích hoạt `onChange` và cập nhật state `query` của React.
  2. **Khẳng định Request Ledger & Query Parameters:**
     - Thay vì giả định, harness kiểm tra trực tiếp sổ cái yêu cầu (`requestLedger`):
       - Yêu cầu 1 (Busy test): `q` bằng chính xác `"Quy trình FDI"`, method `GET`, pathname `/api/knowledge/search`, thỏa mãn các tham số `mode=hybrid`, `page=1`, `pageSize=12`, `historical=false`.
       - Yêu cầu 2 (Error test): `q` bằng chính xác `"Chính sách rủi ro"`, method `GET`.
       - Yêu cầu 3 (No-results test): `q` bằng chính xác `"Từ khóa không tồn tại xyz123"`, method `GET`.
  3. **Phân biệt Lỗi Server Hợp lệ vs Harness Violation:**
     - Trong ca kiểm tra Error state, phản hồi synthetic HTTP 500 (`Internal Server Error`) là một phản hồi được allowlist có chủ đích trong ca test, hoàn toàn không bị coi là lỗi vi phạm harness.
     - Ngược lại, nếu có bất kỳ request nào nằm ngoài hợp đồng allowlist (ví dụ gọi tới `/api/reviewer-unexpected`), request đó được ghi ngay vào sổ nhật ký vi phạm `harnessViolations`.
  4. **Runtime Error Collectors & Teardown an toàn:**
     - Đăng ký bộ thu thập lỗi bất đồng bộ (`window.addEventListener('error')`, `process.on('unhandledRejection')`, `process.on('uncaughtException')`, và intercept `console.error`) trước khi render.
     - Toàn bộ collectors được dỡ bỏ và khôi phục môi trường an toàn trong khối `finally`. Tuyệt đối không dùng `process.exit(0)` để che giấu lỗi.
- **Chứng minh Negative Witnesses:**
  - Chạy với `--inject-unexpected-fetch`: Yêu cầu gửi tới `/api/reviewer-unexpected` bị ghi nhận vào `harnessViolations`; assertion `harnessViolations.length === 0` **FAIL**, runner thoát với mã **`1`** ([`knowledge-unexpected-fetch.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/knowledge-unexpected-fetch.exit.json)).
  - Chạy với `--inject-runtime-error`: Hàm `setTimeout` ném lỗi `REVIEWER_RUNTIME_WITNESS` trên `window`; collector bắt được lỗi; assertion `runtimeErrors.length === 0` **FAIL**, runner thoát với mã **`1`** ([`knowledge-runtime-error.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/knowledge-runtime-error.exit.json)).

---

### 2.2. R2-02: Kiểm chứng Listener Teardown Thực tế của Delegation Modal
- **Tập tin harness:** [`work/phase7/package06-round02-gemini-fix01/verify-delegation-keyboard-lifecycle.mjs`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/verify-delegation-keyboard-lifecycle.mjs)
- **Các điểm đã khắc phục triệt để:**
  1. **Bỏ assertion "không exception":**
     - Thay thế kiểm tra lỏng lẻo "không có exception khi dispatch phím" bằng cơ chế theo dõi định danh listener thực sự gắn trên `window`.
  2. **Theo dõi đăng ký listener chính xác:**
     - Instrument hóa `window.addEventListener` và `window.removeEventListener` để quản lý tập hợp `activeKeydownListeners`.
     - Khi modal mở ra, ghi nhận chính xác hàm handler `onKeyDown` mà effect của [`DelegationsView`](file:///D:/VAB%20AI/src/components/admin/delegations-view.tsx) vừa đăng ký.
  3. **Assertion Teardown Chặt chẽ:**
     - Khi modal đóng (qua Escape hoặc nút đóng), kiểm tra bắt buộc: hàm listener định danh của modal không còn nằm trong `activeKeydownListeners`, và tổng số listener keydown trên window quay về đúng mức cơ sở ban đầu trước khi mở modal.
     - Mở lại và đóng lại lần 2 tiếp tục xác nhận không để lại bất kỳ listener mồ côi nào.
  4. **Strict Tripwire:**
     - Thiết lập tripwire cấm gọi `fetch` trong suốt flow bàn phím của Delegation. Bất kỳ request nào cũng làm phát sinh violation ngay lập tức.
- **Chứng minh Negative Witness:**
  - Chạy với `--inject-omitted-teardown`: Mã nguồn trong VM loại bỏ lệnh `removeEventListener("keydown", onKeyDown)` (tương tự như reviewer witness). Khi modal đóng, listener vẫn còn tồn tại trong `activeKeydownListeners`; assertion teardown lập tức **FAIL**, runner thoát với mã **`1`** ([`delegation-omitted-teardown.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/delegation-omitted-teardown.exit.json)).

---

### 2.3. R2-03: Motion Protocol, Consumer Settlement & Xác định Đúng Phạm vi Browser
- **Tập tin harness:** [`work/phase7/package06-round02-gemini-fix01/verify-reduced-motion-protocol.mjs`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/verify-reduced-motion-protocol.mjs)
- **Các điểm đã khắc phục triệt để:**
  1. **Bảo tồn Hook Protocol & Quy tắc OR:**
     - Sử dụng hook thực [`useMotionPreference`](file:///D:/VAB%20AI/src/lib/use-reduced-motion.ts).
     - Kiểm chứng quy tắc OR cốt lõi: khi hệ điều hành yêu cầu reduced motion (`osReducedMotion === true`), tùy chọn cá nhân `userReducedMotion === false` **không thể ghi đè**; `isReducedMotion` luôn duy trì `true`.
     - Kiểm chứng fallback an toàn khi `localStorage` bị chặn / ném ngoại lệ quota: hook chuyển sang in-memory fallback mà không gây crash.
  2. **Kiểm chứng Settlement Thực tế với Test Host Component:**
     - Khắc phục hạn chế của lượt trước (khi props `open={true}` bị cố định làm drawer không thể unmount): tạo component `SettingsHost` quản lý state `open` và `triggerRef` thực.
     - **Mid-entrance cancellation:** Khi animation mở đang chạy (`anim.playState === 'running'`), nếu reduced motion được bật: `anim.cancel()` được gọi ngay lập tức, và drawer vẫn duy trì trạng thái MỞ trong DOM (`open === true`, `div[role="dialog"]` tồn tại).
     - **Mid-exit cancellation & Settlement:** Khi animation đóng đang chạy, nếu reduced motion được bật: `anim.cancel()` được gọi, component gọi `onClose()` làm `SettingsHost` cập nhật `open = false`, drawer lập tức được unmount hoàn toàn khỏi DOM (`div[role="dialog"]` không còn tồn tại), và focus được hoàn trả chuẩn xác về nút trigger trong host (`document.activeElement === triggerBtn`).
  3. **Phân định Rõ ràng Phạm vi Browser:**
     - Tách riêng Part 3 thành **Chromium platform emulateMedia smoke**: xác minh môi trường Chromium thực phản hồi đúng media query `(prefers-reduced-motion: reduce)`.
     - Ảnh chụp [`settings-drawer-reduced-motion-illustration.png`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/screenshots/settings-drawer-reduced-motion-illustration.png) được khai báo minh bạch là **ảnh minh họa trực quan (synthetic illustration)**, không phải là kết quả bundle component sản phẩm trên trình duyệt.
     - Toàn bộ browser process được cô lập, có collector lỗi và dọn dẹp an toàn trong khối `finally`.
     - Khai báo rõ ràng trong coverage manifest và report: hạng mục *Browser Consumer Animation & CSS Layout Interpolation* là **NOT RUN**.
  4. **Chuẩn hóa Tên gọi Authentication/Session:**
     - Xóa bỏ các tên định danh hạ tầng chưa kiểm chứng (NextAuth, OAuth, IdP); gọi chuẩn xác là *Live Application Authentication & Session Server (NOT RUN)*.

---

## 3. Danh mục Artifacts & Bằng chứng Lineage

Tất cả các tập tin thực thi, kết quả kiểm tra có cấu trúc, exit status, stdout và stderr logs được lưu trữ đầy đủ và đồng bộ tại:
- Thư mục làm việc: [`work/phase7/package06-round02-gemini-fix01/`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/)
- Thư mục bằng chứng đối xứng: [`docs/reviews/evidence/phase7-package06-round02-verification02/`](file:///D:/VAB%20AI/docs/reviews/evidence/phase7-package06-round02-verification02/)

```
work/phase7/package06-round02-gemini-fix01/
├── safe-run.mjs
├── verify-knowledge-gap-states.mjs
├── knowledge-gap.exit.json                     (status: 0, PASS)
├── knowledge-gap.stdout.log
├── knowledge-gap.stderr.log
├── knowledge-gap-results.json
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
├── delegation-omitted-teardown.exit.json       (status: 1, FAIL witness)
├── delegation-omitted-teardown.stdout.log
├── delegation-omitted-teardown.stderr.log
├── delegation-omitted-teardown-results.json
├── verify-reduced-motion-protocol.mjs
├── reduced-motion.exit.json                    (status: 0, PASS)
├── reduced-motion.stdout.log
├── reduced-motion.stderr.log
├── reduced-motion-protocol-results.json
├── round02-fix01-coverage-manifest.json
├── preservation-audit.mjs
├── preservation.exit.json                      (status: 0, PASS)
├── preservation.stdout.log
├── preservation.stderr.log
├── round02-fix01-preservation-audit.json
└── screenshots/
    └── settings-drawer-reduced-motion-illustration.png
```

---

## 4. Báo cáo Bảo toàn Toàn vẹn Mã Nguồn (`src/`)

Script kiểm tra bảo toàn độc lập [`preservation-audit.mjs`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-fix01/preservation-audit.mjs) đã nạp toàn bộ danh mục SHA-256 từ `work/phase7/package06-round02-codex-review01/snapshot-before.json` và so sánh từng file:

- **Tổng số tập tin trong `src/`:** Đúng **252** files.
- **Số tập tin bị thiếu (Missing):** **0**
- **Số tập tin thêm mới (Extra):** **0**
- **Số tập tin sai lệch băm (Mismatched SHA-256):** **0**
- **Trạng thái đối soát:** `FULL_SOURCE_PRESERVED_EXACT` (khớp 100% từng byte).
- **Trạng thái đồng bộ thư mục Mirror:** 31/31 files trong `workDir` đồng nhất tuyệt đối với `mirrorDir`, không có sai lệch byte.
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

Gói 6 Lượt 2 / Fix01 đã hoàn tất trọn vẹn:
- Toàn bộ 3 finding R2-01, R2-02, R2-03 đã được khắc phục cả ở chiều thuận (Control PASS / exit 0) và chiều nghịch (Negative witnesses FAIL / exit 1).
- Mã nguồn sản phẩm `src/` được bảo toàn nguyên vẹn 100% byte-for-byte.
- Toàn bộ artifacts, exit logs, và bằng chứng đối xứng đã sẵn sàng để Codex thực hiện review độc lập.
