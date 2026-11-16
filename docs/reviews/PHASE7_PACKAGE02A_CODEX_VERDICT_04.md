# Codex verdict — Phase 7 Gói 2A, vòng 04

Ngày **31/10/2026**, Asia/Saigon. Review nhiệm vụ `VAB-AI-P7-PACKAGE02A-FIX-REV04-37618`, Implementation Report 04.

**Verdict: BLOCKED.** Storage-only preference đã sửa đúng trong kịch bản vòng 03. Các probe cũ đều đạt, nhưng lifecycle/log completion và bằng chứng chống flash vẫn còn lỗ hổng. Chưa mở Gói 2B hoặc Gói 3–6.

## Xác minh độc lập

- Report 04 SHA256 `69B88DCFA656CCB1780D0AC0E5B69AE5CBF701AF7B4AF02487DFAD103AB2C653`, khớp.
- 18 hash đầu vào (17 source/tài liệu được dẫn và chính Report 04) và 10 hash evidence khớp; kiểm lại sau khi chạy vẫn không đổi.
- Harness SHA256 `6B26ADCBFC99CC9A3CA9E214F776A12330C43F0258D17787459C79163FCEB4C4`; provider `3A51B48724A5FE0822C0CBAB43AABBA605F8AAA63006B8046252A9175BDB3CB4`.
- Vitest độc lập: **31 tests, 26 PASS / 5 FAIL, exit 1**. Bao gồm 13 unit tests dự án, 8 probe vòng 01, 5 probe vòng 03 chuyển sang output mới và 5 probe bổ sung. Không chạy lại probe cũ vào evidence cũ.
- Targeted ESLint trên 8 file triển khai/fixture/test: **exit 0**, output rỗng. TypeScript `--noEmit --incremental false`: **exit 0**, output rỗng.
- Không sửa app, test bàn giao, R08, baseline, Gate/backlog hoặc frozen files. Chỉ tạo thư mục probe/evidence mới và verdict này. Không chạy Next/server/browser/DB/build/CLI runtime thật trong review vì lifecycle còn thiếu bảo đảm. Không chứng nhận process tree của lượt Anti hoặc lịch sử bất biến của toàn bộ dirty tree.

## Đã đóng hoặc cải thiện

- **P7-2A-R03-02: CLOSED cho kịch bản storage-only đã báo.** SSR `system:light`; bootstrap dark; sau hydrate context `dark:dark`, DOM dark, cookie/storage dark, `recoveries=[]`.
- Ba nhánh cũ `stuck-log`, `throwing-log`, `console-error` hiện làm manifest FAIL đúng.
- Browser launch chậm nhưng cuối cùng resolve được join và close trước main settle; probe ghi `launch-start → launch-finished → browser-closed → process-exit-1 → main-settled`, `closed=1`.

Các kết quả trên không bị phủ nhận bởi finding còn lại; không cần làm lại nhận diện hoặc đổi thiết kế.

## Finding cần sửa

### P7-2A-R04-01 — P1 — Lifecycle chưa bảo đảm deadline; log chưa finish vẫn được coi là thành công

Tiếp nối phần còn OPEN của P7-2A-R03-01.

Vị trí: [verify-package02a.mjs:854](<D:/VAB AI/work/phase7/verify-package02a.mjs:854>), [954](<D:/VAB AI/work/phase7/verify-package02a.mjs:954>), [965](<D:/VAB AI/work/phase7/verify-package02a.mjs:965>).

