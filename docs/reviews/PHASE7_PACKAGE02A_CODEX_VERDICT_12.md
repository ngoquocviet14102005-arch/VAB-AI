# Codex verdict — Phase 7 Gói 2A, vòng 12

Ngày **02/11/2026**, Asia/Saigon. Review `VAB-AI-P7-PACKAGE02A-CLAUDE-REV12`, Report 12 và attachment bàn giao.

**Verdict: BLOCKED.** Ba finding vòng 11 đã được sửa trong phạm vi source/probes đã kiểm. CLI thật cũng đạt 8/8. Tuy nhiên, hậu kiểm fault suite độc lập phát hiện **hai tiến trình stand-in thật còn sống sau khi server bind identity thất bại**. Parent chưa chặn server tạo hậu duệ trước bind. Bộ test bàn giao vẫn PASS vì không assert hết descendants ở nhánh này. Codex đã xác minh provenance/identity và thu hồi đúng hai fixture của lượt review; không còn fixture phù hợp filter tại kiểm kê cuối. Chống flash liên tục vẫn PENDING; chưa mở 2B hoặc gói bố cục UI.

## Đầu vào và kết quả độc lập

- Report 12 SHA256 **`D7C1B025A1B2A1B9DB0F6BE6643266200E3A9D926D245ED174A8094D6AD9392A`**, khớp attachment.
- **44 hashes đầu vào khớp**: 41 file trong bảng, report và hai evidence indexes. **174 entries** trong indexes khớp (161 lifecycle + 13 browser artifacts).
- **93 tests lifecycle bàn giao PASS** ngoài sandbox: 51 unit (8 outcome + 11 cleanup + 14 telemetry + 18 ownership), 23 aggregate protocol, 19 process-fault scenarios. Sáu probe độc lập dùng cùng `runHarness`/production telemetry collector **6/6 PASS** ở output mới. Theme/brand **17/17 PASS**, exit 0. Tổng các nhóm Vitest xác nhận được: **116 PASS**.
- **CLI thật: 8/8 PASS, raw exit 0, 23,724 ms**, `teardownSuccess=true`, `childRunClean=true`, `isolationVerified=true`, lifecycle/page/console errors đều 0. Root khác repo, telemetry loadedEnvFiles rỗng, validation đạt; snapshot TCP của 12 PID không thấy kết nối DB ports tại mốc scan. Ownership finalCheck verified và residual rỗng cho lượt CLI này.
- **Một safety assertion bổ sung FAIL**, exit 1: kiểm `aliveAtReturn=[]` trên scenario thật bind-failure đã chạy. Thống kê theo cases của các nhóm trên là **125 kiểm tra: 124 PASS / 1 FAIL**, không cộng các lượt chạy lặp. Bộ 19 scenarios PASS không đóng yêu cầu không có orphan vì chính assertion này còn thiếu.
- Targeted ESLint lifecycle/CLI và repository TypeScript `--noEmit --incremental false`: **exit 0**, output rỗng. Typecheck không bao lifecycle `.mjs` ngoài tsconfig.
- **989 mục inventory trước/sau không đổi**, gồm source bàn giao, evidence có sẵn, frozen và R08 read-only; git status trước/sau khớp. Không chứng nhận toàn bộ lịch sử dirty tree.

## P7-2A-R12-01 — P1 — Server tạo descendants trước khi identity được bind; nhánh bind-failure để sót process thật

Vị trí: [harness-core.mjs:175](<D:/VAB AI/work/phase7/lifecycle/harness-core.mjs:175>), [owned-child.mjs:95](<D:/VAB AI/work/phase7/lifecycle/owned-child.mjs:95>), [102](<D:/VAB AI/work/phase7/lifecycle/owned-child.mjs:102>), [193](<D:/VAB AI/work/phase7/lifecycle/owned-child.mjs:193>), [next-server-entry.mjs:41](<D:/VAB AI/work/phase7/lifecycle/next-server-entry.mjs:41>), [fake-server.mjs:17](<D:/VAB AI/work/phase7/lifecycle/fixtures/fake-server.mjs:17>), [lifecycle-faults.test.mjs:240](<D:/VAB AI/work/phase7/lifecycle/tests/lifecycle-faults.test.mjs:240>).

