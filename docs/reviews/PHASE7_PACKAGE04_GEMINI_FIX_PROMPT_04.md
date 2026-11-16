# Gemini Fix04 — Validate manifest đầy đủ trước khi PASS

Task ID: `VAB-AI-P7-PACKAGE04-GEMINI-FIX04`  
Workspace: `D:\VAB AI`.

Đọc `docs/reviews/PHASE7_PACKAGE04_CODEX_VERDICT_04.md`. **UI/source đã đạt và phải giữ nguyên.** Lỗi exit code cho các failure thông thường đã sửa; chỉ còn F06 khi manifest thiếu hoặc chứa telemetry không hợp lệ. Hoàn tất adapter/contract tests/Report05, không chỉnh UI hoặc mở Gói5–6/Gate.

## Counterexamples cần chuyển sang đạt

Đọc `work/phase7/package04-codex-review04/adapter-contract.json` và `adapter-child.mjs`. Trên adapter Fix03, reviewer chạy22case:19PASS/3FAIL. Ba case sau đều trả actual Node exit0/finalPASS/failureReasons[] sai:

1. `partial-error-counters`: thiếu cspViolationCount/pageErrorsCount/consoleErrorsCount.
2. `partial-lifecycle-errors`: thiếu lifecycleErrors.
3. `null-error-counters`:3counter bằngnull.

Nguyên nhân: `||0`, `??0` và `||[]` làm mất khác biệt giữa telemetry không có và telemetry sạch. Prompt Fix03 đã yêu cầu missing/partial manifest exit khác0. Sửa theo hợp đồng này, không chỉ thêm nhánh cho ba tên scenario.

## Thay đổi cần thực hiện

Tạo adapter mới trong `work/phase7/package04-gemini-fix04/`, kế thừa Fix03 và giữ nguyên hồ sơ Fix03/reviewer cũ.

- Validate manifest là object hợp lệ và tests là array trước khi dùng `.map`/`.filter`. IDs/status cần đúng kiểu, đủ expected identities, không extra/duplicate, mọi statusPASS.
- **cspViolationCount, pageErrorsCount, consoleErrorsCount**: bắt buộc có dữ liệu; phải là số nguyên an toàn, không âm. PASS chỉ khi cả3đều là số0. Missing/undefined/null/string/NaN/Infinity/số âm/phân số/object/boolean đều là lỗi schema, không chuyển kiểu ngầm hoặc default thành0.
- **lifecycleErrors**: bắt buộc là array; PASS chỉ khi array rỗng. Missing/null hoặc giá trị khác array phải FAIL, không default thành[].
- Các điều kiện core verdict/exit, flags isolation/teardown/childRunClean/port và audit giữ kiểm tra strict đã đạt. Giữ exception →nonzero và summary chẩn đoán phù hợp.
- Aggregate chỉPASS/exit0 khi mọi trường bắt buộc đều hợp lệ và mọi điều kiện đạt. Validation errors là failureReasons có tên trường/lý do; final verdict, final exit và actual OS exit nhất quán.
- Summary giữ rõ unknown/missing/invalid bằng validationErrors hoặc dữ liệu raw/availability phù hợp. Không công bố counter0/lifecycle[] như số đo thực khi field không tồn tại/null. Tránh lỗi type trước khi kịp ghi diagnostic summary.
- Set process.exitCode sau lifecycle cleanup, không process.exit sớm; không nuốt exception thành exit0.

## Kiểm chứng và bàn giao vừa đủ

1. Giữ các case thông thường của Fix03/Reviewer04. Thêm thiếu/null cho từng counter, thiếu/null/sai kiểu lifecycleErrors, và invalid numeric types/domain. Các case hợp lệ0/[] phảiPASS; malformed telemetry phảinonzero. Bao gồm3counterexamples đã nêu. Ghi actual Node subprocess exit, stdout/stderr và final summary; không chỉ assert JSON field hoặc source string.
2. Dùng dependency doubles/in-memory outputs tường minh, không monkeypatch Node/fs/global/prototype. Có thể sao chép probe reviewer sang thư mục mới và đổi đường dẫn adapter đích; không sửa probe cũ. Negative tests chỉ được tínhPASS khi child đã chạy và actual exit đúng, không tính spawn failure/null exit là expected nonzero.
3. Một positive CLI thật trong app-root cách ly, expected IDs trước chạy, raw core result/audit/final summary/actual exit0. Giữ suite/prepare/worker nếu không cần đổi. Chạy tuần tự, thư mục run mới, không lặp đến xanh hoặc thay timeout/retry/heap/harness core để che lỗi.
4. Giữ33file source/test/font/frozen và toàn bộ250file src theo snapshot đã chấp nhận. Hash không đổi thì viện dẫn4/4lifecycle,99/99component,lint/typecheck và browser Reviewer03; không cần mở vòng sửa/chạy lại các phần UI không bị tác động.

Môi trường tiếp tụcNo-DB: child allowlist, isolated appRoot không env files/credentials, fixture chỉ trong root cách ly; không DB5432/15432/cloud. Không đọc/hash `.env` thật. Không cài dependency/system changes/subagent, commit/push/reset/clean/stash, dừng process không owned, đổi CURRENT_STATE/backlog/Gate hoặc ghi đè bằng chứng cũ.

Tạo mới (đổi hậu tố nếu tên đã tồn tại):

- `docs/reviews/PHASE7_PACKAGE04_GEMINI_IMPLEMENTATION_REPORT_05.md`.
- `work/phase7/package04-gemini-fix04/`.
- `docs/reviews/evidence/phase7-package04-gemini-fix04/`.

Report05 nêu validation đã thêm, ma trận actual exit, positive CLI, source preservation và giới hạn. Giữ mapping finding gốc: F03hover/press, F04tabs, F05contrast; hoverY=-3px. Đính chính mô tả ở report mới, không sửa report cũ hoặc source cho khớp mô tả sai.

Index bind adapter/contract tests/helper/config/source hashes/report/raw negative/positive artifacts; tránh hash tự tham chiếu. Không tuyên bố loại bỏ mọi false-PASS ngoài coverage đã chạy.

**Hoàn tất Fix04/Report05 rồi dừng cho Codex review. UI giữ nguyên; Gói5–6/live integration/Gate chưa mở, gateEligible=false.**