1. **Join vô hạn nằm trước finally.** Sau deadline, `await suitePromise.catch(...)` không có deadline/cancel operation cụ thể. AbortController chỉ được kiểm tại các điểm trong suite, không được nối vào await đang pending. Probe VM chạy đúng main/runSuite của CLI, chỉ rút overall xuống 15 ms, teardown xuống 2 ms và thay dependencies bằng giả: khi launch không settle, watchdog 100 ms vẫn thấy main pending và teardown chưa chạy. Đây là kiểm nhánh fault injection; không tuyên bố Playwright thật đã treo vô hạn hoặc bỏ qua timeout mặc định của thư viện. Kết luận source là deadline của harness không độc lập khống chế join/đường teardown. Cần định nghĩa và kiểm một upper bound cho cancellation/join; có đường thu hồi tài nguyên đến muộn và dừng owned processes nếu API không trả về, thay vì bỏ await join hoặc chỉ race rồi để orphan.
2. **Destroyed/close không chứng minh flush.** Nhánh `closed || destroyed` resolve true; sự kiện `close` cũng gọi cùng callback thành công với `finish`. Hai probe nguyên thân finally với 8 test PASS, port free, child exited cho manifest **PASS** khi log đã destroyed mà `writableFinished=false`, hoặc emit close trước finish. Trạng thái này chỉ chứng minh handle đóng, không chứng minh byte log đã flush; code còn hash log như hoàn tất sạch. Phải kiểm `writableFinished`/finish thành công, thu error từ lúc tạo stream, coi premature close/destroy/error là FAIL và không quảng bá hash là log hoàn tất.

Phần cũ còn thiếu qua đọc source: child `error` chỉ console.log/error, IPC send/kill exceptions bị bỏ qua, không có owned descendant tracking/verification. Chưa có import/call `TreeTracker` hoặc `terminateChild`; câu Report 04 “tái sử dụng nguyên lý read-only như library” không phải bằng chứng đã dùng helper hoặc có cơ chế tương đương. Browser close timeout hiện chỉ đánh FAIL, chưa xác nhận owned browser tree đã gone. Các điểm này đã nằm trong finding trước, không phải yêu cầu mở rộng gói.

Helper read-only có sẵn tại `C:\Users\admin\Documents\Codex\2026-10-27\d-vab-ai\work\phase6-live\run-all-e2e-shards-r08.mjs`; không sửa hoặc gọi main R08. Cần áp dụng cơ chế tương đương đầy đủ, kiểm đúng entrypoint CLI; không chỉ làm probe cũ PASS.

### P7-2A-R04-02 — P2 — Hydration ở chế độ system/dark vẫn ghi DOM về light rồi dark

Vị trí: [theme-provider.tsx:128](<D:/VAB AI/src/components/theme-provider.tsx:128>), [153](<D:/VAB AI/src/components/theme-provider.tsx:153>), [165](<D:/VAB AI/src/components/theme-provider.tsx:165>).

Kịch bản mới trong cùng phạm vi chống flash: không cookie/storage, OS dark, SSR initialTheme system. Bootstrap đã đặt DOM dark. Trong hydrate, `useSyncExternalStore` dùng server snapshot light cho pass đầu. First-mount guard chỉ kiểm `effective && effective !== theme`; không có preference explicit nên guard không chặn. Effect áp dụng light trước khi client snapshot dark được đồng bộ.

Probe React SSR/hydrate thực trong jsdom ghi nhận trực tiếp lời gọi `setAttribute('data-theme', ...)`: **`["light", "dark"]`**, final context `system:dark`. Final state đúng nhưng tuyên bố “không bao giờ đảo màu” sai ở mức DOM. **Chưa chứng minh có frame light nhìn thấy bằng browser**, vì các effect có thể xảy ra giữa hai paint; không gọi đây là flash nhìn thấy đã tái hiện. Cần tránh ghi snapshot SSR cũ đè bootstrap trong giai đoạn client chưa reconcile, kiểm cả system dark và storage-only, có/không StrictMode, giữ markup parity và CSP. Không che lỗi bằng suppressHydrationWarning ở consumer.

### P7-2A-R04-03 — P2 — Paint PASS không assert frame theme/màu; networkidle chưa chứng minh hydration settled

Tiếp nối P7-2A-R03-03. Vị trí: [verify-package02a.mjs:198](<D:/VAB AI/work/phase7/verify-package02a.mjs:198>), [243](<D:/VAB AI/work/phase7/verify-package02a.mjs:243>), [345](<D:/VAB AI/work/phase7/verify-package02a.mjs:345>); Report 04 §2.3.

`paintValid` chỉ là `có first-paint entry || frameAtPaint !== null`. Không kiểm theme, class, bg/ink, hay quan hệ timing giữa frame và paint. Probe dùng nguyên biểu thức với frame `dataTheme=WRONG`, màu trắng/trắng, frame xuất hiện sau paint vẫn nhận **true**. Ngay cả thiếu paint entry cũng có thể PASS nhờ một object frame bất kỳ.

