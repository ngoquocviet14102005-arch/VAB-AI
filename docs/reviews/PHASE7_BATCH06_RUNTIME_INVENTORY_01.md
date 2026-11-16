# Phase7 · Gói1 — Inventory runtime và độ phủ01

Ngày30/10/2026. 17 nhóm của kế hoạch gồm16 nhóm trang và shell dùng chung. **48 lượt xem trang** =45 workspace visits +3 login views; không phải48 test E2E hoặc một lượt Gate. Ba viewport1440x900,1024x768,390x844, Chrome Windows headless, vi-VN, reducedMotion=reduce.

## login

[src/components/login-form.tsx](<D:/VAB AI/src/components/login-form.tsx:1>) — /login

Form login được render3 viewport, cả6 lượt login theo role employee/admin đều đến /app. Chưa thử invalid credentials, rate-limit, service-unavailable hoặc JavaScript-disabled trong lượt này.

- 1440x900: **runtime-observed**; final /login; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/login-1440.png).
- 1024x768: **runtime-observed**; final /login; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/login-1024.png).
- 390x844: **runtime-observed**; final /login; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/login-390.png).

Chưa xác minh mới / source-only: loading/error branches; password toggle keyboard details. Không coi thiếu coverage là lỗi đã tái hiện.

## chat

[src/components/chat-workspace.tsx](<D:/VAB AI/src/components/chat-workspace.tsx:1>) — /app

Chỉ khảo sát welcome/composer và shell, không gửi chat/AI. Streaming/error/rate-limit/citation/feedback chưa xác minh mới.

- 1440x900: **runtime-observed**; final /app; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/chat-1440.png).
- 1024x768: **runtime-observed**; final /app; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/chat-1024.png).
- 390x844: **runtime-observed**; final /app; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/chat-390.png).

Chưa xác minh mới / source-only: streaming; history drawer; citation source viewer; feedback. Không coi thiếu coverage là lỗi đã tái hiện.

## history

[src/components/history-workspace.tsx](<D:/VAB AI/src/components/history-workspace.tsx:1>) — /app/history

Bản thường có hội thoại; browser mock503 tái hiện empty thay error. Ô tìm kiếm có AXname rỗng. Không xóa hội thoại.

- 1440x900: **runtime-observed**; final /app/history; doc horizontal overflow=false; visible unnamed AX controls=1; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/history-1440.png).
- 1024x768: **runtime-observed**; final /app/history; doc horizontal overflow=false; visible unnamed AX controls=1; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/history-1024.png).
- 390x844: **runtime-observed**; final /app/history; doc horizontal overflow=false; visible unnamed AX controls=1; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/history-390.png).

Chưa xác minh mới / source-only: delete success/error. Không coi thiếu coverage là lỗi đã tái hiện.

## knowledge

[src/components/knowledge-workspace.tsx](<D:/VAB AI/src/components/knowledge-workspace.tsx:1>) — /app/knowledge

Khảo sát trạng thái khởi đầu và bộ lọc có sẵn. Chưa gửi truy vấn tìm kiếm hoặc mở source-viewer trong lượt này; coverage các phần đó giữ source-only.

- 1440x900: **runtime-observed**; final /app/knowledge; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/knowledge-1440.png).
- 1024x768: **runtime-observed**; final /app/knowledge; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/knowledge-1024.png).
- 390x844: **runtime-observed**; final /app/knowledge; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/knowledge-390.png).

Chưa xác minh mới / source-only: search success/error; source-viewer. Không coi thiếu coverage là lỗi đã tái hiện.

## documents

[src/components/documents/documents-workspace.tsx](<D:/VAB AI/src/components/documents/documents-workspace.tsx:1>) — /app/documents

List tài liệu được render theo quyền employee. Chưa mở drawer chi tiết, upload hoặc chỉnh governance; các trạng thái đó chưa xác minh mới.

- 1440x900: **runtime-observed**; final /app/documents; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/documents-1440.png).
- 1024x768: **runtime-observed**; final /app/documents; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/documents-1024.png).
- 390x844: **runtime-observed**; final /app/documents; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/documents-390.png).

Chưa xác minh mới / source-only: detail drawer; upload/error/permission actions. Không coi thiếu coverage là lỗi đã tái hiện.

## cases

[src/components/case-workspace.tsx](<D:/VAB AI/src/components/case-workspace.tsx:1>) — /app/cases

List và chi tiết1 case có sẵn tại mỗi viewport; không tạo/sửa trạng thái/priority/case files. Mobile có Quay lại danh sách sau mở case có sẵn.

