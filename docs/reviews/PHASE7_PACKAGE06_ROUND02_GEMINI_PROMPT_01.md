# Prompt Gemini — Gói 6 lượt 2: kiểm các gap UI/No-DB còn được khai báo

Tiếp tục tại `D:\VAB AI`, dùng checkout/dirty tree hiện tại, không worktree. Thực hiện lượt kiểm chứng tiếp theo và bàn giao kết quả; không chỉ xác nhận checkpoint rồi chờ.

**Gói6 lượt1 đã PASS, P6-01/02/03/04 CLOSED theo Codex Verdict05.** Đây là lượt2 kiểm các gap còn được khai báo, không phải Fix05 hoặc mở lại finding cũ. Gói5, VisualFix07/R07-01/R07-02 và F06 giữ CLOSED. Chưa giao R08/DB/backend/deployment/Gate hoặc nghiệm thu visual baseline.

## 1. Đọc checkpoint và chọn cách chạy tối thiểu

Đọc:

- AGENTS.md và guide Next đang cài trong `node_modules/next/dist/docs/` liên quan trước viết code harness.
- `docs/reviews/PHASE7_PACKAGE06_CODEX_VERDICT_05.md`.
- `docs/reviews/PHASE7_PACKAGE06_GEMINI_VERIFICATION_REPORT_05.md`.
- `docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_05.md`.
- `work/phase7/package06-gemini-fix04/coverage-manifest.json`, đặc biệt declaredGaps.
- Các source và probe cũ cần thiết; không chạy helper ghi output ngay trong thư mục cũ.

Giữ source sản phẩm nguyên bytes. Reuse loader/collectors/lifecycle và các guard đã được nghiệm thu khi phù hợp; không viết framework mới hoặc chạy lại104ảnh/20checks chỉ để có tổng PASS lớn hơn. Các cases dưới đây phải tương tác với component/hook source thật, không surrogate HTML hoặc tự dựng state thành công.

## 2. Knowledge: busy, error và searched/no-results

Đọc props và fetch contract thực của `src/components/knowledge-workspace.tsx`. Dùng props hợp lệ, synthetic data và allowlist request đúng method/path/query cần thiết. Chỉ mở endpoint phục vụ các ca đã khai báo; request ngoài dự kiến phải được ghi nhận làm FAIL, không trả success{} hoặc dùng blanket404 che lỗi fixture.

Kiểm ba state còn thiếu bằng hành vi thực:

1. **Busy:** nhập query hợp lệ, submit form thật, giữ request bằng deferred promise. Assert skeleton/status “Đang tải kết quả” xuất hiện khi pending và hành vi nút tìm theo contract source. Resolve rồi assert busy kết thúc. Không dùng sleep thay cho điều khiển request.
2. **Error:** synthetic request thất bại hoặc HTTP non-ok theo nhánh source. Assert error alert/nội dung có thể đọc và busy kết thúc; không nhận lỗi tìm kiếm là một lượt tìm thành công không có kết quả. Không ép source xóa thông tin hợp lệ còn hiển thị nếu contract không yêu cầu.
3. **Searched/no-results:** trả response hợp lệ có items rỗng/total0 sau submit. Assert “Chưa có tài liệu phù hợp…” hoặc nội dung đúng source, khác initial empty guidance trước tìm kiếm; busy kết thúc, không hiện error của một ca cũ.

Mỗi ca cô lập DOM/fetch/state; kiểm không có React error/unhandled rejection. Không gọi Knowledge backend/DB/search provider thật. Không biến tests này thành kiểm thuật toán retrieval hoặc dữ liệu ngân hàng.

## 3. Delegation create modal: keyboard lifecycle

Dùng `src/components/admin/delegations-view.tsx` thật với đúng props/options synthetic. Không POST tạo/duyệt/thu hồi delegation hoặc gọi delegation service thật.

- Mở từ nút “Tạo ủy quyền” thực, không mount HTML dialog viết tay hoặc chỉ đặt open=true.
- Assert role dialog, accessible name và focus entry vào modal.
- Đặt focus ở phần tử đầu/cuối theo DOM focusable thật; kiểm Tab và Shift+Tab wrap, kể cả defaultPrevented/activeElement trong JSDOM. Nếu chạy browser, dùng keyboard thật và ghi riêng phương pháp.
- Escape đóng modal và restore focus về trigger. Kiểm mở lại/đóng bằng nút đóng không để modal/focus state tồn dư.
- Assertions phải kiểm cả trạng thái đóng và activeElement; không chỉ đếm role=dialog.

Không gọi bộ Documents trap là bằng chứng cho Delegation. Chỉ nhận lifecycle mới thực chạy; effect của delegation với policy/principal vẫn draft/integration.

## 4. Reduced motion: hook thật và một consumer đại diện

Đọc `src/lib/use-reduced-motion.ts`, `src/components/settings-drawer.tsx` và tests hiện có trước chọn harness. Mục tiêu là thay stub isReducedMotion=true bằng kiểm chứng hành vi cụ thể, không mở vòng thiết kế chuyển cảnh.

