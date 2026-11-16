# Prompt Gemini — Gói 3 Fix03, sửa hẹp theo Codex Verdict03

Nhiệm vụ: **VAB-AI-P7-PACKAGE03-GEMINI-FIX03**. Workspace: **D:\VAB AI**.

Khi người dùng giao prompt này, đọc `AGENTS.md`, Next docs cục bộ liên quan, **`docs/reviews/PHASE7_PACKAGE03_CODEX_VERDICT_03.md`**, prompt Gói3/alignment và các verdict trước. Hoàn tất các sửa còn mở dưới đây, kiểm chứng và bàn giao mới. Giữ các phần sidebar/focus/native logout/events/storage đã cải thiện; chưa mở Gói4–6. Không lập lại kế hoạch tổng thể hoặc xin lại quyền cho các bước trong phạm vi sửa.

## 1. Motion phải sống đúng lifecycle

- **LoginScene + StrictMode:** hiện gán hasAnimated=true trước animation, cleanup cancel, effect replay return; queryflag cũng bị tiêu thụ trước replay. Giữ intent và handle đúng lifecycle để entry được vẽ/hoàn tất sau replay, không chỉ gọi animate rồi cancel ngay. Đọc probe `work/phase7/codex-review-package03-03/motion.test.tsx`. Không tắt StrictMode, không sửa probes cũ hoặc xóa cleanup để vượt test. Queryflag không được stale/replay khi reload/back.
- **Settings exit + reduce:** handleClose đang tạo exit local không được ref/cleanup/reduce cancel. Quản lý handle của cả entrance/exit; bật OS/user reduce trong lúc đang đóng phải cancel/finish/chốt close tức thời, dọn onfinish, trả focus và phục hồi scroll đúng. Không để320ms cũ chạy hết sau khi bật reduce. Kiểm unmount và thao tác nhanh.
- Phân biệt animate call, animation đang chạy, pose giữa chừng và animation hoàn tất. Dùng timeline/RAF/actual animation state để xác minh. Giữ AppShell entrance và preference sync đã đạt. Không phát lại scene khi đổi cài đặt.
- Yêu cầu thiết kế vẫn là login ra trái/app vào phải và logout ngược, cặp chuyển cảnh khoảng600ms. Hai timer/animation600ms nối đuôi không chứng minh cùng timeline. Phối hợp route/layout đúng Next đã cài, không render protected giả, giữ thông tin phiên cũ sau logout hoặc sửa auth contract. Auth integration thật chưa đủ điều kiện thì ghi PENDING chính xác; không tuyên bố hoàn tất hai chiều100% bằng mock API.

## 2. Logout contract và audit

- **F07:** kiểm final origin bên cạnh response.ok, redirected và exact /login path. Counterexample mới ở `logout-origin.test.tsx`: response tổng hợp redirected200 tới https://review-synthetic.invalid/login đang phát thành công. Ràng buộc origin/canonical contract có căn cứ, không URL substring. Giữ native POST, cookie/303, errors và guard/API. Không truy cập domain tổng hợp thật; chỉ mock trong tests.
- **E03:** tests mới trong `process-audit.test.mjs` import Fix02 helper và chứng minh verified flag đơn lẻ không đủ: missing records và malformed/unconfirmed root vẫn cleantrue. Validate proof shape, records bắt buộc, PID+creation identity, confirmed outcomes, actual exits, finalCheck, child errors; missing/unknown là fail/unknown. Audit liên quan phải quyết định verdict/exit thật. Không suy identity từ process.kill(pid,0), không signal PID không owned.
- **Giữ lịch sử:** không tiếp tục sửa Fix01/Fix02 helpers hoặc probes reviewer để làm tests xanh. Helper Fix01 đã đổi bytes trong Fix02; ghi rõ đính chính. Chỉ phục hồi nếu có nguồn gốc khớp hash snapshot reviewer02; nếu không có, ghi không đủ bytes gốc, không bịa lịch sử.
- Hai old process tests import helper Fix01: giữ nguyên chúng như hồ sơ. Trong Fix03 viết hai assertions tương đương trỏ helper Fix03, cùng hai malformed-proof cases mới. Báo số72 cases sản phẩm/reviewer và nhóm audit mới riêng; không sửa dependency cũ chỉ để giữ con số74 PASS. Nếu tổng hợp74/76 phải giải thích chính xác test/module nào được chạy.

