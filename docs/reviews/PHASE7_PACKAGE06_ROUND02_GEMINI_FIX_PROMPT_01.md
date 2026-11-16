# Prompt Gemini — Gói 6 lượt2 / Fix01

Tiếp tục tại `D:\VAB AI`, checkout/dirty tree hiện tại. Đọc AGENTS.md, Next guides đang cài khi liên quan, `PHASE7_PACKAGE06_ROUND02_CODEX_VERDICT_01.md`, prompt lượt2 gốc và reviewer witnesses. Thực hiện sửa harness/evidence rồi bàn giao, không chỉ xác nhận/chờ.

Lượt1/P6-01/02/03/04, Gói5, VisualFix07/F06 vẫn CLOSED. Đây là sửa kiểm chứng lượt2 với R2-01/02/03 riêng; không sửa252source sản phẩm, không worktree hoặc mở DB/backend/R08/Gate. Không chạy lại104ảnh/20checks lượt1 hoặc viết framework mới.

## 1. R2-01: request/input và runtime guard

Đọc `work/phase7/package06-round02-codex-review01/`:

- `input-trace/reviewer-witness.json`: cả3query vẫn “Quy trình xác minh”, không phải query vừa fireEvent.change.
- `unexpected-fetch-valid/`: request thứ2 đổi sang /api/reviewer-unexpected nhưng14/14PASS/exit0.
- `runtime-error/`: JSDOM window timer throw REVIEWER_RUNTIME_WITNESS, stderr có lỗi nhưng14/14PASS/exit0.

Sửa bootstrap JSDOM/ReactDOM/testing events phù hợp để input thực cập nhật React state; assert cả request q đúng query vừa nhập, method GET, pathname và query contract cần thiết. Có thể bỏ initialItems để initial query rỗng và chứng minh state đổi qua nhập thật. Không chỉ gán input.value hoặc sửa source query. Giữ deferred promise cho pending, HTTP500 explicit cho error và response rỗng hợp lệ cho no-results; ba state đã đạt không bị xóa.

Mỗi case có strict fetch policy và request ledger. **Mọi request ngoài scope được đánh dấu failure độc lập với việc component catch lỗi**; synthetic HTTP500 trong case error là phản hồi được allowlist, không tính là harness violation. Assert số request cần thiết. Delegation/motion flow không cần fetch thì dùng tripwire fail-on-request, bỏ success{} chung.

Đăng ký collectors trước render: JSDOM runtime/window error, unhandled rejection và React/console errors liên quan; đưa failures vào structured results/aggregate/actual exit. Không chỉ log stderr; không nuốt lỗi ở matchMedia listener bằng console.error rồi tiếp tục PASS. Tháo collectors/restore globals ở finally, không dùng process.exit(0) che pending/error.

Chứng minh trên cùng suite implementation: clean control PASS/exit0; unexpected request và runtime error injections FAIL/nonzero với witness rõ. Có thể dùng seam/copy chỉ đổi input/boundary, không sửa assertions/aggregate/exit để làm negative xanh. Import/spawn/SyntaxError không tính là guard đạt.

## 2. R2-02: Delegation teardown phải được kiểm thực

Giữ trigger/semantics/focus/Tab/Shift+Tab/Escape/restore checks đã đạt. Bỏ assertion “không exception ⇒ listener detached”.

Theo dõi đúng listener identity/target/options do source/hook sở hữu hoặc counter callback để chứng minh closed/unmounted không còn handler active. Test close/reopen/unmount và cleanup bằng finally; không đếm toàn bộ listeners React như listener thuộc component. Không tự gỡ listener bị leak trước lúc assertion rồi báo source đã cleanup.

Đọc `listener-leak-valid/reviewer-witness.json`: omit removeEventListener trong **VM source string**, không sửa file sản phẩm, để lại3keydown listeners nhưng suite13/13PASS. Sau sửa, clean control phải PASS và injected omitted-teardown phải FAIL/nonzero trên cùng assertions/exit logic. Chỉ chứng minh lifecycle/ownership này, không tuyên bố không rò rỉ bộ nhớ toàn app.

