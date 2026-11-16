# Prompt Gemini — Chuẩn bị bước kích hoạt local integration đầu tiên

Tiếp tục tại `D:\VAB AI`. Đọc `AGENTS.md` và các tài liệu sau:

- `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_09.md` — checkpoint mới nhất, có thẩm quyền thay các mô tả trạng thái cũ.
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_09.md`.
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_05.md` và `PHASE7_LOCAL_INTEGRATION_PREFLIGHT_CODEX_VERDICT_05.md` cùng thư mục, gồm SQL addendum.
- Manifest, entrypoint và composition trong `work/phase7/local-integration-execution-packet09/` khi cần đối chiếu implementation.

## Checkpoint giữ nguyên

Packet09 đã được Codex chấp nhận trong phạm vi offline. **EP-01/02/03 CLOSED**; OA/PFI/UI giữ đúng các phạm vi đã chấp nhận. Clean packet88/88, adapter57/57; các negative mutations và 23 binding/metadata probes đã được reviewer kiểm chứng. Không mở lại findings đã đóng, không tạo Packet10 hoặc chạy lại các suites chỉ để xác nhận lịch sử.

Accepted candidate là bộ tại `work/phase7/local-integration-offline-adapter-codex-review06/reviewer-candidate/`; Packet09 giữ nguyên sáu files đó. Canonical R08 vẫn `NOT_VERIFIED_NOT_READY`; DB-backed bot/journeys thật `NOT RUN`; appRoot recipe `PROPOSED`, sysadmin `DEFERRED`. Dry-run và fake composition chưa chứng minh transport thật hoặc runtime isolation.

## Mục tiêu lượt này

Chuẩn bị một đề xuất cụ thể cho **bước chạy thật nhỏ nhất tiếp theo**, để Codex review rồi người dùng có thể cấp quyền đúng hành động. Đây là bước chuyển từ offline packet sang chuẩn bị kích hoạt, không phải thêm một vòng sửa packet và cũng chưa phải lệnh thực thi runbook.

Chỉ đọc tĩnh các file liên quan và tạo hồ sơ mới. Không tự kiểm tra hạ tầng bằng lệnh runtime, không cài/bật dịch vụ, không connect DB hoặc chạy ứng dụng. Phân biệt rõ quan sát lịch sử, kết luận từ mã nguồn hiện tại và trạng thái chưa đo; mọi thông tin kế thừa phải ghi nguồn/thời điểm, không mô tả như vừa kiểm tra.

## Việc cần làm

1. **Đối chiếu đường đi từ Packet09 đến thực thi thật.** Liệt kê ngắn từng thành phần cần thiết: process transport, completion envelope/provenance, Step07 counts producer, SQL/corpus transport, appRoot materialization, lifecycle/readiness, Playwright discovery/reporting, ownership journal và cleanup. Mỗi mục chỉ rõ file/export hiện có, mức hiện thực (`OFFLINE_VERIFIED`, `IMPLEMENTED_NOT_RUNTIME_VERIFIED`, `PROPOSED_NOT_IMPLEMENTED`, hoặc `UNKNOWN`) và điều kiện còn thiếu. Không coi callback giả, argv data hoặc recipe là implementation thật. Nếu cần triển khai thêm bridge, nêu delta hẹp và nơi tạo mới work-owned; chưa viết bridge trong lượt này.

2. **Chọn đúng một bước thực tế nhỏ nhất.** Dựa trên dependencies và inventory lịch sử, ưu tiên một lần kiểm kê hạ tầng chỉ đọc trước khi đề xuất tạo tài nguyên. Ghi chính xác executable/arguments/cwd, dữ liệu trả về cần thu và điều kiện dừng. Không tự chạy những lệnh đó. Nếu không thể chốt executable path từ dữ liệu tĩnh thì ghi `UNRESOLVED` và mô tả cách xác định sau khi được cho phép; không bịa đường dẫn. Không gộp cài Docker, bật WSL/service, pull image, tạo container, migrate, seed, app và journeys thành một yêu cầu quyền chung.

