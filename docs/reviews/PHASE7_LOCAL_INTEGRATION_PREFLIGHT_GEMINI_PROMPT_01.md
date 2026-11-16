# Prompt Gemini — Preflight tích hợp local có auth và DB synthetic

Tiếp tục dự án tại `D:\VAB AI`, checkout/dirty tree hiện tại, PowerShell; không tạo worktree. Thực hiện **kiểm kê chỉ đọc và soạn phương án thực thi cụ thể** cho lượt tích hợp local tiếp theo. Hoàn thành hồ sơ trong lượt này, không chỉ xác nhận checkpoint hoặc đưa kế hoạch chung chung rồi chờ.

**Phạm vi được giao lần này:** đọc source/config/scripts/tài liệu không chứa secrets, kiểm tra trạng thái môi trường an toàn và ghi hồ sơ mới. **Chưa được khởi động DB/app server, chạy R08, seed/migrate, gọi live auth/AI hoặc sửa sản phẩm.** Kế hoạch tích hợp chưa phải quyền thực thi các lệnh trong kế hoạch.

## 1. Kế thừa đúng checkpoint

Đọc:

- AGENTS.md; guide Next đang cài liên quan đến phương án build/server/testing, không suy API từ trí nhớ.
- `docs/reviews/PHASE7_PACKAGE06_ROUND02_CODEX_VERDICT_03.md` — checkpoint kỹ thuật cuối lượt2.
- `docs/reviews/PHASE7_PACKAGE06_CODEX_VERDICT_05.md` — checkpoint lượt1.
- `docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_05.md`.
- `work/phase7/package06-round02-gemini-fix02/round02-fix02-coverage-manifest.json` và audit độc lập trong `work/phase7/package06-round02-codex-review03/` khi cần đối chiếu.
- `docs/reviews/PHASE6_PROTOTYPE_ACCEPTANCE_2026-10-30.md`, phần liên quan trong `docs/reviews/PHASE6_GATE.md`, hồ sơ/manifest runner R08 đã được chấp nhận. Tự tìm đúng entrypoint/phiên bản từ source, không coi tên file có chữ R08 bất kỳ là runner canonical.
- Handoff compact và kế hoạch REV03 cũ chỉ để tra lịch sử; verdict mới và giới hạn thiết kế đã chốt được ưu tiên.

Gói6 lượt1/P6-01/02/03/04, lượt2/R2-01/02/03, Gói5, VisualFix07/R07-01/02 và F06 đều CLOSED trong phạm vi đã nghiệm thu. Không mở vòng Fix03 hoặc lặp harness No-DB. Các kết quả đó không phải authenticated integration, DB/Gate/deployment hoặc visual acceptance của người dùng.

Hai file audit metadata trong mirror lượt2 còn khác bản work đã được Verdict03 ghi rõ. Dẫn đúng phiên bản/hashes reviewer, không lặp claim47/47mirror khớp và không sửa/đồng bộ lại raw cũ trong lượt preflight này.

## 2. Kiểm kê điều kiện tích hợp — chỉ đọc

Tìm và đọc các entrypoints thực tế, tối thiểu:

- package.json/lockfile, cấu hình Next/Playwright, `scripts/playwright-server.mjs`, scripts kiểm chứng/cách ly hiện có.
- `e2e/auth.spec.ts`, `e2e/admin.spec.ts`, `e2e/documents.spec.ts`, `e2e/visual.spec.ts` và các specs khác thực sự được runner sử dụng.
- Runner R08, manifest accepted và các lớp bootstrap/env isolation/mock/service adapters mà runner gọi tới. Đối chiếu34canonical IDs với version hiện tại; không tự gọi cả34 là functional tests.
- Cấu hình/schema/migration/seed được version-control, synthetic fixtures và cách tạo tài khoản test. Chỉ đọc code, không import/execute module có side effects.
- Các dependency local mà hành trình cần: PostgreSQL, storage, scanner/parser, cache/queue nếu source thực yêu cầu; không tự thêm MinIO/NextAuth/OAuth hoặc dịch vụ suy đoán.
- Source login/session/logout, chat streaming, citation/SourceViewer, Cases/History và admin guards để biết hành trình thực đi qua boundary nào.

