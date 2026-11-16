# Codex — Visual Realignment Review07

09/11/2026, Asia/Saigon. Review Report07 / `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX06`.

**Các lỗi chức năng chính của lượt trước đã được sửa và kiểm lại độc lập. Còn2điểm hẹp: simulator bị kẹt pending khi đổi lựa chọn giữa request, và welcome desktop lệch mép trái.** Chưa đóng toàn bộ; không yêu cầu làm lại9màn hoặc quay lại vòng harness/manifest.

Reviewer chỉ đọc source/ảnh/report, audit hash và chạy probe JSDOM No-DB. Không sửa sản phẩm/prototype, không chạy app server/browser mới, DB/env thật hoặc suite109tests. F06 kỹ thuật vẫn CLOSED.

## Những sửa được xác nhận

- **R06-01 đã sửa:** Simulator render steps/outcome/description từ response thật. Probe group-required DENY với INTERNAL<RESTRICTED không còn tự thêm clearance PASS hoặc giải thích “không yêu cầu nhóm”.
- **Phần stale verdict của R06-02 đã sửa:** đổi người A→B sau response hoàn tất xóa verdict; không còn ALLOW của A dưới tên B. Header dùng snapshot userSummary.
- **R06-03 đã sửa ở các ca đã kiểm:** Case detail nhận focus; probe dùng **SourceViewer thật** (không stub) xác nhận focus vào nested source, Escape1 đóng source và giữ Case, focus trả về citation; Escape2 đóng Case và focus về card opener. Test dùng reduced-motion=true; không phải browser stacking/normal-motion integration. Source z-index/portal đã được cập nhật đúng hướng trong source.
- **Phần vertical geometry của R06-04 đã sửa:** ảnh empty desktop composer trở lại ngay dưới cụm task, không còn khoảng trống lớn tới đáy. Ảnh320×568 vẫn có composer/Send trong vùng nhìn. Còn lỗi căn trái mới nêu dưới.
- **R06-05 đã sửa:** các chuỗi copy demo được thay, nhân sự thiếu data được ghi “Chưa có thông tin…”, parent lookup trả tên/unknown thay rawUUID hoặc mặc định Hội sở.

Không mở lại các finding layout9màn, shared frame, auth error parity và dark header đã đóng.

## R07-01 — P1: Đổi user/doc trong lúc request đang chạy làm kẹt nút vĩnh viễn

`permission-simulator-view.tsx:39–51`: handleUserChange/handleDocChange tăng activeRequestIdRef và clear result/error, nhưng **không reset isSimulating**. Trong handleSimulate, finally chỉ setIsSimulating(false) nếu requestId vẫn là active id.

Trình tự tái hiện bằng component thật và deferred fetch synthetic:

1. Submit người A, request chưa trả; nút chuyển “Đang kiểm tra…” và disabled.
2. Đổi dropdown sang B (dropdown vẫn thao tác được); active id tăng.
3. Cho response A hoàn tất. Response được bỏ qua đúng, nhưng finally cũng bỏ qua reset pending vì id không khớp.
4. Nút vẫn disabled/“Đang kiểm tra…”, không thể submit B bằng UI dù không còn request cần chờ.

Probe ghi `buttonStillDisabledAfterOldResponse:true`, `cannotSubmitNewSelection:true`. Đây là một nhánh còn thiếu của chính bài toán race được yêu cầu ở Fix06;3case author đang báo PASS không có deferred-response scenario này. Handler đổi document dùng cùng logic nên cần regression cho cả hai.

Sửa ownership của pending khi invalidate/cancel: lựa chọn mới phải có thể chạy kiểm tra mới; old response/finally không được cập nhật verdict hoặc pending của request mới. Không chỉ xóa guard id, vì sẽ đưa race về trạng thái cũ. Không thay API/engine/permission contracts.

## R07-02 — P2: Welcome desktop không thẳng mép với cards/composer

`globals.css:600–603` đặt `[data-chat-empty="true"] .chat-welcome { margin:0 auto; }`. Trong flex-column của reading group760px, auto horizontal margins khiến welcome shrink và nằm giữa riêng thay vì full-width aligned-left.

Ảnh1440×900 expanded: cards/composer bắt đầu khoảngx462, trong khi icon/h1/intro welcome bắt đầu khoảngx634. Reference welcome cùng mép trái với cards/composer. Collapsed case cũng có sai lệch tương tự (cards~379, welcome~551). Đây là ước lượng từ raster/source, không phải browser measurement độc lập của reviewer.

Giữ vertical centering mới và pinned mobile, chỉ sửa width/inline margins của welcome để dùng cùng reading column/left edge. Không đổi font hoặc nhân đôi composer/form. Không cần redesign toàn bộ chat.

## Bằng chứng và giới hạn

- `work/phase7/ui-visual-realignment-codex-review07/interaction-probe.mjs/json`:4observations, actual Simulator/CaseWorkspace/SourceViewer, fetch allowlist2API+source endpoint, không network/DB/server. Stub Next Link thành anchor, motion reduced=true, decorative icon và canTransitionCase vì không kiểm luật transition lần này.
-3nhánh cũ được xác nhận đã sửa; nhánh pending mới còn lỗi. Script exit0 nghĩa là thu observations hoàn tất, **không phải tất cả assertions sản phẩm PASS**. Các HTML synthetic gồm `simulator-pending-input-change.html` giúp xem trạng thái kẹt.
- Audit `check-handoff.mjs/handoff-check.json`:252source,246khớp isolated run cuối;6khác là API mocks đã khai báo.44PNG/46checksum entries đều khớp;5reference baseline không đổi.
- Raw summary `ui-visual-fix06-2026-11-09T03-58-27-784Z`, port13039 ghi22PASS/exit0/auditClean true. Reviewer không tái chạy lifecycle hoặc109tests; không suy đoán chúng fail. Author interaction probe stub SourceViewer nên không tự chứng minh nested interaction; reviewer đã bổ sung kiểm bằng real SourceViewer như mô tả trên.

**Kết luận: Fix07/Report08 chỉ sửa R07-01 và R07-02, kiểm delayed responses và welcome geometry. Giữ toàn bộ phần đã được xác nhận; không mở thêm vòng realignment toàn9màn. Chưa tự công bố người dùng đã duyệt toàn bộ UI/UX.**
