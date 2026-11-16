# Báo cáo Kỹ thuật Gemini — Offline Adapter & Guards / Fix05, OA-01 và OA-05 (Revision 06)

**Thời điểm:** 12/11/2026, Asia/Saigon  
**Không gian làm việc:** `D:\VAB AI` (Windows, PowerShell, Node.js v24.15.0)  
**Tập trung sửa đổi:** `work/phase7/local-integration-offline-adapter06/`  
**Cơ sở kiểm chuẩn kế thừa:** `docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_CODEX_VERDICT_05.md` và `work/phase7/local-integration-offline-adapter-codex-review05/`

---

## 1. Tóm tắt điều hành & Cam kết ranh giới an toàn

Thực hiện theo chỉ đạo tại **Prompt Gemini — Offline Adapter / Fix05, chỉ OA-01 và OA-05 còn lại**, lượt này đã:
1. **Khép kín toàn bộ 4 cases còn lại** thuộc 2 phát hiện **OA-01 và OA-05** do Codex Reviewer xác định trong Verdict 05.
2. **Kế thừa và duy trì trạng thái CLOSED của OA-02, OA-03 và OA-04** trong phạm vi offline đã kiểm. Toàn bộ logic quản lý vòng đời server (independent deadline, early error/exit), corpus verifier (full business predicates, unified evaluation clock, SQL addendum) và result parser được bảo toàn 100%.
3. **Bảo toàn 100% không suy thoái (Zero Regressions)**:
   - Reviewer 05 witnesses: `0/4 reproduced`, `3/3 controls passed`.
   - Reviewer 04 witnesses: `0/7 reproduced`, `4/4 controls passed`.
   - Reviewer 03 witnesses: `0/27 reproduced`, `9/9 controls passed`.
4. **Kiểm chứng Âm bản / Đột biến trên Main Suite**:
   - Chạy bộ kiểm chuẩn chính (`test-offline-adapters.mjs`) sạch: **57/57 passed, actual exit code 0**.
   - Chạy bộ kiểm chuẩn chính trên bản sao module có khuyết tật (vô hiệu hóa guard provider): **56/57 passed, 1 failed, actual exit code 1**.
   - Lưu trữ metadata tại `author-control/run-meta.json` và `author-negative/run-meta.json` trong thư mục làm việc mới mà không ghi đè kết quả cũ.
5. **Bảo tồn tuyệt đối cây làm việc dirty**: 252/252 tệp `src/` và 662/662 tệp protected baseline từ `snapshot-before.json` của Reviewer 05 được bảo toàn nguyên vẹn byte-for-byte SHA-256.

### Cam kết ranh giới & Giới hạn runtime:
- **Tuyệt đối không kết nối live DB** (port 5432 bị cấm triệt để; không kết nối DB thật trên bất kỳ cổng nào).
- **Tuyệt đối không chạy lệnh Docker**, không start/stop container/daemon.
- **Không start server Next.js**, không khởi chạy trình duyệt Playwright, không gọi live AI.
- **Draft admin overview spec vẫn ở trạng thái PROPOSED** và chưa từng được chạy live; câu lệnh SQL kiểm tra residual là source-bound synthetic và chưa được thực thi trên DB thật.
- **Không promote mã vào thư mục gốc** (`src/`, `scripts/`, `e2e/`, `drizzle/`, config).
- **Không ghi đè hoặc chỉnh sửa** bất kỳ thư mục làm việc hay bằng chứng lịch sử nào (`adapter01..05`, `reviewer01..05`).

---

## 2. Chi tiết kỹ thuật khắc phục 2 Nhóm / 4 Cases

### OA-01: Step Target Validation bằng Allowed Target Contract (3 Cases)
1. **Chuẩn hóa Đầu vào Target mà không làm rã chuỗi thành ký tự (Witness 1):**
   - *Nguyên nhân trước đó:* Tại `buildSpawnPlan` cho `STEP-11`, câu lệnh spread `...(Array.isArray(specTarget) ? specTarget : specTarget)` khi nhận string `'e2e/auth.spec.ts:15'` đã bóc tách chuỗi thành các ký tự riêng lẻ `['e', '2', 'e', ...]`, đồng thời chấp nhận thiếu tệp `documents.spec.ts:78`.
   - *Khắc phục:* Xây dựng hàm `normalizeSpecTargetInput(rawTarget)` chuẩn hóa đầu vào:
     - Nếu là string: trim và đưa vào mảng 1 phần tử `[trimmed]`. Từ chối nếu rỗng hoặc bắt đầu bằng dấu gạch ngang CLI (ví dụ `--grep`).
     - Nếu là array: kiểm tra toàn bộ phần tử phải là string không rỗng và không phải flag CLI.
     - Các kiểu dữ liệu khác hoặc mảng rỗng bị từ chối schema ngay lập tức.
     - Trong `STEP-11`, áp dụng hợp đồng target được duyệt bắt buộc gồm đúng 2 tệp `["e2e/auth.spec.ts:15", "e2e/documents.spec.ts:78"]`. Nếu chỉ truyền 1 tệp (`'e2e/auth.spec.ts:15'`), kế hoạch bị từ chối fail-closed với `UNAPPROVED_STEP_11_TARGET_SET`. Chuỗi target không bao giờ bị rã thành mảng ký tự.
