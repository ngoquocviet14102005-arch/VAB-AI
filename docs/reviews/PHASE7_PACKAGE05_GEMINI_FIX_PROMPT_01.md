# Prompt Gemini — Gói 5 Fix01

Tiếp tục tại `D:\VAB AI`, giữ checkout và toàn bộ dirty tree; không tạo worktree. Đây là sửa hẹp Gói 5 theo Codex Verdict01, không phải visual Fix08.

Đọc `AGENTS.md`, `docs/reviews/PHASE7_PACKAGE05_CODEX_VERDICT_01.md`, Report01 và compact handoff. Đọc guide Next đang cài trước khi sửa code liên quan. Thực hiện sửa và bàn giao trong lượt này; không chỉ xác nhận rồi chờ.

## 1. P5-01 — Documents modal lifecycle

Trong `src/components/documents/documents-workspace.tsx`, hoàn thiện `Modal` và `DetailDrawer` bằng cơ chế phù hợp với cấu trúc hiện tại:

- Mở dialog/drawer phải đưa focus vào vị trí hợp lý; Tab/Shift+Tab giữ focus trong lớp modal đang hoạt động.
- Đóng bằng Escape/nút đóng/hủy phải trả focus về trigger còn tồn tại; cleanup/unmount không giật focus hoặc giữ listener lỗi thời. Xử lý loading → loaded phù hợp.
- Luồng thật: mở detail từ danh sách → tab Phiên bản → Phiên bản mới. Khi intake nằm trên detail, chỉ lớp trên xử lý Escape/focus. Escape1 đóng intake, giữ detail và trả focus về Phiên bản mới; Escape2 đóng detail và trả focus về card/nút tài liệu gốc.
- Giữ semantics, accessible title và chức năng upload/version thật; không thay bằng component giả hoặc bỏ capability.
- Không đổi các modal/flow đã PASS của Case/SourceViewer hoặc mở rộng redesign.

Reviewer counterexample nằm ở `work/phase7/package05-codex-review01/independent-probe.mjs` và `independent-results.json`. Đọc rồi copy probe sang thư mục mới để chạy; không sửa assertion kỳ vọng cho khớp hành vi sai hoặc ghi output vào thư mục reviewer cũ. Có thể thêm probe riêng cho loading/close paths, cần render component thật.

## 2. P5-02 — Classification glossary

Knowledge filter đang gọi phân loại tài liệu `RESTRICTED` là “Tuyệt mật”, khác shared ClassificationBadge và Documents dùng “Hạn chế”. Sửa nhãn filter theo phân loại tài liệu hiện hữu “Hạn chế”; giữ nguyên enum value và request payload. Kiểm tính nhất quán bằng rendered labels. Không tự sửa clearance nhân sự/admin, API, schema hoặc taxonomy toàn app.

## 3. P5-03 — Bằng chứng đúng phạm vi

- Thay kiểm Documents bằng source substring bằng các interaction assertions thật cho focus entry/trap/restore và nested Escape.
- Dùng lại harness/browser fixture No-DB đã có, đo tập trung các vùng liên quan tới delta Gói 5: OrgTree banner/badges với copy mới, vùng bảng admin và dialog liên quan ở 320/390px. Kiểm document overflow thực và scroll nội bộ, không suy ra từ một rule overflow-x trong source.
- Đo computed foreground/background, tính contrast trên nền thực ở light/dark cho text/token đại diện thuộc phạm vi này. Source token tồn tại không tự chứng minh consumer dùng đúng hoặc contrast đạt.
- Nếu có hạn chế môi trường, giữ raw lỗi và ghi NOT MEASURED, không bịa PASS hoặc tự mở DB để giải quyết.
- Bổ sung source hashes cho Documents, CSS và scripts/fixtures kiểm chứng. Giữ actual exits, stdout/stderr, output mới cho mỗi run.
- Report02 cần sửa cách mô tả: implicit label và aria-label có sẵn cũng có thể tạo accessible name hợp lệ; không coi thiếu htmlFor/id/aria-labelledby đồng nghĩa tên rỗng. Tách static checks, JSDOM, browser và kết quả chỉ do author báo.

## 4. Regression và ranh giới

Giữ Fix07 PASS, R07-01/R07-02 CLOSED, F06 CLOSED. Kiểm lại ma trận 8 scenarios/27 assertions hiện có trong thư mục mới khi sửa xong; giữ simulator ownership và Case/SourceViewer nesting. Chạy typecheck và checks chọn lọc phù hợp; không cần lặp 93 tests hoặc dựng lại harness toàn bộ chỉ để tăng con số.

ESLint có nợ cũ 1 error/9 warnings đã được Codex tái lập trên snapshot Fix07; không dọn hàng loạt trong lượt này và không báo lint PASS khi exit khác 0.

No-DB: isolated appRoot, synthetic fixtures và env allowlist, không đọc env/credential thật hoặc kết nối DB5432/15432/cloud. Không npm test rộng, seed/migrate, paid API, dependency/system install, subagent, commit/push/reset/clean/stash, dừng process không owned. Không đổi CURRENT_STATE, backlog, Gate, prototype hoặc baseline. Chỉ browser fixture No-DB cần thiết, không R08/authenticated integration/full Gói 6.

## 5. Bàn giao

Tạo `docs/reviews/PHASE7_PACKAGE05_GEMINI_IMPLEMENTATION_REPORT_02.md` và thư mục work/evidence mới, không ghi đè Report01/raw cũ. Nếu tên đã tồn tại, dùng số tiếp theo.

Report nêu từng P5-01/P5-02/P5-03, diff thực tế, before/after của counterexample, source binding, lệnh/actual exits, bằng chứng runtime và phần chưa đo. Không tự tuyên bố Codex nghiệm thu hoặc mở Gói 6/Gate/backend sau lượt sửa.