Browser worker đợi `run` sau bind, nhưng server không có handshake tương đương: entry tự chạy `app.prepare()` ngay khi fork; fake-server cũng tự spawn detached stand-ins. Snapshot đồng bộ của parent không chặn child OS process chạy độc lập. Vì thế “bind cùng tick” không bảo đảm server chưa tạo tài nguyên.

Codex chạy nguyên scenario `fault-bind-failure-stale-identity` của người triển khai, dùng injected clock `Date.now()+120000` để buộc bind thất bại. Kết quả thực:

```text
owned root server = 19360
verdict=FAIL, teardownSuccess=false, ownedIdentityCount=0
aliveAtReturn = [14152, 15300]
unattributedAlive =
  14152 : creation 134380636596813420
  15300 : creation 134380636597265070
```

CIM hậu kiểm sau khi toàn bộ fault suite kết thúc vẫn cho thấy:

```text
14152 (ppid 19360) : standin --registry=<private scenario>/server.pids --depth=1
15300 (ppid 14152) : standin --registry=<same private scenario>/server.pids --depth=0
```

Đây là **hai process OS thật**, không phải model Promise hoặc callback sau exit. Root đã bị kill qua handle, nhưng hai descendants detached còn sống. `FAIL/teardownSuccess=false` là báo trạng thái đúng, chưa phải thu hồi tài nguyên.

Nhánh test chỉ assert fork list, verdict FAIL, teardown false và không có PID kill; không assert `aliveAtReturn`/`unattributedAlive` rỗng. Cleanup suite chỉ nhận `ownedIdentities`; nhánh unbound có 0 identities nên hai descendants không được đưa vào cleanup. `ownership.finalCheck={verified:true,aliveAfterTeardown:[]}` ở scenario chỉ phản ánh tập identity đã ghi là rỗng, không xác nhận mọi process đã gone.

**Cần sửa tập trung:** server phải nằm im trước mọi startup có thể tạo resources, cho đến khi parent bind identity đạt và gửi lệnh khởi động rõ ràng, tương tự browser worker. Áp dụng handshake vào entry thật, fake-server và tests; không chỉ sửa fixture để che đường chạy production. Khi bind fail, child không được nhận lệnh startup hoặc tạo descendants; vẫn terminate qua handle, báo đúng tình trạng verification.

Test bind-failure phải kiểm không có resource được tạo trước ACK, registry/descendants rỗng tại return; thêm assert cleanup/end-of-suite để registered-but-unattributed live process không thể bị bỏ qua. Không giải quyết bằng tăng timeout, nới creation guard, tự nhận PID theo tên/registry hoặc signal process chưa xác minh ownership. Giữ kiến trúc worker hiện có và ranh giới 2A.

## Thu hồi fixture của lượt review

Codex không signal theo tên fixture hoặc PID trần. Trước reclamation đã đối chiếu: root PID trong manifest của chính scenario; PID/creation identities lưu ngay tại return; snapshot mới và PPID chain; creation time trong lifetime scenario; command invocation với private registry chính xác. Root PID không bị một live process khác chiếm tại thời điểm kiểm tra. Toàn bộ proof được ghi trước signal.

Sau đó gọi `killVerifiedPid` theo identity, từ leaf tới parent: hai kết quả đều `identity="verified", ok=true`. Snapshot mới xác nhận cả hai gone; kiểm kê cuối theo script fixtures cho **0 process**. Không sửa hoặc xóa evidence orphan ban đầu. Reclamation của reviewer không biến scenario thành PASS.

## P7-2A-R12-02 — P2 — Claim “0 leak” trái với evidence; thiếu kê các lượt FAIL ban đầu

Report §4 và attachment ghi cleanup 112 identities, “0 leak”, đồng thời §9 khẳng định ba nhóm đã giải quyết triệt để.

Evidence **B1 do người triển khai bàn giao** đã ghi ở `fault-bind-failure-stale-identity.json`:

```text
aliveAtReturn = [25012,16648]
ownedIdentityCount = 0
unattributedAlive có creation identities của cả hai PID
```

Không khẳng định hai PID lịch sử đó còn sống hiện nay; đây là trạng thái tại return do chính evidence bàn giao ghi. Thống kê cleanup identities loại mất tập unattributed nên không chứng minh “0 leak”. Cần đính chính trong report mới, giữ nguyên Report 12 và B1.

Ngoài ra, index lưu đủ nhưng report không kê hai lượt FAIL đầu:

- A1 local units: **50 PASS / 1 FAIL**, source-scan mở nhầm đường dẫn có `%20`; A2/final units sau đó 51 PASS.
- A3 aggregate: **22 PASS / 1 FAIL**, late-worker-error có childRunClean=true; A4 sau đó 23 PASS.

Final counts 51 + 23 + 19 + 17 + 8 là các nhóm khác nhau; không cộng A1/A2/C hoặc A3/A4 trùng nhau. Phân bổ unit trong report cũng cần sửa: thực tế **11 cleanup + 14 telemetry + 8 outcome + 18 ownership**, tổng 51; không phải 10+11+8+22. Các đính chính hồ sơ này không yêu cầu chạy lại chỉ để tạo thêm PASS.

## Đóng findings vòng 11 trong phạm vi đã kiểm

- **R11-01: CLOSED trong phạm vi source/protocol đã kiểm.** `evaluateChildOutcomes` đưa worker teardown errors, missing/invalid report và exit code/signal lỗi vào aggregate; `childRunClean` tách với termination. Control sạch và faults qua runHarness thật đều đạt.
- **R11-02: CLOSED trong phạm vi đã kiểm.** Collector dùng loader cached result, unknown không mặc định []; parent validate cwd/dir/effectiveDir/loaded files/env trước warmup/worker. Negative controls synthetic và CLI thật đã xác nhận telemetry/validation. Probe biểu thức cũ giữ nguyên làm evidence lịch sử; copies mới chỉ đổi ready-message contract và gọi collector production.
- **R11-03: CLOSED cho vấn đề raw PID/PID reuse.** IdentityCleanup đã bỏ raw PID cleanup; kiểm correct identity/gone/reuse/unavailable/handle và process scenarios đạt. Trong cleanup suite độc lập có PID reused không bị signal. Việc bỏ sót descendants do server chưa bind là finding R12-01 riêng, không phải lý do phục hồi raw PID kill.
- Persistence/theme/brand vẫn đạt. **Chống flash liên tục vẫn PENDING**: cần slow hydration/timeline/negative control; milestone snapshots không chứng nhận mọi frame paint–hydrate.
- Giới hạn descendant sinh rồi mất intermediate parent giữa hai sample vẫn tồn tại như hồ sơ trước; không dùng số PASS để chứng nhận containment tuyệt đối. R12-01 đã tái hiện mà không cần trường hợp khó đó: chỉ cần bind fail trước startup được gate.

## Lượt kiểm chứng, raw exits và giới hạn môi trường

1. Trong sandbox: 99 tests, **55 PASS / 44 FAIL**, exit 1. Chẩn đoán riêng xác nhận `Get-CimInstance` bị sandbox từ chối; cùng command ngoài sandbox trả snapshot hợp lệ. Không quy 44 FAIL này thành regressions của sản phẩm.
2. Ngoài sandbox, cùng implementation/config: 99 tests, **93 PASS / 6 FAIL**, exit 1. Toàn bộ 93 tests bàn giao PASS. Sáu probe riêng của Codex đụng output write-once đã có từ lượt đầu (`EEXIST`); đây là lỗi setup của reviewer, không ghi đè file nào.
3. Tách output cho sáu probe, giữ nguyên assertions/production imports: **6/6 PASS**, exit 0. Theme 17/17 PASS, exit 0.
4. CLI thật chạy ngoài sandbox để CIM hoạt động: **8/8 PASS**, raw exit 0. Evidence: [phase7-package02a-2026-11-02T03-31-34-230Z](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-2026-11-02T03-31-34-230Z>).
5. Independent post-run safety assertion trên scenario thật: **0 PASS / 1 FAIL**, exit 1. Giữ trạng thái tại return; việc thu hồi sau đó chỉ phục hồi môi trường.

