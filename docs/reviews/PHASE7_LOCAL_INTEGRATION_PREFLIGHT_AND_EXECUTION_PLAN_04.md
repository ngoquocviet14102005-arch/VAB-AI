# Báo Cáo Preflight Tích Hợp Local & Kế Hoạch Thực Thi (Bản Sửa Fix03 - Revision 04)

**Dự án**: VAB Intelligence — Trợ lý AI Ngân Hàng Số Nội Bộ  
**Mã tài liệu**: `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_04.md`  
**Ngày thực hiện**: 11/11/2026  
**Trạng thái kế hoạch**: **CHỈ ĐỌC / ĐỀ XUẤT THỰC THI (CHƯA ĐƯỢC CẤP QUYỀN CHẠY)**  
**Phạm vi áp dụng**: Chuẩn bị tích hợp local có xác thực và Database synthetic cho giao diện Phase 7 Redesign.  
**Bảo toàn mã nguồn**: 252/252 tệp trong `src/` giữ nguyên vẹn 100% byte-for-byte SHA-256 so với checkpoint `package06-round02-codex-review03`. Không sửa code sản phẩm, không chạy test/build/migrate/seed, không cài đặt hay bật tắt dịch vụ host.

---

## 1. Kế Thừa Checkpoint & Bối Cảnh Lịch Sử (Đính Chính PFI-04)

### 1.1. Kết quả kiểm chứng Gói 6 (Lượt 1 & Lượt 2 UI/No-DB)
Theo các văn bản thẩm định chính thức từ Codex:
- **Gói 6 Lượt 1 (Verdict 05 - `PHASE7_PACKAGE06_CODEX_VERDICT_05.md`)**:
  - `P6-01` (**CLOSED**): Thành phần UI xác thực render đúng dữ liệu synthetic qua contracts thật; SourceViewer kích hoạt với trích dẫn thật; không dùng test-only props.
  - `P6-02` (**CLOSED**): Báo cáo Report 05 và Demo Script Draft 05 bao phủ đầy đủ 104 matrix points và 20 interaction checks.
  - `P6-03` (**CLOSED**): **Runner false-PASS guards** (cơ chế chặn test harness báo pass giả tạo khi fixture thiếu hoặc render thất bại; không phải bằng chứng xác thực live của 3 persona).
  - `P6-04` (**CLOSED**): Chuẩn hóa kịch bản demo bám sát năng lực Phase 7.
- **Gói 6 Lượt 2 (Verdict 03 - `PHASE7_PACKAGE06_ROUND02_CODEX_VERDICT_03.md`)**:
  - `R2-01` (**CLOSED**): Input/request thực cập nhật reactive state của JSDOM/React; bổ sung đầy đủ unexpected-fetch guard, runtime-error guard và console-error guard.
  - `R2-02` (**CLOSED**): **Vòng đời Delegation keyboard/listener** (giải phóng event listener sạch sẽ khi unmount; không phải phân lập module tổng quát).
  - `R2-03` (**CLOSED**): **Protocol và settlement hook của Reduced Motion** (chứng minh hook `useReducedMotion`, protocol và việc settle trạng thái DOM trong harness kiểm thử JSDOM; **chưa chạy đo đạc nội suy CSS (CSS interpolation) trực tiếp trên trình duyệt thực tế**).
  - *Đính chính ngoại lệ Mirror*: Reviewer xác nhận khác biệt metadata nằm trên 43 so với 47 tệp mirror giữa hai lượt chạy (do timestamp và môi trường runner), trong khi toàn bộ 45 tệp kết quả thô gốc giữ nguyên vẹn 100% byte-for-byte.
- **Các gói trước đó**: Gói 5 (`P5-01/02/03`), VisualFix07 (`R07-01/02`) và `F06` đều giữ nguyên trạng thái **CLOSED**.

