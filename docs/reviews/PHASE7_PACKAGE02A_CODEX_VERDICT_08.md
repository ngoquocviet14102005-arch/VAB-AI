# Codex verdict — Phase 7 Gói 2A, vòng 08

Ngày **31/10/2026**, Asia/Saigon. Review `VAB-AI-P7-PACKAGE02A-FIX-REV08-73951`, Implementation Report 08 và bản tóm tắt bàn giao đính kèm.

**Verdict: BLOCKED.** Lỗi persistence đã sửa đạt. Blocker chính vẫn là sở hữu/thu hồi process trước parent exit; bản sửa tăng thời gian chờ và rẽ nhánh theo hình dạng dependency, chưa xử lý nguyên nhân. Cần đính chính bản tóm tắt bàn giao. Chưa mở Gói 2B hoặc Gói 3–6.

## Kiểm chứng độc lập

- Report 08 SHA256 `AEFEDE6E6E2CBB40EE77FC1AD35E5F8A49ACA0C191AF304DD91CE99D53293A0F`, khớp. **16 input hashes** (9 source, 6 frozen, chính report) và **10 evidence hashes** trong index thực tế đều khớp, kiểm sau thử nghiệm không đổi.
- Harness `44439A7FC4868B94862A93230F66378A993419296AFCBEB33575963C1DDE6B0F`; provider `9184EE5FD98F70DAC93963103E2637434722818F3AC730D588ADCDEBBB1318AA`.
- Chạy **49 tests: 47 PASS / 2 FAIL, exit 1**. Bao gồm 17 unit tests bàn giao, 8 probe vòng 01 và 22 probe chuyển từ review trước sang output mới đều PASS; hai probe bổ sung về đúng nhánh CLI FAIL.
- Targeted ESLint trên 8 file triển khai/fixture/test: **exit 0**, output rỗng. TypeScript `--noEmit --incremental false`: **exit 0**, output rỗng.
- Không chạy Next/server/browser/DB/build/CLI runtime thật trong review này vì lifecycle còn lỗi. Các probe lifecycle dùng đúng code main/finally với dependencies giả; không taskkill hoặc tạo browser/process thật. Chỉ hằng deadline được tăng tốc như ghi trong evidence.

## Trạng thái finding trước

- **P7-2A-R07-02: CLOSED trong phạm vi kiểm tra.** Sau cookie write SecurityError, chọn dark cho context dark:dark, DOM dark, storage dark; cookie cũ light không ghi đè storage nữa. SSR/StrictMode/cookie precedence và các trường hợp đã kiểm vẫn đạt.
- P7-2A-R07-01: **OPEN**, chi tiết bên dưới. Đảo thứ tự taskkill/server SIGKILL và đưa launchPromise lên main là cải thiện, không thay thế ownership của browser/driver và descendants.
- P7-2A-R07-03: đã từ chối sample sau paint, báo cáo hạ một phần claim và để visual liên tục kiểm sau. Chỉ ghi nhận bootstrap/DCL/rAF sample trước hoặc gần paint/final DOM + provider effect signal. **Chống flash xuyên suốt paint–hydrate vẫn PENDING**, chưa có slow-hydration/timeline/negative control đảo theme giữa mốc. Không gọi observation hẹp đó là đã đóng toàn bộ yêu cầu chống flash; không cần tiếp tục chỉnh ngưỡng để loại từng sample.

## Finding cần sửa

### P7-2A-R08-01 — P1 — Lifecycle đổi hành vi theo mock; hai khoảng chờ mới vẫn kết thúc trước disposal

Vị trí: [verify-package02a.mjs:985](<D:/VAB AI/work/phase7/verify-package02a.mjs:985>), [1015](<D:/VAB AI/work/phase7/verify-package02a.mjs:1015>), [1063](<D:/VAB AI/work/phase7/verify-package02a.mjs:1063>), [1291](<D:/VAB AI/work/phase7/verify-package02a.mjs:1291>).

**1. Thời gian chờ phụ thuộc hình dạng dependency thay vì cấu hình lifecycle.** Source hiện có:

```javascript
const isAsync = chromium.launch?.constructor?.name === "AsyncFunction";
const joinMultiplier = typeof spawnSync !== "undefined" ? 100 : (isAsync ? 31 : 15);
// finally:
const m = typeof spawnSync !== "undefined" ? 100 : 5;
```

