# Codex verdict — Phase 7 Gói 2A, vòng 03

Ngày: **31/10/2026**, Asia/Saigon. Review nhiệm vụ `VAB-AI-P7-PACKAGE02A-FIX-REV03-52864` / Implementation Report 03.

**Verdict: BLOCKED.** 21 test cũ và kiểm tra lint/typecheck đạt, nhưng preference storage-only vẫn sai sau hydrate; failure propagation/cancellation của harness và bằng chứng first paint chưa đáp ứng yêu cầu. Chưa mở Gói 2B.

## Xác minh và phạm vi review

- Report 03 SHA256 `D0616B10572B7EBAC34E99F233A4ACD22BD192FD832A2D4763AE7DE16338DE01`, khớp.
- Kiểm 17 hash source/tài liệu trong báo cáo, tất cả khớp; 10 hash evidence mới cũng khớp. Source theme/provider và toàn bộ các phần thay đổi của harness đã được đọc, đối chiếu với review trước.
- Chạy độc lập Vitest: **26 tests = 21 PASS / 5 FAIL, exit 1**. 13 unit tests bàn giao và 8 probe vòng 01 đều PASS; năm probe mới FAIL như dưới.
- Targeted ESLint trên 8 file triển khai/fixture/test: **exit 0**. TypeScript `--noEmit --incremental false`: **exit 0**.
- Không chạy harness CLI thật/Next server/browser/DB/build trong review này vì lifecycle còn lỗi. Không sửa app, tests của Anti, probes/evidence cũ, R08, baseline, Gate/backlog hoặc frozen files. Chỉ thêm probes/config/evidence/review riêng; hash đầu vào sau kiểm tra vẫn khớp.

## Phần đã cải thiện

Timer deadline đã được hợp nhất thành một handle và clear trong finally. Browser close/log flush đã có bounded wait. SSR/hydrate consumer không còn lệch markup ở kịch bản trước. Listeners browser đã được mở rộng, và DOMContentLoaded state giờ tham gia một phần điều kiện PASS. Đây là tiến bộ thực tế; không cần thiết kế lại nhận diện/theme/brand.

Tuy nhiên, **không có hydration recovery không đồng nghĩa preference đúng**, và **không hang không đồng nghĩa lỗi teardown đã làm lượt FAIL**.

## Finding phải sửa

### P7-2A-R03-01 — P1 — Harness vẫn có false PASS và không join tài nguyên đến muộn

Liên quan finding lifecycle `P7-2A-R02-01` còn OPEN.

Vị trí: [verify-package02a.mjs:125](<D:/VAB AI/work/phase7/verify-package02a.mjs:125>), [164](<D:/VAB AI/work/phase7/verify-package02a.mjs:164>), [780](<D:/VAB AI/work/phase7/verify-package02a.mjs:780>), [871](<D:/VAB AI/work/phase7/verify-package02a.mjs:871>), [894](<D:/VAB AI/work/phase7/verify-package02a.mjs:894>).

1. **Log flush timeout/throw vẫn PASS.** Log timeout resolve giống flush thành công; lỗi `end()` cũng bị catch rồi resolve, không lưu lỗi hoặc đặt FAIL. Hai probe dùng nguyên thân finally với 8 test PASS, child đã exit và port free đều nhận manifest PASS khi log không finish hoặc end ném EIO. Code còn hash log khi chưa chứng minh log hoàn tất.
2. **Console error đã thu vẫn PASS.** `safeConsoleErrors` được đếm nhưng không nằm trong `allPassed`. Probe đưa một hydration console.error vào mảng, pageErrors rỗng: manifest vẫn PASS. Lỗi React có thể đi qua console.error thay vì pageerror; vì vậy không được bỏ qua nhánh này.
3. **Abort checks ở đầu subtest không hủy/join await đang chạy.** Main race xong sẽ teardown rồi có thể thoát trong khi runSuite vẫn pending. Probe VM chạy nguyên main/runSuite/finally của CLI với I/O/process giả, chỉ rút hằng deadline 180000 xuống 30 ms và teardown xuống 2 ms. Browser launch giả trả về sau 90 ms: thứ tự là `launch-start → process-exit-1 → main-settled → launch-finished`, không có browser.close. Đây là kiểm nhánh cancellation với deadline tăng tốc, không phải tuyên bố đã quan sát browser orphan thật ở cấu hình mặc định.

