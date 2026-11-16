# Prompt Gemini — Sửa Gói 3 theo Codex review 01

Nhiệm vụ: **VAB-AI-P7-PACKAGE03-GEMINI-FIX01**. Workspace: **D:\VAB AI**.

Khi người dùng giao sửa bằng prompt này, hoàn tất các sửa trong Gói 3, tự kiểm chứng và xuất báo cáo mới; không dừng ở đề xuất hoặc hỏi lại các bước đã nằm trong phạm vi giao. Chưa mở Gói 4–6. Prompt này không yêu cầu Codex tự sửa app trong lượt review.

Đọc trước `AGENTS.md`, Next docs cục bộ liên quan, `PHASE7_PACKAGE03_GEMINI_IMPLEMENT_PROMPT_01.md`, **`PHASE7_PACKAGE03_CODEX_VERDICT_01.md`**, Report01 của Gemini, Review04 kế hoạch, UI alignment và verdict 2A/2B. Verdict mới là nguồn findings; không dùng kết quả 8/8 cũ để bỏ qua counterexamples.

Sửa từng F01–F10 trong verdict:

1. Popup tài khoản phải hiện và click được toàn bộ ở sidebar 76 px, không bị overflow clip. Giữ vị trí neo, Escape/arrow keys/outside click và focus. Dùng unique menu IDs cho các instance; icon trong menuitem đã có text phải không tạo tên truy cập lặp.
2. Mobile navigation: đóng thì link/nút ngoài màn hình không nhận Tab; mở thì chuyển/bẫy focus, không tương tác nền, Escape/đóng/navigate trả focus hợp lý. Kiểm resize/route và Settings mở từ mobile sidebar, không đè focus trap/scroll lock.
3. Settings: giữ avatar opener còn tồn tại, trả focus khi đóng bằng nút/backdrop/Escape. Tab/Shift+Tab bỏ phần tử disabled/ẩn, kiểm với OS reduce. Dùng native dialog hoặc modal pattern đúng; tránh trap thủ công thiếu trạng thái.
4. Scene login/logout: phải có cả màn ra và màn đích vào đúng chiều, khoảng600ms, cleanup/cancel và reduced0ms. Không chỉ gắn class duration rồi đợi600ms mới navigate. Đích vẫn qua sanitizeReturnTo; không render protected giả trước auth hoặc giữ dữ liệu phiên cũ sau logout. Đọc layout/routing lifecycle thực tế của Next đã cài. Nếu integration không thể kiểm trong quyền hiện tại, báo PENDING rõ, không chứng nhận đủ hai chiều.
5. Settings phải có entrance/exit thực khoảng320ms và reduced0ms, không mount/unmount thẳng vị trí cuối. Kiểm chuyển động thực với timeline, cùng focus/scroll lifecycle.
6. Login/logout lỗi403/500/429/5xx/network/non-JSON/sai shape: map thông điệp tiếng Việt cục bộ an toàn, không hiển thị body.error thô. Các sentinel probe F06 phải được chặn; không log response/secret thật.
7. Logout: chọn tín hiệu thành công đủ căn cứ theo contract303 hiện có. Không chỉ response.ok/status0/finalURL một mình; redirect manual của browser có thể opaque. Nếu contract không đủ quan sát, native flow an toàn là fallback và ghi giới hạn motion. Giữ lỗi403/500/network không phát chuyển cảnh thành công.
8. Dọn timeout/logout async khi unmount/cancel, bỏ kết quả cũ phù hợp; không để navigation cũ chạy sau unmount. Kiểm response đến muộn và hành động nhanh bằng hành vi thấy được.
9. Phục hồi native logout POST mà người dùng thật truy cập được khi JS tắt. Form trong menu chưa render hoặc sr-only/aria-hidden không đủ. Giữ native login POST, hidden returnTo và sanitizer; không sửa auth endpoint/guard.
10. Giảm chuyển động: khi storage đọc/ghi bị chặn, lựa chọn user vẫn áp dụng trong lượt hiện tại bằng fallback trong bộ nhớ; đồng bộ hooks đang mount. OS reduce luôn thắng. Không sửa theme engine/persistence/prepaint đã đạt để giải quyết motion.

Đối chiếu lại thiết kế đã duyệt; kiểm wordmark logo trên nền sidebar và các chữ phụ trong light/dark; bỏ tagline thừa theo alignment. Không đổi nhận diện/palette hoặc mở rộng chat/admin. Đừng coi hai phép đo title Settings là contrast toàn UI.

