# Phase 7 — Cài sạch từ đầu & dry-run Hành trình C (18/11/2026)

## 1. Cài sạch theo `HANDOFF_TECHNICAL.md`
Thực hiện trong `D:\VAB-clean-install` (clone mới nhánh `phase-7`, cụm PostgreSQL 18.6 + pgvector 0.8.7 mới, cổng 15433, tách khỏi cụm 15432). Người chạy: Claude (tự động hóa các bước trong tài liệu).

| Bước | Kết quả |
|---|---|
| 2.1 clone + `npm ci` | PASS (92 s) |
| 2.2 `.env.local` từ `.env.example` | PASS (sau khi sửa script của tôi; lỗi không thuộc tài liệu) |
| 2.3B copy bin/lib/share/include, build pgvector (`nmake`), `initdb`, start, role/DB/`CREATE EXTENSION vector` (0.8.7) | PASS |
| 2.4 `db:migrate` | PASS |
| 2.5 `db:seed:all` | PASS (8 người dùng pilot có mật khẩu) |
| 2.6 `embed:backfill -- --fake` | PASS (18 chunk ready) |
| 2.7 `npm run dev` + đăng nhập employee, rm.khdn, sysadmin, admin | PASS 4/4 |
| 3 typecheck, lint, vitest `src/components` (119/119), e2e `auth.spec.ts` (4/4) | PASS |

**Lỗi tài liệu tìm thấy và đã sửa:** `initdb` không chỉ định bảng mã nên máy locale tiếng Việt tạo cụm `WIN1258`; seed lỗi "no equivalent in encoding WIN1258". Đã thêm `-E UTF8 --locale=C` vào [HANDOFF_TECHNICAL.md](../HANDOFF_TECHNICAL.md) (§2.3B bước 3) và chạy lại từ initdb: PASS.

Chưa kiểm: Docker (nhánh A), build production từ bản clone sạch, toàn bộ bộ e2e/vitest-DB trên bản clone sạch (chỉ chạy gate nhanh nêu trên).

## 2. Dry-run tự động Hành trình C
Theo [phiếu chạy](PHASE7_JOURNEY_C_PRESENTER_RUNSHEET_01.md): `ENABLE_DEMO_AUTH=false`, DB native 15432, fake AI. Kết quả **10/10 kiểm tra đạt** (rm.khdn bị chuyển `/app/forbidden` và 2 câu hỏi; analyst.credit và head.khdn.sme thấy tài liệu thẩm định; auditor thấy báo cáo kiểm toán; employee.khdn không thấy; retail.staff bị từ chối; sysadmin vào được admin nhưng chat bị từ chối). Bằng chứng (ngoài git): `work/phase7/journeyc-dryrun/` (`dryrun-results.json`, ảnh chụp từng bước).

Giới hạn: đây không phải buổi chạy có người trình bày thật; việc đó vẫn cần người dùng sắp xếp.