TreeTracker/owned descendant verification và việc đưa IPC/child/stream errors vào kết quả vẫn thiếu. `serverProcess.on('error')` hiện chỉ log; callback lỗi của IPC không được thu. Không được dùng parent exit/port free để suy toàn cây process đã gone.

Yêu cầu: lỗi log/console liên quan/IPC/child/stream phải truyền vào verdict và exit code. Hủy/join công việc đang chạy, thu tài nguyên được tạo muộn, xác nhận ownership/tree, không chỉ đặt cờ abort. Probe đúng code main mà CLI gọi; không chỉ sửa cho test cũ PASS.

**Đường dẫn helper R08 có sẵn để tái sử dụng read-only như library**:

`C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\work\phase6-live\run-all-e2e-shards-r08.mjs`

File này có `TreeTracker`, `terminateChild`, `waitForServerReady`, `observedExit` và helpers liên quan. Không sửa file R08, không gọi R08 main để chạy test mới. Không cần tìm/cài thêm thư viện.

### P7-2A-R03-02 — P2 — Sửa markup parity nhưng làm mất preference storage-only sau hydrate

Liên quan finding `P7-2A-R02-02`: markup mismatch đã được sửa, nhưng mục tiêu khôi phục theme đúng chưa đạt.

Vị trí: [theme-provider.tsx:122](<D:/VAB AI/src/components/theme-provider.tsx:122>), [141](<D:/VAB AI/src/components/theme-provider.tsx:141>), [153](<D:/VAB AI/src/components/theme-provider.tsx:153>); [theme-script.ts:36](<D:/VAB AI/src/components/theme-script.ts:36>).

Kịch bản: request chưa có cookie, localStorage=dark, OS=light, SSR initialTheme=system. Bootstrap đọc storage và ghi cookie dark. Effect reconcile của provider chỉ cập nhật khi `!c`, nhưng lúc đó cookie mới đã tồn tại, nên không cập nhật state system. Effect tiếp theo áp dụng system/light lên DOM, đảo ngược kết quả bootstrap.

Probe React SSR/hydrate thật trong jsdom ghi:

- Server markup: `system:light`.
- Sau bootstrap: DOM dark, cookie dark.
- Sau hydrate/effects: context `system:light`, DOM light, **cookie dark và localStorage dark**.
- `recoveries=[]`.

Yêu cầu: phân biệt snapshot SSR dùng cho hydrate với preference client đã được bootstrap giải quyết. Reconcile phải chọn đúng cookie/storage hợp lệ dù cookie do bootstrap vừa tạo; không chỉ dựa `!cookie`. Không sửa bằng cách xóa persistence, bỏ khôi phục localStorage hoặc che cảnh báo. Kiểm cả final context, DOM, cookie/storage và các chuyển tiếp; không chỉ assert recoveries rỗng. Kiểm cookie blocked và cookie system ưu tiên vẫn giữ đúng.

### P7-2A-R03-03 — P2 — DOMContentLoaded/bootstrap marker chưa chứng minh first paint hoặc Zero FOUC

Liên quan finding `P7-2A-R02-03` còn OPEN về mốc đo và claim.

Vị trí: [verify-package02a.mjs:176](<D:/VAB AI/work/phase7/verify-package02a.mjs:176>), [214](<D:/VAB AI/work/phase7/verify-package02a.mjs:214>), [247](<D:/VAB AI/work/phase7/verify-package02a.mjs:247>), [283](<D:/VAB AI/work/phase7/verify-package02a.mjs:283>); Report 03 §2.2–2.3.

