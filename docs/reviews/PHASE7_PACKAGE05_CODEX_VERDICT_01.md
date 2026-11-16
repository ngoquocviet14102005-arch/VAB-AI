# Codex Verdict01 — Gói 5 / Gemini Report01

10/11/2026, Asia/Saigon. Workspace `D:\VAB AI`.

**CHƯA PASS toàn bộ Gói 5.** Ghi nhận các bổ sung nhãn, tên dialog, CTA forbidden và thuật ngữ; còn ba finding P2 dưới đây. Không mở lại visual Fix07, R07-01/R07-02 hoặc F06. Không mở Gói 6/DB/backend/Gate.

Reviewer không sửa sản phẩm. Đã đối chiếu diff với checkpoint Fix07, replay suite tác giả trong thư mục mới, thêm probe độc lập trên client components thật, chạy lại ma trận Fix07 và static checks. Không chạy server/browser/DB, không nạp env thật.

## P5-01 — P2 / OPEN: Documents chưa hoàn chỉnh vòng đời modal và modal lồng nhau

Vị trí: `src/components/documents/documents-workspace.tsx:691`, `:747`, `:806`; luồng lồng nhau tại `:387`, `:403`, `:920`.

Report nói các drawer/dialog đã có focus entry/trap/restore; điều đó không đúng với `Modal` và `DetailDrawer` của Documents. Hai effect chỉ lắng nghe Escape trên window, không chuyển focus vào, không giữ Tab/Shift+Tab, không trả focus về trigger. Gắn thêm `role="dialog"`/`aria-modal="true"` không bổ sung các hành vi này.

Probe reviewer render **DocumentsWorkspace thật**, PageHeader/badges thật, chỉ synthetic GET `/api/documents/review-doc`:

- Mở intake: focus vẫn ở nút “Tải tài liệu lên” ngoài modal.
- Mở detail: focus vẫn ở card/nút tài liệu bên ngoài drawer.
- Cả hai không chặn Tab/Shift+Tab tại biên; khi focus nút đóng rồi Escape, focus về BODY thay vì trigger.
- Detail → tab Phiên bản → Phiên bản mới tạo hai dialog. Một Escape gọi cả hai window listeners, đóng cả intake lẫn detail; không trả focus về “Phiên bản mới”.

Focus/Escape không đầy đủ là phần thiếu của Gói 5 được report tuyên bố hoàn tất; không quy các hành vi cũ này thành hồi quy mới do thuộc tính ARIA. Cần hoàn thiện cả standalone và nested: focus entry, trap hai chiều, restore; Escape chỉ đóng lớp trên cùng. Sau Escape1 còn detail và focus về trigger bên trong; Escape2 đóng detail và trả focus về card. Xử lý cả loading → loaded, nút đóng/hủy và cleanup/unmount phù hợp; không bỏ semantics để né yêu cầu.

## P5-02 — P2 / OPEN: Nhãn phân loại tài liệu RESTRICTED không nhất quán

Vị trí: `src/components/knowledge-workspace.tsx:49`.

Từ điển mới dịch `SecurityClassification.RESTRICTED` thành “Tuyệt mật”. Cùng phân loại tài liệu đó, shared `ClassificationBadge` (`src/components/badges.tsx:23`) và Documents upload/metadata (`documents-workspace.tsx:594`, `:1101`) dùng “Hạn chế”. Reviewer render Knowledge filter và shared badge: cùng enum nhưng lần lượt hiện “Tuyệt mật” và “Hạn chế”.

Giữ nhãn phân loại tài liệu hiện hữu “Hạn chế” cho filter Knowledge, bảo toàn option value `RESTRICTED` và payload API. Không dùng việc clearance của nhân sự/admin có nhãn “Tuyệt mật” để suy rằng phân loại tài liệu phải đổi theo; không mở rộng thành sửa hàng loạt taxonomy hoặc enum backend. Thêm kiểm chứng nhãn filter thống nhất với phân loại tài liệu hiện có.

## P5-03 — P2 / OPEN: Bằng chứng đóng contrast/responsive còn thiếu

Vị trí: `work/phase7/package05-gemini-impl01/verify-package05.mjs:678`, `:700`; Report01 §2, §4–6.

Replay suite tác giả đúng **10/10 PASS / actual exit0**, nhưng phạm vi assertion nhỏ hơn mô tả:

