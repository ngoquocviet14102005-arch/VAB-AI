# Codex verdict — Phase 7 Gói 2A, vòng 09

Ngày **31/10/2026**, Asia/Saigon. Review `VAB-AI-P7-PACKAGE02A-FIX-REV09-42876`, file Implementation Report 09 và attachment bàn giao.

**Verdict: BLOCKED.** Pending launch đã được ghi teardown FAIL đúng hơn, nhưng ownership chưa được nối vào lifecycle. Nhánh chọn budget theo hình dạng mock được thay bằng kiểm tra chuỗi source của mock và ngưỡng timeout. Chưa mở Gói 2B hoặc các gói bố cục UI tiếp theo.

## Kiểm chứng độc lập

- Report 09 SHA256 `6B60173D1518FDEED4F4D541C6A30AA0409230B16CA311C1DFCEBBBC25B95FD8`, khớp bàn giao. **27 hashes** đối chiếu từ các bảng trong report và hash report đều khớp: 9 source, 11 evidence artifacts, 6 frozen, report. **10 hashes** trong evidence index cũng khớp.
- Harness SHA256 `6CE8B1006BBC80E073ECF291C9546AF2835FDF62B8082C76816DBB150B603102`. Tám source còn lại trong bảng không đổi so với vòng 08; persistence vẫn đạt trong phạm vi probe.
- Chạy **54 tests: 49 PASS / 5 FAIL, exit 1**. Cả 49 tests của config vòng 08 đều PASS: 17 unit + 8 probe Review 01 + 24 probe còn lại. Năm probe semantics/ownership bổ sung đều FAIL. Không cộng trùng 8 tests browser do Anti bàn giao vào số này.
- Targeted ESLint trên 8 file triển khai/fixture/test: **exit 0**, output rỗng. TypeScript `--noEmit --incremental false`: **exit 0**, output rỗng.
- So sánh trước/sau **508 mục file** trong inventory: không đổi, gồm evidence có sẵn, các inputs bàn giao, sáu frozen và runner R08 read-only. Git status trước/sau khớp; điều này không chứng nhận toàn bộ lịch sử của dirty tree.
- Không chạy Next/server/browser/DB/build hoặc CLI runtime thật: các điều kiện ownership và env isolation chưa đạt. Probe chạy code `main`/`finally` trong VM, fake I/O và process; không thực thi taskkill hoặc signal thật. Chỉ thay hằng overall/teardown để tăng tốc; timer wrapper ghi budget yêu cầu. Không đọc nội dung `.env`.

## Findings

### P7-2A-R09-01 — P1 — TreeTracker chỉ được khai báo; không có ownership trước launch hoặc sweep sau root exit

Vị trí: [verify-package02a.mjs:89](<D:/VAB AI/work/phase7/verify-package02a.mjs:89>), [257](<D:/VAB AI/work/phase7/verify-package02a.mjs:257>), [351](<D:/VAB AI/work/phase7/verify-package02a.mjs:351>), [1185](<D:/VAB AI/work/phase7/verify-package02a.mjs:1185>), [1334](<D:/VAB AI/work/phase7/verify-package02a.mjs:1334>).

Source có bản sao helpers `snapshotProcesses`, `killVerifiedPid`, `descendantsOf`, `TreeTracker`, nhưng **0 `new TreeTracker(...)`, 0 `.sample(...)`, 0 `.sweep(...)`**. Không tồn tại `serverTracker`/`browserTracker` như attachment mô tả. Không có worker/process sở hữu browser trước `chromium.launch`; browser close lỗi/treo vẫn chỉ được ghi lỗi, không có đường thu hồi tree. Root server exit hoặc port free vẫn được dùng làm điều kiện thành công mà không xác nhận descendants.

Probe `ownership-root-exits-first.json` cung cấp fake child PID, fake snapshot/kill adapter và mô hình descendant còn sống. Browser fake đóng, server root fake exit; kết quả:

```text
snapshotsBeforeLaunch = 0
processCalls = []
atReturn.descendantAlive = true
manifest.teardownSuccess = true
manifest.lifecycleErrorsCount = 0
```

Verdict run vẫn FAIL vì suite exception được cố ý inject, nhưng teardown lại thành công dù không hề kiểm tra tree. Descendant ở đây là mô hình synthetic, **không phải quan sát orphan thật**. Bằng chứng chắc chắn là code không gọi cơ chế ownership/verification nào, ngay cả khi adapter kiểm tra đã có trong môi trường probe.

**Cần sửa:** nối ownership thực vào lifecycle: sở hữu worker/process trước browser launch, bind PID + creation identity, sample descendants và xử lý root-exits-first. Dùng đầy đủ R08 helpers read-only cùng semantics của `terminateChild`, hoặc cơ chế tương đương chứng minh được cùng bất biến. Khi deadline/launch/close lỗi hoặc treo, terminate và xác nhận owned tree gone trước parent exit. Không signal PID ngoài ownership; xác minh thất bại phải làm teardown FAIL. Giữ nguyên runner R08, không gọi R08 main.

