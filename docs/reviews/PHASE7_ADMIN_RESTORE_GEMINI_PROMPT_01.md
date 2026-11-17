# Prompt Gemini — Phase 7: khôi phục chức năng admin đã mất + dọn lint (Package A)

Tiếp tục tại `D:\VAB AI`, nhánh **`phase-7`** (HEAD `12e314d`). Đọc `AGENTS.md` (Next.js dự án này có thay đổi so với kiến thức cũ: đọc `node_modules/next/dist/docs/` trước khi viết mã framework) và:

- `docs/CURRENT_STATE.md` mục 7.5 (danh sách phát hiện sản phẩm còn mở), `docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_EXECUTION_REPORT_01.md` (addendum 6)
- `docs/reviews/PHASE7_DOCS_HANDOFF_CLAUDE_VERDICT_01.md` (lỗi báo cáo trước: đừng lặp lại)
- Mã: `src/components/admin/delegations-view.tsx`, `permission-simulator-view.tsx`, `document-policies-view.tsx`, `src/app/api/admin/{delegations,simulator,policies}/route.ts`, `src/modules/admin/application/admin-service.ts`, `src/modules/authorization/application/delegation-service.ts`, `src/modules/authorization/domain/types.ts`
- Bằng chứng gốc về hành vi cũ: `git show eff5ff8~3:e2e/admin.spec.ts` (hoặc `git log -p -- e2e/admin.spec.ts`) cho thấy các thành phần/chuỗi cũ

Reviewer độc lập là **Claude**. Bạn là người viết; không tự đóng finding.

## Quyết định của chủ dự án (theo đề xuất của reviewer)

Khôi phục **chức năng** (không nhất thiết đúng giao diện cũ) cho 4 chỗ UI admin Phase 7 đã làm mất; backend/API vẫn hỗ trợ. Giữ nguyên ngôn ngữ thiết kế Phase 7 (dialog, `admin-*` class, token màu, tiếng Việt).

## Nhiệm vụ

1. **Form "Tạo ủy quyền" (`delegations-view.tsx`)** — thêm lại các trường mà payload và `formData` đã có nhưng UI không hiển thị: **vai trò chức năng** (nhiều lựa chọn, dữ liệu `functionalRoles` đang là prop chưa dùng), **mức độ mật tối đa** (`maximumClearance`: PUBLIC/INTERNAL/CONFIDENTIAL/RESTRICTED), **phạm vi truy cập** (`accessScope` theo kiểu `AccessScope` thực tế: kiểm tra giá trị hợp lệ trong `domain/types.ts`), và **chức danh** (nếu `positionCode` còn được API hỗ trợ; prop `positions` đang chưa dùng). Hiển thị lỗi từ API (vượt thẩm quyền người ủy quyền, nhóm giới hạn không được ủy quyền, hết hạn…) bằng thông báo tiếng Việt thân thiện. Mức RESTRICTED phải đi qua luồng chờ phê duyệt như `delegation-service`.
2. **Simulator (`permission-simulator-view.tsx`)** — khôi phục thông báo "kết quả phụ thuộc vào ủy quyền" khi quyết định ALLOW đến từ một ủy quyền đang hiệu lực. Trước hết **kiểm tra API `/api/admin/simulator` và `simulateAccess` có trả dữ liệu phụ thuộc ủy quyền không**; nếu API đã trả thì chỉ cần hiển thị (data-testid `simulation-delegation-dependency`), nếu chưa thì mô tả rõ trong báo cáo và đề xuất thay đổi tối thiểu **không đụng logic quyết định** (`engine-v2.ts`, `compatibility-adapter.ts` thuộc vùng cấm).
3. **Hộp thoại chính sách tài liệu (`document-policies-view.tsx`)** — khôi phục nhãn/điều khiển **Explicit Deny tuyệt đối** (state `explicitDenyIds`/`explicitGrantIds` đã có nhưng không có điều khiển). Thêm danh sách chọn người dùng cho Explicit Grant/Deny, nhãn giải thích "Deny luôn thắng mọi quy tắc cho phép", gửi đúng trường mà `/api/admin/policies` nhận (`explicitUserDenyIds`…). Không đổi ngữ nghĩa phía server.
4. **Mốc thời gian mặc định của form ủy quyền:** hiện dùng `new Date().toISOString().slice(0,16)` (UTC) cho `datetime-local` (giờ địa phương) nên lệch múi giờ (UTC+7 lùi 7 giờ). Sửa bằng định dạng giờ địa phương đúng, và đảm bảo giá trị gửi lên (`new Date(value).toISOString()`) khớp ý người dùng. Thêm test tái hiện bug theo múi giờ (`TZ=Asia/Ho_Chi_Minh`).
5. **Dọn lint toàn dự án:** `npx eslint . --max-warnings=0` phải **sạch**. Hiện có 1 error (`delegations-view.tsx:381` `any`) và 7 warning (`positions`/`functionalRoles` chưa dùng — sẽ hết khi làm mục 1; `allPositions`/`allUsers` ở `document-policies-view.tsx`; `PanelLeftClose`/`PanelLeftOpen` ở `app-sidebar.tsx`; `AssistantIcon` ở `login-scene.tsx`). Với biến/import chưa dùng, **xóa** thay vì tắt rule; không thêm `eslint-disable` hàng loạt.
6. **Test:** thêm/ cập nhật Vitest cho từng điểm (component test cho form ủy quyền: gửi đúng payload với vai trò/mức mật/phạm vi; simulator hiển thị thông báo phụ thuộc; chính sách gửi `explicitUserDenyIds`; bug múi giờ). Cập nhật **`e2e/admin.spec.ts`** (file e2e duy nhất được phép đổi) để bao phủ: tạo ủy quyền RESTRICTED hoàn toàn qua UI → chờ duyệt → duyệt → simulator ALLOW kèm thông báo phụ thuộc → thu hồi; và Explicit Deny qua UI chặn một người dùng thật (kiểm bằng simulator, rồi gỡ deny để dọn dữ liệu).

