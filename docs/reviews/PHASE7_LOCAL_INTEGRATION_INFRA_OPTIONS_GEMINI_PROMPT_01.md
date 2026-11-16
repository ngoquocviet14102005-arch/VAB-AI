# Prompt Gemini — Hồ sơ phương án hạ tầng DB cục bộ (chỉ soạn tài liệu, KHÔNG thực thi)

Tiếp tục tại `D:\VAB AI`. Đọc `AGENTS.md` và:

- `docs/reviews/PHASE7_LOCAL_INTEGRATION_DISCOVERY_CODEX_VERDICT_01.md` (kết luận hiện hành)
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_ACTIVATION_CODEX_VERDICT_02.md`
- `work/phase7/local-integration-discovery-codex-review01/review-audit.json`
- `docs/CURRENT_STATE.md` §2–3 (cụm PostgreSQL 18.6 + pgvector 0.8.7 cô lập đã dùng ở Phase 6, `127.0.0.1:15432`) và `docs/reviews/PHASE6_GATE.md` §12

## Bối cảnh

STEP-00 Discovery01 đã chạy và Codex kết luận **BLOCKED**: không tìm thấy Docker CLI trên PATH và ở fallback Docker Desktop mặc định. Người dùng xác nhận **chưa cài Docker**. Packet09 offline (EP-01/02/03) CLOSED; canonical R08 NOT_VERIFIED_NOT_READY; journeys DB-backed thật NOT RUN. Không mở lại các phần đó.

## Nhiệm vụ

Chỉ soạn **một hồ sơ đề xuất** `docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_OPTIONS_PROPOSAL_01.md` (và tối đa một JSON máy đọc được ở `work/phase7/local-integration-infra-options01/`, thư mục mới). Hồ sơ so sánh các phương án để có một PostgreSQL + pgvector **cô lập, synthetic** phục vụ T263 và các journeys demo:

- **A. Docker Desktop** (cần WSL2/backend, có thể cần reboot).
- **B. PostgreSQL 18 + pgvector native**, cluster riêng (data dir riêng, cổng 15432, chỉ 127.0.0.1), không đụng cluster/dịch vụ hệ thống hiện có.
- **C. Phương án khác nếu có căn cứ** (nêu rõ vì sao).

Mỗi phương án phải có: điều kiện tiên quyết; chính xác cái gì sẽ được cài/tạo/mở cổng; quyền admin hay reboot có cần không; cách cô lập khỏi `.env.local`/Supabase Dev và DB 5432; DSN synthetic duy nhất đã công bố (`vab_test_runner@127.0.0.1:15432/vab_integration_synthetic`); cách xác minh sau cài (lệnh read-only, schema kết quả rõ ràng, stop gate); cách dọn/rollback; rủi ro; điểm Codex cần review và điểm người dùng phải cấp quyền riêng. Cuối hồ sơ: **một đề xuất có xếp hạng** kèm lý do, và danh sách câu hỏi người dùng cần trả lời.

Mỗi bước thực thi tương lai phải được viết như một command slot rời: command, args, cwd, timeout, precondition, output schema, điều kiện dừng. Tuyệt đối không dùng "nếu `{}` thì coi là rảnh/false"; unknown giữ là UNKNOWN (bài học Discovery01 mục 2–3).

## Ranh giới cứng

- **Chỉ đọc file trong repo và ghi 2 artifact mới nêu trên.** Không chạy bất kỳ lệnh hệ thống nào: không `where`, `docker`, `wsl`, `psql`, `pg_ctl`, `initdb`, `winget`, `choco`, không query cổng/registry/dịch vụ, không kiểm tra thư mục cài đặt ngoài repo.
- Không cài, tải, bật/tắt dịch vụ, sửa PATH/registry/WSL, reboot; không kết nối DB 5432/15432/cloud; không đọc `.env*` thật; không nạp seed/migration.
- Không tạo runner thường trực, không chạy lại runner/discovery cũ, không ghi đè hay sửa verdict/plan/evidence/audit cũ (kể cả `activation02/preservation-audit.json` đã lệch hash — chỉ trích dẫn, không phục hồi).
- Không sửa `src/`, `scripts/`, `e2e/`, `drizzle/`, config. Không tạo Packet10.
- Không tự khẳng định điều chưa quan sát: ghi rõ cái gì là **bằng chứng trong tài liệu** và cái gì là **giả định cần kiểm sau**. Không viết "đã xác minh" cho thứ chưa chạy.
- Hồ sơ không phải quyền thực thi; ghi rõ `executionAuthorized:false`.

## Báo cáo bàn giao

Cuối hồ sơ ghi: danh sách file đã đọc/ghi, hash SHA256 của 2 artifact mới, xác nhận không chạy lệnh hệ thống nào (nếu có sai lệch phải nêu thẳng), giới hạn còn lại. Sau đó dừng và bàn giao Codex review độc lập; chờ người dùng chọn phương án và cấp quyền bằng văn bản trước khi bất kỳ bước nào được thực thi.
