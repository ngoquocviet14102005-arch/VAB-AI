# Prompt giao Gemini — Phase 7 Gói 3

Ngày soạn: **03/11/2026**, Asia/Saigon.

Prompt này được chuẩn bị theo yêu cầu viết đề bài tiếp theo cho Gemini, sau khi Gói 2B đã được chấp nhận tại `PHASE7_PACKAGE02B_CODEX_VERDICT_01.md`. Việc soạn file không thực thi Gói 3. Khi người dùng gửi lệnh triển khai kèm prompt này cho Gemini, phạm vi giao việc chỉ là Gói 3 bên dưới; chưa mở Gói 4–6.

Có thể giao bằng câu: **“Gemini, triển khai riêng Gói 3 theo toàn bộ prompt này; hoàn tất code, tự kiểm chứng và báo cáo, sau đó dừng cho Codex review.”**

---

Nhiệm vụ: **VAB-AI-P7-PACKAGE03-GEMINI-IMPL01**
Workspace: **D:\VAB AI**

Triển khai riêng **Gói 3: login căn giữa, app shell/sidebar, menu avatar, Settings drawer và chuyển cảnh login/logout hai chiều** theo thiết kế đã chốt. Khi người dùng giao triển khai bằng prompt này, thực hiện code + kiểm chứng + report trong phạm vi Gói 3, không dừng ở lập lại kế hoạch tổng thể và không hỏi lại quyền cho các bước đã nằm trong phạm vi đó. Ghi đúng chỉ thị giao việc thực tế vào report; không bịa authorization hoặc suy quyền từ việc 2A/2B PASS.

## 1. Đọc trước và giữ nguồn thiết kế

- AGENTS.md và relevant Next docs cục bộ trong node_modules/next/dist/docs, đặc biệt server/client boundary, routing/layout/navigation, nonce/CSP và auth integration liên quan trước khi viết code.
- docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV03.md, phần Gói 3; PHASE7_BATCH06_PLAN_CODEX_REVIEW_04.md (nhất là diễn giải logout redirect).
- docs/reviews/PHASE7_UI_DESIGN_ALIGNMENT_01.md.
- docs/design-explorations/vab-icons/login-centered.html (bản cơ sở đã duyệt), login-refined.html, README.md, REFINEMENT.md và assets/CSS được các bản đó sử dụng. Không chạy script rebuild để sửa bản mẫu gốc.
- docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_16.md và PHASE7_PACKAGE02B_CODEX_VERDICT_01.md. Giữ kết quả đã đạt và các giới hạn/đính chính trong verdict; không lấy câu phóng đại trong report triển khai cũ làm bằng chứng.
- docs/reviews/PHASE7_VERIFICATION_PROFILE_SPEC_DRAFT_01.md.

Trước khi sửa, ghi bảng ánh xạ ngắn trong report đang soạn: chi tiết lấy từ bản mẫu nào → component thật → tiêu chí kiểm desktop/mobile, light/dark, bàn phím và motion. Đây là bước thực hiện trong cùng nhiệm vụ, không yêu cầu một vòng duyệt kế hoạch mới. Không tự chọn lại style, font, icon hoặc palette. Không đem thanh điều khiển demo, tài khoản/dữ liệu minh họa hoặc fake login của prototype vào sản phẩm.

## 2. UI thuộc Gói 3

**Login:** chuyển split-screen hiện tại sang panel căn giữa theo bản đã chốt (khoảng 420 px, co vừa mobile). Giữ logo VietABank và A/V-Line hiện có; dùng tokens 2A, font local/system. Bỏ mũi tên nút Đăng nhập và tagline thừa theo alignment. Lời chào được chọn/cố định trong một lượt vào login, thời gian theo Asia/Ho_Chi_Minh; ngày tháng tiếng Việt cập nhật phù hợp và timer phải được dispose. Tránh random/hydration mismatch giữa SSR và client. Ambient geometry tiết chế, dừng sau một chu kỳ; tôn trọng giảm chuyển động. “Hỗ trợ đăng nhập” mở dialog có tên, nút đóng, Escape và trả focus; không bịa số/kênh liên hệ ngân hàng.

