# Prompt Gemini — Gói 6 lượt 1 / Fix02

Tiếp tục tại `D:\VAB AI`, giữ checkout/dirty tree, không worktree. Đọc AGENTS.md, `PHASE7_PACKAGE06_CODEX_VERDICT_02.md`, prompt gốc và guide Next đang cài khi liên quan. Thực hiện sửa và bàn giao, không chỉ xác nhận rồi chờ.

Giữ source sản phẩm252files nguyên bytes. Gói5/VisualFix07/F06 đều CLOSED. Chỉ sửa harness/fixtures/coverage/demo; không mở vòng realignment hoặc backend.

## 1. Hoàn thiện P6-01

- Thay SettingsPage/AuditPlaceholder viết tay bằng render source page thật. Với async server page, có thể await page function tại fixture boundary và mock hẹp requireUser/requirePermission trả synthetic user/permission; không truy cập session/DB thật, không sửa production guards. Giữ nguyên markup/capability của page thật.
- Validate response bằng `assistantResponseSchema` hoặc normalizer/schema legacy thực sự hỗ trợ. Fixture hiện thiếukind và không hợp schema; Source dùng sai documentTitle/excerpt thay vìtitle/content và thiếu nhiều field. Đọc `fixture-contracts.json` của reviewer02. Dùng types/schema thật; không sửa renderer/Markdown sản phẩm để khớp text demo.
- Cùng document/version/citation id phải thống nhất classification/title/provenance giữa các endpoint. Hiện review-doc làINTERNAL ởcitation nhưngRESTRICTED ởdetail; dùng ids riêng cho tài liệu khác hoặc dataset nhất quán.
- Fetch phải allowlist cả endpoint/method và payload cần thiết; request ngoài phạm vi làFAIL, không success{}. Giữ font self-hosted đã load đạt.
- Bỏ styling fixture không có trong source nhưbody overflow-x:hidden; hoặc chứng minh đây là styling thực, không thêm để ép metric xanh. Giữ snapshot/motion/theme stubs ở boundary chỉ khi khai báo và không dùng chúng nhận các hành vi chưa chạy. Không cần viết lại toàn bộ harness.

## 2. Hoàn thiện P6-03 trên chính runner

Copy/read probes mới tại `work/phase7/package06-codex-review02/`, chạy trong thư mục mới:

- missing-send: thread mất nút gửi vẫnPASS/exit0.
- duplicate-identities: expected2ids, actual2records cùng1id vẫnPASS/exit0.

Sửa exact-set và multiplicity checks cho expected/executed/screenshot identities: thiếu/thừa/lặp/partial đềuFAIL/nonzero. Manifest expected phải độc lập với execution, không vừa giảm expected vừa bỏ case rồi báo fullPASS. Subset tests được phép nếu declared rõ và không gộp thành full run.

Required send button phải có trên cả welcome và thread; đưa existence/visibility/bounds và state-appropriate usability vào verdict, không chỉ telemetry. Thêm test nonempty query để chứng minh send usable; empty input disabled vẫn đúng.

Chứng minh trên cùng runner implementation: control đủidentitiesPASS/exit0; missing-send/duplicate-idsFAIL/exit1; giữ missing/offscreen composer, empty matrix và runtime/dialog/table guards đã đạt. Không viết aggregate riêng để chứng minh runner chính. Mỗi run output mới với structured results/stdout/stderr/OS exit, không ghi đè runFAIL bằng clean control.

## 3. Hoàn thiện P6-02 mà không phình ma trận

Giữ các surface snapshots/font/thread/viewer đã đúng. Sửa source pages còn surrogate; bổ sung state/evidence mapping cho loading/error/unavailable đại diện và account/Settings flow/skip-link theo prompt gốc.

Chọn smoke cần thiết, không mọi tổ hợp. Mỗi coverage row nêu: source route/surface/state, phương pháp, case id, mới chạy/kế thừa/NOT RUN/N/A. Có thể reuse source-bound tests cũ cho focus/reduced-motion/theme, nhưng không gọi cơ chế SourceViewer từCase thành hành trình chat mới.

Với chat→citation→SourceViewer→Escape→citation, account→Settings hoặc delegation-create, nếu muốn giữ nhãn tương tác đã kiểm thì cần assertions thật về open/close/focus; mount trực tiếp open=true và chụp không đủ. Nếu chỉ mới render/đo, ghi đúng nhãn đó và gap còn lại.

Không lấy96ảnh làm điều kiện hoàn thành tự thân; danh tính/coverage/targets đúng mới là điều kiện. Không tự nhận mọi finding CLOSED trước Codex review.

## 4. Hoàn thiện P6-04

- Simulator scenario An/risk-doc phải có fixture options, endpoint/method/response/trace tương ứng nếu gọi đã chạy. Mã engine hiện là `CLEARANCE_INSUFFICIENT`, không phải `INSUFFICIENT_CLEARANCE`. Dùng đúng code/trace thực, hoặc giữ CHỈ SOẠN và không trích stale-request matrix làm evidence cho scenario khác.
- Fix dataset review-doc theo mục1; mô tả delegation là draft/integration nếu chưa chứng minh effect với principal/policy thực. Không suy rằng delegation tự bỏ clearance/restricted groups.
- Sửa nguồn dẫn evidence theo từng flow; Documents loading probe không chứng minh focus restore từcitation chat.
- Bỏ các claim contrast/motion/feedback/table-scroll không có exact evidence. Có evidence cũ hợp lệ thì dẫn rõ; nếu không ghi NOT MEASURED/CHỈ SOẠN, không bắt buộc tạo thêm test chỉ để giữ câu văn.
- Loại MinIO còn sót và giả định infrastructure chưa xác minh. Giữ dữ liệu nghiệp vụ synthetic, không trình bày thành quy định thật.

## 5. Bàn giao

Tạo `PHASE7_PACKAGE06_GEMINI_VERIFICATION_REPORT_03.md`, `PHASE7_DEMO_SCRIPT_DRAFT_03.md` trong docs/reviews và work/evidence mới; nếu đã có dùng số tiếp theo. Không sửa report/demo/raw cũ.

Report đối chiếu từng phần còn mở P6-01/02/03/04, progress được giữ, actual identities/counts, control/failure witnesses, limitations và preservation. Nếu fixture đúng làm lộ lỗi sản phẩm, giữ rawFAIL và gửi finding cho Codex, không tự sửa src/nới assertion.

No-DB/env allowlist/synthetic boundaries; không đọc credentials/env thật, DB5432/15432/cloud, seed/migrate, npm test rộng, paidAPI, dependency/system install, subagent, commit/push/reset/clean/stash hoặc dừng process không owned. Không sửa CURRENT_STATE/backlog/Gate/prototype/baseline hoặc mở giai đoạn mới.
