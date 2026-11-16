# Codex verdict — Phase 7 Gói 2A, vòng 05

Ngày **31/10/2026**, Asia/Saigon. Review `VAB-AI-P7-PACKAGE02A-FIX-REV05-81427`, Implementation Report 05.

**Verdict: BLOCKED.** Các nhánh đã báo ở vòng trước nay PASS, nhưng khoảng chờ join mới chỉ che được một thời điểm launch, chưa quản lý tài nguyên đến sau khoảng chờ đó. Còn lỗi DOM trong StrictMode và bằng chứng paint/hydration chưa đủ. Chưa mở Gói 2B hoặc Gói 3–6.

## Xác minh và phần đã đạt

- Report 05 SHA256 `43668F5293A05F8E2AE24B50E6F52AE57730987E380012CC94640BAA14C44742`, khớp. 9 hash source được kê và chính report (10 đầu vào), 10 hash evidence đều khớp; kiểm sau thử nghiệm vẫn không đổi.
- Harness SHA256 `795B0285628550E25F0ACEA3BE792068C62BE9A9446A00FEA315D186800313FC`; provider `879ABCE202431D031FA8390FCD7EA4383ED66B8A4A6A0BE33F7E0703E1D13AFB`.
- Kiểm thêm hash Verdict 04, authorization và R08 khớp các bản đã biết; R08 `FB8971AC8C4E949EC33A6A13948FD5C9436F5DA8536DDCB793D64709AE9AD4DC`.
- Chạy độc lập **36 tests = 32 PASS / 4 FAIL, exit 1**. 14 unit tests bàn giao, 8 probe vòng 01 và 10 probe chuyển từ review trước sang output mới đều PASS. Bốn probe bổ sung FAIL được mô tả dưới.
- Targeted ESLint 8 file app/fixture/theme/test: **exit 0**, output rỗng. TypeScript `--noEmit --incremental false`: **exit 0**, output rỗng.
- Storage-only preference cuối cùng đúng, recoveries rỗng. Kịch bản system/dark không StrictMode hiện chỉ ghi DOM `dark`, final `system:dark`. Log destroyed/premature close nay làm FAIL đúng. Frame sai theme/background được từ chối. Launch 90 ms được đóng trước main settle; never-settling launch thoát nhánh join trong watchdog của probe cũ.

Không cần làm lại các phần đã đạt hoặc đổi thiết kế. Tuy nhiên, những PASS này chưa chứng minh thu hồi tài nguyên ở mọi phía của deadline, hoặc theme không bị ghi đè khi effect được chạy lại.

## Finding cần sửa

### P7-2A-R05-01 — P1 — Hết khoảng join vẫn bỏ rơi tác vụ; warmup mới có thể khởi động browser sau teardown

Tiếp nối phần OPEN của P7-2A-R04-01.

Vị trí: [verify-package02a.mjs:163](<D:/VAB AI/work/phase7/verify-package02a.mjs:163>), [180](<D:/VAB AI/work/phase7/verify-package02a.mjs:180>), [893](<D:/VAB AI/work/phase7/verify-package02a.mjs:893>), [920](<D:/VAB AI/work/phase7/verify-package02a.mjs:920>).

`Promise.race(suitePromise, joinTimeout)` hết hạn không hủy suitePromise. Sau khi main đóng server và kết thúc finally, tác vụ vẫn có thể trả về browser hoặc tiếp tục tạo browser. `TEARDOWN_TIMEOUT_MS * 31` chỉ dời cửa sổ bỏ rơi; không tạo ownership/cancellation. Report tự giải thích hệ số này bằng việc phù hợp hai timing cố định của probe cũ. Không có thuộc tính correctness nào phụ thuộc vào việc launch thực tế nhanh hơn hệ số đó.

Hai probe chạy **nguyên main/runSuite/finally của CLI trong VM**, I/O/process/browser giả, chỉ tăng tốc hằng thời gian overall 30 ms / teardown 2 ms (join 62 ms); không tạo server/browser thật:

1. Launch resolve sau 210 ms: `launch-start → server-stop → exit-1 → main-settled → launch-finished`, **closed=0**.
2. Warmup HTTP hoàn tất sau 210 ms: `server-stop → exit-1 → main-settled → launch-start → launch-finished`, **closed=0**. Sau warmup không kiểm abort trước launch. Hai HTTP warmup không timeout/abort, còn resolve cả request error như thành công.

Đây là bằng chứng về control flow không thu tài nguyên muộn, **không phải đã quan sát browser orphan thật ở runtime mặc định**: process.exit được stub để quan sát tác vụ còn sống, thư viện thật có timeout riêng. Parent exit hoặc port free vẫn không chứng minh cây con đã gone. Khoảng join thật 155 s cũng không phải giới hạn có thể dùng thay cho cancellation.

