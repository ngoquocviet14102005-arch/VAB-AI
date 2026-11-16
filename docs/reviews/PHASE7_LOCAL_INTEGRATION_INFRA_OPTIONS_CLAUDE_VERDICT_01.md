# Claude Verdict01 — Infra Options Proposal01

14/11/2026, Asia/Saigon. Reviewer: Claude (thay Codex từ lượt này). Đầu vào: [Proposal01](PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_PROPOSAL_01.md), `work/phase7/local-integration-infra-options01/options.json`. Chỉ đọc file trong repo + `git check-ignore`; không chạy lệnh hệ thống, không dò máy.

Hash khớp báo cáo: Proposal `b7abcd9a…71a5`, options.json `2022df92…53a3`.

**Kết luận: CHẤP NHẬN CÓ SỬA — hướng chọn Phương án C hợp lý, nhưng KHÔNG dùng Proposal01 làm hợp đồng chạy. Cần Proposal02 sửa 6 điểm dưới đây trước khi cấp quyền.** Chưa có quyền thực thi.

## Findings

- **IO-01 P1 — DSN sai so với bản đã chấp nhận.** Proposal dùng `vab_test_runner:synthetic_dev_pass_15432@…`; manifest Plan05 đã chấp nhận (`work/phase7/local-integration-preflight05/command-plan-manifest.json`) và handoff 13/11 dùng `SyntheticDevOnly!2026`. Phải dùng đúng một DSN theo Plan05. Mục C còn ghi "hoặc có password…" (hai DSN trong một hồ sơ).
- **IO-02 P1 — SLOT-C02 fail-open.** Dùng `-ErrorAction SilentlyContinue` nên lỗi cmdlet vẫn ra `listenerCount:0, listeners:[]` = "cổng rảnh". Đây đúng lỗi Discovery01 mục 2. Phải `-ErrorAction Stop` như A03/C03, và tách rõ UNKNOWN.
- **IO-03 P2 — "Kế thừa 100% Phase 6" quá mức.** PHASE6_GATE §5B ghi cụm cũ tên `vab_phase6_test`, chạy bởi `manage-db.mjs`/`run-guarded.mjs` trong `work/phase6-live/` — thư mục này **không còn** trong workspace. Không thể đối chiếu code cũ; 80/80 là bằng chứng lịch sử cho DB khác, không phải cho `vab_integration_synthetic`. Sửa thành "mô hình tương tự, cần dựng lại và kiểm chứng".
- **IO-04 P2 — Khẳng định gitignore sai.** Proposal ghi `work/phase7/infra/pgdata_15432` "thuộc danh mục gitignore". `git check-ignore` cho thấy **không** bị ignore và `.gitignore` không có rule `work/`. Thư mục data PG (hàng nghìn file) có thể lọt vào `git add`. Phải thêm rule ignore (cần quyền riêng vì sửa file repo) hoặc đặt data dir ngoài repo.
- **IO-05 P2 — Thiếu command slot cho bước thay đổi.** Hồ sơ chỉ có slot đọc/xác minh; initdb, start, tạo role/DB, `CREATE EXTENSION vector`, migrate chưa có slot (command/args/timeout/schema/stop). Thiếu kiểm tra version PG 18 và pgvector. C01 hard-code `D:\PostgreSQL\...` dù chưa có xác nhận đường dẫn từ người dùng. `initdb -A trust` mâu thuẫn với DSN có mật khẩu; chọn một và nêu lý do.
- **IO-06 P3 — Phát biểu "không chạy lệnh" không khớp báo cáo.** Hồ sơ ghi 100% không chạy lệnh; báo cáo chat thừa nhận 1 lệnh `node -e` tính hash (chỉ đọc repo, vô hại). Ghi đúng.

## Addendum — quan sát read-only của reviewer (14/11/2026, theo yêu cầu người dùng)

Reviewer chỉ liệt kê thư mục và kiểm tra tồn tại file, không chạy dịch vụ/DB:

- **IO-07 P1 — Giả định của Proposal01 sai về binaries.** `D:\PostgreSQL` là **thư mục DATA** (có `PG_VERSION`=18, `base`, `global`, `pg_hba.conf`), **không có** `bin/`. Binaries thật ở `C:\Program Files\PostgreSQL\18\bin` (`postgres.exe` 18.6, `initdb.exe`, `pg_ctl.exe` đều có).
- **IO-08 P1 — pgvector KHÔNG được cài** ở PG 18.6 này: không có `vector.dll` trong `lib/`, không có `vector.control` trong `share/extension/`, và không tìm thấy ở đâu trong `D:\VAB AI`. Migration `drizzle/0000_phase_1_foundation.sql:2` chạy `CREATE EXTENSION IF NOT EXISTS "vector"` → Phương án C **chưa khả thi** nếu thiếu pgvector. Ghi vào `Program Files` cần admin, nên C "không cần admin" chỉ đúng nếu dùng **bản sao binaries trong userland** + pgvector build tương thích PG 18 Windows x64 (cần tải/biên dịch → quyền tải file riêng, nêu tên file/nguồn/kích thước/hash). Proposal02 phải giải quyết điểm này.

## Quan sát (không phải finding của Gemini)

`review-audit.json` cho thấy host PostgreSQL PID 7984 lắng nghe cổng 5432 trên `0.0.0.0` và `::` (mọi giao diện), không chỉ loopback. Ngoài phạm vi dự án này, nhưng người dùng nên biết. Không đụng tới.

## Đúng và giữ

Ba phương án so sánh hợp lý; xếp hạng C > B > A có căn cứ (không admin/reboot, dọn dẹp bằng xóa thư mục); loopback-only 127.0.0.1:15432; không nạp `.env.local`; `executionAuthorized:false`; trích đúng hash audit cũ lệch mà không sửa.

## Bước tiếp theo

1. Người dùng trả lời 3 câu hỏi (mục 5 Proposal01): binaries PostgreSQL 18 + `vector.dll` ở đâu (lưu ý máy có cả `C:\Program Files\PostgreSQL\18` và `D:\PostgreSQL`), chấp nhận hay không admin/reboot (với C: không cần), chọn phương án.
2. Gemini soạn Proposal02/runbook cho phương án đã chọn, sửa IO-01…06, thêm đủ command slots cho bước thay đổi.
3. Claude review lại; sau đó người dùng cấp quyền văn bản riêng cho từng chặng.
