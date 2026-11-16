# Codex verdict — Phase 7 Gói 2A, vòng 07

Ngày **31/10/2026**, Asia/Saigon. Review `VAB-AI-P7-PACKAGE02A-FIX-REV07-68412`, Implementation Report 07.

**Verdict: BLOCKED.** Các nhánh vòng 06 đã sửa đạt. Còn ownership/exit trước tài nguyên muộn, persistence bị cookie cũ ghi đè sau lựa chọn mới và bằng chứng first-frame vẫn chưa đủ. Chưa mở Gói 2B hoặc Gói 3–6.

## Kiểm chứng độc lập

- Report 07 SHA256 `92014277E4630FFFB5B036B0D971267FDAF8BAE76C6A6E5CEC2DCF364223BA2A`, khớp. **16 input hashes** (9 source, 6 frozen, chính report) và **10 evidence hashes** khớp; kiểm sau khi chạy không đổi.
- Harness `4EF849788C396EA1DEBF83E38CFBFF36E50BA3645BB1D9136B0B54E1986047EE`; provider `AFC98E6525B3AF6C79EDF635F66A1704A4840B71C45FE1810BA2287D0A76A787`.
- Chạy **46 tests: 43 PASS / 3 FAIL, exit 1**. 16 unit tests bàn giao, 8 probe vòng 01, 19 probes kế thừa vòng trước đều PASS; ba probe bổ sung FAIL như dưới. Không chạy lại probe vào output cũ.
- Targeted ESLint trên 8 file triển khai/fixture/test: **exit 0**, output rỗng. TypeScript `--noEmit --incremental false`: **exit 0**, output rỗng.
- Không chạy server/browser/DB/build/CLI runtime thật trong review vì lifecycle còn lỗi. Không thực hiện taskkill thật; mọi process/browser trong probe VM đều giả. Không sửa app, test bàn giao, R08, Gate/backlog, baseline hoặc frozen files.

## Phần đã sửa đạt

- Pending-close nay báo teardownSuccess=false và lifecycle error; rejected-close ghi hai lifecycle errors. Cờ attempt không còn bị xem là completion trong nhánh cũ.
- Kết quả taskkill ETIMEDOUT/Access denied được thu; IPC callback và log stream error listeners đã thêm. Warmup timeout nay gọi destroy.
- Lựa chọn theme khi cookie write bị chặn nay cập nhật DOM dark đúng; SSR parity/StrictMode/storage-only và các fallback đã có test tiếp tục đạt.
- Frame sai màu/sai ink/quá muộn 150 ms bị từ chối. Đây là cải thiện assertion, chưa đồng nghĩa first-frame đã được chứng minh.

Không cần làm lại những nhánh này. Ba finding còn lại đều là phần tiếp nối yêu cầu đã mở, không mở rộng bố cục UI hoặc tính năng.

## Finding còn mở

### P7-2A-R07-01 — P1 — Main/process.exit vẫn chạy trước tài nguyên vượt join budget; chưa có owned-tree recovery

Vị trí: [verify-package02a.mjs:239](<D:/VAB AI/work/phase7/verify-package02a.mjs:239>), [988](<D:/VAB AI/work/phase7/verify-package02a.mjs:988>), [1043](<D:/VAB AI/work/phase7/verify-package02a.mjs:1043>), [1083](<D:/VAB AI/work/phase7/verify-package02a.mjs:1083>), [1271](<D:/VAB AI/work/phase7/verify-package02a.mjs:1271>).

Close promise dùng chung sửa đúng pending/rejected khi browser đã xuất hiện trước finally. Nhưng khi launch hoàn tất **sau** join budget, finally thấy browser=null, coi browserClosedCleanly=true rồi gọi process.exit(1). Hook đóng browser chỉ có thể chạy nếu tiến trình cha vẫn sống để launch resolve sau đó.

Probe nguyên main/runSuite/finally với I/O giả, chỉ tăng tốc overall=20 ms, teardown=2 ms, join=62 ms, launch=190 ms ghi:

```text
launch-start → exit-1 → main-settled → launch-finished → close-finished
atMainReturn: { launched:false, closed:false }
```