## 3. R2-03: giữ motion hook/protocol, sửa consumer/evidence scope

- Giữ hook thật + controlled matchMedia/storage/WAAPI; không quay về stub reduced=true. Animation double bắt đầu running, chỉ finish/cancel khi kiểm thử/source thực yêu cầu; ghi rõ JSDOM protocol, không browser interpolation.
- Consumer exit: hiện onClose chỉ đổi boolean, open vẫn true và dialog còn DOM. Dùng host nhỏ điều khiển open, trigger/focus thật và assertions cancel/callback/DOM đích/focus tương ứng. Kiểm entrance switch không còn animation active và drawer vẫn trạng thái mở; exit switch làm đóng đúng và restore trigger. Không suy một boolean thành mọi trạng thái đích.
- PART3 HTML/CSS/checked/disabled viết tay **không phải SettingsDrawer source**. Phương án gọn được chấp nhận: bỏ khỏi source-bound acceptance hoặc giữ riêng “Chromium platform emulateMedia smoke”, ghi ảnh là synthetic illustration và browser consumer behavior NOT RUN. Không bắt buộc thêm browser test, bundle hoặc server chỉ để giữ ảnh/14checks. Nếu chọn render browser consumer thì phải source thật và assertion hành vi thật; screenshot static không đủ.
- Nếu còn browser, network isolation/collectors trước chạy và browser cleanup ở finally. Không để exception làm bỏ close. Nếu không có browser consumer thì giữ gap đó ở manifest/report; không chỉ liệt kê DB/auth/LLM còn NOT RUN.
- Xóa tên NextAuth/OAuth/IdP chưa xác minh khỏi report/manifest; ghi application auth/session ngoài scope. Không đổi auth thật.

## 4. Binding/preservation và bàn giao

Audit count===252 không chứng minh preserved. So SHA-256 toàn bộ source với `work/phase7/package06-codex-review05/snapshot-before.json` hoặc reviewer lượt2 snapshot-before có lineage rõ; phát hiện thêm/mất/đổi. Snapshot/hash trước/sau các hồ sơ/scripts/raw cũ liên quan, exact relative set/hash work↔mirror. Không chỉ current4sample hashes, file size hay git diff.

Gắn source/runner/fixture bindings với **phiên bản script thực sự chạy** trong results/exit metadata. Mỗi run có thư mục mới, stdout/stderr/actual exit, không ghi đè failure bằng control. Không chạy preservation helper cũ có hardcoded output trỏ vào author01; sửa ở helper mới để chỉ ghi output mới. Reference/link check kiểm phạm vi đã khai báo và inline concrete filenames được dẫn.

Tạo mới, nếu đã có dùng revision tiếp theo:

- `docs/reviews/PHASE7_PACKAGE06_ROUND02_GEMINI_VERIFICATION_REPORT_02.md`.
- `work/phase7/package06-round02-gemini-fix01/`.
- `docs/reviews/evidence/phase7-package06-round02-verification02/`.

Report đối chiếu R2-01/02/03, progress giữ lại, actual controls/failure witnesses, phương pháp JSDOM/protocol/platform/browser, bindings, preservation và gaps còn lại. Counts lấy từ raw mới, không cố giữ41checks hoặc nhận Codex đã nghiệm thu. Không sửa Report01/manifest01/raw/reviewer01/lượt1. Findings sản phẩm mới nếu lộ ra phải giữ FAIL và bàn giao, không sửa src/nới assertions.

No-DB/env allowlist/synthetic. Không env/credential thật, DB5432/15432/cloud, seed/migrate, npm test rộng, paidAPI, dependency/system install, subagent, commit/push/reset/clean/stash/đổibranch hoặc dừng process không owned. Không sửa CURRENT_STATE/backlog/Gate/prototype/baseline hoặc mở R08/backend/deploy/giai đoạn khác. Hoàn thành đúng Fix01 rồi bàn giao Codex review.
