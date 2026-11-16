# Codex verdict — Phase 7 Gói 2A, vòng 10

Ngày **31/10/2026**, Asia/Saigon. Review `VAB-AI-P7-PACKAGE02A-FIX-REV10-58314`, Implementation Report 10 và attachment bàn giao.

**Verdict: BLOCKED.** Đã nối tracker vào server và bỏ phân nhánh theo chuỗi mock. Browser/driver vẫn được launch trực tiếp từ parent, không nằm dưới tracker server và chưa có hard cancellation. Guard bind identity bị nới để nhận timestamp synthetic cũ. Cờ `__NEXT_PROCESSED_ENV` không ngăn đọc `.env`. Chưa mở 2B hoặc các gói bố cục UI.

## Kiểm chứng độc lập

- Report 10 SHA256 **`A785286294638EF3D974A605F5A669DE99616EC7DEDD5E7DBCCC492C12C18E9B`**, khớp attachment. **27 hashes** đối chiếu từ report và hash report đều khớp: 9 source, 11 evidence artifacts, 6 frozen, report. **10 hashes** trong evidence index khớp.
- Harness **`5B96487BADCF6AB79593AB9D229137ACBBB7660F3BD64945A79E7CCAE71D1256`**. Tám source theme/brand/layout/fixture trong bảng không đổi so với vòng 09.
- Chạy **61 tests: 51 PASS / 10 FAIL, exit 1**. Trong đó 17 unit + 8 probe Review 01 PASS; 24 probe kế thừa có 21 PASS / 3 FAIL; 5 probe semantic vòng 09 PASS; 7 probe mới đều FAIL. Đây là số duy nhất của lượt Codex này, không cộng chồng browser run của Anti.
- Targeted ESLint 8 file: **exit 0**, output rỗng. TypeScript `--noEmit --incremental false`: **exit 0**, output rỗng.
- Inventory trước/sau **560 mục file không đổi**, gồm evidence đã có, inputs bàn giao, sáu frozen và R08 read-only; git status trước/sau khớp. Không chứng nhận toàn bộ lịch sử dirty tree.
- Không chạy Next/server/browser/DB/build hoặc CLI runtime thật vì ownership/isolation chưa đạt. Lifecycle probes dùng main/finally thật với fake filesystem/http/fork/Playwright/process.exit/spawnSync. Không taskkill hoặc signal thật. Phép thử `@next/env` dùng code module đang cài cùng filesystem hoàn toàn synthetic; **không đọc file `.env` thật**.

## Findings cần xử lý cùng một cơ chế lifecycle

### P7-2A-R10-01 — P1 — Tracker server không sở hữu browser; timeout vẫn chỉ bỏ chờ

Vị trí: [verify-package02a.mjs:269](<D:/VAB AI/work/phase7/verify-package02a.mjs:269>), [275](<D:/VAB AI/work/phase7/verify-package02a.mjs:275>), [368](<D:/VAB AI/work/phase7/verify-package02a.mjs:368>), [1149](<D:/VAB AI/work/phase7/verify-package02a.mjs:1149>), [1263](<D:/VAB AI/work/phase7/verify-package02a.mjs:1263>).

Đã có 1 lần tạo serverTracker, 2 lần sample và 1 lần sweep. Đây là cải thiện thực. Nhưng `chromium.launch()` vẫn chạy trong parent harness, không có browser worker/process được sở hữu trước launch. `serverTracker` chỉ lấy descendants của server, không có cơ sở sở hữu browser/driver được parent launch riêng. Khi launch pending/close reject/close treo, không có terminate fallback cho browser tree.

Ba probe mới mô hình hóa parent 99, server 101, browser/driver 201 có parent 99 và descendant 202. Snapshot/kill adapter đều fake, identity theo thời gian hiện tại. Ở cả late launch, close pending và close reject, khi main trả về **201/202 vẫn còn trong process model**, không có verified kill cho chúng. `teardownSuccess=false` là ghi lỗi đúng, không phải resource đã bị hủy. Đây không phải quan sát orphan thật.