- 1440x900: **runtime-observed**; final /app/cases; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/cases-1440.png).
- 1024x768: **runtime-observed**; final /app/cases; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/cases-1024.png).
- 390x844: **runtime-observed**; final /app/cases; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/cases-390.png).

Chưa xác minh mới / source-only: create/mutate; attachments. Không coi thiếu coverage là lỗi đã tái hiện.

## settings

[src/app/app/settings/page.tsx](<D:/VAB AI/src/app/app/settings/page.tsx:1>) — /app/settings

Trang tài khoản hiện đúng dữ liệu synthetic; không submit logout. Fallback Hội sở chính chỉ được xem là source-only nếu không xuất hiện trên tài khoản này.

- 1440x900: **runtime-observed**; final /app/settings; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/settings-1440.png).
- 1024x768: **runtime-observed**; final /app/settings; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/settings-1024.png).
- 390x844: **runtime-observed**; final /app/settings; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/settings-390.png).

Chưa xác minh mới / source-only: logout. Không coi thiếu coverage là lỗi đã tái hiện.

## forbidden

[src/components/states.tsx](<D:/VAB AI/src/components/states.tsx:1>) — /app/forbidden

Tiêu đề và mô tả từ chối được render; không có CTA trong vùng nội dung theo source. Chưa xem đây là lỗi bảo mật hoặc tự thêm chức năng.

- 1440x900: **runtime-observed**; final /app/forbidden; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/forbidden-1440.png).
- 1024x768: **runtime-observed**; final /app/forbidden; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/forbidden-1024.png).
- 390x844: **runtime-observed**; final /app/forbidden; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/forbidden-390.png).

Chưa xác minh mới / source-only: alternative user role denial API. Không coi thiếu coverage là lỗi đã tái hiện.

## admin-overview

[src/app/app/admin/page.tsx](<D:/VAB AI/src/app/app/admin/page.tsx:1>) — /app/admin

Dashboard read-only render; không click embed/process nên không kiểm AI/embeddings.

- 1440x900: **runtime-observed**; final /app/admin; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-overview-1440.png).
- 1024x768: **runtime-observed**; final /app/admin; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-overview-1024.png).
- 390x844: **runtime-observed**; final /app/admin; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-overview-390.png).

Chưa xác minh mới / source-only: embedding actions. Không coi thiếu coverage là lỗi đã tái hiện.

## admin-organization

[src/components/admin/org-tree-view.tsx](<D:/VAB AI/src/components/admin/org-tree-view.tsx:1>) — /app/admin/organization

Enum provenance nhìn thấy trong UI; chưa chỉnh cây, không mở rộng tính năng tổ chức.

- 1440x900: **runtime-observed**; final /app/admin/organization; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-organization-1440.png).
- 1024x768: **runtime-observed**; final /app/admin/organization; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-organization-1024.png).
- 390x844: **runtime-observed**; final /app/admin/organization; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-organization-390.png).

Chưa xác minh mới / source-only: all collapsed/expanded states. Không coi thiếu coverage là lỗi đã tái hiện.

## admin-users

[src/components/admin/users-admin-view.tsx](<D:/VAB AI/src/components/admin/users-admin-view.tsx:1>) — /app/admin/users

List render; mở dialog1 user có sẵn không lưu. Escape không đóng, role dialog absent; closeX và4 selects thiếu AXname. Không cập nhật quyền/user.

- 1440x900: **runtime-observed**; final /app/admin/users; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-users-1440.png).
- 1024x768: **runtime-observed**; final /app/admin/users; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-users-1024.png).
- 390x844: **runtime-observed**; final /app/admin/users; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-users-390.png).

Chưa xác minh mới / source-only: save/error state; full focus cycle. Không coi thiếu coverage là lỗi đã tái hiện.

## admin-policies

[src/components/admin/document-policies-view.tsx](<D:/VAB AI/src/components/admin/document-policies-view.tsx:1>) — /app/admin/policies

List policy render và có chữ nhạt computed contrast thấp. Không lưu policy, không đổi engine/ABAC.

- 1440x900: **runtime-observed**; final /app/admin/policies; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-policies-1440.png).
- 1024x768: **runtime-observed**; final /app/admin/policies; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-policies-1024.png).
- 390x844: **runtime-observed**; final /app/admin/policies; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-policies-390.png).

Chưa xác minh mới / source-only: edit/error state. Không coi thiếu coverage là lỗi đã tái hiện.

## admin-restricted

[src/components/admin/restricted-groups-view.tsx](<D:/VAB AI/src/components/admin/restricted-groups-view.tsx:1>) — /app/admin/restricted-groups

