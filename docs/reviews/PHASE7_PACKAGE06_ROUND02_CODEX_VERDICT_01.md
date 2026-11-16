# Codex Verdict01 — Gói 6 lượt2 / Gemini Report01

10/11/2026, Asia/Saigon. Workspace `D:\VAB AI`.

**CHƯA PASS lượt2. R2-01/02/03 OPEN ở harness và phạm vi bằng chứng dưới đây.** Công nhận các state Knowledge, keyboard lifecycle Delegation và hook reduced-motion thật đã được thực thi. Không mở lại P6-01/02/03/04 của lượt1, Gói5, VisualFix07 hoặc F06; không có finding sản phẩm mới được kết luận ở lượt này.

Reviewer chạy lại bản sao **nguyên bytes** ba scripts bàn giao, env allowlist/output mới: Knowledge14/14, Delegation13/13, Motion14/14, cả ba actual exit0. Tổng41 assertions xanh được tái lập; số này chưa đủ nghiệm thu các claim chưa được assertion bảo vệ. Các probes bổ sung ở `work/phase7/package06-round02-codex-review01/` không sửa source sản phẩm, assertions, aggregate hoặc exit logic của author.

## R2-01 — OPEN: request/input và runtime guard còn false-PASS

**Đã đạt:** Component Knowledge thật hiện skeleton/status khi deferred request pending, clear busy sau resolve/error, có alert ở response non-ok và searched-no-results khác initial guidance. Những state transitions đó được giữ công nhận.

**Còn thiếu, có witness thực thi:**

