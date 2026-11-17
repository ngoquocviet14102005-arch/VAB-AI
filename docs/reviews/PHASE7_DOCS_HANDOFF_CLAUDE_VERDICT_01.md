# Claude Verdict01 — Docs + Handoff Report01 (Gemini)

17/11/2026, Asia/Saigon. Reviewer: Claude. Đầu vào: [Report01](PHASE7_DOCS_HANDOFF_GEMINI_REPORT_01.md), các file được sửa/tạo: `README.md`, `docs/CURRENT_STATE.md` (mục 7), `docs/IMPLEMENTATION_PLAN.md`, `docs/HANDOFF_TECHNICAL.md`, `docs/PACKAGE_INDEX.md`. Reviewer kiểm tự động đường dẫn/liên kết/lệnh npm, **chạy thật** các bước nghi vấn của gói bàn giao trên DB tạm và máy này.

**Kết luận: CHẤP NHẬN CÓ SỬA. Đã vá tại chỗ 4 lỗi sự thật/chạy-được (H-01…H-04); các điểm còn lại là ghi chú.**

## Đã kiểm chứng đúng

- Phạm vi ghi: chỉ 5 file được phép (+ báo cáo); `src/**`, `e2e/**`, `scripts/**`, `drizzle/**`, `.env*`, các file đóng băng không bị đụng.
- Mọi lệnh `npm run …` trong `HANDOFF_TECHNICAL.md`, `PACKAGE_INDEX.md`, `README.md` đều tồn tại trong `package.json` (`embed:backfill`, `db:seed:all`, `test:live-ai`…). `README.md` đã bỏ `test:live-gemini` không tồn tại.
- Số liệu chất lượng ở `CURRENT_STATE` mục 7 khớp các phép đo của reviewer: ESLint 1 error / 7 warning (ở file không phải Gemini sửa), vitest component 15 file / 109 test, Playwright 33 test / 7 file (3+4+5+1+3+10+7).
- Cụm PostgreSQL 18.6 + pgvector 0.8.7, cổng 15432, mô tả đúng thực tế đã dựng ở Phase 7; PG17 trong Docker khớp `docker-compose.yml` (`pgvector/pgvector:pg17`).

## Findings (đã vá bởi reviewer)

- **H-01 P1 — Bước build pgvector trong `HANDOFF_TECHNICAL.md` thất bại như viết.** Hướng dẫn chỉ sao chép `bin`, `lib`, `share` rồi đặt `PGROOT=D:\VAB AI-infra\pg18`. Reviewer chạy thật: `fatal error C1083: Cannot open include file: 'postgres.h'` vì bản sao không có `include`. Đã sửa: thêm `Copy-Item … \include`, và ghi rõ cách đã dùng thật ở Phase 7 (build với `PGROOT` hệ thống rồi chép `vector.dll`, `vector.control`, `vector--*.sql` vào bản sao).
- **H-02 P2 — Đường dẫn bịa `docs/reviews/PHASE5_FINAL_AUDIT.md`** (không tồn tại; không có file `PHASE5*` nào trong `docs/reviews`) được dùng làm "nguồn sự thật" và liên kết trong `CURRENT_STATE.md`, `PACKAGE_INDEX.md`, báo cáo. File thật: `evaluation/reports/phase-5-final-audit.md` (commit `210e82b`). Đã sửa hai tài liệu; báo cáo giữ nguyên (lịch sử).
- **H-03 P2 — Số liệu seed sai.** Tài liệu ghi `db:seed` tạo "12 người dùng demo, 19 tài liệu". Reviewer đo trên DB trống: sau `seed.ts` là **4 users / 12 documents / 0 org_units**; 12 / 19 / 32 là tổng sau cả `seed-phase5b.ts`. Đã sửa.
- **H-04 P2 — Liên kết markdown trong `PACKAGE_INDEX.md` tính từ gốc repo** nên hỏng khi xem file trong `docs/` (ví dụ `docs/…` thành `docs/docs/…`). Đã chuyển 25 liên kết thành đường dẫn tương đối đúng.
- **H-05 P3 — Lệnh đặt lại DB** dùng `DROP DATABASE IF EXISTS …` không có `WITH (FORCE)` sẽ lỗi nếu app còn kết nối. Đã thêm `WITH (FORCE)`.

## Ghi chú (không sửa)

- `CURRENT_STATE.md` còn nhắc `cases/page.tsx`, `knowledge/page.tsx`, `src/modules/observability/application/observability.ts` — văn bản lịch sử 28/10 đã có từ trước (file đã đổi chỗ); `IMPLEMENTATION_PLAN.md` còn `test:live-gemini` trong dòng checklist lịch sử. Giữ nguyên theo quy tắc "không ghi đè lịch sử".
- Các lệnh native PostgreSQL (`psql -p 15432 -U postgres …`) hỏi mật khẩu tương tác; chưa có `PGPASSWORD`. Mật khẩu trong tài liệu (`vab_dev_password_2026`) khác DSN synthetic dùng ở Phase 7 (`SyntheticDevOnly!2026`): nhất quán trong nội bộ tài liệu, nhưng người dùng cần dùng cùng một giá trị ở `DATABASE_URL` của `.env.local`.
- `npm run db:migrate | db:seed:all | embed:backfill` nạp `.env.local`: `DATABASE_URL` trong file đó phải trỏ đúng DB đích trước khi chạy (đã có cảnh báo tương tự ở `CURRENT_STATE`).
- Chưa chạy trọn quy trình "cài sạch từ đầu" (npm ci, dựng cụm mới, v.v.) từ đầu đến cuối; đã kiểm các bước có nghi vấn (build pgvector, seed, runbook reset ở lượt demo). **Đề xuất:** khi có thời gian, chạy đủ quy trình trên một thư mục sạch để chốt.

## Quyết định cần người dùng

Ba thay đổi sản phẩm admin (form ủy quyền, simulator, nhãn Explicit Deny), R-06 (nợ lint), R08 (runner Packet09 lệch hạ tầng) và mật khẩu pilot đã được ghi trong tài liệu dưới dạng "CẦN XÁC MINH"; chờ quyết định.
