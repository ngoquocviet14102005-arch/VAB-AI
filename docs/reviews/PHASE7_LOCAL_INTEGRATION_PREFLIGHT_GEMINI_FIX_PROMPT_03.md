# Prompt Gemini — Local Integration Preflight / Fix03, phạm vi sửa còn lại

Tiếp tục tại `D:\VAB AI`, giữ checkout/dirty tree. Đọc AGENTS.md, [Verdict03](PHASE7_LOCAL_INTEGRATION_PREFLIGHT_CODEX_VERDICT_03.md), Plan03 và `work/phase7/local-integration-preflight-codex-review03/review-audit.json`. Lượt này **chỉ sửa hồ sơ**, chưa viết adapter/guards hoặc chạy tích hợp.

PFI-03 và PFI-04 CLOSED trong phạm vi hồ sơ; giữ nguyên mọi checkpoint UI/No-DB đã CLOSED. Không rà lại R08 hay mở ma trận mới. Chỉ khép kín bốn điểm PFI-01/02 dưới đây, đồng bộ prose/JSON/diagram rồi bàn giao review.

1. **Recipe config và writable boundaries:** thay symlink config có thể bị Next chỉnh bằng bản copy run-owned, gồm tsconfig/package/next config khi cần. Cho phép generated next-env.d.ts và cache dưới appRoot; không gọi symlink/junction là read-only nếu chưa có enforcement. Source/public/dependency bindings dùng chung phải nêu giới hạn và preservation acceptance; không đổi ACL repo, không tạo appRoot/junction thật. Đọc installed Next guides/implementation liên quan thay vì suy Next chỉ ghi .next. Isolation runtime giữ NOT VERIFIED đến khi có implementation/evidence sau.

2. **Output/guard contract chung:** thêm một required adapter/guard stage cho mọi step connect/write/run/cleanup. Chốt absolute outputDir cho Playwright, machine-readable result/reporter cho selected/executed/passed/skipped/retries/flaky, stdout/stderr riêng và actual exit của từng child ở runRoot. Gắn config/flags/reporter/launcher proposal cụ thể vào Step09/10/11; khai báo reportsDir một mình chưa phải routing. Không sửa repo playwright.config.ts hay specs. Helper/config/reporter mới chưa viết phải PROPOSED_NOT_IMPLEMENTED. Rollback clean-test-data/cleanSyntheticTestData đi qua guarded DSN/env/ownership; script catch lỗi có thể exit0 nên chỉ rõ failure/result verification, không dùng exit0 làm proof cleanup. Gate có thể khai báo chung và tham chiếu từ steps, không cần nhân12bản.

3. **Bootstrap backfill:** giữ local Node imports theo script đã có, bỏ env-file flags. Command đề xuất Step07 dùng `node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/embed-backfill.ts --fake` hoặc phương án tương đương giải thích đủ resolver/tsx/aliases. Đối chiếu seed commands theo imports thực; không npx download, không đọc env thật, không import app/source hoặc chạy bootstrap để thử. Đồng bộ command trong mọi hồ sơ, vẫn executed:false.

4. **Post-backfill readiness:** không chỉ ready>0 hay failed=0. Định nghĩa seeded document/version/chunk corpus mà grounded smoke cần theo seed/source; acceptance kiểm corpus đủ điều kiện, embedding READY/provider=fake/model=deterministic-hash-v1/dimension1536. Áp dụng cho fresh seed lẫn rerun; aggregate syntheticReadyVectorSpaces chỉ là một phần, không chứng minh dimensions/eligibility/corpus. Map eligibility theo embeddings.ts thật, không tự thêm giả định độ dài/định dạng. Query/verifier bổ sung nếu chưa có ghi PROPOSED_NOT_IMPLEMENTED; app/chat smoke phụ thuộc verifier này. Chỉ thiết kế query/predicates, không tạo/chạy DB hoặc sửa seed/source.

Giữ profile B demo=false, base employee/admin có hash; sysadmin legacy BLOCKED/DEFERRED, admin smoke mới chưa triển khai. Giữ exact current selections, skip0, retries/flaky/zero-selection fail và citation mapping đã đúng. Chưa gọi user READY_FOR_INTEGRATION theo nghĩa đã seed vào DB; phân biệt seed definition với dữ liệu thực chưa nạp.

Tạo mới (nếu tồn tại dùng revision kế tiếp):

- `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_04.md`.
- `work/phase7/local-integration-preflight04/`: manifest/inventory/maps cần thiết, static source/command/output/predicate consistency evidence và preservation audit. Có thể kế thừa catalog đúng với hash/provenance rõ, không cần viết lại parser hay tìm lại R08.

Mỗi step tham chiếu contract chung, dependency/readiness, outputs, acceptance và executed:false. Tất cả launcher/guards/config/reporter/verifier/test mới chỉ proposal; chưa triển khai không được READY. Giữ hồ sơ ngắn, tránh viết lại lịch sử. Map bốn mục sửa tới file/field cụ thể và liệt kê các prerequisite còn NOT READY trung thực.

Kiểm SHA-256 source252files và thêm/mất/đổi; bảo toàn artifacts trước đó, scripts/e2e/config/Gate/raw liên quan với snapshot/audit rõ phạm vi. Kiểm links và inline references mới. Static helpers chỉ filesystem/AST/path/schema, ghi trong thư mục mới; không import code có side effects hoặc ghi lại evidence cũ. Nếu kiểm tra chỉ file tồn tại thì gọi đúng phạm vi đó.

Không env/secrets thật, DB5432/15432/cloud/connect, seed/migrate, server/browser integration, build/test suite, Docker/system/dependency install/start/stop, subagent, branch/worktree/commit/push/reset/clean/stash. Không sửa src/e2e/config/R08/baseline/CURRENT_STATE/backlog/Gate hay evidence cũ. Không cài/chạy để biến UNKNOWN thành VERIFIED. Hoàn thành Plan04; bước được đề xuất sau review vẫn là implementation adapter/guards và offline validation, tách quyền hạ tầng/execution.
