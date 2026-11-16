# Báo Cáo Nghiệm Thu Kỹ Thuật Đợt 03 — Khép Lại Toàn Diện (Batch 03 Closure)
## PII, Quét Tệp và Telemetry: Kiểm Tra Ranh Giới và Lỗi Dịch Vụ

**Ngày thực hiện**: 28/10/2026  
**Dự án**: VAB Intelligence (`D:\VAB AI`)  
**Người thực hiện**: Antigravity Flash 3.8 (Pair programming)  
**Tài liệu đối chiếu**:
- `C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\outputs\VAB-AI-batch03-verification-2026-10-28.md`
- `C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\outputs\VAB-AI-batch03-followup-verification-2026-10-28.md`
- `C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\work\batch03-followup-review\probe.log`
- `C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\work\batch03-followup-review\scorer-wrong-span-probe.json`
**Nhánh Git**: `phase-5d-delegation` (HEAD `bfa884b`)  
**Phạm vi Canonical**: `T232–T236, T238` (Đợt 03: PII, Quét tệp và Telemetry: Kiểm tra ranh giới và lỗi dịch vụ)  
**Bản chất dự án**: Prototype độc lập sử dụng dữ liệu tổng hợp (synthetic fixtures); không phải hệ thống được VietABank phê duyệt, nghiệm thu hoặc vận hành chính thức.

---

## 0. Kết Quả Khắc Phục Toàn Diện Hai Điểm Trọng Yếu (F03-F1 & F03-F2)

### 0.1. Khép Lại F03-F1: Kích Hoạt Đầy Đủ Telemetry Fault & Kiểm Toán Rò Rỉ Privacy Sink
Codex probe trước đây (`work/batch03-followup-review/probe.log`) chứng minh các ca test general mode với sources rỗng chỉ chạm `startTrace`, `recordProviderCall` và `complete`, chưa từng kích hoạt các phương thức đồng bộ tri thức và chưa kích hoạt `fail()`.

Hệ thống đã tái cấu trúc và bổ sung 5 ca kiểm thử cô lập lỗi và kiểm toán rò rỉ chuyên biệt với `vi.fn()` spies cho từng phương thức:

1. **Cô lập lỗi `startTrace`**: `faultyAdapter.startTrace` ném ngoại lệ kết nối $\rightarrow$ khẳng định `startTraceSpy.toHaveBeenCalledOnce()`, seam `ask()` bắt lỗi an toàn, fallback sang `NoopObservabilityAdapter`, và hoàn tất phản hồi cho người dùng bình thường (`status: "COMPLETE"`).
2. **Kích hoạt & cô lập lỗi 6 phương thức đồng bộ trên luồng tri thức nội bộ**:
   - Sử dụng fixture tri thức chuẩn `sourceWithPii`, chính sách `policySme`, và cờ `PII_GUARD=presidio`.
   - Thiết lập spy ném lỗi cho cả 6 phương thức: `recordRetrieval`, `recordAuthorization`, `recordReranking`, `recordPiiGuard`, `recordProviderCall`, `recordGrounding`.
   - **Khẳng định kiểm chứng thực tế**:
     - `recordRetrievalSpy.toHaveBeenCalledOnce()` (gọi tại `service.ts:739`)
     - `recordAuthorizationSpy.toHaveBeenCalledOnce()` (gọi tại `service.ts:746`)
     - `recordRerankingSpy.toHaveBeenCalledOnce()` (gọi tại `service.ts:810`)
     - `recordPiiGuardSpy.toHaveBeenCalledOnce()` (gọi tại `service.ts:847` với Presidio diagnostics)
     - `recordProviderCallSpy.toHaveBeenCalledOnce()` (gọi tại `service.ts:899`)
     - `recordGroundingSpy.toHaveBeenCalledOnce()` (gọi tại `service.ts:937`)
     - `completeSpy.toHaveBeenCalledOnce()` (gọi tại `service.ts:1098`)
     - `failSpy.not.toHaveBeenCalled()`
   - Toàn bộ 6 ngoại lệ đồng bộ được proxy an toàn trong `service.ts` nuốt sạch mà không gây crash hay gián đoạn trải nghiệm người dùng (`status: "COMPLETE"`).
