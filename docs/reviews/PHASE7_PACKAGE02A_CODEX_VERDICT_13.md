# Codex verdict — Phase 7 Gói 2A, vòng 13

Ngày **02/11/2026**, Asia/Saigon. Review `VAB-AI-P7-PACKAGE02A-CLAUDE-REV13`, Report 13 và attachment.

**Verdict: BLOCKED. Startup gate đã đạt trong phạm vi kiểm tra có mục tiêu.** Anti-flash có tiến bộ về dữ liệu nhưng chưa được chứng nhận `CONFIRMED_ZERO_FLASH`: detector bỏ sót màu sai thực sự được Chromium render. Thêm một regression trong cleanup tests: nhận identity hiện tại của PID registry chưa quy gán thành ownership có thể signal peer sau PID reuse. Không cần viết lại worker architecture. Chưa mở Gói 2B hoặc bố cục UI.

## Kiểm chứng độc lập

- Report SHA256 **`3BB3FAF0E6C6B792379884A4A83B52392BF7A6125A861DDE803B1DF84C3C6EF6`**, khớp. **20 input hashes** và **102 evidence entries** đều khớp.
- **56 unit tests bàn giao PASS**, gồm 5 analyzer unit mới. **4 startup scenarios độc lập PASS**, dùng `scenario → runHarness` thật và process thật: bind fail, exit-before-bind, exit-before-ack, exit-after-ack; cả bốn `serverPids`, `aliveAtReturn`, `unattributedAlive` đều rỗng.
- Theme/brand **17/17 PASS**. CLI ứng dụng thật **8/8 PASS, raw exit 0, 25,516 ms**, teardown/childRunClean/isolation verified, 0 lifecycle errors.
- Hai analyzer negative probes độc lập **FAIL**: chỉ có post-hydration frames và CSS token rỗng vẫn được analyzer chấp nhận. Cleanup PID-reuse probe sau sửa setup **FAIL** với một signal giả tới peer. Counterexample render bằng Chromium thật có **1 control PASS / 1 negative FAIL**: detector trả PASS dù ảnh trước hydration là light trong cửa sổ kỳ vọng dark.
- Theo cases cuối được xác nhận: **90 kiểm tra, 86 PASS / 4 FAIL** (56 unit + 4 startup + 17 theme + 3 reviewer negatives + 2 visual cases + 8 CLI), không cộng lượt retry của cùng case. Bound-root variant bổ sung của cleanup cũng tái hiện cùng lỗi; không cộng thành test mới trong số này.
- Targeted ESLint toàn lifecycle/CLI và repository TypeScript `--noEmit --incremental false`: **exit 0**, output rỗng. Typecheck không bao lifecycle `.mjs` ngoài tsconfig.
- **1,414 mục inventory trước/sau không đổi**, gồm source bàn giao, evidence cũ, frozen và R08; git status trước/sau khớp. Không chứng nhận toàn bộ lịch sử dirty tree.
- Không chạy nguyên 21 fault tests do nhánh cleanup mới có thể signal PID chưa có ownership (R13-01). Bốn startup scenarios được tách riêng qua API thật, không gọi adoption cleanup đó. Không truy cập DB, `.env` hoặc credentials thật. Kết thúc review không còn fixture/visual-worker khớp inventory filter; runtime records xác nhận roots/identities của các lượt browser gone.

## P7-2A-R13-01 — P1 — Cleanup cấp ownership từ live snapshot của một registry PID chưa quy gán

Vị trí: [tests/helpers.mjs:88](<D:/VAB AI/work/phase7/lifecycle/tests/helpers.mjs:88>), [tests/lifecycle-faults.test.mjs:28](<D:/VAB AI/work/phase7/lifecycle/tests/lifecycle-faults.test.mjs:28>).

Helper vốn ghi rõ registry chỉ chứa số PID và `unattributedAlive` có thể là PID reuse. Nó tra PID đó trong snapshot hiện tại, lấy creation time hiện tại, rồi caller mới thêm:

```javascript
for (const u of s.unattributedAlive)
  cleaner.ownRecorded({ pid: u.pid, created: u.created, label: `${name}:unattributed` });
```

Nếu descendant cũ chưa kịp được tracker ghi identity đã chết và PID được peer tái sử dụng, creation time nhận ở bước này là của **peer**, không phải identity từng được owner ghi. `killVerifiedPid` sau đó xác minh đúng peer hiện tại rồi signal nó: kiểm identity ở cuối không sửa được việc cấp ownership sai ở đầu.

Probe chạy **nguyên post-scenario block và adoption statement** trích từ source bàn giao, cùng `IdentityCleanup` thật, chỉ fake snapshot/signal. Với registry PID 500, một owned root 101 đã biết, và live peer PID 500 có parent 777/creation `999999`:

```text
ownedIdentities = [{pid:101, created:"100000", role:"root"}]
unattributedAlive = [{pid:500, created:"999999"}]
cleanup origin = "recorded-by-owner"
signal adapter called = [{pid:500, created:"999999"}]
```

Không signal peer thật trong phép kiểm. Bản probe không có owned identities cũng tái hiện; bound-root variant cho thấy lỗi không phụ thuộc bind-failure đã sửa ở Rev13.

**Cần sửa:** giữ `unattributedAlive` là thông tin chẩn đoán/failure, không tự nhận ownership từ registry + fresh snapshot. Chỉ cleanup identity được owner ghi khi quy gán, handle còn sở hữu, hoặc provenance/lineage bổ sung được chứng minh độc lập. Unattributed live process phải làm test/hậu kiểm FAIL cho tới khi xử lý đúng quyền; không dùng adoption này để làm sạch báo cáo. Thêm negative control tại pipeline helper → caller → cleanup, không chỉ test riêng `IdentityCleanup` khi đã cho sẵn identity đúng. Giữ startup gate hiện tại.

## P7-2A-R13-02 — P1 — rAF samples không chứng nhận painted frames; detector có false negative trên Chromium thật

Vị trí: [anti-flash-verifier.mjs:89](<D:/VAB AI/work/phase7/lifecycle/anti-flash-verifier.mjs:89>), [126](<D:/VAB AI/work/phase7/lifecycle/anti-flash-verifier.mjs:126>), [150](<D:/VAB AI/work/phase7/lifecycle/anti-flash-verifier.mjs:150>), [package02a-suite.mjs:279](<D:/VAB AI/work/phase7/lifecycle/package02a-suite.mjs:279>), [816](<D:/VAB AI/work/phase7/lifecycle/package02a-suite.mjs:816>).

### Counterexample render thật

Codex dùng Chromium thật trong `startWorker`/owned process lifecycle hiện có, HTML fixture synthetic không network và không sửa app. Ba callbacks có thứ tự xác định trong mỗi rendering opportunity:

```text
restore dark → production CONTINUOUS_FRAME_SAMPLER_SCRIPT → invert light → paint
```

Sampler đọc đúng dark nhưng callback sau nó đổi sang light trước paint. Sau hơn 12 samples, chụp screenshot khi hydration marker của fixture còn false; sau đó dừng inversion, phục hồi dark, đặt marker hydration và tiếp tục lấy mẫu. Đây là negative control phá công cụ đo, không phải khẳng định app VAB AI đang tự flash.

Kết quả thực của negative:

```text
first-paint = 32 ms
ảnh / DOM body tại t=220.9 ms: theme=light, bg=rgb(242,246,252), hydrated=false
final DOM: dark, bg=rgb(11,20,35)
production analyzer: pass=true, violations=0
preHydrationFrames=14, postHydrationFrames=5
```

