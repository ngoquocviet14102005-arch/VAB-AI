# Prompt Gemini — Phase 7: tài khoản pilot KHDN đăng nhập được để demo đủ vai (Package B)

**Chỉ bắt đầu sau khi Package A (`PHASE7_ADMIN_RESTORE_*`) đã được Claude review xong** — cả hai dùng chung DB synthetic và cổng 3000.

Tiếp tục tại `D:\VAB AI`, nhánh **`phase-7`**. Đọc `AGENTS.md` và:

- `docs/reviews/PHASE7_DEMO_CLAUDE_VERDICT_02.md` (mục "Quyết định cần người dùng": pilot không có mật khẩu), `docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md`, `docs/reviews/PHASE7_DEMO_GEMINI_REPORT_02.md`
- `scripts/seed-phase5b.ts`, `scripts/seed.ts` (cách `seed.ts` băm mật khẩu: bcryptjs, `DemoOnly!2026`), `src/modules/auth/infrastructure/credentials-provider.ts`, `src/modules/auth/application/session.ts`
- `docs/HANDOFF_TECHNICAL.md` (mục 2.5 và 2.7), `docs/CURRENT_STATE.md`

Reviewer độc lập là **Claude**. Bạn là người viết; không tự đóng finding.

## Quyết định của chủ dự án

8 tài khoản pilot (`rm.khdn`, `analyst.credit`, `head.khdn.sme`, `deputy.khdn.sme`, `employee.khdn`, `auditor`, `retail.staff`, `sysadmin`, đều `@demo.local`) cần **đăng nhập thật bằng mật khẩu `DemoOnly!2026`** trong DB synthetic (Profile B: `ENABLE_DEMO_AUTH=false`) để demo các vai KHDN và chạy `e2e/admin.spec.ts` không cần demo auth. Đây là dữ liệu 100% tổng hợp, chỉ trong script seed phát triển.

## Nhiệm vụ

1. **`scripts/seed-phase5b.ts`:** đặt `passwordHash` (bcryptjs, cùng cost và cách băm như `seed.ts`) cho 8 người dùng pilot; seed phải **idempotent** (chạy lại không lỗi, không làm mất gán quyền V2, cập nhật hash cho user đã tồn tại). Không đổi mã người dùng/UUID/vai trò/đơn vị đã có. Cân nhắc và nêu rõ trong báo cáo: có nên bảo vệ để script không chạy khi `NODE_ENV=production` (seed hiện chạy ra sao?) — chỉ đề xuất, đừng đổi hành vi nếu rủi ro.
2. **Kiểm tra từng vai đăng nhập được và thấy đúng thứ**: với mỗi tài khoản, đăng nhập qua UI (Profile B), xác nhận phiên hợp lệ (`/app`), điều hướng đúng quyền (chỉ `sysadmin` vào `/app/admin`; nhân viên bị `/app/forbidden`), và chạy hai câu hỏi đại diện (một có quyền → STRONG và trích dẫn, một ngoài quyền → từ chối an toàn): `rm.khdn` hỏi Doc B (cho phép) và Doc C (bị chặn); `analyst.credit` hỏi Doc C (cho phép, `CONFIDENTIAL`); `auditor` hỏi Doc G (cho phép nhờ nhóm `INTERNAL_AUDIT`) trong khi `employee.khdn` hỏi Doc G (bị chặn); `retail.staff` hỏi Doc B (bị chặn theo đơn vị). Ghi **câu hỏi, văn bản trả lời thật và ảnh chụp** (`work/phase7/pilot01/`). Nếu hành vi khác kỳ vọng suy ra từ chính sách, **báo cáo như finding**, không tự sửa phân quyền.
3. **Bổ sung kịch bản demo:** cập nhật `docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md` với Hành trình C ("Phân quyền theo vai trò": RM → Doc B được, Doc C bị chặn; Giám đốc phòng/ chuyên viên thẩm định → Doc C được; kiểm toán viên → Doc G được, nhân viên KHDN thường → bị chặn), điền câu hỏi/kết quả **đã chạy thật**; sửa hàng Q4 (nay có thể chạy thật) và mục "Điều demo KHÔNG chứng minh". Mọi chi tiết trích được tới kết quả thô/ảnh.
4. **Tài liệu:** cập nhật `docs/HANDOFF_TECHNICAL.md` mục 2.7 (danh sách tài khoản demo: 12 tài khoản, ghi rõ 4 cơ bản và 8 pilot), `docs/CURRENT_STATE.md` mục 7 (gỡ finding "pilot không đăng nhập được" nếu đã giải quyết; thêm ghi chú thay đổi seed). Không sửa phần lịch sử.
5. **Test:** thêm/ cập nhật test cho seed (Vitest DB test trong `src/modules/**` theo mẫu hiện có, chạy trên **DB tạm**, không đụng DB chính trước khi kiểm chứng) và một spec ngắn trong `e2e/auth.spec.ts` (được phép thêm test vào file này): đăng nhập `rm.khdn` qua UI thành công và `employee.khdn` bị chặn khỏi admin.

