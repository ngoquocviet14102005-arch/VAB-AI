# Prompt Gemini — Local Integration Execution Packet / Lượt01, dry-run only

Tiếp tục tại `D:\VAB AI`, giữ checkout/dirty tree. Đọc AGENTS.md, [Offline Verdict06](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_CODEX_VERDICT_06.md), Plan05+Preflight Verdict05 SQL addendum và candidate-check.json của reviewer06.

**OA-01–05 đã CLOSED cho Revision06 + reviewer candidate**, không mở lại vòng sửa generic guards. Dùng đúng bộ candidate tại `work/phase7/local-integration-offline-adapter-codex-review06/reviewer-candidate/`: guard Step10 đã hiệu chỉnh exact canonical owned draft; các module khác giữ nguyên theo provenance. Không quay lại suffix match hoặc trộn guard instances làm private brand mất hiệu lực.

**Mục tiêu lượt này:** đóng gói các module đã đạt thành một execution packet work-owned, default dry-run, với binding/manifest/outputs/preconditions cụ thể để Codex review trước mọi bước hạ tầng/tích hợp. Chưa chạy DB/app, chưa cài/bật dịch vụ, chưa promote scripts/e2e gốc.

## Sản phẩm mới

- `work/phase7/local-integration-execution-packet01/` (nếu tồn tại dùng revision tiếp theo).
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_01.md`.

1. Copy candidate modules/SQL/draft với file hashes và source provenance. Điều chỉnh vị trí draft theo packet mới, giữ exact-path acceptance. Lifecycle/corpus/parser đã đạt phải giữ behavior; thay đổi cần thiết cho composition phải nêu rõ delta và recheck affected cases. Không refactor rộng.

2. Tạo entrypoint mặc định `--dry-run`: validate packet/context rồi xuất structured execution plan vào work packet. Không import app/source/test modules có side effects. Dry-run không spawn/fork/process kill, network/HTTP probe, DB/Docker hoặc tạo appRoot/junction/run resources. Nếu có execution option, lượt này phải từ chối rõ và không gọi transport; dry-run PASS không cấp quyền run.

3. Manifest tham chiếu13entries Plan05 (01–12 thêm07B), mỗi bước có implementation state, exact dependency, executable/args/cwd/clean env contract, inputs/outputs/actual-exit metadata, accepted identities và readiness/cleanup obligations. `executed:false` toàn bộ. Không tự gọi raw template là runnable nếu entrypoint/helper/config chưa có. R08 canonical vẫn NOT VERIFIED/NOT READY, không dùng stock Playwright thay R08.

4. Hoàn thiện **composition offline** bằng injected fake transports: context→guards→plan→step result→owned artifacts/counts/provenance→corpus gate→readiness→selection/result validation→cleanup→preservation. Định rõ ai tạo Step07 counts envelope current run/invocation, artifact path/schema, ai đọc ở07B; không hứa metadata tự xuất hiện từ script gốc. Stdout/stderr/JSON/meta routes explicit. Tests fake-only chứng minh dependency failure ngăn bước sau và cleanup chỉ tác động tài nguyên owned theo phase.

5. Map entrypoints thực/proposed: seed/backfill hiện có, verifier work-owned, isolated appRoot/server launch, Playwright profile và draft admin. Paths nonexistent hoặc bindings chưa triển khai phải BLOCKED/PROPOSED rõ. Không trỏ scripts/verify-backfill-readiness.mjs chưa tồn tại rồi gọi ready. Không sửa production scripts/config để làm packet hợp lệ.

6. Chuẩn bị recipe appRoot **trên hồ sơ**, gồm run-owned config copies/generated files, bindings/exclusions env, storage paths, ownership journal, output/report config và teardown. Chưa tạo appRoot/junction, chưa chạy Next. Admin draft vẫn PROPOSED; cần proposed discovery profile riêng nếu nằm ngoài testDir hiện hữu, không chạy --list/browser để xác nhận. Giữ base employee/admin Profile B, sysadmin DEFERRED, Cases/logout/full API-audit/live AI chưa được nhận covered.

7. Hồ sơ thực thi cuối: tách rõ implementation/dry-run evidence, prerequisite hạ tầng UNKNOWN/NOT READY và action cần người dùng cho phép riêng. Kế thừa quan sát cũ với timestamp/provenance, không ghi như vừa đo lại. Không cài/chạy dịch vụ để đổi UNKNOWN. Host5432 hoàn toàn OUT OF SCOPE; dedicated15432 là target synthetic trong phương án, chưa connect/start. Nêu phạm vi bước thật nhỏ nhất tiếp theo và stop/rollback theo ownership, chưa xin một quyền rộng cho toàn runbook.

## Kiểm chứng và bàn giao

Chạy syntax, `--dry-run` và targeted fake-composition tests. Kiểm output plan/args/env/identity/schema, failure propagation, stage gates, cleanup và path-set preservation. Recheck các controls/regression guards bị composition tác động; clean suite exit0, defective-module main-suite mutation FAIL+actual exit1. Lưu commands/actual exits/stdout/stderr/JSON, không gọi mock orchestration là integration PASS.

Trước/sau SHA-256+path-set bảo toàn252src cùng scripts/e2e/drizzle/config/canonical artifacts và dirty bytes, chỉ allow packet/docs mới. Không chạy trực tiếp helper ghi evidence lịch sử; copy/adapt/redirect outputs mới. Không đọc env/secrets thật hoặc private content scan.

Không DB5432/15432/cloud/connect, migrations/seed/backfill, Next/server/browser/Playwright discovery/build/broad suite/live AI, Docker/WSL/system/dependency install/start/stop, subagent, ACL changes, branch/worktree/commit/push/reset/clean/stash/revert; không promote scripts/e2e gốc. Hoàn tất execution packet dry-run rồi bàn giao Codex review. Quyền hạ tầng và integration execution vẫn tách riêng và chưa được cấp.
