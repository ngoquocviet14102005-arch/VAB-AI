# Prompt Gemini — Local Integration Preflight / Fix04, sửa ba nhóm còn lại

Tiếp tục tại `D:\VAB AI`, giữ checkout và dirty tree. Đọc AGENTS.md, [Verdict04](PHASE7_LOCAL_INTEGRATION_PREFLIGHT_CODEX_VERDICT_04.md), Plan04 và `work/phase7/local-integration-preflight-codex-review04/review-audit.json`.

**Chỉ tạo bản sửa hồ sơ; chưa viết adapter/guards/verifier/tests và chưa chạy tích hợp.** PFI-03/04 CLOSED, giữ nguyên. Không mở lại R08, lịch sử, persona hay ma trận đã đúng. Không cần viết lại báo cáo dài; Plan05 có thể kế thừa Plan04 bằng reference/hash và nêu rõ phần nào được thay thế.

1. **Preservation theo baseline dirty:** xóa yêu cầu git status clean/working tree sạch. Chốt snapshot trước/sau giữ bytes của cả file vốn dirty; không thêm/mất/đổi ngoài output allowlist mới rõ dưới runRoot và hồ sơ work/docs được giao. Bao phủ src/scripts/e2e/config/canonical artifacts liên quan, không chỉ252src. git status là tín hiệu bổ sung, không thay hashes. Không reset/clean/stash/revert. Đồng bộ preservationAcceptanceContract, Step12 stopCondition, prose và audit design. Output invocation dùng executable+args array, shell=false; `--output` với đường dẫn `D:\VAB AI\...` là một argument nguyên vẹn, shell examples phải quote. Không gọi regex kiểm có --output là proof command hợp lệ.

2. **Bootstrap cùng process:** chốt Step07 đúng chuỗi sau trong mọi hồ sơ:

   `node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/embed-backfill.ts --fake`

   Không chạy `tsx/dist/cli.mjs` sau parent-only preloads. tsx CLI hiện spawn Node child và không tự giữ process.execArgv preloads; xem static excerpt trong audit. Seed/Phase5B dùng command/import contract thống nhất hoặc giải thích imports thực cần. Không env-file flags, NODE_OPTIONS kế thừa hay npx download. Không chạy/import app để kiểm bootstrap. So equality giữa inventory/manifest/prose, không chỉ kiểm có tên boundary trong string.

3. **Verifier corpus đầy đủ:** dùng expected SOP document id `30000000-0000-4000-8000-000000000001`, active version id `40000000-0000-4000-8000-000000000002`, ordinal0 theo seed. Định nghĩa query+predicates thật: expected row tồn tại và document/version/chunk linkage đúng; các trạng thái ACTIVE, version processing INDEX_READY, document ai_processing_allowed=true, effective/expiry theo source; embedding non-null, READY, fake/deterministic-hash-v1, metadata dimension1536 và vector value1536 chiều. Column format_type chỉ là schema check, không chứng minh row vector khác null. Fake là provider nội bộ, không thêm yêu cầu external permission sai source. Fresh/rerun đều cần corpus state đạt; counters không thay thế state. Counts artifact Step07 phải là output của current run/step, có path/schema và consumer07B rõ. Verifier mới vẫn PROPOSED_NOT_IMPLEMENTED; app/chat phụ thuộc verifier.

Chứng minh tĩnh predicates từ chối ít nhất: empty result, wrong version, embedding null, dimension metadata sai, document archived, ai-disabled, non-INDEX_READY, expired; một bản ghi hợp lệ được chấp nhận. Chỉ dùng records dựng trong memory và pure predicate analysis, không truy cập DB, không import module sản phẩm. Phân biệt đây là bằng chứng hợp đồng đề xuất với runtime verifier chưa triển khai. Không sửa seed/schema/query production.

Tạo mới (nếu tồn tại dùng revision tiếp theo, không ghi đè):

- `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_05.md`: bản sửa ngắn, mapping ba nhóm còn lại → file/field/acceptance, tham chiếu phần đúng của Plan04.
- `work/phase7/local-integration-preflight05/`: manifest/inventory đồng bộ, evidence static equality/args/predicates và preservation audit. Catalog/maps/path evidence đã đúng có thể kế thừa với provenance/hash rõ, không viết lại parser hay runner R08.

Mọi step vẫn executed:false, helper/config/launcher/verifier/test chưa có giữ PROPOSED_NOT_IMPLEMENTED. Gọi đúng13entries hiện tại (01–12 thêm07B), không nhầm số entry với số test. Giữ profile B demo=false/base employee+admin, sysadmin DEFERRED, Cases/logout/admin smoke mới chưa triển khai. Bước đề xuất sau review vẫn chỉ implementation adapter/guards và offline validation, tách quyền cài/chạy hạ tầng.

Kiểm preservation trước/sau, source thêm/mất/đổi và artifacts liên quan; kiểm link/inline references mới. Không rerun helper ghi evidence cũ. Không đọc env/secrets thật, DB5432/15432/cloud/connect, seed/migrate/backfill, app/browser/test/build, Docker/system/dependency install/start/stop, subagent, commit/push/branch/worktree/reset/clean/stash; không sửa src/e2e/config/R08/baseline/CURRENT_STATE/backlog/Gate/raw. Hoàn tất hồ sơ rồi bàn giao Codex review, không tự thực thi đề xuất.
