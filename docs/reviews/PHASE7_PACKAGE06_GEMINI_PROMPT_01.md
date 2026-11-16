# Prompt Gemini — Gói 6, lượt 1: Kiểm chứng tổng hợp UI/No-DB và kịch bản demo

Tiếp tục dự án tại `D:\VAB AI`, dùng checkout hiện tại, giữ nguyên dirty tree, không tạo worktree. Bắt đầu lượt kiểm chứng tiếp theo của Gói 6 trong phạm vi dưới đây. Thực hiện kiểm kê, chạy kiểm chứng và xuất artifacts trong lượt này; không chỉ lập kế hoạch rồi chờ.

## 1. Đọc và kế thừa checkpoint

Đọc:

- AGENTS.md và guide Next đang cài liên quan đến công việc harness/fixtures.
- `docs/reviews/PHASE7_UI_HANDOFF_COMPACT_2026-11-10.md`.
- `docs/reviews/PHASE7_PACKAGE05_CODEX_VERDICT_04.md`.
- `docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_CODEX_VERDICT_08.md`.
- Phần Gói 6 của `docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV03.md`.
- Inventory/manifest và harness hiện có cần thiết để thực hiện đúng phạm vi.

Gói 5 PASS UI/No-DB; P5-01/P5-02/P5-03 CLOSED. Visual Fix07, R07-01/R07-02 và F06 giữ CLOSED. Không tạo vòng sửa tiếp cho các finding này hoặc quay lại realignment. Kế hoạch cũ không ghi đè quyết định thiết kế/giới hạn cập nhật trong handoff và verdict.

## 2. Công việc được giao

### A. Hợp nhất phạm vi kiểm chứng từ source hiện tại

Kiểm kê route, nhóm màn hình và các trạng thái quan trọng đã triển khai. Đối chiếu con số17nhóm trong kế hoạch với inventory thực; ghi rõ mapping, phần có/chưa có coverage, không tạo nhóm giả để đủ số.

Bao gồm các bề mặt hiện có: login, AppShell/chat, account/settings, SourceViewer, History, Knowledge, Cases, Documents, forbidden và overview/sáu admin subpages. Kiểm các trạng thái có ý nghĩa với từng nhóm: loading/empty/error/unavailable, nội dung sẵn sàng, drawer/dialog liên quan. Không lấy mọi tổ hợp trạng thái làm một ma trận khổng lồ nếu không có rủi ro hoặc thay đổi tương ứng.

Giữ riêng kết quả source review, JSDOM interactions và browser measurements. Mapping phải cho biết assertion nào bảo vệ hành vi nào; không cộng trùng các suite cũ thành coverage mới.

### B. Chạy kiểm chứng tổng hợp UI/No-DB

Tận dụng và mở rộng harness đã có; ưu tiên reuse core/lifecycle/collectors đã được nghiệm thu, không viết lại một framework mới.

- Render full AppShell và shared AdminFrame thật ở các màn tương ứng. Fixtures dùng client components/source hiện tại, CSS được build/compile từ source hiện tại, font/assets cục bộ. Không thay UI thật bằng HTML viết tay chỉ để chụp hoặc đo.
- Ma trận viewport chính:1440×900,1024×768,390×844; light/dark cho những bề mặt có thay đổi theo theme. Kiểm320×568 tập trung ở chat composer và vùng admin/dialog có rủi ro màn hẹp.
- Kiểm document overflow thực, cuộn nội bộ của bảng, composer/send còn sử dụng được, drawer fit và vị trí nội dung quan trọng. Không dùng root overflow0 thay cho mọi tiêu chí fit.
- Kiểm accessible names, focus entry/trap/restore và Escape/nested Escape ở các flow liên quan; giữ motion/cancellation/reduced-motion contracts. Reuse probe đã đạt khi phù hợp, chỉ chạy bổ sung để lấp khoảng trống hoặc xác minh tích hợp mới.
- Dùng các kiểm chứng đã có cho theme/motion để chọn smoke đại diện cần thiết; không tự mở lại engine theme/chuyển cảnh hoặc thay timeout/retry để làm xanh.
- Thu pageerror/console errors trước khi page chạy; lỗi assertion, missing selector/measurement, runtime, lifecycle, isolation hoặc teardown phải phản ánh đúng trong aggregate và actual exit. Manifest phải có exact identities/counts, không gọi partial/skipped là PASS.
- Mỗi run dùng thư mục output mới, có stdout/stderr, actual exits, source/script/fixture/CSS bindings và ownership/cleanup. Không dừng process không owned hoặc ghi output vào thư mục author/reviewer cũ.