### 1.2. Kết quả Preflight Local Integration (Verdict 03 - `PHASE7_LOCAL_INTEGRATION_PREFLIGHT_CODEX_VERDICT_03.md`)
- `PFI-03` (**CLOSED**): Đã hoàn thành kiểm kê catalog và phân loại chính xác 34 e2e tests hiện có: 0 persona mismatches; ghi nhận 3 inherited skips tại [documents.spec.ts:24,78,106](file:///d:/VAB%20AI/e2e/documents.spec.ts#L24); ghi nhận provenance của runner R08 cũ là NOT VERIFIED.
- `PFI-04` (**CLOSED**): Đã đính chính đầy đủ các sự kiện kỹ thuật lịch sử, giới hạn của R2-03 JSDOM settlement, khác biệt metadata mirror 43/47, và dự kiến sai lệch trực quan (visual diffs) của Phase 7 Redesign so với Phase 6 baseline.
- `PFI-01` & `PFI-02`: Đã khép kín phần lớn thiết kế; còn 4 điểm chi tiết được giải quyết triệt để trong bản Revision 04 này:
  1. **Recipe config và writable boundaries**: Copy config thay vì symlink mutable configs; phân định rõ ranh giới runtime symlink;
  2. **Common output & guard stage**: Đưa toàn bộ các bước vào chung một Gate Contract; định tuyến output Playwright rõ ràng; kiểm tra trạng thái DB sau cleanup;
  3. **Bootstrap backfill imports**: Bổ sung `--import ./scripts/server-boundary.mjs` để giải quyết `server-only` bên ngoài Next.js;
  4. **Post-backfill corpus & vector readiness**: Định nghĩa verifier riêng kiểm tra 6 vị từ và chunk SOP cụ thể cho `chat.spec.ts`.

### 1.3. Giới hạn kỹ thuật lịch sử của Phase 6 Gate & Runner R08
Theo hồ sơ nghiệm thu Gate Phase 6 (`PHASE6_PROTOTYPE_ACCEPTANCE_2026-10-30.md` và `PHASE6_GATE.md`):
- Phase 6 được người dùng nghiệm thu ở **phạm vi prototype với các giới hạn kỹ thuật được ghi nhận**.
- **Runner R08 cũ**:
  - Từng đạt 34/34 PASS trên 8 shards trong lượt chạy độc lập của Codex (190.1s).
  - Trong quá trình phát triển (Claude runs), runner từng gặp lỗi cạn kiệt bộ nhớ ảo Windows (`VirtualAlloc` exhaustion / heap pressure) dẫn đến crash tiến trình Node.js hoặc timeout khi chạy đồng thời nhiều worker. **Nguyên nhân gốc rễ lịch sử (root cause) vẫn chưa được chứng minh.** Do đó, các cấu hình như `workers: 1` và `--max-old-space-size=4096` chỉ là các biện pháp giảm tải đề xuất cần đo đạc thực tế, không thể khẳng định là triệt tiêu hoàn toàn lỗi crash.
  - Cảnh báo đóng luồng stream sớm (`early stream closure warning`) từng xuất hiện ở vòng test r04.
  - Tồn tại độ lệch môi trường AI (`S-PS01-01`): Kế thừa cấu hình `fake AI/embedding`, trong khi các luồng upload tài liệu và AI live thực tế chưa được kiểm thử trong môi trường production.
  - **80 test tích hợp cơ sở dữ liệu** bị bỏ qua (skipped) trong các lượt chạy offline do yêu cầu bắt buộc phải có cụm PostgreSQL + `pgvector` đang hoạt động.
- **Đặc thù Phase 7 Visual**: Do Phase 7 là bản tái thiết kế toàn diện về typography, màu sắc, khoảng cách, bố cục thẻ và luồng thao tác, **dự kiến sẽ có sự sai lệch trực quan (visual diff)** so với ảnh baseline Phase 6. Mức độ sai lệch thực tế cần được đo đạc bằng công cụ so sánh sau khi ứng dụng hoạt động; việc tách biệt kiểm thử chức năng (functional) khỏi so sánh visual là nguyên tắc bắt buộc.

---

## 2. Kiến Trúc Cách Ly AppRoot & Ranh Giới Ghi (Khép Kín PFI-01)

### 2.1. Phân Tích Cơ Chế Khởi Tạo Của Next.js & Giải Pháp Copy Config
Trong Next.js (kiểm tra tại mã nguồn `node_modules/next/dist/lib/verify-typescript-setup.js:194` và `node_modules/next/dist/lib/typescript/writeConfigurationDefaults.js:375`), khi tiến trình khởi động, framework tự động kiểm tra cấu hình TypeScript và ghi đè các thiết lập mặc định vào tệp `tsconfig.json` nằm tại thư mục gốc của ứng dụng (`appRoot`), đồng thời tự động sinh tệp `next-env.d.ts`.

Nếu sử dụng symlink trỏ trực tiếp `tsconfig.json` từ `appRoot` về thư mục repo gốc (`D:\VAB AI\tsconfig.json`), Next.js sẽ đi theo liên kết và ghi đè trực tiếp lên tệp của repository, làm biến đổi trạng thái git working tree (`dirty tree`).

Do đó, **Recipe cấu hình AppRoot** được chuẩn hóa như sau:
1. **Các tệp cấu hình có khả năng bị sửa đổi (Mutable Configurations)**:
   - Được **sao chép (copy)** trực tiếp thành bản riêng thuộc quyền sở hữu của `runId` (run-owned copies):
     - `D:\VAB AI\tsconfig.json` $\rightarrow$ `{appRoot}\tsconfig.json`
     - `D:\VAB AI\package.json` $\rightarrow$ `{appRoot}\package.json`
     - `D:\VAB AI\next.config.ts` $\rightarrow$ `{appRoot}\next.config.ts`
2. **Các tệp/thư mục ghi chạy thời gian thực (Run-Owned Writable Boundaries)**:
   - `{appRoot}\next-env.d.ts` (Next.js tự động sinh khi nạp TypeScript)
   - `{appRoot}\.next\` (bộ nhớ đệm biên dịch và artifacts của server)
   - `{storageRoot}\` (vùng lưu trữ tệp đối tượng cục bộ cho phiên)
   - `{logsDir}\` (toàn bộ log tiến trình stdout/stderr)
   - `{reportsDir}\` và `{reportsDir}\test-results` (kết quả và artifacts kiểm thử Playwright)
3. **Các liên kết chia sẻ dùng chung (Shared Directory Bindings)**:
   - Các thư mục mã nguồn và phụ viện được ánh xạ qua directory junction hoặc symlink:
     - `D:\VAB AI\src` $\rightarrow$ `{appRoot}\src`
     - `D:\VAB AI\public` $\rightarrow$ `{appRoot}\public`
     - `D:\VAB AI\node_modules` $\rightarrow$ `{appRoot}\node_modules`
     - `D:\VAB AI\scripts` $\rightarrow$ `{appRoot}\scripts`
4. **Các tệp tuyệt đối bị loại trừ khỏi `appRoot`**:
   - `.env`, `.env.local`, `.env.development`, `.env.development.local`, `.git\`

### 2.2. Giới Hạn Bảo Vệ Của Symlink Trên Windows & Hợp Đồng Nghiệm Thu Bảo Toàn
> [!CAUTION]
> **Giới hạn kỹ thuật hệ điều hành Windows**: Trên Windows, các directory junction và symbolic link không có cơ chế cưỡng chế quyền chỉ đọc (read-only enforcement) ở cấp OS nếu không can thiệp thay đổi danh sách kiểm soát quyền truy cập (ACL) của hệ số tệp. Tuy nhiên, việc can thiệp sửa đổi ACL trên thư mục repository gốc là **hoàn toàn bị cấm**.

Do đó:
- Cơ chế cách ly thời gian chạy của các thư mục chia sẻ (`src/`, `public/`, `node_modules/`, `scripts/`) được phân loại minh bạch là: **`NOT VERIFIED / PROPOSED_NOT_IMPLEMENTED`** cho tới khi runner offline được phát triển và kiểm chứng thực tế.
- **Hợp đồng nghiệm thu bảo toàn mã nguồn (Preservation Acceptance Contract)**: Sau khi chạy bất kỳ quy trình kiểm thử nào, hệ thống bắt buộc phải thực thi lệnh kiểm tra tự động `git status --porcelain` và rà soát mã băm SHA-256 trên toàn bộ 252 tệp trong `src/`. Bất kỳ thay đổi nào (dù chỉ 1 byte) đều cấu thành lỗi vi phạm hợp đồng và hủy bỏ kết quả chạy.

### 2.3. Hợp Đồng Đường Dẫn Tuyệt Đối (Absolute Path Contract)
Toàn bộ các biến đường dẫn môi trường phục vụ đợt chạy bắt buộc phải được chuẩn hóa thành **đường dẫn tuyệt đối** gắn liền với `runId`:
```text
runId       = "p7-synth-run-" + timestamp
repoRoot    = "D:\VAB AI"
runRoot     = "D:\VAB AI\work\phase7\runs\{runId}"
appRoot     = "D:\VAB AI\work\phase7\runs\{runId}\app-root"
storageRoot = "D:\VAB AI\work\phase7\runs\{runId}\storage"      <-- BẮT BUỘC TUYỆT ĐỐI
logsDir     = "D:\VAB AI\work\phase7\runs\{runId}\logs"
reportsDir  = "D:\VAB AI\work\phase7\runs\{runId}\reports"
```

Phân tích thuần túy theo [local-object-storage.ts:8](file:///d:/VAB%20AI/src/modules/files/infrastructure/local-object-storage.ts#L8):
```typescript
const root = path.resolve(process.env.OBJECT_STORAGE_LOCAL_ROOT ?? path.join(process.cwd(), ".data", "storage"));
```
Khi gán `OBJECT_STORAGE_LOCAL_ROOT="D:\VAB AI\work\phase7\runs\{runId}\storage"`:
- Seed chạy tại `cwd = "D:\VAB AI"` $\rightarrow$ `path.resolve` trả về: `D:\VAB AI\work\phase7\runs\{runId}\storage`.
- Server chạy tại `cwd = "D:\VAB AI\work\phase7\runs\{runId}\app-root"` $\rightarrow$ `path.resolve` trả về: `D:\VAB AI\work\phase7\runs\{runId}\storage`.
$\rightarrow$ **Hoàn toàn trùng khớp 100% byte-for-byte** bất kể `cwd` của tiến trình con! (Chi tiết kiểm chứng tại [path-consistency-evidence.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight04/path-consistency-evidence.json)).

---

## 3. Cổng Kiểm Tra Tiền Lệnh Chung & Định Tuyến Playwright (Khép Kín PFI-01)

### 3.1. Hợp Đồng Cổng Kiểm Tra Tiền Lệnh Chung (Common Gate Contract)
Tất cả các bước (từ Bước 01 đến Bước 12) thực hiện kết nối, ghi tệp, chạy tiến trình hoặc dọn dẹp đều bắt buộc phải tham chiếu và vượt qua một cổng kiểm tra chung duy nhất: **`COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`**.

```mermaid
flowchart TD
    CMD["Lệnh Bước n (Step 01..12)"] --> GATE["COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE"]
    
    subgraph GATE_CHECKS ["Các Kiểm Tra Bắt Buộc Tại Gate"]
        G1["Kiểm tra DSN Invariant<br/>(127.0.0.1:15432/vab_integration_synthetic)"]
        G2["Kiểm tra Port Bảo Vệ<br/>(Host 5432 == OUT_OF_SCOPE)"]
        G3["Chuẩn hóa & Bao Hàm Đường Dẫn Tuyệt Đối<br/>(path.resolve bên trong runRoot, cấm '..')"]
        G4["Xác Thực Quyền Sở Hữu runId<br/>(Container & PID phải mang nhãn runId)"]
    end
    
    GATE --> G1
    GATE --> G2
    GATE --> G3
    GATE --> G4
    
    G1 & G2 & G3 & G4 -->|Tất Cả Thỏa Mãn| EXEC["Cho Phép Thực Thi Tiến Trình"]
    G1 & G2 & G3 & G4 -->|Bất Kỳ Vi Phạm| ABORT["Hủy Lệnh Ngay Lập Tức (Exit Code 1)"]
```

Quy tắc cổng kiểm tra:
1. **Kiểm tra DSN nghiêm ngặt**:
   `DATABASE_URL` bắt buộc phải khớp chính xác 100%:
   `postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic`
   Bất kỳ DSN nào trỏ vào cổng 5432 hoặc database khác lập tức bị chặn với exit code 1.
2. **Bảo vệ cổng host 5432**:
   Cổng 5432 của PostgreSQL 18 trên host đang hoạt động được xác định nghiêm ngặt là **`OUT_OF_SCOPE`**. Gate từ chối mọi yêu cầu kết nối, thăm dò hay tác động lên cổng này.
3. **Cưỡng chế bao hàm đường dẫn tuyệt đối**:
   Mọi đường dẫn đầu ra, ghi log, tệp đối tượng và báo cáo đều được chuẩn hóa qua `path.resolve()`. Nếu đường dẫn không nằm bên trong `{runRoot}` hoặc chứa `..` để vượt cấp ra ngoài, Gate lập tức từ chối thực thi.
4. **Kiểm tra quyền sở hữu runId**:
   Mọi container và tiến trình con được khởi tạo phải gắn nhãn `runId`. Quá trình dừng/xóa/cleanup từ chối tác động lên bất kỳ tiến trình hay container nào không mang đúng nhãn `runId` của phiên chạy hiện tại.

### 3.2. Định Tuyến Đầu Ra & Kiểm Soát Tiến Trình Playwright
Nhằm tránh làm bẩn repository gốc (mặc định Playwright ghi vào `test-results/` tại thư mục hiện hành), các bước chạy kiểm thử Playwright (Bước 09, 10, 11) được thiết lập các tham số CLI và biến môi trường rõ ràng:
- **Thư mục kết quả kiểm thử (Test Results Directory)**:
  Tham số bắt buộc: `--output={reportsDir}/test-results`
- **Bộ báo cáo kép (Dual Reporters)**:
  Tham số bắt buộc: `--reporter=list,json`
- **Định tuyến tệp báo cáo JSON máy đọc (Machine-Readable JSON Report)**:
  Biến môi trường: `PLAYWRIGHT_JSON_OUTPUT_NAME={reportsDir}/{stepId}-results.json`
- **Chuyển hướng luồng I/O tiến trình con (Child Process Redirection)**:
  Tiến trình con ghi stdout trực tiếp vào `{logsDir}/{stepId}-stdout.log` và stderr vào `{logsDir}/{stepId}-stderr.log`.
- **Tệp siêu dữ liệu phiên chạy (Metadata Log)**:
  Mã thoát (exit code), thời gian bắt đầu, thời gian kết thúc và số lượng test pass/fail được ghi lại tại `{logsDir}/{stepId}-meta.json`.

### 3.3. Cơ Chế Dọn Dẹp Có Bảo Vệ & Khẳng Định Trạng Thái Database (Post-Cleanup DB Assertion)
Trong `scripts/clean-test-data.mjs` (xem tại [clean-test-data.mjs:79](file:///d:/VAB%20AI/scripts/clean-test-data.mjs#L79)):
```javascript
} catch (error) {
  console.error("[Clean] Error during synthetic test cleanup:", error);
} finally {
  await sql.end({ timeout: 5 });
}
```
Hàm dọn dẹp bắt lỗi và chỉ in ra `console.error` mà không gán `process.exitCode = 1`. Do đó, nếu xảy ra lỗi kết nối hoặc lỗi câu lệnh SQL, tiến trình vẫn thoát với mã 0 (exit 0).

**Yêu cầu hợp đồng dọn dẹp tại Bước 12**:
1. Lệnh dọn dẹp bắt buộc phải đi qua cổng kiểm tra DSN và kiểm tra quyền sở hữu `runId`.
2. **Không được chỉ dựa vào mã thoát 0** để kết luận dọn dẹp thành công.
3. Bắt buộc phải thực thi một **truy vấn khẳng định trạng thái cơ sở dữ liệu sau dọn dẹp (Post-Cleanup DB Assertion Query)**:
   ```sql
   SELECT 
     (SELECT count(*)::integer FROM temporary_delegations WHERE reason LIKE 'E2E Phase 5D %') AS residual_delegations,
     (SELECT count(*)::integer FROM documents WHERE title LIKE 'Synthetic E2E SOP %') AS residual_docs,
     (SELECT count(*)::integer FROM cases WHERE title = 'E2E identity review' OR title LIKE 'Mobile audit %') AS residual_cases;
   ```
   Bước 12 chỉ được coi là hoàn tất khi cả 3 giá trị trên đều bằng chính xác 0 (`residual_delegations === 0`, `residual_docs === 0`, `residual_cases === 0`).

---

## 4. Bootstrap Backfill & Sự Sẵn Sàng Của Vector Corpus (Khép Kín PFI-02)

### 4.1. Giải Pháp Bootstrap Resolver `--import ./scripts/server-boundary.mjs`
Tại [src/modules/rag/application/embeddings.ts:1](file:///d:/VAB%20AI/src/modules/rag/application/embeddings.ts#L1), module chứa lệnh khai báo:
```typescript
import "server-only";
```
Đây là đánh dấu biên giới của Next.js (compile-time marker). Khi chạy ứng dụng bên trong Next.js server, bundler xử lý chỉ thị này một cách tự nhiên. Tuy nhiên, khi một script độc lập như `scripts/embed-backfill.ts` được thực thi trực tiếp bằng Node.js ngoài môi trường Next.js, Node.js sẽ báo lỗi `ERR_MODULE_NOT_FOUND` do không tìm thấy gói `server-only`.

Dự án đã có sẵn shim giải quyết việc này tại [scripts/server-boundary.mjs](file:///d:/VAB%20AI/scripts/server-boundary.mjs#L1):
```javascript
// CLI-only resolver for Next.js' compile-time server marker; never imported by the app.
import { registerHooks } from "node:module";
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only")
      return {
        url: new URL("./server-boundary-empty.mjs", import.meta.url).href,
        shortCircuit: true
      };
    return nextResolve(specifier, context);
  }
});
```

Do đó, **lệnh thực thi Bước 07 bắt buộc phải là**:
```bash
node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs ./node_modules/tsx/dist/cli.mjs scripts/embed-backfill.ts --fake
```
- Sử dụng đầy đủ 2 shim: `node-os-userinfo-shim.mjs` (cho tương thích Node 24 trên Windows) và `server-boundary.mjs` (cho việc giải quyết `server-only`).
- Sử dụng danh sách môi trường cho phép (clean env allowlist) với DSN an toàn.
- **Tuyệt đối không dùng cờ `--env-file*`** để ngăn chặn việc nạp các tệp env của repository.

### 4.2. Vị Từ Lựa Chọn Chunk & Giới Hạn Của Bộ Đếm `ready > 0`
Như Codex Verdict 03 đã chỉ ra, việc bộ đếm `embed-backfill.ts` trả về `ready > 0` **chưa đủ để khẳng định chunk tài liệu phục vụ cho kịch bản `chat.spec.ts` đã thực sự sẵn sàng**.

Phân tích mã nguồn tại [src/modules/rag/application/embeddings.ts:50-58](file:///d:/VAB%20AI/src/modules/rag/application/embeddings.ts#L50-L58):
```sql
select c.id, c.content, d.title, c.embedding_hash, c.embedding_status from document_chunks c
join document_versions v on v.id=c.document_version_id join documents d on d.id=c.document_id
where d.ai_processing_allowed and v.processing_status='INDEX_READY'
  and v.status='ACTIVE' and d.status='ACTIVE' and c.document_status='ACTIVE'
  and (d.effective_at is null or d.effective_at <= now())
  and (d.expires_at is null or d.expires_at > now())
  and (${provider.external === false} or d.external_ai_processing_allowed)
  and (${options.syntheticOnly !== true} or c.metadata->>'synthetic'='true')