## Ranh giới cứng

- **Không sửa:** `src/modules/authorization/**` (engine, adapter, delegation-service là logic phân quyền đã đóng băng), `src/modules/auth/**`, `src/modules/security/**`, `src/modules/ai/**`, `src/modules/database/schema.ts`, `drizzle/**`, `scripts/**`, `.env*`, `.gitignore`, ảnh `e2e/visual.spec.ts-snapshots/*`, các spec e2e khác. Nếu cần thay đổi một file thuộc danh sách cấm để hoàn thành, **dừng và báo** thay vì tự sửa.
- Được sửa: `src/components/admin/**`, `src/components/app-sidebar.tsx`, `src/components/login-scene.tsx` (chỉ dọn import chưa dùng), `src/app/api/admin/**` (chỉ khi thật sự cần để hiển thị dữ liệu đã có; mô tả trong báo cáo), test Vitest liên quan, `e2e/admin.spec.ts`.
- Không commit, không đổi nhánh, không `git reset|clean|stash`, không cài dependency. Không đọc/ghi `.env.local`. Không gọi API AI thật. Không đụng DB 5432 (`D:\PostgreSQL`) hay Supabase.
- Phân biệt **đã chạy thật** (lệnh, mã thoát) với **suy luận từ mã**. Không ghi "đã xác minh" thứ chưa chạy. Mỗi chi tiết trong báo cáo phải truy được tới file/dòng, kết quả lệnh hoặc dữ liệu thô (bài học từ báo cáo demo lần 1).

## Cách chạy kiểm thử (DB cô lập, AI giả)

Cụm PostgreSQL synthetic ở `127.0.0.1:15432` (`D:\VAB AI-infra`) thường đang chạy. **Nếu tắt: dừng và báo.** Khởi động app không nạp `.env.local`, biến tường minh: `DATABASE_URL=postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic`, `AUTH_SECRET=<ngẫu nhiên ≥32 ký tự>`, `APP_URL=http://127.0.0.1:3000`, `NEXT_PUBLIC_APP_URL=http://127.0.0.1:3000`, `AUTH_COOKIE_NAME=vab_session`, `AI_PROVIDER=fake`, `AI_MODEL=deterministic-grounded-v1`, `EMBEDDING_PROVIDER=fake`, `EMBEDDING_MODEL=deterministic-hash-v1`, `LIVE_AI_ENABLED=false`, `OPENAI_API_KEY=`, `GEMINI_API_KEY=`, `NODE_ENV=development`, `PORT=3000`, **`ENABLE_DEMO_AUTH=true`** (admin e2e cần `sysadmin@demo.local` / `DemoOnly!2026`), rồi `node scripts/playwright-server.mjs`. Chỉ **một** server trên cổng 3000; chỉ dừng tiến trình do chính bạn khởi động. Bộ đếm đăng nhập 8 lần/server nằm trong bộ nhớ: khởi động lại app giữa các file spec. Làm nóng `/login` trước khi chạy e2e (server lạnh gây đăng nhập 400 chập chờn). **Không chạy `e2e/capture.spec.ts`.** Admin e2e tích lũy ủy quyền/ deny trong DB: thu hồi/gỡ mọi dữ liệu do test tạo.

## Kiểm tra bắt buộc trước khi bàn giao

`npx tsc --noEmit` (exit 0), **`npx eslint . --max-warnings=0` (exit 0)**, `npx vitest run src/components` (và các test bạn thêm), `e2e/admin.spec.ts` trên app khởi động mới, cùng `e2e/interaction-audit.spec.ts` (kiểm tra không vỡ phần admin/điều hướng). Ghi lệnh, mã thoát và kết quả thật.

## Báo cáo bàn giao

`docs/reviews/PHASE7_ADMIN_RESTORE_GEMINI_REPORT_01.md`: (1) bảng 5 mục nhiệm vụ → thay đổi (file:dòng) → bằng chứng, (2) phát hiện từ mục "API đã trả dữ liệu phụ thuộc ủy quyền chưa" và quyết định thiết kế, (3) lệnh kiểm và kết quả thật, (4) giới hạn chưa đo, (5) các quyết định cần người dùng. Sau đó dừng và bàn giao **Claude** review.
