# Báo Cáo Preflight Tích Hợp Local & Kế Hoạch Thực Thi (Bản Sửa Fix04 - Revision 05)

**Dự án**: VAB Intelligence — Trợ lý AI Ngân Hàng Số Nội Bộ  
**Mã tài liệu**: `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_05.md`  
**Ngày thực hiện**: 11/11/2026  
**Trạng thái kế hoạch**: **CHỈ ĐỌC / ĐỀ XUẤT THỰC THI (CHƯA ĐƯỢC CẤP QUYỀN CHẠY)**  
**Kế thừa**: Kế thừa toàn diện các kết luận đã đạt tại [PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_04.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_04.md) theo [PHASE7_LOCAL_INTEGRATION_PREFLIGHT_CODEX_VERDICT_04.md](file:///d:/VAB%20AI/docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_CODEX_VERDICT_04.md).  
**Bảo toàn mã nguồn**: 252/252 tệp trong `src/` và 438/438 tệp bảo vệ theo baseline dirty giữ nguyên vẹn 100% byte-for-byte SHA-256. Không sửa mã nguồn, không chạy test/build/migrate/seed, không cài đặt hay bật tắt dịch vụ host.

---

## 1. Kế Thừa Checkpoint & Các Phần Giữ Nguyên Từ Plan04

Theo thẩm định chính thức tại [Codex Verdict 04](file:///d:/VAB%20AI/docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_CODEX_VERDICT_04.md), các hạng mục sau được bảo toàn nguyên trạng, không mở lại:
1. **PFI-03 (Kiểm kê Catalog E2E)** (**CLOSED**): 34 test cases hiện có được phân loại chính xác, 0 persona mismatches; ghi nhận 3 inherited skips tại [documents.spec.ts:24,78,106](file:///d:/VAB%20AI/e2e/documents.spec.ts#L24); ghi nhận provenance của runner R08 cũ là NOT VERIFIED. Toàn bộ thông tin được kế thừa từ [e2e-specs-detailed.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/e2e-specs-detailed.json).
2. **PFI-04 (Lịch Sử Kỹ Thuật & Giới Hạn)** (**CLOSED**): Ghi nhận đầy đủ giới hạn kỹ thuật Gate Phase 6, hiện tượng cạn kiệt bộ nhớ ảo Windows (`VirtualAlloc` exhaustion / heap pressure) chưa chứng minh nguyên nhân gốc rễ, giới hạn JSDOM settlement của hook `useReducedMotion` (chưa đo CSS interpolation thực tế trên browser), độ lệch metadata mirror 43/47, và dự kiến sai lệch trực quan (visual diffs) của Phase 7 Redesign so với Phase 6 baseline.
3. **Danh tính & Xác thực Hồ sơ B (Profile B Auth)**: Duy trì `ENABLE_DEMO_AUTH="false"`, `employee@demo.local` và `admin@demo.local` có bcrypt `passwordHash` trong seed nền; `sysadmin@demo.local` có `passwordHash: null` trong Phase 5B seed nên được đánh dấu chính xác là `BLOCKED_DEFERRED_UNTIL_SEED_REVIEWED`.
4. **Kiến trúc phân lập AppRoot (AppRoot Recipe)**: Duy trì bản sao độc lập (run-owned copies) cho `tsconfig.json`, `package.json`, và `next.config.ts`; ghi nhận các ranh giới ghi tự động (`next-env.d.ts`, `.next/`, `storage/`, `logs/`, `reports/`); duy trì trạng thái phân loại ranh giới symlink Windows là `NOT VERIFIED / PROPOSED_NOT_IMPLEMENTED`.
5. **Cổng kiểm tra tiền lệnh chung (`COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE`)**: Áp dụng bắt buộc cho toàn bộ **13 entries** (Steps 01–12 cộng thêm Bước 07B).
6. **Bản đồ tương thích & Phân tích đường dẫn tuyệt đối**: Kế thừa nguyên vẹn từ [static-compatibility-map.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/static-compatibility-map.json) và [path-consistency-evidence.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/path-consistency-evidence.json).

---

## 2. Bản Sửa Ngắn Cho 3 Nhóm Hạng Mục Còn Lại (Fix04)

Bảng đối chiếu thay thế (Mapping) giữa các phát hiện tại Verdict 04 và giải pháp tại Plan 05:

| Nhóm | Vấn đề tại Plan04 / Verdict04 | Giải pháp chuẩn hóa tại Plan05 | Tệp & Bằng chứng xác minh |
| :--- | :--- | :--- | :--- |
| **Nhóm 1: Preservation** | Yêu cầu `git status clean` / `working tree sạch sẽ` mâu thuẫn với thực tế repo đã dirty sẵn (102 tệp modified). Shell example thiếu quote đường dẫn có dấu cách. | Xóa bỏ yêu cầu git status clean. Thiết lập cơ chế kiểm toán đối chiếu mã băm SHA-256 byte-for-byte dựa trên baseline snapshot (438 tệp gồm cả các tệp vốn đang dirty). Lệnh Playwright dùng `executable + args array` (`shell: false`), `--output` là một argument nguyên vẹn, shell examples được bọc nháy kép. | [command-plan-manifest.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/command-plan-manifest.json)<br/>[preservation-check.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/preservation-check.json)<br/>[static-equality-evidence.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/static-equality-evidence.json) |
| **Nhóm 2: Bootstrap** | `tsx/dist/cli.mjs` spawn tiến trình Node con mới và làm rơi rụng các preloads (`process.execArgv`), khiến shims không nạp được vào child. Lệnh Step 07 giữa manifest và inventory lệch nhau. | Chốt chuỗi lệnh Step 07 duy nhất: `node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/embed-backfill.ts --fake`. Toàn bộ shims và tsx loader chạy chung một process với entrypoint. Lệnh seed dùng chung kiến trúc `--import tsx`. So khớp byte-for-byte 100%. | [command-plan-manifest.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/command-plan-manifest.json)<br/>[preflight-inventory.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/preflight-inventory.json)<br/>[static-equality-evidence.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/static-equality-evidence.json) |
| **Nhóm 3: Verifier** | 6 predicates cũ chấp nhận embedding null (chỉ kiểm `format_type` của schema), sai dimension metadata, document archived, AI-disabled, non-INDEX_READY, expired, sai version. Thiếu đường dẫn artifact counts của Step 07. | Xác định đúng SOP document `30000000-0000-4000-8000-000000000001`, active version `40000000-0000-4000-8000-000000000002`, ordinal 0. Thiết lập vị từ đầy đủ (linkage, trạng thái, thời hạn, non-null vector 1536 chiều, internal fake provider). Định rõ artifact `{runRoot}/logs/step-07-backfill-counts.json`. Chứng minh tĩnh 8 counterexamples bị từ chối và 1 valid case được chấp nhận. | [static-predicate-proof.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/static-predicate-proof.json)<br/>[command-plan-manifest.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/command-plan-manifest.json)<br/>[preflight-inventory.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/preflight-inventory.json) |

---

### 2.1. Chi Tiết Nhóm 1: Preservation Theo Baseline Dirty & Định Tuyến Playwright

#### A. Hợp đồng bảo toàn theo Baseline Snapshot (Dirty Baseline Preservation)
- **Bối cảnh thực tế**: Repository tại `D:\VAB AI` vốn đã ở trạng thái dirty (102 tệp modified từ các giai đoạn trước). Yêu cầu "git status clean" là một sai sót kỹ thuật ở Plan04.
- **Quy tắc nghiệm thu mới (`preservationAcceptanceContract`)**:
  - Chụp ảnh snapshot toàn diện trước đợt chạy làm baseline: [preservation-snapshot-baseline.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/preservation-snapshot-baseline.json) (chứa 438 tệp bảo vệ gồm 252 tệp `src/`, toàn bộ `scripts/`, `e2e/`, `drizzle/`, config gốc và các hồ sơ bàn giao).
  - Nghiệm thu sau đợt chạy: Đối chiếu SHA-256 của từng tệp với chính snapshot baseline này. Toàn bộ các tệp vốn dirty **bắt buộc phải giữ nguyên vẹn 100% byte-for-byte SHA-256**.
  - **Quy tắc tệp sinh ra**: Tuyệt đối không có tệp nào bị thêm, mất hoặc thay đổi bên ngoài danh sách cho phép (output allowlist) gồm:
    1. Vùng chạy cô lập: `D:\VAB AI\work\phase7\runs\{runId}\**`
    2. Hồ sơ tài liệu được giao của đợt này: `work/phase7/local-integration-preflight05/**` và `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_05.md`.
  - `git status` được sử dụng như một tín hiệu hỗ trợ bổ sung (xác nhận không phát sinh tệp modified mới ngoài 102 tệp ban đầu), **không thể thay thế cho việc kiểm tra mã băm SHA-256**.
  - **Nghiêm cấm tuyệt đối**: Không chạy `git reset`, `git clean`, `git checkout .`, `git stash`, hay `git revert` để tạo trạng thái "clean giả tạo".
  - Đã đồng bộ hoàn toàn vào điều kiện dừng của Bước 12 (`stopCondition`).

#### B. Thiết kế gọi lệnh Playwright & Quoting
- **Cơ chế gọi lệnh trong Adapter**: Sử dụng `child_process.spawn(executable, args, { shell: false })` của Node.js:
  ```javascript
  const child = spawn(process.execPath, [
    "./node_modules/@playwright/test/cli.js",
    "test",
    "e2e/chat.spec.ts:2",
    "--project=chromium",
    `--output=${path.resolve(reportsDir, "test-results")}`,
    "--reporter=list,json"
  ], { shell: false, cwd: repoRoot, env: cleanEnv });
  ```
  Trong mô hình này, `--output=...` là một phần tử mảng nguyên vẹn (single discrete argument), hoàn toàn không bị ảnh hưởng bởi khoảng trắng trong đường dẫn `D:\VAB AI` khi không qua shell interpreter.
- **Quy tắc trích dẫn Shell (Shell Quoting Rule)**: Khi hiển thị chuỗi lệnh trong manifest và tài liệu hướng dẫn chạy, tham số có chứa khoảng trắng bắt buộc phải được bọc trong dấu ngoặc kép:
  `--output="D:\VAB AI\work\phase7\runs\{runId}\reports\test-results"`
  (Đã kiểm chứng trong [static-equality-evidence.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/static-equality-evidence.json) với `allPlaywrightQuoted: true`).

---

### 2.2. Chi Tiết Nhóm 2: Bootstrap Chạy Trong Cùng Một Tiến Trình (In-Process Bootstrap)

#### A. Phân tích nguyên nhân lỗi tại `tsx/dist/cli.mjs`
Theo phân tích tĩnh mã nguồn `node_modules/tsx/dist/cli.mjs` (hàm minified `Ru`):
```javascript
const Ru = i((e, t) => {
  const u = { ...process.env }, n = ["inherit", "inherit", "inherit"];
  // ...
  return as(process.execPath, [
    "--require", Te.resolve("./preflight.cjs"),
    ...s ? ["--require", Te.resolve("./patch-repl.cjs")] : [],
    Wt(Er) ? "--import" : "--loader", hr(Te.resolve("./loader.mjs")).toString(),
    ...e
  ], { stdio: n, env: u });
}, "run");
```
CLI `tsx` tự động thực hiện lệnh `spawn` một tiến trình Node.js con mới, chỉ truyền loader của tsx và danh sách tham số `...e` (`scripts/embed-backfill.ts --fake`). **Nó hoàn toàn không sao chép `process.execArgv` của tiến trình cha** (chứa `--import ./scripts/node-os-userinfo-shim.mjs` và `--import ./scripts/server-boundary.mjs`). Do đó, tiến trình con chạy `embed-backfill.ts` không nhận được `server-boundary.mjs`, dẫn đến crash khi gặp `import "server-only"`.

#### B. Chuỗi lệnh chuẩn hóa chạy In-Process
Giải pháp là gọi trực tiếp Node.js với loader `--import tsx`:
```text
node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/embed-backfill.ts --fake
```
- Cơ chế: Node.js tự nạp tuần tự 3 module:
  1. `node-os-userinfo-shim.mjs` (monkey-patch OS shim cho Windows Node 24).
  2. `server-boundary.mjs` (đăng ký `module.registerHooks` chặn `server-only`).
  3. `tsx` (đăng ký hook biên dịch TypeScript).
  Toàn bộ các hook này nằm ngay trong tiến trình Node hiện tại. Khi `scripts/embed-backfill.ts` được nạp trong chính tiến trình đó, hook `server-only` hoạt động hoàn hảo mà không cần spawn tiến trình con.
- **Đồng bộ tuyệt đối**: Chuỗi lệnh trên được gán chính xác 100% byte-for-byte giữa [command-plan-manifest.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/command-plan-manifest.json), [preflight-inventory.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/preflight-inventory.json) và tài liệu này (chứng minh tại [static-equality-evidence.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/static-equality-evidence.json)).
- **Lệnh Seed và Phase 5B**: Sử dụng chung kiến trúc `--import tsx` trong cùng process:
  - `node --import ./scripts/node-os-userinfo-shim.mjs --import tsx scripts/seed.ts`
  - `node --import ./scripts/node-os-userinfo-shim.mjs --import tsx scripts/seed-phase5b.ts`
  (Do seed không import module `server-only` nên không cần `server-boundary.mjs`, nhưng tuân thủ đúng kiến trúc single-process).

---

### 2.3. Chi Tiết Nhóm 3: Verifier Corpus Đầy Đủ & Bằng Chứng Chứng Minh Tĩnh (Static Proof)

#### A. Định nghĩa mục tiêu Corpus SOP và Truy vấn SQL
- **Tài liệu mục tiêu**: `"Customer identity verification SOP"` (ID: `30000000-0000-4000-8000-000000000001`).
- **Phiên bản hoạt động mong đợi**: Version 2 (ID: `40000000-0000-4000-8000-000000000002`, status: `ACTIVE`).
- **Ordinal chunk mong đợi**: `0` (Chunk đầu tiên của version 2, chứa nội dung KYC phục vụ câu hỏi tại `chat.spec.ts:10`).
- **Truy vấn kiểm tra Bước 07B**:
  ```sql
  SELECT 
    c.id AS chunk_id,
    c.chunk_index,
    c.document_status AS chunk_document_status,
    c.embedding_status,
    c.embedding_provider,
    c.embedding_model,
    c.embedding_dimensions,
    (c.embedding IS NOT NULL) AS has_vector,
    CASE WHEN c.embedding IS NOT NULL THEN vector_dims(c.embedding) ELSE NULL END AS vector_dim,
    d.id AS document_id,
    d.title,
    d.status AS document_status,
    d.ai_processing_allowed,
    d.effective_at,
    d.expires_at,
    v.id AS version_id,
    v.version AS version_number,
    v.status AS version_status,
    v.processing_status
  FROM document_chunks c
  JOIN document_versions v ON v.id = c.document_version_id
  JOIN documents d ON d.id = c.document_id
  WHERE d.id = '30000000-0000-4000-8000-000000000001'::uuid
    AND v.id = '40000000-0000-4000-8000-000000000002'::uuid
    AND v.document_id = d.id
    AND c.document_id = d.id
  ORDER BY c.chunk_index ASC
  LIMIT 1;
  ```

#### B. Danh sách Vị Từ Kiểm Tra Đầy Đủ (Full Predicate Set)
Bản ghi `row` trả về từ truy vấn bắt buộc phải thỏa mãn đồng thời toàn bộ các điều kiện:
1. `row !== null`: Bản ghi mục tiêu tồn tại và có liên kết đúng giữa document, version và chunk.
2. `row.document_id === '30000000-0000-4000-8000-000000000001'`: Đúng tài liệu SOP KYC.
3. `row.version_id === '40000000-0000-4000-8000-000000000002'`: Đúng phiên bản Active Version 2.
4. `row.chunk_index === 0`: Đúng chunk ordinal 0.
5. `row.document_status === 'ACTIVE'`: Tài liệu đang ở trạng thái ACTIVE.
6. `row.ai_processing_allowed === true`: Cho phép xử lý AI.
7. `row.effective_at === null || new Date(row.effective_at) <= now`: Tài liệu đã có hiệu lực.
8. `row.expires_at === null || new Date(row.expires_at) > now`: Tài liệu chưa hết hạn.
9. `row.version_status === 'ACTIVE'`: Phiên bản tài liệu đang ACTIVE.
10. `row.processing_status === 'INDEX_READY'`: Trạng thái xử lý của phiên bản là INDEX_READY.
11. `row.chunk_document_status === 'ACTIVE'`: Chunk tài liệu đang ACTIVE.
12. `row.embedding_status === 'READY'`: Trạng thái embedding của chunk là READY.
13. `row.embedding_provider === 'fake'`: Provider là fake (nội bộ, do đó điều kiện `external_ai_processing_allowed` không bị đòi hỏi sai lệch).
14. `row.embedding_model === 'deterministic-hash-v1'`: Model embedding chuẩn giả lập.
15. `row.embedding_dimensions === 1536`: Metadata khai báo đúng kích thước 1536 chiều.
16. `row.has_vector === true && row.vector_dim === 1536`: **Giá trị vector thực của row khác null và có đúng 1536 chiều** (khác biệt cốt lõi: kiểm tra giá trị vector thực của dữ liệu chứ không chỉ kiểm tra DDL cột `format_type`).
17. `counts.failed === 0`: Đọc từ artifact bộ đếm của Step 07 tại `{runRoot}/logs/step-07-backfill-counts.json` khẳng định không có chunk nào bị lỗi.

#### C. Chứng Minh Tĩnh Trong Bộ Nhớ (Static Predicate Contract Proof)
Script kiểm chứng thuần trong bộ nhớ [static-predicate-proof.mjs](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/static-predicate-proof.mjs) đã được chạy và xuất kết quả tại [static-predicate-proof.json](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/static-predicate-proof.json). Kết quả khẳng định:
- **Từ chối chính xác 8 counterexamples**:
  1. `empty-result`: Không tìm thấy bản ghi $\rightarrow$ **REJECT** (`ROW_NOT_FOUND`).
  2. `wrong-version`: Phiên bản là Version 1 thay vì Version 2 $\rightarrow$ **REJECT** (`VERSION_ID_MISMATCH`).
  3. `null-embedding`: Trường vector mang giá trị `null` $\rightarrow$ **REJECT** (`EMBEDDING_VALUE_NULL_OR_INVALID_DIM`).
  4. `wrong-dimension-metadata`: Metadata khai báo 768 chiều $\rightarrow$ **REJECT** (`DIMENSION_METADATA_MISMATCH`).
  5. `archived-document`: Tài liệu có `status='ARCHIVED'` $\rightarrow$ **REJECT** (`DOCUMENT_NOT_ACTIVE`).
  6. `ai-disabled`: Tài liệu có `ai_processing_allowed=false` $\rightarrow$ **REJECT** (`AI_PROCESSING_DISABLED`).
  7. `not-index-ready`: Phiên bản có `processing_status='PENDING'` $\rightarrow$ **REJECT** (`VERSION_NOT_INDEX_READY`).
  8. `expired-document`: Tài liệu đã hết hạn $\rightarrow$ **REJECT** (`DOCUMENT_EXPIRED`).
- **Chấp nhận 1 bản ghi hợp lệ duy nhất**:
  9. `valid-reference`: Thỏa mãn toàn bộ 16 điều kiện $\rightarrow$ **ACCEPT** (`ALL_PREDICATES_SATISFIED`).
- *Lưu ý*: Đây là bằng chứng hợp đồng đề xuất chạy in-memory, hoàn toàn không kết nối cơ sở dữ liệu và không can thiệp vào code sản phẩm.

---

## 3. Sổ Tay Lệnh 13 Bước Chuẩn Hóa (Revised 13-Step Runbook)

Mọi bước đều liên kết tới `COMMON_PRE_COMMAND_GUARD_AND_EXECUTION_GATE` và mang trạng thái **`executed: false`**:

```text
Phase 0: Hạ Tầng Cụm Synthetic
  ├── Bước 01: STEP-01-PREREQ-CLUSTER-SPAWN (Khởi động Postgres 17 + pgvector trên loopback 15432; host 5432 OUT_OF_SCOPE)
  └── Bước 02: STEP-02-VERIFY-VECTOR-AVAILABLE (Kiểm tra TCP & 9 trường check-database.mjs)

Phase 1: Migration Lược Đồ
  ├── Bước 03: STEP-03-APPLY-MIGRATIONS (Chạy Drizzle migrations 0000 - 0008)
  └── Bước 04: STEP-04-VERIFY-POSTMIGRATION-SCHEMA (Thẩm tra vector extension, cột vector(1536) & unique partial index)

Phase 2: Dữ Liệu Mẫu & Vector Backfill
  ├── Bước 05: STEP-05-SEED-BASE-DATA (node --import shim --import tsx scripts/seed.ts; ghi run-owned storage)
  ├── Bước 06: STEP-06-SEED-PHASE5B-DATA (node --import shim --import tsx scripts/seed-phase5b.ts; org tree & policies)
  ├── Bước 07: STEP-07-BACKFILL-FAKE-EMBEDDINGS (node --import shim --import server-boundary --import tsx scripts/embed-backfill.ts --fake; ghi step-07-backfill-counts.json)
  └── Bước 07B: STEP-07B-VERIFY-POSTBACKFILL-CORPUS-VECTOR (PROPOSED; Thẩm tra SOP chunk & 17 vị từ)

Phase 3: Vòng Đời Server Phân Lập
  └── Bước 08: STEP-08-START-ISOLATED-APP-SERVER (PROPOSED; Fork playwright-server.mjs trong appRoot; tiên quyết: Step 07 & 07B)

Phase 4: Kiểm Thử Hành Trình Lõi (Playwright Shell Quoted)
  ├── Bước 09: STEP-09-EXECUTE-JOURNEY-01-CHAT-SMOKE (chat.spec.ts:2; login employee@demo.local, NDJSON streaming, citation, SourceViewer)
  ├── Bước 10: STEP-10-EXECUTE-JOURNEY-02-ADMIN-OVERVIEW-SMOKE (PROPOSED; admin-phase7-smoke.spec.ts; login admin@demo.local; sysadmin DEFERRED)
  └── Bước 11: STEP-11-EXECUTE-JOURNEY-03-GUARD-SMOKE (auth.spec.ts:15 & documents.spec.ts:78; RBAC admin & restricted docs)

Phase 5: Thu Hồi & Dọn Dẹp Có Bảo Vệ
  └── Bước 12: STEP-12-TEARDOWN-AND-CLEANUP (PROPOSED; Tắt server qua IPC, clean test data, khẳng định DB residual = 0, xóa container, đối chiếu baseline snapshot)
```

---

## 4. Phân Định Thẩm Quyền & Bước Đi Tối Thiểu Tiếp Theo

### 4.1. Phân định ranh giới
Bản hồ sơ này hoàn thiện thiết kế kiến trúc và giải quyết triệt để 3 nhóm vấn đề còn lại theo yêu cầu của Verdict 04. **Tài liệu này không cấp quyền thực thi runbook.**
- Tuyệt đối chưa cài đặt Docker CLI hay bật dịch vụ container.
- Tuyệt đối chưa kết nối hay can thiệp vào PostgreSQL host (cổng 5432).
- Tuyệt đối không chạy seed, migration, server hay kiểm thử Playwright.
- Tuyệt đối không thay đổi trạng thái git working tree (không reset, clean, stash).

### 4.2. Bước đi tối thiểu đề xuất tiếp theo (Sau khi Codex phê duyệt Plan05)
Chỉ thực hiện triển khai mã nguồn cho các adapter và guards chưa có (`PROPOSED_NOT_IMPLEMENTED`), chạy kiểm tra cú pháp và logic offline (dry-run/unit test không cần DB):
1. `scripts/pre-command-guard.mjs`: Hiện thực hóa hàm kiểm tra DSN và bao hàm đường dẫn tuyệt đối.
2. `scripts/playwright-server-launcher.mjs`: Hiện thực hóa launcher kiểm soát tiến trình server qua IPC.
3. `scripts/verify-backfill-readiness.mjs`: Hiện thực hóa script thẩm tra 17 vị từ corpus vector SOP.
4. `e2e/admin-phase7-smoke.spec.ts`: Soạn thảo test Playwright smoke cho `admin@demo.local`.
Bàn giao mã nguồn adapter cho Codex thẩm duyệt trước khi cấp quyền chạy tích hợp trên môi trường thực tế.

---

## 5. Danh Mục Hồ Sơ Bàn Giao & Nghiệm Thu Bảo Toàn Mã Nguồn

### 5.1. Danh mục tệp bàn giao tại thư mục `work/phase7/local-integration-preflight05/`
1. [**`docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_05.md`**](file:///d:/VAB%20AI/docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_05.md): Báo cáo preflight Revision 05 (Bản sửa ngắn Fix04).
2. [**`work/phase7/local-integration-preflight05/command-plan-manifest.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/command-plan-manifest.json): Manifest 13 bước chuẩn hóa, tích hợp Gate, dirty baseline preservation, in-process bootstrap, Playwright quoting.
3. [**`work/phase7/local-integration-preflight05/preflight-inventory.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/preflight-inventory.json): Bảng kiểm kê hạ tầng, cổng mạng, Docker, WSL, contract Step 07/07B, schema counts artifact, và trạng thái 3 personas.
4. [**`work/phase7/local-integration-preflight05/static-predicate-proof.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/static-predicate-proof.json): Bằng chứng chứng minh tĩnh 8 counterexamples bị từ chối và 1 valid case được chấp nhận.
5. [**`work/phase7/local-integration-preflight05/static-predicate-proof.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/static-predicate-proof.mjs): Mã nguồn script đánh giá vị từ thuần trong bộ nhớ.
6. [**`work/phase7/local-integration-preflight05/static-equality-evidence.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/static-equality-evidence.json): Bằng chứng so khớp chính xác 100% byte-for-byte chuỗi lệnh Step 07 và shell quoting cho Playwright.
7. [**`work/phase7/local-integration-preflight05/static-equality-evidence.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/static-equality-evidence.mjs): Script kiểm tra đẳng thức chuỗi lệnh.
8. [**`work/phase7/local-integration-preflight05/preservation-check.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/preservation-check.json): Báo cáo đối chiếu khẳng định bảo toàn tuyệt đối 252/252 tệp source và 438/438 tệp baseline dirty (`PASS_DIRTY_BASELINE_PRESERVED`).
9. [**`work/phase7/local-integration-preflight05/preservation-check.mjs`**](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/preservation-check.mjs): Script kiểm toán đối chiếu mã băm với snapshot baseline.
10. [**`work/phase7/local-integration-preflight05/preservation-snapshot-baseline.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/preservation-snapshot-baseline.json): Snapshot baseline 438 tệp bảo vệ kế thừa từ Reviewer 04.
11. [**`work/phase7/local-integration-preflight05/e2e-specs-detailed.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/e2e-specs-detailed.json): Bảng chi tiết 34 e2e test cases (kế thừa).
12. [**`work/phase7/local-integration-preflight05/path-consistency-evidence.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/path-consistency-evidence.json): Bằng chứng tính toán đường dẫn tuyệt đối (kế thừa).
13. [**`work/phase7/local-integration-preflight05/static-compatibility-map.json`**](file:///d:/VAB%20AI/work/phase7/local-integration-preflight05/static-compatibility-map.json): Bảng tương thích tĩnh các route Phase 7 (kế thừa).

### 5.2. Khẳng Định Bảo Toàn Mã Nguồn & Baseline Dirty
- **252 tệp mã nguồn trong `src/`**: 252/252 tệp nguyên vẹn, 0 tệp bị sửa đổi (`EXACT_MATCH`).
- **438 tệp bảo vệ theo baseline dirty**: 438/438 tệp nguyên vẹn, 0 tệp bị thay đổi mã băm (`EXACT_MATCH`).
- **Trạng thái nghiệm thu bảo toàn**: **`PASS_DIRTY_BASELINE_PRESERVED`**.
