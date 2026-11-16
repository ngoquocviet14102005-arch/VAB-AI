# Codex verdict — Phase 7 Gói 2A, vòng 16

Ngày **02/11/2026**, Asia/Saigon. Review Report 16 và bàn giao `VAB-AI-P7-PACKAGE02A-CLAUDE-REV16`.

**Verdict: ACCEPTED WITH LIMITATIONS cho Gói 2A trong phạm vi triển khai và kiểm chứng có mục tiêu. P7-2A-R15-01: CLOSED trong phạm vi đã kiểm.** Không còn finding code P0–P2 cần một vòng sửa tiếp cho 2A. Các lượt runtime ban đầu gặp timeout vẫn là FAIL, được giữ nguyên và nêu dưới đây; không chứng nhận độ ổn định dưới mọi điều kiện tải. Anti-flash được chấp nhận ở mức mẫu render đã quan sát và upper bound bảo thủ được công bố, không phải zero flash tuyệt đối. **Chưa mở 2B, các gói bố cục UI, Gate hoặc production readiness; `gateEligible=false`.**

## Cơ sở kiểm chứng

- Report 16 SHA256 **`620BA77AC6EBD3436678C0C9D925341CCF1C0347AABA62D5B7DA456F34C5CC61`** khớp attachment. **41 hash đầu vào** (gồm report/index) và **121 evidence entries** đều khớp; thêm **6 source hashes** trong index khớp. Không tự tin vào PASS self-check.
- Đã đọc classifier, analyzer, collector/persistence, các điểm gọi ở sáu positive scenarios và hai negative controls, cùng tests/fixtures mới. `computeConservativeRenderGapBounds` **byte-identical** với snapshot reviewer vòng 15. R14-01 tiếp tục đóng.
- Đối chiếu snapshot nguồn vòng 15: đúng bốn tệp cũ thay đổi dự kiến (verifier, suite, anti-flash units, CLI banner), cộng hai fixture/test login mới có source hashes đã kiểm. **236 tệp `src/`** khớp bản app-root đã kiểm độc lập vòng 14. Lifecycle/startup/worker/identity cleanup/isolation giữ nguyên.
- Batch đầu chạy **32 cases** (24 bàn giao + 8 probes cũ): **31 PASS / 1 FAIL, exit 1**. Case login Chromium dừng vì `Page.captureScreenshot` timeout 1500 ms trước khi xuất summary. 22 anti-flash units, canvas visual control và cả 8 probes vòng 14/15 (gồm oracle 205 datasets) PASS.
- Chạy riêng case login Chromium sau khi các checks khác đã kết thúc: **1/1 Vitest case PASS, exit 0**, gồm bốn runtime controls, giữ PNG và sidecar JSON thật. Không cộng case này lần nữa vào số test duy nhất. Deadline/source/threshold không đổi.
- **3/3 probes độc lập mới PASS**, kiểm cả light và dark: shell ban đầu không được xác nhận theme hoặc rút ngắn leading gap; thiếu confirmed frame trước hydration bị INCONCLUSIVE; control biến mất sau confirmed bị invalid measurement; màu accent/nền gốc đối lập vẫn phát hiện dù DOM và final frame đúng.
- CLI chạy riêng sau đó **8/8 PASS, exit 0, 56,966 ms**; `teardownSuccess=true`, `childRunClean=true`, `isolationVerified=true`, lifecycleErrors rỗng. Cả sáu positive scenarios và bốn negative controls hợp lệ. `worstUnobservedRenderGapMs=159.7 ms`, confidence `CONSERVATIVE_UPPER_BOUND` trong lượt này.
- ESLint lifecycle/CLI/theme và repository `tsc --noEmit --incremental false`: **exit 0**. Typecheck không bao lifecycle `.mjs` ngoài tsconfig.
- **2,902 mục inventory trước/sau không đổi**, git status khớp. Hậu kiểm CIM không còn entry fixture/server/browser-worker khớp; records của cả lượt FAIL và PASS xác nhận owned process trees đã gone. Không chỉnh source bàn giao, `.env`, DB, frozen, R08, canonical/baseline, Gate/backlog hoặc công việc có sẵn.