order by c.embedding_updated_at nulls first, c.id limit ...
```
Sau đó, tại dòng 98:
```sql
update document_chunks c set embedding=${JSON.stringify(vector)}::vector, embedding_status='READY',
embedding_model=${model}, embedding_provider=${name}, embedding_dimensions=1536, embedding_updated_at=now()
from document_versions v, documents d where c.id=${row.id}::uuid ...
```

Để kịch bản `chat.spec.ts:10` (`"How do I verify identity evidence?"`) có thể trích xuất chính xác tài liệu và hiển thị huy hiệu trích dẫn với trạng thái `data-grounding-status="STRONG"`, chunk tài liệu sau bắt buộc phải ở trạng thái sẵn sàng:
- **Tài liệu mục tiêu**: `"Customer identity verification SOP"` (mã tài liệu: `30000000-0000-4000-8000-000000000001`).
- **Phiên bản hoạt động (ACTIVE Version)**: mã `40000000-0000-4000-8000-000000000002` (chứa nội dung: `# Identity verification\n\nVerify identity evidence, record the control outcome...`).

### 4.3. Bước Xác Thực Sẵn Sàng Vector Corpus (Bước 07B - PROPOSED_NOT_IMPLEMENTED)
Kế hoạch bổ sung Bước 07B thực hiện kiểm tra cơ sở dữ liệu qua script xác thực chuyên biệt (`scripts/verify-backfill-readiness.mjs` - được đánh dấu rõ ràng là `PROPOSED_NOT_IMPLEMENTED`), thẩm tra đủ **6 vị từ bắt buộc**:

