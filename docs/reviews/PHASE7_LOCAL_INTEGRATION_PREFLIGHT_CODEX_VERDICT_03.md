# Codex Verdict03 — Local Integration Preflight / Fix02, Plan03

11/11/2026, Asia/Saigon. Workspace `D:\VAB AI`. Review tĩnh độc lập, không chạy runbook.

**PFI-03 CLOSED trong phạm vi inventory/selection/coverage của preflight; PFI-04 giữ CLOSED. PFI-01 và PFI-02 PARTIAL, còn OPEN. Plan03 chưa READY thực thi.** Các điểm còn lại giới hạn ở recipe cấu hình, output/guard wiring, bootstrap backfill và xác nhận vector readiness; không cần mở rộng ma trận hay truy tìm lại R08.

Đầu vào: [Plan03](PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_03.md), [manifest](../../work/phase7/local-integration-preflight03/command-plan-manifest.json), catalog/inventory/compatibility map cùng thư mục. Bằng chứng reviewer: [audit](../../work/phase7/local-integration-preflight-codex-review03/review-audit.json), [helper](../../work/phase7/local-integration-preflight-codex-review03/review-plan.mjs), [snapshot](../../work/phase7/local-integration-preflight-codex-review03/snapshot-before.json).

## Đã khép kín

- Absolute storage path cho seed/server phân giải cùng đích; counterexamples traversal và another-run bị lexical guard từ chối. Đây là phân tích đường dẫn, chưa phải kiểm chứng realpath/junction hoặc filesystem isolation thực tế.
- AppRoot đã có scripts entrypoint; Windows lifecycle chuyển sang fork IPC với message shutdown có thật, chờ exit/deadline và force-kill khi cần. Launcher vẫn IMPLEMENTATION_REQUIRED.
- Profile đầu tiên đã chốt demo=false với base employee/admin có password hash; legacy sysadmin case BLOCKED/DEFERRED, admin smoke mới PROPOSED_NOT_IMPLEMENTED. Không còn dùng login fallback làm bằng chứng DB auth.
- JSON keys của check-database/backfill đã khớp source; field processed đã bỏ. Đây là sửa schema, chưa đủ post-backfill readiness proof nêu dưới.
- **PFI-03:** AST độc lập xác nhận 34 current tests, 0 mismatches ở identities/literal-login personas/DB skip đã đối chiếu. Ba documents tests tại dòng24/78/106 đã nhận inherited conditional skip. Step11 chọn đúng auth:15 và documents:78, expected2 executed-pass/0skip; citation/SourceViewer mapping đúng selector hiện tại. R08 provenance tiếp tục NOT VERIFIED/NOT READY, Cases/logout và test mới chưa triển khai không bị tính PASS. CLOSED ở phạm vi hồ sơ, không phải E2E PASS.
- PFI-04 tiếp tục CLOSED: giữ đúng giới hạn motion harness, mirror metadata43/47 và claim point-in-time. Không mở lại checkpoint UI/No-DB.

## PFI-01 — P1, PARTIAL: recipe ghi file và output/guard wiring

**1. Symlink không tạo quyền read-only.** Plan03 §2.3 nói các config dùng chung liên kết read-only và ngăn tuyệt đối ghi ngược; manifest chỉ có symlinks, không có cơ chế bảo vệ đó. `tsconfig.json` vẫn trỏ về repo. Next đang cài có thể tự điều chỉnh tsconfig và tạo `next-env.d.ts`: xem local guide `node_modules/next/dist/docs/01-app/03-api-reference/05-config/02-typescript.md`, implementation `node_modules/next/dist/lib/verify-typescript-setup.js:194` và `typescript/writeConfigurationDefaults.js:375`. Không khẳng định đã ghi file trong lượt này.

**Cần sửa:** copy các config có thể bị chỉnh sang appRoot thuộc run; khai báo generated files như appRoot/next-env.d.ts và cache là run-owned writes. Các source/dependency bindings dùng chung chưa có OS enforcement không được gọi read-only tuyệt đối. Nếu chưa triển khai, giữ isolation NOT VERIFIED và ghi acceptance preservation cho lượt offline được phép sau. Không tạo junction hoặc đổi ACL repo trong lượt sửa hồ sơ.

**2. reportsDir đã khai báo nhưng chưa được nối với runner.** Step09/10/11 vẫn chạy CLI tại repo với `--reporter=list`, không `--output`/owned config/reporter JSON. Config hiện hữu không đặt outputDir; Playwright đang cài mặc định dùng `test-results` (local source `node_modules/playwright/lib/common/index.js:587`, CLI flag tại `lib/program.js:207`). Khai báo reportsDir không tự đổi output destination; list stdout không tự tạo structured result để kiểm selection/skips/retries. Thiết kế Step08 cũng cần tách rõ stdout/stderr đích cụ thể.

