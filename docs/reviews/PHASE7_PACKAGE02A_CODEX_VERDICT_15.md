# Codex verdict — Phase 7 Gói 2A, vòng 15

Ngày **02/11/2026**, Asia/Saigon. Review bàn giao `VAB-AI-P7-PACKAGE02A-CLAUDE-REV15`.

**P7-2A-R14-01: CLOSED trong mô hình thời gian đã kiểm. Gói 2A: vẫn BLOCKED do một FAIL runtime cần phân loại.** Công thức khoảng hở đã sửa đạt; không yêu cầu sửa lại solver hoặc lifecycle. CLI production độc lập trả **7/8 PASS, exit 1** vì một frame `/login` bị phân loại `unpainted-control`. Chưa có bằng chứng đủ để gọi đây là flash sai theme của sản phẩm. Một lượt chẩn đoán riêng đạt 8/8 nhưng không tái hiện lỗi; không dùng lượt đó thay thế FAIL gốc. Chưa mở 2B/UI/Gate.

## Kiểm chứng độc lập

- Report 15 SHA256 **`6271BF8ECD08465F33D524243B938622D51895D34010602A768D5E1902961837`**, khớp attachment. **72 hash đầu vào** và **77 evidence entries** đều khớp. Chỉ mục bàn giao có UTF-8 BOM; reviewer parse bản đọc trong bộ nhớ sau khi bỏ BOM, không sửa file gốc.
- **19/19 anti-flash unit/Chromium tests PASS**, gồm 18 units và một Vitest case có ba tình huống visual trong owned worker. Controls A/B bắt rendered light dù cuối đã dark, C/D từ chối post-only/missing measurement.
- Chạy lại nguyên reviewer file vòng 14 vào output mới: **6/6 PASS**, gồm bốn regression probes và hai observations; counterexample hai swap 40/200 ms nay trả **160 ms**, không còn 60 ms.
- **2/2 probes mới PASS**: một probe đối chiếu **205 bộ interval** với oracle độc lập vét cạn mọi thời điểm chụp nguyên trong từng bracket, kiểm cả full/hydration window và biên đầu/cuối; một probe kiểm screenshot uncertainty mở rộng không cải thiện bound, delivery latency không đổi swap gap. Không cộng 205 datasets thành 205 Vitest tests.
- ESLint lifecycle/CLI/theme và repository `tsc --noEmit --incremental false`: **exit 0**. Typecheck không bao lifecycle `.mjs` ngoài tsconfig.
- CLI production **7/8 PASS, exit 1, 60,811 ms**, `teardownSuccess=true`, `childRunClean=true`, `isolationVerified=true`, lifecycleErrors rỗng, `gateEligible=false`.
- Một lượt chẩn đoán có giả thuyết cụ thể: thêm listener thụ động giữ PNG screencast cho login, dùng nguyên suite/analyzer/threshold production, ghi PNG sau suite để tránh decode/disk I/O trong callback. Lượt này **8/8 PASS, exit 0, 54,863 ms**, teardown/childRunClean đạt; lưu 21 PNG login, đều được classifier nhận là light. Không tái hiện frame `unpainted-control`; instrumentation có thể ảnh hưởng timing, nên đây không phải bằng chứng lỗi gốc đã hết.
- Đối chiếu 30 source files trong snapshot vòng 14: đúng **bốn** file thay đổi dự kiến (verifier, suite, anti-flash units, CLI banner). **236 tệp `src/`** khớp bản app-root cô lập đã chạy Review 14. **206 entries evidence rev14 + 153 entries evidence reviewer14** khớp chỉ mục cũ.
- **2,183 mục inventory không đổi** cả sau chẩn đoán, git status trước/sau khớp. Không sửa source bàn giao hoặc artifact cũ. CIM hậu kiểm không còn entry fixture/server/browser-worker/diagnostic-worker khớp; ownership records xác nhận cây process đã gone.

## Đóng P7-2A-R14-01

`computeConservativeRenderGapBounds` tách điểm swap `[t,t]` khỏi delivery latency và dùng screenshot bracket `[request,response]` như khoảng chứa một capture instant chưa biết. Solver tìm upper bound bảo thủ gồm biên cửa sổ; không coi bracket là continuous pixel coverage hoặc midpoint là timestamp chính xác. Unknown swap timestamp làm numeric bound `null` và confidence PARTIAL. Kết quả theo API và oracle độc lập đạt trong các trường hợp đã kiểm.

Report 15 đã thu hồi bound 74.6 ms của Report 14; 186.3 ms là bound của lượt self-check rev15 trong mô hình/timestamp calibration đã nêu, không phải giới hạn mọi lượt chạy hoặc chứng nhận không flash tuyệt đối. Độ chính xác đồng hồ, sampling/CDP và khả năng mất frame vẫn là giới hạn được công bố; không suy ra full hardware/VSync coverage. Không có finding mới về solver trong lượt này.

Startup gate, ownership/cancellation, identity cleanup và isolation không đổi; giữ kết quả độc lập vòng 14. Không chạy lại nguyên 21 fault/23 aggregate hoặc 17 theme units vì source tương ứng giữ nguyên. Không gọi các kết quả kế thừa là tests chạy mới ở vòng 15.

## P7-2A-R15-01 — P2 — FAIL first-visit login chưa phân loại; positive capture bỏ mất PNG vi phạm

Vị trí: [package02a-suite.mjs:135](<D:/VAB AI/work/phase7/lifecycle/package02a-suite.mjs:135>), [197](<D:/VAB AI/work/phase7/lifecycle/package02a-suite.mjs:197>); classifier [anti-flash-verifier.mjs:336](<D:/VAB AI/work/phase7/lifecycle/anti-flash-verifier.mjs:336>), collector [1609](<D:/VAB AI/work/phase7/lifecycle/anti-flash-verifier.mjs:1609>).

