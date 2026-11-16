# Prompt Gemini — Gói3 Fix06: thay cơ chế giữ DOM, hoàn tất coordinator hai chiều

Nhiệm vụ **VAB-AI-P7-PACKAGE03-GEMINI-FIX06**, workspace **D:\VAB AI**. Đọc AGENTS.md, Next docs cục bộ về layout/navigation/client lifecycle/view transitions, **PHASE7_PACKAGE03_CODEX_VERDICT_06.md**, các yêu cầu Fix04/Fix05 và design alignment Gói3 trước code. Chỉ sửa F04 cùng regression do Fix05; không mở Gói4–6, không làm lại thiết kế.

## Kết quả đã được công nhận

26/26 browser cases bàn giao và81/81 unit hồi quy được Codex tái lập PASS; lint/typecheck exit0. Logout đã có29 frame overlap và exit hoàn tất. Không tái mở các lỗi đã sửa trước đó. Nhưng3 browser/3 unit probe bổ sung FAIL: giữ DOM phiên cũ, global removeChild contract/cleanup, trắng màn khi OSreduce trong navigation pending, forward vẫn hủy exit tại~210ms và0 frame overlap.

Đọc evidence review06 và các tests mới trong `work/phase7/codex-review-package03-06/`. Giữ nguyên toàn bộ source/tests/evidence reviewer01–06, Fix01–05, kể cả run FAIL; không sửa probe để xanh hoặc chỉ bám điều kiện599ms.

## Phần phải sửa

1. **Bỏ hoàn toàn override Node.prototype.removeChild trong AppShell.** Không thay bằng override remove/replaceChild, patch React internals, nuốt DOM exceptions hoặc giữ các node React đã yêu cầu unmount. Native DOM contract phải giữ nguyên ở mọi thời điểm. Không chỉ bổ sung finally/timer để vá prototype.
2. **Không giữ nội dung phiên cũ để làm cảnh logout.** Sau xác nhận revoke hợp lệ, data children, tên/email/role không được giữ lại trong outgoing DOM/snapshot để dựng animation. Aria-hidden/pointer-events-none không đáp ứng yêu cầu. Nếu cần outgoing scene tồn tại qua route change, dùng khung/biểu diễn công khai không nhạy cảm, do React/coordinator quản lý rõ ràng. Mô tả những gì còn hiển thị và cách loại bỏ data; không snapshot/copy DOM thật của phiên cũ.
3. **Xây coordinator hai chiều theo lifecycle React/Next ở tầng phù hợp.** Có thể thêm mount tối thiểu ở root/layout; bảo toàn ThemeProvider/prepaint/nonce/CSP/server boundary. Chờ destination sẵn sàng tách khỏi timeline animation; hai biểu diễn ra/vào cùng timeline khoảng600ms/shared easing và hoàn tất đúng vị trí. Login ra trái/app vào phải; logout ngược lại. Không dùng fixed delay200/600 làm bằng chứng coordinator; forward phải có rendered overlap/completion, không chỉ router gọi trước599ms.
4. **Reduced motion/cleanup phải đúng cả khi đang chạy/chờ route.** OS hoặc user reduce0ms; không xóa một root React vẫn mount để xử lý transitioncancel. Route chậm/lỗi phải còn trạng thái công khai hợp lệ, không trắng trang/stale overlay/focus trap. Kiểm tra unmount/StrictMode/nhấn nhanh/back/refresh và việc hết animation trước khi route sẵn sàng; không navigation muộn hoặc global state rò rỉ.
5. **Giữ xác thực thật và đích thật.** Chỉ success transition sau xác nhận auth/revoke đúng contract; giữ sanitizer/returnTo hợp lệ khác/app, nativePOST, logout303/cookie/session/authorization/guards/API/backend. Không fake auth/app trong sản phẩm, nới sanitizer hoặc bỏ requireUser để ép fixture chạy.

## Kiểm chứng đúng intent

- Giữ26 browser baseline và81 unit đã đạt; thêm probes cho các nhánh trên. Dùng timestamp cùng timebase, frame/poses ở đoạn giữa, đúng chiều và completion. Nếu coordinator mới dùng public scene/selector/animation khác, tạo probe mới đo tương đương, giải thích mapping, giữ raw kết quả probe cũ và không hạ yêu cầu. Probe data-retention phải kiểm data cũ vắng mặt; không chỉ assert el bị tháo hoặc opacity0.
- `R06-B02` cố ý giữ response trang đích rồi bật OSreduce: trạng thái chờ phải còn hợp lệ; không sửa test bằng cách cho response về sớm hoặc bỏ nhánh reduce.
- `R06-B03` là component/router seam ở isolated root, dùng LoginScene/AppShell thật và sanitizer thật với/app/history?tab=all, không phải live auth. Có thể dùng seam/fixture mới phù hợp kiến trúc để chứng minh UI hai chiều mà không DB. Live auth/revoke DB15432 vẫn PENDING; không lấy trạng thái này làm lý do giữ cơ chế forward chưa hoàn tất.
- Tests/profiles/harness/isolation/lifecycle/ownership/audit/count/identities/CSP/actual-exit/teardown giữ fail-closed, không sửa core/audit để chữa UI. Network/mutation chỉ synthetic và localhost. Dùng dependencies cục bộ, envDir/childenv cô lập; checks và test files chạy tuần tự trong từng tiến trình khi cần. Lưu mọi rawFAIL/OOM, không retry tới xanh, tăng timeout/retry/skip hoặc đổi hệ thống.

## Hồ sơ và bảo toàn

- Snapshot before write-once trước edit, final sau source cuối. Hash source/tests/config/scripts/report/evidence theo bytes thật, tên/count theo manifest/assertion thực. Report07 đính chính2 hash sai trong Report06: layout **D99419F079933EDA67CF8FECC7C64F1B67EF27EC62B999F383637F60399F9A0C**, icons **BF1D85899205837142C9C2C73BCC21FD24434A7447384DC2CB84D496AFF68761**; đây là giá trị trước Fix06, final lấy lại từ bytes nếu source được sửa hợp lệ. Không sửa hồ sơ cũ.
- Xuất mới: `docs/reviews/PHASE7_PACKAGE03_GEMINI_IMPLEMENTATION_REPORT_07.md`, `work/phase7/package03-gemini-fix06/`, `docs/reviews/evidence/phase7-package03-gemini-fix06/`; nếu collision dùng phiên bản mới. Báo diff rationale, coordinator/state flow, dữ liệu nào tồn tại sau revoke, các phép đo và giới hạnlivePENDING. Bàn giao rồi dừng để Codex review.
- Giữ dirty tree, frozen6/CURRENT_STATE/EXECUTION_BACKLOG/Gate, canonical/R08/prototypes/baseline ảnh, auth/schema/backend/CSP,2A/2B và các phần Gói3 đã đạt. Không commit/push/reset/clean/stash, dependency/software install, spawn subagents, đổi settings/pagefile, kill process không owned, đọc env/credentials thật, DB15432/5432/cloud/init/reset/reseed. `gateEligible=false`; chưa mở Gói4–6.
- Typography đã được người dùng chốt cho nội dung chat: **Be Vietnam Pro,16px,weight400,line-height1.6**. Ghi nhận cho phần UI khi mở đúng gói; không tự ghép thay font vào Fix06 chuyển cảnh này.