Sửa E01–E03 về bằng chứng:

- Baseline mới lấy bytes thực trước sửa, không git HEAD của dirty tree. Đính chính bốn hash trước Report01 bằng snapshot reviewer2B đã xác minh; không ghi đè Report01 hoặc bịa inventory-before của lượt cũ. Diff lượt sửa so với source Gemini hiện tại; nêu riêng đính chính lịch sử.
- Loại env/credentials khỏi inventory TRƯỚC khi mở file. Helper hiện tại băm `.env.local`, nên không lặp tuyên bố “không đọc env” cho lượt cũ. Chỉ nêu điều đã chứng minh; không mở env để kiểm lại hoặc phát tán hash/nội dung.
- Process audit dựa vào identity/creation time, actual exits, lifecycle finalCheck; không hardcode0/cleantrue và không suy hết process từ cổng trống.
- Giữ mọi raw FAIL đã có, bổ sung đúng các trường hợp từng bị thiếu. Bốn profile tests cũ chỉ kiểm identities; nếu nói fixture checks thì phải có checks thực.

Kiểm chứng:

- Dùng tests hành vi phù hợp; giữ probe/source/evidence Codex nguyên vẹn. Có thể đọc để tái hiện, nhưng không sửa tests reviewer nhằm báo xanh; thêm tests/profile/output riêng cho lượt sửa.
- Chạy trực tiếp dependency cục bộ với envDir cô lập, không npm scripts tự đọc .env. Targeted ESLint --max-warnings=0, tsc --noEmit --incremental false và unit/browser hồi quy liên quan.
- Browser No-DB ưu tiên, mount component thật trong isolated fixtures, chặn ngoài origin/API mutations không nằm trong manifest. Reuse ownership/isolation/lifecycle đã đạt, không nới retry/timeout/skip/tolerance. Chờ hydration rõ trước tương tác/screenshot; tránh để caret styles của Playwright tạo cảnh báo trước hydration.
- Không dùng fixture returnTo `/phase7-03-shell` để kết luận navigation thành công: sanitizer chỉ nhận đích hợp lệ và sẽ fallback `/app`. Không nới sanitizer hoặc bypass requireUser để “sửa” fixture. Phân biệt UI mount/mocked API với auth integration thật; chưa có DB/fixture hợp lệ thì giữ PENDING theo prompt gốc.
- Profile/identities mới riêng cho các yêu cầu bổ sung; đủ/missing/extra/duplicate phải được kiểm, fail async/teardown/CSP là FAIL. Không cộng reruns hay29 regression cũ thành ca mới của sửa.
- Kiểm desktop1440/tablet1024/mobile390 light/dark/system có mục tiêu, focus Tab/ShiftTab/Escape/return, không horizontal overflow, menu collapsed, reduce OS/user/storageblocked, nativeJSoff, lỗi và timers, timeline vào/ra. Lưu ảnh trước/sau có chủ đích với bản mẫu chốt; không tự update baseline cũ.

Xuất **`docs/reviews/PHASE7_PACKAGE03_GEMINI_IMPLEMENTATION_REPORT_02.md`**, evidence mới **`docs/reviews/evidence/phase7-package03-gemini-fix01/`**, scripts/config mới trong `work/phase7/package03-gemini-fix01/` hoặc thư mục mới tương đương. Nếu collision thì chọn output/số phiên bản mới. Report từng finding RESOLVED/PENDING kèm source/test/ảnh/raw exit/duration, mapping thiết kế, inventory trước/sau, teardown/isolation và phần chưa kiểm. Index ghi rõ evidence-relative/workspace-relative paths, source/report/index/six frozen hashes từ bytes thật.

Giữ dirty tree, auth/session/returnTo/authorization/API/CSP/guard/schema/enum/backend contract, ThemeProvider/prepaint/tokens và lifecycle2A/2B, runnerR08/canonical/prototype/baseline ảnh/probes/reports/evidence cũ. Không commit/push/reset/clean/stash, cài dependency/phần mềm, spawn subagents, đổi hệ thống, đọc credentials/env thật, DB5432/cloud, init/reset/reseed. Không sửa Gate/CURRENT_STATE/EXECUTION_BACKLOG và six frozen như prompt gốc. Chỉ dừng process đã chứng minh ownership. `gateEligible=false`; không đóng T255/T256/Gate hoặc mở Gói4–6. Hoàn tất bàn giao rồi dừng cho Codex review.
