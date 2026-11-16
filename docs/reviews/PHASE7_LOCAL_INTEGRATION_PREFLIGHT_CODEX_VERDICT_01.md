# Codex Verdict01 — Preflight tích hợp local / Plan01

11/11/2026, Asia/Saigon. Workspace `D:\VAB AI`.

**CHƯA READY để duyệt thực thi Plan01. PFI-01/02/03/04 OPEN ở phương án, mapping và độ chính xác hồ sơ.** Có tiến bộ về kiểm kê và nhận diện prerequisite DB/pgvector, nhưng runbook chưa đủ cách ly/tái lập và có các claim sai source. Chưa cấp quyền Docker/system install, DB, migration/seed, app hoặc R08. Không mở lại bất kỳ finding UI/No-DB đã CLOSED.

Review chỉ đọc source/config/docs, parse AST/JSON và kiểm metadata. Không chạy app/test modules, DB, browser integration, build hoặc migration. Bằng chứng mới ở `work/phase7/local-integration-preflight-codex-review01/review-audit.json`.

## PFI-01 — P1: runbook chưa bảo đảm cách ly và ownership

- Plan đặt vài `$env:*` trong shell hiện hữu rồi chạy `scripts/playwright-server.mjs` với cwd repo thật. Đây không phải env allowlist: các biến khác vẫn được kế thừa. Script gọi `next({dev:true,hostname,port})` không chọn isolated appRoot. Next đang cài có loadEnvConfig(dir) và guide xác nhận tự nạp `.env*`. Việc không tự ghi `.env` không ngăn đọc env thật. Seed còn mặc định ghi file vào `.data/storage` của cwd nếu thiếu OBJECT_STORAGE_LOCAL_ROOT. Không nên duyệt chuỗi này dưới nhãn “cô lập tuyệt đối”.
- Không có pre-command guard chặn DSN/APP_URL/port/storage ngoài run-owned targets, không root manifest loại env/private files, không xác minh URL trước migration/cleanup. Chỉ ghi mong muốn DATABASE_URL ở15432 chưa thay các guard đó.
- Container dùng tên cố định, rollback stop/rm theo tên mà không container ID/run label/ownership journal. Nếu startup không sở hữu container như dự kiến, cleanup chưa có điều kiện từ chối rõ. App Start-Process không lưu PID/child ownership, stdout/stderr, timeout/graceful shutdown cụ thể; manifest mong IPC ready nhưng Start-Process/direct node không tạo IPC như fork. Cleanup script xóa theo title/prefix, catch lỗi rồi chỉ log, không phải run-ID journal hoặc tín hiệu cleanup fail đáng tin cậy.
- Plan hứa mọi output vào work riêng, nhưng CLI --reporter=list và config hiện tại không cấu hình đầy đủ structured output/trace/exit collector theo run. Cần phân biệt thiết kế chưa triển khai với khả năng đang có.
- Option cài vector vào PostgreSQL18 và tạo DB trên5432 tác động cluster host đang được bảo vệ, ngoài phương án dedicated đã giao. Không ghép nó vào gói xin phép chạy synthetic15432. Có thể ghi OUT OF SCOPE thay vì đề nghị bật như lựa chọn tương đương.

**Cần sửa:** thiết kế explicit child-env allowlist + isolated appRoot/storage, run-owned DB/container/PID/paths, guards/readiness/cleanup/evidence và đánh dấu IMPLEMENTATION_REQUIRED cho launcher/adapter chưa có. Chưa viết hoặc chạy integration adapter trong lượt sửa hồ sơ này.

## PFI-02 — P1: bootstrap/data/auth readiness chưa đúng source

