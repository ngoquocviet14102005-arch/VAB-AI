# Prompt Gemini — Phase 7: kịch bản demo chạy trên app thật (T259, T264, T263)

Tiếp tục tại `D:\VAB AI`, nhánh **`phase-7`** (HEAD `eff5ff8`). Đọc `AGENTS.md` và:

- `docs/EXECUTION_BACKLOG.md` (T259, T263, T264, T266–T269), `docs/CURRENT_STATE.md`
- `docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_05.md` (bản thảo cũ kiểu "không DB": **chỉ tham khảo bố cục và nhãn trạng thái**, không coi nội dung là đã chạy thật)
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_EXECUTION_REPORT_01.md` (DB, seed, tài khoản, e2e đã chạy; addendum 5–7)
- `e2e/chat.spec.ts`, `e2e/phase4.spec.ts`, `e2e/interaction-audit.spec.ts`, `e2e/admin.spec.ts` (các hành trình đã tự động hoá)
- `scripts/seed.ts`, `scripts/seed-phase5b.ts` (dữ liệu có thật để nói trong demo)

Reviewer độc lập là **Claude**. Bạn là người viết; không tự đóng finding.

## Nhiệm vụ

Soạn **kịch bản demo cuối cùng chạy trên ứng dụng thật (có PostgreSQL), AI giả tất định**, kèm bộ câu hỏi mẫu và kết quả kỳ vọng **đã được chạy thật**.

1. **Hai hành trình chính** (mỗi hành trình 5–8 phút khi trình bày):
   - **A. Nhân viên:** đăng nhập → hỏi quy trình ("How do I verify identity evidence?") → câu trả lời có căn cứ + trích dẫn → mở Trình xem nguồn → phản hồi hữu ích → tạo tình huống từ hội thoại → xem tình huống → đăng xuất. Thêm 1 nhánh **từ chối an toàn** (câu hỏi không có căn cứ) và 1 nhánh **ngoài phạm vi quyền** (tài liệu nằm ngoài quyền người dùng) để cho thấy phân quyền.
   - **B. Quản trị:** đăng nhập quản trị (`sysadmin@demo.local`, cần `ENABLE_DEMO_AUTH=true`) → tổng quan → cơ cấu tổ chức (khung chính thức và pilot KHDN) → người dùng & phân quyền → chính sách tài liệu → nhóm giới hạn → **Mô phỏng truy cập** (một ca ALLOW, một ca DENY, giải thích từng bước) → ủy quyền tạm thời (tạo, duyệt/từ chối, thu hồi).
2. **Bộ câu hỏi mẫu** (bảng): câu hỏi, tài khoản, tài liệu/đoạn nguồn kỳ vọng, hành vi kỳ vọng (STRONG / từ chối / bị chặn quyền), và **văn bản trả lời thực tế đã ghi lại** từ lần chạy (AI giả tất định nên lặp lại được).
3. **Xác minh dữ liệu demo (T263):** liệt kê dữ liệu seed mà kịch bản dựa vào (26 nút OFFICIAL_SKELETON, 6 PILOT_DEMO, 8 người dùng pilot, 7 tài liệu A–G, 4 nhóm giới hạn, tài khoản cơ bản) và đối chiếu từng điểm với DB thật bằng truy vấn **chỉ đọc**.
4. **Runbook dựng/đặt lại demo:** thứ tự lệnh để đưa DB về trạng thái demo sạch (drop/create DB, migrate, seed, seed-phase5b, embed-backfill `--fake`), cách khởi động app, thời gian ước tính, dấu hiệu sẵn sàng, cách khởi động lại để reset bộ đếm đăng nhập 8 lần/server. Chỉ **viết hướng dẫn**; không tạo script mới trong `scripts/`.
5. **Diễn tập thật:** chạy từng bước của hai hành trình bằng Playwright (script thăm dò đặt trong `work/phase7/demo01/`, không thêm vào `e2e/`), ghi ảnh chụp từng bước vào `work/phase7/demo01/shots/` và danh sách các bước **thất bại / chậm / dễ vỡ** (kèm thời gian đo).
6. **Phần trung thực:** mục riêng "Điều demo KHÔNG chứng minh": AI là bộ giả tất định (chưa phải mô hình thật), embedding giả, không có SSO/MFA, DB cục bộ không phải staging, "Nghiên cứu sâu" chưa khả dụng, dữ liệu 100% tổng hợp. Mọi câu lời thoại phải khớp với thứ app thật hiển thị.

## Việc đã biết (đừng bỏ sót)

- Admin UI Phase 7 **không còn** ở form "Tạo ủy quyền": vai trò chức năng, mức độ mật tối đa, phạm vi truy cập (mặc định INTERNAL/ORG_UNIT). Ca ủy quyền mật phải tạo qua API (như `e2e/admin.spec.ts`). Simulator không còn thông báo "phụ thuộc vào ủy quyền". **Ghi đúng hiện trạng**, đừng hứa tính năng đã mất.
- Trang tình huống rỗng chỉ khi DB sạch; dữ liệu e2e tích lũy sẽ làm ảnh/lời thoại lệch → dùng DB vừa reset cho lần quay cuối.
- Test đăng nhập đầu tiên sau khi khởi động server lạnh có thể bị chập chờn (form gửi 400 vì điền trước khi trang nạp xong): làm nóng bằng một lần mở `/login` trước.

## Ranh giới cứng

- Không sửa: `src/**`, `e2e/**` (kể cả ảnh visual), `scripts/**`, `drizzle/**`, cấu hình AI, `.env*`, `.gitignore`. Không commit/đổi nhánh/`git reset|clean|stash`. Không cài dependency.
- Không đọc/ghi `.env.local`. Không gọi API AI thật; chạy app với AI giả.
- Không ghi vào DB 5432 (`D:\PostgreSQL`) hay Supabase. Chỉ DSN synthetic dưới đây.
- Chỉ ghi: `docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md` (kịch bản + bảng + runbook + mục trung thực), `docs/reviews/PHASE7_DEMO_GEMINI_REPORT_01.md` (báo cáo bàn giao), `work/phase7/demo01/**`.
- Phân biệt **đã chạy thật (kèm lệnh, mã thoát, thời gian)** với **suy luận từ mã**. Không viết "đã xác minh" cho điều chưa chạy.

## Cách chạy (DB cô lập, AI giả)

Kiểm tra cụm PostgreSQL synthetic ở `127.0.0.1:15432` (thư mục `D:\VAB AI-infra`). **Nếu tắt: dừng lại và báo người dùng/Claude dựng lại; không tự cài hay khởi động dịch vụ DB.** Nếu chạy, khởi động app (không nạp `.env.local`) với biến môi trường tường minh:

`DATABASE_URL=postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic`, `AUTH_SECRET=<ngẫu nhiên ≥32 ký tự>`, `APP_URL=http://127.0.0.1:3000`, `NEXT_PUBLIC_APP_URL=http://127.0.0.1:3000`, `AUTH_COOKIE_NAME=vab_session`, `AI_PROVIDER=fake`, `AI_MODEL=deterministic-grounded-v1`, `EMBEDDING_PROVIDER=fake`, `EMBEDDING_MODEL=deterministic-hash-v1`, `LIVE_AI_ENABLED=false`, `OPENAI_API_KEY=`, `GEMINI_API_KEY=`, `NODE_ENV=development`, `PORT=3000`, và `ENABLE_DEMO_AUTH=false` (hành trình A) hoặc `true` (hành trình B), rồi `node scripts/playwright-server.mjs`. Tài khoản: `employee@demo.local` / `DemoOnly!2026`; quản trị `sysadmin@demo.local` cùng mật khẩu (cần demo auth). Bộ đếm đăng nhập là trong bộ nhớ: khởi động lại app khi bị đá về `/login`. Chỉ **một** server trên cổng 3000 tại một thời điểm; nếu cổng bận do tiến trình không phải của bạn, dừng và báo.

## Báo cáo bàn giao

`PHASE7_DEMO_GEMINI_REPORT_01.md`: (1) tóm tắt kết quả diễn tập từng hành trình (bước, kết quả thực tế, thời gian), (2) danh sách bước thất bại/dễ vỡ, (3) đối chiếu dữ liệu demo (truy vấn đã dùng + kết quả), (4) file đã ghi (+ SHA256), (5) lệnh đã chạy và mã thoát, (6) giới hạn chưa đo, (7) quyết định cần người dùng. Sau đó dừng và bàn giao **Claude** review.