CLI production độc lập tại [phase7-package02a-2026-11-02T07-53-28-697Z](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-2026-11-02T07-53-28-697Z>) có một failure `P7-2A-01 / firstVisitOsLightLogin`:

```text
first paint/FCP = 584.0 ms
frame 1: swap = 606.3 ms, delivery = 617.1 ms
observedTheme = unpainted-control
dominant RGB = [245,248,252]; lightAccentRatio = darkAccentRatio = 0
frame 2: swap = 608.6 ms, observedTheme = light
DOM rAF violations = 0; bootstrap/DCL/paint/hydration/nonce checks = true
analyzer = FAIL_FLASH_DETECTED, renderedViolations = 1
```

Hai swap ghi nhận cách nhau 2.3 ms; **không kết luận trạng thái sai tồn tại chính xác 2.3 ms** hoặc loại bỏ nó theo độ dài này. Profile `login-split` suy theme từ sự hiện diện pixel accent của nút, nên `unpainted-control` chỉ chứng minh classifier chưa thấy accent cần thiết, không tự chứng minh có pixel của theme đối lập. Có thể liên quan giai đoạn surface/control chưa vẽ đủ hoặc một vấn đề capture/classifier khác; nguyên nhân chưa được xác nhận.

Collector trả `firstViolatingPng`, nhưng suite chỉ lưu buffer này cho negative controls A/B. Positive login chỉ đưa `analysis` vào summary rồi chụp ảnh về sau. Vì thế PNG chính frame 606.3 ms đã không được lưu. Ảnh DCL/final nhìn đúng không thay thế frame vi phạm để phân loại. Lượt chẩn đoán giữ PNG mới không tái hiện lỗi nên cũng không bổ sung được ảnh của frame gốc.

**Cần hoàn tất:** lưu PNG vi phạm thật và timing metadata cho positive scenarios; phân biệt bằng evidence trạng thái chưa có theme-sensitive control/surface với rendered wrong-theme. Dùng controlled cases và kiểm first-visit/cold-render phù hợp để đánh giá hành vi classifier. Nếu measurement chưa đủ thì báo rõ invalid/inconclusive theo ngữ nghĩa đã chứng minh, không nhận no-flash từ mẫu bị bỏ qua. Không tăng tolerance, bỏ frame đầu, đợi thêm rồi bắt đầu đo, đổi expected theme hoặc sửa layout để ép PASS. Không đổi công thức khoảng hở đã đạt. Chỉ thay theme sản phẩm nếu có bằng chứng lỗi sản phẩm và trong phạm vi authorization.

Giữ nguyên raw CLI exit 1 và cả lượt chẩn đoán exit 0. Chưa có cơ sở xác nhận no-flash toàn bộ sáu positive scenarios trong lượt production này; summary đúng khi giữ FAIL thay vì hardcode PASS. Đây là blocker runtime/evidence hẹp, không phải yêu cầu viết lại architecture hay mở phạm vi UI.

## Evidence và giới hạn reviewer

Root: [phase7-package02a-codex-review-15](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-15>). Scripts/config/oracle: [codex-review-package02a-15](<D:/VAB AI/work/phase7/codex-review-package02a-15>).

- `audit.json`: **`0F5676486084FFB96D975D6CDA3C6D8D9F53EDE7D463E5AB32B34083F408054B`**.
- `SHA256SUMS.json`: **`F2C5051A2AA206137DC902A29743436CDA67F7E3963A53B3BF3AB6DD2CE5B8A5`**.
- `SHA256SUPPLEMENT.json`: **`38556E10CCD65988B50096C1674B3FA6DC4FD53C2EA988311685A393BEE06050`**. Bổ sung artifacts chẩn đoán sau khi index đầu đã chốt, không ghi đè index cũ; loại generated diagnostic app/build khỏi chỉ mục supplement.
- `diagnostic-audit.json`: **`008A97CE3E6D9C5FB7034A3F7291F5AB1720178AA188ABC976B825FF1083369C`**.
- `independent-results.json`: **`623416B04ED2630B87817F87E9BAF8BDD18998F75B24682CC64B5F07F922679E`**; oracle observations **`CD5F3C13720BDDFD9F215C47F7963970D501630D0862C7390EE5388F0E9811BC`**.
- Production manifest **`D98AE7E567A376E855FC21E19F690EA5A26F885430D4479E05102EB465BCFC6B`**, anti-flash summary **`59F998D09A4EBFEC189AB6781E5127B7370354901720AC746E5510747915260A`**.
- Diagnostic manifest **`8C1194A9DACDD6D48316E5ADEB09095974834F8E7A90A56EE42A16AC8A894085`**; tham chiếu và ảnh trong `diagnostic-reference.json` / `diagnostic-runtime`.

Setup đầu của reviewer dừng vì JSON parser chưa bỏ BOM của index bàn giao, trước khi ghi `input-audit`; giữ script/error note, chạy prepare-v2 mới. Submitted checks đã khởi chạy với config/output mới trước khi prepare-v2 ghi inventory; reviewer không sửa source trong khoảng đó. Đây là lỗi setup reviewer, không tính thành finding hoặc test failure sản phẩm. Runtime FAIL 7/8 bên trên là lượt CLI riêng thực thi thật sau inventory.

Chỉ thêm probes, review, diagnostic worker và evidence mới; không commit/reset/clean/stash, cài dependency, spawn subagents, đọc `.env`/credentials thật hoặc truy cập DB. Giữ frozen/R08/canonical/baseline/Gate/backlog/dirty tree và alignment. Tiếp theo chỉ chẩn đoán R15-01, không sửa lại những phần đã đóng.