- Chỉ chạy `scripts/seed.ts` không tạo đầy đủ Phase5B org tree, assignments, policies, restricted groups hoặc sysadmin mà admin.spec.ts sử dụng. Chúng nằm ở `scripts/seed-phase5b.ts`/seed-data.ts. Catalog đề nghị sysadmin nhưng bootstrap chỉ base seed, nên precondition không nhất quán.
- Base seed tạo chunks mà không cung cấp vector/embedding provider/model; schema default embeddingStatus=PENDING. Chat test đầu yêu cầu STRONG grounded response và chính spec ghi “seed/backfill”. Runbook chưa có backfill fake/embedding readiness hoặc chứng minh một retrieval mode không cần bước đó. Không suy fake provider env tự làm mọi chunks READY.
- Demo auth=true trong development có offline fallback: credentials provider trả demoUser khi DB lỗi hoặc không có row; validateSessionUser cũng có catch trả tokenUser ở demo mode. Do vậy login thành công không tự chứng minh auth/session DB-backed. Mô tả Plan01 nói khi có DATABASE_URL sẽ refresh đầy đủ quyền là thiếu nhánh lỗi này. Cần profile/acceptance checks phân biệt demo fallback với integration thật, không sửa guard sản phẩm để ép kết luận.
- Nếu chọn DB-backed password login, cần mapping tài khoản thực: base seed có passwordHash cho các base personas; Phase5B sysadmin insert hiện không đặt passwordHash. Không chỉ đổi ENABLE_DEMO_AUTH=false rồi giả định sysadmin login được. Lập phương án account/fixture/seed hợp lệ, đánh dấu phần bổ sung chưa có là NOT READY.
- `check-database.mjs` xuất camelCase vectorAvailable/vectorInstalled/... và chỉ set exit1 khi exception. JSON boolean false không tự làm exit nonzero. Plan/manifest dùng `vector_available=true`, lại coi pre-migration check chứng minh vector đã kích hoạt. Tách fresh-cluster availability, post-migration schema/extension và post-seed/vector readiness, với đúng fields/expected predicates; exit0 đơn lẻ chưa đủ.
- `authorizeApi` trả403 với `{error:'You do not have permission.'}`, không có code PERMISSION_DENIED như plan. Origin validation ở từng route là nhánh khác. Guard smoke phải chứng minh đúng permission branch/audit, không nhận một403 sai origin là kiểm RBAC thành công.

## PFI-03 — P1: chưa nối được R08 và specs hiện tại với scope nghiệm thu

**Đã xác nhận bằng AST, không import specs:**34test hiện tại/8files, gồm26ngoài visual/capture +7visual +1capture. Đây là inventory source hiện tại, không chứng minh canonical identities/version của R08 đã accepted.

- Gate trỏ hồ sơ R08 vào outputs/...; outputs không tồn tại trong checkout được kiểm. Không tìm thấy entrypoint/manifest canonical R08 qua các file đã kiểm; Plan01 chưa dẫn được source/hash/identity mapping. `scripts/run-e2e.mjs` là launcher khác, fork kế thừa env và cleanup theo title; `run-full-suite.mjs` là offline Vitest runner, không phải bằng chứng thay R08. Giữ R08 provenance NOT VERIFIED nếu chưa truy được; không gọi direct Playwright CLI là chạy R08 đã accepted.
- Catalog tác giả có **9persona mismatches** khi so với literal login calls trong AST. Ví dụ admin overview ở e2e/admin.spec.ts:33 thực tế login sysadmin@demo.local, catalog ghi admin@demo.local. Parser dùng substring admin@demo.local trước sysadmin@demo.local nên khớp sai. Đây còn ảnh hưởng bootstrap, không chỉ typo.
- Step06 chạy chat.spec.ts không kiểm Cases hoặc logout. Cả3test bodies đều không có thao tác Cases/logout. Không được kết luận đầy đủ hành trình1 từ3/3 của spec này.
- Step08 grep `employee cannot|isolation|boundary` trên auth.spec.ts/documents.spec.ts chỉ chọn **1test**: employee cannot open the admin area. Không kiểm API403, tài liệu khác quyền hoặc audit như ma trận3hành trình đã hứa.
- Admin simulator test đang tìm nút “Chạy mô phỏng” và trace10bước; component hiện dùng “Kiểm tra truy cập” và render steps thực. Cần static compatibility map và phân biệt selector update với expected-behavior change. Không mặc định cho phép sửa e2e/R08 hay ép source về10steps để làm suite xanh. Các selector còn hợp lệ, như login accessible name “Đăng nhập an toàn”, cũng phải ghi đúng; không nhận mọi test cũ đều cần sửa.
- Cần exact case identities/counts, skip/retry policy và kế hoạch riêng cho coverage chưa có. Functional subset có thể là một run Phase7 được đề xuất mới, nhưng không được gắn mác full R08. Baseline cũ giữ nguyên.