## 3. Báo cáo và bằng chứng phải lấy từ kết quả thật

- **7/7 hash §4.2 Report03 sai trong khi index đúng.** Sinh `source-hashes-final.json` bằng script sau source edits cuối; sinh hoặc đọc hash vào report từ JSON này, không gõ/ước đoán hash. Kiểm lại report/source/index sau khi ghi cuối.
- Đính chính source hash sai Report03 và bảy cột “Report01” còn sai của Report02 trong hồ sơ mới; giữ Report01/02/03 nguyên bytes. Tham khảo `inputs.json` reviewer03/reviewer02 để lấy expected/actual rõ ràng.
- Tên/nội dung browser cases trong Report03 khác manifest. Lấy id/name/status/duration từ manifest thật; mô tả riêng assertions đã chạy. Không ghi Help ShiftTab/Help contrast/logout500 cho ca đang kiểm login error/outgoing/Settings focus. Không suy coverage từ ID/count hoặc presence của form/animationobject.
- Chụp inventory/hash trước source edit và sau; lọc env/credentials trước mở bytes; bảo toàn dirty tree. Before Fix02 đã khớp reviewer02, kế thừa mốc đó đúng giới hạn, không git HEAD.
- Mỗi command/run có raw output + exit + duration và đường dẫn mới, write-once/collision guard. Không summaries/audit cố định flag w. Index bind source/tests/profile/config/scripts/report liên quan; phân biệt evidence-relative/workspace-relative paths, không cộng cùng file hai lần.

## 4. Kiểm chứng và bàn giao

- Thư mục mới: **`work/phase7/package03-gemini-fix03/`**, **`docs/reviews/evidence/phase7-package03-gemini-fix03/`**. Báo cáo mới **`docs/reviews/PHASE7_PACKAGE03_GEMINI_IMPLEMENTATION_REPORT_04.md`**; collision chọn version mới. Giữ mọi source/probes/evidence cũ ngoài source sản phẩm đúng phạm vi sửa.
- Dùng dependency cục bộ, envDir cô lập, không npm scripts tự đọc env. Lint --max-warnings=0 và tsc --noEmit --incremental false; unit regressions cho product và motion; audit tests trỏ helper mới. Không sửa tests cũ để khớp implementation.
- Browser No-DB, fixture component thật, public login hợp lệ, synthetic redirect ghi nhãn rõ. Reuse lifecycle ownership/isolation đã đạt. Profiles/identities/output riêng, không nới deadlines/retry/threshold, không tự sửa core ownership để vượt lỗi bind. Run tổng hợp FAIL nếu IPC/async/teardown/CSP/audit lỗi.
- Reviewer03 browser run đầy đủ bị ERR_INSUFFICIENT_RESOURCES/Target crashed trước kiểm UI; diagnostic dừng ownership bind trước launch. Đây không là21/24 lỗi UI hoặc bằng chứng21PASS. Giữ raw fail và ghi điều kiện hạ tầng. Không kill peer/app processes, đổi pagefile/registry hoặc cài phần mềm. Nếu browser vẫn không thực thi, hoàn tất unit/source/report phần độc lập và ghi browser PENDING/FAIL rõ; không chạy lặp tới khi xanh.
- Khi browser chạy được, kiểm21ca hồi quy theo semantics thật cùng motion active/completed/StrictMode/reduce-during-exit, render pose, mobile modal/native logout. Chờ hydration trước screenshot/click, không coi caret-induced hydration diagnostics là lỗi sản phẩm nếu chưa phân định. Không chỉ đếm native animate calls.
- No real env/credentials, DB15432/5432/cloud, init/reset/reseed hoặc auth bypass. Giữ auth/session/returnTo/authorization/API/CSP/guard/schema/backend, theme/prepaint/lifecycle2A/2B, R08/canonical/prototype/baseline ảnh/Gate/CURRENT_STATE/EXECUTION_BACKLOG/six frozen. Không commit/push/reset/clean/stash, cài dependency hoặc spawn subagents; chỉ dừng process đã chứng minh ownership.

Report từng finding RESOLVED/PENDING với căn cứ và phần chưa kiểm. Self-check khác review độc lập; không kết luận100% an toàn hoặc không memory leak nếu chưa đo. `gateEligible=false`; chưa mở Gói4–6, không đóng T255/T256/Gate. Hoàn tất Report04 và dừng cho Codex review.