```sql
SELECT 
  c.id AS chunk_id,
  c.embedding_status,
  c.embedding_provider,
  c.embedding_model,
  c.embedding_dimensions,
  format_type(a.atttypid, a.atttypmod) AS vector_type,
  d.id AS document_id,
  d.title,
  d.status AS document_status,
  d.ai_processing_allowed,
  v.id AS version_id,
  v.status AS version_status,
  v.processing_status
FROM document_chunks c
JOIN document_versions v ON v.id = c.document_version_id
JOIN documents d ON d.id = c.document_id
LEFT JOIN pg_attribute a ON a.attrelid = 'document_chunks'::regclass AND a.attname = 'embedding'
WHERE d.id = '30000000-0000-4000-8000-000000000001'::uuid
  AND v.status = 'ACTIVE'
  AND c.document_status = 'ACTIVE';
```

**6 Vị Từ Khẳng Định (Predicates)**:
1. `c.document_status === 'ACTIVE'` (Chunk tài liệu tồn tại và đang hoạt động).
2. `c.embedding_status === 'READY'` (Trạng thái vector đã được tạo thành công).
3. `c.embedding_provider === 'fake'` (Khớp với nhà cung cấp embedding giả lập).
4. `c.embedding_model === 'deterministic-hash-v1'` (Khớp với mô hình embedding giả lập).
5. `vector_type === 'vector(1536)'` (Trường embedding được pgvector định dạng đúng 1536 chiều).
6. `backfillCounts.failed === 0` (Bộ đếm backfill không có lỗi; ở lượt seed mới yêu cầu `ready > 0 && failed === 0`, ở lượt chạy lại yêu cầu `failed === 0`).

