# Codex Verdict02 — Preflight tích hợp local / Fix01, Plan02

11/11/2026, Asia/Saigon. Workspace `D:\VAB AI`. Review độc lập bằng filesystem, TypeScript AST và đối chiếu source; không thực thi runbook.

**CHƯA READY thực thi. PFI-01/02/03 PARTIAL, còn OPEN; PFI-04 CLOSED về các claim/phạm vi chính.** Plan02 sửa đúng nhiều điểm và đề xuất làm adapter/guards offline trước hạ tầng là hướng phù hợp. Tuy nhiên, hợp đồng đường dẫn, launcher, dữ liệu/auth và nghiệm thu test còn mâu thuẫn. Lượt tiếp theo chỉ sửa hồ sơ; chưa triển khai adapter, cài đặt hoặc chạy tích hợp.

Đầu vào: [Plan02](PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_02.md), [manifest](../../work/phase7/local-integration-preflight02/command-plan-manifest.json), inventory/catalog/compatibility map cùng thư mục. Bằng chứng mới: [review-audit.json](../../work/phase7/local-integration-preflight-codex-review02/review-audit.json), [review-plan.mjs](../../work/phase7/local-integration-preflight-codex-review02/review-plan.mjs).

## PFI-01 — P1, PARTIAL: cách ly và lifecycle cần hợp đồng thực thi nhất quán

Đã sửa: explicit child env, isolated appRoot, runId/ownership journal, host5432 OUT OF SCOPE; launcher/guards được đánh dấu chưa triển khai. Còn bốn điểm cụ thể:

1. **Storage khác nghĩa theo cwd.** Cùng `OBJECT_STORAGE_LOCAL_ROOT=work/phase7/runs/{runId}/storage/`, seed chạy ở repo còn server chạy ở appRoot. `local-object-storage.ts:8` dùng `path.resolve`, nên server đọc một cây lồng dưới appRoot thay vì storage của seed. Audit có counterexample thuần đường dẫn, không tạo thư mục/chạy seed. Chốt một absolute storage path cho mọi child process.
2. **Guard regex không chứng minh quyền sở hữu đường dẫn.** Pattern hiện tại nhận cả `storage/../../../../outside` và storage của `another-run`. Cần chuẩn hóa absolute path, so đúng current runRoot/storage và kiểm containment/realpath khi có junction; không dùng prefix regex thay điều kiện này.
3. **Recipe appRoot thiếu entrypoint.** Recipe chỉ nêu src/public/node_modules/package/config, nhưng Step08 chạy `node scripts/playwright-server.mjs` tại appRoot; chưa đưa `scripts/` hoặc server entry vào recipe. Phải map entrypoint/imports/config/root/cwd cụ thể, giữ writes ở run-owned root. Không giải bằng cách quay lại chạy Next tại repo thật. Mọi step phụ thuộc adapter/guards phải thể hiện prerequisite chưa triển khai, không chỉ phụ thuộc Docker/bước trước.
4. **SIGTERM không phải graceful shutdown trên Windows.** Tài liệu Node đang cài tại `node_modules/@types/node/child_process.d.ts:221` ghi child-process kill trên Windows là forceful. Server hiện có message handler `{type:"shutdown"}` tại `scripts/playwright-server.mjs:38`. Có thể thiết kế fork với IPC thực, explicit env và chờ owned child exit có deadline; force-kill chỉ là escalation. Không đợi IPC nếu launcher không tạo channel. Đây mới là thiết kế, chưa có lifecycle proof.

## PFI-02 — P1, PARTIAL: predicates và auth profile chưa khớp source

Đã sửa: base seed + Phase5B + fake backfill, phân biệt demo fallback, nhận diện sysadmin thiếu passwordHash, tách các giai đoạn schema/vector. Còn:

