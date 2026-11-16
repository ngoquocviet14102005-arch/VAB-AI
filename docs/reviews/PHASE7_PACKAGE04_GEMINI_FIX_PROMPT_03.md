# Gemini Fix03 — Hoàn tất exit contract cho Gói 4

Task ID: `VAB-AI-P7-PACKAGE04-GEMINI-FIX03`  
Workspace: `D:\VAB AI`.

Đọc `docs/reviews/PHASE7_PACKAGE04_CODEX_VERDICT_03.md`. **Các finding UI/source đã đạt; chỉ F06 CLI exit còn mở.** Hoàn tất sửa adapter và bàn giao Report04. Giữ nguyên source UI, font, test component và các phần Gói 3 đã chốt.

## Lỗi cần sửa

`work/phase7/package04-gemini-fix02/run-browser.mjs` chỉ in summary rồi kết thúc; không đặt process.exitCode. RunHarness trả `{verdict:"FAIL",exitCode:1}` vẫn có thể dẫn đến Node exit0.

Bằng chứng reviewer:

- `work/phase7/package04-codex-review03/adapter-contract.json`.
- `runner-contract-child.mjs`, `check-runner-contract.mjs` và raw `adapter-*.stdout.log`/stderr.
- PASS control exit0, nhưng4failure branches đều child exit0: test-fail, missing identity, audit-fail, CSP-fail.

Viết adapter mới trong `work/phase7/package04-gemini-fix03/`, kế thừa suite/prepare của Fix02 bằng reference hoặc bản sao có đối chiếu hash. Giữ nguyên Fix02 và toàn bộ hồ sơ reviewer cũ; không sửa script cũ tại chỗ.

## Hợp đồng đầu ra bắt buộc

CLI chỉ exit0 khi tất cả điều kiện thực sự đạt:

- RunHarness verdictPASS và exitCode0, manifest hoàn chỉnh.
- Expected identities đủ, không missing/extra/duplicate, mọi test PASS.
- Không page/console/CSP/lifecycle error chưa xử lý.
- Isolation, teardown, childRunClean, port-free và ownership audit hợp lệ; audit.clean=true.

Các failure, missing manifest/result, aborted/partial run và exception phải exit khác0. Summary cần ghi **final aggregate verdict/final exit** cùng các nguyên nhân, nhất quán với actual OS exit. Giữ raw kết quả của core và audit riêng, không đổi chúng thành PASS. Khi core/audit lỗi vẫn ghi được diagnostic summary phù hợp và không nuốt exception thành exit0. Chỉ set process.exitCode sau khi đã hoàn tất lifecycle cleanup; không cắt ngang teardown bằng process.exit sớm.

Không thay harness core, timeout/retry/heap, assertions, expected identities tùy kết quả, hoặc bộ lọc lỗi để được exit0. Giữ child allowlist, isolated appRoot/envDir không `.env`, fixture chỉ trong isolated root. Không dùng DB5432/15432/cloud, không đọc/hash credentials/env thật.

## Kiểm chứng vừa đủ cho thay đổi

1. Negative contract tests trên adapter mới: PASS control→0; resultFAIL→nonzero; missing/extra/duplicate identities→nonzero; audit-fail→nonzero; CSP/page/console/lifecycle error→nonzero; missing/partial manifest→nonzero. Kiểm actual Node subprocess exit, không chỉ một JSON field hoặc grep source có process.exitCode.
2. Có thể dùng dependency doubles/in-memory outputs tường minh như probe reviewer; không monkeypatch global Node/fs/prototype. Giữ source binding/hash và raw exit/stdout/stderr cho mỗi case. Negative tests phải được tính là PASS khi adapter **trả nonzero đúng mong đợi**, không công bố lượt core mô phỏngFAIL thành browserPASS.
3. Một lượt positive CLI trên real isolated app/real components, expected identities khai báo trước, directory mới, summary/audit đầy đủ và actual exit0. Dùng suite Fix02 đã chốt hoặc subset có IDs/criteria rõ được chọn trước execution; không chạy lặp đến xanh. Giữ mọi FAIL/infra attempt trước đó.

Source/UI/config/dependencies giữ nguyên thì dùng lại chứng cứ reviewer03:4/4 lifecycle,99/99component,lint/typecheck exit0, browser initial/cancel/contrast và mapped OS/Settings reduce đạt. Đối chiếu hashes để chứng minh cùng source; không cần thêm vòng chỉnh UI hoặc chạy lại toàn bộ checks không bị ảnh hưởng.

Cập nhật report mới cho đúng số liệu: raw browser reviewer đầu là3PASS/1timingFAIL tại50ms; mapped event-aware OS/Settings2/2PASS, không ghép thành full4/4rawPASS. Dark default/focus sau khi bỏ hover7.6143:1, hover9.3275:1 theo đo reviewer. Phân biệt coverage tác giả với kiểm chứng reviewer.

## Bảo toàn và bàn giao

Tạo mới, thêm hậu tố nếu đã tồn tại:

- `docs/reviews/PHASE7_PACKAGE04_GEMINI_IMPLEMENTATION_REPORT_04.md`.
- `work/phase7/package04-gemini-fix03/`.
- `docs/reviews/evidence/phase7-package04-gemini-fix03/`.

Before snapshot/hash là bytes hiện tại, không dùng HEAD thay dirty before. Bảo toàn33source/test/font/frozen file đã đối chiếu trong Fix02 và reviewer03; không thay sản phẩm để sửa lỗi của adapter. Index bind adapter/suite/prepare/dependencies sử dụng, configs, source hashes, report, raw negative/positive logs, manifests và audits, tránh hash tự tham chiếu. Không ghi đè hồ sơ hoặc evidence cũ.

Không commit/push/reset/clean/stash, cài dependency/system changes/subagent hoặc dừng process không owned. Không cập nhật CURRENT_STATE/backlog/Gate. Gói5–6/live integration/Gate vẫn chưa mở; `gateEligible=false`.

Report04 trả lời riêng F06: thay đổi gì, ma trận actual exit, positive run và giới hạn; ghi source UI giữ nguyên. **Hoàn tất adapter/tests/report rồi dừng cho Codex review, không tự tuyên bố toàn Gói 4 accepted.**