- Load **hook source thật**. Điều khiển matchMedia và localStorage synthetic tại boundary; phát change event thật tới subscriber. Kiểm OS preference đổi, user preference đổi và quy tắc OR giữa hai nguồn theo source. User=false không được tắt OS=true. Cô lập/reset module/storage/listeners giữa cases.
- Kiểm một consumer thật, ưu tiên SettingsDrawer: đổi sang reduced-motion khi animation đang active và quan sát nhánh cancellation/settlement/cleanup cùng trạng thái drawer/focus tương ứng. Không sửa duration hoặc retry để ép xanh. Chỉ giữ các hành vi source thực có; nếu phát hiện lỗi, lưu FAIL và báo lại.
- Có thể instrument WAAPI/matchMedia để kiểm protocol ở JSDOM; phải ghi rõ đây là controlled API boundary, **không** phải chứng minh browser interpolation hoặc cảm nhận animation thật. Không dùng animation stub tự gọi oncancel/onfinish ngay lập tức rồi kết luận đã kiểm tình huống đang chạy.
- Nếu có harness browser tương tác đang hoạt động an toàn thì reuse cho một smoke đại diện với emulateMedia/reducedMotion. Static innerHTML screenshot không chứng minh state change/cancellation. Không dựng full Next server hay cài dependency chỉ để nâng nhãn evidence. Phần browser/runtime visual chưa thực chạy tiếp tục NOT RUN; báo rõ phần gap nào chỉ được đóng ở hook/protocol level.

Không mở rộng thành toàn bộ login/logout transition, theme engine, cross-browser hoặc persisted authenticated session. Không thay đổi thiết kế600ms hay sản phẩm.

## 5. Chứng cứ, kết luận và bảo toàn

Mỗi case khai báo identity, source, fixture/input, expected outcome, phương pháp và assertions thực. Kết quả mới tách khỏi coverage đã CLOSED; không cộng trùng inherited cases thành số mới.

- Có stdout/stderr và actual OS exit cho từng suite; missing selector/measurement, exception, timeout, runtime error, unhandled rejection, assertion hoặc cleanup failure phải làm suite FAIL/nonzero. Không coi import/spawn failure là một negative witness đạt.
- Ưu tiên source-bound JSDOM probes cho state/focus và controlled boundaries cho hook. Chỉ chụp/đo browser ở ca cần chứng minh layout/browser behavior; không nhân3states với23surfaces/4viewports.
- Ghi source/runner/fixture bindings SHA-256; nếu compile CSS thì ghi binding thật. Screenshot hoặc stub không chứng minh phần hành vi chưa chạy.
- Snapshot trước/sau toàn bộ252source files và hồ sơ/evidence cũ có liên quan, so SHA-256 với checkpoint reviewer05; phát hiện thêm/mất/đổi tệp. Không chỉ đếm file, so size hoặc git diff rồi gọi là hash audit.
- Link/reference audit kiểm cả concrete inline filenames được dẫn, không chỉ Markdown links; nói đúng phạm vi parser. Mỗi lần chạy output mới, cleanup chỉ process/browser/port mình sở hữu. Env child dùng allowlist, không tự nạp .env/.env.local.

Nếu fixture đúng làm lộ lỗi sản phẩm: giữ rawFAIL, ghi source/reproduction/expected/actual và giới hạn ảnh hưởng; tiếp tục phần độc lập rồi bàn giao Codex. **Không tự sửa src, nới assertion, đổi mocks để giấu lỗi hoặc mở lại findings đã đóng.** Findings mới dùng IDs lượt2 riêng.

## 6. Bàn giao lượt2

Tạo mới, nếu tên đã có dùng revision tiếp theo:

- `docs/reviews/PHASE7_PACKAGE06_ROUND02_GEMINI_VERIFICATION_REPORT_01.md`.
- `work/phase7/package06-round02-gemini-verification01/`.
- `docs/reviews/evidence/phase7-package06-round02-verification01/`.

Work/evidence chỉ chứa code/results/audit mới cần thiết; dẫn về evidence04/05 bất biến cho phần kế thừa. Tạo manifest mới nêu từng gap cũ được kiểm thêm ở level nào, còn NOT RUN gì và lý do. Report ghi exact cases/assertions, commands/actual exits, source bindings, preservation, findings mới nếu có và limitations. Không tự tuyên bố Codex đã nghiệm thu.

Nếu cần cập nhật nhãn demo, tạo addendum lượt2 ngắn dẫn đúng checks mới; giữ Draft05 bất biến. Không cần viết lại toàn bộ demo hoặc báo cáo lượt1.

Hoàn tất lượt này rồi bàn giao Codex review. Không tự chuyển sang R08/DB/backend/Gate hoặc giai đoạn tiếp theo.

## 7. Các giới hạn tiếp tục có hiệu lực

Không credentials/env thật, DB5432/15432/cloud, seed/migrate, npm test rộng, paidAPI, dependency/system install, subagent, commit/push/reset/clean/stash/đổibranch hoặc dừng process không owned. Không sửa CURRENT_STATE/backlog/Gate/prototype/baseline; không đưa code/source doanh nghiệp lên dịch vụ ngoài. Giữ checkout, dirty tree và các quyết định UI đã chốt. Chỉ source đọc + harness/evidence/doc mới trong phạm vi trên.