Có thể dùng các lệnh chỉ đọc để xem phiên bản/binary availability, danh sách container và cổng listen ở máy. Không connect/query DB, gửi HTTP request tới dịch vụ chưa được giao, inspect toàn bộ container env hoặc stop process/container. Cổng đang bận phải ghi owner/status nếu xác định được, không tự chiếm hoặc kill.

**Không đọc `.env`, `.env.local`, credentials hoặc giá trị env/session thật.** Đọc tên biến mà code yêu cầu và các template đã được xác nhận là mẫu; liệt kê tên/mục đích, không trích secrets. Không chạy script npm có thể tự nạp env, tự build/start/seed hoặc gọi mạng chỉ vì tên script có chữ check/preflight.

Mỗi kết luận ghi nguồn file/line hoặc lệnh chỉ đọc đã chạy. Phân loại rõ: ĐÃ XÁC NHẬN, SUY LUẬN CÓ CĂN CỨ, CHƯA BIẾT/THIẾU ĐIỀU KIỆN. Kiểm tra binary có mặt không đồng nghĩa dịch vụ khỏe; Docker có mặt không đồng nghĩa đã có DB/data phù hợp.

## 3. Soạn phương án chạy local cô lập để review

Đề xuất lượt thực thi nhỏ nhất đủ kiểm authenticated integration bằng dữ liệu synthetic. Phải cụ thể, nhưng chỉ viết lệnh dự kiến, **không chạy**:

### A. Môi trường và dữ liệu

- Checkout sản phẩm giữ nguyên; appRoot/runtime workspace cách ly nếu harness yêu cầu, không worktree và không copy secrets/git/private folders.
- DB/container/volume/data directory dedicated, bind loopback, port dự kiến và cách kiểm tra không trùng. Không dùng DB5432 hoặc dữ liệu người dùng hiện có. Nếu dự kiến15432 thì xác nhận trạng thái chỉ đọc và nêu điều kiện an toàn trước khi dùng; chưa được kết nối/khởi động trong lượt này.
- Env allowlist và config synthetic mới, không fallback về env thật. Liệt kê tên biến, nguồn synthetic dự kiến và guard từ chối host/DB ngoài phạm vi. Secrets test được sinh riêng ở lượt được cho phép, không lấy từ máy người dùng.
- Migration/seed nào cần chạy, entrypoint/schema nào được tác động, tài khoản/persona/data synthetic dự kiến. Mọi thay đổi dữ liệu chỉ ở DB dedicated khi được cho phép sau review.
- AI/embeddings/scanner/storage: boundary nào thật, boundary nào synthetic, ảnh hưởng tới kết luận. Ưu tiên không gọi paid/external AI. Nếu dùng fake response để test UI stream thì đúng schema/NDJSON và ghi rõ chưa kiểm chất lượng AI/RAG thật; không bypass production auth/permission guards.

### B. Hành trình và tiêu chí

Chọn smoke tích hợp tối thiểu, mapping với specs/capabilities thật:

1. Nhân viên: đăng nhập → session được xác lập → hỏi quy trình/response theo boundary đã khai báo → citation/SourceViewer → Cases/History → logout/session invalidation theo contract thực.
2. Admin có quyền phù hợp: overview → tổ chức/người dùng/chính sách → simulator với subject synthetic → delegation theo capability thật. An là subject được đánh giá, không mặc nhiên là admin operator.
3. Một kiểm tra từ chối quyền đại diện để xác nhận UI/API guards không bị nới bởi fixture. Không chỉ render shell đã inject user rồi gọi đó là auth integration.

Với mỗi bước: điều kiện, data IDs/persona, expected results có căn cứ, assertion/evidence dự kiến, dependency và NOT RUN/fallback nếu chưa sẵn. Không hứa queue/statistics/approval, tạo delegation có hiệu lực, kết quả AI hoặc trace cố định nếu source/data chưa hỗ trợ.