Chụp ảnh actual hiện tại và ghi chỉ mục theo màn/viewport/theme/state. Đây là ảnh ứng viên cho review, không tự cập nhật/chấp nhận visual baseline lịch sử. Chỉ dùng reference prototype khi có ý nghĩa; giữ các ngoại lệ đã chốt như không tagline/mũi tên thừa và font Be Vietnam Pro chỉ ở chat reading/composer.

Không sửa sản phẩm trong lượt QA này. Nếu phát hiện lỗi mới, giữ rawFAIL, ghi finding cụ thể kèm source/reproduction/expected/actual/ảnh; tiếp tục phần độc lập còn làm được và bàn giao cho Codex. Không tự nới assertion, xóa capability hoặc mở một vòng redesign.

### C. Soạn kịch bản demo trung thực

Tạo bản thảo demo cho hai hành trình:

1. Nhân viên: login/chuyển cảnh → hỏi quy trình → câu trả lời/citation → SourceViewer → Cases/History liên quan → logout.
2. Quản trị: overview → tổ chức/người dùng/chính sách → mô phỏng quyền → ủy quyền theo đúng capability hiện có.

Đọc manifest/capabilities và dữ liệu synthetic hiện hữu để chọn câu hỏi, tài liệu, expected results. Mỗi bước nêu điều kiện, thao tác, kết quả mong đợi, evidence đã có và fallback khi dữ liệu chưa sẵn sàng. Không hứa queue/statistics/approval hoặc kết quả AI nếu source/data không hỗ trợ. Không ép trace simulator thành số bước cố định.

Phân biệt “đã diễn tập bằng fixture No-DB”, “chỉ soạn kịch bản” và “cần authenticated integration về sau”. Không chạy login/revoke/approval/upload thật hoặc live AI để chứng minh bản thảo này.

## 3. Ranh giới Gói 6 lượt này

Chỉ UI/No-DB + harness/evidence + demo draft. Những mục trong kế hoạch cũ đòi R08/DB/authenticated flows phải ghi NOT RUN/ngoài phạm vi lượt này, không tự thực hiện hoặc kết luận đạt toàn bộ Gói 6.

Không đọc env/credential thật, kết nối DB5432/15432/cloud, seed/migrate, npm test rộng, paidAPI, dependency/system install, subagent, commit/push/reset/clean/stash hoặc đổi nhánh. Dùng isolated appRoot/env allowlist và synthetic boundaries đã khai báo. Không nới auth/permission guards trong production; mọi adapter/mock kiểm thử chỉ ở môi trường cách ly.

Không sửa CURRENT_STATE, EXECUTION_BACKLOG, Gate, prototype, source sản phẩm hoặc baseline đã duyệt. Không mở backend/deployment hoặc tự đóng các task canonical/Gate. Không coi số test PASS là thay thế nghiệm thu hình thức của người dùng.

## 4. Bàn giao

Tạo các artifact mới; nếu tên đã tồn tại thì dùng revision/số tiếp theo, không ghi đè:

- `docs/reviews/PHASE7_PACKAGE06_GEMINI_VERIFICATION_REPORT_01.md`.
- `docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_01.md`.
- Work/evidence riêng cho lượt này, gồm coverage manifest, raw results, screenshot index, source binding và preservation audit.

Report nêu scope thực chạy, coverage mapping, lệnh/actual exits, findings mới nếu có, các hạn chế/chưa kiểm và đường dẫn tái lập. Chứng minh source sản phẩm/các hồ sơ cũ nguyên bytes trước/sau. Không tuyên bố Codex đã nghiệm thu, authenticated integration đạt hoặc toàn bộ Phase7/Gói6/Gate đã đóng.

Hoàn thành đúng lượt kiểm chứng này rồi bàn giao Codex review; không tự chuyển sang DB/R08/backend hoặc giai đoạn khác.