3. **Cô lập lỗi `complete()` reject bất đồng bộ trên luồng thành công**: `completeSpy` trả về `Promise.reject(new Error("Async ingestion dropped"))` $\rightarrow$ khẳng định `completeSpy.toHaveBeenCalledOnce()`, `failSpy.not.toHaveBeenCalled()`, không gây unhandled promise rejection, kết quả giữ vững `status: "COMPLETE"`.
4. **Cô lập lỗi `fail()` reject bất đồng bộ trên luồng nghiệp vụ thất bại**:
   - Tiêm lỗi nghiệp vụ thực tế từ provider: `fakeFailingLlm.complete` ném ngoại lệ `LLM provider timeout or 503`.
   - Trace context ném lỗi bất đồng bộ tại `fail()`: `failSpy.mockRejectedValue(new Error("Async fail report endpoint unreachable"))`.
   - **Khẳng định hợp đồng an toàn**:
     - `failSpy.toHaveBeenCalledOnce()` nhận đúng lỗi gốc và độ trễ thực thi (gọi tại `service.ts:948`).
     - `completeSpy.toHaveBeenCalledOnce()` ghi nhận trạng thái `{ status: "FAILED" }` (gọi tại `service.ts:1098`).
     - **Lỗi telemetry KHÔNG biến thất bại nghiệp vụ thành thành công ảo**: kết quả bảo toàn nguyên vẹn `status: "FAILED"`, `result.content` trả về hướng dẫn an toàn `"Chưa tìm thấy đủ tài liệu nội bộ được phê duyệt để đưa ra hướng dẫn đáng tin cậy."` kèm warning fallback, không gây crash hoặc rò rỉ stack trace.
5. **Kiểm toán rò rỉ dữ liệu nhạy cảm trên `InMemoryObservabilityAdapter` (Privacy Sink Audit)**:
   - Dữ liệu đầu vào đồng thời kích hoạt nhiều nguồn:
     - Prompt người dùng chứa SĐT sentinel (`RAW_SENTINEL_PHONE`) và CCCD sentinel (`RAW_SENTINEL_CCCD`).
     - Đoạn tài liệu nguồn canonical `sourceWithPii` chứa STK sentinel (`RAW_SENTINEL_ACCOUNT`) và Email sentinel (`RAW_SENTINEL_EMAIL`).
     - Phản hồi từ mô hình ngôn ngữ LLM chứa Thẻ sentinel (`RAW_SENTINEL_CARD`) và Mã số thuế (`RAW_SENTINEL_TAX_ID`).
     - Cấu hình điều hướng chứa khóa bí mật giả định (`FAKE_SECRET_API_KEY = "vab-sec-key-998877665544"`).
   - **Xác minh tiền điều kiện (Preconditions)**: Các thành phần của pipeline quan sát thực sự được thực thi (`spans` chứa `retrieval`, `authorization`, `reranking`, `pii_guard`, `grounding` và `generations` chứa `provider_call`).
   - **Kiểm toán quyền riêng tư tuyệt đối**: Toàn bộ chuỗi JSON dump của trace hứng được khẳng định **KHÔNG chứa bất kỳ sentinel nào** (SĐT, CCCD, STK, Email, Thẻ, MST, Khóa API bí mật, UUID thô của người dùng).
   - **Bảo toàn siêu dữ liệu an toàn**: Giữ nguyên tên sự kiện `vab_ai_chat_request`, trạng thái `COMPLETE`, tổng độ trễ `totalLatencyMs > 0`, và bí danh định danh người dùng tuân thủ đúng định dạng `u_` + 12 ký tự hex = 14 ký tự (`u_[0-9a-f]{12}`).