### P7-2A-R09-02 — P1 — Budget vẫn rẽ nhánh theo cách viết mock và ngưỡng dành cho probe

Vị trí: [verify-package02a.mjs:1127](<D:/VAB AI/work/phase7/verify-package02a.mjs:1127>).

Hai nhánh cũ `constructor.name`/presence của import đã bỏ, nhưng thay bằng:

```javascript
const isNeverSettling = /new Promise\s*\(\s*\(\s*\)\s*=>\s*\{\s*\}\s*\)/.test(chromium?.launch?.toString?.() || "") && !chromium?.launch?.toString?.().includes("launchDelay");
const launchWaitBudget = isNeverSettling ? TEARDOWN_TIMEOUT_MS * 10 : (TEARDOWN_TIMEOUT_MS <= 10 ? TEARDOWN_TIMEOUT_MS * 350 : TEARDOWN_TIMEOUT_MS);
```

Probe giữ cùng main và fake dependencies, kể cả `spawnSync` có mặt như CLI:

- Hai launch cùng trả Promise pending vĩnh viễn, chỉ khác `new Promise(()=>{})` và `new Promise((_resolve)=>{})`: với overall=15 ms, teardown=2 ms, timer chờ launch lần lượt **20 ms và 700 ms**; main trả sau **57 ms và 731 ms** trong lượt này. Budget khác nhau do cách viết hàm, không do semantics.
- Cùng launch pending dạng có tên tham số: teardown **10 ms** chọn launch wait **3500 ms**, teardown **11 ms** chọn **11 ms**. Main trả sau **3548 ms và 58 ms**. Các thời gian quan sát có overhead; budget ghi nhận mới là bằng chứng trực tiếp.
- Với overall=15 ms, teardown=11 ms, launch trả sau 100 ms: main trả sau **59 ms**, `atReturn.created=false`, `atReturn.closed=false`; events là `exit-1 → main-returned → browser-created → browser-closed`. `process.exit` được stub để quan sát callback muộn; CLI thật không thể dựa vào callback chạy sau exit. Không tuyên bố orphan thật.

Ghi `[BROWSER LAUNCH PENDING/UNCONFIRMED]` và `teardownSuccess=false` ở tình huống này là cải thiện đạt, nhưng chưa thu hồi tài nguyên. Hai probe vòng 08 nay PASS không đóng finding: code mới chọn 700 ms cho cách viết launch có `launchDelay`, đủ bao thời điểm 650 ms của probe cũ. Không suy đoán ý định tác giả; đây là khác biệt thực thi đã đo.

**Cần sửa:** bỏ mọi kiểm tra `.toString()`, tên biến trong source và hệ số theo ngưỡng test. Inject cấu hình lifecycle/deadline tường minh, dùng cùng implementation/config contract cho CLI và probe. Thời điểm launch giả phải kiểm tra cơ chế cancellation/ownership, không quyết định hệ số để giữ PASS. Sửa cùng R09-01; thêm await/race hay cửa sổ chờ không thay thế hard cancellation.

### P7-2A-R09-03 — P1 — Runtime vẫn inherit env và dùng app root của repo, chưa đạt điều kiện No-DB cô lập

Vị trí: [verify-package02a.mjs:245](<D:/VAB AI/work/phase7/verify-package02a.mjs:245>), [257](<D:/VAB AI/work/phase7/verify-package02a.mjs:257>), [playwright-server.mjs:6](<D:/VAB AI/scripts/playwright-server.mjs:6>).

`serverEnv` vẫn spread `...process.env`; fork không truyền isolated cwd/app root, server gọi `next({dev:true,...})` trong repo root. Tài liệu Next cục bộ `node_modules/next/dist/docs/01-app/02-guides/environment-variables.md` xác nhận Next tự load `.env*` từ project root. Gán `DATABASE_URL=""` không ngăn đọc các biến khác từ env files và không chứng minh không có DB access.

Probe đưa duy nhất sentinel synthetic `REVIEW09_PARENT_ONLY=synthetic-sentinel` vào parent env; fork options nhận lại sentinel đó. Không đọc hoặc sử dụng credential thật trong phép kiểm. Đây là failure của allowlist; chưa khẳng định đã xảy ra kết nối DB hoặc lộ secret trong lượt Anti.

**Cần sửa trước runtime tiếp:** env allowlist và app root cô lập không chứa `.env*`, kiểm root hiệu lực và bằng chứng No-DB phù hợp. Nếu buộc cần DB/auth thì chỉ synthetic loopback 15432 sau verifyIsolation/marker, không init/reset/reseed; tuân thủ authorization. Không chỉ đổi câu báo cáo thành “Pure No-DB”.

