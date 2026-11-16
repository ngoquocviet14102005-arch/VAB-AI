# Prompt Gemini — Phase 7: kiểm tra và sửa tiếp cận (a11y) + responsive (T257, T258, T261)

Tiếp tục tại `D:\VAB AI`, nhánh **`phase-7`** (checkpoint: commit `4427846`). Đọc `AGENTS.md` (Next.js của dự án có thay đổi so với kiến thức cũ: đọc `node_modules/next/dist/docs/` trước khi viết mã framework) và:

- `docs/CURRENT_STATE.md`, `docs/EXECUTION_BACKLOG.md` (T257, T258, T261)
- `docs/DESIGN_SYSTEM.md`
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_EXECUTION_REPORT_01.md` (addendum 2–7: trạng thái e2e và các phát hiện UI)

Reviewer độc lập là **Claude**. Bạn là người viết; không tự đóng finding.

## Nhiệm vụ

1. **Kiểm tra** các màn hình sau ở viewport **1440×900, 1024×768, 390×844**, chế độ sáng và tối: đăng nhập, chat (rỗng, có câu trả lời, có trích dẫn), Trình xem nguồn, Kho tri thức, Tình huống (danh sách + hộp thoại chi tiết), Lịch sử, Cài đặt (drawer), các trang `/app/admin/*` (tổng quan, cơ cấu tổ chức, người dùng, chính sách, nhóm giới hạn, mô phỏng, ủy quyền).
2. Với mỗi màn hình kiểm: tên accessible của nút/link/trường (không trùng gây strict-mode), thứ tự tab và bẫy focus của dialog/drawer (mở → focus vào trong; Esc đóng → focus trả về nút mở), `aria-*` đúng vai trò, tương phản (WCAG AA 4.5:1 cho chữ thường, 3:1 cho chữ lớn/biểu tượng), mục tiêu chạm ≥ 24×24 CSS px ở 390px, không tràn ngang, không cắt nội dung ở 1024/390, hỗ trợ `prefers-reduced-motion`.
3. **Sửa** các lỗi tìm được trong `src/components/**` và CSS liên quan, với thay đổi nhỏ nhất đạt yêu cầu. Mỗi sửa phải có bằng chứng trước/sau (mô tả + vị trí `file:dòng`).
4. Thêm hoặc cập nhật test cho các sửa (Vitest/Testing Library trong `src/components/*.test.tsx`; e2e Playwright chỉ khi cần).

## Việc đã biết (đừng bỏ sót, nhưng đừng tự quyết thay người dùng)

- Mobile: ngăn "Lịch sử hội thoại" trong `chat-workspace.tsx` không còn nơi nào gọi `setHistoryOpen(true)`; khối lịch sử trong sidebar `hidden lg:flex`. **Chỉ báo cáo** như một "quyết định cần người dùng" kèm 2 phương án; không đổi hành vi sản phẩm.
- Form "Tạo ủy quyền", simulator (thông báo phụ thuộc ủy quyền), hộp thoại chính sách (Explicit Deny) và mốc thời gian mặc định (UTC so với local) đã được ghi ở addendum 6: **ngoài phạm vi**, không sửa.
- Hai nút "Mở menu tài khoản" (sidebar và top bar mobile) và hai nút "Đóng nguồn" (nền mờ + X) cùng tên accessible: đánh giá xem có cần phân biệt tên không.

## Ranh giới cứng

- Không sửa: cấu hình/biến AI (`.env*`, `src/modules/ai/**`), `src/modules/authorization/**`, `src/modules/auth/**`, `src/modules/security/**`, `drizzle/**`, `scripts/**`, `.gitignore`, ảnh `e2e/visual.spec.ts-snapshots/*` (nếu giao diện đổi làm visual lệch, **báo cáo, không tự cập nhật ảnh**).
- Không commit, không đổi nhánh, không `git reset/clean/stash`. Không cài thêm dependency (nếu cần công cụ axe, dùng bản đã có trong `node_modules`, nếu chưa có thì kiểm thủ công và nói rõ).
- Không đọc/ghi `.env.local`. Không gọi API AI thật; chạy app với AI giả (xem dưới).
- Không tạo file ngoài `src/`, `e2e/`, `docs/reviews/PHASE7_A11Y_RESPONSIVE_*`, `work/phase7/a11y-responsive01/` (thư mục mới).
- Không ghi "đã xác minh" cho thứ chưa chạy; phân biệt rõ **đã đo** và **suy luận từ mã**.

## Cách chạy app để kiểm (DB cô lập, AI giả)

Cụm PostgreSQL synthetic ở `D:\VAB AI-infra` có thể đang tắt. Nếu tắt, **dừng lại và báo người dùng/Claude dựng lại** thay vì tự cài. Nếu đang chạy (127.0.0.1:15432), khởi động app bằng biến môi trường tường minh (không nạp `.env.local`):

`DATABASE_URL=postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic`, `AUTH_SECRET=<chuỗi ngẫu nhiên ≥32 ký tự>`, `APP_URL=http://127.0.0.1:3000`, `ENABLE_DEMO_AUTH=false`, `AI_PROVIDER=fake`, `EMBEDDING_PROVIDER=fake`, `LIVE_AI_ENABLED=false`, `NODE_ENV=development`, rồi `node scripts/playwright-server.mjs`. Tài khoản kiểm: `employee@demo.local` / `DemoOnly!2026`; trang admin cần `ENABLE_DEMO_AUTH=true` và `sysadmin@demo.local`. Bộ đếm đăng nhập 8 lần/server là trong bộ nhớ: khởi động lại app khi bị đá về `/login`.

## Kiểm tra bắt buộc trước khi bàn giao

`npx tsc --noEmit`, `npx eslint <file đã sửa> --max-warnings=0`, `npx vitest run` cho các test component đã thêm/sửa, và nếu DB có: các e2e liên quan (`chat`, `interaction-audit`, `phase4`) trên app khởi động mới. Ghi lệnh, mã thoát và kết quả thật.

## Báo cáo bàn giao

Ghi `docs/reviews/PHASE7_A11Y_RESPONSIVE_GEMINI_REPORT_01.md`: (1) bảng finding (id, màn hình, viewport, mô tả, mức P1–P3, trạng thái Đã sửa/Cần quyết định/Hoãn), (2) danh sách file đã sửa với lý do, (3) lệnh kiểm và kết quả, (4) giới hạn chưa đo, (5) các "quyết định cần người dùng". Sau đó dừng và bàn giao **Claude** review; không bắt đầu việc khác.