**App shell/sidebar:** dùng brand/icon đã đạt; sidebar mở/thu gọn (khoảng 320 ms), active marker (khoảng 240 ms), toggle có tên. Giữ routes, lọc permission hiện có, sự kiện mở hội thoại/cuộc hội thoại mới và skip-link tới main. Icon-only vẫn có accessible name. Mobile drawer có backdrop, Escape, focus containment và trả focus về nút mở, không document overflow hoặc background có thể tương tác khi modal đang mở.

**Avatar/account menu:** dùng tên/initials/role từ session thật, không hardcode “AN” hoặc tài khoản demo. Truy cập được khi sidebar thu gọn và trên mobile. Menu có Cài đặt/Đăng xuất, hỗ trợ keyboard/arrow keys/Escape/outside click và quản lý focus. Không xóa route settings cũ hoặc thay permission để làm menu hoạt động.

**Settings drawer:** từ menu avatar, drawer bên phải theo bản mẫu (khoảng 520 px desktop; mobile tối đa khoảng 380 px và luôn vừa viewport). Chọn Sáng/Tối/Theo hệ thống qua ThemeProvider đã đạt, không tạo theme store thứ hai. Giảm chuyển động theo OS luôn được tôn trọng; setting người dùng có thể giảm thêm, không ép bật motion khi OS yêu cầu giảm. Persistence lỗi phải fallback an toàn; không nới CSP/prepaint. Drawer có tên, Escape, focus containment/return và không mắc kẹt khi đổi viewport/route.

Không triển khai Gói 4/5: giữ nội dung chat/composer/task grid và admin hiện tại. Không thêm composer102px, bốn task animations mới, các drawer admin hoặc glossary toàn hệ thống vào Gói 3. Shell được phép bao nội dung thật hiện có.

File dự kiến: src/app/login/page.tsx, src/components/login-form.tsx, app-shell.tsx, app-sidebar.tsx, top-bar.tsx, dynamic-greeting.tsx; thêm component scene/account-menu/settings-drawer cần thiết. Style riêng/điểm mount chuyển cảnh tối thiểu được phép nếu có liên hệ trực tiếp và diff giải thích. Nếu cần chạm src/app/layout.tsx hoặc src/app/globals.css, giới hạn đúng mount/styles Gói 3 và chứng minh nonce/CSP, ThemeProvider, prepaint và các consumer cũ không hồi quy. Không sửa dynamic-greeting của chat chỉ để làm lời chào login nếu component riêng tránh được ảnh hưởng Gói 4. Không đổi logic server requireUser/auth middleware để nối animation.

## 3. Chuyển cảnh phải gắn với xác thực thật

- Đăng nhập thành công: login ra trái, app đích thật vào từ phải, khoảng600ms; đích vẫn là sanitizeReturnTo hợp lệ, không ép mọi returnTo thành /app. Giữ xử lý lỗi hiện có, native form POST khi JS tắt và chống submit trùng. Chỉ bắt đầu scene thành công sau khi server xác nhận đăng nhập; 401/403/429/5xx/network không được tạo giả app đã đăng nhập.
- Đăng xuất: chỉ trượt ngược sau khi server xác nhận hoàn thành thu hồi phiên; error403/500/network giữ trạng thái lỗi rõ và không giả chuyển thành công. Browser fetch mặc định theo redirect nên không mặc định response.status===303. Đọc route thật và chọn cách xác nhận có căn cứ theo contract hiện có, giữ native redirect/fallback. Không sửa API/logout status/auth/session/cookie/guard để khớp animation.
- Không xem redirect:"manual" là cách tự động đọc được 303: trình duyệt có thể trả opaqueredirect với status 0. Không coi status 0, response.ok, URL đích hoặc timer hết hạn riêng lẻ là bằng chứng đủ cho thu hồi phiên. Mô tả và kiểm chứng rõ tín hiệu thành công/thất bại mà thiết kế thực tế dùng; nếu contract hiện có không cho biết đủ, giữ fallback native an toàn và ghi giới hạn motion, không sửa auth contract để ép đủ tiêu chí.
- User requested reduced motion: không trượt, chuyển trạng thái ngay. Theo dõi kết thúc/cancel/unmount và dọn timers/listeners/animations; thao tác nhanh/back/refresh không để overlay che trang hoặc stale scene tự phát lại.
- Giữ server boundary bảo vệ route; không render nội dung protected giả trước auth, giữ dữ liệu/DOM phiên cũ để lộ sau logout hoặc mở lại qua history/cache. Không snapshot thông tin nhạy cảm vào storage để chạy animation.
- Kiểm chuyển cảnh qua route thật/layout lifecycle; hai ảnh cuối đúng hoặc một class duration600 không chứng minh được chiều/hoàn tất chuyển động. Lưu timeline/ảnh giữa chuyển cảnh có mục tiêu và reduced-motion control.