List render; không thay nhóm hoặc thành viên. Mẫu thiếu dữ liệu/lỗi chưa fault-inject.

- 1440x900: **runtime-observed**; final /app/admin/restricted-groups; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-restricted-1440.png).
- 1024x768: **runtime-observed**; final /app/admin/restricted-groups; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-restricted-1024.png).
- 390x844: **runtime-observed**; final /app/admin/restricted-groups; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-restricted-390.png).

Chưa xác minh mới / source-only: edit/error state. Không coi thiếu coverage là lỗi đã tái hiện.

## admin-simulator

[src/components/admin/permission-simulator-view.tsx](<D:/VAB AI/src/components/admin/permission-simulator-view.tsx:1>) — /app/admin/simulator

Form read-only có2 combobox AXname rỗng. Không submit simulation nên kết quả10step/denial/error vẫn source-only.

- 1440x900: **runtime-observed**; final /app/admin/simulator; doc horizontal overflow=false; visible unnamed AX controls=2; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-simulator-1440.png).
- 1024x768: **runtime-observed**; final /app/admin/simulator; doc horizontal overflow=false; visible unnamed AX controls=2; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-simulator-1024.png).
- 390x844: **runtime-observed**; final /app/admin/simulator; doc horizontal overflow=false; visible unnamed AX controls=2; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-simulator-390.png).

Chưa xác minh mới / source-only: simulate result/error. Không coi thiếu coverage là lỗi đã tái hiện.

## admin-delegations

[src/components/admin/delegations-view.tsx](<D:/VAB AI/src/components/admin/delegations-view.tsx:1>) — /app/admin/delegations

Dashboard/filter render; input search thiếu AXname khi nhìn thấy; trạng thái lifecycle mới chưa kiểm, không tạo/duyệt/thu hồi.

- 1440x900: **runtime-observed**; final /app/admin/delegations; doc horizontal overflow=false; visible unnamed AX controls=1; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-delegations-1440.png).
- 1024x768: **runtime-observed**; final /app/admin/delegations; doc horizontal overflow=false; visible unnamed AX controls=1; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-delegations-1024.png).
- 390x844: **runtime-observed**; final /app/admin/delegations; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/admin-delegations-390.png).

Chưa xác minh mới / source-only: create/approval/revoke/expiry workflow. Không coi thiếu coverage là lỗi đã tái hiện.

## audit

[src/app/app/audit/page.tsx](<D:/VAB AI/src/app/app/audit/page.tsx:1>) — /app/audit

Placeholder read-only render; không có truy vấn/export audit thật. Đây là coverage thiếu có chủ đích, không đánh dấu tính năng audit hoàn thành.

- 1440x900: **runtime-observed**; final /app/audit; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/audit-1440.png).
- 1024x768: **runtime-observed**; final /app/audit; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/audit-1024.png).
- 390x844: **runtime-observed**; final /app/audit; doc horizontal overflow=false; visible unnamed AX controls=0; [ảnh](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/audit-390.png).

Chưa xác minh mới / source-only: live explorer/export. Không coi thiếu coverage là lỗi đã tái hiện.

## shell / skip-link

[app-shell.tsx:24](<D:/VAB AI/src/components/app-shell.tsx:24>) — Tab đầu hiện skip-link trong45/45 mẫu workspace; Tab tiếp sau Enter ở main trong39/45 mẫu (màn không có điều khiển trong main cần hiểu riêng). Không thêm skip-link mới; không kết luận thất bại từ activeElement=BODY đơn lẻ. Menu mobile mở/đóng bằng Escape được quan sát; [ảnh menu](evidence/phase7-package01-2026-10-30T15-03-45-382Z/screenshots/shell-menu-390.png). Chưa kiểm toàn bộ Tab-order, screen reader hoặc mọi kiểu thiết bị.

## Lưu ý độ phủ

- Không thấy document-level horizontal overflow trong48 mẫu. Inner table overflow/scrolling không tự động là lỗi; chưa pan mọi bảng tới cột cuối, nên không chứng nhận mọi điều khiển mobile đã dễ dùng.
- Contrast checker chỉ đánh giá text-node nhìn thấy và background phẳng có thể suy ra; loại trường hợp gradient/opacity/alpha không chắc. Mẫu lowContrast là tín hiệu cần phân loại, không phải điểm WCAG toàn trang; disabled/decorative exceptions cần xem riêng.
- AXname lấy từ Chrome Accessibility tree, không dựa vào đếmaria-* trong source.
- Mô phỏng history503 ở browser không làm DB/server lỗi; ảnh được gắn nhãn riêng. Không có chỉnh sửa source hoặc ảnh baseline.
