# Codex verdict — Phase 7 Gói 2A, vòng 02

Ngày hoàn tất review: 31/10/2026. Review Report 02 ngày 30/10/2026 / nhiệm vụ `VAB-AI-P7-PACKAGE02A-FIX-96521`; giữ nguyên ngày và evidence lịch sử của lượt bàn giao.

**Verdict: BLOCKED.** Đã sửa đúng các nhánh preference/fallback trước đó; lint và typecheck đạt. Chưa đóng lifecycle và first-paint evidence; có lỗi hydration mới được tái hiện. Không mở Gói 2B.

## Đầu vào và kiểm chứng độc lập

- Report 02 SHA256 `C98062A1342D97A8440763AF3757521B746EF4F99527BEC0056A8E92E0C828C8`, khớp.
- Đọc toàn bộ theme provider/script, fixture, harness 866 dòng, tests/evidence liên quan. Kiểm 14 hash đầu vào, tất cả khớp; gồm hai file probe/config Codex vòng 01 vẫn nguyên hash. Kiểm 10 hash evidence Anti mới, tất cả khớp.
- Chạy lại **20 test/probe cũ: 20 PASS**. Bổ sung **4 probe: 4 FAIL**. Tổng **24 tests: 20 PASS / 4 FAIL, exit 1**.
- Targeted ESLint trên 7 file triển khai/fixture: **exit 0**, output rỗng. `node node_modules/typescript/bin/tsc --noEmit --incremental false`: **exit 0**, output rỗng.
- Chỉ thêm probe/config/evidence/review mới. Không sửa app, probes vòng trước, baseline, R08, Gate/backlog hoặc frozen files. Không chạy Next server/browser/DB/build trong review này. Không kiểm độc lập được mọi hành động của lượt Anti vì không có snapshot trước lượt đó.

## Trạng thái finding cũ

- **P7-2A-R01-02: CLOSED** cho lỗi cookie system bị localStorage ghi đè, qua source và hai probe cũ.
- **P7-2A-R01-03: CLOSED** cho lỗi cookie getter/parse làm bỏ dở bootstrap, qua source và hai probe cũ.
- **P7-2A-R01-05: CLOSED** cho lỗi lint đã nêu, kiểm lại ESLint/typecheck đạt.
- **P7-2A-R01-01: PARTIALLY FIXED / OPEN.** Bốn nhánh teardown cũ đạt, nhưng lifecycle toàn harness vẫn chưa bounded/an toàn ở các nhánh dưới.
- **P7-2A-R01-04: PARTIALLY FIXED / OPEN.** Fixture gọi context thật, multitab, nonce equality và render logo/icon đã được bổ sung. First paint và fail-on-browser-error chưa được chứng minh đúng.

## Finding phải sửa

### P7-2A-R02-01 — P1 — Lifecycle còn hang, timer leak và suite tiếp tục sau timeout

Vị trí: [verify-package02a.mjs:717](<D:/VAB AI/work/phase7/verify-package02a.mjs:717>), [724](<D:/VAB AI/work/phase7/verify-package02a.mjs:724>), [748](<D:/VAB AI/work/phase7/verify-package02a.mjs:748>), [772](<D:/VAB AI/work/phase7/verify-package02a.mjs:772>), [800](<D:/VAB AI/work/phase7/verify-package02a.mjs:800>).