#### Bảng Ma Trận Thực Thi Call Sites Telemetry Trên Luồng Sản Xuất
| Nhánh Thực Thi | Điều Kiện Kích Hoạt | Call Site Sản Xuất (`service.ts`) | Spy Đo Lường | Kết Quả Nghiệp Vụ | Kết Quả Telemetry |
| :--- | :--- | :--- | :--- | :---: | :---: |
| **Khởi tạo trace** | Mọi yêu cầu chat | Dòng 364 (`obsAdapter.startTrace`) | `startTraceSpy` | `COMPLETE` | Fallback sang `NoopObservabilityAdapter` |
| **Truy xuất tri thức** | Knowledge query + `retriever` | Dòng 739 (`trace.recordRetrieval`) | `recordRetrievalSpy` | `COMPLETE` | Ngoại lệ bị nuốt an toàn bởi proxy |
| **Phân quyền tài liệu** | Nhánh tri thức | Dòng 746 (`trace.recordAuthorization`) | `recordAuthorizationSpy` | `COMPLETE` | Ngoại lệ bị nuốt an toàn bởi proxy |
| **Xếp hạng lại (Rerank)** | `sources.length > 0` | Dòng 810 (`trace.recordReranking`) | `recordRerankingSpy` | `COMPLETE` | Ngoại lệ bị nuốt an toàn bởi proxy |
| **Bảo vệ PII** | `PII_GUARD="presidio"` | Dòng 847 (`trace.recordPiiGuard`) | `recordPiiGuardSpy` | `COMPLETE` | Ngoại lệ bị nuốt an toàn bởi proxy |
| **Gọi mô hình AI** | LLM completion | Dòng 899 (`trace.recordProviderCall`) | `recordProviderCallSpy` | `COMPLETE` | Ngoại lệ bị nuốt an toàn bởi proxy |
| **Kiểm chứng Grounding** | Grounding validation | Dòng 937 (`trace.recordGrounding`) | `recordGroundingSpy` | `COMPLETE` | Ngoại lệ bị nuốt an toàn bởi proxy |
| **Đóng trace thành công** | Luồng thành công | Dòng 1098 (`trace.complete`) | `completeSpy` | `COMPLETE` | Rejection được xử lý sạch sẽ |
| **Báo cáo trace thất bại** | Provider 503 / Lỗi nghiệp vụ | Dòng 948 (`trace.fail`) | `failSpy` | `FAILED` | Bảo toàn lỗi gốc, không unhandled rejection |

---

### 0.2. Khép Lại F03-F2: Minh Bạch Đơn Vị Chấm PII & Dùng Chung Hàm Scorer
Codex probe (`work/batch03-followup-review/scorer-wrong-span-probe.json`) chỉ ra rằng việc so sánh chỉ dựa trên `entityType` mà không xét toạ độ `start`/`end` sẽ không phản ánh đúng span localization F1, và việc sao chép mã chấm điểm vào bài test probe gây dư thừa logic.

Hệ thống đã hiệu chỉnh minh bạch và triệt để:
1. **Dùng chung hàm chấm điểm `computeEntityTypeMultisetMetrics`**:
   - Trích xuất hàm `computeEntityTypeMultisetMetrics(expected, detected)` dùng chung giữa bài kiểm thử benchmark 24 ca và bài kiểm thử đối chứng counterexample (kháng lỗi phóng đại True Positive).
   - Xóa bỏ hoàn toàn mã trùng lặp nội dòng.
2. **Minh bạch nhãn và bản chất của chỉ số**:
   - **Chỉ số đo lường cổng chính (Primary Benchmark Gate)**: Báo cáo độ chính xác khớp mặt nạ tuyệt đối theo từng câu (Exact-mask case accuracy): **24/24 ca (100%)** trên tập dữ liệu ngân hàng mục tiêu.
   - **Chỉ số thực thể thứ cấp (Secondary Metrics)**: Được định danh rõ ràng là **Chỉ Số Đa Tập Hợp Loại Thực Thể (Entity-Type Multiset / Frequency Metrics)**:
     $$\text{Multiset Precision} = 1.0, \quad \text{Multiset Recall} = 1.0, \quad \text{Multiset F1} = 1.0$$
   - **Ghi chú kỹ thuật minh bạch**: Bài kiểm thử KHÔNG đo lường sự căn chỉnh toạ độ span `[start, end]` ở mức token; không tuyên bố hay chứng nhận span localization F1 = 1.0. Tọa độ span localization được xếp vào trạng thái bảo lưu / chưa đo lường độc lập.
3. **Xác nhận đối chứng kháng phóng đại**:
   - Với kịch bản phản chứng từ Codex (1 nhãn thực tế + 2 phát hiện cùng loại): hàm dùng chung tính toán chính xác $TP=1, FP=1, FN=0 \rightarrow Precision=0.5$, chứng minh khả năng kháng lỗi overcounting set-containment.

---