- **Output backfill không có `processed`.** `embeddings.ts:59,121` trả `{ready, skipped, failed}`, `scripts/embed-backfill.ts` in nguyên object. Step07 yêu cầu `processed > 0`, nên không thể đạt theo schema hiện tại. Dùng fields thực; phân biệt fresh seed với rerun và nêu đúng điều kiện eligible chunks/provider/model/dimension/status cần xác nhận. Không suy mọi PENDING chunk đều được xử lý.
- **Schema check-database không có `chunksTableExists`/`versionsTableExists`.** Đây không phải output JSON của script, dù Plan02/diagram/inventory sử dụng chúng. Output thật gồm connected, serverMajor, vectorAvailable, vectorInstalled, vectorColumnValid, activeVersionIndexExists, phase47UsageColumnsExist, phase473RoutingColumnsExist, syntheticReadyVectorSpaces. Manifest Step04 đã dùng một phần fields đúng; cần đồng bộ tất cả hồ sơ. Nếu cần verifier mới thì ghi PROPOSED_NOT_IMPLEMENTED, không gán field mới cho script cũ.
- **Command bootstrap cần rõ imports.** Package scripts dùng Node imports cho shim/server boundary/tsx; backfill đi vào module có `server-only` và aliases. `npx tsx ...` chưa mô tả bootstrap tương đương. Đề xuất local binary/Node imports cần thiết, tuyệt đối không mang theo `--env-file*` của package script vào môi trường cách ly hoặc để npx tự tải dependency. Chưa chạy thử nên không kết luận runtime failure.
- **Chưa chốt profile chạy đầu tiên.** Prose nêu Profile B nhưng allowlist/Step08 vẫn demo=true; Step10 vẫn chọn legacy sysadmin login thiếu hash. DB assertions không tự biến demo=true thành strict DB auth. Chốt scope đầu tiên là DB-backed với demo=false và base seeded employee/admin có hash; case mới dùng admin phải ghi PROPOSED_NOT_IMPLEMENTED. Legacy sysadmin overview hoãn cho đến khi có fixture/hash được review, không ghi DEPENDS_ON_STEP_08 là đủ. Nếu giữ Profile A ở hồ sơ tham khảo, chỉ gọi demo compatibility, không kết luận DB-backed authentication/session từ login.

Nhánh API401/permission403 đã được mô tả đúng body; origin validation là guard riêng ở route, không phải nhánh thứ ba bên trong authorizeApi. Hai smoke route/doc hiện chọn không tự chứng minh toàn bộ API permission/audit journey.

## PFI-03 — P1, PARTIAL: provenance/persona đã sửa, skip và coverage cần khép kín

- **Đã đạt phần inventory/provenance:** 34 current tests; 0 literal-login persona mismatches. R08 giữ PROVENANCE_NOT_VERIFIED/NOT READY, không đồng nhất với stock runner. Cases/logout và simulator adaptation được ghi chưa triển khai; không mở lại R08 để ép xanh.
- **Ba test documents kế thừa skip chưa được catalog nhận diện:** `documents.spec.ts:24,78,106` nằm trong describe có `test.skip(!databaseConfigured, ...)`; catalog tác giả đều ghi databaseSkip=false. **Reviewer01 cũng chỉ xét body, nên đã bỏ sót trường hợp này; review02 sửa giới hạn đó.** Đây là conditional skip tĩnh, không phải kết luận ba test đã skip trong runtime. Step11 chọn docs:78, nên phải buộc DATABASE_URL ở cả test runner lẫn app và nghiệm thu đúng identities: selected=2, executed-pass=2, skipped=0, zero-selection/retry/flaky không được tính PASS. Exit0 một mình chưa đủ.
- MAP-05 đang mô tả selector cũ `.citation-badge`/text `[1]`, trong khi `chat.spec.ts:16` dùng `getByTestId("citation")` và component có test id tương ứng. Sửa compatibility map theo assertion thực; không sửa spec hoặc source. Giữ helper-resolved persona UNKNOWN nếu parser chưa phân tích được, không suy là unauthenticated.

## PFI-04 — CLOSED với đính chính hồ sơ nhỏ

Đã bỏ các bảo đảm visual/memory/isolation quá mức, phân biệt Docker CLI/engine và quan sát point-in-time, kế thừa đúng finding IDs, tách quyền implementation/infrastructure/execution. Không cần chạy dịch vụ để xóa UNKNOWN.

Hai câu nên chỉnh khi đồng bộ Plan03: ngoại lệ mirror không chỉ timestamp mà còn metadata 43 so với 47 files; R2-03 chứng minh motion hook/protocol và DOM settlement trong harness, chưa chứng minh browser CSS interpolation. Đây là đính chính phạm vi đã accepted, không mở lại checkpoint hoặc sửa raw artifacts.

## Kiểm chứng và điểm dừng

- 252/252 source files khớp checkpoint; không thêm/mất/đổi source.
- 393 artifacts được bảo vệ từ review01 không đổi; 337 files trong snapshot review02 không đổi. Phạm vi cụ thể nằm trong snapshot/audit, không đại diện toàn filesystem.
- AST kiểm 34 tests và identities được chọn; 18 Markdown file links của Plan02 tồn tại. Đây không phải kết quả E2E hay audit mọi inline reference.
- Cả 12 steps vẫn `executed:false`. Không DB/app/container, build/test suite, migration/seed, live AI hoặc chỉnh canonical state/Gate/R08.

Thực hiện [Fix02 prompt](PHASE7_LOCAL_INTEGRATION_PREFLIGHT_GEMINI_FIX_PROMPT_02.md) để tạo Plan03 + hồ sơ đồng bộ. Khi đóng các điểm cụ thể trên, bước nhỏ tiếp theo có thể xin phép là triển khai adapter/guards và kiểm chứng offline; quyền cài/chạy hạ tầng/tích hợp vẫn tách riêng. Không thêm ma trận hoặc mở rộng scope để sửa các điểm này.
