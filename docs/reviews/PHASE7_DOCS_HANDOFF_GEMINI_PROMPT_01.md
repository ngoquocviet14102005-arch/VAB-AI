# Prompt Gemini — Phase 7: cập nhật tài liệu kho mã và gói bàn giao kỹ thuật (T270, T271, T272, T274)

Tiếp tục tại `D:\VAB AI`, nhánh **`phase-7`** (HEAD `eff5ff8`). Đọc `AGENTS.md` và:

- `docs/EXECUTION_BACKLOG.md` (T270–T274), `docs/CURRENT_STATE.md`, `docs/IMPLEMENTATION_PLAN.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, `docs/PRODUCT_SPEC.md`
- `docs/project-management/Timeline_v2_Canonical.md` (chuẩn timeline: **không ghi đè lịch sử**)
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_EXECUTION_REPORT_01.md` (hạ tầng DB native, seed, e2e, các phát hiện; addendum 1–7)
- `docs/reviews/PHASE7_A11Y_RESPONSIVE_CLAUDE_VERDICT_01.md`, `docs/reviews/PHASE6_GATE.md` §12
- `package.json` (script thật), `.env.example`, `drizzle/` (9 migration 0000–0008), `playwright.config.ts`, `e2e/`

Reviewer độc lập là **Claude**. Bạn là người viết; không tự đóng finding.

## Nhiệm vụ

1. **Cập nhật `docs/CURRENT_STATE.md`** theo hiện trạng thật (ngày 16/11/2026): nhánh `phase-7` và các commit (`2741110`, `4427846`, `eff5ff8`), trạng thái từng gate, số liệu kiểm tra **chỉ lấy từ bằng chứng có trong repo** (ví dụ e2e: auth 3/3, documents 4/4, interaction-audit 5/5, phase4 1/1, chat 3/3, admin 10/10, visual 7/7; vitest component 15 file/109 test), hạ tầng DB (PostgreSQL 18.6 + pgvector 0.8.7 native ở `127.0.0.1:15432`, không Docker), các phát hiện còn mở. Không sửa các phần lịch sử đã ghi 28/10 và 30/10: thêm mục mới "Cập nhật 16/11/2026" thay vì thay thế.
2. **Sửa đoạn lỗi thời** trong `docs/IMPLEMENTATION_PLAN.md` (V01: phạm vi hai bộ kế hoạch) và `README.md` (hướng dẫn chạy, kiểm thử, cấu trúc thư mục). Mỗi sửa phải chỉ rõ **đoạn cũ sai ở đâu** và nguồn sự thật (file/lệnh).
3. **Gói bàn giao kỹ thuật** — soạn `docs/HANDOFF_TECHNICAL.md`:
   - Yêu cầu hệ thống (Node, Python venv cho Presidio/Docling/reranker, PostgreSQL 18 + pgvector).
   - **Cài sạch từ đầu** trên Windows: lấy mã, `npm ci`, tạo `.env.local` từ `.env.example` (giải thích từng nhóm biến; **không điền khóa thật**), dựng PostgreSQL + pgvector (hai đường: Docker, và native userland đã dùng thật — mô tả thao tác đã làm: sao chép `bin/lib/share`, build pgvector v0.8.7 bằng MSVC `nmake /F Makefile.win`, `initdb`, `pg_ctl`, tạo role/DB, `CREATE EXTENSION vector`), migrate, seed (`seed.ts`, `seed-phase5b.ts`), `embed-backfill --fake`, khởi động app, đăng nhập thử.
   - Chạy kiểm thử: typecheck, lint, vitest (offline và DB), Playwright (từng file, lưu ý bộ đếm đăng nhập 8 lần/server và khởi động lại app giữa các file; admin cần `ENABLE_DEMO_AUTH=true`; **không** chạy `capture.spec.ts` vì ghi đè ảnh tham chiếu).
   - Cấu hình AI: bảng chọn nhà cung cấp (`fake`, `gemini`, `openai`, `compatible`, `compatible-internal`), các biến liên quan, **ràng buộc trong mã** (Gemini chỉ chấp nhận bộ model cố định tại `src/modules/ai/application/config.ts`; `compatible-internal` cần `AI_INTERNAL_APPROVED=true`; embedding cố định 1536 chiều; đổi embedding phải chạy lại `embed-backfill`). Chỉ mô tả, **không đọc `.env.local`**.
   - Dọn dẹp và rollback, sự cố thường gặp (cổng bận, đăng nhập bị đá về `/login`, pgvector thiếu, server lạnh gây đăng nhập chập chờn lần đầu).