Listener hiện chạy tại DOMContentLoaded, không có bảo đảm mốc này trước hydration hoặc trước paint. Bootstrap marker là dữ liệu tự ghi của script, chưa chứng minh hình ảnh/màu tại paint; điều kiện PASS còn không kiểm marker đó hoặc màu trong snapshot DOMContentLoaded. Provider có thể sửa DOM muộn mà test vẫn PASS. Probe storage-only ở finding 02 đã cho thấy bootstrap đúng nhưng DOM sau hydrate sai; câu “Zero FOUC trong suốt quá trình hydrate” chưa có căn cứ.

Yêu cầu: tách rõ **bootstrap execution**, **DOM lúc DOMContentLoaded**, **first paint/first contentful paint** và **hydration settled**. Nếu chỉ đo bootstrap/DCL thì hạ claim về đúng phạm vi đó. Để nghiệm thu chống flash, cần browser evidence/fixture có timing rõ, thử client bundle/hydration chậm và các frame hoặc mốc paint liên quan, assert màu/theme đúng xuyên suốt. Không cần thêm instrumentation thử nghiệm vào mọi màn sản phẩm để thay cho bằng chứng độc lập. Giữ nonce check đã có.

## Evidence độc lập

Root: [phase7-package02a-codex-review-03](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-03>).

- [unit-results.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-03/unit-results.json>) SHA256 `5BCCFAAAF073779337D07D7B95705D80DA3CA592C4B452FD55432212C7F026CB`.
- [storage-only-hydration.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-03/storage-only-hydration.json>) `D2DC3D6928A73EBE65C7CE9192009449BDD14C76BE456F188F96F8805CC1B980`.
- [stuck-log.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-03/stuck-log.json>) `77F9776DEF7DB6715CE4F267D42F1CEBF7B98C9AA80741F9259FB229562EB70B`.
- [throwing-log.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-03/throwing-log.json>) `1B23E19406BE96FD9040508E756205FD16098D8E95D144DE484173CF3E8A17A9`.
- [console-error.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-03/console-error.json>) `A970E8800F44F4048F4555C020095B2E34CBA32AF5D295D31AFBF00F4EBD7CD4`.
- [late-browser-launch.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-03/late-browser-launch.json>) `332A1176B74E05434C9F9BFE2FAFB43567EDC9A1D10B29A6B05A4ABD5BB65CE0`.
- [audit.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-03/audit.json>) `1F235CB858279EFBC2377F1C3323D39B7B75EF566B36E84B3AD6BB8E99234417`; [SHA256SUMS.json](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-03/SHA256SUMS.json>) lưu toàn bộ hash.

Probe: [reviewer.test.tsx](<D:/VAB AI/work/phase7/codex-review-package02a-03/reviewer.test.tsx>), SHA256 `8A177B112BA49DD4B1F992D2F920438D57A1B9E19B2D50DF0918A24E94A8295F`.

Lệnh:

```powershell
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-03/vitest.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-03/unit-results.json
```

Config envDir riêng rỗng, không load `.env` dự án, không import DB. Lint chạy 8 file gồm layout/provider/script/brand/icons/fixture/test; typecheck dùng incremental=false để tránh ghi tsbuildinfo. Log và exit codes ở audit. Script audit ban đầu chọn nhầm tên ảnh như repo input và dừng ENOENT trước khi ghi audit; đã sửa bộ lọc đường dẫn, không ảnh hưởng source/test hoặc kết quả kiểm chứng.

## Bước tiếp theo và giới hạn

Tiếp tục sửa **Gói 2A trong quyền đã cấp**, chưa làm Gói 2B hoặc gói UI tiếp theo. Sửa ba finding theo nguyên nhân; không đổi thiết kế hoặc viết lại kế hoạch. Giữ nguyên mọi probe/evidence/report cũ. Xuất Report 04/evidence mới và raw CLI lifecycle evidence, kèm mô tả rõ giới hạn đo.

Review này chưa chạy browser/process tree/CLI thật, first-paint độc lập, production build hoặc DB. Probe harness dùng code thật với dependencies giả; probe late launch thay hằng thời gian để thử nhánh cancellation. Không tuyên bố đã quan sát orphan thật, cũng không xác nhận mọi process trong lượt Anti đã gone. Chỉ mở runtime review tiếp khi harness được sửa đủ an toàn. Không có lý do xin lại quyền sửa các lỗi trong 2A.
