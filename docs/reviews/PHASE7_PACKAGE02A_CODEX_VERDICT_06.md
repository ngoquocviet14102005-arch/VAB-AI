# Codex verdict — Phase 7 Gói 2A, vòng 06

Ngày **31/10/2026**, Asia/Saigon. Review `VAB-AI-P7-PACKAGE02A-FIX-REV06-59283`, Implementation Report 06.

**Verdict: BLOCKED.** Các kịch bản vòng trước đã đạt, nhưng nhánh đóng browser khi cancellation chưa xác nhận hoàn tất, lỗi taskkill còn bị mất; guard theme mới gây lỗi thao tác khi cookie không ghi được. Đo paint đã có màu/timing nhưng chưa chứng minh frame đầu hoặc không flash. Chưa mở Gói 2B hay Gói 3–6.

## Xác minh và phần đã đạt

- Report 06 SHA256 `77734622D13DBD9C7095EFC6629A1A6AC32D23E5C6CF0523D2F0F0148AC85A49`, khớp. 9 hash source được kê và chính report (10 inputs), 10 hash evidence đều khớp; kiểm sau thử nghiệm không thay đổi.
- Harness SHA256 `F2D4B91BFD69A762E7C956B5712E53C7D9DB8932A2F563DB8FAD27D2C1915F23`; provider `CEA0BCC0FC71CA5846CEE0A6E2B4D6D767CDF386C95A90B63629A46B4B86FCF5`.
- Kiểm độc lập **42 tests: 37 PASS / 5 FAIL, exit 1**. 15 unit tests bàn giao, 8 probe vòng 01, 14 probe kế thừa review trước đều PASS. Năm probe bổ sung FAIL được mô tả dưới. Không sửa probe/evidence lịch sử.
- Targeted ESLint trên 8 file app/theme/brand/fixture/test: **exit 0**, output rỗng. TypeScript `--noEmit --incremental false`: **exit 0**, output rỗng.
- StrictMode storage-only hiện chỉ ghi DOM dark, context cuối dark:dark, recoveries rỗng. System/dark, cookie precedence, storage-only cuối cùng và các probe log đã báo đều đạt.
- Warmup sau abort không tạo browser trong probe cũ; launch vượt join budget nay gọi close được một lần khi main vẫn còn sống trong mô hình VM. Đã thêm mảng lifecycleErrors vào verdict; các cải thiện này được ghi nhận, không yêu cầu làm lại phần đã đạt.
- Danh sách sáu frozen files trong Report 06 đã đính chính đúng.

## Finding cần sửa

### P7-2A-R06-01 — P1 — Cờ “đã đóng” đánh dấu attempt thay vì completion; tree-kill errors chưa được thu

Tiếp nối phần OPEN của lifecycle P7-2A-R05-01.

Vị trí: [verify-package02a.mjs:14](<D:/VAB AI/work/phase7/verify-package02a.mjs:14>), [227](<D:/VAB AI/work/phase7/verify-package02a.mjs:227>), [995](<D:/VAB AI/work/phase7/verify-package02a.mjs:995>), [1035](<D:/VAB AI/work/phase7/verify-package02a.mjs:1035>), [1052](<D:/VAB AI/work/phase7/verify-package02a.mjs:1052>).

**1. Cancellation close không được await/thu lỗi đúng.** Hook launchPromise.then đặt `b.__vabClosed=true` **trước** `await b.close()` và nuốt lỗi. Trong finally, nếu cờ true thì closeAction lập tức trả true, không đợi close đang chạy và không biết close đã reject. Đây là cờ “đã bắt đầu đóng”, không phải bằng chứng đóng hoàn tất.

Hai probe chạy đúng main/runSuite/finally của CLI trong VM với dependencies giả, chỉ rút overall=20 ms, launch=40 ms, teardown=2 ms:

- close không bao giờ resolve: events `launch-start → launch-finished → close-start → exit-1 → main-settled`; manifest **teardownSuccess=true, lifecycleErrorsCount=0**, dù browser chưa xác nhận đóng.
- close reject `CLOSE_FAILED`: cùng kết quả **teardownSuccess=true, lifecycleErrorsCount=0**; lỗi bị nuốt trong hook.

**Toàn run trong hai probe vẫn FAIL/exit 1 do deadline**; không gọi đây là whole-run false PASS. Finding là thông tin teardown sai và đường thu hồi/lỗi cleanup bị bỏ qua. Với CLI thật, process.exit(1) còn chấm dứt khả năng chạy callback đến muộn; việc mock process.exit rồi thấy close được gọi sau main không chứng minh an toàn tài nguyên ngoài tiến trình cha.