Control không inversion có ảnh dark và detector PASS. Negative có ảnh light thật nhưng detector vẫn PASS. Runtime test yêu cầu phát hiện màu sai nên FAIL (raw exit 1), trong khi `teardownSuccess=true`, `childRunClean=true`, lifecycleErrors rỗng. Mọi process của lượt kiểm đã được thu hồi.

Ảnh: [màu sai trước hydration](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-13/visual-runtime/phase7-package02a-2026-11-02T04-27-53-234Z/rendered-flash-after-sample-before-hydration.png>), [cuối cùng đã dark](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-13/visual-runtime/phase7-package02a-2026-11-02T04-27-53-234Z/rendered-flash-after-sample-final-dark.png>).

### Coverage và artifact status

- Analyzer chỉ cần `!flashDetected && frames.length>=2`; không đòi coverage first-paint→hydration hoặc có pre/post frames. Hai frames **đều sau hydration tại 10000/10016 ms** vẫn PASS.
- Kiểm CSS dùng `if(frame.bg && ...)`/`if(frame.ink && ...)`, nên hai frames có bg/ink rỗng vẫn PASS. Missing measurement không được trở thành bằng chứng no-flash.
- Summary gán cứng `status:"CONFIRMED_ZERO_FLASH"`, không derive từ coverage, scenario outcomes hay negative control. Summary có thể khẳng định thành công dù scenario thiếu/FAIL.
- Bằng chứng bàn giao có dữ liệu rAF, trace và ảnh là cải thiện thật. Tuy nhiên ảnh `neg-control-flash-detected.png` byte-identical với ảnh dark cuối (`848FF3CC…F2C4`), không chứng minh đã chụp khoảnh khắc flash light như report mô tả. Negative trace/paint-hydration timing riêng không được lưu trong `frameSequences` summary (chỉ có bốn positive sequences).

**Cần sửa:** giữ trạng thái anti-flash **PENDING/PARTIAL**, rút claim “độ nhạy tuyệt đối”/`CONFIRMED_ZERO_FLASH` hiện tại. Kết luận phải phụ thuộc measurement hợp lệ, coverage và negative controls. Cần bằng chứng rendered frames/timeline có mốc first paint và hydration/settled, độ phân giải/gaps được ghi rõ, cùng negative control phát hiện cả thay đổi xảy ra sau callback sampler nhưng trước paint. Dữ liệu rAF hỗ trợ phân tích, không tự đại diện mọi painted frame. Không sửa threshold để lọc đi counterexample, không coi final DOM hoặc một ảnh cuối đúng là đủ. Không cần đổi bố cục hoặc sửa theme sản phẩm nếu chưa chứng minh lỗi sản phẩm.

## Trạng thái phần đã sửa

- **R12-01 startup gate: CLOSED trong phạm vi đã kiểm.** Parent bind rồi gửi start, entry thật trì hoãn next()/prepare/listen tới start; fixture tương đương. Bốn process scenarios độc lập có registry/descendants rỗng ở bind failure và các nhánh thoát quanh ACK; CLI thật chạy và teardown đạt. Không còn hai orphan của vòng 12 trong lượt kiểm này.
- Bảo vệ raw PID/PID reuse của `IdentityCleanup` vẫn có; regression R13-01 nằm ở caller tự cấp ownership mới. Không phục hồi cleanup theo PID trần và không nới identity guard.
- Persistence/theme/brand vẫn đạt, source sản phẩm không bị sửa trong review.
- Anti-flash **chưa đóng**; kết quả hiện là trạng thái samples đã quan sát, chưa chứng minh zero flash toàn cửa sổ render. Không tự mở 2B, Gate hoặc production readiness.

## Raw kết quả và giới hạn

