# Bản ghi R08 — chạy tương đương thủ công trên PostgreSQL native (Phase 7)

18/11/2026, Asia/Saigon. Người lập: Claude (reviewer độc lập). Nhánh `phase-7`, HEAD `d2aa677` (+ một sửa test nêu ở mục 6). Bằng chứng gốc nhỏ đã sao chép vào [`PHASE7_R08_NATIVE_EVIDENCE/`](PHASE7_R08_NATIVE_EVIDENCE/); phần còn lại nằm ở `work/phase7/**` (không nằm trong git).

## 1. Trạng thái đề nghị

| Hạng mục | Trạng thái |
|---|---|
| **Runner R08 canonical** (runner độc lập 8 shard, Phase 6) | **KHÔNG CHẠY LẠI trong Phase 7** (`NOT_RUN`; hạ tầng và script nền đã đổi, xem mục 2). Trạng thái cũ `NOT_VERIFIED_NOT_READY` giữ nguyên cho runner. |
| **Chạy tương đương thủ công trên PostgreSQL 18.6 native** | **PASS, kèm các sai lệch nêu ở mục 5.** Đề nghị ghi là `R08_MANUAL_NATIVE_EQUIVALENT_PASS_WITH_DEVIATIONS`. |
| Chấp nhận thay thế R08 trong phạm vi prototype | **ĐÃ ĐƯỢC CHỦ DỰ ÁN CHẤP NHẬN ngày 18/11/2026** (xem mục 9). Chỉ phạm vi prototype, kèm các giới hạn mục 7. |

## 2. R08 là gì và vì sao không chạy lại

R08 là runner kiểm thử E2E độc lập của Phase 6 (`work/phase6-live/run-all-e2e-shards-r08.mjs`): 34 test chia 8 shard, chạy trên bản build production (standalone) với PostgreSQL cô lập, Codex đã chấp nhận (xem `PHASE6_GATE.md` §10–12). Trong Phase 7: thư mục `work/phase6-live/` không còn trong workspace; kế hoạch Plan05/Packet09 giả định Docker (`pgvector/pgvector:pg17`, cổng 15432 qua container) trong khi hạ tầng thực tế là cụm native PostgreSQL 18.6 do người dùng ủy quyền; và dùng bước khởi tạo cụm kiểu `docker run`. Vì vậy chạy runner canonical cần viết lại packet cho hạ tầng mới — chưa làm.

## 3. Môi trường đã dùng (đo thực tế)

| Thành phần | Giá trị |
|---|---|
| Máy / OS | Windows 11, 16 GB RAM |
| Node.js | v24.15.0 |
| Next.js | 16.3.6 (Turbopack, chế độ dev qua `scripts/playwright-server.mjs`) |
| PostgreSQL | 18.6 native, sao chép userland `D:\VAB AI-infra\pg18`, `127.0.0.1:15432`, auth `scram-sha-256` |
| pgvector | 0.8.7, build bằng MSVC từ commit `f37c13f6…`; `vector.dll` SHA256 `A094E9D4A4BB1868…` |
| DB | `vab_integration_synthetic` (và DB tạm cho kiểm chứng; đã xóa) |
| Migration / seed | 9 migration (0000–0008); `seed.ts`, `seed-phase5b.ts`, `embed-backfill.ts --fake` (18 chunk ready) |
| AI | `AI_PROVIDER=fake`, `EMBEDDING_PROVIDER=fake`, `LIVE_AI_ENABLED=false` (không gọi dịch vụ ngoài) |
| Không nạp | `.env.local`; biến môi trường truyền tường minh |

## 4. Ánh xạ Plan05 → thực hiện thật

| Bước Plan05 | Thực hiện | Bằng chứng |
|---|---|---|
| STEP-01 `docker run` cụm pgvector | **Thay bằng cụm native** (copy `bin/lib/share/include`, build pgvector, `initdb`, `pg_ctl start`, tạo role/DB, `CREATE EXTENSION vector`). **Sai lệch có chủ đích.** | `PHASE7_LOCAL_INTEGRATION_INFRA_EXECUTION_REPORT_01.md`; `HANDOFF_TECHNICAL.md` §2.3B |
| STEP-02/04 kiểm tra vector & schema | `extversion = 0.8.7`; 37 bảng `public`; 9 dòng `__drizzle_migrations` | báo cáo hạ tầng; `db-setup.log` |
| STEP-03 migrate | `node scripts/migrate.mjs` exit 0 | `db-setup.log` |
| STEP-05/06 seed | `seed.ts` (4 user/12 doc) + `seed-phase5b.ts` (tổng 12 user/19 doc/32 đơn vị, 8 pilot có mật khẩu) | `db-setup.log`; verdict Package B |
| STEP-07/07B embedding | `{"ready":18,"skipped":0,"failed":0}`; 21 chunk, 18 có vector | `db-setup.log` |
| STEP-08 khởi động app | **Chế độ dev**, không phải bản standalone cô lập trong `appRoot` riêng. Sai lệch. | `scripts/playwright-server.mjs` |
| STEP-09–11 hành trình | 34 test e2e (mục 5.1) + diễn tập hành trình A/B (10/10 bước mỗi hành trình) + 8 vai pilot | mục 5; thư mục bằng chứng |
| STEP-12 teardown | dừng `pg_ctl`/tiến trình app bằng tay; DB tạm bị `DROP … WITH (FORCE)` | báo cáo hạ tầng |

