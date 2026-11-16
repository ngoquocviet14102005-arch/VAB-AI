Nhiệm vụ: VAB-AI-P7-PACKAGE02A-CLAUDE-REV16
Workspace: D:\VAB AI

Đọc AGENTS.md, authorization 2026-10-30, UI_DESIGN_ALIGNMENT_01 và docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_15.md. Đọc Next docs cục bộ liên quan trước khi viết code liên quan Next.

R14-01 đã CLOSED: công thức gap đạt cả probe cũ và oracle độc lập 205 bộ dữ liệu. Giữ nguyên solver, lifecycle/worker ownership/cleanup/isolation, theme/brand và các phần đã PASS. Không mở 2B hoặc bố cục UI.

Còn R15-01: CLI production Codex vòng15 trả 7/8 PASS, raw exit1, firstVisitOsLightLogin FAIL vì một screencast frame swap606.3ms được classifier gọi unpainted-control (không pixel accent), FP584ms; frame swap608.6ms sau đó là light. DOM samples/theme/nonce đều đúng. Chưa chứng minh product theme flash. Lượt chẩn đoán giữ thêm PNG đạt8/8 và không tái hiện nên không thay thế rawFAIL.

Đọc manifest/anti-flash-summary tại:
D:\VAB AI\docs\reviews\evidence\phase7-package02a-2026-11-02T07-53-28-697Z
Đọc diagnostic-audit.json và diagnostic-frame-analysis.json trong evidence/phase7-package02a-codex-review-15; tham khảo diagnostic-worker.mjs nhưng không sửa probe/evidence cũ.

Thực hiện hẹp:
1. Lưu firstViolatingPng thật cho TẤT CẢ positive anti-flash scenarios khi có vi phạm, kèm renderIndex/source/timing/theme/classifier data; không chỉ lưu cho negative controls. PNG phải là buffer của frame bị analyzer đánh dấu, không thay bằng screenshot sau đó. Giữ thêm evidence cần thiết cho invalid/inconclusive captures nếu có.
2. Chẩn đoán login-split profile ở first paint/cold render. Phân biệt rõ: wrong-theme pixels thực sự, surface/control chưa vẽ đủ nên chưa thể suy theme, và lỗi đo/classifier. Thêm controlled cases có căn cứ cho các trạng thái này, dùng source/profile production; không mặc định vắng màu nút là product flash. Nếu cần thay semantics classifier, chứng minh bằng ảnh và state tương ứng; không che missing coverage hoặc tuyên bố PASS từ dữ liệu đã bỏ qua.
3. Không tăng tolerance, bỏ frame đầu, chờ thêm rồi mới đo, ép preload/cache, retry đến khi xanh hoặc sửa app/layout để né failure. Không thay solver gap đã đạt. Chỉ sửa theme sản phẩm nếu chứng minh được lỗi thực, giữ authorization/CSP/auth.
4. Chạy targeted unit/Chromium controls, first-visit login kiểm có mục tiêu và CLI cô lập thật. Giữ mọi raw FAIL và exitcode. Kết quả rerun xanh không tự đóng nguyên nhân chưa phân loại. Không chạy lại full21fault/23aggregate nếu lifecycle không thay đổi.
5. Xuất Report16/evidence rev16 mới với nguyên nhân đã chứng minh, trạng thái các controls, giới hạn quan sát, lệnh/rawexit và SHA256 report/source/index/six frozen. Nếu chưa phân loại được thì báo rõ PENDING/BLOCKED, không bịa nguyên nhân hoặc sửa rộng để lấy PASS.

Ranh giới giữ nguyên: không commit/push/reset/clean/stash, cài dependency/phần mềm hoặc spawn subagents; không sửa/ghi đè report/evidence/probes cũ, R08, canonical specs/baseline, Gate docs, CURRENT_STATE, EXECUTION_BACKLOG và six frozen theo authorization. Bảo toàn dirty tree. Không đọc .env/credentials thật hoặc DB5432/cloud/init/reset/reseed; dùng No-DB cô lập. Chỉ dừng process có ownership đã kiểm. Không đổi auth/session/returnTo/authorization/API/CSP/guard hoặc mở2B/UI. Làm trong quyền đã cấp, xuất bàn giao mới rồi dừng cho Codex review độc lập.