## PFI-04 — P2: checkpoint/facts và bảo đảm chưa có chứng cứ

- Plan gọi scoped PASS lượt1/lượt2 là “PASS TOÀN DIỆN”, đổi nghĩa P6-03 thành auth/session của3danh tính, R2-02 thành module/mock isolation và R2-03 thành CSP nonce. Các verdict thực chốt runner false-PASS guards, Delegation keyboard/listener lifecycle và reduced-motion protocol/settlement. Sửa đúng nghĩa, không dùng chúng như evidence auth/CSP/integration đã đạt.
- “7visual tests chắc chắn diff100%” chưa được đo. Có thể dự kiến visual diff do redesign, không khẳng định tỷ lệ/kết quả. “workers1 + max-old-space4096 triệt tiêu hoàn toàn VirtualAlloc” cũng chưa có cơ sở; Gate ghi root cause chưa chứng minh. Có thể đề xuất giảm tải/đo resource và fail-fast, không đảm bảo hết crash.
- Binaries/filesystem observations không đồng nghĩa service capability đã xác minh. Review hiện thấy wsl.exe có trên PATH; điều đó không chứng minh feature/distro hoạt động, cũng không thể suy “WSL chưa cài” chỉ từ một lệnh thất bại. Docker CLI không thấy trên PATH là observation hẹp; Docker Engine NOT INSTALLED cần chứng cứ khác. Vector files không thấy ở các thư mục đã xem là filesystem observation, không phải truy vấn DB đã chạy.
- Mỗi observation cần timestamp/lệnh/source/result, phân biệt source default, observation và assumption. Port free là thời điểm quan sát, phải kiểm lại ở lượt thực thi. Không cần probe DB/service để lấp các UNKNOWN trong lượt hiện tại.
- Cài Docker Desktop hay sửa host PostgreSQL không phải quyết định kế tiếp nên xin duyệt khi launcher/seed/cases còn thiếu. Giữ prerequisite NOT READY, hoàn thiện một scope nhỏ có thể review trước. Không có quyền cài đặt được suy ra từ preflight.

## Phần được công nhận và bảo toàn

- Plan/manifest đánh dấu10steps executed=false; đã có phân loại dependency và nhận diện thiếu vector/Docker CLI như prerequisite cần làm rõ. Không có bằng chứng từ review này rằng lệnh tích hợp đã được chạy; reviewer tuyệt đối không chạy chúng.
-252/252source files khớp SHA-256 checkpoint reviewer03 lượt2, không thêm/mất/đổi.152artifacts checkpoint cũ vẫn nguyên bytes.393source/config/spec/script/migration/doc/artifact files liên quan được snapshot trước/sau review và giữ nguyên.
-24Markdown file links trong Plan01 tồn tại. Link existence và source hash không chứng minh command readiness hoặc đúng coverage.
-`review-static.mjs` chỉ parse AST/JSON/đọc file; output giữ34test identities,9persona mismatches, selection1test của grep và evidence state. Không chạy Playwright discovery, source modules, DB, Next hoặc npm scripts.

**Kết luận:** sửa Plan/manifest bằng preflight Fix01, chưa xin quyền cài Docker, sử dụng5432, seed/migrate hoặc chạy integration. Những prerequisite chưa có thể kiểm chứng an toàn ghi NOT READY/UNKNOWN; không cần cài hay chạy để hoàn thiện hồ sơ.
