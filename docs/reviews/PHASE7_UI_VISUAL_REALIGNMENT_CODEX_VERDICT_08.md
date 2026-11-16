# Codex — Visual Realignment Review08

09/11/2026, Asia/Saigon. Review Report08 / `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX07`.

**PASS phạm vi Fix07. Đóng R07-01 và R07-02. Không còn yêu cầu sửa mở từ Verdict07.** Giữ kết quả các lượt trước đã xác nhận; không cần một prompt Fix08 để lặp lại realignment.

Reviewer đã đọc source, xem ảnh expanded/collapsed/mobile, chạy fresh interaction matrix trong thư mục review riêng và kiểm checksum/source binding. Không sửa sản phẩm/prototype, không chạy app server/browser mới, DB hoặc nạp env thật. Đây là nghiệm thu kỹ thuật trong phạm vi UI/No-DB hiện tại, không phải authenticated DB integration, deployment/Gate hoặc thay người dùng chốt cảm nhận hình thức cuối cùng.

## R07-01 — ĐÃ SỬA: Pending ownership khi đổi lựa chọn

handleUserChange và handleDocChange hiện reset isSimulating=false cùng lúc invalidate request id và clear result/error. Guard request id trong response/catch/finally vẫn giữ, nên request cũ không tác động pending/verdict của request mới.

Đã kiểm mã probe author, copy sang `work/phase7/ui-visual-realignment-codex-review08/author-matrix/` và chạy lại với source hiện tại; không chạy trong thư mục author/reviewer cũ. Reviewer thêm `validate-interactions.mjs` với expected assertions độc lập trên output fresh, thay vì coi process exit0 là tất cả hành vi PASS.

**8scenarios /27assertions PASS**, gồm:

- Group-required DENY hiển thị trace thật, không bịa clearance PASS hoặc giải thích không yêu cầu nhóm.
- Đổi selection sau kết quả hoàn tất xóa stale verdict.
- Đổi user trong lúc request đang chờ: button phục hồi ngay và không kẹt sau response cũ.
- Đổi document trong lúc chờ: button phục hồi, không hiện kết quả cũ.
- A trả trước B: vẫn giữ pending cho B, chỉ render snapshot B khi B hoàn tất.
- B trả trước A: A về muộn không ghi đè B, button dùng được.
- Old request reject: không ghi lỗi cũ vào selection mới, button vẫn hoạt động.
- Case detail + SourceViewer thật: focus entry, Escape1 đóng source/giữ detail/trả focus citation; Escape2 đóng detail/trả focus card đúng.

Ma trận này là JSDOM client components thật với fetch synthetic allowlist; Next Link/motion reduced=true/decorative icon/transition rule có stub theo phạm vi probe. Không khẳng định đã test engine backend hoặc browser normal-motion bằng ma trận này. Output và assertions ở `author-matrix/interaction-probe.json` và `interaction-validation.json`.

## R07-02 — ĐÃ SỬA: Mép trái welcome

Rule auto horizontal margins đã được bỏ, welcome có width100%/reading-width/text-left/align-self phù hợp; JSX bổ sung w-full text-left.

Đã xem ảnh actual desktop expanded/collapsed: welcome, task grid và composer giờ cùng mép trái, không còn welcome shrink sang phải như Fix06. Ảnh320×568 vẫn có composer và Send trong vùng nhìn. Vertical centering mới và pinned short-height được giữ.

Suite author có thêm bounding-box assertions cho welcome/tasks/composer expanded light/dark và collapsed. Reviewer xác nhận source/ảnh tương ứng; không tái chạy browser để nhận các số tọa độ chính xác của author là phép đo độc lập mới.

## Toàn vẹn và giới hạn

- 252source:246khớp isolated app-root cuối;6khác là API mocks cách ly đã khai báo.
- So snapshot Fix06, ngoài API mocks khác do fixture boundary, đúng3file sản phẩm đổi: globals.css, permission-simulator-view.tsx, chat-workspace.tsx. Không phát hiện mở rộng source ngoài scope lượt này.
- 44PNG/46checksum entries đều khớp;5baseline reference được theo dõi không đổi.
- Summary run `ui-visual-fix07-2026-11-09T04-17-00-878Z`, port13040 ghi22PASS/exit0/auditClean true. Reviewer không tái chạy lifecycle/browser harness hoặc109unit tests; giữ các kết quả đó là kết quả author báo và raw đã bàn giao.
- Audit reviewer ở `work/phase7/ui-visual-realignment-codex-review08/check-handoff.mjs` và `handoff-check.json`. Source/evidence liên quan khớp source hiện tại; không sửa raw cũ.

**Chốt Fix07 và khép vòng sửa theo các finding đã giao. F06 kỹ thuật giữ CLOSED; không tự mở Gate/DB/backend hoặc công việc mới ngoài phạm vi này.**
