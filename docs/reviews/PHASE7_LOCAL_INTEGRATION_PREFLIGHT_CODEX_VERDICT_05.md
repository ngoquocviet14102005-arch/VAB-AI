# Codex Verdict05 — Preflight Plan05 và SQL addendum của reviewer

11/11/2026, Asia/Saigon. Workspace `D:\VAB AI`. Review tĩnh; không chạy tích hợp.

**CHẤP NHẬN gói thiết kế gồm Plan05 + SQL addendum bên dưới cho bước triển khai/kiểm chứng offline tiếp theo. PFI-01/02/03/04 CLOSED ở phạm vi hồ sơ preflight.** DB/app/R08 integration vẫn NOT READY/NOT RUN; chưa cấp quyền cài hạ tầng hay thực thi runbook. Không diễn giải verdict này là runtime isolation hoặc E2E PASS.

Đầu vào: [Plan05](PHASE7_LOCAL_INTEGRATION_PREFLIGHT_AND_EXECUTION_PLAN_05.md), [manifest](../../work/phase7/local-integration-preflight05/command-plan-manifest.json), inventory và static proofs cùng thư mục. Kết quả độc lập: [review-audit.json](../../work/phase7/local-integration-preflight-codex-review05/review-audit.json), [helper](../../work/phase7/local-integration-preflight-codex-review05/review-plan.mjs), [snapshot](../../work/phase7/local-integration-preflight-codex-review05/snapshot-before.json).

## Điểm được đóng

- **PFI-01:** hợp đồng preservation giữ bytes của dirty baseline, không đòi git status sạch. Copy configs/run-owned writes, common gate, output/reporter paths và spawn args array shell=false đã nêu cụ thể. Đây là thiết kế chưa triển khai; shared bindings chưa có OS read-only enforcement.
- **PFI-02:** bootstrap Step07 đã thống nhất manifest/inventory/prose, dùng OS shim + boundary + --import tsx trong cùng process. Corpus contract đã có document/version/ordinal/linkage, eligibility, non-null vector/value dimension và counts artifact Step07 →07B. Query được hiệu chỉnh tên cột theo addendum bắt buộc dưới đây.
- **PFI-03/04:** giữ CLOSED theo phạm vi trước. Catalog34current tests, inherited skips, Profile B/base personas, sysadmin deferral, citation mapping và R08 provenance NOT VERIFIED được giữ; không mở lại các checkpoint UI/No-DB.

## SQL addendum bắt buộc — thay riêng query Plan05 §2.3.A

Schema tại `src/modules/database/schema.ts:311` và migration `drizzle/0000_phase_1_foundation.sql` định nghĩa **ordinal**, không có cột chunk_index. Query gốc Plan05 dùng c.chunk_index trong SELECT/ORDER BY nên chưa khớp schema.

Reviewer cung cấp [step07b-corpus-query.sql](../../work/phase7/local-integration-preflight-codex-review05/step07b-corpus-query.sql), **chỉ là proposal, chưa chạy**, để tránh thêm một vòng viết lại hồ sơ cho lỗi tên cột này:

- Dùng `c.ordinal AS chunk_index`; chunk_index là DTO alias cho predicate hiện tại.
- Filter `c.ordinal = 0`, order theo c.ordinal.
- Giữ expected document/version và join document/version/chunk đúng linkage.
- Giữ fields trạng thái/thời hạn/vector cho predicate đánh giá sau query; query trả row không tự đồng nghĩa READY.

**Thứ tự áp dụng khi triển khai:** Verdict05/addendum này thay query gốc; các phần đúng của Plan05 và manifest được kế thừa. Plan05 gốc và evidence tác giả giữ nguyên. Chấp nhận ở đây áp dụng cho gói có addendum, không phải SQL gốc đứng riêng. Không cần Plan06 chỉ để chép lại query này.

## Kiểm chứng và giới hạn chứng cứ

- 252/252 source files không thêm/mất/đổi. Các tập bảo vệ review01/02/03/04 gồm393/337/424/438files không đổi; snapshot review05 bảo vệ456files liên quan không đổi.
- Đối chiếu AST catalog34tests:0 mismatches ở fields được kiểm.36 Markdown file links Plan05 tồn tại.
- Đánh giá lại độc lập function predicate thuần và literal fixtures trong VM, không import module tác giả hay ghi evidence cũ: **9/9** đúng, gồm8negative records và1valid record. Không phải kết quả SQL/DB verifier.
- Static schema binding phát hiện cột sai trong query gốc; addendum dùng các cột chunks có thật, alias ordinal đúng. Không có SQL parse/execution proof trên DB.
- counts.failed là điều kiện orchestration riêng, không nằm trong row predicate9cases; linkage còn dựa vào SQL join. Không gọi9cases là proof toàn bộ verifier17điều kiện. Lượt implementation phải kiểm cả row predicate, counts/schema/run identity và error propagation.
- Author preservation helper kiểm hashes của các file đã liệt kê; chưa enumerate mọi path mới để chứng minh không có additions ngoài allowlist. Hợp đồng thiết kế đã yêu cầu điều đó; implementation cần đối chiếu cả tập đường dẫn, không chỉ hash entries cũ. Author equality checker không đọc prose; reviewer đã tự đối chiếu command trong prose. Đây là giới hạn checker, không mở thêm vòng preflight.
- 13manifest entries đều executed:false. Không DB/app/container, seed/migrate/backfill, Playwright/build/integration suite, live AI, system/dependency install hoặc chỉnh source/config/R08/Gate/canonical state.

Bước tiếp theo dùng [prompt adapter offline](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_PROMPT_01.md). Lượt hiện tại chỉ bàn giao thiết kế và prompt; chưa triển khai adapter, chưa sửa scripts/e2e gốc, chưa chạy hạ tầng/tích hợp.