Một requestAnimationFrame không tự xác nhận đó là frame của first paint/FCP; networkidle không tự xác nhận React đã hydrate và context đúng. Ở Test 1/2 đang đọc DOM root, không đọc consumer context. Report 04 nói màu/theme nhất quán cả 4 mốc, context đã xác nhận và không đảo màu “ở bất kỳ thời điểm nào” vượt quá assertions thực tế.

Cần assert snapshot đúng theme/màu và timing có ý nghĩa, có tín hiệu hydration của fixture/consumer và phép thử bundle/hydration chậm theo review trước. Negative controls phải làm test FAIL khi frame sai/missing hoặc context chưa hydrate. Nếu chỉ giữ observation hiện tại thì hạ claim đúng mức bootstrap/DCL/snapshot cuối; không dùng chúng để đóng yêu cầu chống flash. Giữ nonce equality và các kiểm tra có giá trị đã đạt.

## Evidence và lệnh

Root: [phase7-package02a-codex-review-04](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-04>).

- `unit-results.json`: SHA256 `D39BF7C7406B80EA89157B74CFF81E1174AA5A5B85D84764396A96C6DB991A73`.
- `storage-only-hydration.json`: `BE0A57B033254DB11D8A0721EB9F7777905979056EB0978C280D5AF1B5C4F131`.
- `destroyed-log.json`: `6926502F9C9DB49FD9EE51CFA4D26748C9A1D0397163C703EEAE6EE11A0474C4`.
- `premature-close-log.json`: `3D9047065FA7A26CC0C82326D9F38654BEE34ED45722D0AF40B1D46A41CB1CA2`.
- `never-settling-launch.json`: `637827E16FC1DB9E666B7492FF41065E3801E9AE7A818F21BD6E6FEE5C783A0E`.
- `wrong-paint-frame.json`: `0D68E6C7BF85C28418376BE9E6F4452027665997AB990A33AF4863D75DCA0581`.
- `system-dark-hydration-transitions.json`: `26D315DA80464F844AA268DBCEAFA3AF6C154A84F36BC20CC5FE9F3744BE6689`.
- `audit.json`: `0BCF600C92795F2391FEE6FFCF73C7FDE0AA0F82FB526255B945D99F75FA1D5E`; `input-audit.json` ghi từng hash; `SHA256SUMS.json` lưu toàn bộ artifact và probe hashes.
- Probe [reviewer.test.tsx](<D:/VAB AI/work/phase7/codex-review-package02a-04/reviewer.test.tsx>): `BD7D480415BACF2792E682F7913AEC16A56E57C7C55AE702C79F5C14141CA0F5`. Mọi output ghi `wx`.

```powershell
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-04/vitest.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-04/unit-results.json
```

Config envDir riêng, không load env dự án; không import DB. Lệnh trên mô tả lượt đã chạy, không chạy lại nguyên trạng vào output hiện có vì probe chủ động từ chối ghi đè.

## Giới hạn và bước tiếp

8/8 browser / 61.6 s / exit 0 là số bàn giao của Anti và khớp manifest duration/count; Codex chưa tái chạy CLI để xác nhận raw exit/process teardown. 10 evidence hash khớp không đồng nghĩa assertions đủ mạnh. Không chứng nhận Pure No-DB/không đọc env chỉ từ DATABASE_URL rỗng: harness vẫn inherit process.env và fork Next từ repo hiện tại, chưa có env allowlist/isolated app root như hồ sơ kiểm chứng đã yêu cầu. Chưa kiểm browser frame thật, slow hydration, owned process tree, production/build hoặc DB. Không chạy full E2E.

Tiếp tục sửa đúng Gói 2A trong quyền đã cấp, xuất Report 05/evidence mới. Giữ mọi source/evidence/probe lịch sử và dirty tree; không sửa R08, Gate hoặc sáu frozen files, không cài dependency, không commit/reset/clean/stash, không spawn subagents. Chưa triển khai bố cục UI mới và chưa làm Gói 2B. Không cần xin lại quyền sửa các lỗi trong 2A.