## 4. Kiểm chứng có mục tiêu, phân biệt UI và auth integration

- Unit/component tests cho login errors/pending/native form, sanitizeReturnTo preservation, greeting ổn định, account menu/drawer keyboard/focus, OS/user reduced motion và transition state cleanup. Giữ tests meaningful theo hành vi; không gom full E2E để tăng số PASS.
- Browser UI: No-DB fixture cô lập mount component thật, synthetic user chỉ ở fixture/test, không provider/route giả trong sản phẩm. Kiểm1440x900,1024x768,390x844 có mục tiêu, light/dark/system, login centered, sidebar mở/thu gọn/mobile, menu/settings/help dialog, focus/scroll/contrast và các motion states. Lưu ảnh/diff so với đúng bản mẫu đã duyệt, không chỉ tự chụp giao diện mới rồi gọi khớp thiết kế.
- Mock API trong test có thể kiểm client error/transition state nhưng phải ghi rõ synthetic; không coi mock200/mock303 là bằng chứng engine đăng nhập/thu hồi phiên thật đã đạt.
- Auth integration thật chỉ trên DB synthetic 127.0.0.1:15432/vab_phase6_test đã verifyIsolation + marker, với tài khoản kiểm thử có sẵn được dành riêng và không có phiên peer cần bảo toàn. Giới hạn thao tác vào login/logout và audit/session records thực tế theo manifest/provenance; giữ baseline dữ liệu nghiệp vụ, không init/reset/reseed hoặc tự tạo/sửa/xóa user/role/permissions. Route logout hiện revoke theo user, nên không dùng tài khoản chung có phiên người khác. Không đọc .env/credentials thật hoặc DB5432/cloud.
- Nếu chưa có điều kiện kiểm auth thật trong phạm vi synthetic được phép, hoàn tất phần UI và self-check độc lập được, ghi auth integration PENDING cùng lý do; không sửa auth/fake server success hoặc tự tuyên bố toàn Gói3 PASS. Không mở rộng quyền dữ liệu để gỡ blocker.
- Reuse ownership/process primitives đã đạt. Profile/output/expected identities/manifest Gói3 riêng, gateEligible=false; không sửa 8 identities2A/2B. Harness2A/2B hiện dành No-DB: không nới forbidden env/isolation telemetry hoặc sửa core để nhét DB vào. Nếu cần auth profile synthetic, dùng adapter riêng có guard/provenance đúng SPEC và reuse primitive đã kiểm; không viết lại architecture ownership/cancellation đã đạt.
- Chạy Vitest trực tiếp bằng dependency cục bộ với config/envDir cô lập; không dùng npm test/test:e2e mặc định vì các scripts hiện tại tự đọc .env/.env.local. Config và output mới để trong work/phase7/package03-gemini/ hoặc thư mục mới tương đương, không sửa config/profile cũ. Dùng dependency đã cài; không gọi npx có thể tự tải package. Chạy targeted ESLint --max-warnings=0 và tsc --noEmit --incremental false; nếu có lỗi nền ngoài phạm vi, giữ raw output và phân định bằng evidence, không âm thầm sửa rộng.
- Browser checks chạy tuần tự; mỗi run output mới, giữ raw FAIL/nonzero. Không tăng timeout/retry/skip/tolerance để che lỗi. Không gọi memory pressure là root cause khi mới có tương quan. Lint/typecheck và tests hồi quy phù hợp phần thay đổi; không rerun toàn bộ lifecycle/anti-flash đã giữ nguyên chỉ để gom PASS.