1. `input-trace/probe.mjs` chỉ thêm request telemetry vào adapter, giữ request nguyên bản. Cả3request đều gửi **q=Quy trình xác minh**, dù script fireEvent.change lần lượt đặt “Quy trình FDI”, “Chính sách rủi ro” và “Từ khóa không tồn tại xyz123”. Suite vẫn14/14PASS/exit0. initialItems=[] làm component khởi tạo query có sẵn; fireEvent.change hiện chưa đổi React state như harness giả định. fetchCalledCount/lastRequestedUrl được ghi nhưng không được assert. Chưa chứng minh query người dùng vừa nhập đã đến request.
2. `unexpected-fetch-valid/probe.mjs`: đổi riêng request thứ2 tại adapter thành **GET /api/reviewer-unexpected**. Mock throw STRICT_ALLOWLIST_REJECTED, component catch rồi hiện error UI; toàn bộ14checks vẫn PASS/**actual exit0**. Lỗi harness bị nhận thành lỗi API mong đợi. Cần violation ledger tham gia aggregate, tách lỗi HTTP500 có chủ đích với request sai scope.
3. `runtime-error/probe.mjs`: thêm lỗi bất đồng bộ bằng JSDOM window.setTimeout trước summary; window error witness và stderr đều có **REVIEWER_RUNTIME_WITNESS**. Suite vẫn14/14PASS/**actual exit0**. Không có runtime collector làm lỗi này ảnh hưởng verdict. Các suite khác cũng thiếu collector tương ứng; wrapper spawnSync không thay kiểm lỗi bên trong JSDOM.

Fetch Knowledge hiện chỉ kiểm pathname, không method/query. Delegation và motion loader còn trả success{} cho mọi fetch dù flow không cần gọi API. Sửa thành strict request boundary/violation tracking; flow không cần request phải fail nếu có request. Kiểm selector/input/state/request thật, không chỉ DOM input.value. Không sửa Knowledge sản phẩm để khớp harness.

## R2-02 — OPEN: cleanup assertion không phát hiện listener leak

**Đã đạt:** Các checks mở từ trigger thật, role/name, focus entry, Tab/Shift+Tab wrap, Escape/close button và restore về trigger của Delegation tái lập đúng trong JSDOM. Đây không phải native keyboard browser certification.

Assertion13 gọi “listeners cleanly detached”, nhưng chỉ dispatch Escape sau khi đóng và kiểm không có exception. Listener thừa có thể chạy mà không ném lỗi.

Reviewer `listener-leak-valid/probe.mjs` chỉ biến đổi **source string trong VM** để bỏ lệnh removeEventListener(keydown) ở cleanup, giữ source trên đĩa và mọi assertions/aggregate nguyên vẹn. Tracking độc lập thấy **3keydown listeners còn active sau cleanup**, nhưng13/13checks vẫn PASS/**actual exit0**. Xem reviewer-witness.json của probe. Đây là counterexample cho bài kiểm, không phải kết luận source gốc bị leak.

Cần kiểm ownership/add-remove của listener/callback cụ thể hoặc chứng minh handler không còn được gọi khi đóng/unmount; không dùng “không exception” làm bằng chứng không leak. Gắn cleanup vào finally và negative witness phải FAIL/nonzero trên cùng implementation. Không mở rộng thành chứng nhận không rò rỉ bộ nhớ toàn ứng dụng.

## R2-03 — PARTIALLY RESOLVED: motion protocol có giá trị, browser/settlement claims vượt evidence

**Đã đạt:** Hook useMotionPreference thật, OS change subscription, user toggle, OR-rule, setter storage fallback; consumer SettingsDrawer thật được kiểm với controlled matchMedia/storage/WAAPI. Animation test double khởi tạo running và chỉ gọi cancel khi source yêu cầu; không tự finish ngay. Đây là protocol-level evidence hợp lệ, tốt hơn stub reduced=true.

**Còn thiếu:**

- PART3 không render SettingsDrawer source. Nó tự viết HTML/CSS drawer, checkbox **checked disabled gán sẵn**, note gán sẵn; ảnh `settings-drawer-reduced-motion.png` là ảnh surrogate. Chromium emulateMedia/matchMedia là platform smoke thật, nhưng không nối tới hook/component hoặc xác minh animation/browser state của sản phẩm. Không nhận ảnh đó là SettingsDrawer source/browser behavior. Prompt gốc cho phép không có browser consumer; có thể bỏ/hạ claim này và giữ browser visual/runtime gap NOT RUN, không bắt buộc xây browser harness mới.
- Report nói drawer đóng và focus phục hồi khi bật reduced-motion giữa exit. Test chỉ giữ open=true, onClose đặt boolean, không cấp trigger/focus assertion và không cập nhật parent state. `motion-settle/probe.mjs` chỉ ghi thêm witness: **exitCancelled=true, onCloseCalled=true, dialogStillPresent=true**, trong khi14checks vẫn PASS. Đây là callback/cancel protocol, không phải UI đã đóng. Dùng test host cập nhật open và trigger thật để kiểm DOM/focus đích; nếu chưa kiểm thì giới hạn claim đúng mức, không nói đã đo đóng/focus.
- Browser.close chỉ ở happy path, không finally; browser smoke không có pageerror/console error collectors. Nếu bỏ browser consumer case thì không cần giữ đoạn này chỉ để đủ14checks. Nếu giữ browser, phải có cleanup/collectors/network isolation đúng phạm vi.
- Manifest chỉ còn NOT RUN DB/auth/LLM là chưa đủ: browser consumer animation/interpolation và các phần chưa chứng minh ở trên vẫn là gap. Không gọi hook/protocol PASS thành toàn bộ runtime/visual motion PASS. “Live NextAuth”/OAuth/IdP không có căn cứ trong source hiện tại; gọi chung live application auth/session thay tên hạ tầng tự thêm.

## Binding, preservation và phần đã bảo toàn

- Reviewer độc lập xác nhận **252/252source files khớp SHA-256 snapshot reviewer05 lượt1**, không thêm/mất/đổi;370artifacts checkpoint cũ không đổi.23/23author↔mirror files khớp bytes.52artifacts của hồ sơ bàn giao/reviewer cũ được snapshot trước/sau lượt này.
- Audit tác giả tính current source hashes nhưng trạng thái PRESERVED_UNCHANGED vẫn chỉ dựa vào count===252 và lưu4sample hashes; chưa so toàn bộ với snapshot trước, không kiểm các hồ sơ cũ hay exact mirror hashes. Không dùng git status/diff của dirty tree làm chứng minh byte preservation. Lượt sửa cần full comparison và source/script/fixture bindings gắn với từng run như prompt gốc.
- Kết quả reviewer, script copies/probes, stdout/stderr/actual exits/witnesses và preservation nằm trong thư mục reviewer01. Probe listener đầu tiên bị SyntaxError và probe request ban đầu không kích hoạt injection được giữ raw, **không tính là negative witness đạt**; kết luận dùng các probes `*-valid` đã chạy được. Input trace riêng chỉ ghi telemetry.
- Không sửa source/Report01/raw cũ, không server/DB/auth/live AI/R08/Gate/baseline. Các lỗi được chỉ ra là độ tin cậy của kiểm chứng mới; lượt1 và các finding CLOSED trước vẫn giữ nguyên.

**Bước tiếp theo:** sửa hẹp theo `PHASE7_PACKAGE06_ROUND02_GEMINI_FIX_PROMPT_01.md`. Giữ các assertions hành vi đã đạt, làm guard/cleanup thật sự FAIL ở các counterexample, chỉnh motion evidence và bindings. Không tăng ma trận hoặc mở backend để chữa các claim này.