**2. taskkill trả lỗi bình thường không đi qua catch.** `spawnSync(...)` thường trả `{error,status,signal,stderr}`. Helper không kiểm kết quả này. Probe nguyên killProcessTree với hai kết quả giả `{status:null,error:ETIMEDOUT}` và `{status:1,stderr:'Access is denied'}` đều cho errCollector **[]**. Không hề gọi taskkill thật trong review. Vì vậy câu “toàn bộ lỗi process kill được thu” chưa đúng. Source còn kill parent trước taskkill tree, không snapshot/creation-identity của descendants, chỉ kiểm parent exit/port free; chưa có bằng chứng toàn cây do run sở hữu đã gone.

Các phần còn thiếu qua đọc source: IPC send chỉ bắt synchronous throw, không nhận callback lỗi; log stream chỉ có error listener ở cuối, chưa thu error xuyên suốt từ khi tạo; warmup `setTimeout(done,5000)` chỉ settle Promise, không destroy request tại timeout. Abort có destroy là cải thiện riêng, không đồng nghĩa timeout đã dispose request.

Yêu cầu sửa theo cơ chế:

- Quản lý một **close promise chung** cho từng browser, tách started/settled/succeeded. Hook và finally cùng await kết quả đó với deadline; reject/timeout phải ghi lifecycle error. Không đặt completion flag trước await, không bỏ lỗi hook.
- Khi API không đóng được hoặc launch không trả về trước hard deadline, cần đường thu hồi owned browser/driver tree và xác nhận exit. Có thể cô lập Playwright trong worker/process thuộc run; hoặc dùng cơ chế ownership tương đương đã được kiểm. Không lấy parent exit/port free làm bằng chứng tree gone.
- Đọc `spawnSync.error/status/signal`, giữ stderr cần thiết; kiểm exit của owned tree kể cả root đã thoát. Không dùng PID trần có thể tái sử dụng để suy ownership. Helper R08 read-only có cơ chế tracking sẵn; chưa có import/call hoặc cơ chế tương đương đầy đủ trong source hiện tại.
- Thu IPC/stream errors từ lúc bắt đầu; timeout/abort warmup phải dispose request và tháo listener/timer. Kiểm pending/rejected/success close, trước/trong/sau join, callback IPC error và taskkill timeout/nonzero; không chỉ đếm số lần gọi close.

### P7-2A-R06-02 — P2 — Guard chống ghi snapshot SSR cũ nay chặn cả lựa chọn theme mới khi cookie không ghi được

Vị trí: [theme-provider.tsx:151](<D:/VAB AI/src/components/theme-provider.tsx:151>), [159](<D:/VAB AI/src/components/theme-provider.tsx:159>), [221](<D:/VAB AI/src/components/theme-provider.tsx:221>).

Kịch bản thực bằng React trong jsdom: đã có cookie light và storage light; mount initialTheme light; sau đó cookie setter bị SecurityError nhưng getter vẫn đọc cookie light. Nhấn setTheme(dark). persistTheme bắt lỗi cookie và ghi storage dark thành công; state chuyển dark. Effect đọc lại cookie cũ light làm effective khác theme, return mãi thay vì áp dụng lựa chọn mới.

Evidence:

```json
{"context":"dark:dark","dom":"light","cookie":"vab_theme=light","storage":"dark"}
```

Đây là lỗi chức năng thao tác trực tiếp, không chỉ phép đo flash: context và giao diện không nhất quán. Persistence fail phải degrade an toàn; cookie precedence để khôi phục ban đầu không được dùng như một veto vĩnh viễn với lựa chọn mới của người dùng. Guard phải phân biệt đang reconcile snapshot ban đầu với theme đã commit từ action/event. Giữ StrictMode idempotence đã đạt, không giải quyết bằng bỏ persistence/fallback hoặc làm cookie/storage errors thành fatal UI.

Kiểm tối thiểu cookie read được nhưng write throw/silent fail; storage setItem thất bại; cả hai persistence không ghi được; cùng với các trường hợp bootstrap/cookie conflict/StrictMode cũ. Quyết định runtime của người dùng phải cập nhật context và DOM dù việc lưu không thành công.

### P7-2A-R06-03 — P2 — Cửa sổ ±200 ms vẫn chấp nhận snapshot sau paint, chưa chứng minh first-frame/no-flash

Tiếp nối phần OPEN của P7-2A-R05-03. Vị trí: [verify-package02a.mjs:349](<D:/VAB AI/work/phase7/verify-package02a.mjs:349>), [452](<D:/VAB AI/work/phase7/verify-package02a.mjs:452>).

Đã kiểm foreground ink và thêm hydration signal từ effect của provider. Đây là cải thiện thực; thiếu hoàn toàn tín hiệu hydration không còn là mô tả đúng của source hiện tại.

Tuy nhiên, `Math.abs(frame.t - firstPaint.startTime) <= 200` không gắn snapshot với first paint. Probe nguyên paintValid với paint=100 ms, frame=250 ms, đúng mọi theme/màu/class nhận **accepted=true**. Snapshot đúng sau 150 ms không loại trừ first frame trước đó sai màu. Vấn đề không được giải quyết bằng đổi ngưỡng 200 thành một hằng khác chỉ để loại sample này.