### 0.3. Các Hạng Mục Kỹ Thuật Đã Hoàn Thành Từ Trước Được Bảo Toàn
1. **Runner bền vững (`scripts/run-full-suite.mjs`) & VM Sandbox Test (`runner-stream.test.ts`)**:
   - Runner bảo toàn mã lỗi của tiến trình con, chuyển đổi mã 0 thành 1 khi stream lỗi/timeout, dọn listener và timer sạch sẽ.
   - 10/10 tests trên `runner-stream.test.ts` đọc và thực thi mã nguồn thật qua `node:vm` đạt 100% (thời gian chạy ~218ms).
2. **Bảo vệ lịch sử và tệp đính kèm trên luồng Outbound (`T235`)**:
   - Kiểm tra mảng `messages` chứa cả các lượt hỏi của `USER` trước đó mang thông tin nhạy cảm.
   - Khẳng định 0 PII thô được truyền sang provider ngoài.
   - Xác nhận tính bất biến của đoạn tài liệu nguồn canonical trong bộ nhớ.
3. **Cổng đồng thuận thị giác (Vision Gate)**:
   - Ca âm tính (không có consent `allowExternalSyntheticImage`): 0 cuộc gọi `describeImage`, hiển thị cảnh báo an toàn.
   - Ca dương tính (có consent): gọi `describeImage` với đúng mảng byte ảnh và MIME type, không còn cảnh báo.
4. **Ranh giới kích thước tệp 25MB thật (`T236`)**:
   - Tệp mặc định $25 \times 1024 \times 1024 + 1$ bytes bị từ chối fail-closed với `FILE_TOO_LARGE_FOR_SCANNER`.
   - Tệp tùy biến 1MB được gán nhãn kiểm thử ranh giới cấu hình riêng biệt.

---

## 1. Kết Quả Đo Lường Tiêu Chuẩn Chất Lượng (Quality Gates)

| Tiêu Chuẩn Kiểm Thử | Lệnh Thực Thi | Kết Quả Đo Lường | Ghi Chú Kỹ Thuật |
| :--- | :--- | :---: | :--- |
| **TypeScript Strict Check** | `npx tsc --noEmit --incremental false` | **PASS (0 errors)** | Sạch hoàn toàn, không có lỗi kiểu dữ liệu sau tái cấu trúc |
| **ESLint Formatting & Rules** | `npm run lint` (`--max-warnings=0`) | **PASS (0 errors, 0 warnings)** | Tuân thủ toàn bộ quy tắc linting dự án |
| **Đợt 03 Security & Telemetry Suite** | `npx vitest run .../batch03-security-telemetry.test.ts` | **PASS (27/27 passed)** | 27 ca kiểm thử ranh giới đạt 100% (~30s, Presidio local Python thật) |
| **Runner Stream Unit Suite** | `npx vitest run .../runner-stream.test.ts` | **PASS (10/10 passed)** | Chạy mã nguồn thật của runner trong VM sandbox (0.22s) |
| **9 File Kiểm Thử Liên Quan Đến Security** | `npx vitest run <9 security files>` | **PASS (98/98 passed)** | 9 test files, 98 tests đạt 100%, 0 failed, 0 skipped |
| **Full Offline Vitest Suite (Runner)** | `node scripts/run-full-suite.mjs --batch=batch03-closure` | **PASS (47 passed, 9 skipped / 56 files)** | **483 passed, 80 skipped, 0 failed** (563 total tests, exit code 0) |

- **Tiến trình tăng trưởng kiểm thử offline**:
  - Baseline Đợt 01: 415 passed.
  - Baseline Đợt 02: 446 passed.
  - Đợt 03 ban đầu: 471 passed.
  - Đợt 03 Follow-up: 482 passed.
  - **Đợt 03 Chốt Toàn Diện (Closure)**: **483 passed | 80 skipped | 0 failed** (exit code 0).
- **Artifacts lưu trữ độc lập**:
  - Nhật ký thô: `docs/reviews/evidence/batch03-closure-raw.log`.
  - Kết quả JSON cấu trúc: `docs/reviews/evidence/batch03-closure-test-results.json`.
  - Báo cáo nghiệm thu: `docs/reviews/2026-10-28-batch03-review.md`.

---

## 2. Danh Mục Các Hạng Mục Bảo Lưu Trạng Thái (Pending / Unmeasured)