3. **Viết hồ sơ cho bước được chọn.** Gồm mục đích, phạm vi đọc/ghi/network, prerequisites đã biết/chưa biết, commands cụ thể, outputs mới work-owned, tiêu chí PASS/BLOCKED/FAIL, stop condition và cleanup phù hợp tác dụng thực tế. Bước chỉ đọc không cần rollback giả tạo. Mọi hành động tạo tài nguyên trong các bước sau phải có run ownership và điều kiện dọn dẹp; không đưa vào phạm vi thực thi của bước đầu.

4. **Nêu ngắn thứ tự các chặng sau**, chỉ để người dùng hiểu còn gì trước DB-backed journeys: hạ tầng synthetic riêng → transport/bridge còn thiếu → xác minh DB/corpus → xác minh appRoot → app/journeys → cleanup/preservation. Đánh dấu các chặng chưa được phép và dependencies thật. Nếu hạ tầng không khả dụng, dừng và đề xuất lựa chọn; không tự đổi sang host PostgreSQL5432 hoặc dịch vụ cloud.

5. **Soạn một câu đề nghị cấp quyền cụ thể** cho duy nhất bước đầu đã chọn, kèm tác động dễ hiểu và danh sách commands tham chiếu. Chỉ lưu câu này trong hồ sơ bàn giao; chưa yêu cầu người dùng duyệt ngay trong phiên Gemini. Codex sẽ review nội dung trước. Không coi prompt này hoặc Verdict09 là quyền chạy các commands đó.

## Sản phẩm bàn giao

Tạo mới, nếu tên đã tồn tại thì dùng revision kế tiếp và ghi rõ:

- `docs/reviews/PHASE7_LOCAL_INTEGRATION_ACTIVATION_PROPOSAL_01.md` — ngắn, có đủ readiness gaps, bước đầu, commands, tiêu chí và câu cấp quyền.
- `work/phase7/local-integration-activation01/next-step.json` — biểu diễn máy đọc được cùng đúng bước đó: `executionAuthorized:false`, `executed:false`, prerequisites, commands, effects, outputs, stop conditions. Không tạo entrypoint có thể tự chạy proposal.
- `docs/reviews/PHASE7_LOCAL_INTEGRATION_ACTIVATION_GEMINI_REPORT_01.md` — delta mới, file links, giới hạn, kết quả kiểm tra tính nhất quán tĩnh và bảo toàn.

Không sao chép lại cả packet hoặc toàn bộ lịch sử. Đối chiếu commands trong prose/JSON nhất quán, JSON hợp lệ, đường dẫn outputs thuộc thư mục mới, và các nhận định implementation có file/export làm căn cứ. Không dùng test counts để tuyên bố readiness của hạ tầng.

## Bảo toàn và ranh giới

Giữ dirty checkout, source/config/canonical state, các packet/reports/reviewer evidence cũ. Reviewer09 có snapshot5628 protected files,252source; có thể dùng snapshot đó để đối chiếu các files đã liệt kê bằng SHA-256 đọc tĩnh, nhưng không chạy helper ghi vào reviewer09 hoặc author packet. Mọi evidence kiểm tra mới phải nằm trong activation01; lưu cả path-set additions ở các thư mục mã được bảo vệ nếu thực hiện preservation audit.

Không đọc `.env`/credentials thật hoặc quét nội dung riêng tư. Không sửa `src/scripts/e2e/drizzle`, config gốc, CURRENT_STATE/Gates/baselines; không promote draft. Không DB5432/15432/cloud/connect/network/HTTP probes, Docker/WSL/service/install/start/stop/pull, migration/seed/backfill, Next/server/browser/Playwright discovery/build/broad suites/live AI. Không subagents, ACL changes hoặc git mutations/branch/worktree/commit/push/reset/clean/stash/revert.

Hoàn tất hồ sơ rồi **dừng và bàn giao Codex review**. Không tự thực thi bước đầu, không nâng R08 và không tuyên bố integration PASS.