- Unit/startup/probe batch: **63 tests, 60 PASS / 3 FAIL, exit 1**. Trong ba FAIL: hai analyzer assertions; một cleanup probe của reviewer thiếu biến lexical `name` khi thực thi statement trích source (ReferenceError). Giữ nguyên file/kết quả đầu, sửa trong test/output mới.
- Cleanup rerun: **0 PASS / 1 FAIL, exit 1**, lần này assertion ghi rõ signal adapter nhận peer PID. Bound-root standalone variant cũng trả exit 1 với cùng signal sai; không signal OS thật.
- Theme **17 PASS**, exit 0. Render counterexample **1 PASS / 1 FAIL**, exit 1. CLI ứng dụng **8 PASS**, exit 0. Không cộng lượt rerun của cùng case.
- Không chạy nguyên 21 fault/23 aggregate tests để tránh nhánh caller unsafe; **117 PASS** trong Report 13 là self-check bàn giao đã đối chiếu hashes, không phải 117 tests Codex tự chạy lại.
- Lượt HTML counterexample dùng hydration marker có kiểm soát để kiểm công cụ đo; không chứa app, auth hoặc dữ liệu thật. CLI riêng dùng Next/root/env cô lập với CSP hiện có. Các lượt cần CIM chạy ngoài sandbox sau tool approval, không đổi permissions/settings.
- Bản chuẩn bị/finalize có source snapshot và hash đầy đủ. Không xóa evidence cũ, không chạy lại vào output write-once.

## Evidence độc lập

Root: [phase7-package02a-codex-review-13](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-13>).

- `units-results.json`: `44F2A6454B01C743F14CD6956AB3A09394E30674F9E1D8DBAAB63E5C2E94CA91`.
- `cleanup-rerun-results.json`: `234568A48EDA84BEC54E54629BACF10F69A1ED146F10F7B6E9FED5B74933471A`.
- `unattributed-pid-reuse-signalled.json`: `15B844162FF188750A46089AD882A25BEC81AC327AE4EE68E60E2F22A4FD4101`.
- `bound-root-peer-reuse.json`: `6254E384A180F13CF723B1E046B8EE8BD81BABD4F18DB479BD1939AB93164D73`.
- `post-hydration-only-accepted.json`: `EFB305FA96D1519FA1E3B3BC20CD38A0D42F9A75299897F9A57A932D96FD1FE5`.
- `empty-tokens-accepted.json`: `DDB34EAC068CEE4DAE8D27661797366228903AABD24D19FCF103802DEF2250AA`.
- Visual runtime `visual-observations.json`: `31D1F7D30958E36A57C75164C8804E42BE9FBD09898F40BA0DCCDB6D6A025DEE`; wrong-color screenshot `26DE0A93985E1818DB536E7B865F0A3DBF630D8524AB698B3BCBAA2CBC871FFE`.
- `audit.json`: `9F53B744C2A1B0D4BE21924582805926701CF2910059579C43A52687DE495763`; `SHA256SUMS.json`: `26AA6CA4FBE955C77A5DB5195CDE2EB2B56922866DA2344DE8E0D8C50B060E72`.
- CLI độc lập: [phase7-package02a-2026-11-02T04-28-44-053Z](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-2026-11-02T04-28-44-053Z>), manifest `246CA7176B98E38D05D65B038885CA80CD2BF43B2B82DF5F8944B1A4E8C51C56`.

Lệnh đã chạy (output mới khi tái hiện):

```powershell
$env:P7_LIFECYCLE_EVIDENCE_DIR='D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-13/submitted-observations'
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-13/units.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-13/units-results.json
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-13/cleanup-rerun.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-13/cleanup-rerun-results.json
node work/phase7/codex-review-package02a-13/run-visual-probe.mjs
node work/phase7/verify-package02a.mjs
```

Codex chỉ thêm probes/config/review/evidence và dùng ownership lifecycle để kiểm chứng, không sửa source bàn giao/app/frozen/R08/canonical/baseline/Gate/backlog; không cài dependency, commit/reset/clean/stash hoặc spawn subagents. Giữ dirty tree và alignment đã chốt. Tiếp theo sửa hai điểm đo/cleanup nêu trên, giữ startup gate đã đạt, xuất evidence mới và dừng ở ranh giới 2A để review.