Nhằm bảo đảm tính trung thực tuyệt đối của báo cáo kỹ thuật và không vượt quá phạm vi bằng chứng thực nghiệm:

1. **Trạng thái máy quét ClamAV trên Host**: Được ghi nhận trung thực là **`UNMEASURED / NOT-LIVE-VALIDATED`** (máy chủ native host Windows hiện không kích hoạt tiến trình daemon `clamd` trên cổng 3310; các bài kiểm tra ranh giới chạy qua bộ quét phát triển `DevelopmentFileScanner` hoặc mô phỏng TCP handler).
2. **Kiểm tra không khớp MIME/Magic Bytes (MIME mismatch)**: Được ghi nhận ở trạng thái **`PARTIAL / PENDING`** (đã kiểm tra trong harness synthetic, bảo lưu kiểm chứng mở rộng trên route upload production).
3. **Tính bất biến của cơ sở dữ liệu tin nhắn (Database Message Immutability)**: Khẳng định tính bất biến của đối tượng đoạn tài liệu nguồn canonical (`Source`) trong bộ nhớ khi thực hiện masking; các payload ghi/cập nhật cơ sở dữ liệu tin nhắn được kiểm chứng qua mock call và chưa được coi là bằng chứng PostgreSQL engine runtime.
4. **PostgreSQL ACID Multi-Table Rollback & DB Concurrency**: Tiếp tục giữ trạng thái **`PENDING / SKIPPED` (80 tests trên 9 test files)** cho đến khi có cơ sở dữ liệu synthetic cô lập.
5. **Live Cloud AI / OCR Providers**: Giữ trạng thái **`NOT TESTED / PENDING`**; không phát sinh bất kỳ yêu cầu mạng nào ra cloud AI tính phí.

---

## 3. Kế Hoạch Đợt Kế Tiếp: ĐỢT 04 (Ánh Xạ Chuẩn Canonical)

### Tên Đợt: Hardening Cục Bộ: Session, Mutation, CSP, Dependencies & Readiness Gates
- **Mã Canonical liên quan**: `T237, T239, T240, T246, T247, T248`.
- **Phân công Canonical**: Thành viên D (Backend/Security) & Thành viên B (Frontend); Thành viên E (QA review).
- **Mục tiêu kỹ thuật (Tuân Thủ Tuyệt Đối Danh Mục Canonical)**:
  1. **CSP & Security Headers (`T237`)**: Triển khai Content Security Policy (CSP) chặt chẽ, hoàn thiện bộ 4 security headers trong Next.js config / middleware.
  2. **Session Hardening & Inactivity Timeout (`T239`)**: Kiểm tra cơ chế hết hạn session, thu hồi token trên nhiều thiết bị khi đăng xuất, và bảo vệ cookie `HttpOnly; Secure; SameSite=Lax`.
  3. **Mutation CSRF & Idempotent Headers (`T240`)**: Kiểm tra ranh giới bảo vệ mutation đối với các route ghi dữ liệu (xác minh CSRF, Origin header, và tiêu đề Idempotency).
  4. **Dependencies & Secret Scan (`T246`)**: Rà soát tự động lỗ hổng bảo mật trong package dependencies và quét phát hiện secret cứng trong mã nguồn.
  5. **Operational Rate Limits, Concurrency Throttle & Readiness Gates (`T247`)**: Xác thực bộ giới hạn tốc độ yêu cầu (rate limiting), kiểm soát số luồng đồng thời, và các tiêu chí sẵn sàng vận hành.
  6. **Database Integrity, Role Privileges, RLS/Retention & IdP-MFA Readiness (`T248`)**: Rà soát toàn vẹn schema cơ sở dữ liệu, phân quyền role, chính sách lưu trữ dữ liệu (retention), và trạng thái sẵn sàng tích hợp IdP/MFA (lập kế hoạch / đánh giá offline; không tự ý kích hoạt migration sống lên DB ngoài phạm vi).
- **Nguyên tắc chuyển tiếp**:
  - Không tự ý thực thi Đợt 04 trước khi có chỉ thị từ người dùng.
  - Mang theo danh mục các hạng mục PENDING / PARTIAL hợp lệ sang các giai đoạn tích hợp tương ứng.
