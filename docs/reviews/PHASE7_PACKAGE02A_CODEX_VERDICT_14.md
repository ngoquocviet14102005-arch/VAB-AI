# Codex verdict — Phase 7 Gói 2A, vòng 14

Ngày **02/11/2026**, Asia/Saigon. Review Report 14 và bàn giao `VAB-AI-P7-PACKAGE02A-CLAUDE-REV14`.

**Verdict: BLOCKED — còn một finding P2 về tính đúng của giới hạn quan sát anti-flash.** Cleanup ownership đã sửa đạt; detector pixel mới bắt được counterexample sau rAF. Không phát hiện lỗi theme sản phẩm mới trong lượt này. Không cần viết lại lifecycle/worker hoặc đổi giao diện. Chưa mở 2B, bố cục mới hoặc Gate.

## Kiểm chứng độc lập

- Report 14 SHA256 **`A76B77F6D5143C9C3A53A54EEFC741BCDC1E2F5DA2B914E3677E693BBF4D9B53`**, khớp attachment. **50 hash đầu vào** (48 dòng report + report/index), **206 evidence entries** đều khớp.
- Đã tự chạy lại toàn bộ nhóm bàn giao: **71/71 unit/visual**, **21/21 process faults**, **23/23 aggregate/isolation**, **17/17 theme/brand**, **8/8 CLI ứng dụng thật**. Tất cả raw exit 0. 71 tests gồm một Vitest case chạy worker Chromium có ba tình huống visual; không cộng ba tình huống nội bộ lần nữa.
- CLI độc lập: **65,112 ms**, `teardownSuccess=true`, `childRunClean=true`, `isolationVerified=true`, lifecycleErrors rỗng, `gateEligible=false`. Evidence [phase7-package02a-2026-11-02T06-29-18-511Z](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-2026-11-02T06-29-18-511Z>).
- Bốn regression probes độc lập: **3 PASS / 1 FAIL**. Pipeline bound-root/registry PID reuse không signal peer; post-only/empty-token bị từ chối; PNG light với DOM dark bị phát hiện; phép tính khoảng hở ảnh FAIL. File `reviewer-results.json` thực tế có **6 cases, 5 PASS / 1 FAIL, exit 1**, do có thêm hai observations về audit dữ liệu và cached pixelAnalysis. Không gọi hai observations đó là chứng nhận fail-closed bổ sung.
- ESLint lifecycle/CLI/theme **exit 0**; repository `tsc --noEmit --incremental false` **exit 0**. TypeScript không bao phủ lifecycle `.mjs` ngoài tsconfig.
- **1,847 mục inventory trước/sau không đổi**, gồm source bàn giao, evidence cũ, sáu frozen files và R08; git status trước/sau khớp. Không chứng nhận toàn bộ lịch sử dirty tree.
- Hậu kiểm CIM theo đúng entry fixtures/server/browser-worker không còn process khớp; ownership records của CLI xác nhận owned roots/descendants gone. Không signal peer. Không đọc `.env` thật, không truy cập DB, cài dependency hoặc sửa source bàn giao.

## Trạng thái hai findings vòng 13

**P7-2A-R13-01: CLOSED trong phạm vi đã kiểm.** `registerScenarioCleanup` chỉ đăng ký owner-recorded identities. `unattributedAlive` là diagnostics, không có trường `.created` để được tiếp nhận nhầm; caller fault/aggregate kiểm diagnostics rỗng và fail nếu có. Bound-root + stale registry/PID-reuse probe độc lập dùng helper → caller → `IdentityCleanup` thật, snapshot/signal giả, không có signal tới peer. Test process thật xác nhận owned bị thu hồi và peer còn sống trước khi được test tự dispose bằng handle sở hữu.

**P7-2A-R13-02: đã khắc phục false negative cụ thể và thiếu measurement; còn PARTIAL ở độ chính xác coverage.** Chromium worker dùng collector/analyzer production bắt cả flash nhiều frame tự phục hồi và flash sau sampler trước paint; control B có DOM samples không phát hiện nhưng rendered PNG phát hiện light. Đã xem ảnh control B bàn giao: ảnh thực sự light, khác ảnh dark phục hồi. Post-hydration-only và empty measurement bị từ chối. Summary không còn gán cứng `CONFIRMED_ZERO_FLASH`; Report 14 thu hồi claim quá mức của Report 13. Finding còn lại bên dưới thuộc cùng yêu cầu ghi đúng gaps/giới hạn quan sát.

Startup gate R12-01 tiếp tục đạt trong fault suite, không có thay đổi hành vi startup của `harness-core.mjs` so với snapshot vòng 13 (chỉ đổi revision manifest). Persistence/theme/brand tiếp tục đạt.

## P7-2A-R14-01 — P2 — Khoảng chờ nhận một ảnh bị trừ khỏi khoảng thời gian chưa quan sát

Vị trí: [anti-flash-verifier.mjs:1013](<D:/VAB AI/work/phase7/lifecycle/anti-flash-verifier.mjs:1013>), [1132](<D:/VAB AI/work/phase7/lifecycle/anti-flash-verifier.mjs:1132>), [1158](<D:/VAB AI/work/phase7/lifecycle/anti-flash-verifier.mjs:1158>), [1352](<D:/VAB AI/work/phase7/lifecycle/anti-flash-verifier.mjs:1352>).

Collector ghi screencast `startMs` từ `metadata.timestamp` và `endMs` khi handler nhận event. Tài liệu protocol cục bộ định nghĩa timestamp này là **Frame swap timestamp** (`node_modules/playwright-core/types/protocol.d.ts:14585`). Đây là thời điểm của một frame; khoảng tới khi nhận event không phải video cho cả khoảng đó. Tương tự, screenshot PNG là một ảnh trong bracket gửi lệnh → nhận kết quả, không chứng minh pixel giữ nguyên suốt bracket.