## Đóng R15-01: phân loại và lưu bằng chứng

`login-split` tách được pixel accent đúng/sai theme, nền gốc lộ ra, shell chưa có control nhạy theme và lỗi đo. Frame `unpainted-control` đầu phiên được giữ với `phase=pre-control-paint-indeterminate`, không được tính vào confirmed pre/post hydration coverage. Gap vẫn neo từ first paint tới confirmed observation; thiếu confirmed observation trước hydration làm scenario INCONCLUSIVE, không PASS. Mất control sau confirmed observation làm measurement FAIL. Các kiểm tra độc lập giữ được phân biệt này ở cả hai theme.

Classifier vẫn phát hiện accent đối lập và exposed root background sai theme. Tolerance chung không tăng; phân biệt shell `#F5F8FC` và root `#f2f6fc` dùng tolerance riêng chặt hơn. Không bỏ frame theo chỉ số, dời thời điểm capture, ép warm cache hoặc sửa app/theme/layout.

`persistRenderedCaptureArtifacts` đã được gọi cho sáu positive captures và controls A/B. Collector lấy PNG theo đúng renderIndex của buffer đã phân tích, lưu first violation/measurement error, các frame biên inconclusive và frame indeterminate cùng metadata write-once. Ảnh chụp cuối không thay thế buffer vi phạm.

Đã kiểm bằng Chromium thật và xem ảnh được giữ trong lượt reviewer chạy riêng:

1. Shell chưa có nút → nút light trước hydration → light sau hydration: PASS; giữ ảnh shell và leading bound bảo thủ (**155.7 ms** trong control này).
2. Positive-scenario control tiêm nút dark rồi phục hồi light: detector FAIL đúng, PNG vi phạm có nút xanh nhạt dark `#73b5ff`, metadata `renderIndex=0`, `swapMs=26.6`; ảnh cuối có accent light. Test kiểm rằng detector phải bắt sai màu nên Vitest PASS.
3. Chỉ có shell trong cửa sổ trước hydration: INCONCLUSIVE; giữ PNG/JSON biên, không tính shell thành confirmed pre-hydration frame.
4. Cùng lúc hai accent: invalid measurement; giữ PNG/JSON của measurement error.

Đây là căn cứ đóng lỗi phân loại và thiếu bằng chứng. Không cần sửa lại solver hoặc architecture đã đạt. Kết quả persistence/theme/brand và 21 fault/23 aggregate tiếp tục kế thừa Review 14 cùng source hashes; không gọi chúng là tests mới chạy vòng 16.

## Đính chính phần diễn giải nguyên nhân trong Report 16

Không tiếp nhận các câu “nguyên nhân gốc được chứng minh hoàn toàn”, “không tồn tại lỗi product theme flash” hoặc khẳng định tile nút raster/swap chậm đúng 2.3 ms như sự kiện đã kiểm chứng của frame gốc vòng 15. **PNG frame 606.3 ms vòng 15 đã không được lưu**, không thể khôi phục từ dominant RGB, histogram của ảnh khác, HTML SSR hoặc DOM samples.

Evidence cũ xác nhận classifier báo không thấy accent ở một frame rồi thấy light ở swap kế tiếp cách 2.3 ms. Source/controlled cases mới cho thấy một shell chưa vẽ control có thể tạo đúng loại quan sát đó. Chúng hỗ trợ phân loại indeterminate; nguyên nhân compositor cụ thể vẫn là **suy luận**. Không kết luận thời lượng hiện tượng gốc chính xác 2.3 ms hoặc chứng minh sản phẩm tuyệt đối không flash. Report/evidence cũ giữ nguyên; reviewer này là phần đính chính áp dụng khi sử dụng bàn giao.

## Raw FAIL, lượt kiểm riêng và giới hạn