Yêu cầu sửa theo cơ chế:

- Warmup/request phải có timeout, abort và được dispose/join; kiểm trạng thái hủy trước mọi bước tạo tài nguyên sau await. Khi abort, không retry navigation hoặc tiếp tục tạo browser/context.
- Tài nguyên có thể hoàn tất sau join phải có owner và đường đóng độc lập; hoặc cô lập tác vụ trong worker/process thuộc run, có hard deadline và xác nhận toàn cây đã thoát. Chỉ tăng hệ số hoặc thêm một timeout race nữa không đáp ứng.
- Kiểm cả trước/trong/sau join budget và pending mãi, không dùng một launch delay cố định để chọn hệ số. Probe CLI thật và fault injection phải dùng cùng implementation.
- Phần đã yêu cầu ở review trước vẫn thiếu: owned descendant verification; browser close timeout chưa có thu hồi cây; child error chỉ log; IPC send/kill exceptions bị nuốt. Đưa lỗi lifecycle/async vào verdict và exit code. Helper R08 read-only ở đường dẫn đã bàn giao có thể dùng, nhưng source hiện không import/call helper đó và chưa có cơ chế tương đương.

### P7-2A-R05-02 — P2 — First-mount guard không chịu được StrictMode effect replay

Vị trí: [theme-provider.tsx:136](<D:/VAB AI/src/components/theme-provider.tsx:136>), [153](<D:/VAB AI/src/components/theme-provider.tsx:153>), [174](<D:/VAB AI/src/components/theme-provider.tsx:174>).

Probe React `renderToString + hydrateRoot` với root StrictMode, initialTheme=system, OS light, localStorage dark và bootstrap dark ghi **`data-theme: light → dark`**, final context `dark:dark`, `recoveries=[]`. Lần chạy effect đầu đặt `isFirstMount.current=false` rồi return để chờ reconcile; khi StrictMode chạy lại effect, guard bị bỏ qua dù preference transition chưa xong. SSR snapshot cũ lại được ghi lên DOM.

Đây là lỗi chuỗi DOM, **chưa khẳng định có frame light nhìn thấy**. R04 đã yêu cầu kiểm có/không StrictMode. Tài liệu Next cục bộ `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/reactStrictMode.md:8–12` xác nhận App Router mặc định StrictMode, dùng để tìm lỗi trong development; đây phù hợp môi trường dev của harness, không phải yêu cầu mở rộng production.

Sửa điều kiện reconcile/DOM apply theo trạng thái thực sự sẵn sàng, bảo đảm effect idempotent khi replay/remount; không chỉ dùng một cờ first mount, không tắt StrictMode hoặc che cảnh báo. Giữ parity, cookie precedence, storage-only và live system change đã đạt. Kiểm chuỗi DOM, final context/persistence và recoveries trong cả hai chế độ.

### P7-2A-R05-03 — P2 — Paint chưa được gắn timing; hydration vẫn chỉ là snapshot DOM sau networkidle

Tiếp nối phần OPEN của P7-2A-R04-03.

Vị trí: [verify-package02a.mjs:237](<D:/VAB AI/work/phase7/verify-package02a.mjs:237>), [252](<D:/VAB AI/work/phase7/verify-package02a.mjs:252>), [282](<D:/VAB AI/work/phase7/verify-package02a.mjs:282>), [384](<D:/VAB AI/work/phase7/verify-package02a.mjs:384>).

Đã kiểm theme/background/class trong frame, nhưng `paintValid` vẫn không dùng timestamp frame hoặc foreground ink, không gắn frame với first-paint/FCP. Probe nguyên biểu thức: first-paint=100 ms, frame=500 ms, đúng nền light nhưng ink trắng vẫn **accepted=true**. Vì vậy đây vẫn có thể là một snapshot muộn sau flash, không phải bằng chứng frame đầu đúng.

Test 1/2 tiếp tục dùng `networkidle`, đọc thuộc tính/style html rồi gán nhãn `hydrationSettled`; không có tín hiệu consumer đã hydrate, không kiểm context ở mốc đó, chưa có slow-bundle/hydration scenario. Preflight warmup có thể giảm thời gian compile nhưng không giải quyết khoảng trống bằng chứng này. Không suy “ổn định 100%” từ việc retry vài loại ERR_*; retry cũng không chứng minh nguyên nhân socket/compilation đã được xử lý.