4. **Đóng gói tài liệu dự án (T274):** soạn `docs/PACKAGE_INDEX.md` — mục lục các tài liệu chính (sản phẩm, kiến trúc, bảo mật, timeline, review/gate, báo cáo kiểm thử, kịch bản demo khi có), đánh dấu **tài liệu nào là chuẩn hiện hành, tài liệu nào là lịch sử/đóng băng**, và nơi nằm bằng chứng (`work/`, `docs/reviews/evidence/` **không nằm trong git**: ghi rõ cách lấy hoặc chúng chỉ ở máy cục bộ).
5. **Danh sách phát hiện sản phẩm còn mở** (mục trong `CURRENT_STATE.md`): form "Tạo ủy quyền" thiếu vai trò/mức độ mật/phạm vi; simulator mất thông báo phụ thuộc ủy quyền; hộp thoại chính sách mất dòng Explicit Deny; mốc thời gian mặc định form ủy quyền dùng UTC; dòng lịch sử lồng nút trong `role="button"`; `eslint .` toàn dự án đỏ (1 error, 7 warning); R08 NOT_VERIFIED_NOT_READY (e2e đã chạy thủ công trên PostgreSQL native, lệch Plan05/Docker); staging/production PENDING. Ghi đúng trạng thái; không tự khẳng định đã sửa.

## Quy tắc nội dung

- **Mọi con số, lệnh, tên biến, đường dẫn phải truy được tới file/lệnh trong repo hoặc báo cáo bằng chứng.** Không bịa số liệu; không suy diễn "đã chạy" cho thứ chưa chạy. Chỗ không chắc: đánh dấu `CẦN XÁC MINH`.
- Giọng văn tiếng Việt kỹ thuật, ngắn gọn, có mục lục; lệnh trong khối mã, mỗi lệnh một dòng.
- Prototype dữ liệu tổng hợp; **không** viết như hệ thống đã được VietABank nghiệm thu/vận hành. Giữ đúng ranh giới "chỉ phạm vi prototype".

## Ranh giới cứng

- **Không sửa:** `src/**`, `e2e/**`, `scripts/**`, `drizzle/**`, `.env*`, `.gitignore`, `docs/project-management/Timeline_v2_Canonical.md`, `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md`, `docs/reviews/PHASE6_*`, và mọi `docs/reviews/*_CODEX_*`, `*_CLAUDE_VERDICT_*` (lịch sử/đóng băng). Không sửa `docs/reviews/PHASE7_DEMO_*` (việc khác đang làm song song).
- Không commit/đổi nhánh/`git reset|clean|stash`. Không cài dependency. Không đọc/ghi `.env.local`, không chạy ứng dụng hay DB (việc này chỉ là tài liệu; nếu cần xác minh một lệnh, **đọc `package.json`/mã** thay vì chạy, và nói rõ đó là suy luận).
- Chỉ được ghi: `docs/CURRENT_STATE.md`, `docs/IMPLEMENTATION_PLAN.md`, `README.md`, `docs/HANDOFF_TECHNICAL.md` (mới), `docs/PACKAGE_INDEX.md` (mới), `docs/reviews/PHASE7_DOCS_HANDOFF_GEMINI_REPORT_01.md` (báo cáo). Không đụng file khác.

## Báo cáo bàn giao

`PHASE7_DOCS_HANDOFF_GEMINI_REPORT_01.md`: (1) bảng thay đổi theo từng file (đoạn cũ → đoạn mới → nguồn sự thật), (2) các mục đánh dấu `CẦN XÁC MINH` và vì sao, (3) lệnh đã chạy (nếu có) và mã thoát, (4) SHA256 các file mới, (5) giới hạn, (6) quyết định cần người dùng. Sau đó dừng và bàn giao **Claude** review (Claude sẽ chạy thử các lệnh trong gói bàn giao để kiểm chứng).