1. Có hai timer 180000 ms. `overallTimer` chỉ giữ timer log; timer reject ở dòng 724 không giữ handle và không clear. Khi suite thành công, timer reject vẫn giữ event loop. Probe thực thi nguyên wrapper try với runSuite no-op và timer registry xác nhận còn một timer 180000 ms sau finally. Duration 52.2 giây trong manifest không chứng minh CLI exit sau 52.2 giây.
2. `Promise.race` không hủy `runSuite()`. Nếu timeout khi launch/browser đang pending, finally có thể chạy khi `browser` chưa được gán; suite vẫn có thể tiếp tục launch/spawn/ghi evidence sau đó. Cần dừng công việc, chờ các tác vụ đã tạo và xác nhận resources gone trước khi hoàn tất.
3. `await browser.close()` và chờ flush stream đều không có deadline. Hai probe chạy nguyên thân finally với child đã exit, lần lượt browser.close không resolve hoặc log không finish, đều còn pending sau watchdog 60 ms dù deadline thử là 2 ms. Browser close treo còn ngăn teardown server được gọi.
4. Child/IPC/stream error collection và owned descendant verification vẫn chưa được thực hiện đầy đủ. Chỉ đọc parent exit hoặc port free không chứng minh browser/tree gone. Chưa dùng TreeTracker hoặc phương án tương đương đã probe.

Yêu cầu: dùng helper lifecycle R08 đã review như library, **không sửa R08**, và một wrapper Phase 7 có API/injection kiểm được đúng code CLI. Hoặc chứng minh phương án tương đương bằng probe đầy đủ. Dọn timer, hủy/join suite khi timeout, deadline độc lập cho browser/stream/server, thu lỗi async/IPC/child và kiểm actual exit của process tree thuộc run. Không sửa để chỉ qua bốn probe cũ.

### P7-2A-R02-02 — P2 — Provider đọc client storage ngay trong initializer gây hydration mismatch

Vị trí: [theme-provider.tsx:120](<D:/VAB AI/src/components/theme-provider.tsx:120>) (lazy initializer đọc client cookie/storage trước initialTheme); [fixture-client.tsx:29](<D:/VAB AI/src/app/(test)/phase7-fixture/fixture-client.tsx:29>) (consumer hiển thị theme/resolved).

Kịch bản hợp lệ: request chưa có cookie, localStorage còn dark. SSR nhận initialTheme=system và render consumer `system:light`. Script trước paint phục hồi dark. Khi hydrate cùng props SSR, initializer đọc cookie/storage client thành dark và render `dark:dark`, khác markup server.

Probe dùng chính ThemeProvider với React `renderToString` và `hydrateRoot` trong jsdom, chạy bootstrap thật trước hydrate. React gọi onRecoverableError với **“Hydration failed because the server rendered text didn't match the client”**, dựng lại tree. Đây là lỗi SSR/hydration, không phải chỉ khác attribute html có chủ đích.

Yêu cầu: server snapshot và lần hydrate đầu của context/consumer phải nhất quán, sau đó đồng bộ preference theo lifecycle React phù hợp mà vẫn giữ DOM theme đúng trước paint. Không dùng suppressHydrationWarning cho consumer, không bỏ hiển thị trạng thái của fixture hoặc tắt cảnh báo để qua bài kiểm. Kiểm storage-only preference, cookie blocked, cookie conflict và reload; browser ghi mọi pageerror/hydration error để làm lượt FAIL.

### P7-2A-R02-03 — P2 — First-paint assertion không tồn tại, báo cáo mô tả sai evidence

Vị trí: [verify-package02a.mjs:150](<D:/VAB AI/work/phase7/verify-package02a.mjs:150>), [186](<D:/VAB AI/work/phase7/verify-package02a.mjs:186>), [215](<D:/VAB AI/work/phase7/verify-package02a.mjs:215>), [251](<D:/VAB AI/work/phase7/verify-package02a.mjs:251>); Report 02 §1.4 và §3.3.

MutationObserver ghi lần DOM mutation đầu tiên rồi không cập nhật nữa; đó không phải paint event. Manifest thực tế của cả P7-2A-01/02 ghi `firstPaint.dataTheme=null`, `dataColorScheme=system`, `hasDarkClass=false`. Trong khi báo cáo gọi đây là first paint light/dark đã PASS. Điều kiện `pass` hoàn toàn không dùng `evaluated.firstPaint`, chỉ kiểm trạng thái sau networkidle và nonce.