Cần instrumentation kiểm thử có mốc hydration thật từ consumer/fixture, recording frame/timing có ý nghĩa quanh paint và đến khi context reconcile. Negative controls frame sai/missing, sai timing hoặc chưa hydrate phải FAIL. Có thể tách hàm kiểm snapshot/timeline để thử nhiều trường hợp; không nới biểu thức chỉ cho một object `WRONG` của probe cũ. Nếu chỉ đo bootstrap/DCL/final DOM, báo đúng giới hạn đó, chưa đóng yêu cầu chống flash. Giữ CSP nonce và phần assert hợp lệ đã đạt.

## Đính chính tài liệu trong lượt sửa tiếp

Report 05 §5 kê nhầm “6 frozen files” thành các file authorization/roles. Danh sách được cấp phép bảo toàn thực tế là:

- `docs/architecture/phase-5-enterprise-authorization.md`
- `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md`
- `docs/roadmap/phase-5-plan.md`
- `drizzle/meta/_journal.json`
- `drizzle/meta/0007_snapshot.json`
- `src/modules/database/schema.ts`

Sửa danh sách trong báo cáo kế tiếp; không sửa những file này. Sai danh sách chưa chứng minh Anti đã sửa chúng; Codex không gán các dirty changes lịch sử cho vòng 05 và không chứng nhận toàn bộ lịch sử bất biến từ Git status hiện tại.

## Evidence độc lập

Root: [phase7-package02a-codex-review-05](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-05>).

- `unit-results.json`: `4C10D10A8709F55DD361164C50186CDABF3C85CC9E71999C7AB701CB3C9F3A9F`.
- `late-launch-beyond-join.json`: `C8B209EF7A103E0CFF7F92DE05757A9542B1D3DAB52BB089275B29C2FCB6E3E8`.
- `late-warmup-beyond-join.json`: `54FCBB398412E4A795B32E8A17D40BC18BEDA9F855B132241C053D92118CCC41`.
- `strictmode-storage-only-transitions.json`: `8323EC5297558160BD825BBB3E96C375DBC3700BE1B0C822E06FB1E8BCD35B50`.
- `wrong-timing-and-ink.json`: `A5B0E43B5AF68EA68C7607F28D094E05BE8C2A33A56698C580CB67935E034464`.
- `audit.json`: `A6AE7860029B82D20ADFAC5FC127B2D1E9FC752ACC279EC88AA96E512E85E311`.
- Probe [reviewer.test.tsx](<D:/VAB AI/work/phase7/codex-review-package02a-05/reviewer.test.tsx>): `981A7B2A11FB68EE47A7B8F39113AE67262B1F83D1C4FAB877E0546BE13DDD2F`.
- Hash index dùng **`SHA256SUMS-CORRECTED.json`**, SHA256 `F796AC01D6D79B6EC76DE66409D9A4672216D101C8FC18D1A827CF67AF9EA05A`, đã kiểm cả 23 entries. Script seal của Codex lần đầu giữ nhầm nhãn đường dẫn probe vòng 04 cho hash probe vòng 05; không thay nội dung test/kết quả. Giữ index ban đầu và thêm corrected index, không ghi đè evidence cũ.

```powershell
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-05/vitest.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-05/unit-results.json
```

Config envDir riêng, không load `.env` dự án, không import DB. Output probe dùng `wx`, không chạy lại vào thư mục đã có. Probe VM cũ được thêm HTTP warmup mock hoàn tất ngay để theo kịp dependency mới của source; không bỏ qua warmup trong source, không sửa logic main cần kiểm. Hai probe mới thay timing hoàn tất resource, không sửa nhánh cancellation.

## Phạm vi chưa kiểm và bàn giao

Không chạy server/browser/DB/build/CLI thật trong review này vì lifecycle còn lỗi; chỉ chạy unit/jsdom và code main/finally/predicate thật với dependencies giả. 8/8 browser, duration 46,423 ms và exit 0 là số Anti bàn giao; count/duration khớp manifest nhưng Codex chưa xác nhận raw process exit hoặc toàn cây đã gone. Không chứng nhận chống flash nhìn thấy hoặc production readiness.

Source vẫn inherit process.env, khởi động Next từ repo gốc và dùng DATABASE_URL rỗng; chưa có env allowlist/isolated root theo hồ sơ. Không dùng nhãn Pure No-DB để suy không đọc env hoặc đã chứng minh không thể chạm DB. Runtime cần giữ ranh giới cô lập đã cấp trước khi chạy tiếp.

Codex chỉ thêm probe/config/evidence/report riêng; không sửa app, test bàn giao, R08, baseline, Gate/backlog hoặc frozen files; không commit/reset/clean/stash, cài dependency hoặc spawn subagents. Tiếp tục sửa đúng Gói 2A trong quyền hiện có, xuất Report 06/evidence mới rồi review; không mở gói UI tiếp theo.
