# Prompt Gemini — Gói 5 Fix02

Tiếp tục tại `D:\VAB AI`, giữ checkout và toàn bộ dirty tree; không tạo worktree. Đọc AGENTS.md, compact handoff, `PHASE7_PACKAGE05_CODEX_VERDICT_02.md` và guide Next đang cài trước khi sửa code liên quan.

Thực hiện sửa và bàn giao trong lượt này. Chỉ còn P5-01 và P5-03; P5-02 CLOSED. Giữ các ca focus/nested Escape đã đạt18/18 và Fix07 đã đóng. Không tạo visual Fix08 hoặc tự mở Gói 6.

## 1. P5-01 — Đóng chi tiết tài liệu lúc GET còn pending

Counterexample mới, thuộc yêu cầu loading/close paths đã giao:

- Mở Documents detail, giữ GET pending.
- Escape khi đang hiện loading overlay.
- Hiện tại overlay không đóng; response về sau vẫn mở detail và đưa focus vào.

Đọc/copy `work/phase7/package05-codex-review02/loading-probe.mjs` sang thư mục mới để tái lập; không chạy ghi output trong reviewer02 hoặc sửa expected assertions cho khớp lỗi.

Sửa client lifecycle của DocumentsWorkspace để dismiss có hiệu lực ngay ở loading và loaded. Close phải invalidate ownership của request đang mở; response/error/finally cũ không được mở lại, hiện lỗi cũ hoặc tác động session detail mới. Không chỉ clear loading mà vẫn để setSelected chạy khi response về.

Giữ focus restore về trigger phù hợp, nút đóng/hủy, loading → loaded và nested Phiên bản mới. Kiểm request cũ trả về sau khi đã đóng và sau khi mở session mới; kết quả/error của request cũ phải bị bỏ qua. Không thay backend/schema/API hoặc logic simulator.

## 2. P5-03 — Đo UI thật và để failure ảnh hưởng actual exit

Browser script Fix01 dùng HTML viết tay và CSS build Fix07 cũ. Official badge fixture blue11px khác source emerald9px; OrgTree và dialog responsive bị rút gọn. Raw có2contrastFAIL nhưng script vẫn exit0. Đừng sửa sản phẩm dựa trên các màu/tỷ lệ của surrogate đó.

Thực hiện kiểm chứng tập trung bằng tooling/harness No-DB đã có:

- Render component source hiện tại với props synthetic và wrapper thực tương ứng. Đo đủ OrgTree banner/các nút/badges/tree/detail, table wrappers và Documents dialog/drawer liên quan; không thay bằng HTML mô phỏng đơn giản.
- Biên dịch CSS utilities từ source hiện tại bằng tooling đã cài; không dùng CSS build cũ rồi chèn raw @import tailwindcss để coi như utility mới đã tồn tại. Không cài dependency.
- Đo root overflow và internal scroll ở320/390px. Đo computed foreground/background light/dark trên nền thực; text badge nhỏ vẫn cần4.5:1. Xử lý alpha theo nền thực thay vì bỏ alpha.
- Bind hash source thực sự render, CSS biên dịch, fixture/script và output. Không đưa hash source vào chỉ để trang trí trong khi markup lấy từ chuỗi khác.
- Missing selector/measurement, overflow, contrast fail hoặc runtime error phải làm aggregate FAIL và actual OS exit nonzero sau cleanup. Chứng minh nhánh FAIL bằng counterexample kiểm thử riêng trong harness; không cần sửa sản phẩm để cố tình gây lỗi.
- Nếu render source thật phát hiện lỗi trong vùng được giao, sửa hẹp và đo lại; giữ raw before/FAIL. Nếu chưa đo được thì ghi NOT MEASURED, không tuyên bố P5-03 PASS hoặc đẩy kiểm chứng tối thiểu sang Gói 6.

## 3. Regression và bàn giao

- Giữ18/18 known interaction checks và8scenarios/27assertions Fix07 PASS; bổ sung pending close/session ownership và failure-exit validation cần thiết. Không cộng trùng các assertion được copy thành coverage mới.
- Chạy typecheck/checks chọn lọc phù hợp; không chạy full suite chỉ để tăng số lượng. Giữ nguyên nợ lint đã phân loại, ghi actual exits.
- Tạo `docs/reviews/PHASE7_PACKAGE05_GEMINI_IMPLEMENTATION_REPORT_03.md` và work/evidence mới; nếu tên đã có thì dùng số tiếp theo. Không sửa Report02, raw tác giả hoặc reviewer cũ.
- Report tách rõ phần sửa nguồn, phần đo browser, kết quả tác giả và phần chưa kiểm; ghi đầy đủ FAIL còn lại, source binding và lệnh/actual exits. Không dùng exit0 riêng lẻ làm kết luận PASS.

Ranh giới giữ nguyên: isolated fixtures/env allowlist; không đọc env/credential thật, không DB5432/15432/cloud, seed/migrate, npm test rộng, paid API, dependency/system install, subagent, commit/push/reset/clean/stash hoặc dừng process không owned. Không sửa CURRENT_STATE/backlog/Gate/prototype/baseline. Không mở authenticated integration, full Gói 6/backend/deployment.
