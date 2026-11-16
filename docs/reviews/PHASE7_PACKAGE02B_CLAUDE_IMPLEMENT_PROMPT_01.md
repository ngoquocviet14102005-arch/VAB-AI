Nhiệm vụ: VAB-AI-P7-PACKAGE02B-CLAUDE-IMPL01
Workspace: D:\VAB AI

Triển khai ngay riêng Gói 2B. Người dùng đã cấp phép; không dừng ở lập kế hoạch hoặc hỏi lại quyền trong phạm vi đã cấp. Đọc authorization mới trước:
D:\VAB AI\docs\reviews\PHASE7_PACKAGE02B_AUTHORIZATION_2026-11-02.md

Đọc thêm AGENTS.md, phần Gói2B trong PHASE7_BATCH06_PLAN_DRAFT_REV03.md, PHASE7_BATCH06_PLAN_CODEX_REVIEW_04.md, PHASE7_UI_DESIGN_ALIGNMENT_01.md, PHASE7_VERIFICATION_PROFILE_SPEC_DRAFT_01.md và PHASE7_PACKAGE02A_CODEX_VERDICT_16.md. Đọc Next docs cục bộ liên quan trước khi viết code. Không dùng tên gói trong proposal cũ để mở rộng phạm vi.

1. Sửa đúng hành vi HistoryWorkspace
- Hiện tại GET /api/conversations dùng res.ok ? res.json() : [] và catch rỗng; HTTP lỗi/network đang bị biến thành empty. Thay bằng xử lý rõ loading/list/empty/error. Chỉ response thành công, dữ liệu hợp lệ và [] mới là “Chưa có lịch sử hội thoại”. Payload lỗi/non-JSON/không đúng hình dạng không được báo empty hoặc gây render crash.
- Thông báo lỗi tiếng Việt ngắn, không lộ response/backend/stack/credentials. ErrorState dùng chung có nút “Thử lại”; retry chỉ GET lại danh sách. Trong lúc tải, không để click retry tạo các request chồng nhau; bảo vệ unmount/response cũ ghi đè kết quả mới bằng cách phù hợp.
- Giữ query người dùng, cách nhóm ngày, mở hội thoại và hành vi hiện có. Không sửa API hoặc luồng DELETE để xử lý lỗi GET; không triển khai thêm CRUD. Không xóa/reset dữ liệu để kiểm empty/retry.
- Gắn nhãn native liên kết input qua id/htmlFor hoặc label lồng có text thực (có thể sr-only), tên “Tìm kiếm lịch sử hội thoại”. Placeholder không thay thế label. Không thêm ARIA dư hoặc mâu thuẫn; nút xóa tìm kiếm vẫn có tên truy cập và dùng bàn phím được.

2. Component states và màu trong phạm vi 2B
- Bổ sung ErrorState ở src/components/states.tsx, giữ tương thích EmptyState/LoadingState/PermissionDenied và các consumer hiện có. Reuse component khi phù hợp, không thay bố cục toàn ứng dụng.
- Dùng tokens THỰC TẾ đang có: --muted / --text-secondary, --ink, --surface, --line, --error, --error-bg, --error-line, --focus... Không giả định --color-muted của bản kế hoạch tồn tại. Chuyển màu chữ phụ và bề mặt liên quan trực tiếp của history/states để đọc được trên light/dark; không đổi hệ token toàn cục hoặc làm lại layout.
- Giữ hướng VietABank/A/V-Line và alignment đã chốt. 2B chưa bao gồm login căn giữa, chat/admin mới hoặc chuyển cảnh.

