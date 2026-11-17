# Claude Verdict01 — Package A: khôi phục chức năng admin + dọn lint (Gemini)

17/11/2026, Asia/Saigon. Reviewer: Claude. Đầu vào: [Report01](PHASE7_ADMIN_RESTORE_GEMINI_REPORT_01.md), diff working tree trên `phase-7` (HEAD `12e314d`): 6 file sửa + `admin-restore.test.tsx` mới. Reviewer đọc diff, **chạy lại** typecheck/lint/vitest (hai múi giờ) và **toàn bộ bộ e2e** trên DB synthetic vừa đặt lại sạch (AI giả, không nạp `.env.local`).

**Kết luận: CHẤP NHẬN. 4 chức năng admin đã khôi phục đúng, lint đã sạch, không có hồi quy; reviewer phát hiện và vá thêm một lỗi hạ tầng quan trọng (Tailwind quét `work/` gây sập dev server và `npm run lint`).**

## Đã kiểm chứng độc lập

- `tsc --noEmit` exit 0; `eslint src e2e scripts evaluation --max-warnings=0` exit 0; **`npm run lint` (eslint . --max-warnings=0) exit 0 trong ~14 giây** (sau khi thêm các thư mục sinh ra vào `globalIgnores`, xem HI-01).
- `vitest run src/components`: **16 file / 119 test PASS**; `admin-restore.test.tsx` 10/10 PASS ở cả `TZ=Asia/Ho_Chi_Minh` và `TZ=America/Los_Angeles` (kiểm tra sửa múi giờ không phụ thuộc máy).
- e2e (DB đặt lại sạch, app khởi động mới trước mỗi file): `visual` 7/7 (ảnh gốc **không đổi**), `chat` 3/3, `interaction-audit` 5/5, `auth` 3/3, `documents` 4/4, `phase4` 1/1, **`admin` 10/10** (31 giây; đăng nhập demo, **không** nới giới hạn đăng nhập).
- Nội dung diff khớp Report: form ủy quyền thêm chức danh, mức mật tối đa (4 mức), phạm vi truy cập (5 giá trị `AccessScope`), vai trò chức năng (checkbox, dùng prop `functionalRoles`); thông báo lỗi dùng `data.message || data.error` (API admin trả cả hai); `formatDateTimeLocal` thay `toISOString().slice(0,16)`; simulator hiển thị `simulation-delegation-dependency` khi `decisionDependsOnDelegation` (dữ liệu **đã có sẵn** trong `adminService.simulateAccess`, không đụng vùng cấm); chính sách tài liệu thêm Explicit Grant/Deny và nhãn "Deny luôn thắng mọi quy tắc cho phép".
- Không có tệp thuộc vùng cấm bị sửa (`src/modules/authorization|auth|security|ai`, `schema.ts`, `drizzle/**`, `scripts/**`, ảnh visual, spec khác).

## Findings

- **HI-01 P1 — Tailwind quét toàn repo làm sập dev server (reviewer đã vá).** Hai lượt e2e đầu của reviewer thất bại: mọi trang `500` với `Node.js subprocess crashed while evaluating loaders [postcss]` / `memory allocation … failed` (0xc0000409). Tái hiện chỉ với `GET /login`. Nguyên nhân: `@import "tailwindcss";` làm Tailwind v4 quét từ gốc dự án, mà `work/` (hàng chục nghìn tệp, hàng trăm MB) và `docs/reviews/evidence/` **không** bị `.gitignore`. Đã sửa `src/app/globals.css`: `@import "tailwindcss" source("../");` (chỉ quét `src/`). Bằng chứng không đổi giao diện: `visual` 7/7 với ảnh gốc cũ. Server nay cũng nhanh hơn (visual 13,6 giây so với ~22 giây). Đã ghi vào `HANDOFF_TECHNICAL.md` mục 5.6.
- **HI-02 P1 — `npm run lint` hỏng thực tế (reviewer đã vá).** Báo cáo đúng: `eslint .` không bỏ qua `work/` thì treo. Reviewer xác nhận: 173 giây rồi sập (mã thoát -1073740791). Đã thêm `work/**`, `scratch/**`, `.artifact-runtime/**`, `.vitest/**`, `Prompt/**` vào `eslint.config.mjs` (Gemini đã đề xuất đúng ở mục "Quyết định cần người dùng"). Giờ `npm run lint` exit 0 trong ~14 giây.
- **HI-03 P3 — Màu cố định không có biến thể dark mode ở UI mới.** `permission-simulator-view.tsx` (`bg-amber-50 text-amber-900`), `document-policies-view.tsx` (`bg-emerald-50/30`, `hover:bg-white text-[var(--ink)]` ...) và vài chỗ khác dùng lớp màu Tailwind cố định. Ở dark mode, `hover:bg-white` kết hợp `text-[var(--ink)]` (chữ sáng) có nguy cơ chữ gần như vô hình khi rê chuột — đúng loại lỗi tương phản mà đợt a11y vừa dọn. Chưa đo trên trình duyệt (dark mode); ghi nhận cho lượt UI/a11y sau, không chặn.
- **HI-04 P3 — Thiết kế `loginAsSysadmin` của `e2e/admin.spec.ts`.** Dùng biến module lưu cookie và tái sử dụng giữa các test để tránh giới hạn đăng nhập 8 lần/server. Chạy được (10/10) và hợp lý với ràng buộc "không sửa `security/**`", nhưng các test không còn độc lập hoàn toàn (test sau dùng phiên của test trước; chạy riêng một test vẫn đăng nhập lại bình thường). Chấp nhận; nên giữ ghi chú trong spec. Nếu về sau seed có mật khẩu cho `sysadmin` (Package B), có thể đơn giản hóa.
- **HI-05 P3 — Báo cáo.** Mọi con số trong Report01 truy được và khớp phép đo của reviewer (16 file/119 test, 10 test mới, 10/10 e2e). Ghi chú đúng về `vitest` mặc định và `eslint .` treo. Không phát hiện chi tiết bịa lần này.

## Đã vá bởi reviewer (4 thay đổi)

`src/app/globals.css` (HI-01), `eslint.config.mjs` (HI-02), `docs/HANDOFF_TECHNICAL.md` mục 5.6, và các tệp verdict này.

## Bước tiếp theo

Package A đóng. Gemini có thể bắt đầu **Package B** (`PHASE7_PILOT_LOGIN_GEMINI_PROMPT_01.md`: tài khoản pilot đăng nhập được); sau khi commit Package A để Package B có nền sạch.