## Ranh giới cứng

- **Được sửa:** `scripts/seed-phase5b.ts`, test liên quan của seed, `e2e/auth.spec.ts` (chỉ thêm test), `docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md`, `docs/HANDOFF_TECHNICAL.md`, `docs/CURRENT_STATE.md`, báo cáo mới, `work/phase7/pilot01/**`.
- **Không sửa:** `src/**` (kể cả `credentials-provider.ts`, `session.ts`, phân quyền), `drizzle/**`, `scripts/seed.ts`, `.env*`, `.gitignore`, ảnh visual, các spec khác. Nếu đăng nhập pilot cần đổi mã trong `src/**`, **dừng và báo**.
- Không commit/đổi nhánh/`git reset|clean|stash`; không cài dependency; không đọc/ghi `.env.local`; không gọi API AI thật; không đụng DB 5432/Supabase. Phân biệt **đã chạy thật** và **suy luận**; mỗi chi tiết trong báo cáo/kịch bản phải trích được tới dữ liệu thô.

## Cách chạy (DB cô lập, AI giả)

Cụm PostgreSQL synthetic `127.0.0.1:15432` (`D:\VAB AI-infra`); **nếu tắt: dừng và báo**. **Quy trình an toàn:** (1) tạo DB tạm `vab_pilot_scratch` cùng cụm, chạy migrate + `seed.ts` + `seed-phase5b.ts` (đã sửa) + `embed-backfill --fake` trên DB tạm với `--import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx`, chạy seed hai lần để kiểm idempotent, chạy test seed; xóa DB tạm (`DROP DATABASE … WITH (FORCE)`, mỗi câu lệnh một `-c`). (2) Sau khi đạt, đặt lại `vab_integration_synthetic` bằng đúng runbook trong kịch bản demo rồi chạy kiểm tra UI trên app (`ENABLE_DEMO_AUTH=false`, các biến như Package A, trừ `ENABLE_DEMO_AUTH`). Một server trên cổng 3000; khởi động lại app khi bộ đếm đăng nhập 8 lần chạm giới hạn; làm nóng `/login` trước.

## Kiểm tra bắt buộc

`npx tsc --noEmit`, `npx eslint <file đã sửa> --max-warnings=0`, test seed (DB tạm), `e2e/auth.spec.ts` và `e2e/chat.spec.ts` trên app khởi động mới, cùng hai lần seed liên tiếp trên DB tạm. Ghi lệnh, mã thoát, kết quả thật.

## Báo cáo bàn giao

`docs/reviews/PHASE7_PILOT_LOGIN_GEMINI_REPORT_01.md`: (1) thay đổi seed (file:dòng, bằng chứng idempotent), (2) bảng từng vai → đăng nhập → điều hướng → hai câu hỏi → kết quả thật + ảnh, (3) finding phân quyền (nếu có), (4) file đã sửa + SHA256, (5) lệnh đã chạy và mã thoát, (6) giới hạn, (7) quyết định cần người dùng. Sau đó dừng và bàn giao **Claude** review.
