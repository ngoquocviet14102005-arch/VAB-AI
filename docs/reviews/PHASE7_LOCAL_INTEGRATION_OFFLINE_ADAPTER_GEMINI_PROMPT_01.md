# Prompt Gemini — Triển khai adapter/guards và kiểm chứng offline / Lượt01

Tiếp tục tại `D:\VAB AI`, giữ checkout/dirty tree. Đọc AGENTS.md, [Verdict05](PHASE7_LOCAL_INTEGRATION_PREFLIGHT_CODEX_VERDICT_05.md), Plan05, manifest/inventory preflight05 và SQL addendum `work/phase7/local-integration-preflight-codex-review05/step07b-corpus-query.sql`. Addendum thay query gốc Plan05: c.ordinal AS chunk_index, không có cột c.chunk_index. Không cần thêm vòng viết lại kế hoạch.

**Mục tiêu lượt này:** hiện thực adapter/guards độc lập và chứng minh hành vi offline. Chỉ ghi mã/hồ sơ mới trong `work/phase7/local-integration-offline-adapter01/` và report mới ở docs/reviews. Chưa promote vào scripts/, chưa thêm/sửa e2e/ thật, source/config/package/dependencies hoặc canonical state. Các tên scripts/... trong kế hoạch là vị trí tích hợp tương lai, không phải yêu cầu chỉnh checkout gốc ở lượt này.

## Phần cần hoàn thành

1. **Guard và plan builder:** parse/validate đúng DSN synthetic loopback15432/DB/user, APP_URL, runId; absolute paths, exact current runRoot/storage, chống traversal/foreign-run, realpath/junction khi ghi/dọn. Child env explicit allowlist, không đọc env/secrets thật hoặc kế thừa process.env toàn bộ. Tạo executable/args arrays shell=false, output/reporter/log/meta paths owned; paths có dấu cách vẫn một argument. Bootstrap dùng --import shim/boundary/tsx cùng process. Default chỉ tạo/kiểm plan; import module không spawn, connect hoặc ghi file ngoài output được gọi tường minh.

2. **Lifecycle module có dependency injection:** thiết kế fork IPC/child ownership journal/readiness/deadlines/shutdown→exit→force-kill fallback. Kiểm bằng fake child/fake clock/fake process adapter; không mở server, không gọi process kill thật, không bind port/HTTP readiness thật. Không coi PID từ một file đơn lẻ là đủ proof ownership. Startup fail/ownership chưa ghi nhận phải không cleanup tài nguyên của người khác. Không giả có shutdown ack nếu dùng server hiện hữu chỉ hỗ trợ shutdown message và exit.

3. **Corpus verifier contract:** copy SQL addendum vào work mới với provenance/hash; dựng pure row predicates và counts/artifact validation. DB transport được inject/fake; không tạo client/connect DB. Verify expected document/version/ordinal/linkage qua query, eligibility và vector value/metadata; fake nội bộ không đòi external permission. Dùng injected now, không cố định ngày hiện tại làm runtime policy. Counts finite nonnegative integers, failed=0, fresh/rerun policy, artifact path/current run/step provenance, missing/malformed/stale/foreign-run phải fail; không chỉ accept row hợp lệ. Không gọi static in-memory PASS là database readiness PASS.

4. **Result và preservation guards:** parse machine-readable Playwright fixture results bằng fake data; exact selected identities/counts, executed-pass, skipped0, retries/flaky/zero-selection fail, actual exits/runtime errors/cleanup failures được truyền thành failure. Không chỉ dựa list reporter hoặc exit0. Snapshot/hash và path-set delta phát hiện add/delete/modify ngoài allowlist, kể cả file vốn dirty giữ status modified. Dùng fixture files tự tạo dưới work mới để kiểm negative cases, không sửa file repo thật để thử guard. Cleanup DB assertion và owned-container operations chỉ là injected fake plans, không gọi Docker/SQL.

5. **Admin smoke proposal:** có thể soạn spec/config draft dưới work mới, dùng base admin có passwordHash/Profile B; giữ sysadmin legacy DEFERRED. Chỉ AST/syntax kiểm draft, không Playwright discovery/--list/run hoặc browser. Không sửa test/R08 cũ, không đổi baseline/threshold/skip để xanh. Cases/logout hoặc full API/audit journey vẫn chưa được nhận là covered.

## Kiểm chứng có ý nghĩa

Chạy syntax và các kiểm tra offline nhắm vào guards/lifecycle/verifier/results/preservation. Positive controls và negative witnesses phải kiểm hành vi fail thực, không chỉ so chuỗi với chính implementation. Tối thiểu gồm DSN sai host/port/DB, foreign/traversal paths, args path có dấu cách, env không được phép, foreign ownership, startup/shutdown timeout, corpus null/wrong version/status/dim/expired/future-effective, counts lỗi/stale/foreign-run, result skip/retry/zero-selection/nonzero exit, và file add/delete/modify trong fixture sandbox. Dùng fake adapters để xác nhận không có transport/process operation thật được gọi.

Giữ bằng chứng mỗi nhóm có command/actual exit/output/failure reason và manifest mapping; không nâng số lượng assertions thành coverage toàn diện. Modules có import side effects hoặc failure guard chưa hoạt động thì sửa trong work mới trước bàn giao. Không viết tests chỉ mirror implementation.

## Bàn giao và giới hạn

- Workspace mới: `work/phase7/local-integration-offline-adapter01/`; nếu đã có dùng revision tiếp theo, không ghi đè artifacts cũ.
- Report: `docs/reviews/PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_01.md`.
- Nêu rõ implemented+offline-verified / proposed / unverified runtime, mapping Plan05+Verdict05, files mới, evidence và phần tích hợp còn thiếu. Docker/pgvector/R08 vẫn UNKNOWN/NOT READY theo hồ sơ, không cần kiểm dịch vụ để đổi trạng thái.
- Baseline trước/sau: giữ252src và artifacts protected liên quan bằng SHA-256, phát hiện path additions/removals trong cây được bảo vệ; chỉ allow output mới được giao. Không đọc secrets/env thật, không scan nội dung private files. Giữ dirty tree, không reset/clean/stash/revert/branch/worktree/commit/push; không sửa ACL repo.
- Không cài/bật/tắt Docker/WSL/system/dependencies, không DB5432/15432/cloud/connect, migration/seed/backfill, app/server/browser/Playwright/build/broad suite/live AI, không subagent. Không thực thi runbook hoặc promote adapter vào scripts/e2e gốc. Hoàn thành offline implementation rồi dừng ở bàn giao Codex review; quyền hạ tầng và integration execution tách riêng.