> [!IMPORTANT]
> **Ràng buộc tiên quyết**: Cả Bước 08 (Khởi động App Server) và Bước 09 (Chạy Chat Smoke) đều khai báo tường minh rằng **Bước 07B là điều kiện tiên quyết bắt buộc**. Nếu Bước 07B không đạt, server và test runner sẽ không được phép khởi chạy.

---

## 5. Danh Tính & Xác Thực Hồ Sơ B (Profile B Auth & Personas)

### 5.1. Thiết Lập Hồ Sơ B Xác Thực Cơ Sở Dữ Liệu
Kế hoạch chọn **Hồ sơ B (Profile B: DB-Backed Credentials)** làm cấu hình chính cho đợt chạy tích hợp:
- **Biến môi trường**: `ENABLE_DEMO_AUTH="false"`.
- **Cơ chế xác thực**:
  - So khớp mật khẩu với mã băm `bcrypt` (`passwordHash`) trong bảng `users`.
  - Kiểm tra trạng thái hoạt động `status === 'ACTIVE'`.
  - So khớp phiên làm việc `sessionVersion` trong cookie với `users.sessionVersion`.
  - Nạp vai trò từ bảng `user_roles` và phòng ban từ bảng `user_departments`.

### 5.2. Tình Trạng Định Nghĩa Các Persona Trong Dữ Liệu Seed
Đính chính trạng thái kiểm kê từ `preflight-inventory.json`:
- **`employee@demo.local`**:
  - Trạng thái định nghĩa: **`DEFINED_IN_BASE_SEED_WITH_PASSWORD_HASH`** (Được định nghĩa trong `scripts/seed.ts` với mật khẩu `DemoOnly!2026`).
  - Trạng thái DB trước khi chạy: `UNSEEDED_IN_PREFLIGHT` (chưa có trong DB, sẽ xuất hiện sau khi thực thi Bước 05).
  - Vai trò: `EMPLOYEE`, Phòng ban: `OPERATIONS`.
- **`admin@demo.local`**:
  - Trạng thái định nghĩa: **`DEFINED_IN_BASE_SEED_WITH_PASSWORD_HASH`** (Được định nghĩa trong `scripts/seed.ts` với mật khẩu `DemoOnly!2026`).
  - Trạng thái DB trước khi chạy: `UNSEEDED_IN_PREFLIGHT` (chưa có trong DB, sẽ xuất hiện sau khi thực thi Bước 05).
  - Vai trò: `ADMIN`, Phòng ban: `ADMIN`.