### C. R08, baseline và lệnh dự kiến

- Nêu exact command/flags/workdir/config của runner được tìm thấy. Không bịa cờ `--functional-only` hoặc một chế độ dry-run không tồn tại. Nếu runner không có chế độ phù hợp, ghi NOT READY và đề xuất phương án cho lượt được cho phép; chưa viết adapter hoặc sửa R08.
- Tách functional regression với visual diff có chủ đích của Phase7. Không hứa R08 toàn bộ PASS trên baseline Phase6 cũ sau redesign; không sửa threshold/skip/baseline hoặc nhận104ảnh fixture là baseline đã được duyệt.
- Chuỗi lệnh dự kiến từ chuẩn bị runtime, DB synthetic, migration/seed, build/start tới specs và cleanup; PowerShell quoting/workdir rõ, không chứa secret thật. Ghi precondition, expected exit, output directory, tác động và điều kiện dừng của từng lệnh.
- Liệt kê phần nào tái dùng ngay, phần nào cần setup/code mới, và phần setup/code đó chưa được phép thực hiện. Ưu tiên reuse runtime/harness đã được nghiệm thu.

### D. Ownership, chứng cứ và cleanup

- Mỗi run dự kiến có run ID/output riêng, source/script/config/data bindings, stdout/stderr/actual exit, exact test identities, browser/runtime/error collectors và cleanup evidence.
- Chỉ cleanup process/container/volume/data directory do run sở hữu, dựa trên identity/path đã kiểm. Không đề xuất lệnh xóa/stop diện rộng hoặc dừng process không rõ owner.
- Nêu cách giữ evidence thất bại, xử lý partial run và chặn restart/retry làm mất failure. PASS có phạm vi; chưa chạy thì không ghi PASS.

## 4. Bàn giao cụ thể

Tạo mới, nếu đã có dùng revision tiếp theo:

- `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_01.md`.
- `work/phase7/local-integration-preflight01/` chứa inventory/command observations, prerequisite manifest và preservation/link audit cần thiết; không copy lại cả kho bằng chứng lịch sử.

Tài liệu chính gồm kết quả kiểm kê, dependency mapping, trạng thái từng prerequisite, kế hoạch/lệnh cụ thể, expected coverage, rủi ro thực đã tìm thấy và đề nghị phạm vi thực thi kế tiếp. Tách rõ observation đã chạy với command chỉ soạn. Nếu runtime chưa sẵn, vẫn hoàn tất các phần đọc độc lập và ghi đúng thiếu gì; không dừng chỉ vì thiếu Docker/DB hay tự cài để vượt qua.

Kết luận phải giúp Codex review và người dùng quyết định một **phạm vi thực thi cụ thể**: services/ports/data/commands nào sẽ được tạo hoặc chạy, điều kiện dừng và cleanup. Không đặt câu hỏi xin phép chung chung trước khi hồ sơ có thể review; hoàn tất phần preflight được giao trước.

Đối soát source và các hồ sơ cũ liên quan bằng SHA-256 trước/sau, không chỉ count/size/git diff. Kiểm các file paths/inline references được dẫn tồn tại; link checker không được tự nhận kiểm mọi nội dung nếu chỉ kiểm Markdown links. Giữ kết quả raw/report/audit cũ nguyên bytes.

## 5. Ranh giới và điểm dừng

Chỉ preflight/soạn phương án. Không sửa source, dependency, runner R08, tests/baseline, CURRENT_STATE/backlog/Gate/prototype hoặc các checkpoint đã CLOSED. Không DB connect/start, container start/stop, seed/migrate, app server/build, npm test, browser integration run, live auth/logout/AI/cloud, dependency/system install, subagent, commit/push/reset/clean/stash/đổibranch/dừng process không owned.

Hoàn thành tài liệu và artifacts mới rồi bàn giao Codex review. Chưa thực hiện các lệnh trong kế hoạch hoặc tự mở giai đoạn tích hợp tiếp theo.