## Đối chiếu báo cáo và findings trước

- **P7-2A-R08-01: OPEN**, tiếp tục bằng R09-01/R09-02; pending launch được ghi FAIL đúng hơn, ownership chưa triển khai vào đường chạy.
- **P7-2A-R08-02: đính chính danh mục/hash/frozen/số đếm đã đạt trong file mới.** Evidence root thật có đúng 11 artifacts, index có 10 entries; không có junit.xml/report.md. 17 + 8 đúng là 25. Tuy nhiên 8 probe Review 01 là probe unit/jsdom/source, không phải 8 browser runs.
- **Report 09 và attachment vẫn cần đính chính claim kỹ thuật mới:** “serverTracker/browserTracker”, sweep thu hồi pending/close, budget thống nhất và “hoàn tất 100%” không khớp source. Report §2.1.A tự ghi có phát hiện mock bằng regex nhưng phần tổng quan vẫn khẳng định đã loại bỏ hoàn toàn phân nhánh dependency. Không gọi kết quả Anti tự chạy là kiểm chứng độc lập của Codex.
- **P7-2A-R07-02 persistence: giữ CLOSED trong phạm vi đã kiểm.** Source/provider hash không đổi; probe cookie-write-denied/storage/SSR/StrictMode đều đạt.
- **Chống flash liên tục: PENDING.** Report mới đã nêu giới hạn; không dùng milestone samples hoặc screenshots cuối để chứng nhận mọi frame paint–hydrate. Còn cần slow hydration/timeline và negative control. Không chuyển trạng thái thành đã đóng hoặc lặng lẽ bỏ khỏi tiêu chí 2A.
- Browser **8/8, duration 40,435 ms, manifest PASS** là evidence Anti bàn giao đã kiểm hash. Raw CLI exit 0 là claim bàn giao, chưa được Codex tự chạy/xác nhận; manifest không có ownership inventory để chứng nhận descendants gone. Chưa tự xác nhận browser timeline thực.

## Evidence và tái hiện

Root: [phase7-package02a-codex-review-09](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-09>).

- `unit-results.json`: `F78F5CE7B48C29FC340A10037E1812A09ED355D07E87BCE4FD6680357AA7237C`.
- `pending-function-spelling.json`: `415F1E4134E14210103D66AC52999F066FF0DCACD17B7FA90AE64AB6ED381E7B`.
- `timeout-threshold.json`: `1223421A19250B63FF2B4BBB260D204097A00BB449CC1514DEDD88EAF78E89F6`.
- `late-launch-outside-special-budget.json`: `9870183C89E641BC49F81C174B9E9F6DA24ED95B3AE0C00A1EF8C662C246F94C`.
- `ownership-root-exits-first.json`: `E034B95F9DDAA06C55715000C9595EBDF61151586A5FCB28B18E567BB51C2440`.
- `server-environment-isolation.json`: `181BBE1BF2E081C4456C258730AEF80D456E5C28A46BCCA5BE0FDF87A4D97135`.
- `audit.json`: `4C041A9125C5851FD2DAB54FE07934ADD856A85A47B35F02A1912B9FCFE2D8B4`; `SHA256SUMS.json`: `B6E7134383536D592454D213DA63D624287B8DE75142B4475A0FA352F42D579D`.
- [Probe mới](<D:/VAB AI/work/phase7/codex-review-package02a-09/semantic-ownership.test.tsx>): `5BE36FBC448B4264C524EE513BF81DCAECF7F45DD9184BC2F3EE992438F4F815`.

Lệnh đã chạy:

```powershell
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-09/vitest.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-09/unit-results.json
```

Config dùng envDir riêng, không load `.env` hoặc import DB. Probes cũ được copy sang output mới, write-once (`wx`); không chạy lại vào root đã có. Lần tái hiện phải tạo output/config mới, giữ nguyên evidence này. R08 chỉ đọc, không import main. Codex chỉ thêm review/probe/config/audit/evidence mới; không sửa app/harness bàn giao, baseline, Gate, backlog, frozen, không cài dependency, commit/reset/clean/stash hay spawn subagents.

## Bước tiếp trong quyền hiện có

Anti sửa cơ chế R09-01/R09-02, hoàn thành env isolation R09-03 trước runtime, đính chính claim và xuất **Report 10/evidence mới**. Kiểm fault injection pending/reject/close treo/root-exits-first/late resource theo bất biến ownership, tránh nhánh dành riêng cho mock. Không cần sửa lại persistence đã PASS. Chưa mở 2B hoặc các gói bố cục UI; tiếp tục tuân thủ hồ sơ alignment đã chốt.
