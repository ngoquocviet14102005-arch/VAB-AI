# Claude Verdict02 — Infra Options Proposal02 (Runbook Phương án C)

14/11/2026, Asia/Saigon. Reviewer: Claude. Đầu vào: [Proposal02](PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_PROPOSAL_02.md), `work/phase7/local-integration-infra-options02/runbook-c.json`. Chỉ đọc file trong repo + liệt kê/kiểm tồn tại read-only ngoài repo; không chạy dịch vụ/DB.

Hash: Proposal `e3a8a568…1b44`, runbook-c.json `c7636552…f0c507`.

**Kết luận: CHẤP NHẬN CÓ SỬA. Chưa cấp quyền thực thi; cần Proposal03 sửa các điểm dưới.** IO-01…IO-08 về cơ bản đã xử lý đúng hướng (DSN duy nhất theo Plan05; C05 `-ErrorAction Stop`; bỏ "kế thừa 100%"; đặt ngoài repo `D:\VAB AI-infra\` nên không cần sửa `.gitignore`; `D:\PostgreSQL` được bảo vệ; thiếu pgvector được nêu thẳng; 16 slots đủ field, `shell:false`, `envContract`, dùng `node scripts/migrate.mjs` trực tiếp nên không nạp `.env.local`; auth `scram-sha-256` khớp DSN; khai báo `node -e`).

## Findings mới

- **P2-01 P1 — Không khớp Plan05/Packet09 đã chấp nhận.** Plan05 STEP-01 là `docker run … pgvector/pgvector:pg17`; Packet09 xác thực **exact Step01 template** (EP-01). Runbook C thay Step01 bằng C06–C08 nên không chạy qua packet được. C12/C13 trùng STEP-03/06 nhưng **thiếu STEP-02/04** (`check-database.mjs`), **STEP-05 (seed base: `scripts/seed.ts`)**, STEP-07/07B; STEP-12 teardown của Plan05 là cho container. Proposal03 phải nêu rõ: C00–C11 chạy **ngoài** packet, STEP-01 ghi `NOT_APPLICABLE (Docker)` làm deviation, packet bắt đầu từ STEP-02 và cần một lần sửa/duyệt offline cho (a) bỏ yêu cầu Step01 docker, (b) teardown native. Ghi chú: Plan05 dùng image `pg17` trong khi binaries là PG 18.6 — ghi là deviation phiên bản.
- **P2-02 P1 — pgvector: thiếu nguồn cụ thể và kiểm hash.** SLOT-C03 chỉ `Copy-Item` từ `D:\VAB AI-infra\dist\pgvector`; không có slot SHA256 trước khi deploy, không version/kích thước/commit cố định. Reviewer quan sát: máy có **Visual Studio Community (thư mục `…\Microsoft Visual Studio\18`) với MSVC 14.50** → build từ mã nguồn khả thi (chưa kiểm `nmake`/Windows SDK). Proposal03 cần: ghim nguồn (tag/commit + hash tarball), slot tải (quyền riêng), slot kiểm hash, slot build (`nmake /F Makefile.win` trong Developer env, output `vector.dll`, kiểm `PG_MAGIC`/version khớp PG 18), rồi mới deploy. Khẳng định "release dựng sẵn chính thức cho Windows" ở §2.2 là **chưa xác minh** — bỏ hoặc ghi giả định.
- **P2-03 P1 — Robocopy sao chép cả bộ cài.** `/E` trên `C:\Program Files\PostgreSQL\18` kéo theo `pgAdmin 4`, `installer`, `doc`, `StackBuilder`, `include`… (nhiều trăm MB) không cần thiết. Chỉ sao chép `bin`, `lib`, `share` (và thêm `include` chỉ nếu build pgvector cần, từ nguồn gốc, không sao chép).
- **P2-04 P2 — `bootstrap_pw.txt`.** C06 dùng `--pwfile=D:\VAB AI-infra\bootstrap_pw.txt` nhưng không có slot tạo/xóa; file mật khẩu tồn tại trên đĩa sau teardown.
- **P2-05 P2 — Không ràng buộc PID.** C08 không ghi PID; C09 không so `OwningProcess` với `postmaster.pid`; "ChildOwnershipJournal" là cấu trúc offline của Packet09, runbook không nối được. `pg_ctl start` tách tiến trình nên cần slot đọc `postmaster.pid` (schema: số nguyên) và so khớp.
- **P2-06 P2 — Teardown chưa kín.** C15 chỉ xóa `pgdata_15432` (còn bản sao `pg18`, `dist`, pwfile); `Remove-Item -Recurse -Force` không có guard đường dẫn tuyệt đối đúng/không phải reparse point; C14 dùng `-m immediate` (nên `-m fast`); thiếu slot xác nhận không còn listener 15432 sau stop.
- **P3-07 — Env contract** chỉ liệt kê `DATABASE_URL` + `NODE_ENV`; cần nêu allowlist/clean env (PATH tối thiểu) như EP-01 đã yêu cầu cho packet.

## Điều người dùng cần quyết (từ hồ sơ)

1. Chấp nhận thư mục `D:\VAB AI-infra\` (khuyến nghị: có).
2. Nguồn pgvector: tự cung cấp bản từ Phase 6, hay cho phép **biên dịch từ nguồn** (tải 1 tarball đã ghim hash).
3. Cấp quyền tuần tự từng chặng.

## Bước tiếp theo

Gemini soạn Proposal03 sửa P2-01…P3-07 (chưa thực thi). Người dùng trả lời 3 quyết định trên. Sau khi Claude duyệt Proposal03, cấp quyền văn bản cho Chặng 0 → 1 → …; mọi mutation chạy theo slot đã duyệt.
