# Phase 7 — Cấp phép triển khai riêng Gói 2A

Ngày quyết định theo phiên làm việc: 30/10/2026.

## Căn cứ cấp phép

Chat Codex hiện tại: `01a1871d-b0e4-73e3-8038-056f9c9b14d6`.

Sau khi Codex chấp nhận REV03 ở mức kế hoạch và hỏi: **“Bạn cho phép Anti triển khai riêng Gói 2A nhé? Quyền trước đó mới bao gồm khảo sát Gói 1 và chỉnh kế hoạch.”**, người dùng trả lời **“ok”**.

Đây là quyền triển khai Gói 2A cho Antigravity, không chỉ quyền viết thêm kế hoạch. Không cần hỏi lại quyền thực hiện các thao tác thuộc phạm vi này.

## Tài liệu áp dụng

- `PHASE7_BATCH06_PLAN_DRAFT_REV03.md`, SHA256 toàn bộ: `249E1D1D5200371CFB1FAB9473D19B19A22231E7DFDF26CDB923E399994A7A61`.
- `PHASE7_BATCH06_PLAN_CODEX_REVIEW_04.md`, SHA256 toàn bộ: `491AEDB1539AB56CDB20F3ABE78B1930245747BB842093D4E5CAD69E316098F9`.
- `PHASE7_UI_DESIGN_ALIGNMENT_01.md`, bản mẫu thiết kế được dẫn trong đó và `PHASE7_VERIFICATION_PROFILE_SPEC_DRAFT_01.md`.

Diễn giải phạm vi và điều kiện thực thi trong Review 04 áp dụng cùng REV03. Các trạng thái Phase 7 cũ trong hồ sơ Gate là ghi chép lịch sử; quyết định này chỉ mở Gói 2A, không tự cập nhật các hồ sơ đó.

## Phạm vi được phép

1. Design tokens và nền tảng ba chế độ theme sáng/tối/hệ thống.
2. ThemeProvider, root layout và script trước paint tương thích nonce/CSP hiện có; persistence/fallback theo Review 04.
3. Component logo VietABank SVG mask và icon A/V-Line từ bộ thiết kế đã chốt.
4. Minimal verification harness Phase 7, fixtures/tests cần thiết và kiểm chứng có mục tiêu cho các thay đổi trên. Mỗi lượt có output mới, `gateEligible=false`; lỗi lifecycle/cleanup/async phải làm lượt FAIL.
5. Runtime local cô lập được phép trong phạm vi kiểm chứng 2A. Ưu tiên no-DB thật cho kiểm tra theme/brand; nếu cần auth hoặc DB, chỉ synthetic `127.0.0.1:15432/vab_phase6_test` sau verifyIsolation và kiểm marker, không init/reset/reseed. Không truy cập PostgreSQL 5432, cloud hoặc credentials thật; không đọc `.env` để cấu hình test.
6. Tạo báo cáo, evidence và hash mới; bàn giao cho Codex review code và runtime.

Được chỉnh component/style liên quan trực tiếp tới việc tích hợp nền tảng này mà không đổi bố cục. Nếu cần file ngoài danh sách dự kiến của REV03, giải thích liên hệ và ghi diff rõ; không dùng điều này để mở rộng sang gói khác. Fixture kiểm thử không trở thành route debug hoặc toolbar công khai trong sản phẩm.

## Ranh giới giữ nguyên

- Chưa mở Gói 2B hoặc Gói 3–6. Chưa sửa history states/retry/nhãn, bố cục login, app shell, chat hoặc admin; không coi finding của các gói đó đã đóng.
- Không đổi logic auth/session/returnTo/authorization/API hoặc nới CSP/guard. Không thay UI bằng toolbar/auth/data giả của prototype.
- Không sửa runner/module ownership R08, evidence cũ, canonical specs hoặc baseline ảnh cũ trong gói này. Không chạy full E2E chỉ để gom PASS; kiểm chứng phù hợp phạm vi.
- Không cài dependency/phần mềm; không đổi pagefile/registry; không commit/push/reset/clean/stash; không spawn subagents.
- Giữ nguyên Gate docs, CURRENT_STATE, EXECUTION_BACKLOG và sáu frozen files: `docs/architecture/phase-5-enterprise-authorization.md`, `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md`, `docs/roadmap/phase-5-plan.md`, `drizzle/meta/_journal.json`, `drizzle/meta/0007_snapshot.json`, `src/modules/database/schema.ts`.
- Bảo toàn dirty tree và mọi công việc có sẵn; không ghi đè artifacts. Chỉ dừng tiến trình do lượt này sở hữu; không xóa dữ liệu baseline/peer. Đọc tài liệu Next cục bộ liên quan trước khi viết code.

## Điều kiện kết thúc

Hoàn tất triển khai 2A, kiểm chứng theo Review 04 và xuất báo cáo code/evidence mới. Đánh dấu rõ PASS/FAIL và phần chưa kiểm; dừng ở ranh giới 2A để Codex review. Gói 2A PASS không tự cấp quyền các gói tiếp theo; không tự đóng Gate hoặc tuyên bố production readiness.
