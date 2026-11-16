# Codex Verdict04 — Gói 4 / Gemini Fix03 Report04

- **05/11/2026, Asia/Saigon**, workspace `D:\VAB AI`.
- **UI/source giữ trạng thái đã đạt. Chưa chốt toàn Gói 4: F06 còn thiếu kiểm tra manifest không đầy đủ.**
- Lỗi không truyền FAIL ra process.exitCode đã được sửa đúng. Các16case tác giả báo PASS không bị phủ định; chúng chưa bao gồm3dạng telemetry thiếu/null được tái hiện dưới đây.
- Gói3, UI đã chốt và các phần khác không yêu cầu sửa. `gateEligible=false`; Gói5–6, live auth/DB/Gate chưa mở.

## Đối chiếu và phần đã đạt

- **33/33 file theo dõi khớp before Fix03 và source đã chấp nhận ở Fix02/Reviewer03**;0mutation.
- Đối chiếu toàn bộ **250file `src/**`** với app-root snapshot reviewer03 đã dùng để kiểm chứng: tất cả khớp. Tiếp tục dùng kết quả4/4lifecycle,99/99component,lint/typecheck exit0 của Reviewer03; không chạy lại các checks không bị ảnh hưởng.
- **64/64 evidence entries khớp hash**. Suite/worker/prepare của Fix03 khớp bytes các helper Fix02. **60/60 reviewer03 artifacts** được đối chiếu vẫn nguyên vẹn.
- Handoff positive `phase7-package04-fix03-2026-11-05T07-27-05-676Z`: **11/11PASS**,37501ms,finalVerdictPASS/finalExitCode0, identities đủ, audit sạch; runtime/isolation/teardown theo manifest đạt. Đây là run tác giả, reviewer không tái chạy11case.
- Adapter mới có `process.exitCode=finalExitCode`, tổng hợp lỗi core/test/identity/audit/teardown/isolation/runtime và bắt exception. Việc này giải quyết counterexample exit0 cho failure hợp lệ đã nêu ở Verdict03.

## F06 còn mở — P2: manifest thiếu telemetry bị công bố sạch

`work/phase7/package04-gemini-fix03/run-browser.mjs` dùng:

```js
if ((m.cspViolationCount || 0) > 0) ...
if ((m.pageErrorsCount || 0) > 0) ...
if ((m.consoleErrorsCount || 0) > 0) ...
if ((m.lifecycleErrors || []).length > 0) ...
```

Khi trường bị thiếu/null, các biểu thức mặc định thành0 hoặc[]. Summary tiếp tục dùng `??0`/`||[]`, biến dữ liệu không được cung cấp thành bằng chứng không có lỗi. Nếu các flags/identities khác đạt và audit sạch, adapter trả **finalVerdictPASS/finalExitCode0**, dù manifest chưa đủ điều kiện xác nhận sạch.

Prompt Fix03 đã yêu cầu “manifest hoàn chỉnh” và “missing/partial manifest ... exit khác0”. Đây là phần còn thiếu của cùng F06, không phải mở lại UI hay thêm một tiêu chí sản phẩm mới.

### Counterexample độc lập

Reviewer thực thi nguyên thân adapter hiện tại trong Node subprocess với import dependencies tường minh, outputs trong memory; không đổi global/module/prototype, không chạy Next/browser/DB hoặc ghi vào hồ sơ Gemini.

Adapter SHA-256: `E1BC67B9D142072F6BDEFFDE0031F98431814F13CF05CB582AB72A2061CDF727`.

**22case:19PASS/3FAIL,actual aggregate exit1.** PASS control exit0;18failure branches thông thường trả1 đúng, bao gồm tách core verdict/core exit/test status, identity, audit, CSP/page/console/lifecycle, teardown/isolation/port, missing manifest và exception.

Ba case không đạt:

- `partial-error-counters`: xóa3counter CSP/page/console khỏi manifest → **actual child exit0**,finalPASS,failureReasons[].
- `partial-lifecycle-errors`: xóa lifecycleErrors → **actual child exit0**,finalPASS,failureReasons[].
- `null-error-counters`: đặt3counter thànhnull → **actual child exit0**,finalPASS,failureReasons[].

Mỗi case giữ các test identities/status, flags và audit hợp lệ để cô lập lỗi validation. Raw stdout ghi final verdict/exit của adapter; raw OS exit được process cha thu riêng. Đây là contract tests của adapter, không phải thêm22lượt browser.

## Phạm vi sửa còn lại

Validate presence/type/domain của telemetry bắt buộc trước aggregate:3counter phải là số nguyên không âm hợp lệ và bằng0 để PASS; lifecycleErrors phải là array và rỗng để PASS. Không dùng fallback sạch cho dữ liệu thiếu/null/không hợp lệ. Kiểm hình dạng manifest/tests trước `.map`/`.filter` để có diagnostic failure rõ ràng thay vì mất summary vì lỗi type.

Trong summary, giữ trạng thái unknown/missing hoặc validationErrors; không ghi counter0/lifecycle[] như dữ liệu quan sát nếu không có trường gốc. Giữ actual exit và final verdict nhất quán.

Sửa adapter/tests/Report05 trong Fix04 mới; giữ nguyên source UI và helpers đã đạt. Dùng lại checks Reviewer03 nếu hash không đổi. Negative tests phải có3counterexamples này và malformed telemetry tương ứng, kèm actual Node exit; một positive CLI cách ly đủ để xác nhận wrapper thực.

## Metadata đính chính

Report04 đổi tên một số finding và mô tả hover-2px. Mapping gốc vẫn là **F03 hover/press, F04 tab keyboard/semantics, F05 contrast**; hover đã chốt làY=-3px. Typography/viewports là yêu cầu Gói4, không phải đổi tên F05. Dùng Verdict03 và details làm chuẩn; đây là sửa mô tả ở report mới, không phải yêu cầu đổi UI.

## Evidence và giới hạn

- `work/phase7/package04-codex-review04/adapter-contract.json`, `adapter-child.mjs`, `check-adapter.mjs`, raw22stdout/stderr logs.
- `work/phase7/package04-codex-review04/handoff-check.json`: hashes/source/snapshot/helper/evidence/preservation đối chiếu.
- Reviewer chưa chạy lại browser hoặc unit99 trên lượt source không đổi; positive11/11 và16/16 của tác giả được ghi nhận đúng phạm vi. Không tuyên bố “mọi false-PASS đều bị loại bỏ” khi3case trên vẫn thất bại.
- Không sửa sản phẩm, hồ sơ cũ, baselines, CURRENT_STATE/backlog/Gate; không env/DB thật.

**Giữ nguyên UI đã đạt; gửi Gemini Fix04/Report05 xử lý validation còn lại của F06.**