Analyzer hiện tính:

```javascript
const dead = Math.max(0, next.startMs - previous.endMs);
```

Điều này coi capture/delivery duration của ảnh trước là thời gian đã được quan sát liên tục. Thời gian truyền/xử lý càng dài có thể làm số `maxUnobservedRenderGapMs` càng nhỏ dù không thêm một frame nào.

Probe độc lập gọi **analyzer production** với PNG hợp lệ và DOM đúng:

```text
frame swap 1 = 40 ms; nhận event 1 = 140 ms
frame swap 2 = 200 ms; nhận event 2 = 300 ms
first paint = 24 ms; hydration/settled = 180 ms
hai PNG đều dark, có foreground

samplingResolution.renderedFrames.maxGapMs = 160
coverage.maxUnobservedRenderGapMs = 60
status = PASS_OBSERVED_RENDERED_AND_DOM
```

Hai frame swap cách nhau **160 ms**; không thể dùng 100 ms chờ event đầu để chứng nhận chỉ có 60 ms chưa quan sát. Assertion yêu cầu giới hạn không nhỏ hơn 160 ms trả FAIL. Đây là lỗi phép đo/diễn giải độ bao phủ, **không phải bằng chứng VAB AI đã flash thực tế**. Không coi PNG dark cuối là sai, cũng không phủ nhận detector đã bắt các controls.

Report 14 dùng metric này để kết luận worst gap **74.6 ms**; CLI độc lập báo **47 ms** qua cùng phép tính. Cả hai chưa được chứng nhận là giới hạn trên đúng. Audit source/evidence còn cho thấy capture latencies dài, nhưng không lấy riêng khoảng cách screencast để kết luận gap thực của toàn bộ collector, vì các screenshot có thể thêm điểm quan sát.

**Cần sửa hẹp:** phân biệt frame-swap point, delivery latency và thời điểm screenshot còn bất định. Tính gap/cadence bảo thủ trên các điểm quan sát hoặc uncertainty bounds hợp lệ; không trừ delivery/capture duration như continuous coverage. Nếu chưa suy được giới hạn trên thì ghi `unknown`/`PARTIAL`, không dùng con số đó làm giới hạn độ nhạy. Bao gồm đầu/cuối cửa sổ được tuyên bố và thông tin lỗi/mất mẫu nếu có; không biến midpoint thành timestamp chính xác khi chưa có căn cứ. Giữ kết luận chỉ trong dữ liệu đã quan sát, không yêu cầu hoặc tuyên bố độ nhạy tuyệt đối.

Thêm regression với delivery chậm và các bracket screenshot dài/chồng nhau; thêm độ trễ nhận event không được làm coverage tốt lên khi không có frame mới. Có thể giữ tên status no-flash trong các mẫu đã quan sát nếu diễn giải đúng, nhưng phải sửa con số/claim về giới hạn quan sát trong report mới. Không sửa app theme, CSP, worker ownership hoặc các threshold chỉ để làm probe xanh.

## Evidence và giới hạn

Evidence reviewer: [phase7-package02a-codex-review-14](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-14>). Source probes/config/finalize: [codex-review-package02a-14](<D:/VAB AI/work/phase7/codex-review-package02a-14>).

- `audit.json`: **`04D4C272998899680B4EF6A25898EFD4D8C64D8C590A62352993DAA9E9804F7D`**.
- `SHA256SUMS.json`: **`1C01EF610B5A765CA6DF5B8621AF19B5EE39D5E6147D07BCE3A1C4340ED4260E`**.
- `reviewer-results.json`: **`08BDAFBD3C4C07F2427E75FD7CA376311BBFC8D93EEF7D7D18CC2E798B4DAA83`**.
- `reviewer-observations/independent-screencast-delivery-gap.json`: **`91E0644D158EB2CE112382F852AD3E5673D973D8E66F6F7511D81FA12E12B7E2`**.
- CLI manifest: **`4E2E49259240AAB4EA47DC13A25037CCDE1FAABAD0AD0BFC8E85B708ECEE3272`**; anti-flash summary: **`F3DAEBB87A8D001562DF749D6866429B96E83E93446AE599C468A1BAA12C9FCB`**.

Lệnh dùng config reviewer mới, `envDir` không trỏ repository `.env`, output/evidence mới. Batch đầu chọn ba file hiện có và ba tên file không tồn tại nên Vitest thực thi **31** tests; batch sau chạy đúng ba unit files còn lại và hai process suites (**84** tests). Đã đối chiếu theo file/case, tổng nhóm bàn giao là 71 + 21 + 23, không bỏ unit hoặc cộng trùng. File raw exit lưu riêng vì shell ghi evidence sau lệnh có thể exit 0 dù Vitest exit 1. Probe FAIL được giữ nguyên.

Các lượt cần CIM/Chromium thật chạy ngoài sandbox qua tool approval trong phạm vi authorization. No-DB và isolation căn cứ manifest/runtime của các lượt đã chạy; không đọc bí mật. Một observation cho thấy API chấp nhận cached `pixelAnalysis` thay cho việc decode lại buffer: collector production tự decode trước khi truyền, nên không nâng thành finding về input không tin cậy trong phạm vi này.

Chỉ cần sửa R14-01 và đính chính bound coverage; không cần chạy lại nguyên fault/aggregate nếu source lifecycle không thay đổi. Dừng ở Gói 2A để review phần sửa hẹp. Chưa cấp quyền 2B/UI/Gate.