Harness vẫn chỉ lấy một rAF snapshot và snapshot cuối. Chưa có timeline/frame recording qua giai đoạn hydrate hoặc test bundle/hydration chậm để chứng minh không đảo màu giữa các mốc. Provider effect signal xác nhận một commit của provider, không tự chứng minh mọi consumer đã hydrate hoặc mọi frame đều đúng; hiện assertion cũng chỉ kiểm resolvedTheme, không kiểm toàn bộ preference/context ở mốc cuối.

Cần kiểm thử có mốc và timeline phù hợp: giữ bootstrap, frame trước render/paint observations và provider/consumer commit tách biệt; thử hydration chậm; negative control cố ý đổi theme trong khoảng đang quan sát phải bị phát hiện. Hoặc hạ claim về đúng “bootstrap/DCL/một frame gần paint/final DOM + provider commit”; không dùng observation hẹp đó để đóng yêu cầu chống flash. Không cần thêm dependency hoặc instrumentation thử nghiệm vào mọi màn sản phẩm.

## Evidence độc lập

Root: [phase7-package02a-codex-review-06](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-06>).

- `unit-results.json`: SHA256 `CE10512DC51A4B827895E513B5D66AB5FDEF399BB08F74C9B8BE62DB9CF2A0B1`.
- `manual-choice-cookie-write-denied.json`: `9B54D63D7CC3DAC3C5C7F8280DC3A38827411B5086AB37216AA2F7EA43E2171A`.
- `pending-close.json`: `758F3DCA09A99A4B78BA286BE6B8CBD386589F49138DE1468F22A4D845E802C3`.
- `rejected-close.json`: `8B0B0A8BFA1A72465794F4B2CC3BF7C0C95BDA76382E891516A9AFAD57F77D13`.
- `taskkill-result-errors.json`: `BBAE1393EE63B779C66FF6952649A54C3F5D8B0BA895B4E55550CD8B2208FF0D`.
- `after-paint-frame-accepted.json`: `CA38FF3913F65594F926494E9131F94816E40F8C4CFC94E0B4040D99C6B7D39D`.
- `audit.json`: `6F3C77746B59A2FAE52E1B56A9F3A14BC04BD6D85E7E87BAD28127BF9517734E`; `input-audit.json` ghi từng hash; `SHA256SUMS.json` ghi toàn bộ evidence/probe hashes.
- Probe cũ chuyển output: [reviewer.test.tsx](<D:/VAB AI/work/phase7/codex-review-package02a-06/reviewer.test.tsx>), `261DEE4EAAD469F05635863289CDFD1F06E5DF32194F1796B6D393BD86E5629D`.
- Probe bổ sung: [regressions.test.tsx](<D:/VAB AI/work/phase7/codex-review-package02a-06/regressions.test.tsx>), `BF57C8F4E881929D8AFB89A983A278203992DB666F76FD4DD0E505C22E533B74`.

```powershell
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-06/vitest.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-06/unit-results.json
```

Config envDir riêng, không load env dự án hoặc DB. Probe output dùng `wx`; lệnh mô tả lượt đã chạy, không chạy lại vào output đã có. Không chỉnh source logic main/finally để làm probe PASS; VM chỉ thay imports bằng dependencies giả và tăng tốc các hằng deadline như đã ghi trong evidence. Thử taskkill chỉ stub spawnSync, không thao tác process thật.

## Giới hạn và bước tiếp

Không chạy Next/server/browser/DB/build/CLI runtime thật trong review vì lifecycle còn lỗi; không tuyên bố browser orphan/flash nhìn thấy đã tái hiện ngoài mô hình. Không chứng nhận process tree hoặc bất biến toàn dirty tree từ báo cáo Anti.

Anti bàn giao 8/8 browser, raw CLI exit 0, tổng 39,241 ms. Manifest hash khớp và duration trường riêng là **39,176 ms**; chênh 65 ms có thể là overhead wrapper, không tự kết luận mâu thuẫn. Codex chưa xác nhận raw CLI duration/exit. Mười artifact hash khớp không đồng nghĩa assertions đủ để nghiệm thu. Source vẫn inherit process.env/khởi động Next từ repo gốc; DATABASE_URL rỗng chưa chứng minh không đọc env hoặc cô lập No-DB theo hồ sơ.

Codex chỉ tạo probe/config/evidence/verdict mới; không sửa app/test bàn giao/R08/baseline/Gate/backlog/frozen files, không cài dependency, commit/reset/clean/stash hoặc spawn subagents. Giữ nguyên mọi bản cũ. Tiếp tục sửa Gói 2A trong quyền đã cấp, xuất Report 07/evidence mới rồi review; chưa triển khai gói UI tiếp theo.