- **`sysadmin@demo.local`**:
  - Trạng thái định nghĩa: **`DEFINED_IN_PHASE5B_SEED_WITHOUT_PASSWORD_HASH`** (Được định nghĩa trong `scripts/seed-data.ts:20` nhưng trường `passwordHash` bị bỏ trống / null).
  - **Trạng thái**: **`BLOCKED_DEFERRED_UNTIL_SEED_REVIEWED`**. Không thể đăng nhập qua Profile B nếu không có bước bổ sung password hash vào seed.

### 5.3. Chiến Lược Cho Test Admin Smoke (Bước 10)
- Tệp test cũ `e2e/admin.spec.ts:33` yêu cầu đăng nhập bằng `sysadmin@demo.local` $\rightarrow$ Tạm hoãn (DEFERRED) do phụ thuộc vào tài khoản sysadmin chưa có password hash.
- Đề xuất tạo một tệp kiểm thử mới phục vụ riêng cho Phase 7: `e2e/admin-phase7-smoke.spec.ts` (đánh dấu `PROPOSED_NOT_IMPLEMENTED`), sử dụng tài khoản `admin@demo.local` để kiểm tra trang tổng quan `/app/admin`.

---

## 6. Sổ Tay Lệnh Thực Thi 12 Bước (Revised 12-Step Runbook)

Toàn bộ các bước dưới đây đều ở trạng thái **`executed: false`** (chưa thực thi lệnh nào). Mọi bước đều liên kết tới `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`.

```mermaid
flowchart TD
    subgraph PHASE_0 ["Phase 0: Hạ Tầng Cụm Synthetic"]
        S01["Bước 01: Khởi động container Postgres 17 + pgvector (Port 15432)"]
        S02["Bước 02: Kiểm tra kết nối TCP & pg_available_extensions ('vector')"]
    end

    subgraph PHASE_1 ["Phase 1: Migration Lược Đồ"]
        S03["Bước 03: Chạy Drizzle Migrations (0000 - 0008)"]
        S04["Bước 04: Thẩm tra bảng, cột vector(1536) & unique partial index"]
    end

    subgraph PHASE_2 ["Phase 2: Dữ Liệu Mẫu & Vector Backfill"]
        S05["Bước 05: Seed dữ liệu nền (Users có passwordHash, Docs, Storage)"]
        S06["Bước 06: Seed dữ liệu Phase 5B (Org tree, Policies)"]
        S07["Bước 07: Backfill vector giả lập (--fake, --import server-boundary.mjs)"]
        S07B["Bước 07B: Thẩm tra vector corpus SOP & 6 vị từ (PROPOSED)"]
    end

    subgraph PHASE_3 ["Phase 3: Vòng Đời Server Phân Lập"]
        S08["Bước 08: Khởi chạy Next.js Server trong appRoot (Fork + IPC)"]
    end

    subgraph PHASE_4 ["Phase 4: Kiểm Thử Hành Trình Lõi"]
        S09["Bước 09: Hành trình 1 - Chat & Grounded Answer Smoke"]
        S10["Bước 10: Hành trình 2 - Admin Overview Smoke (admin@demo.local)"]
        S11["Bước 11: Hành trình 3 - Phân quyền & Chặn truy cập Smoke"]
    end

    subgraph PHASE_5 ["Phase 5: Thu Hồi & Dọn Dẹp"]
        S12["Bước 12: Tắt server (IPC), Dọn test data, Assert DB, Xóa container, Kiểm tra bảo toàn"]
    end

    S01 --> S02 --> S03 --> S04 --> S05 --> S06 --> S07 --> S07B --> S08 --> S09 --> S10 --> S11 --> S12
```

### Chi Tiết Từng Bước:

#### Bước 01: Khởi Động Container Cụm Synthetic
- **Gate Contract**: `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`
- **Lệnh đề xuất**:
  ```powershell
  docker run -d --name vab-synth-{runId} --label owner=vab-test-runner --label runId={runId} -p 127.0.0.1:15432:5432 -e POSTGRES_DB=vab_integration_synthetic -e POSTGRES_USER=vab_test_runner -e POSTGRES_PASSWORD=SyntheticDevOnly!2026 pgvector/pgvector:pg17
  ```
- **Điều kiện dừng**: Container ID được lưu tại `work/phase7/runs/{runId}/container-id.txt`; lệnh `docker inspect` xác nhận trạng thái `running` và nhãn `runId == '{runId}'`.
- **Trạng thái**: `NOT_READY (Docker CLI missing on PATH)` | `executed: false`.

#### Bước 02: Xác Minh Extension Vector Khả Dụng
- **Gate Contract**: `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`
- **Lệnh đề xuất**: `node scripts/check-database.mjs`
- **Biến môi trường**: Allowlist tường minh với DSN trỏ cổng 15432.
- **Điều kiện dừng**: JSON in ra có đủ 9 trường; khẳng định `connected === true` và `vectorAvailable === true`.
- **Trạng thái**: `DEPENDS_ON_STEP_01` | `executed: false`.

#### Bước 03: Áp Dụng Migration Lược Đồ
- **Gate Contract**: `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`
- **Lệnh đề xuất**: `node scripts/migrate.mjs`
- **Điều kiện dừng**: Mã thoát 0 và output chứa chuỗi `"Database migrations completed."`.
- **Trạng thái**: `DEPENDS_ON_STEP_02` | `executed: false`.

#### Bước 04: Thẩm Tra Lược Đồ Sau Migration
- **Gate Contract**: `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`
- **Lệnh đề xuất**: `node scripts/check-database.mjs`
- **Điều kiện dừng**: JSON in ra khẳng định `vectorInstalled === true`, `vectorColumnValid === true`, và `activeVersionIndexExists === true`.
- **Trạng thái**: `DEPENDS_ON_STEP_03` | `executed: false`.

#### Bước 05: Seed Dữ Liệu Nền (Base Data)
- **Gate Contract**: `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`
- **Lệnh đề xuất**:
  ```powershell
  node --import ./scripts/node-os-userinfo-shim.mjs ./node_modules/tsx/dist/cli.mjs scripts/seed.ts
  ```