Process.exit được stub để quan sát phần còn lại. Trong CLI thật process.exit không giữ JavaScript sống cho hook phía sau. Vì vậy probe cũ chỉ assert closed=1 sau khi chờ thêm không chứng minh CLI đã thu hồi tài nguyên; câu Report 07 “thu hồi tài nguyên hoàn hảo, không còn browser mồ côi” vượt bằng chứng. **Run vẫn FAIL do deadline**, không gọi đây là whole-run false PASS; đây là đường cleanup/ownership chưa đáp ứng. Chưa quan sát orphan thật ở runtime mặc định.

Khi close treo hoặc reject, hiện chỉ đánh FAIL rồi exit, chưa có đường cưỡng chế/verify owned browser/driver tree. Server fallback vẫn SIGKILL parent trước taskkill `/T`, không lưu descendants/creation identity và không kiểm owned descendants sau root exit. Port free và root exit không chứng minh toàn cây đã gone. Các điểm này đã được yêu cầu từ các vòng trước, chưa được thay bằng cơ chế tương đương.

**Yêu cầu:** sở hữu process/worker ngay từ trước launch; hủy/thu hồi nó cùng descendants với hard deadline và xác minh exit trước khi parent kết thúc. Tách Playwright vào worker có PID/identity do run quản lý là một phương án; cơ chế tương đương được chấp nhận nếu chứng minh được pending launch, pending close và root-exits-first đều được thu hồi. Không tăng thời gian join hoặc chỉ thêm promise hook. Không kill theo port/name/PID chưa xác minh.

Helper R08 read-only có `TreeTracker`, `terminateChild`, `killVerifiedPid`, entrypoint main được guard khi import:

`C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\work\phase6-live\run-all-e2e-shards-r08.mjs`

Chỉ dùng helpers phù hợp, không sửa hoặc gọi R08 main cho test mới. Source hiện vẫn chưa dùng tracker hoặc cơ chế tương đương đầy đủ. Runtime tiếp theo cũng phải xử lý env allowlist/isolated app root theo hồ sơ đã cấp; source vẫn inherit process.env và chạy Next từ repo gốc.

### P7-2A-R07-02 — P2 — DOM đã đổi đúng nhưng effect ghi đè localStorage bằng cookie cũ

Vị trí: [theme-provider.tsx:175](<D:/VAB AI/src/components/theme-provider.tsx:175>), [178](<D:/VAB AI/src/components/theme-provider.tsx:178>), [223](<D:/VAB AI/src/components/theme-provider.tsx:223>).

Kịch bản cùng vòng 06: cookie light còn đọc được nhưng setter throw, storage ghi bình thường, người dùng chọn dark. setTheme/persistTheme ghi storage dark thành công; effect apply DOM dark, rồi đọc cookie light và storage dark, nhánh `if(c && l!==c)` ghi storage lại light.

Probe React thực trong jsdom ghi:

```json
{"context":"dark:dark","dom":"dark","cookie":"vab_theme=light","storage":"light"}
```

Lỗi DOM vòng 06 đã sửa, nhưng lựa chọn vừa lưu thành công vẫn bị xóa. Cookie không ghi được không có nghĩa localStorage cũng thất bại; không được tự ghi đè fallback đang ghi thành công. Cookie precedence để khôi phục ban đầu phải tách khỏi persistence cho action runtime, tương tự phần veto đã sửa.

**Yêu cầu:** chỉ reconcile cookie → storage ở thời điểm khôi phục thích hợp, không ghi cookie cũ đè action mới trong effect chung. Lưu theo lựa chọn đã commit; persistence errors phải degrade an toàn. Kiểm **cả context, DOM, cookie và storage sau effects**, không chỉ DOM. Giữ cookie precedence khi bootstrap và StrictMode đã đạt; không bỏ persistence hoặc làm setter failure thành lỗi UI.

### P7-2A-R07-03 — P2 — Đổi cửa sổ thời gian chưa biến một rAF snapshot thành first-frame/no-flash evidence

Vị trí: [verify-package02a.mjs:374](<D:/VAB AI/work/phase7/verify-package02a.mjs:374>), [477](<D:/VAB AI/work/phase7/verify-package02a.mjs:477>); Report 07 §2.3.

