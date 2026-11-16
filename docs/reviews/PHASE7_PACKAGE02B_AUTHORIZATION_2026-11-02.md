# Phase 7 — Cấp phép triển khai riêng Gói 2B

Ngày: **02/11/2026**, Asia/Saigon.

## Căn cứ cấp phép

Trong chat Codex hiện tại, sau khi Gói 2A được chấp nhận có giới hạn tại `PHASE7_PACKAGE02A_CODEX_VERDICT_16.md`, Codex đề xuất phạm vi Gói 2B: tách loading/empty/error của lịch sử, xử lý 503/mất mạng và Thử lại, bổ sung nhãn tìm kiếm, dùng theme tokens, kiểm chứng có mục tiêu và giữ nền tảng 2A. Codex hỏi: **“Bạn cho phép triển khai riêng Gói 2B theo phạm vi trên nhé? Sau đó tôi sẽ viết prompt giao Claude.”** Người dùng trả lời **“ok”**.

Đây là quyền **triển khai riêng Gói 2B và kiểm chứng liên quan cho Claude**, không chỉ lập kế hoạch. Không hỏi lại quyền cho các thao tác cần thiết trong phạm vi này. Codex chuẩn bị bàn giao và sẽ review độc lập; chưa trực tiếp sửa app trong lượt cấp phép này.

## Tài liệu áp dụng

- `PHASE7_BATCH06_PLAN_DRAFT_REV03.md`, phần Gói 2B; áp dụng các diễn giải giới hạn tại `PHASE7_BATCH06_PLAN_CODEX_REVIEW_04.md`.
- `PHASE7_UI_DESIGN_ALIGNMENT_01.md`: giữ hướng VietABank, theme và icon đã chốt; chưa tích hợp lại bố cục.
- `PHASE7_VERIFICATION_PROFILE_SPEC_DRAFT_01.md` và các primitive lifecycle/ownership/isolation đã kiểm trong 2A.
- `PHASE7_PACKAGE02A_CODEX_VERDICT_16.md`: chấp nhận 2A có giới hạn, giữ raw timeout FAIL và giới hạn anti-flash; không diễn giải thành production/Gate PASS.

Tên gói trong đề xuất cũ `PHASE7_BATCH06_PACKAGE02_PROPOSAL_01.md` là lịch sử; dùng ranh giới Gói 2B của REV03 + Review 04 và quyết định này.

## Phạm vi được phép

1. `src/components/states.tsx`: bổ sung ErrorState có thông điệp tiếng Việt và retry an toàn; sử dụng tokens hiện có cho các trạng thái liên quan, giữ tương thích các consumer hiện tại.
2. `src/components/history-workspace.tsx`: xử lý GET danh sách hội thoại, phân biệt loading/list/empty/error; lỗi HTTP/network/payload không trở thành empty; retry là tải lại GET, không mutation và không mất lịch sử thật.
3. Gắn nhãn native có tên truy cập cho ô tìm kiếm; giữ tìm kiếm, mở hội thoại, nhóm ngày và hành vi hiện có. Chuyển màu chữ phụ/trạng thái và các bề mặt liên quan trực tiếp sang tokens hiện có để đọc được trong light/dark, không thiết kế lại bố cục.
4. Thêm unit tests phù hợp, gồm `src/components/history-workspace.test.tsx` hiện chưa có, và kiểm chứng browser có mục tiêu cho các hành vi trên. File bổ sung phải giải thích liên hệ trực tiếp với 2B.
5. Tạo profile/output/manifest/evidence riêng cho 2B; reuse lifecycle đã đạt. Fixture chỉ trong isolated app root kiểm thử, mount component thật, có thể intercept GET synthetic ở browser; không thêm route debug/public hoặc mock provider vào sản phẩm. No-DB ưu tiên; không bypass auth để mở trang thật.
6. Xuất report/evidence/SHA256 mới và dừng cho Codex review độc lập. `gateEligible=false`.

## Ranh giới bảo toàn

- Chưa mở Gói 3–6: không đổi bố cục login/chat/admin, app shell, avatar menu hoặc chuyển cảnh; không tự đóng các finding toàn cục/admin, T255/T256 hay Gate.
- Giữ nền tảng 2A và các sửa đã đạt. Không viết lại theme/brand, anti-flash solver/classifier, startup gate, worker ownership, cancellation, identity cleanup hoặc isolation để làm 2B PASS. Ưu tiên adapter/profile riêng cho 2B.
- Không sửa auth/session/returnTo/authorization/API/CSP/guard, schema/enum/DB, backend contract hoặc mở tính năng CRUD. Luồng DELETE hiện có không thuộc nhiệm vụ sửa lỗi GET và không được kích hoạt trên dữ liệu thật để thử retry.
- Không cài dependency/phần mềm, đổi pagefile/registry, commit/push/reset/clean/stash hoặc spawn subagents.
- Không sửa/ghi đè runner/module R08, source/probes/reports/evidence cũ, canonical specs hoặc baseline ảnh cũ. Bảo toàn dirty tree và các công việc có sẵn.
- Giữ Gate docs, `docs/CURRENT_STATE.md`, `docs/EXECUTION_BACKLOG.md` và sáu frozen files: `docs/architecture/phase-5-enterprise-authorization.md`, `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md`, `docs/roadmap/phase-5-plan.md`, `drizzle/meta/_journal.json`, `drizzle/meta/0007_snapshot.json`, `src/modules/database/schema.ts`.
- Không đọc `.env`/credentials thật hoặc truy cập DB5432/cloud; không init/reset/reseed. Nếu thực sự cần DB/auth, chỉ synthetic loopback 15432 sau verifyIsolation và marker theo SPEC, không tự mở rộng quyền dữ liệu. Chỉ dừng process có ownership đã kiểm.
- Đọc Next docs cục bộ liên quan trước khi viết code. Mỗi lượt output mới, giữ raw FAIL/nonzero; không tăng timeout/retry/skip/threshold để che lỗi. Không gọi lỗi hạ tầng là lỗi sản phẩm nếu chưa có căn cứ hoặc đổi lượt FAIL thành PASS.

## Điều kiện kết thúc

Các trạng thái list/empty/loading/error và retry có tests có ý nghĩa; tên truy cập tìm kiếm và màu trên browser được kiểm; teardown/isolation đạt trong lượt hoàn chỉnh; báo cáo nêu rõ phần chưa kiểm và ảnh/diff có chủ đích. Dừng sau bàn giao 2B. Quyền này không tự mở Gói 3 hoặc cập nhật Gate/backlog.
