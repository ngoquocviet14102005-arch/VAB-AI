# Báo Cáo Preflight Tích Hợp Local & Kế Hoạch Thực Thi (Bản Sửa Fix02 - Revision 03)

**Dự án**: VAB Intelligence — Trợ lý AI Ngân Hàng Số Nội Bộ  
**Mã tài liệu**: `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_03.md`  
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

### 1.2. Giới hạn kỹ thuật lịch sử của Phase 6 Gate & Runner R08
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

## 2. Hợp Đồng Đường Dẫn Tuyệt Đối & Kiến Trúc Cách Ly (Khép Kín PFI-01)

### 2.1. Chốt Hợp Đồng Đường Dẫn Tuyệt Đối (Absolute Path Contract)

Để triệt tiêu hoàn toàn sự sai lệch khi các tiến trình chạy tại các thư mục làm việc (`cwd`) khác nhau, toàn bộ các biến đường dẫn môi trường phục vụ đợt chạy bắt buộc phải được chuẩn hóa thành **đường dẫn tuyệt đối** gắn liền với `runId`:

```text
runId       = "p7-synth-run-" + timestamp
repoRoot    = "D:\VAB AI"
runRoot     = "D:\VAB AI\work\phase7\runs\{runId}"
appRoot     = "D:\VAB AI\work\phase7\runs\{runId}\app-root"
storageRoot = "D:\VAB AI\work\phase7\runs\{runId}\storage"      <-- BẮT BUỘC TUYỆT ĐỐI
logsDir     = "D:\VAB AI\work\phase7\runs\{runId}\logs"
reportsDir  = "D:\VAB AI\work\phase7\runs\{runId}\reports"
```