Không thể từ dữ liệu null này kết luận có FOUC, cũng không thể khẳng định đã chứng minh không FOUC. Cần đo đúng và assert mốc đo. `browserLogs` vẫn chỉ được thu ở một số page, không đưa vào verdict; các trang fixture không có collection đầy đủ. Vì thế câu “0 lỗi console/hydration” không được phép suy từ PASS hiện tại.

Yêu cầu: cơ chế quan sát trước/ở paint có quan hệ timing rõ (và trường hợp hydration/client bundle chậm), assert đúng theme/màu tại mốc đó; chọn light/dark/system rõ ràng qua context thật. Chặn hoặc trì hoãn hydrate trong probe phù hợp để phân biệt bootstrap hoạt động với provider sửa muộn. Thu browser errors cho mọi context/page và làm lỗi liên quan FAIL. Xuất addendum đính chính claim Report 02, không ghi đè evidence cũ. Giữ kiểm nonce equality đã sửa đúng.

## Evidence của Codex

Root: [phase7-package02a-codex-review-02](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-02>).

- [unit-results-r02.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-02/unit-results-r02.json>): `DDFD0EDEE65A196B55597EDE552379A71092ED1140C192409877A92508FE00EF`.
- [hydration-observation.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-02/hydration-observation.json>): `9A80B12C1A224179AD9F7431ABA72EA8CD67D5B5408FF35AA82DA7A7C2843D86`, gồm server markup, client text và lỗi React đầy đủ.
- [deadline-timer-observation.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-02/deadline-timer-observation.json>): `CE7C849DBAA408BC73045EAC29DF51ABD66409D7975F1D3BF893D162A0B8459B`, activeTimersMs=[180000].
- [browser-close-observation.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-02/browser-close-observation.json>) và [log-flush-observation.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-02/log-flush-observation.json>): mỗi file `6353595C67511142F28706871EC8F951925B2DFAA114DB3AF7B660658EB73B4A`.
- [audit.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-02/audit.json>): `89EDE95FEA0B4470E3AFE34CC8D75DB4F2C6D068E1AD3AD4F81EFF69F08534FC`, gồm input/evidence hash, số test, firstPaint thực tế trong manifest Anti và kết quả lint/typecheck.
- [SHA256SUMS.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-02/SHA256SUMS.json>): toàn bộ hash probe/config/log/evidence. Probe mới tại `work/phase7/codex-review-package02a-02/reviewer.test.tsx`, SHA256 `1B5CB697CACD6160327DAAF97B273D2C351322A9E7908CD5DC7258596521DF2E`.

Lệnh test:

```powershell
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-02/vitest.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-02/unit-results-r02.json
```

Lượt đầu cùng config cũng 20 PASS/4 FAIL; lượt r02 chỉ bổ sung ghi observation để có bằng chứng đầy đủ, không đổi kỳ vọng. Output hai lượt giữ riêng. EnvDir config là thư mục probe riêng; không load `.env` dự án và không import DB.

Đã xem screenshot brand/contrast bàn giao: logo/icon có hiện trên fixture; ảnh này có DOM đang dark nhưng context hiển thị system/light vì bài contrast ép DOM trực tiếp. Không dùng ảnh đó làm bằng chứng nút theme/provider đã chuyển sang dark hoặc cả hai theme đã được review hình ảnh.

## Giới hạn và hướng tiếp theo

Chưa chạy CLI/browser thật vì lifecycle còn lỗi; chưa kiểm first paint browser độc lập, production route guard fixture, DB/no-DB network hoặc process tree thật. Probe lifecycle dùng code wrapper/finally thật với dependencies giả; probe hydration dùng React SSR/hydrate thật trong jsdom, chưa phải Next browser E2E.

Anti tiếp tục sửa riêng Gói 2A trong quyền đã cấp. Cần tập trung ba finding này; các lỗi đã đóng không cần thiết kế lại. Giữ nguyên probe/evidence/reports cũ. Xuất Report 03 và evidence mới, kèm raw CLI exit/duration thực và failure probes cho wrapper CLI. Không tự chuyển Gói 2B hoặc công bố toàn ứng dụng đã hỗ trợ dark mode.