**Cần sửa:** một proposed execution adapter contract chung: absolute outputDir + machine-readable result/reporter + stdout/stderr của từng child + actual exit, tất cả ở runRoot; stage bắt buộc kiểm implementation/guards/ownership trước mọi connect/write/run/cleanup. Kế thừa gate chung được, không cần lặp văn bản ở12steps. Các rollback hiện gọi trực tiếp clean-test-data hoặc cleanSyntheticTestData phải đi qua cùng gate/env. Cleanup script hiện catch/log lỗi mà không tự đặt exit nonzero; không coi exit0 là cleanup thành công. Không sửa runner/config/cleanup script cũ; ghi wrapper/verification chưa triển khai.

## PFI-02 — P1, PARTIAL: backfill bootstrap và readiness

**1. Backfill command vẫn thiếu server-boundary bootstrap.** Step07 chỉ preloads OS shim rồi chạy tsx CLI. Module `src/modules/rag/application/embeddings.ts:1` import `server-only`; `scripts/server-boundary.mjs` là resolver CLI cho marker đó, và package embed:backfill đã preload resolver này. Top-level node_modules/server-only/package.json không có trong checkout được kiểm; không có mapping thay thế nào trong command mới. Chưa chạy script nên đây là thiếu hợp đồng bootstrap theo source, không phải log runtime failure.

**Cần sửa:** dùng bootstrap tương ứng đã có, bỏ riêng env-file flags, ví dụ đề xuất `node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/embed-backfill.ts --fake`, với clean env + guarded DSN/storage và local installed imports. Đồng bộ prose/manifest; seed commands map imports theo dependency thực. Không import app/module để thử trong lượt preflight.

**2. ready>0/failed=0 chưa gắn với corpus đủ cho grounded smoke.** Plan03 không có bước hậu backfill xác nhận đúng seeded chunks/provider/model/1536/READY mà prompt Fix02 yêu cầu; rerun chỉ failed=0 cũng chấp nhận kết quả rỗng. Số ready>0 của batch không chứng minh tài liệu mà chat smoke cần đã sẵn sàng. Source embeddings.ts:52-57 chọn theo ai_processing_allowed, version INDEX_READY/ACTIVE, document/chunk ACTIVE, effective/expiry, external-provider eligibility và limit; không nên thay bằng mô tả chung về độ dài/định dạng.

**Cần sửa:** một post-backfill acceptance contract cho seeded corpus phục vụ smoke: expected document/version/chunk identities hoặc source-bound tập dữ liệu, provider=fake, model=deterministic-hash-v1, dimension1536, READY và đủ eligibility; fresh/rerun đều cần kiểm trạng thái này. `syntheticReadyVectorSpaces` hiện chỉ aggregate provider/model/count trên synthetic READY chunks, không tự kiểm đủ dimensions/corpus/eligibility. Nếu cần verifier mới, ghi PROPOSED_NOT_IMPLEMENTED và prerequisite của app/grounded smoke. Chỉ mô tả query/predicates, không chạy DB. Không thêm production verifier hoặc đổi seed trong lượt này.

## Preservation và điểm dừng

- 252/252 src files khớp checkpoint, không thêm/mất/đổi.
- 393 files được bảo vệ từ review01 và337 từ review02 không đổi; snapshot review03 bảo vệ424 files liên quan, không đổi sau review. Đây là phạm vi kê trong snapshots, không phải toàn bộ máy.
- AST/catalog, lexical path cases và20 Markdown file links của Plan03 đã kiểm; link existence không chứng minh mọi inline claim đúng. Không rerun author helper vì chúng ghi lại evidence cũ.
- 12steps đều executed:false. Không chạy DB/app/container, integration/test/build, migrate/seed, live AI, install, hoặc sửa source/config/e2e/R08/baseline/Gate/canonical state. Audit helper exit0 chỉ chứng minh các kiểm tra tĩnh/preservation hoàn thành, không phải Plan PASS.

Tiếp theo dùng [Fix03 prompt](PHASE7_LOCAL_INTEGRATION_PREFLIGHT_GEMINI_FIX_PROMPT_03.md) để sửa bốn điểm trên trong Plan04. Sau khi hồ sơ nhất quán, bước kế tiếp vẫn chỉ là adapter/guards + offline validation được cho phép riêng; review này không cấp quyền hạ tầng hoặc tích hợp.