Không chạy full E2E, không truy cập DB hoặc env/credentials thật. Faults dùng Node stand-ins thực, CLI dùng Next/Chromium thực. TCP scan là snapshot tại mốc đo; không tự chứng minh lịch sử kết nối. Các lần outside-sandbox đã qua approval review của công cụ; không đổi permission settings hoặc nới guard sản phẩm.

## Evidence độc lập

Root: [phase7-package02a-codex-review-12](<D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-12>).

- `input-audit.json` lưu từng hash; `source-snapshot/` giữ source bàn giao nguyên bytes.
- `outside-results.json`: `6AE61D6A4DF9169A928E9EA1FEF913E1C57C0F8CD16745A9B40B3A79E7DFAD2B`.
- `probe-rerun-results.json`: `1C2F97694B9E4BC16A72F3208C68390DFC98FBAD2BA80DBF8F0413EF909A0B70`.
- `postrun-safety-results.json`: `1AC21EDBEF26873F70DA7D35B4D88FFECC36A1749C46458063F425ADABAFBF0D`.
- `outside-observations/fault-bind-failure-stale-identity.json`: `8B7191245FEE75E584147D262F6F2B75C12C8247DC9FE94D5424D7114ABD78AC`.
- `safety-audit.json`: `C4E3508BE569B2CE1515BEA35F24AC002DFDF55BF0DE20CF42B320AA6EBA7535`.
- `fixture-reclamation-proof.json`: `D9C66D6120031BFEDB86F8C6D0FC81944A6EE2334F386FB6AAC54295DADC1730`.
- `fixture-reclamation-result.json`: `B351B5BDA198E15CDF5011EEBFF4EDE40CFA8924EB72E72A05D03E321D8158AD`.
- `audit.json`: `678BE2019BDB2C53E4F6CCB083F89BAACF4B063E0576DFF1F501CCD50CAAA06B`; `SHA256SUMS.json`: `71BC683BF97F24285913B937347A133D510AD30E9E211249A9F82D40E56C58F7`.

Lệnh thực tế gồm:

```powershell
$env:P7_LIFECYCLE_EVIDENCE_DIR='D:/VAB AI/docs/reviews/evidence/phase7-package02a-codex-review-12/outside-observations'
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-12/vitest.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-12/outside-results.json
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-12/probe-rerun.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-12/probe-rerun-results.json
node work/phase7/verify-package02a.mjs
node node_modules/vitest/vitest.mjs run --config work/phase7/codex-review-package02a-12/postrun-safety.config.mts --reporter=json --outputFile=docs/reviews/evidence/phase7-package02a-codex-review-12/postrun-safety-results.json
```

Tái hiện phải tạo output/config mới vì write-once, không chạy lại vào roots này. Không chạy riêng reclamation script với PID/path cũ: nó là hành động một lần dựa trên proof của chính lượt review, không phải helper chung.

Codex chỉ thêm review/probes/config/audit/evidence mới và thu hồi hai fixture do lượt này sở hữu sau xác minh. Không sửa app/harness bàn giao, frozen, R08, canonical/baseline/Gate/backlog; không cài dependency, commit/reset/clean/stash hoặc spawn subagents. Giữ alignment đã chốt; chưa mở UI gói tiếp theo.

## Bước tiếp trong quyền hiện có

Sửa startup gate cho server, bổ sung assertion bind-failure không sinh/để sót descendants và kiểm cleanup cuối suite; đính chính claim “0 leak” cùng các lượt FAIL đã lưu. Giữ các sửa đạt ở Rev12, không nới guard hoặc thêm wait multiplier. Xuất báo cáo/evidence mới để review. Gói 2A chưa PASS khi R12-01 và tiêu chí chống flash liên tục chưa hoàn tất.
