# Claude Verdict01 — Package B: tài khoản pilot đăng nhập được (Gemini)

18/11/2026, Asia/Saigon. Reviewer: Claude. Đầu vào: [Report01](PHASE7_PILOT_LOGIN_GEMINI_REPORT_01.md), diff working tree trên `phase-7` (HEAD `8585f40`): `scripts/seed-phase5b.ts`, `e2e/auth.spec.ts`, `src/modules/authorization/infrastructure/seed-phase5b.test.ts` (mới), `docs/CURRENT_STATE.md`, `docs/HANDOFF_TECHNICAL.md`, `docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md`; dữ liệu thô `work/phase7/pilot01/`. Reviewer **đặt lại DB sạch bằng runbook, chạy lại toàn bộ e2e và tự thăm dò quyền** (không dùng `.env.local`, AI giả).

**Kết luận: CHẤP NHẬN. 8 tài khoản pilot đăng nhập được và phân quyền cho kết quả đúng thiết kế; không phát hiện rò rỉ tài liệu. Có 3 ghi chú nhỏ; reviewer đã thêm chốt chặn production cho hai script seed theo đề xuất của Gemini.**

## Đã kiểm chứng độc lập

- **Seed idempotent (DB tạm):** `seed-phase5b.ts` chạy 2 lần đều exit 0; số dòng `user_roles` (11), `user_org_assignments` (8), người dùng có hash (12) **không đổi** giữa hai lần; test `seed-phase5b.test.ts` 3/3 PASS (chỉ đọc, `describe.skip` khi không có `DATABASE_URL`).
- **e2e trên DB đặt lại sạch bằng runbook:** `visual` 7/7, `chat` 3/3, `interaction-audit` 5/5, `auth` **4/4** (gồm test mới `rm.khdn` đăng nhập, `employee.khdn` bị chặn khỏi admin), `documents` 4/4, `phase4` 1/1, và **`admin` 10/10 với `ENABLE_DEMO_AUTH=false`** — nghĩa là `sysadmin@demo.local` đăng nhập bằng mật khẩu DB (trước đây phải bật demo auth).
- **Thăm dò quyền của reviewer (12 câu, 6 tài khoản, câu hỏi không chứa cụm dấu hiệu, chỉ đọc phần trả lời của trợ lý): 12/12 khớp kỳ vọng.** Được phép: `analyst.credit` → Doc C (có nội dung "chỉ số tài chính, phương pháp chiết khấu dòng tiền"), `head.khdn.sme` → Doc D, `auditor` → Doc G. Bị chặn (không có nội dung tài liệu): `rm.khdn` → Doc C, D; `analyst.credit` và `employee.khdn` → Doc G; `employee.khdn` → Doc C; `auditor` → Doc F (nhóm HR_SENSITIVE); `sysadmin` → Doc C, Doc G (trả `INSUFFICIENT`, quyền quản trị kỹ thuật không bypass). Kết quả: `work/phase7/pilot01-review/probe-results.json`.
- **Dữ liệu thô của Gemini khớp bảng báo cáo:** reviewer quét văn bản từng câu trả lời trong `pilot-results.json`: không có nội dung Doc C với `rm.khdn`; không có nội dung Doc G ở bất kỳ ai ngoài `auditor`; `retail.staff` và `sysadmin` nhận `INSUFFICIENT` như báo cáo.
- Phạm vi ghi: chỉ các tệp được phép; không đụng `src/**` ngoài test mới; không đổi UUID/gán quyền V2.
- Phát hiện P-01 của Gemini là thật và quan trọng: pilot không có `user_roles` cơ bản (`EMPLOYEE`) nên `workspace:access` bị từ chối nếu chỉ thêm mật khẩu. Cách xử lý trong seed (gán `EMPLOYEE` idempotent cho 7 tài khoản không phải `SYSTEM_ADMIN`) đúng và tối thiểu.

## Ghi chú / findings

- **PB-01 P3 — "kỳ vọng" trong dữ liệu thô không khớp "chặn".** Trong `pilot-results.json`, 5 câu "Deny" có `expectedGrounding: INSUFFICIENT` nhưng kết quả thật là `STRONG` (trợ lý trả lời bằng tài liệu *khác* được phép, ví dụ Doc A). Hành vi đúng (không rò rỉ), nhưng người trình bày sẽ thấy một câu trả lời có căn cứ chứ không phải câu từ chối. Kịch bản Hành trình C (C.1–C.3) mô tả đúng là "Doc C/G bị chặn, chỉ thấy tài liệu chung" nhưng nên nói rõ cho người trình bày trước khi demo: "câu hỏi trả lời bằng tài liệu chung thay vì từ chối". Để demo câu từ chối, dùng `sysadmin` hoặc câu ngoài tri thức.
- **PB-02 P3 — Bằng chứng yếu cho một ca.** `head.khdn.sme` hỏi về Doc E trong thăm dò của reviewer đi vào nhánh "Hỗ trợ công việc" (không truy xuất), nên chỉ chứng minh "không rò rỉ" hơn là "bị chặn bởi chính sách". Chưa ảnh hưởng kết luận (Doc E còn được kiểm bằng simulator ở e2e admin).
- **PB-03 P3 — Số liệu tài liệu.** `CURRENT_STATE.md`, `HANDOFF_TECHNICAL.md`, `IMPLEMENTATION_PLAN.md` còn ghi e2e `33/33`, `auth 3/3`; sau Package B là **34/34**, `auth 4/4`. Reviewer đã sửa. `README.md` giữ các số liệu có ghi ngày 16/11 (lịch sử).
- **Chốt chặn production (reviewer đã làm, theo đề xuất §7 của Gemini):** `scripts/seed.ts` và `scripts/seed-phase5b.ts` đầu `main()` từ chối khi `NODE_ENV=production` và `ALLOW_DEV_SEED!=="true"`; reviewer kiểm cả hai script exit 1 với thông báo `Refusing to seed synthetic demo accounts…`, và `tsc`/`eslint` sạch. Không có pipeline triển khai nào (`Dockerfile`, `docker-compose.yml`) gọi seed. Đã ghi vào `HANDOFF_TECHNICAL.md` mục 2.5/2.6.
- Giới hạn nhỏ từ Gemini: `e2e/chat.spec.ts` chạy ở môi trường không có `DATABASE_URL` nên 2 test tự bỏ qua; reviewer đã chạy đủ 3/3 với DB.

## Trạng thái môi trường khi bàn giao

DB `vab_integration_synthetic` đang ở trạng thái "đã seed + các hội thoại/tình huống từ lượt e2e và thăm dò"; không còn sạch. Cổng 3000 trống; cụm 15432 đang chạy. Muốn quay demo: đặt lại bằng runbook trong `PHASE7_DEMO_SCRIPT_FINAL_01.md` mục V.

## Bước tiếp theo

Package B đóng. Việc còn lại trong danh sách: R08 (ghi nhận chạy thủ công trên PostgreSQL native), chạy trọn quy trình cài sạch từ đầu, và (tùy chọn) diễn tập Hành trình C bằng người trình bày thật.