- **Biến môi trường**: Allowlist với `OBJECT_STORAGE_LOCAL_ROOT="D:\VAB AI\work\phase7\runs\{runId}\storage"`.
- **Điều kiện dừng**: Mã thoát 0; các tệp tài liệu được ghi vào đúng thư mục storage của runId; kiểm tra khẳng định không có tệp nào bị ghi vào `.data/storage/` của repo gốc.
- **Trạng thái**: `DEPENDS_ON_STEP_04` | `executed: false`.

#### Bước 06: Seed Cấu Trúc Tổ Chức & RBAC (Phase 5B)
- **Gate Contract**: `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`
- **Lệnh đề xuất**:
  ```powershell
  node --import ./scripts/node-os-userinfo-shim.mjs ./node_modules/tsx/dist/cli.mjs scripts/seed-phase5b.ts
  ```
- **Điều kiện dừng**: Mã thoát 0 và output chứa `"Phase 5B seed completed successfully"`.
- **Trạng thái**: `DEPENDS_ON_STEP_05` | `executed: false`.

#### Bước 07: Backfill Fake Embeddings Cho Chunks
- **Gate Contract**: `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`
- **Lệnh đề xuất**:
  ```powershell
  node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs ./node_modules/tsx/dist/cli.mjs scripts/embed-backfill.ts --fake
  ```
- **Yêu cầu kỹ thuật**: Sử dụng `--import ./scripts/server-boundary.mjs` để xử lý `server-only` ngoài Next.js.
- **Điều kiện dừng**: Mã thoát 0 và output JSON có `failed === 0` và `ready > 0` (ở lượt seed mới).
- **Trạng thái**: `DEPENDS_ON_STEP_05` | `executed: false`.

#### Bước 07B: Xác Thực Sẵn Sàng Vector Corpus & 6 Vị Từ (Mới)
- **Gate Contract**: `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`
- **Lệnh đề xuất**:
  ```powershell
  node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs scripts/verify-backfill-readiness.mjs
  ```
- **Mục đích**: Thẩm tra chunk tài liệu `"Customer identity verification SOP"` thỏa mãn cả 6 vị từ vector và corpus trước khi cho phép server/test chạy.
- **Điều kiện dừng**: JSON in ra có `sopChunkReady === true`, `vectorTypeValid === true`, và `predicatesSatisfied === true`.
- **Trạng thái**: `PROPOSED_NOT_IMPLEMENTED` | `executed: false`.

#### Bước 08: Khởi Động Isolated App Server
- **Gate Contract**: `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`
- **Cơ chế**: Fork tiến trình con thực thi `scripts/playwright-server.mjs` từ thư mục `appRoot` đã được chuẩn bị bản sao config và liên kết mã nguồn.
- **Điều kiện tiên quyết**: Bước 07 và Bước 07B đã hoàn tất và kiểm chứng thành công.
- **Điều kiện dừng**: Thăm dò HTTP GET `http://127.0.0.1:3000/login` trả về mã 200 trong vòng 30 giây; PID được lưu tại `server.pid`.
- **Trạng thái**: `PROPOSED_NOT_IMPLEMENTED` | `executed: false`.

#### Bước 09: Thực Thi Kịch Bản Chat Smoke (Hành Trình 1)
- **Gate Contract**: `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`
- **Lệnh đề xuất**:
  ```powershell
  node ./node_modules/@playwright/test/cli.js test e2e/chat.spec.ts:2 --project=chromium --output=D:\VAB AI\work\phase7\runs\{runId}\reports\test-results --reporter=list,json
  ```
- **Biến môi trường**: Bổ sung `PLAYWRIGHT_JSON_OUTPUT_NAME="D:\VAB AI\work\phase7\runs\{runId}\reports\step-09-results.json"`.
- **Điều kiện dừng**: Số lượng test: Selected: 1, Executed: 1, Passed: 1, Skipped: 0. Mã thoát 0.
- **Trạng thái**: `DEPENDS_ON_STEP_08` | `executed: false`.

#### Bước 10: Thực Thi Kịch Bản Admin Smoke (Hành Trình 2)
- **Gate Contract**: `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`
- **Lệnh đề xuất**:
  ```powershell
  node ./node_modules/@playwright/test/cli.js test e2e/admin-phase7-smoke.spec.ts --project=chromium --output=D:\VAB AI\work\phase7\runs\{runId}\reports\test-results --reporter=list,json
  ```
- **Biến môi trường**: Bổ sung `PLAYWRIGHT_JSON_OUTPUT_NAME="D:\VAB AI\work\phase7\runs\{runId}\reports\step-10-results.json"`.
- **Đối tượng kiểm thử**: `admin@demo.local` (có password hash hợp lệ).
- **Điều kiện dừng**: Selected: 1, Executed: 1, Passed: 1, Skipped: 0. Mã thoát 0.
- **Trạng thái**: `PROPOSED_NOT_IMPLEMENTED` | `executed: false`.

#### Bước 11: Thực Thi Kịch Bản Guard Smoke (Hành Trình 3)
- **Gate Contract**: `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`
- **Lệnh đề xuất**:
  ```powershell
  node ./node_modules/@playwright/test/cli.js test e2e/auth.spec.ts:15 e2e/documents.spec.ts:78 --project=chromium --output=D:\VAB AI\work\phase7\runs\{runId}\reports\test-results --reporter=list,json
  ```
- **Biến môi trường**: Bổ sung `PLAYWRIGHT_JSON_OUTPUT_NAME="D:\VAB AI\work\phase7\runs\{runId}\reports\step-11-results.json"`.
- **Điều kiện dừng**: Selected: 2, Executed: 2, Passed: 2, Skipped: 0. Mã thoát 0.
- **Trạng thái**: `DEPENDS_ON_STEP_08` | `executed: false`.

