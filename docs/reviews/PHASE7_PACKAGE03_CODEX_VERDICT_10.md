# Codex Verdict10 — Gói3 / Gemini Fix09 Report10

- **04/11/2026, Asia/Saigon**, workspace `D:\VAB AI`.
- **CHANGES REQUIRED — hai finding trước đã đạt; còn một race khi hủy trước frame đầu.**
- `gateEligible=false`; live auth/revoke DB15432 **PENDING**; chưa mở Gói4–6 hoặc đóng Gate/T255/T256.
- Reviewer không sửa sản phẩm; chỉ tạo reviewer10 tests/scripts/evidence/verdict/prompt mới.

## Hai điểm từ Verdict09 đã sửa đạt

- LoginForm gọi **sanitizeReturnTo(returnTo) vô điều kiện**. Probe4/4PASS, gồm path/login, path/phase7-*, invalid returnTo và valid/app/history query. Đóng regression ngoại lệ fixture; không yêu cầu sửa helper/guard/API.
- Coordinator bỏ blind exit1000ms. Browser **R09-F01PASS** với router commit1800ms,35 frame overlap, incoming bắt đầu khoảng9.2ms trước CSS exit-start; cả hai hoàn tất.
- Browser **R09-P01PASS** logout thụ động:36 frame overlap,~608.4ms overlap interval; public outgoing không chứa dữ liệu phiên. **P7-03-04-MAPPED PASS** với sanitizer thật và destination/app hợp lệ.
- **R10-C01PASS** bổ sung cho chính cơ chế hủy mới: giữ destination đến sau timeout10s, coordinator dọn waiting và đánh dấu canceled; khi cho đích commit muộn, AppShell không chạy orphan entrance. Không coi10s là một blind exit mới.
- Việc bỏ __pair, native DOM hacks và không giữ snapshot dữ liệu phiên vẫn được công nhận. Không tái mở những finding này.

## Còn một race trong cancellation trước rAF [P2]

AppShell và LoginScene kiểm canceled flag lúc effect bắt đầu, rồi lên lịch entrance ở requestAnimationFrame. Handler `vab:transition-cancelled` hiện chỉ cancel Animation đã tồn tại và đặt animatedOnceRef; **không hủy callback rAF đang chờ hoặc ngăn callback đó gọi animate sau khi intent đã hủy**.

Khoảng thời gian giữa effect mount và frame đầu là một trạng thái chuẩn của luồng này. Hủy trong khoảng đó làm animRef còn null; callback sau đó vẫn chạy. Đây là phần yêu cầu “không orphan entrance khi hủy intent” đã giao ở Fix09, không phải mở thêm UI/backend.

### Hai probe component, cùng một lỗi

`cancel-raf.test.tsx` mount **SceneCoordinator và component sản phẩm thật**, điều khiển hàng đợi rAF để đưa popstate vào đúng trước frame đầu, giữ native animation spy:

```json
{"scene":"app","cancelled":true,"queuedAfterCancel":1,"entrancesStartedAfterCancel":1}
{"scene":"login","cancelled":true,"queuedAfterCancel":1,"entrancesStartedAfterCancel":1}
```

Hai assertion không cho entry bắt đầu sau canceled đều **FAIL**. Mock các thành phần con chỉ để cô lập lifecycle, không thay hiệu ứng/hủy của AppShell/LoginScene/SceneCoordinator.

### Browser xác nhận, không chỉ khác biệt jsdom

**R10-C02FAIL** trên public LoginPage thật. Observer đợi destination-ready rồi đưa popstate vào microtask trước frame kế tiếp; không thay RAF/animate implementation ngoài việc quan sát lời gọi native và không dùng __pair:

- Coordinator phát cancellation tại **1793772465990.5ms**.
- Native login entry bắt đầu tại **1793772465993.7ms**, tức **3.2ms sau cancellation**, khi `__vabTransitionCancelled=true`.
- Login vẫn hiện diện; đây là entrance chạy sau khi intent bị hủy, không phải lỗi xác thực hoặc màn trắng. Popstate được phát có kiểm soát để kiểm hợp đồng hủy, không tuyên bố đã chạy toàn bộ back-navigation authenticated integration.