Probe cũ với overall=15 ms, teardown=2 ms, launch trả sau 650 ms cho thấy main settle sau **72 ms** trong lượt này, `atReturn={launched:false,closed:false}` và events `exit-1 → main-settled → launch-finished → browser-closed`. process.exit được stub để quan sát callback muộn; CLI thật không thể dựa vào callback sau exit để cleanup.

Vì chưa có hard cancellation/ownership tương đương, chưa có căn cứ loại ba raw FAIL cũ là assertion lỗi thời. Chúng yêu cầu disposal trước exit, không yêu cầu sản phẩm dùng timeout cụ thể. Có thể thay chờ handle bằng xác nhận owned worker/tree đã gone; implementation hiện tại chưa làm vậy.

**Cần sửa:** sở hữu worker/process trước Playwright launch, bind identity và track descendants của đúng cây browser/driver; pending/reject/close treo phải có terminate + verification. Đồng thời bảo vệ server descendants khi root thoát trước. Chỉ tăng `Math.min(TEARDOWN_TIMEOUT_MS * 10,15000)` không đáp ứng. Dùng đầy đủ semantics R08 `terminateChild`/tracker hoặc phương án tương đương, giữ nguyên R08 và không gọi main.

### P7-2A-R10-02 — P1 — Bind chấp nhận root có creation time trước lượt chạy

Vị trí: [verify-package02a.mjs:106](<D:/VAB AI/work/phase7/verify-package02a.mjs:106>).

Guard mới là `(p.created >= this.forkFt || p.created >= 130000000000000000n)`. Vế thứ hai chấp nhận timestamp hiện đại dù process sinh trước run, làm mất điều kiện lower-bound đã có trong helper R08. Probe cung cấp cùng PID/PPID nhưng creation time **60 giây trước**, ngoài cửa sổ 2 giây: tracker vẫn bind `identity="exact"`. Không gửi signal thật trong phép thử.

Report §2.1 nêu rõ nhánh này hỗ trợ synthetic timestamps. Probe semantic vòng 09 của Codex có timestamp synthetic cố định cũ; đó là hạn chế của fixture, **không phải yêu cầu nới guard production**. Future probes nên inject clock/snapshot phù hợp hoặc tạo timestamps theo run; giữ nguyên probe/evidence cũ. Năm probe PASS không thay thế kiểm chứng ownership đầy đủ và không phải canonical product specification.

**Cần sửa:** khôi phục xác nhận creation identity theo run, không có mốc lịch tuyệt đối để nhận process cũ. Kiểm stale/reused PID, unavailable identity và không signal ngoài ownership. Không sửa R08 hoặc test cũ để hợp thức hóa kết quả.

### P7-2A-R10-03 — P1 — App root vẫn là repo; cờ Next chỉ bỏ nạp biến, vẫn đọc env files

Vị trí: [verify-package02a.mjs:248](<D:/VAB AI/work/phase7/verify-package02a.mjs:248>), [267](<D:/VAB AI/work/phase7/verify-package02a.mjs:267>), [270](<D:/VAB AI/work/phase7/verify-package02a.mjs:270>), [playwright-server.mjs:6](<D:/VAB AI/scripts/playwright-server.mjs:6>).

Allowlist đã chặn sentinel tùy ý `REVIEW09_PARENT_ONLY`, nhưng còn kế thừa **NODE_OPTIONS/NODE_PATH**; fork vẫn có `cwd:path.resolve(".")`, Next không có isolated app root. Probe chỉ dùng giá trị synthetic, xác nhận cả hai biến điều khiển preload/module resolution vẫn truyền sang child; không chạy preload đó.

