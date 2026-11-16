# Codex Verdict04 — Local Integration Preflight / Fix03, Plan04

11/11/2026, Asia/Saigon. Workspace `D:\VAB AI`. Review tĩnh, không thực thi runbook.

**PFI-01/02 PARTIAL, còn OPEN; PFI-03/04 giữ CLOSED trong phạm vi hồ sơ đã review. Plan04 chưa READY thực thi.** Recipe config và common output/gate đã tiến bộ rõ. Còn ba nhóm sửa cụ thể: preservation theo dirty baseline, bootstrap chạy trong đúng process, và predicates của corpus verifier. Không mở rộng scope hay yêu cầu chạy dịch vụ để giải quyết các điểm này.

Đầu vào: [Plan04](PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_04.md), [manifest](../../work/phase7/local-integration-preflight04/command-plan-manifest.json), inventory/catalog/maps cùng thư mục. Bằng chứng độc lập: [review-audit.json](../../work/phase7/local-integration-preflight-codex-review04/review-audit.json), [helper](../../work/phase7/local-integration-preflight-codex-review04/review-plan.mjs), [snapshot](../../work/phase7/local-integration-preflight-codex-review04/snapshot-before.json).

## Đã sửa đúng

- Config package/Next/TypeScript chuyển sang run-owned copies; khai báo generated next-env.d.ts, cache/storage/log/report writes. Không còn gọi junction là OS-enforced read-only; runtime isolation giữ NOT VERIFIED/PROPOSED_NOT_IMPLEMENTED.
- Tất cả **13 entries** trong manifest (01–12, thêm07B) tham chiếu common gate và có trong appliedToAllSteps. Playwright có output flag, JSON reporter env, stdout/stderr/meta targets; cleanup có post-DB assertions thay vì chỉ dựa exit0.
- Bổ sung07B trước server/chat, xác định đúng seed SOP document id `30000000-0000-4000-8000-000000000001` và active version id `40000000-0000-4000-8000-000000000002`. Chưa triển khai verifier; chưa có DB readiness evidence.
- Profile B, sysadmin deferral, current catalog/selection, inherited skips, citation mapping và R08 NOT VERIFIED được giữ. AST đối chiếu34 current tests:0 mismatches trong các fields được kiểm; PFI-03 không mở lại.

## PFI-01 — P1, PARTIAL: preservation phải giữ dirty baseline

`preservationAcceptanceContract` và Step12 yêu cầu repo git status "completely clean"/"repo git status clean"; Plan04 cũng kết luận working tree sạch sẽ. Điều này trái yêu cầu giữ nguyên dirty tree hiện tại, và không thể đạt bằng một lượt chạy bảo toàn checkout đang dirty.

**Sửa thành:** chụp baseline trước lượt được phép, đối chiếu sau lượt với chính baseline đó; các file đã dirty phải giữ byte/hash, không mất/thêm/đổi ngoài allowlist output mới thuộc run. Snapshot cần bao phủ source và scripts/e2e/config/canonical artifacts liên quan; git status chỉ là một tín hiệu, không thay SHA-256 vì một file vốn modified có thể đổi nội dung mà status không đổi. Cho phép các file mới được giao rõ trong work/docs, không yêu cầu status rỗng. Không reset/clean/stash/revert để làm điều kiện nghiệm thu xanh.

Đồng thời, các command hiển thị `--output=D:\VAB AI\...` chưa quote đường dẫn có dấu cách. Khi thiết kế adapter, chốt executable+args array, shell=false và truyền toàn bộ output path thành một argument; shell example nếu có phải quote đúng. Đây là hoàn thiện wiring output đã yêu cầu, không sửa config/spec cũ. Không chỉ kiểm chuỗi có substring `--output` rồi kết luận invocation đã hợp lệ.

## PFI-02 — P1, PARTIAL: bootstrap và verifier chưa khép kín

**1. Shim hiện được preload vào tsx CLI parent, chưa vào child chạy backfill.** Manifest/prose dùng `node --import shim --import server-boundary ./node_modules/tsx/dist/cli.mjs scripts/embed-backfill.ts --fake`. Trong khi inventory đã dùng dạng `--import tsx`.

