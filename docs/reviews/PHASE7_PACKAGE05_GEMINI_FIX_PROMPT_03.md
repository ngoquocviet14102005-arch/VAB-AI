# Prompt Gemini — Gói 5 Fix03 / chỉ sửa browser runner

Tiếp tục tại `D:\VAB AI`, giữ checkout và dirty tree. Đọc AGENTS.md, compact handoff và `docs/reviews/PHASE7_PACKAGE05_CODEX_VERDICT_03.md`.

**P5-01 và P5-02 đã CLOSED. Không sửa sản phẩm trong lượt này.** Source-based browser measurements đã đạt18/18contrast và2/2viewport trên control run. Chỉ còn hai lỗ hổng của P5-03 trong failure aggregation; sửa và bàn giao trong lượt này, không chỉ xác nhận rồi chờ.

## 1. Runtime errors phải làm runner FAIL

Trong runner chính kế thừa từ `work/phase7/package05-gemini-fix02/browser-scoped-measurements.mjs`, đăng ký collector trước khi page content/script chạy. `pageerror` và console error thật phải được lưu vào evidence, tham gia aggregate verdict và actual nonzero exit sau cleanup. Không chỉ bắt lỗi từ promise của page.evaluate.

Counterexample đã tái lập tại `work/phase7/package05-codex-review03/browser/runtime-error/runner.mjs` và `runtime-witness.log`: script thực sự throw trong page, nhưng runner vẫnPASS/exit0. Đọc/copy vào thư mục mới, không chạy ghi output trong hồ sơ reviewer cũ.

## 2. Dialog fit/missing dialog phải tham gia viewport verdict

Runner hiện đo `dialogFitsInViewport` nhưng bỏ qua khi tính viewport status và aggregate. Counterexample ở `work/phase7/package05-codex-review03/browser/dialog-overflow/runner.mjs`: dialog rộng hơn viewport100px và neo phải; root không overflow nhưng dialogFits=false, runner vẫnPASS/exit0.

Đưa điều kiện dialog vừa viewport vào viewport status, failed counts, aggregate và exit. Nếu expected dialog không tồn tại, ghi FAIL_MISSING_SELECTOR hoặc lý do tương đương, không fallbacktrue. Xác minh vị trí/kích thước phù hợp với tiêu chí fit; không coi root overflow0 là đủ chứng minh dialog vừa màn hình.

## 3. Kiểm chứng trên chính implementation runner

Giữ control run source thật, compiler hiện tại, alpha compositing và mọi tiêu chí đã đạt. Tạo run/output mới cho từng control/counterexample; dùng cùng measurement/aggregation/exit code, chỉ inject vào fixture/input ở test seam rõ ràng. Không viết một chương trình riêng có aggregate riêng rồi coi nó chứng minh runner chính.

Chứng minh tối thiểu:

- Control:18contrast +2viewport đúng số lượng/identities, không runtime errors →PASS/actual exit0.
- Pageerror có witness →FAIL/actual exit1.
- Console error có witness →FAIL/actual exit1.
- Dialog không fit dù root không overflow →FAIL/actual exit1.
- Expected dialog bị thiếu →FAIL/actual exit1.
- Giữ các guards đã được reviewer xác nhận: contrast fail, missing contrast selector, root overflow →FAIL/actual exit1. Có thể tái sử dụng probes có sẵn với output mới.

Cleanup browser/context/page cần hoàn tất cho control và failure runs; giữ rawFAIL, stdout/stderr và actual OS exits. Không retry để biến failure thànhPASS hoặc lọc bỏ lỗi mà không có quy tắc rõ ràng. Gắn source/script/compiledCSS/fixture bindings cho các run mới.

## 4. Bàn giao và giới hạn

Tạo `docs/reviews/PHASE7_PACKAGE05_GEMINI_IMPLEMENTATION_REPORT_04.md`, work/evidence mới; nếu tên đã có thì dùng số tiếp theo. Nêu rõ hai counterexample trước/sau, collector telemetry, aggregate và actual exits. Giữ raw/report cũ; dùng JSON thực làm chuẩn cho số assertion/RGB thay vì sao lại các bảng mô tả không khớp.

Không cần sửa/kiểm lại source sản phẩm, chạy lại28/40lifecycle assertions,39unit tests hoặc full UI chỉ để sửa runner này; đối chiếu source hashes để chứng minh các phần đã CLOSED giữ nguyên. Fix07/F06 giữ CLOSED. Không tự mở Gói6/Gate/DB/backend hoặc thay baseline.

No-DB, synthetic fixtures, env allowlist; không đọc env/credential thật, không DB5432/15432/cloud, seed/migrate, paidAPI, dependency/system install, subagent, commit/push/reset/clean/stash hoặc dừng process không owned. Không sửa CURRENT_STATE/backlog/prototype/baseline. Giữ browser requests trong phạm vi local fixture, chặn network ngoài phạm vi.