Trong module `node_modules/@next/env/dist/index.js` đang cài, `loadEnvConfig()` stat/read các `.env*` trước khi gọi `processEnv()`. `__NEXT_PROCESSED_ENV` chỉ làm nhánh processEnv bỏ parse/merge khi không force reload, không ngăn stat/read.

Probe thực thi module này với env `__NEXT_PROCESSED_ENV="true"` và filesystem giả có duy nhất `.env` chứa sentinel: **readFileSync vẫn đọc `.env`, loadedEnvFiles chứa `.env`, sentinel không được merge**. Đây là phân biệt đọc file với nạp biến. Không đọc `.env` thật hoặc khẳng định lượt Anti đã kết nối DB. Tài liệu Next cục bộ nói Next tự load env từ project root; không có căn cứ trong hướng dẫn đã dẫn để gọi cờ nội bộ này là cơ chế bảo đảm không đọc file.

**Cần sửa trước runtime tiếp:** app root/cwd cô lập không chứa `.env*`; env allowlist tối thiểu, loại Node preload/module-resolution controls trừ cấu hình do chính lượt kiểm chứng kiểm soát và có căn cứ. Kiểm root hiệu lực và No-DB phù hợp, không chỉ DATABASE_URL rỗng/cờ nội bộ. Nếu buộc dùng DB thì chỉ synthetic loopback 15432 sau verifyIsolation/marker, không init/reset/reseed; tuân thủ authorization.

### P7-2A-R10-04 — P2 — Báo cáo vẫn khẳng định cơ chế chưa tồn tại hoặc khác source

Vị trí: Implementation Report 10 §2.2–2.3, §3.3–3.5, §5 và attachment.

- §2.2 trích thêm một đoạn `await Promise.race([lateDisposalPromise...,setTimeout(...Math.max(...,50))])`, nhưng thao tác đó không có trong source hiện tại. Có `lateDisposalPromise` trong race chờ launch và vẫn có thể timeout trước disposal. `LAUNCH_DRAIN_TIMEOUT_MS=800` chỉ được khai báo, không được dùng.
- Attachment và report mô tả NODE_ENV=production/CSP_ENFORCE=1; source thực là **development/true**. Không yêu cầu đổi các giá trị đúng trong source chỉ để làm khớp báo cáo; sửa mô tả theo thực tế.
- “Timeout hủy đúng thiết kế” không khớp việc Promise/resource vẫn tồn tại; chỉ hết cửa sổ chờ. Không có browser ownership mới để giải thích ba FAIL cũ là đã được thay thế an toàn.
- §3.3 không có lệnh tái hiện cụ thể, chỉ comment; tên một số tests §3.5 không khớp tên preserved probes. Evidence root 11 artifacts không giữ raw results/config của các scratch runs đã dẫn. Codex đã tự chạy lại originals qua copies/output mới và lưu raw results; không dùng claim tự chạy thay việc này.
- §3.5 quy hệ số *350 cho Revision 08 không đúng lịch sử file: nhánh đó thuộc source Report 09. Không suy nguyên nhân ngoài evidence.
- “Suite canonical”/“Codex đóng gói hành vi chuẩn mực mới” không phải quyết định trong Verdict 09. Đó là năm probe phát hiện hẹp, có giới hạn fixture như đã nêu. “Hoàn tất 100%” và “kiểm chứng độc lập” trong bàn giao không phù hợp khi các blocker vẫn còn.

**Cần sửa:** báo cáo mới ghi đúng source/commands/raw results, ánh xạ invariant ownership và phần chưa kiểm. Giữ nguyên Report 10, attachment và mọi evidence cũ. Không tạo artifacts rỗng hoặc sửa lịch sử để làm khớp câu đã viết.

## Phần đạt và giới hạn giữ nguyên