## 5. Kết quả đo được

### 5.1. E2E Playwright (Chromium, Profile B: `ENABLE_DEMO_AUTH=false`, app khởi động mới trước mỗi file, DB đặt lại sạch bằng runbook)

| File | Kết quả | Ghi chú |
|---|---|---|
| `visual.spec.ts` | 7/7 | ảnh gốc không đổi sau sửa Tailwind |
| `chat.spec.ts` | 3/3 | |
| `interaction-audit.spec.ts` | 5/5 | |
| `auth.spec.ts` | 4/4 | gồm đăng nhập `rm.khdn`, `employee.khdn` bị chặn khỏi admin |
| `documents.spec.ts` | 4/4 | |
| `phase4.spec.ts` | 1/1 | |
| `admin.spec.ts` | 10/10 | chạy với `ENABLE_DEMO_AUTH=false` (sysadmin có mật khẩu DB) |
| **Tổng** | **34/34** | `capture.spec.ts` không chạy (ghi đè ảnh tham chiếu) |

### 5.2. Vitest

| Bộ | Kết quả |
|---|---|
| Offline (không `DATABASE_URL`) | 61 file đạt + 10 bỏ qua; **670 test đạt, 83 bỏ qua** (exit 0, 179 s) |
| Đầy đủ có DB (DB tạm đã migrate + seed) | **71 file / 753 test đều đạt** (exit 0, 187 s) |
| Component (`src/components`) | 16 file / 119 test |

### 5.3. Tĩnh và phân quyền

- `npx tsc --noEmit` exit 0; `npm run lint` (`eslint . --max-warnings=0`) exit 0 (~14 s).
- Thăm dò quyền độc lập của reviewer: 12/12 khớp kỳ vọng, không rò rỉ tài liệu giữa các vai (`permission-probe-results.json`).
- Diễn tập hành trình A và B trên DB sạch: 10/10 bước mỗi hành trình (`demo-journey-*-run02.json`); 8 vai pilot đăng nhập và điều hướng đúng quyền (`pilot-roles-results.json`).

## 6. Lỗi tìm thấy và đã xử lý trong đợt kiểm chứng này

1. Tailwind quét toàn repo làm sập dev server (`memory allocation … failed`, HTTP 500 mọi trang) — đã sửa `globals.css` (`source("../")`).
2. `npm run lint` treo/sập vì quét `work/` — đã thêm thư mục sinh ra vào `globalIgnores`.
3. `runtime-retrieval.test.ts` thất bại 3 test khi có `DATABASE_URL` (dữ liệu giả không phải UUID khiến bộ tải ACL V1 fail-closed từ chối đúng); chỉ lộ khi chạy bộ đầy đủ với DB. Đã cách ly test khỏi `DATABASE_URL`. Lần chạy đầu (3 lỗi) được giữ trong `vitest-full-with-db-FIRST-RUN-3-failures.txt`; lần chạy sau sửa: 753/753.
4. Hồi quy bàn phím trang Lịch sử (nút "Thao tác"), nhãn nút đóng hộp thoại, nhiều spec cũ lệch UI Phase 7 — đã xử lý ở các verdict trước.

## 7. Giới hạn và sai lệch (không được diễn giải quá mức)

- **Không phải runner độc lập 8 shard.** Bộ e2e (mục 5.1) chạy ở chế độ dev (Turbopack); bản build production được kiểm riêng bằng smoke ở mục 10 (chỉ đăng nhập/đọc/phân quyền/header, không có AI thật).
- **AI và embedding là bản giả tất định**; chưa kiểm AI thật, ClamAV, Docling/OCR, upload tệp lớn.
- **Người thực hiện không độc lập hoàn toàn:** Antigravity viết, Claude review và chạy lại; **không** có Codex (đã thôi tham gia). Bằng chứng gốc nằm ở `work/` (không trong git); chỉ bản sao chọn lọc ở thư mục bằng chứng.
- Một máy, một cụm DB; chưa đo tải đồng thời, staging hoặc production (vẫn `PENDING / NOT-LIVE-VALIDATED`).
- Giới hạn đăng nhập 8 lần/server trong bộ nhớ buộc phải khởi động lại app giữa các file e2e.

## 8. Quyết định cần chủ dự án (lịch sử câu hỏi; kết quả ở mục 9)

1. **Chấp nhận** bản ghi này làm bằng chứng thay thế R08 cho phạm vi prototype Phase 7 (khuyến nghị, kèm các giới hạn ở mục 7); hoặc
2. Yêu cầu **chuyển Packet09/runner R08 sang hạ tầng native** trước khi đóng Phase 7 (tốn thêm một vòng viết/review dài).
3. Có cần chạy thêm một lượt trên **bản build production** (`next build` + standalone) và, nếu muốn, một người thật chạy hành trình C? Chưa làm.