Điều kiện mới `frame.t <= firstPaint.startTime + 60` vẫn chấp nhận frame sau paint. Probe nguyên biểu thức với paint=100 ms, frame=150 ms, đúng tất cả theme/màu/class cho **accepted=true**. Có thể theme sai tại paint rồi đúng sau đó; snapshot này không loại trừ flash. Không yêu cầu chạy lại cùng probe với một ngưỡng nhỏ hơn để gom PASS.

Report nói “frame tại hoặc trước first paint” nhưng code còn cho phép sau 60 ms. Việc bỏ claim “mọi cấu hình phần cứng” chưa giải quyết claim trong chính lượt đo: một snapshot trước hoặc gần paint và một snapshot cuối không chứng minh mọi frame từ paint tới hydrate đều đúng. Chưa có slow-bundle/hydration scenario hay timeline/negative control cố tình đảo theme giữa các mốc. Hydration signal từ provider đã có, giữ phần này; không mô tả như source vẫn chỉ dùng networkidle.

**Yêu cầu:** thay cách kiểm chứng bằng recording/timeline có mốc paint và provider/consumer commit phù hợp, kiểm hydration chậm, có negative control đổi theme trong khoảng cần quan sát. Phải phát hiện được chuyển sai giữa hai snapshot đầu/cuối. Hoặc mô tả observation đúng mức “bootstrap/DCL/một rAF sample gần paint/final DOM + provider commit”, để phần chống flash PENDING; không dùng tên “frame tại first paint” để đóng finding. Không cần dependency mới hoặc instrumentation trên mọi màn.

## Evidence độc lập

Root: [phase7-package02a-codex-review-07](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-07>).

- `unit-results.json`: `B88C6D7115C145DCE1B4B443CBF8CCD0D552AB044EBEF9B253C22EDEECBE8F45`.
- `manual-choice-storage-overwritten.json`: `4622AE111713562FB122F4687D124A696BBC18DD1045A0CC3A7BE8FC1FB29738`.
- `exit-before-late-disposal.json`: `BCFA4405202FE182D01B215D510FAB405F4F760D7227466A604A568B153CBF76`.
- `after-paint-50ms.json`: `DDB67C3454DCF8E7DF6CE80C14C031A74D0EBCABA4C39CCB3BBC0908FF2FD830`.
- `audit.json`: `DB1918DCE6D52B2FF6E61050ABDFF7FB49D1DB04F5A8CC4A532396EBDA1A3F09`; input audit ghi từng hash, `SHA256SUMS.json` lưu toàn bộ artifacts/probes.
- Probe mới [remaining.test.tsx](<D:/VAB AI/work/phase7/codex-review-package02a-07/remaining.test.tsx>): `FA281869049699E227948B673F4593CC5A609ED8B30269C588F6A062D2DC1888`.
- Các probe kế thừa nằm riêng trong `work/phase7/codex-review-package02a-07/reviewer.test.tsx` và `regressions.test.tsx`; chỉ chuyển output sang vòng mới, giữ nguyên bản vòng 06.

```powershell
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-07/vitest.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-07/unit-results.json
```

Config envDir riêng, không load .env hoặc import DB; output probe dùng `wx`. Lệnh ghi lại lượt đã chạy, không chạy lại vào thư mục hiện có. VM chỉ thay dependencies và tăng tốc hằng thời gian, không sửa logic lifecycle đang kiểm.

## Giới hạn và bước tiếp

8/8 browser, 37,178 ms và raw exit 0 là số Anti bàn giao; Codex kiểm manifest/evidence hash, chưa tự xác nhận raw CLI/process tree/paint runtime. Không suy mọi process gone hoặc không flash từ 43 unit/probe PASS. Frozen hashes khớp bảng kê hiện tại và không đổi trong review; không chứng nhận toàn bộ lịch sử dirty tree chỉ từ Git status.

Codex chỉ thêm probes/config/evidence/verdict, giữ nguyên source/test bàn giao/R08/baseline/Gate/backlog/frozen files; không cài dependency, commit/reset/clean/stash hoặc spawn subagents. Tiếp tục đúng Gói 2A trong quyền hiện có, xuất Report 08/evidence mới. Sửa cơ chế ownership, persistence và cách đo; không chỉ đáp ứng từng sample hiện có. Chưa triển khai gói UI tiếp theo.