2. **Từ chối Target Ngoại lai / Visual Suite (Witness 2):**
   - *Nguyên nhân trước đó:* `STEP-11` chỉ dùng blacklist kiểm tra `!target.includes('chat.spec.ts')`, do đó khi truyền `['e2e/visual.spec.ts']`, kiểm tra bị lọt và trả về `valid: true`.
   - *Khắc phục:* Thay thế hoàn toàn blacklist bằng **allowed target contract**. `STEP-11` chỉ chấp nhận tập hợp đúng bằng 2 target `auth.spec.ts:15` và `documents.spec.ts:78` (không phân biệt thứ tự). Mọi target visual, ngoại lai, thừa hoặc thiếu đều bị từ chối trực tiếp.
3. **Từ chối Chat Spec Array trên Step 10 (Witness 3):**
   - *Nguyên nhân trước đó:* `STEP-10` kiểm tra `typeof specTarget === 'string' && specTarget.includes('chat.spec.ts')`. Khi caller truyền dạng mảng `['e2e/chat.spec.ts:2']`, kiểm tra kiểu string bị bypass và kế hoạch trả về `valid: true`.
   - *Khắc phục:* Áp dụng allowed target contract cho `STEP-10`: mục tiêu duy nhất được chấp nhận là bản draft admin spec (`admin-phase7-smoke.spec.draft.ts`) ở cả dạng string lẫn array. Mọi yêu cầu chỉ định chat spec (kể cả string hay array) hoặc visual spec đều bị từ chối fail-closed. Kế hoạch giữ nguyên cờ `status: "PROPOSED"` theo đúng phân bổ của Plan 05.

### OA-05: Phase Evidence khi không Container thông qua Mandatory Journal (1 Case)
1. **Bắt buộc có Journal Hợp lệ của Phiên Hiện hành (Witness 4):**
   - *Nguyên nhân trước đó:* Trong `executeGuardedCleanup`, nhánh `scenario === 'PRE_CONTAINER_LIFECYCLE_PHASE'` khi không có `containerId` đã không kiểm tra sự tồn tại của `journal`. Khi `journal` bị thiếu (`undefined`), hàm vẫn gọi DB callback (1 call) rồi trả về `containerRemoved: 'NOT_APPLICABLE'` và `success: true` chỉ dựa trên chuỗi scenario của caller mà không có bằng chứng tài nguyên thực tế.
   - *Khắc phục:*
     - Yêu cầu `journal` là đối tượng bắt buộc và hợp lệ (`typeof journal.isContainerOwned === 'function'` và `journal.containers instanceof Map`) cho **toàn bộ các nhánh dọn dẹp**, kể cả nhánh không container.
     - Thiếu hoặc sai lệch journal lập tức fail-closed trước khi gọi bất kỳ callback DB/container nào với mã lỗi `MISSING_OR_INVALID_JOURNAL_DEPENDENCY_FOR_PHASE_EVIDENCE` và bảo đảm `dbCalls === 0`.
     - Tuyệt đối không coi sự vắng mặt của journal là bằng chứng không có container (absence of journal is NOT absence of container).
     - Trường hợp pre-container hợp lệ bắt buộc phải có journal hợp lệ chứng minh chưa từng có container nào được đăng ký cho `runId` hiện tại, khi đó hàm mới gọi `dbExecutor` và ghi nhận `containerStopped: 'NOT_APPLICABLE'` và `containerRemoved: 'NOT_APPLICABLE'`.
     - Nếu journal đang ghi nhận một container thuộc `runId` hiện hành, caller bắt buộc phải truyền `containerId` để dọn dẹp và không thể bỏ qua bằng cờ hay chuỗi scenario.

---

## 3. Bằng chứng Thực thi và Kết quả Kiểm chuẩn

Tất cả các bài kiểm thử đều được thực thi và xác nhận trực tiếp bằng Node.js v24.15.0 trên môi trường PowerShell tại `D:\VAB AI`:

### 1. Tái hiện & Khép kín 4 Cases Reviewer 05 (`selection-phase-probes.mjs`):
- **Controls**: `3/3 passed` (100%).
- **Witnesses tái hiện**: `0/4 reproduced` (100% các ca tồn đọng đã được khép kín).
- **Mã thoát (Exit code)**: `0`.

