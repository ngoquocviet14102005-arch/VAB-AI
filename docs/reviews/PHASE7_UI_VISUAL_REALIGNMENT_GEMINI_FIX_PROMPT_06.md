# Gemini — Fix06: Giữ layout mới, sửa kết quả mô phỏng và modal interaction

Task `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX06`, workspace `D:\VAB AI`.

Đọc Verdict06. **Fix05 đã thực sự đổi9layout theo prototype; Codex xác nhận các finding lớn cũ đã được sửa.** Không redesign9màn, không lặp vòng token hóa/22ảnh cũ. Phạm vi lượt này hẹp: R06-01…R06-05.

## 1. Trình bày đúng kết quả engine — R06-01

`PermissionSimulatorView` hiện tự tạo4bước và đánh PASS khi reasonCodes không chứa một substring. Cách này làm DENY thiếu nhóm lại ghi “Tài liệu không yêu cầu nhóm giới hạn”, INTERNAL<RESTRICTED vẫn đánh đáp ứng. Contract đã có `SimulationResult.steps` thật.

- Dùng steps/outcome/name/description/reasonCode của response làm nguồn sự thật; giữ quyết định engine và trace thực. Không biến absence/short-circuit/SKIP thành PASS.
- Nếu giữ4nhóm summary cho thiết kế, phải map từ trace thật, trạng thái chưa đánh giá/không áp dụng phải rõ; giữ full trace/detail khi cần. Không giả định mọi engine/v1/v2/delegation/explicit deny đều có đúng4bước đã chạy.
- Không suy ra “không yêu cầu nhóm” chỉ từ userSummary.restrictedGroups rỗng; membership của người dùng không phải requirements của tài liệu. Thiếu dữ liệu requirements thì không khẳng định không có.
- Giữ API/authorization engine/guards/policies nguyên contract, không sửa kết quả backend để khớp UI. Đây là sửa renderer, không mở nghiệp vụ mới.

## 2. Gắn verdict vào đúng snapshot/request — R06-02

Sau ALLOW của A, đổi select sang B hiện header ALLOW của B dù chưa gọi API lại. Sửa để:

- Header, user/document details và trace cùng thuộc snapshot được evaluate, không dùng selectedUser hiện tại để đặt tên response cũ.
- Khi đổi input, clear/invalidate kết quả hoặc ghi stale rõ ràng, không trình bày như verdict mới.
- Response của request A về muộn sau khi đã chọn B không được xuất hiện như kết quả của B. Dùng request identity/snapshot/abort phù hợp; xử lý lỗi và pending nhất quán.
- Kiểm cả đổi user lẫn document, success/deny/error và request chậm. Không cần đổi API hoặc disable mọi chức năng để né test.

## 3. Hoàn thiện drawer Cases và kiểm các modal mới — R06-03

Detail drawer có aria-modal nhưng không nhận focus và Escape không đóng. Hoàn thiện focus entry, Tab/Shift+Tab containment, Escape, close/backdrop và restore focus về opener đúng. Giữ URL/case selection cleanup và các file/messages/citations/status actions hiện hữu.

SourceViewer mở trên detail phải là lớp modal trên cùng: Escape đầu đóng source, focus về citation; Escape sau mới đóng detail. Không để keyboard thao tác các controls phía sau backdrop hoặc một key đóng mọi lớp. Áp dụng pattern đã dùng tốt ở Settings/Source khi phù hợp.

Audit tương tự drawer user/policy/group/delegation mới. Không mở lại backend/auth; chỉ sửa interaction cần thiết và giữ fields/submit/action contracts.

## 4. Điều chỉnh nhỏ presentation — R06-04/R06-05

- Giữ pinned composer đúng320×568/short-height và khi cần trong thread; empty desktop cần welcome/cards/composer nằm cùng cụm cân giữa như bản chốt, tránh khoảng trắng lớn từ tasks tới composer ở đáy. Không render hai form sống hoặc tạo duplicate event handlers. Kiểm desktop/mobile/resize và keyboard viewport có ý nghĩa.
- Bỏ copy demo khỏi production: Knowledge “tài liệu mẫu”, History “phiên xem giao diện”, Simulator “chính sách mẫu”. Dùng câu trung tính cho dữ liệu thật. Fixture synthetic vẫn ghi rõ trong report, không cần trộn disclaimer vào UI thật.
- Org detail: phân biệt chưa được cấp dữ liệu nhân sự với không có nhân sự; dùng parent tree lookup để hiện tên cấp trên, unknown trung thực khi thiếu. Không thêm DB query/backend cho mockup nếu chưa có contract.
- Giữ Be Vietnam Pro16px/400/1.6 đúng vùng reading/composer, login432, các drawer widths và quyết định bỏ tagline/mũi tên trang trí. Không tinh chỉnh lại toàn app vì những lỗi hẹp này.

## 5. Kiểm chứng tập trung

Đọc AGENTS.md và guide Next cài trong node_modules liên quan trước code. Có thể đọc/copy `interaction-probe.mjs` reviewer sang thư mục Fix06 mới; **không chạy helper trong thư mục reviewer vì sẽ ghi đè raw cũ**.

Tạo regression có ý nghĩa với boundary synthetic No-DB:

- Group-required DENY + user không nhóm: không được giải thích không có requirement.
- Trace dừng tại nhóm trước clearance, evaluatedClearance INTERNAL<RESTRICTED: không được tự đánh clearance PASS vì thiếu reasonCode CLEARANCE. SKIP/not evaluated và explicit deny/legacy trace không thành các bước đạt giả.
- ALLOW cho A rồi đổi B/document chưa submit: không gắn ALLOW của A cho B. Delay response A, đổi input trước khi trả về để bắt race.
- Mở Case detail: focus đi vào, Escape đóng, restore đúng; Tab containment và nested SourceViewer ưu tiên lớp trên. Check source/file/status actions bằng mocks đúng contract khi phần đó bị tác động.
- Empty desktop và320×568 composer đúng vị trí, một form, send accessible. Không chỉ đo document.scrollWidth.

JSDOM có thể kiểm state/keyboard phần phù hợp; browser smoke No-DB xác nhận focus/layout/stacking thực. Không cần lặp toàn22case nhiều lần nếu source không tác động. Typecheck/lint/regression đúng phần thay đổi; giữ raw logs, không sửa tests/timeouts/retry/core/golden/baselines để xanh.

F06 của pipeline kỹ thuật vẫn CLOSED, không nhầm với tên task visual Fix06. Không sửa lifecycle core. Không gọi22/22static screenshots là bằng chứng interactions đã qua.

## 6. Bàn giao Report07

Tạo mới, nếu tồn tại dùng suffix:

- `docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_REPORT_07.md`.
- `work/phase7/ui-visual-realignment-fix06/`.
- `docs/reviews/evidence/phase7-ui-visual-realignment-fix06/`.

Trả lời từng R06finding bằng source changes, regression observations và ảnh/state liên quan. Ghi rõ tests đã chạy và giới hạn, giữ source/reference binding và teardown audit theo pipeline có sẵn. Giữ các report/raw cũ; không tự gọi đã được người dùng nghiệm thu.

No-DB: isolated appRoot/env allowlist; không credential/env thật, DB5432/15432/cloud/seed/migrate, npm test rộng tự nạp.env, dependency/system install, subagent, commit/push/reset/clean/stash hoặc dừng process không owned. Không đổi CURRENT_STATE/backlog/Gate hoặc mở nghiệp vụ Gói5–6.

**Giữ layout mới đã làm được; sửa các lỗi chức năng cụ thể rồi bàn giao để review, không mở thêm một vòng redesign toàn bộ.**