## 5. Bàn giao và ranh giới

Xuất docs/reviews/PHASE7_PACKAGE03_GEMINI_IMPLEMENTATION_REPORT_01.md và docs/reviews/evidence/phase7-package03-gemini-impl01/ mới. Report có mapping thiết kế, danh sách file/diff, trước/sau desktop/mobile light/dark, commands/raw exits/durations, test identities, teardown/isolation/inventory, source/build/evidence hashes và phần chưa kiểm. Hash trước/sau lấy từ bytes thực, đối chiếu inventory; không lặp lỗi ba hash “trước sửa” của Report2B. Self-check không thay review độc lập.

Giữ nguyên source/probes/reports/evidence cũ, prototype gốc, R08/canonical/baseline ảnh cũ, các sửa2A/2B đã đạt; nếu layout login mới làm profile pixel login-split cũ không còn áp dụng, giữ raw kết quả/nguồn cũ và tạo profile thích hợp có lý do, không sửa evidence lịch sử hoặc nới detector để báo xanh. Không đổi token/theme persistence/prepaint, solver/ownership engine đã đạt để chữa test Gói3.

Không commit/push/reset/clean/stash, cài dependency/phần mềm, spawn subagents, đổi pagefile/registry, sửa auth/session/returnTo/authorization/API/CSP/guard/schema/enum hoặc backend contract. Giữ dirty tree và công việc có sẵn; chỉ dừng process có ownership đã kiểm. Không sửa Gate docs, docs/CURRENT_STATE.md, docs/EXECUTION_BACKLOG.md và six frozen:
docs/architecture/phase-5-enterprise-authorization.md; docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md; docs/roadmap/phase-5-plan.md; drizzle/meta/_journal.json; drizzle/meta/0007_snapshot.json; src/modules/database/schema.ts.

Nếu file/report/output đích đã tồn tại, chọn số phiên bản hoặc run ID mới trước khi ghi; không ghi đè lịch sử. SHA256SUMS phải ghi rõ đường dẫn nào tính từ evidence root và đường dẫn nào tính từ workspace root, để kiểm lại được không phải đoán.

Không đóng T255/T256, finding admin toàn cục, Gate hoặc production readiness. Hoàn tất phần Gói3 được cấp phép, bàn giao evidence/report và dừng cho Codex review; chưa mở Gói4–6.


## 6. Cách làm và trả kết quả cho Codex

- Trước chỉnh sửa, kiểm tra git status và inventory/hash các file sẽ chạm cùng files bảo toàn. Dirty tree hiện có là công việc cần giữ; không lấy git HEAD làm đại diện cho toàn bộ baseline thực tế. Chỉ sửa source Gói 3 và thêm tests/profile/report của nhiệm vụ này.
- Làm liên tục đến khi phần triển khai và kiểm chứng có thể hoàn tất trong phạm vi đã giao. Nếu một điều kiện bên ngoài chặn kiểm auth integration, tiếp tục phần độc lập, ghi rõ blocker và phần còn thiếu; không tự biến PENDING/NOT RUN thành PASS hoặc chuyển sang Gói 4.
- Các lỗi 401/403/429/5xx/network phải có thông báo tiếng Việt an toàn theo mã/loại lỗi; không render raw backend body/HTML/stack ra giao diện. Không log mật khẩu, token, cookie hoặc dữ liệu người dùng thật vào evidence. Native form POST và sanitizeReturnTo phải giữ cả hành vi bảo vệ lẫn kiểm thử hồi quy.
- Browser profile mới phải thực thi component sản phẩm thật và có assertion hành vi; không dùng bản HTML demo hoặc mock component để thay thế phần cần nghiệm thu. Nêu rõ fixture UI, offline handler tests và live synthetic integration là ba loại bằng chứng khác nhau.
- Kết quả cuối trả ngắn gọn bằng tiếng Việt: những gì đã triển khai, file report/evidence, số ca PASS/FAIL/PENDING đúng theo từng nhóm, raw exits, hash report/index và phần chưa kiểm. Không công bố Codex đã chấp nhận trước khi có review độc lập mới.