### 2. Tái kiểm tra 7 Cases Reviewer 04 (`residual-probes.mjs`):
- **Controls**: `4/4 passed` (100%).
- **Witnesses tái hiện**: `0/7 reproduced` (Bảo toàn 100% không suy thoái).
- **Mã thoát (Exit code)**: `0`.

### 3. Tái kiểm tra 27 Cases Reviewer 03 (`recheck-review03.mjs`):
- **Controls**: `9/9 passed` (100%).
- **Witnesses tái hiện**: `0/27 reproduced` (Bảo toàn 100% không suy thoái).
- **Mã thoát (Exit code)**: `0`.

### 4. Bộ Kiểm chuẩn Toàn diện Adapter 06 (`test-offline-adapters.mjs`):
- Bao phủ toàn diện 57 chỉ tiêu kỹ thuật trên cả 5 phân hệ (OA-01 đến OA-05).
- Đường dẫn xuất kết quả sử dụng `import.meta.dirname` tự động ghi vào thư mục hiện hành, không hardcode adapter05.
- **Kết quả**: `57/57 passed` (0 failed).
- **Mã thoát (Exit code)**: `0`.

### 5. Kiểm chứng Âm bản / Đột biến trên Main Suite (`test-negative-mutation.mjs`):
- Khởi chạy bộ kiểm chuẩn chính trên bản sao module khuyết tật (vô hiệu hóa guard provider).
- **Control Suite Run**: `57/57 passed`, exit code `0`.
- **Defective Suite Run**: `56/57 passed, 1 failed`, exit code `1`.
- Bằng chứng metadata được ghi tại [`author-control/run-meta.json`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter06/author-control/run-meta.json) và [`author-negative/run-meta.json`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter06/author-negative/run-meta.json).

### 6. Kiểm tra Bảo toàn Cây làm việc (`preservation-check.mjs`):
- Đối chiếu trực tiếp với `snapshot-before.json` (662 tệp) của Reviewer 05 và 252 tệp `src/`:
  - **Source Count (`src/`)**: 252 tệp (0 modified, 0 added, 0 deleted).
  - **Protected Baseline Count**: 662 tệp (0 modified, 0 deleted).
  - **Protected Code Paths Added (`src`, `scripts`, `e2e`, `drizzle`)**: 0 tệp.
  - **Previous Reviews Snapshots (preflight 01..05, offline 01..05)**: 100% clean.

---

## 4. Bảng Đối chiếu Regression Ledger (Revision 06)

Chi tiết được lưu trữ dưới dạng JSON tại [`regression-ledger.json`](file:///d:/VAB%20AI/work/phase7/local-integration-offline-adapter06/regression-ledger.json):

| Mã Case | Phân hệ | Hiện tượng (Reviewer 05 Witness) | Cơ chế Khắc phục (Revision 06) | Trạng thái Trước | Trạng thái Sau |
|---|:---:|---|---|:---:|:---:|
| **OA-01-W01** | OA-01 | guard string target spread into character arguments while valid | Hàm `normalizeSpecTargetInput` chuẩn hóa target string thành mảng nguyên vẹn; áp dụng allowed target contract bắt buộc đủ cặp auth + documents | REPRODUCED | **CLOSED** |
| **OA-01-W02** | OA-01 | guard step accepts unrelated visual suite target | Thay thế blacklist bằng allowed target contract chỉ chấp nhận đúng 2 tệp auth và documents; từ chối tệp visual | REPRODUCED | **CLOSED** |
| **OA-01-W03** | OA-01 | admin step array bypasses chat blacklist | Áp dụng allowed target contract cho Step 10 chỉ chấp nhận admin draft spec; từ chối chat array/string; status giữ PROPOSED | REPRODUCED | **CLOSED** |
| **OA-05-W04** | OA-05 | pre-container phase accepted with no ownership journal or phase evidence | Bắt buộc kiểm tra journal hợp lệ trước mọi callback; thiếu journal fail ngay với dbCalls === 0; chỉ chấp nhận khi journal rỗng chứng minh 0 container | REPRODUCED | **CLOSED** |

---

## 5. Kết luận & Sẵn sàng Bàn giao

Revision 06 tại `work/phase7/local-integration-offline-adapter06/` đã giải quyết triệt để 2 nhóm / 4 cases còn lại theo đúng chỉ đạo của Verdict 05. Toàn bộ các hợp đồng OA-02, OA-03 và OA-04 tiếp tục giữ vững trạng thái CLOSED. Cây làm việc dirty và mã nguồn sản phẩm được bảo toàn 100%.

Sẵn sàng bàn giao cho Codex Reviewer thẩm định.
