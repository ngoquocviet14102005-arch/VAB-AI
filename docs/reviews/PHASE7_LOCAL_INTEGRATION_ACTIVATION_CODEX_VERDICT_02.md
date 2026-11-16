# Codex Verdict02 — Activation Proposal02 + reviewer addendum

14/11/2026, Asia/Saigon. Đầu vào: [Proposal02](PHASE7_LOCAL_INTEGRATION_ACTIVATION_PROPOSAL_02.md), [Report02](PHASE7_LOCAL_INTEGRATION_ACTIVATION_GEMINI_REPORT_02.md), `activation02/next-step.json` và Verdict01. Chỉ review file/parse/hash, không chạy discovery.

**CHẤP NHẬN hồ sơ STEP-00 để người dùng xem xét cấp quyền, theo Proposal02 kết hợp reviewer addendum dưới đây và [reviewed-next-step.json](../../work/phase7/local-integration-activation-codex-review02/reviewed-next-step.json). Không chấp nhận raw Proposal02 như hợp đồng chạy độc lập.** Chưa cấp quyền và chưa thực thi. Không cần thêm vòng Gemini sửa hồ sơ.

EP-01/02/03 của Packet09 và các accepted OA/PFI/UI giữ nguyên đúng phạm vi. R08 vẫn NOT_VERIFIED_NOT_READY; DB-backed journeys thật NOT RUN.

## Kết quả review

- ACT-01: Proposal02 đã cố định named pipe local, tái sử dụng executable đã resolve, nêu env Docker riêng. Phần `{isolatedCleanConfigDir}` chưa được bind và chưa có write/read boundary cụ thể; reviewer đã chuẩn bị một config `{}` riêng không chứa credentials và bind absolute path trong reviewed plan. Không sửa author files.
- ACT-02: Đã có timeout cho cả7commands, query TCP `ErrorAction Stop`, phân biệt queryStatus, partial results và SKIPPED. Bốn command strings PowerShell ban đầu parse tĩnh không có lỗi; không evaluate/execute chúng. Reviewer bổ sung completion/output validation, lỗi version/spawn, timeout/error reasons và cách xử lý output thiếu/sai schema; không coi endpoint timeout là bằng chứng daemon tắt.
- ACT-03: Core mapping/corpus callback, disk-backed counts-store gap và roadmap bridge-before-resources đã được sửa. Còn các tên minh họa sai `pollReadiness`, `recordSpawn`, `recordExit`; reviewer đính chính bên dưới, không coi đây là lỗi Packet09.
- ACT-04: Timestamp lịch sử đã đúng2026-11-11T05:21:00Z và có author preservation evidence. Reviewer kiểm độc lập **5628 protected files,252source,0changed/deleted,0added code paths** trong src/scripts/e2e/drizzle. Author helper in thông báo Passed nhưng không set failure exit khi preservation dirty; vì vậy reviewer dựa vào hash audit độc lập và các arrays thực tế, không dựa thông báo đó.

[Static audit, author hashes và preservation](../../work/phase7/local-integration-activation-codex-review02/static-review.json). Tập5628 là snapshot reviewer09, không phải toàn filesystem; các bàn giao02 được lưu hash riêng. Không chạy lại offline suites hoặc helper ghi vào evidence cũ.

## Reviewer addendum có hiệu lực

Khi có khác biệt, reviewed plan và addendum này thay các phát biểu tương ứng trong raw Proposal02/Report02; phần còn lại giữ nguyên.

1. **Scope duy nhất:**7command slots kiểm kê CLI/local daemon IPC/TCP metadata/registry/cache. Resolve bằng `where.exe` và fallback leaf-file check; các lệnh Docker dùng cùng absolute `docker.exe`, shell:false. Không chạy `.bat/.cmd`, không paste shell prose có `$variables` vào outer PowerShell. Timeout mỗi lệnh5–10giây như manifest; PATH miss được chuyển sang fallback, còn lỗi bắt buộc phải ghi rõ và dừng.

2. **Config/env:** Docker config đã được reviewer chuẩn bị offline tại `work/phase7/local-integration-activation-codex-review02/empty-docker-config/config.json`, nội dung `{}` và hash trong reviewed plan. STEP-00 chỉ đọc config này, không đọc user Docker config/credentials; verify hash trước/sau. Tạo child env mới từ các biến Windows cần thiết được liệt kê trong resolutionContract, không kế thừa DOCKER_* ngoài DOCKER_CONFIG đã bind. Không stringify null thành giá trị env. Không còn unresolved config placeholder. Chưa chạy Docker để chứng minh hành vi runtime.

3. **Endpoint và kết quả:** Chỉ `npipe:////./pipe/docker_engine`; không dò endpoint khác hoặc đổi context/mode. Pipe không có chỉ chứng minh endpoint đó không khả dụng, không suy Docker không cài hoặc bắt buộc đổi chế độ container. Giữ actual exit/stdout/stderr/signal/timeout. Bắt buộc parsed server metadata hợp lệ; exit0 đơn thuần không đủ. Lỗi version/spawn/output thiếu cũng ngăn daemon query hoặc overall PASS theo chặng tương ứng.

4. **TCP:** Chỉ đọc local listening table, không connect DB/HTTP hoặc mở port. Query và completion phải thành công, JSON schema phải hợp lệ; missing fields/error/timeout không phải cổng rảnh. Không có listener là quan sát tại thời điểm đo; không chứng minh isolation hoặc bảo đảm bind sau này. Host5432 chỉ ghi metadata, không can thiệp. Registry/cache là informational, không chứng minh symlink capability/browser launchability.

5. **Outputs:** STEP-00 chỉ ghi [discovery-results.json](../../work/phase7/local-integration-activation-codex-review02/discovery-results.json) trong reviewer02 (file này **chưa được tạo**). Không ghi vào author02 hoặc evidence cũ. Ghi đủ7slots kể cả SKIPPED khi dừng; kết quả lỗi/timeout không đổi thành exit0. Không ghi env values nhạy cảm. Nếu không lưu được kết quả thì báo FAIL trực tiếp. Config và hồ sơ reviewer đã được chuẩn bị ở lượt review, không phải resource runtime cần rollback.

6. **Implementation corrections:** Lifecycle hiện có `ServerLifecycleManager.startServer/stopServer`, readiness checker là dependency `checkReadinessFn`, không có symbol `pollReadiness`. Journal có `registerChild/registerContainer/isChildOwned/isContainerOwned`, không có `recordSpawn/recordExit`. Persistent journal còn thiếu. Không thay accepted modules để làm đúng prose. Bridge/ownership/cleanup vẫn cần review trước mọi container; không có quyền tạo resource trong STEP-00.

## Quyết định và bước tiếp theo

ACT-01–04 **CLOSED cho hồ sơ02 + reviewer addendum này**, không phải chứng nhận runtime. Cần người dùng cho phép riêng STEP-00 trước khi thực thi vì phạm vi hiện có vẫn chỉ cho chuẩn bị/review offline; proposal chưa phải sự đồng ý chạy discovery.

Nội dung cấp quyền cụ thể: cho Codex thực hiện duy nhất STEP-00 theo reviewed plan — tìm Docker CLI, đọc phiên bản và truy vấn local named pipe đã chốt, đọc bảng TCP/registry/cache, lưu một JSON reviewer-owned; không cài/bật/tắt dịch vụ, không pull image/tạo container, không kết nối PostgreSQL, không migrate/seed/backfill, không chạy app/browser/journeys, không thay source/config/canonical/git. Hoàn tất hoặc BLOCKED thì dừng và báo kết quả, không tự chuyển chặng.