3. Kiểm chứng có mục tiêu ngay trong lượt triển khai
- Thêm src/components/history-workspace.test.tsx (hiện chưa tồn tại), và state tests nếu cần: GET200 list, GET200[], loading khi request pending, HTTP503, network reject, payload lỗi, retry thành công sau lỗi, retry tiếp tục lỗi, request cũ/unmount không làm sai state. Kiểm bằng hành vi thấy được, tránh tests chỉ soi implementation. Kiểm nhãn native/tên truy cập tìm kiếm và phân biệt empty thật với không có kết quả tìm kiếm.
- Dùng browser thật trên fixture cô lập mount HistoryWorkspace thật, intercept GET synthetic trong test; giữ auth/CSP/guards của sản phẩm. Không thêm route debug hoặc provider giả vào src sản phẩm. Kiểm 503/network -> ErrorState -> click Retry -> GET200 dữ liệu đúng, GET200[] empty thật, search label/keyboard và light/dark có mục tiêu ở desktop/mobile. Kiểm màu thực tế trên bề mặt thật, chỉ kết luận tương phản trong component đã quan sát.
- Reuse runHarness/owned browser worker/process primitives đã đạt ở 2A qua profile/adapter mới cho 2B; không fork lại cả lifecycle engine. Các checks 2B có expected identities/manifest riêng, từ chối missing/extra/duplicate, output mới, gateEligible=false. Không đưa 2B vào danh sách 8 tests cũ của 2A hoặc sửa kết quả 2A.
- Ưu tiên No-DB thật. Fixture trong isolated run root có nguồn/hash/manifest phản ánh đúng nội dung sau khi tạo. Chỉ GET synthetic, không truy cập credentials/.env thật, DB5432/cloud hoặc init/reset/reseed. Không bypass auth để mở route thật.
- Dùng dependency hiện có và config test nằm trong repo, envDir không đọc .env repository. Nếu reuse helpers.mjs, đặt đúng P7_LIFECYCLE_EVIDENCE_DIR tới output MỚI. Chạy browser checks tuần tự để giảm tải; deadline/actual-exit/ownership/isolation giữ nguyên.
- Chạy targeted units, browser 2B, ESLint liên quan và tsc --noEmit --incremental false. Không chạy lại full21fault/23aggregate/anti-flash nếu không đổi phần đó. Khi có FAIL, giữ nguyên raw output và chẩn đoán theo giả thuyết; không tăng timeout/retry hoặc chạy tới khi xanh. Các checks nền tảng không đổi kế thừa Review16 + hash, không cộng thành tests mới.

4. Bàn giao một kết quả đầy đủ để Codex review
- Xuất docs/reviews/PHASE7_PACKAGE02B_IMPLEMENTATION_REPORT_01.md và evidence riêng tại docs/reviews/evidence/phase7-package02b-impl01/ (nếu chưa tồn tại; collision thì chọn output mới và ghi rõ).
- Report: lỗi trước/sau, danh sách file/diff và ảnh thay đổi có chủ đích, expected test identities, commands/config/raw exit/duration, PASS/FAIL thực tế, teardown/isolation/process inventory, phần chưa kiểm. Giữ mọi lượt lỗi, không cộng retry thành case mới, self-check khác review độc lập.
- Kèm SHA256 đầy đủ report/source/evidence index và six frozen. Chụp inventory/hash trước/sau cho nền tảng 2A, source/probes/evidence cũ và các file bảo toàn; không tuyên bố toàn bộ lịch sử dirty tree đã được chứng nhận.
- Đừng gom các finding ngoài 2B vào lượt sửa này. Nêu ngoài phạm vi nếu gặp. Không tự đóng T255/T256, finding admin/contrast toàn cục, Gate hoặc production readiness.

Giữ mọi ranh giới trong authorization: không commit/push/reset/clean/stash, cài dependency/phần mềm, spawn subagents, đổi pagefile/registry; không sửa auth/session/returnTo/authorization/API/CSP/guard, R08/canonical/baseline/report/evidence/probes cũ, Gate/CURRENT_STATE/EXECUTION_BACKLOG/six frozen. Bảo toàn dirty tree. Chỉ dừng process đã chứng minh ownership. Không mở Gói3–6. Hoàn tất triển khai + tự kiểm + report rồi dừng cho Codex review độc lập.