Static source tsx4.23.15 đang cài (`node_modules/tsx/dist/cli.mjs`, hàm minified `Ru`) cho thấy CLI spawn một Node child với preflight/tsx loader và CLI args, không tự copy parent process.execArgv chứa hai preloads. Resolver registerHooks và OS shim là trạng thái trong process; không tự truyền sang child bằng env. Audit lưu excerpt của spawn implementation. Chưa chạy backfill nên không gán đây là runtime log đã quan sát.

**Chốt một command thống nhất** trong inventory, manifest và prose, chạy imports cùng process với entrypoint:

```text
node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/embed-backfill.ts --fake
```

Map seed/Phase5B commands theo cùng contract hoặc imports thực cần thiết. Không env-file flags, npx download, kế thừa NODE_OPTIONS hoặc chạy bootstrap để chứng minh trong lượt hồ sơ này.

**2. Sáu predicates chưa kiểm đủ corpus eligibility và vector thực.** Query07B chỉ filter document id, version ACTIVE và chunk ACTIVE. Danh sách sáu predicates không bắt buộc expected version id, document ACTIVE/ai_processing_allowed, version INDEX_READY, effective/expiry, embedding non-null hoặc dimension metadata. SELECT một field không đồng nghĩa đã assert field đó. `format_type='vector(1536)'` kiểm kiểu cột, vẫn đúng khi giá trị embedding của row là null.

Audit dựng bản ghi thuần trong bộ nhớ: sáu predicates đều chấp nhận các biến thể embedding null, dimension metadata768, document archived, AI-disabled, non-INDEX_READY, expired hoặc active version khác expected. **Đây là counterexamples của hợp đồng viết trong kế hoạch; không phải dữ liệu DB đã đọc hay lỗi đã tiêm vào sản phẩm.**

**Sửa verifier contract:** expected document/version và chunk ordinal0 theo seed; có ít nhất row mong đợi với document/version/chunk linkage hợp lệ; document/version/chunk ACTIVE, version INDEX_READY, ai_processing_allowed=true, effective/expiry hợp lệ theo source; embedding non-null, READY, provider=fake, model=deterministic-hash-v1, metadata dimensions1536 và giá trị vector1536 chiều. Giữ column-type check nếu cần, không dùng nó thay row-value check. Fresh/rerun đều kiểm corpus state; failed=0/ready counters chỉ bổ sung. Định rõ artifact counts của Step07 cùng run và cách07B đọc artifact đó, không giả định backfillCounts tự có trong process khác.

Giữ external-provider condition đúng source: fake nội bộ không đòi external_ai_processing_allowed=true. Verifier vẫn PROPOSED_NOT_IMPLEMENTED; Step08/09 tiếp tục phụ thuộc07B. Không sửa production query/schema/seed hay chạy DB.

## Kiểm chứng và điểm dừng

- 252/252 source files khớp checkpoint; không thêm/mất/đổi.
- Các tập được bảo vệ review01/02/03 lần lượt393/337/424files không đổi; snapshot review04 gồm438files liên quan không đổi. Không đại diện toàn filesystem.
- Catalog34tests và16 Markdown file links của Plan04 đã đối chiếu; lexical absolute-path checks vẫn đạt. Không rerun author helpers ghi evidence cũ.
- Manifest13entries đều executed:false. Reviewer chỉ chạy filesystem/hash/AST/path và các phép kiểm predicates trên dữ liệu dựng; không DB/app/container, tests/build, seed/migrate/backfill, live AI hoặc thay canonical state/R08/config/source.

Dùng [Fix04 prompt](PHASE7_LOCAL_INTEGRATION_PREFLIGHT_GEMINI_FIX_PROMPT_04.md) cho bản sửa ngắn, tập trung ba nhóm trên. PFI-03/04 giữ CLOSED; không viết lại lịch sử hoặc mở thêm ma trận. Review này chưa cấp quyền implementation adapter, hạ tầng hay integration execution.