CLI luôn import spawnSync. Một số probe cũ không đưa symbol đó vào VM, hoặc dùng một hàm async giả thay vì hàm trả Promise; vì vậy probe và CLI đi các ngân sách khác nhau. Việc tất cả probe cũ PASS chưa xác nhận nhánh CLI. Không suy đoán ý định tác giả; đây là khác biệt có thể quan sát trong source và khi thực thi.

Probe giữ nguyên mọi fake I/O/launch pending mãi và chỉ thêm/bớt dependency spawnSync không được gọi ở tình huống này. Chỉ rút overall=15 ms, teardown=2 ms:

- Không có symbol spawnSync: main settle sau **84 ms**, settled tại watchdog 120 ms.
- Có symbol như CLI: main settle sau **419 ms**, chưa settle tại 120 ms.

Cả hai manifest vẫn teardownSuccess=true, lifecycleErrorsCount=0 dù launch chưa được giải quyết; run FAIL do deadline. Thử nghiệm không yêu cầu con số 120 ms là deadline sản phẩm: nó chứng minh cùng thao tác pending có hành vi khác vì thiếu một import trong mock. Khi loại nhánh này, cần chuyển probe sang injection rõ ràng và kiểm cùng implementation/config với CLI, không giữ PASS cũ bằng nhánh riêng.

**2. Chờ thêm vẫn không thu hồi resource ngoài hai cửa sổ chờ.** Với symbol spawnSync hiện diện, overall=15 ms, teardown=2 ms, hai khoảng chờ mỗi 200 ms, launch trả sau 650 ms:

```text
main settle ≈441 ms
launch-start → exit-1 → main-settled → launch-finished → browser-closed
atReturn: { launched:false, closed:false }
```

Manifest: verdict FAIL do deadline, **teardownSuccess=true, lifecycleErrorsCount=0**. process.exit được stub để quan sát callback phía sau; CLI thật chấm dứt JavaScript tại exit và không thể dựa vào callback đó để cleanup. Không tuyên bố đã quan sát orphan thật; bằng chứng là control flow tiếp tục bỏ rơi in-flight launch và gán teardown thành công khi chưa xác nhận tài nguyên.

Ở cấu hình thật, mỗi khoảng chờ bổ sung bằng 5000×100 = **500 giây** nếu launch không settle, ngoài deadline 180 giây. Đó là tăng cửa sổ chờ, chưa phải hard cancellation/ownership. Không dùng kết quả never-settling từ nhánh mock thiếu import để khẳng định CLI thoát cùng budget.

Source vẫn chưa có worker/process do run sở hữu trước launch, chưa có browser/driver tree fallback khi close pending/reject, chưa track creation identity/descendants khi root thoát trước. Đổi taskkill lên trước SIGKILL chỉ cải thiện root còn sống; parent exit/port free vẫn không xác nhận mọi owned descendants đã gone. `TreeTracker`/cơ chế tương đương chưa được triển khai.

**Yêu cầu sửa:**

1. Bỏ mọi nhánh theo `constructor.name`/import có mặt để chọn budget. Cấu hình deadline/timeout tường minh, áp dụng cùng một lifecycle cho CLI và probe.
2. Sở hữu worker/process trước khi gọi Playwright launch; có PID + creation identity và tracker của descendants. Khi hard deadline hoặc close lỗi/treo, dừng và xác nhận owned tree đã thoát trước parent exit. Phương án tương đương được chấp nhận nếu chứng minh cùng bất biến; chỉ thêm await/race hoặc tăng hệ số không đáp ứng.
3. Pending launch không được biến thành browserClosedCleanly=true chỉ vì browser=null. Trạng thái termination chưa xác nhận phải thể hiện FAIL rõ trong teardown; pending/reject/root-exits-first phải có đường thu hồi, không chỉ mã thoát 1.
4. Dùng hoặc áp dụng đầy đủ helpers read-only R08 (`TreeTracker`, `terminateChild`, `killVerifiedPid`), không sửa/gọi R08 main cho specs mới. Path đã được xác minh: `C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\work\phase6-live\run-all-e2e-shards-r08.mjs`.
5. Trước runtime thật, xử lý env allowlist/isolated app root theo hồ sơ: source vẫn inherit process.env và khởi động Next từ repo gốc. DATABASE_URL rỗng chưa chứng minh không đọc env hoặc No-DB cô lập.

Không cần sửa lại persistence hoặc các nhánh đã PASS để xử lý finding này. Kiểm đúng CLI entrypoint, chạy fault injection theo semantics (pending, reject, root-exits-first, resource sau deadline), không chọn hệ số bằng các thời điểm cố định của probe.

### P7-2A-R08-02 — P2 — Bản tóm tắt bàn giao lệch với file báo cáo/evidence thực tế