## 9. Quyết định của chủ dự án (18/11/2026)

Câu hỏi đặt ra trong phiên làm việc: "Bạn có chấp nhận bản ghi này thay R08 cho phạm vi prototype không?" Chủ dự án trả lời: **"Chấp nhận"**.

**Phạm vi của quyết định:** bản ghi này được chấp nhận làm bằng chứng thay thế cho runner R08 **chỉ ở phạm vi prototype Phase 7**, với đầy đủ các giới hạn ở mục 7 (chế độ dev, AI/embedding giả, chưa có build production hay staging, người thực hiện không độc lập hoàn toàn). Đây **không** phải nghiệm thu production/staging, không phải phê duyệt của VietABank, và không chuyển trạng thái `staging/production PENDING / NOT-LIVE-VALIDATED`. Runner R08 canonical vẫn ở trạng thái "không chạy lại"; việc chuyển Packet09 sang hạ tầng native không được yêu cầu. Chưa có quyết định về lượt chạy trên bản build production (mục 8.3) — vẫn mở.

## 10. Smoke trên bản build production (18/11/2026, sau quyết định ở mục 9)

Lệnh: `npm run build` (Next.js 16.3.6, Turbopack; exit 0) rồi chạy `node server.js` từ `.next/standalone` với `NODE_ENV=production`, `CSP_ENFORCE=true`, DB synthetic, `ENABLE_DEMO_AUTH` không đặt; sao chép `public/` và `.next/static/` cạnh `server.js` như Dockerfile. Không dùng AI giả (bị cấm ở production), cấu hình provider thật nhưng `LIVE_AI_ENABLED=false` nên chat phải **từ chối an toàn**.

**Kết quả: 37/37 kiểm tra đạt** (`prod-smoke-http-csp-enforced.json`) trên HTTP với CSP enforce, và **13/13** kiểm tra header với `APP_URL` là HTTPS (`prod-smoke-https-headers-only.json`): CSP enforce có nonce theo từng request và không có `unsafe-eval`; `X-Frame-Options: DENY`, `nosniff`, không có `X-Powered-By`; route kiểm thử `/phase7-fixture` trả 404; `/app` không phiên chuyển về `/login`; POST đăng nhập khác origin bị 403; admin API không phiên trả 401; cookie phiên `HttpOnly`, `SameSite=Strict`, `Secure`; nhân viên đăng nhập bằng mật khẩu DB và các trang `/app`, `/cases`, `/knowledge`, `/history` hiển thị, bị chặn khỏi `/app/admin`; chat không có AI thật **từ chối an toàn** (ứng dụng vẫn phản hồi); đăng xuất thu hồi phiên; `sysadmin` đăng nhập bằng mật khẩu DB và cả 7 trang quản trị hiển thị, simulator trả kết quả; **không có vi phạm CSP và không có lỗi trang** trong cả hai hành trình.

**Lỗi tìm thấy và đã sửa nhờ smoke production:**
1. **Bản standalone phình ~1 GB:** cảnh báo trace `path.resolve(process.cwd())` (`bge-reranker.ts`, `presidio-guard.ts`) kéo cả dự án vào `.next/standalone` (`work/` 538 MB/42 898 tệp, `docs/` 370 MB, `.data/` là kho tệp tải lên cục bộ, mã nguồn, `e2e/`). Đã thêm `outputFileTracingExcludes` vào `next.config.ts`: standalone còn **~2 100 tệp / 41 MB** (các script Python adapter dưới `scripts/` vẫn được giữ vì cần lúc chạy). Cảnh báo trace vẫn còn (chấp nhận).
2. **Đăng xuất treo khi bật CSP enforce trên HTTP thường:** chỉ thị `upgrade-insecure-requests` nâng cấp lệnh chuyển hướng 303 lên HTTPS (`ERR_SSL_PROTOCOL_ERROR`); đã tái hiện và xác nhận hết khi CSP không enforce. Đã sửa `src/proxy.ts` và `next.config.ts`: chỉ gửi chỉ thị này khi **enforce và `APP_URL` là HTTPS**. Triển khai thật phải đặt `APP_URL` là HTTPS.
3. Test bằng chứng `batch04-hardening.test.ts` (đọc `.next/prerender-manifest.json`) trước đây đạt nhờ một bản build cũ; bản build mới đúng là chỉ prerender `/_global-error` vì CSP nonce bắt buộc render động. Đã cập nhật kỳ vọng (các trang ứng dụng KHÔNG được prerender). Lưu ý: test này cần một bản `next build` hiện có.

**Còn chưa kiểm:** AI/embedding thật, ClamAV/Docling, upload, tải đồng thời, HTTPS thật (mới kiểm header với `APP_URL` HTTPS, chưa có TLS), build trong container Docker. Trạng thái staging/production vẫn `PENDING / NOT-LIVE-VALIDATED`.