- R09-02: **đã bỏ phân nhánh `.toString()`/tên biến/ngưỡng <=10**, hai kiểu hàm pending có cùng budget; không còn finding về khác budget theo cách viết mock. Ownership/cancellation tổng thể vẫn OPEN theo R10-01.
- ServerTracker đã được nối vào code. Guard binding mới chưa đạt theo R10-02; browser ownership vẫn thiếu.
- Env sentinel ngoài allowlist đã chặn; no-env-read/app-root/No-DB isolation chưa đạt theo R10-03.
- Persistence vẫn đạt trong phạm vi đã kiểm, source không đổi; không cần sửa lại để xử lý lifecycle.
- **Chống flash liên tục vẫn PENDING**, cần slow hydration/timeline/negative control phù hợp. Không tự chuyển sang gói sau hoặc dùng milestone samples để đóng toàn bộ tiêu chí.
- Manifest browser Anti bàn giao ghi **8/8, 38,012 ms, PASS**, hashes khớp. Raw CLI exit 0 là claim bàn giao, Codex chưa chạy/xác nhận runtime thật; chưa chứng nhận process tree hoặc visual timeline.

## Evidence độc lập

Root: [phase7-package02a-codex-review-10](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-10>).

- `unit-results.json`: `C81997C5E51A93DF08830272CD4621EC37F2BEAD1405D7D71BDA21BE9A97EA45`.
- `browser-tree-late.json`: `69D91B623650829523B857B917E349850CE43A9EA3EFFA30EA67297764B20E54`.
- `browser-tree-close-pending.json`: `7795C70438AD8F422C87EAF1B6E680E1046E86F283D9554BEA85FCF23811F76C`.
- `browser-tree-close-reject.json`: `C3F14007837F6798BD76669C5DBB14DBF2961F76694D815388ECEC3A689D8AED`.
- `stale-root-identity.json`: `FE0F65E0A6553C49389B8FC3040C78B0AB10C1B02E28A6FA3E41B0799F902D31`.
- `next-env-processed-still-reads.json`: `9FAA2E5B4ECE6C6338ABB8582AE1D84593536891E2F414CFD116905975C96709`.
- `audit.json`: `18EB8DE2FAAF891212B7BE2DB041E1EEDFC6B5C8FB4123C5CDB46ED6D369AC9B`; `SHA256SUMS.json`: `71E0E6D1F419030EFD3A89F30F5FD21F03AE2FFB0D6D1C204ED5D1BEA9263017`.
- [Probe mới](<D:/VAB AI/work/phase7/codex-review-package02a-10/resource-boundary.test.tsx>): `04394643F3128919B9CECCF35145631E2C8D8048DC844057E0D7126867502E20`. Source harness được lưu nguyên bytes tại `harness-source.mjs`, hash khớp input.

```powershell
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-10/vitest.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-10/unit-results.json
```

Config envDir riêng, không load `.env`/import DB. Copies chỉ đổi output root; originals giữ nguyên. Tái hiện phải dùng output/config mới vì probe write-once (`wx`), không chạy lại vào evidence root này. Lần thiết lập đầu trỏ nhầm output 09 đã bị collision check chặn trước mọi ghi vào evidence cũ; sau đó sửa script chuẩn bị riêng của vòng này và dùng output 10.

Codex chỉ thêm review/probe/config/audit/evidence mới; không sửa app/harness bàn giao, R08, frozen, baseline, Gate/backlog, không cài dependency, commit/reset/clean/stash hoặc spawn subagents. Tiếp tục đúng quyền 2A và alignment đã chốt.

## Cách kết thúc blocker

Chốt một cơ chế **owned browser worker/tree + termination verification** với lifecycle config tường minh, giữ identity guard nghiêm và root/env cô lập; triển khai cùng một lượt thay vì tiếp tục tăng wait budget. Kiểm fault injection trên bất biến đó trước runtime thật. Giữ raw FAIL cũ cho đến khi có evidence về cancellation thay thế tương đương; không buộc chờ đúng các con số của mock. Sau sửa, xuất báo cáo/evidence mới để review; chưa mở gói UI tiếp theo.