- T09 chỉ `source.includes(...)` đối với Documents; không render Documents, không kiểm focus/trap/restore/nested Escape. Không đưa Documents vào `sourceHashes`.
- T10 chỉ kiểm chuỗi khai báo CSS. Không đo computed foreground/background hay contrast, không kiểm wrapper JSX thực, không đo document overflow tại 320/390px; kiểm không có `#98A2B3` chỉ áp dụng globals.css, không phải toàn src.
- T02 đổi selection từ trạng thái chưa có kết quả; tự nó không chứng minh stale verdict được xóa. Hành vi này đã được ma trận Fix07 riêng của reviewer xác minh đạt.
- Các form admin trước lượt này đã dùng `<label>` bọc điều khiển; nhiều dialog đã có `aria-label`. Bổ sung explicit binding/heading reference hợp lệ, nhưng không thể gọi toàn bộ là “trước đó empty accessible name” chỉ vì thiếu htmlFor/id/aria-labelledby.

Cần bổ sung kiểm chứng tập trung bằng harness/browser fixture No-DB đã có cho layout bị ảnh hưởng bởi nhãn/copy mới, đặc biệt OrgTree banner/badges, vùng bảng admin và dialog liên quan: viewport 320/390px, document overflow thực, scroll nội bộ; lấy computed colors và tính contrast trên nền thực ở light/dark. Không yêu cầu full Gói 6, authenticated integration, R08 hoặc cập nhật visual baseline. Nếu không thể đo, ghi NOT MEASURED và giới hạn nghiệm thu; không suy PASS hành vi từ source substring hoặc dời kiểm chứng tối thiểu của Gói 5 sang Gói 6.

Thay T09 bằng interaction assertions thật cho P5-01, bổ sung source binding cho Documents/CSS/fixtures/scripts được dùng. Report mới cần phân biệt source review, JSDOM, browser measurement và author-reported results, không ghi đè evidence/report cũ.

## Kiểm chứng độc lập và bảo toàn

- `work/phase7/package05-codex-review01/author-probe-replay.mjs`: replay chỉ đổi output sang thư mục reviewer và chặn fetch thật; **10/10 PASS / exit0**. Không chạy helper trong thư mục tác giả và không ghi đè author evidence.
- `independent-probe.mjs` / `independent-results.json`: **16 assertions, 5 PASS / 11 FAIL / actual exit1**, không exception; FAIL thuộc Documents lifecycle/nested Escape và glossary nêu trên. Đây là JSDOM, không phải đo browser layout.
- `fix07-matrix/interaction-probe.mjs` + `validate-fix07.mjs`: fresh execution trên source hiện tại, **8 scenarios / 27 assertions PASS / exit0**. Giữ pending ownership, response ordering, stale rejection, trace thật và nested SourceViewer trong Case. Không cộng bộ này thành coverage mới của author10.
- TypeScript `--noEmit --incremental false`: **exit0**.
- ESLint 10 file bàn giao với `--max-warnings=0`: **exit1, 1 error / 9 warnings**. Copy bốn file tương ứng từ snapshot Fix07 sang reviewer và lint lại: cùng 1 error / 9 warnings (unused variables và explicit any), nên đây là nợ có trước lượt Gói 5, không phải finding mới của delta này. Giữ raw FAIL; không gọi lint xanh hoặc yêu cầu dọn nợ cũ trong Fix01.
- 93 unit tests là kết quả tác giả báo; thư mục bàn giao không kèm raw logs cho hai lượt đó. Reviewer không tái chạy 11 suite và không công bố 93/93 là kết quả độc lập.
- So fingerprints source của checkpoint Fix07 (không nhầm sáu API mocks của isolated app với production), đúng **10 file src** thay đổi như report. 8 source hashes tác giả khai báo đều khớp; Documents/CSS chưa được author index bind.
- `review-audit.json`: **252 source files không đổi trong lượt review**, author report/evidence nguyên bytes. Không sửa sản phẩm, prototype, Gate, CURRENT_STATE, backlog hoặc baseline.
- Log stdout/stderr và actual OS exit của từng lệnh nằm trong `work/phase7/package05-codex-review01/`; diff với Fix07 ở `product-diff-from-fix07.patch`.

**Bước tiếp theo:** chỉ sửa P5-01/P5-02 và bổ sung bằng chứng P5-03 theo `PHASE7_PACKAGE05_GEMINI_FIX_PROMPT_01.md`, rồi bàn giao Report02. Không tạo một vòng visual Fix08 hoặc tự mở gói khác.
