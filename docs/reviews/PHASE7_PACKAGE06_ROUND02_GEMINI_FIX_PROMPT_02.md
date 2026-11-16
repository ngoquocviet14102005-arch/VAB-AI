# Prompt Gemini — Gói6 lượt2 / Fix02: console-error guard

Tiếp tục tại `D:\VAB AI`, checkout/dirty tree hiện tại, không worktree. Đọc AGENTS.md, Next guide đang cài khi liên quan và `docs/reviews/PHASE7_PACKAGE06_ROUND02_CODEX_VERDICT_02.md`. Thực hiện sửa và bàn giao, không chỉ xác nhận/chờ.

**R2-02/R2-03 đã CLOSED. R2-01 chỉ còn console-error guard OPEN.** Lượt1/P6-01/02/03/04, Gói5/VisualFix07/F06 giữ CLOSED. Chỉ sửa harness/evidence/docs cần thiết;252source sản phẩm nguyên bytes. Không thêm chức năng/state/browser/viewport hoặc lặp104ảnh/20checks lượt1.

## 1. Sửa đúng phần còn mở

Đọc ba probes tại `work/phase7/package06-round02-codex-review02/{knowledge,delegation,motion}-console-error/`. Tất cả emit REVIEWER_CONSOLE_ERROR_WITNESS khi collector đang active nhưng vẫn PASS/exit0. Knowledge đã collect vào consoleErrors mà không dùng; Delegation/motion thiếu JSDOM/React console collector. Browser page console collector không thay collector này.

- Intercept console.error trước render trong cả ba suites, giữ nội dung/nguồn evidence có thể đối chiếu. Giữ original logging nếu cần; restore trong finally.
- Đưa console errors vào structured results và assertion/aggregate/actual nonzero exit. Không chỉ ghi stderr; không bỏ qua console errors vì window runtimeErrors rỗng.
- Serialize message/error an toàn; không để collector tự throw khi gặp Error/object rồi làm mất witness. Không thêm blanket suppression hoặc allowlist mọi lỗi để clean control xanh. Synthetic HTTP500 trong Knowledge không tự tạo console.error, nên không cần miễn trừ rộng cho toàn bộ ca error.
- Giữ request ledger/violation tripwire, window/process error collectors, listener tracker, motion hook/host settlement và browser illustration labeling như Fix01. Không sửa source để né console error.

## 2. Kiểm chứng tối thiểu trên cùng implementation

Chạy control mỗi suite: PASS/exit0 với consoleErrors rỗng và các checks đã đạt. Chạy console-error injection mỗi suite: cùng assertions/aggregate/exit logic, chỉ thêm input/error emission trước khi collectors bị tháo. Bắt buộc có witness trong structured result, aggregate FAIL và actual exit1. Không hardcode FAIL chỉ vì CLI flag hiện diện; import/spawn/timeout failure không tính là witness đạt.

Các request/window-error/omitted-teardown negative witnesses đã được reviewer02 chạy đúng. Có thể kế thừa qua binding và mô tả thay đổi guard nếu implementation đó không đổi; chỉ chạy lại nếu sửa collector/aggregation có thể ảnh hưởng kết quả cũ. Không bổ sung negative types/ma trận ngoài điểm còn mở để tăng số test.

Mỗi run dùng output mới với stdout/stderr/OS exit. Source/script/fixture bindings gắn với phiên bản thực chạy; không ghi đè control hoặc failure rồi dẫn log stale. Nếu kết quả đúng làm lộ lỗi sản phẩm, giữ FAIL/báo lại, không tự sửa src/nới assertions.

## 3. Hồ sơ và preservation

Tạo mới, nếu tên đã có dùng revision tiếp theo:

- `docs/reviews/PHASE7_PACKAGE06_ROUND02_GEMINI_VERIFICATION_REPORT_03.md`.
- `work/phase7/package06-round02-gemini-fix02/`.
- `docs/reviews/evidence/phase7-package06-round02-verification03/`.

Report giữ R2-02/03 CLOSED, đối chiếu đúng phần console của R2-01, actual controls/witnesses, bindings và gaps. Không cố giữ53checks nếu thêm assertion; lấy counts từ raw. Browser consumer animation/interpolation vẫn NOT RUN; không cần ảnh mới hoặc rewrite demo.

So SHA-256 source với baseline có lineage rõ và hồ sơ/raw cũ trước/sau. Mirror phải so exact relative set/hash, không size-only. Reviewer02 hiện thấy35regular files của Fix01, không phải31; đếm theo thời điểm/loại file thực và dẫn đúng audit. Không chạy helper cũ hardcoded output trỏ về author Fix01. Không sửa Report02/raw/reviewer02/lượt1.

No-DB/env allowlist/synthetic. Không env/credentials thật, DB5432/15432/cloud, seed/migrate, npm test rộng, paidAPI, dependency/system install, subagent, commit/push/reset/clean/stash/đổibranch/dừng process không owned. Không sửa CURRENT_STATE/backlog/Gate/prototype/baseline hoặc mở R08/backend/deploy/giai đoạn mới. Hoàn tất Fix02 rồi bàn giao Codex review.
