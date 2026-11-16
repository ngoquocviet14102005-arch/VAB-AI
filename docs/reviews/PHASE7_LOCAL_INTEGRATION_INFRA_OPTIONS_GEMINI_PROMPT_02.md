# Prompt Gemini — Proposal02: runbook Phương án C (chỉ soạn tài liệu, KHÔNG thực thi)

Tiếp tục tại `D:\VAB AI`. Đọc `AGENTS.md` và:

- `docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_CLAUDE_VERDICT_01.md` (kèm Addendum) — **nguồn có hiệu lực**, thay vai trò Codex; reviewer từ nay là Claude.
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_PROPOSAL_01.md` (nền, nhưng sửa theo verdict)
- `work/phase7/local-integration-preflight05/command-plan-manifest.json` (DSN/SQL/role đã chấp nhận)
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_DISCOVERY_CODEX_VERDICT_01.md`, `drizzle/0000_phase_1_foundation.sql` (dòng 2: `CREATE EXTENSION vector`)

## Quyết định của người dùng và sự kiện đã quan sát (reviewer, read-only)

- Người dùng chọn **Phương án C** (cụm PostgreSQL userland, 127.0.0.1:15432, không Windows Service, không Docker, không admin/reboot).
- `D:\PostgreSQL` là thư mục **DATA** của cụm 5432 (PID 7984) — **tuyệt đối không dùng, không ghi, không đọc nội dung**.
- Binaries PostgreSQL 18.6 có ở `C:\Program Files\PostgreSQL\18\bin` (`postgres.exe`, `initdb.exe`, `pg_ctl.exe`).
- **pgvector chưa được cài** ở đó (không `vector.dll`, `vector.control`), và không có bản nào trong `D:\VAB AI`. Migration cần `CREATE EXTENSION vector`. Ghi vào `Program Files` cần admin → không dùng.

## Nhiệm vụ

Chỉ soạn `docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_PROPOSAL_02.md` và một JSON ở `work/phase7/local-integration-infra-options02/` (thư mục mới). Hồ sơ phải:

1. **Giải quyết pgvector không cần admin.** Đề xuất (và so sánh ngắn) cách: sao chép binaries PG 18.6 từ `Program Files` sang thư mục userland riêng (ví dụ `D:\VAB AI-infra\pg18\` hoặc `work/phase7/infra/pg18/` — nêu rõ chọn đâu và vì sao), rồi thêm pgvector tương thích **PG 18 Windows x64** vào bản sao đó. Với pgvector, nêu các nguồn khả dĩ (bản dựng sẵn / tự biên dịch bằng MSVC), phiên bản cụ thể, và **mỗi lần tải/cài là một hành động cần quyền riêng**: ghi tên file, nguồn, kích thước dự kiến, cách kiểm SHA256, ai chạy. Không tự tải. Nếu không có nguồn đáng tin cậy thì nói thẳng "C chưa khả thi" và đề xuất phương án thay thế.
2. **Sửa 8 findings IO-01…IO-08.** Dùng đúng DSN của Plan05 (một DSN duy nhất, đối chiếu manifest); C02 phải `-ErrorAction Stop` với schema `queryStatus`/`listeners` và unknown giữ UNKNOWN; bỏ câu "kế thừa 100% Phase 6" (script `work/phase6-live/` không còn; cụm cũ DB `vab_phase6_test`); xử lý gitignore (data dir đặt ngoài repo, hoặc đề xuất rule `.gitignore` như một thay đổi cần quyền riêng — không tự sửa); chọn `trust` hay mật khẩu và nhất quán với DSN; khẳng định đúng về lệnh đã chạy.
3. **Đủ command slots cho mọi bước thay đổi** (mỗi slot: id, command/args, cwd, timeout, precondition, output schema bắt buộc, stop condition, shell false, ai chạy, cần quyền gì): kiểm binaries + version 18.6; kiểm cổng 15432 trống; tạo data dir; `initdb`; start `postgres` loopback-only; kiểm listener đúng PID; tạo role/DB theo Plan05; cài/kiểm `vector` và `SELECT extversion`; migrate; seed; stop; dọn dẹp; rollback. Cổng 5432 và `D:\PostgreSQL` là OUT_OF_SCOPE_PROTECTED.
4. Nêu thứ tự chặng và **từng chặng cần quyền văn bản riêng** của người dùng; kèm danh sách quyết định người dùng phải đưa ra (vị trí thư mục, nguồn pgvector, mật khẩu).

## Ranh giới cứng

- Chỉ đọc file trong repo và ghi 2 artifact mới. Không chạy lệnh hệ thống (`where`, `docker`, `wsl`, `psql`, `pg_ctl`, `initdb`, `winget`, `choco`, `Get-NetTCPConnection`, `Test-Path` ngoài repo…), không tải, không cài, không copy binaries, không đọc `.env*`, không kết nối DB, không đọc nội dung `D:\PostgreSQL` hay `C:\Program Files\PostgreSQL`. Những quan sát ở trên là của reviewer; coi là "đã được reviewer ghi nhận", chưa phải bạn xác minh.
- Không sửa `src/`, `scripts/`, `e2e/`, `drizzle/`, config, `.gitignore`; không sửa/ghi đè verdict/plan/evidence cũ; không tạo runner; không tạo Packet10.
- Phân biệt rõ **bằng chứng trong tài liệu** và **giả định cần kiểm sau**. `executionAuthorized:false`, `executed:false`.
- Nếu bạn buộc phải chạy một lệnh (kể cả tính hash), khai thẳng lệnh đó trong báo cáo; không ghi "100% không chạy lệnh" nếu không đúng.

## Bàn giao

Cuối hồ sơ: file đã đọc/ghi, SHA256 của 2 artifact mới, danh sách lệnh đã chạy (nếu có), giới hạn còn lại. Dừng và bàn giao **Claude** review; chờ người dùng cấp quyền từng chặng.