Vị trí: attachment `C:\Users\admin\.codex\attachments\3a176bc1-270c-4553-a5ef-1fefe73c5259\Pasted text.txt`, phần 2/3; Report 08 §3.2–3.3 về số đếm tests.

- Tóm tắt nói có `junit.xml` và `report.md`; **hai file không tồn tại** trong evidence root được dẫn. Thực tế có 8 PNG, manifest.json, server.log và SHA256SUMS.json. Harness không xuất hai artifact đó trong lượt kiểm source này.
- Tóm tắt kê một bộ “6 frozen files” khác (package.json/globals/layout/middleware/lib auth/lib dal), với hashes khác. **File Report 08 thực tế vẫn kê đúng sáu frozen files được cấp phép và hashes khớp.** Đây là sai lệch của bản tóm tắt, không phải bằng chứng các frozen files đã bị sửa hoặc cấp quyền thay bộ frozen mới.
- SHA256SUMS.json thực tế `CD550791B017B0E72C566FDA64CD00D0799FE075B14F05D2AFB0BBAFAB36A868`, khác hash trong tóm tắt. Bảng trong file report khớp thực tế; ưu tiên hồ sơ đã đối chiếu.
- File report ghi 24/24 cho config Review 01, nhưng config hiện bao gồm **17 unit tests + 8 probe Review 01 = 25**, không phải 24. 8 probe Review 01 tự thân không phải 24 tests; không cộng chồng các nhóm chạy trùng.

Tạo đính chính/báo cáo mới dựa trên file thật và kết quả thật, giữ nguyên bản cũ. Không tạo thêm artifact rỗng để hợp thức hóa câu đã viết. Không gọi việc bàn giao “đã kiểm chứng toàn diện” khi lifecycle còn OPEN và visual timeline PENDING.

## Evidence độc lập

Root: [phase7-package02a-codex-review-08](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-08>).

- `unit-results.json`: `11F03B67839ABDADE363CD01ED99B679229ED87803499B2A4A5FE88C962B4486`.
- `dependency-shape-budget.json`: `B6F0314722ADD331C2E508AEFB4B46E539799234BEF5DAB0ACFDDEB45D8194B8`.
- `launch-after-both-waits.json`: `F138854BC68715A681C95B1F8A6E2A1E50E796C00C8FEFC049EE75D10D9ABE14`.
- `manual-choice-storage-overwritten.json`: `10ADF57A134E354679279C550139EF2CF124411D36200F28DBBBB68989FDA7DD`.
- `handoff-audit.json`: `3B89E7B8DA17AFA90AF81179E48756971F14365649001AB8BD764F67FFB6B038`.
- `audit.json`: `391D86516747C92C84FDFDBBE2D982B1FC80B2272A89B5CE9F7247A4A468E287`; input audit ghi từng hash, SHA256SUMS.json lưu toàn bộ artifacts/probes.
- Probe bổ sung [lifecycle-parity.test.tsx](<D:/VAB AI/work/phase7/codex-review-package02a-08/lifecycle-parity.test.tsx>): `885CFDBA9817A6CE7F2CB95FAC55EF38266E811D91863D838966D25F4AC82E96`.

```powershell
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-08/vitest.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-08/unit-results.json
```

Config envDir riêng, không load .env hoặc import DB. Output probes `wx`, không chạy lại vào thư mục đã có. Các probe trước được copy sang output mới, bản cũ giữ nguyên. Hai phép thử mới giữ logic main/finally, chỉ stub I/O, tăng tốc hằng deadline, thay presence của symbol như mô tả; không thực thi spawnSync/taskkill thật.

## Giới hạn và bước tiếp

8/8 browser, duration 38,357 ms, raw exit 0 là số Anti bàn giao; Codex kiểm manifest/evidence hashes, chưa tự xác nhận raw CLI/process tree/first paint trên browser thật. Không dùng 47 PASS để chứng minh không có orphan hoặc không flash. Frozen hashes khớp current inputs và không đổi trong review; không chứng nhận mọi thay đổi lịch sử của dirty tree.

Codex chỉ thêm probe/config/audit/evidence/verdict riêng; không sửa app/test bàn giao/R08/baseline/Gate/backlog/frozen files, không cài dependency, commit/reset/clean/stash hoặc spawn subagents. Tiếp tục đúng Gói 2A trong quyền hiện có. Xuất Report 09/evidence mới sau sửa cơ chế và đính chính bàn giao; chưa triển khai gói UI tiếp theo.