Cần sửa hẹp ở hai incoming effects: quản lý/hủy rAF đang chờ, đánh dấu local cancellation trước khi frame được lên lịch và kiểm lại intent trong callback; giữ cleanup/StrictMode. Không cần viết lại coordinator hoặc thêm delay.

## Kết quả độc lập và mapping

- Browser tập trung **4PASS/1FAIL trên5 identities**, exact IDs, không missing/extra/duplicate.3ca bàn giao liên quan trực tiếp đềuPASS, timeout/late-readyPASS, cancellation-before-first-frameFAIL. Run **phase7-package03-review10-2026-11-04T06-07-17-061Z**, actual summary tại `docs/reviews/evidence/phase7-package03-codex-review-10/browser-summary-run01.json`.
- Browser page/console/CSP errors0, lifecycleErrors=[], teardownSuccess/childRunClean/isolationVerified/portFreeAfter=true, audit.clean=true; port13033 giải phóng. Env thật/DB không dùng. Không lặp full screenshot suite từng gặp infra timeout; full37 cases của Gemini được đối chiếu hồ sơ, không gọi là reviewer rerun fullPASS.
- Unit nguyên bản88 assertions: **87PASS/1FAIL** do motion probe cũ kiểm ngay sau render trước rAF. Mapped motion giữ nguyên assertions, chỉ chờ1frame: **2/2PASS**. Boundary4/4 và retention3/3PASS. Không coi legacy observation timing là lỗi sản phẩm mới hoặc cộng mapped cases trùng thành coverage mới.
- Thêm2assertions cancellation: **2FAIL**. Tổng raw16files90assertions **87PASS/3FAIL**, không pending/missing/OOM. Một FAIL cũ có mapping hợp lệ; hai FAIL mới là cùng finding cancellation cần sửa.
- ESLint --max-warnings=0 và tsc --noEmit --incremental false: **exit0**, dependencies/childenv/envDir cục bộ, checks/test files tuần tự.
- Handoff full **34/37PASS**, rawFAIL P7-03-04/R05-T01/R07-F01 được giữ. Mapping sanitizer/component seam/passive observer là phù hợp và không phải lý do mở lại các finding đã đóng. Live auth/revoke/session vẫnPENDING.

## Hồ sơ và bảo toàn

- Handoff index **120/120** hashes khớp sau chuẩn hóa hex/pathseparator; source-final hashes khớp, before hashes khớp reviewer09. Reviewer09 index **112/112** khớp. Frozen6/CURRENT_STATE giữ nguyên; chỉ4 source nhận bàn giao thay đổi: LoginForm,SceneCoordinator,AppShell,LoginScene.
- Report10 ghi85/88 unitPASS, nhưng units-summary có counts=null; runner JSON không xuất stdout như parser giả định, raw ghi JSON vào shared .vitest path. Đối chiếu từng preserved default-reporter Tests line cho **87PASS/1FAIL/88**, khớp reviewer rerun. Sửa số liệu trong report tiếp theo, không sửa report cũ hoặc dùng shared JSON bị ghi đè làm bằng chứng từng file. Xem handoff-unit-counts-from-raw.json.
- Reviewer snapshot5515 tệp khi nhận handoff, preservation-after/audit đối chiếu giữ nguyên và git dirty status. Snapshot được thu sau khi bắt đầu unit read-only do index lần này là flat map; test outputs đều chuyển sang thư mục reviewer10 riêng, nguồn/hồ sơ cũ đối chiếu index reviewer09 vẫn khớp. Không sửa/xóa historical tests/evidence.

## Bước tiếp theo

Giao **PHASE7_PACKAGE03_GEMINI_FIX_PROMPT_10.md**, chỉ sửa race rAF cancellation trong hai incoming effects và cập nhật số liệu/mapping đúng source cuối. Bàn giao **ImplementationReport11** rồi review tiếp. Chưa mở Gói4–6; typography chat Be Vietnam Pro,16px,400,line-height1.6 vẫn ghi nhận riêng.