#### Minh Họa Giải Quyết Đường Dẫn (Path Resolution Demonstration):
Phân tích thuần túy qua thuật toán của Node.js [local-object-storage.ts:8](file:///d:/VAB%20AI/src/modules/files/infrastructure/local-object-storage.ts#L8):
```typescript
const root = path.resolve(process.env.OBJECT_STORAGE_LOCAL_ROOT ?? path.join(process.cwd(), ".data", "storage"));
```
1. **Trường hợp dùng đường dẫn tương đối (Lỗi ở Plan02)**:
   Nếu gán `OBJECT_STORAGE_LOCAL_ROOT="work/phase7/runs/{runId}/storage/"`:
   - Khi seed chạy tại `cwd = "D:\VAB AI"`, `path.resolve` trả về: `D:\VAB AI\work\phase7\runs\{runId}\storage`.
   - Khi server chạy tại `cwd = "D:\VAB AI\work\phase7\runs\{runId}\app-root"`, `path.resolve` trả về: `D:\VAB AI\work\phase7\runs\{runId}\app-root\work\phase7\runs\{runId}\storage`.
   $\rightarrow$ Hai tiến trình trỏ vào hai cây thư mục khác nhau, server không thể đọc tài liệu seed!
2. **Trường hợp chốt đường dẫn tuyệt đối (Chuẩn hóa ở Plan03)**:
   Khi gán `OBJECT_STORAGE_LOCAL_ROOT="D:\VAB AI\work\phase7\runs\{runId}\storage"`:
   - Seed chạy tại `cwd = "D:\VAB AI"` $\rightarrow$ `path.resolve("D:\VAB AI", absolutePath)` trả về chính xác: `D:\VAB AI\work\phase7\runs\{runId}\storage`.
   - Server chạy tại `cwd = "D:\VAB AI\work\phase7\runs\{runId}\app-root"` $\rightarrow$ `path.resolve(appRoot, absolutePath)` trả về chính xác: `D:\VAB AI\work\phase7\runs\{runId}\storage`.
   $\rightarrow$ **Hoàn toàn trùng khớp 100% byte-for-byte** bất kể `cwd` của tiến trình con! (Đã kiểm chứng độc lập tại [path-consistency-evidence.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight03/path-consistency-evidence.json)).

---

### 2.2. Hợp Đồng Kiểm Tra Tiền Lệnh (Pre-Command Guards Contract)

Thay thế regex tiền tố lỏng lẻo (`^work[\\/]phase7...`) bằng thuật toán chuẩn hóa tuyệt đối và đối chiếu phạm vi sở hữu:
```typescript
function validateRunStoragePath(candidatePath: string, runRoot: string, storageRoot: string): boolean {
  const normCandidate = path.resolve(candidatePath);
  const normStorage = path.resolve(storageRoot);
  const normRun = path.resolve(runRoot);

  // 1. Kiểm tra tính bao hàm bên trong đúng thư mục storage của runId hiện tại
  const isInsideStorage = normCandidate === normStorage || normCandidate.startsWith(normStorage + path.sep);
  // 2. Kiểm tra tính bao hàm bên trong runRoot (ngăn chặn traversal ../../)
  const isInsideRunRoot = normCandidate === normRun || normCandidate.startsWith(normRun + path.sep);

  // 3. Nếu ứng dụng có sử dụng junction/symlink: thẩm tra realpath trước khi ghi/xóa
  // const real = fs.realpathSync(normCandidate);

  return isInsideStorage && isInsideRunRoot;
}
```
**Kết quả kiểm tra đối trọng (Counterexample Resistance)**:
- `D:\VAB AI\work\phase7\runs\{runId}\storage\documents\test.pdf` $\rightarrow$ **ACCEPT** (hợp lệ).
- `D:\VAB AI\work\phase7\runs\{runId}\storage\..\..\..\..\outside` $\rightarrow$ Chuẩn hóa thành `D:\VAB AI\work\outside` $\rightarrow$ **REJECT** (từ chối traversal).
- `D:\VAB AI\work\phase7\runs\another-run\storage` $\rightarrow$ Không thuộc `runRoot` của phiên hiện tại $\rightarrow$ **REJECT** (từ chối phiên chạy khác).

---

### 2.3. Recipe AppRoot Cô Lập Có Server Entrypoint

Để Next.js không tự động nạp các tệp `.env*` trong thư mục repo gốc (`loadEnvConfig(dir)`), thư mục `appRoot` (`work/phase7/runs/{runId}/app-root/`) được thiết kế với cấu trúc:
1. **Các liên kết tượng trưng (Symlinks / Junctions)**:
   - `src/` $\rightarrow$ `D:\VAB AI\src`
   - `public/` $\rightarrow$ `D:\VAB AI\public`
   - `node_modules/` $\rightarrow$ `D:\VAB AI\node_modules`
   - `scripts/` $\rightarrow$ `D:\VAB AI\scripts` (**Bắt buộc**: để `node scripts/playwright-server.mjs` có thể nạp tệp server entrypoint và các shim phụ trợ như `node-os-userinfo-shim.mjs`).
   - `package.json`, `next.config.ts`, `tsconfig.json`
2. **Quyền ghi (Writable Boundaries)**:
   - Chỉ cho phép ghi vào: `app-root/.next/` (cache build của Next.js), `{storageRoot}/` (tài liệu tải lên), và `{logsDir}/`.
   - Các tệp cấu hình chia sẻ (`package.json`, `next.config.ts`) được liên kết read-only, **ngăn chặn tuyệt đối việc công cụ Next.js hay dev server ghi ngược vào repo gốc**.
3. **Loại trừ nghiêm ngặt (Excluded Boundaries)**:
   - Tuyệt đối không tạo liên kết tới: `.env`, `.env.local`, `.env.development`, `.env.development.local`, `.git/` hoặc các khóa bí mật cục bộ.
- Trạng thái: **`IMPLEMENTATION_REQUIRED`**.

---

### 2.4. Vòng Đời Windows & Cơ Chế Graceful Shutdown Thực Tế

1. **Bản chất trên Windows**:
   Theo định nghĩa tại `node_modules/@types/node/child_process.d.ts:221`, hàm `ChildProcess.kill("SIGTERM")` trên Windows không gửi tín hiệu POSIX mà kết thúc tiến trình đột ngột (forceful termination). Việc gọi SIGTERM không thể coi là graceful shutdown trên Windows.
2. **Thiết kế Kênh Giao Tiếp Thực Tế (IPC Channel)**:
   Mã nguồn [scripts/playwright-server.mjs:38-42](file:///d:/VAB%20AI/scripts/playwright-server.mjs#L38-L42) đã có sẵn trình lắng nghe IPC:
   ```javascript
   process.on("message", (message) => {
     if (message && typeof message === "object" && message.type === "shutdown") {
       void shutdown();
     }
   });
   ```
   Do đó, launcher đề xuất sẽ khởi chạy máy chủ bằng `child_process.fork()`:
   - `const server = fork("scripts/playwright-server.mjs", [], { cwd: appRoot, env: cleanEnv, stdio: ["ignore", stdoutStream, stderrStream, "ipc"] })`.
   - Lưu PID vào `server.pid`.
3. **Quy trình Shutdown & Tín hiệu Hoàn tất**:
   - Khi cần tắt server: Launcher gửi tin nhắn IPC: `server.send({ type: "shutdown" })`.
   - Hàm `shutdown()` trong server sẽ đóng kết nối (`closeIdleConnections`, `closeAllConnections`), đóng server HTTP và app Next.js, sau đó gọi `process.exit(0)`.
   - **Tín hiệu hoàn tất**: Là sự kiện `exit` của tiến trình con với exit code 0 (không bịa đặt thông điệp `shutdown-ack` không có trong code).
   - **Leo thang cưỡng chế (Escalation)**: Đặt thời hạn chờ (deadline) 15 giây; nếu tiến trình không thoát sau 15 giây, launcher mới gọi `server.kill()` chỉ trên đúng PID được sở hữu.
- Trạng thái: **`IMPLEMENTATION_REQUIRED`**.

---

### 2.5. Hợp Đồng Biến Môi Trường (Child-Env Contract)

Môi trường thực thi của mọi tiến trình con được phân tách thành hai phần minh bạch:
1. **Biến Ứng Dụng Cho Phép (Application Allowlist - 15 biến)**:
   `NODE_ENV=development`, `PORT=3000`, `APP_URL=http://127.0.0.1:3000`, `DATABASE_URL=postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic`, `OBJECT_STORAGE_LOCAL_ROOT=D:\VAB AI\work\phase7\runs\{runId}\storage`, `ENABLE_DEMO_AUTH=false`, `AI_PROVIDER=fake`, `AI_MODEL=deterministic-grounded-v1`, `EMBEDDING_PROVIDER=fake`, `EMBEDDING_MODEL=deterministic-hash-v1`, `LIVE_AI_ENABLED=false`, `OBSERVABILITY=off`, `AUTH_SECRET=e2e-only-secret-that-is-at-least-32-characters-long`, `AUTH_COOKIE_NAME=vab_session`, `E2E_LOGIN_RATE_LIMIT=100`.
2. **Biến Hệ Điều Hành Windows Tối Thiểu (Windows Runtime Minimal - 5 biến)**:
   `SystemRoot` (bắt buộc để nạp DLL hệ thống), `PATHEXT`, `TEMP`, `TMP`, `COMSPEC`.
- Toàn bộ các biến môi trường khác của máy chủ, token cloud và tệp `.env*` bị loại bỏ 100%.

---

## 3. Khép Kín Schema, Lệnh Bootstrap & Chốt Profile Chạy Đầu Tiên (Khép Kín PFI-02)

### 3.1. Đồng Bộ Đầu Ra của `scripts/embed-backfill.ts`

Trong mã nguồn [embeddings.ts:59,121](file:///d:/VAB%20AI/src/modules/rag/application/embeddings.ts#L59) và [embed-backfill.ts:9](file:///d:/VAB%20AI/scripts/embed-backfill.ts#L9), đối tượng kết quả trả về có cấu trúc:
```json
{
  "ready": 4,
  "skipped": 0,
  "failed": 0
}
```
**Không hề tồn tại trường `processed`.**  
Do đó, tiêu chí nghiệm thu (acceptance predicates) được chuẩn hóa:
- Đối với lần seed mới (fresh seed): `output.failed === 0 AND output.ready > 0`.
- Đối với lần chạy lại (rerun): `output.failed === 0`.
- Không tự suy diễn toàn bộ chunk PENDING sẽ READY nếu không thỏa mãn điều kiện eligible chunks (độ dài ký tự, trạng thái tài liệu ACTIVE, định dạng phân đoạn).

---

### 3.2. Đồng Bộ Đầu Ra của `scripts/check-database.mjs`

Trong mã nguồn [check-database.mjs:90-101](file:///d:/VAB%20AI/scripts/check-database.mjs#L90-L101), đối tượng JSON xuất ra gồm đúng 9 trường:
```json
{
  "connected": true,
  "serverMajor": 18,
  "vectorAvailable": true,
  "vectorInstalled": true,
  "vectorColumnValid": true,
  "activeVersionIndexExists": true,
  "phase47UsageColumnsExist": false,
  "phase473RoutingColumnsExist": false,
  "syntheticReadyVectorSpaces": []
}
```
**Các trường `chunksTableExists` và `versionsTableExists` không xuất hiện trong JSON.** (Chúng chỉ là biến trung gian truy vấn trong script).  
Kế hoạch Plan03 loại bỏ hoàn toàn 2 trường này khỏi prose, bảng biểu và manifest, đồng bộ bộ vị từ cấu trúc:
- **Tiền migration**: `output.connected === true AND output.vectorAvailable === true`.
- **Hậu migration**: `output.connected === true AND output.vectorInstalled === true AND output.vectorColumnValid === true AND output.activeVersionIndexExists === true`.

---

### 3.3. Lệnh Bootstrap Node / local tsx Sạch

Các lệnh seed trong `package.json` sử dụng cờ `--env-file*` nạp `.env` tự động. Để đảm bảo môi trường cách ly:
- Lệnh thực thi được chuẩn hóa sử dụng trực tiếp binary Node và tsx cục bộ đã cài đặt:
  ```powershell
  node --import ./scripts/node-os-userinfo-shim.mjs ./node_modules/tsx/dist/cli.mjs scripts/seed.ts
  ```
- Không sử dụng lệnh `npx` (để tránh rủi ro tự động tải gói từ npm registry).
- Không truyền cờ `--env-file` hoặc `--env-file-if-exists`.

---

### 3.4. Chốt Profile Chạy Đầu Tiên: DB-Backed Authentication (`ENABLE_DEMO_AUTH="false"`)

Nhằm khắc phục tình trạng "false integration PASS" do fallback của Profile A, đợt kiểm thử tích hợp đầu tiên được chốt thực thi trên **Profile B (DB-Backed Credentials & Session)**:
1. **Thiết lập môi trường**: `ENABLE_DEMO_AUTH="false"`.
2. **Tài khoản sử dụng**:
   - `employee@demo.local` (An Nguyễn - OPERATIONS): Đã có sẵn bản ghi trong `users` và trường `passwordHash` hợp lệ (bcrypt hash của `"DemoOnly!2026"`) từ `scripts/seed.ts`. Sẵn sàng cho Journey 1 và Journey 3.
   - `admin@demo.local` (Linh Phạm - IT): Đã có sẵn bản ghi trong `users` và trường `passwordHash` hợp lệ từ `scripts/seed.ts`.
3. **Xử lý tài khoản `sysadmin@demo.local` (Hoãn bài test cũ)**:
   - Trong `scripts/seed-phase5b.ts` ([seed-data.ts:1165-1172](file:///d:/VAB%20AI/src/modules/authorization/infrastructure/seed-data.ts#L1165-L1172)), `sysadmin` được chèn với `passwordHash: null`. Do đó ở Profile B, `sysadmin` không thể đăng nhập bằng mật khẩu.
   - **Quyết định phạm vi**: Bài test cũ `e2e/admin.spec.ts:33` (yêu cầu sysadmin login) được chuyển sang trạng thái **`BLOCKED / DEFERRED`** cho đến khi có fixture/seed password cho sysadmin được thẩm định và phê duyệt.
   - **Đề xuất mới cho Journey 2**: Đề xuất xây dựng một bài test smoke mới `e2e/admin-phase7-smoke.spec.ts` sử dụng tài khoản `admin@demo.local` (đã có password hash) để kiểm tra trang tổng quan quản trị Phase 7. Bài test này được ghi nhận trạng thái **`PROPOSED_NOT_IMPLEMENTED`**.
4. **Phân biệt ranh giới từ chối**:
   - Hàm `authorizeApi`: Trả về 401 (`Authentication required.`) hoặc 403 (`You do not have permission.`) kèm audit log `PERMISSION_DENIED`.
   - Lớp kiểm tra nguồn gốc (`origin-guard`): Là guard riêng biệt trên từng route handler, không thuộc bên trong `authorizeApi`.

---

## 4. Khép Kín Kế Thừa Skip & Nghiệm Thu Đúng Selected IDs (Khép Kín PFI-03)

### 4.1. Khắc Phục Lỗi Bỏ Sót Inherited Skips trong `documents.spec.ts`

Trong mã nguồn [e2e/documents.spec.ts:21-22](file:///d:/VAB%20AI/e2e/documents.spec.ts#L21-L22):
```typescript
test.describe("Phase 2 document administration", () => {
  test.skip(!databaseConfigured, "DATABASE_URL and the Phase 2 seed are required");

  test("Admin uploads, creates a version, and activates it", ...);       // line 24
  test("Employee cannot read or download the restricted security document", ...); // line 78
  test("Credit employee is isolated from Operations and restricted IT documents", ...); // line 106
});
```
Cả 3 test cases này kế thừa trực tiếp điều kiện skip tĩnh `!databaseConfigured` từ khối `describe`.  
Catalog [e2e-specs-detailed.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight03/e2e-specs-detailed.json) đã được cập nhật chính xác: ghi nhận `databaseSkip: true` và `inheritedSkips: ["test.skip(!databaseConfigured, ...);"]` cho cả 3 test cases.

---

### 4.2. Nghiệm Thu Nghiêm Ngặt Theo Selected Identities

Đối với Bước 11 (`STEP-11-EXECUTE-JOURNEY-03-GUARD-SMOKE`):
- Lệnh thực thi:
  ```powershell
  node ./node_modules/@playwright/test/cli.js test e2e/auth.spec.ts:15 e2e/documents.spec.ts:78 --project=chromium --reporter=list
  ```
- **Ràng buộc môi trường**: Biến `DATABASE_URL` bắt buộc phải được truyền vào cả tiến trình Playwright CLI runner (để `databaseConfigured` là `true`), ngăn chặn việc test `documents.spec.ts:78` bị bỏ qua (skipped).
- **Tiêu chuẩn nghiệm thu chính xác**:
  - `selected`: **2**
  - `executed`: **2**
  - `passed`: **2**
  - `skipped`: **0**
  - Mọi kết quả zero-selection (không chọn được test nào), retries hoặc flaky đều được xác định dứt khoát là **FAIL**.

---

### 4.3. Sửa Bản Đồ Tương Thích Giao Diện MAP-05 Chuẩn Xác

Trong [chat.spec.ts:15-16](file:///d:/VAB%20AI/e2e/chat.spec.ts#L15-L16):
- Lệnh kiểm tra: `await page.getByTestId("citation").first().click();`
- Kỳ vọng mở: `await expect(page.getByRole("complementary", { name: "Trình xem nguồn" })).toBeVisible();`
Trong mã nguồn thành phần Phase 7:
- [assistant-response.tsx:146](file:///d:/VAB%20AI/src/components/assistant-response.tsx#L146) có thuộc tính: `data-testid="citation"`.
- [source-viewer.tsx:387](file:///d:/VAB%20AI/src/components/source-viewer.tsx#L387) định nghĩa thẻ `<aside aria-label="Trình xem nguồn">` (tương ứng với role `complementary`).
$\rightarrow$ `MAP-05` được xác nhận là hoàn toàn tương thích (**`COMPATIBLE`**).

---

### 4.4. Trạng Thái Nguồn Gốc R08 & Các Phần Đề Xuất Hoãn Lại

1. **R08 Provenance**: Giữ nguyên kết luận **`R08_PROVENANCE_NOT_VERIFIED / NOT READY`**. Thư mục `outputs/` và runner sharded canonical không có trong checkout hiện tại. Kế hoạch này không cố gắng tái hiện R08 mà tập trung vào bộ smoke tích hợp tối thiểu của Phase 7.
2. **Các phần đề xuất chưa triển khai**:
   - Luồng Cases và Logout cho Journey 1: Giữ trạng thái **`PROPOSED_NOT_IMPLEMENTED`**.
   - Thích ứng selector cho trình mô phỏng phân quyền (nút `"Kiểm tra truy cập"` và danh sách `<ol className="admin-steps">`): Giữ trạng thái **`PROPOSED_NOT_IMPLEMENTED`**.
   - Test smoke Admin bằng tài khoản `admin@demo.local`: Giữ trạng thái **`PROPOSED_NOT_IMPLEMENTED`**.

---

## 5. Kế Hoạch Thực Thi Từng Bước Hoàn Thiện (12 Bước - PROPOSED - NOT EXECUTED)

> [!WARNING]
> Toàn bộ 12 bước dưới đây là **kịch bản đề xuất chi tiết phục vụ thẩm định**. Hiện tại các bước này **CHƯA ĐƯỢC CHẠY** (`executed: false`).

| Bước | Mã bước & Phân đoạn | Lệnh đề xuất / Phương thức thực thi | CWD & Môi trường thực thi | Điều kiện tiên quyết | Tiêu chí dừng theo vị từ cấu trúc (Structured Predicate) | Kế hoạch Rollback | Trạng thái sẵn sàng |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **01** | `STEP-01-PREREQ-CLUSTER-SPAWN`<br>*(Khởi tạo cụm DB)* | `docker run -d --name vab-synth-{runId} --label owner=vab-test-runner --label runId={runId} -p 127.0.0.1:15432:5432 -e POSTGRES_DB=vab_integration_synthetic -e POSTGRES_USER=vab_test_runner -e POSTGRES_PASSWORD=SyntheticDevOnly!2026 pgvector/pgvector:pg17` | `cwd: D:\VAB AI`<br>Env: None inherited | Docker engine khả dụng; Cổng 15432 FREE trên 127.0.0.1 | `docker inspect` xác nhận container trạng thái `running` và mang nhãn `runId={runId}`; lưu container ID vào `container-id.txt`. | `docker stop <id>; docker rm -v <id>` | `NOT_READY`<br>*(Thiếu Docker CLI)* |
| **02** | `STEP-02-VERIFY-VECTOR-AVAILABLE`<br>*(Kiểm tra extension khả dụng)* | `node scripts/check-database.mjs` | `cwd: D:\VAB AI`<br>Env: Allowlist trỏ tới 15432 | Bước 01 hoàn tất; Guard thẩm tra DSN | Phân tích stdout JSON: **`connected === true` VÀ `vectorAvailable === true`**. | Không cần rollback | `DEPENDS_ON_STEP_01` |
| **03** | `STEP-03-APPLY-MIGRATIONS`<br>*(Chạy migrations)* | `node scripts/migrate.mjs` | `cwd: D:\VAB AI`<br>Env: Allowlist trỏ tới 15432 | Bước 02 đạt `vectorAvailable === true` | Exit code 0 VÀ output chứa `"Database migrations completed."` | Drop database và tạo lại | `DEPENDS_ON_STEP_02` |
| **04** | `STEP-04-VERIFY-POSTMIGRATION`<br>*(Kiểm tra schema sau migrate)* | `node scripts/check-database.mjs` | `cwd: D:\VAB AI`<br>Env: Allowlist trỏ tới 15432 | Bước 03 hoàn tất | Phân tích stdout JSON: **`vectorInstalled === true` VÀ `vectorColumnValid === true` VÀ `activeVersionIndexExists === true`**. | Không cần rollback | `DEPENDS_ON_STEP_03` |
| **05** | `STEP-05-SEED-BASE-DATA`<br>*(Nạp dữ liệu cơ bản)* | `node --import ./scripts/node-os-userinfo-shim.mjs ./node_modules/tsx/dist/cli.mjs scripts/seed.ts` | `cwd: D:\VAB AI`<br>Env: Allowlist + `OBJECT_STORAGE_LOCAL_ROOT=D:\VAB AI\work\phase7\runs\{runId}\storage` | Bước 04 schema đạt chuẩn; Guard thẩm tra storage root tuyệt đối | Exit code 0; Tệp được tạo trong `storage/` thuộc runId; **không có tệp ghi vào `.data/storage/` của repo**. | `node scripts/clean-test-data.mjs` | `DEPENDS_ON_STEP_04` |
| **06** | `STEP-06-SEED-PHASE5B-DATA`<br>*(Nạp dữ liệu tổ chức & RBAC)* | `node --import ./scripts/node-os-userinfo-shim.mjs ./node_modules/tsx/dist/cli.mjs scripts/seed-phase5b.ts` | `cwd: D:\VAB AI`<br>Env: Allowlist trỏ tới 15432 | Bước 05 hoàn tất | Exit code 0 VÀ output chứa `"Phase 5B seed completed successfully"`. | `node scripts/clean-test-data.mjs` | `DEPENDS_ON_STEP_05`<br>*(sysadmin thiếu passwordHash)* |
| **07** | `STEP-07-BACKFILL-FAKE-EMBEDDINGS`<br>*(Tạo vector nhúng fake)* | `node --import ./scripts/node-os-userinfo-shim.mjs ./node_modules/tsx/dist/cli.mjs scripts/embed-backfill.ts --fake` | `cwd: D:\VAB AI`<br>Env: Allowlist + `EMBEDDING_PROVIDER=fake` | Bước 05 hoàn tất | Exit code 0 VÀ output JSON xác nhận **`failed === 0` VÀ `ready > 0`**. Chunks chuyển trạng thái `READY`. | Không cần rollback | `DEPENDS_ON_STEP_05` |
| **08** | `STEP-08-START-ISOLATED-SERVER`<br>*(Khởi động app server cô lập)* | Khởi chạy qua Proposed Child Launcher (`fork` có kênh IPC) | `cwd: D:\VAB AI\work\phase7\runs\{runId}\app-root`<br>Env: Allowlist với `ENABLE_DEMO_AUTH=false` | Bước 06 và 07 hoàn tất; Cổng 3000 FREE; `app-root` có `scripts/` | HTTP GET `http://127.0.0.1:3000/login` trả về mã 200 trong vòng 30s; lưu PID vào `server.pid`. | Dừng tiến trình bằng IPC `{type: 'shutdown'}` | `IMPLEMENTATION_REQUIRED` |
| **09** | `STEP-09-EXECUTE-JOURNEY-01`<br>*(Smoke Hành trình 1 - Chat)* | `node ./node_modules/@playwright/test/cli.js test e2e/chat.spec.ts:2 --project=chromium --reporter=list` | `cwd: D:\VAB AI`<br>Env: Allowlist có `DATABASE_URL` | Bước 08 app server HTTP 200; `employee@demo.local` có passwordHash | `selected: 1, executed: 1, passed: 1, skipped: 0`. Exit code 0. | `cleanSyntheticTestData()` | `DEPENDS_ON_STEP_08` |
| **10** | `STEP-10-EXECUTE-JOURNEY-02`<br>*(Smoke Hành trình 2 - Admin)* | `node ./node_modules/@playwright/test/cli.js test e2e/admin-phase7-smoke.spec.ts --project=chromium --reporter=list` *(Đề xuất mới)* | `cwd: D:\VAB AI`<br>Env: Allowlist có `DATABASE_URL` | Bước 05 seed hoàn tất; `admin@demo.local` có passwordHash | `selected: 1, executed: 1, passed: 1, skipped: 0`. Exit code 0. *(Lưu ý: Test cũ admin:33 bị hoãn do sysadmin thiếu hash)* | Không cần rollback | `PROPOSED_NOT_IMPLEMENTED` |
| **11** | `STEP-11-EXECUTE-JOURNEY-03`<br>*(Smoke Hành trình 3 - Guard)* | `node ./node_modules/@playwright/test/cli.js test e2e/auth.spec.ts:15 e2e/documents.spec.ts:78 --project=chromium --reporter=list` | `cwd: D:\VAB AI`<br>Env: Allowlist có `DATABASE_URL` (chống inherited skip) | Bước 08 app server HTTP 200 | **`selected: 2, executed: 2, passed: 2, skipped: 0`**. Zero-selection hoặc retries tính là FAIL. | Không cần rollback | `DEPENDS_ON_STEP_08` |
| **12** | `STEP-12-TEARDOWN-AND-CLEANUP`<br>*(Dọn dẹp có xác thực quyền)* | Thực thi quy trình dọn dẹp có thẩm tra quyền sở hữu `runId` | `cwd: D:\VAB AI` | Kết thúc đợt chạy hoặc khi xảy ra lỗi | 1. Gửi IPC `{type: 'shutdown'}` tới server, chờ `exit` (deadline 15s; force kill nếu timeout).<br>2. Chạy `cleanSyntheticTestData()`.<br>3. Thẩm tra nhãn container và xóa: `docker stop <id>; docker rm -v <id>`.<br>4. Xác nhận cổng 15432 đóng và cổng 5432 host nguyên vẹn. | Buộc dừng chỉ đối với PID và Container ID sở hữu | `IMPLEMENTATION_REQUIRED` |

---

## 6. Ba Quyền Hạn Độc Lập & Phạm Vi Đề Xuất Tối Thiểu Kế Tiếp

Để bảo đảm tính minh bạch tuyệt đối và tuân thủ nguyên tắc an toàn của dự án ngân hàng:

```mermaid
graph LR
    subgraph A["Quyền 1: Thẩm Quyền Hạ Tầng (Infrastructure)"]
        A1["Cài đặt Docker Desktop hoặc Kích hoạt Dịch vụ"]
    end
    subgraph B["Quyền 2: Thẩm Quyền Triển Khai (Implementation)"]
        B1["Viết Child Launcher Cô Lập (fork + IPC)"]
        B2["Viết Pre-Command Guards (Absolute Path)"]
        B3["Tạo e2e/admin-phase7-smoke.spec.ts (admin@)"]
    end
    subgraph C["Quyền 3: Thẩm Quyền Thực Thi (Execution)"]
        C1["Khởi động Container Cổng 15432"]
        C2["Thực thi Migrations & Seed"]
        C3["Khởi động App Server & Chạy E2E Tests"]
    end
```

> [!CAUTION]
> **Tuyên bố ranh giới thẩm quyền**:
> 1. **Việc người dùng hoặc Codex xem xét và phê duyệt bản kế hoạch này (Plan 03) KHÔNG đồng nghĩa với việc tự động cấp quyền cài đặt phần mềm hay quyền thực thi các lệnh.**
> 2. Đợt làm việc này hoàn toàn dừng lại ở bước lập hồ sơ và thiết kế phương án.
> 3. **Phạm vi xin cấp quyền đầu tiên nhỏ nhất kế tiếp**:
>    - **Triển khai Adapter/Guards và Kiểm chứng Offline**: Viết mã nguồn launcher cô lập, pre-command guards và kiểm tra dry-run tĩnh (chưa xin quyền cài đặt Docker hay chạy DB/app server).

---

## 7. Hồ Sơ Bàn Giao & Bằng Chứng Bảo Toàn

### 7.1. Danh mục các tệp bàn giao trong lượt Fix02:
1. **Báo cáo tổng hợp**: [PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_03.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_03.md)
2. **Kiểm kê máy đọc (Revision 03)**: [preflight-inventory.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight03/preflight-inventory.json)
3. **Danh mục AST 34 Test Cases (Có Inherited Skips)**: [e2e-specs-detailed.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight03/e2e-specs-detailed.json)
4. **Bằng chứng nhất quán đường dẫn tĩnh**: [path-consistency-evidence.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight03/path-consistency-evidence.json)
5. **Bản đồ tương thích giao diện (Sửa MAP-05)**: [static-compatibility-map.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight03/static-compatibility-map.json)
6. **Kế hoạch lệnh 12 bước cô lập**: [command-plan-manifest.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight03/command-plan-manifest.json)
7. **Chứng nhận bảo toàn mã nguồn**: [preservation-check.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight03/preservation-check.json) và [preservation-src-hashes.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight03/preservation-src-hashes.json)

### 7.2. Kết quả kiểm toán bảo toàn:
- **0** tệp trong `src/` bị sửa đổi (252/252 tệp giữ nguyên vẹn 100% SHA-256).
- **0** lệnh tích hợp được thực thi (`executed: false` trên toàn bộ 12 bước).
- **0** thông tin nhạy cảm hay bí mật thực tế bị đọc hoặc ghi ra tệp.
- Các liên kết tệp nội bộ đều được kiểm tra tính tồn tại và hợp lệ.