- Lượt login control ban đầu có screenshot timeout 1500 ms; raw runtime được sao chép nguyên vào `initial-login-runtime`, không sửa deadline hoặc đổi thành PASS.
- CLI production đầu [phase7-package02a-2026-11-02T08-56-29-004Z](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-2026-11-02T08-56-29-004Z>) **exit 1, 73,017 ms** vì `page.goto(.../phase7-fixture, waitUntil:networkidle)` timeout 30000 ms trong Test 4. Log đã ghi Test 1–3 PASS, nhưng suite ném lỗi trước khi trả results nên manifest có **0 final results**, `childRunClean=false`, aggregate FAIL. Không hiểu thành chưa thực thi gì hoặc tất cả tests PASS.
- Kiểm lại có giả thuyết cụ thể: chạy login control riêng, rồi CLI riêng sau khi các lượt khác kết thúc; không đổi timeout/retry/source. Hai lượt này hoàn tất sạch. Tải đồng thời/tài nguyên là giả thuyết, **chưa xác nhận nguyên nhân** của timeout. Không kết luận harness không thể timeout hoặc mọi lần chạy đều ổn định. Các lượt FAIL đầu vẫn có giá trị lịch sử và không được dùng làm evidence PASS/Gate.
- Lượt CLI chạy riêng [phase7-package02a-2026-11-02T09-01-09-237Z](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-2026-11-02T09-01-09-237Z>) là căn cứ runtime hoàn chỉnh hiện tại cho phạm vi 2A. Kết luận chấp nhận có giới hạn dựa thêm vào code, controlled cases và probes độc lập; không chỉ dựa một lượt rerun xanh.
- Probe độc lập đầu của reviewer thiếu một dấu ngoặc nên import analysis fail, **0 tests thực thi, exit 1**. Giữ nguyên source/output đầu, sửa trong `independent-v2.test.mjs` và output mới; 3/3 probes cuối đạt. Đây là lỗi setup reviewer, không tính thành finding sản phẩm.
- CDP sampling, timing calibration và khoảng hở còn lại không cho phép chứng nhận zero flash ở mọi painted frame/VSync. Lượt CLI hiện tại không có indeterminate frames trên login; controlled cases riêng đã kiểm nhánh đó. Chưa kiểm mọi viewport/consumer UI; việc chuyển literal/layout thuộc các gói tiếp theo được cấp phép riêng.

## Evidence độc lập

Root: [phase7-package02a-codex-review-16](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-16>). Probes/config/source audit: [codex-review-package02a-16](<D:/VAB AI/work/phase7/codex-review-package02a-16>).

- `audit.json`: **`6FC29373074F279B9BB543396487C09C46D9FE9B4A0099EF97CE57218444B42E`**.
- `SHA256SUMS.json`: **`31DE0AB0C35969CCB4C416CB6FB256DAFD59D62A664437CFD1176FA171E68801`**.
- `submitted-results.json`: **`25E007110920581D1E8331A2276A459FB1B76626472FB368DA3A662BBF5310C5`** (31/32, raw FAIL).
- `serial-login-results.json`: **`F9F7F2DCD326F1F90A7B2390E2158E621ECA8001075ADAF8CF80BFC3B8C1531A`**; images/metadata trong `serial-login-artifacts`.
- `independent-v2-results.json`: **`3455780EB9FACF264C9F76486C38102C8721388E005DB87F45A5DC5B0FE26813`**.
- CLI initial manifest: **`22FAEEEA2972065264DA25491C8877D2F32D2E68C94D0F2628B4D1F8F21B9E9F`**.
- CLI serial manifest: **`04FAE99F780744EDD546F7A0B586D57C3EAC00E1B1480B4E59630F19211C1B4C`**, anti-flash summary **`E9F0D184EEC5EC5DB0DF33CF8D65683B1BEDB043EE862B49088D20363EB04D26`**.

Không cần tạo REV17 chỉ để tiếp tục sửa Gói 2A theo finding đã đóng. Nếu timeout lặp lại trong công việc sau, giữ raw FAIL và chẩn đoán theo evidence, không nới deadline/aggregate. Mọi gói 2B/UI vẫn chờ quyền riêng; không cập nhật Gate, CURRENT_STATE hoặc EXECUTION_BACKLOG trong review này.