#### Bước 12: Dọn Dẹp, Tắt Server & Khẳng Định Bảo Toàn
- **Gate Contract**: `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`
- **Trình tự thực thi**:
  1. Gửi thông điệp IPC `{ type: 'shutdown' }` tới server process, chờ bắt sự kiện exit (thời hạn 15 giây; nếu quá hạn mới dùng `kill()` trên đúng PID đã ghi nhận).
  2. Thực thi hàm `cleanSyntheticTestData()` với DSN an toàn.
  3. **Thực thi truy vấn khẳng định DB sau cleanup**: Xác nhận `residual_delegations === 0`, `residual_docs === 0`, `residual_cases === 0`.
  4. Xác thực container ID mang nhãn `runId` và gỡ bỏ: `docker stop <id>; docker rm -v <id>`.
  5. Kiểm tra cổng loopback 15432 đã đóng.
  6. Khẳng định cổng host 5432 hoàn toàn không bị ảnh hưởng.
  7. **Kiểm tra bảo toàn**: Chạy lệnh kiểm tra `git status --porcelain` trên repository gốc, khẳng định 0 tệp nào bị thay đổi.
- **Điều kiện dừng**: Tiến trình server đã tắt, dữ liệu rác trong DB bằng 0, container đã xóa, cổng 15432 đã đóng, cổng 5432 nguyên vẹn, working tree git sạch sẽ.
- **Trạng thái**: `PROPOSED_NOT_IMPLEMENTED` | `executed: false`.

---

## 7. Phân Định Thẩm Quyền & Bước Đi Tối Thiểu Tiếp Theo

### 7.1. Phân Định Giữa Kế Hoạch & Quyền Thực Thi
Việc hoàn thành tài liệu kế hoạch này (`Plan04`) và các tệp manifest trong `work/phase7/local-integration-preflight04/` nhằm mục đích thiết kế kiến trúc và chuẩn bị phương án kỹ thuật đầy đủ để phục vụ thẩm định. **Bản kế hoạch này KHÔNG đồng nghĩa với việc cấp quyền thực thi các lệnh trong kế hoạch.**

Các hành động sau tiếp tục bị nghiêm cấm trong lượt này:
- Không cài đặt Docker hoặc chạy lệnh khởi động container.
- Không kết nối hoặc gửi lệnh tới PostgreSQL host (cổng 5432).
- Không chạy migrate, seed, backfill hay start server Next.js.
- Không chạy bất kỳ test Playwright nào.
- Không sửa đổi bất kỳ byte nào trong 252 tệp mã nguồn `src/`.

### 7.2. Bước Đi Tối Thiểu Đề Xuất Tiếp Theo
Bước đi kỹ thuật tối thiểu tiếp theo (khi được cấp quyền) là:
1. **Hiện thực hóa và kiểm chứng offline bộ adapter & guards (`PROPOSED_NOT_IMPLEMENTED`)**:
   - Viết module launcher kiểm soát tiến trình server qua IPC (`scripts/playwright-server-launcher.mjs`).
   - Viết module Gate Contract (`scripts/pre-command-guard.mjs`) kiểm tra tính bao hàm đường dẫn tuyệt đối và DSN.
   - Viết script kiểm tra vector corpus (`scripts/verify-backfill-readiness.mjs`).
   - Viết tệp test Playwright cho admin (`e2e/admin-phase7-smoke.spec.ts`).
   - Kiểm tra cú pháp tĩnh (syntax/dry-run) của các adapter này mà không chạm vào DB hay daemon host.
2. Bàn giao cho người dùng và reviewer kiểm tra trước khi tiến hành cài đặt môi trường chạy thực tế.

---

## 8. Danh Mục Hồ Sơ Bàn Giao & Khẳng Định Bảo Toàn Mã Nguồn

### 8.1. Các Hồ Sơ Tạo Mới Trong Lượt Fix03
Toàn bộ các tệp phục vụ lượt preflight Fix03 được lưu trữ tập trung tại thư mục `work/phase7/local-integration-preflight04/`:
1. [docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_04.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_04.md): Báo cáo preflight và kế hoạch thực thi chi tiết Revision 04.
2. [work/phase7/local-integration-preflight04/command-plan-manifest.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight04/command-plan-manifest.json): Manifest kế hoạch 12 bước, tích hợp `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`, copy configs, định tuyến Playwright và khẳng định sau cleanup.
3. [work/phase7/local-integration-preflight04/preflight-inventory.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight04/preflight-inventory.json): Bảng kiểm kê hạ tầng, cổng mạng, Docker, WSL, 9 trường của `check-database.mjs`, và tình trạng định nghĩa 3 personas.
4. [work/phase7/local-integration-preflight04/e2e-specs-detailed.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight04/e2e-specs-detailed.json): Bảng chi tiết 34 test cases hiện có trong `e2e/`, phân loại persona và các inherited skips.
5. [work/phase7/local-integration-preflight04/path-consistency-evidence.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight04/path-consistency-evidence.json): Bằng chứng toán học về sự đồng nhất đường dẫn tuyệt đối bất kể `cwd`.
6. [work/phase7/local-integration-preflight04/static-compatibility-map.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight04/static-compatibility-map.json): Bảng tương thích tĩnh giữa các route Phase 7 và các component/actions hiện có.
7. [work/phase7/local-integration-preflight04/preservation-check.mjs](file:///d:/VAB%20AI/work/phase7/local-integration-preflight04/preservation-check.mjs): Script kiểm tra bảo toàn mã nguồn.
8. [work/phase7/local-integration-preflight04/preservation-src-hashes.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight04/preservation-src-hashes.json): Bảng băm SHA-256 của toàn bộ 252 tệp mã nguồn.
9. [work/phase7/local-integration-preflight04/preservation-check.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight04/preservation-check.json): Báo cáo đối chiếu khẳng định 252/252 tệp khớp chính xác 100% byte-for-byte với checkpoint.

### 8.2. Khẳng Định Bảo Toàn Mã Nguồn Tuyệt Đối
- **Tổng số tệp mã nguồn trong `src/`**: 252 tệp.
- **Số tệp bị sửa đổi trong lượt này**: **0 tệp**.
- **Đối chiếu với Checkpoint Round 02**: **`EXACT_MATCH`** (252/252 tệp khớp hoàn toàn mã băm SHA-256).
- **Trạng thái**: **`PASS_UNTOUCHED`**.
