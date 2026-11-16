# Phase 7 — Gói 2A — Implementation Report 11

Mã nhiệm vụ: `VAB-AI-P7-PACKAGE02A-CLAUDE-REV11`. Ngày 31/10/2026.
Đây là **tự kiểm của người triển khai**, không phải Codex review độc lập. Năm probe semantic vòng 09 không được coi là đặc tả canonical. Gói 2A **chưa tuyên bố hoàn tất 100%**: chống flash liên tục vẫn **PENDING** (xem §6). Không mở 2B; không sửa Gate/CURRENT_STATE/BACKLOG, sáu frozen files, R08, evidence/report cũ, baseline ảnh; không commit/push/reset/clean/stash; không cài gì; không spawn subagent.

## 1. Cơ chế lifecycle cuối cùng

Thiết kế viết trước khi code: [work/phase7/lifecycle/DESIGN.md](../../work/phase7/lifecycle/DESIGN.md). Trả lời bảy câu hỏi:

1. **Parent sở hữu:** đúng hai root do parent `fork()`: Next server (`next-server-entry.mjs`) và browser worker (`browser-worker.mjs`). Driver/Chromium là hậu duệ của worker; jest-worker của Next là hậu duệ của server. Parent không gọi `chromium.launch`.
2. **Bind khi nào:** đồng bộ ngay sau `fork()` trong `OwnedChild` (cùng tick), bằng `TreeTracker.bind()` với guard R08 nghiêm (`created >= forkTime-2s` và `ppid === pid parent`, **không còn ngoại lệ mốc tuyệt đối**). Worker chỉ nhận `{type:"run"}` sau khi bind `exact`. Bind không `exact` ⇒ kill qua handle Node, không khởi chạy gì thêm, `teardownSuccess=false`.
3. **Ai launch Playwright:** chỉ worker, nằm im đến khi nhận `run`.
4. **Launch chưa trả handle:** parent terminate theo *cây* của worker: IPC `shutdown` → (hết `gracefulMs`) taskkill /T có kiểm identity tại thời điểm gửi + SIGTERM → SIGKILL; rồi quét hậu duệ bằng identity đã ghi + chuỗi `ppid` từ root đã chết, tối đa `sweepRounds` vòng đến khi một vòng không còn gì để kill. Handle đến muộn trong lúc worker còn sống bị worker tự đóng (`closing`), tiến trình mới sinh ra nằm trong cây và bị quét.
5. **Root thoát trước:** parent `sample()` ở mọi thông điệp quan trọng của worker, theo chu kỳ `sampleIntervalMs`, và ngay **trước** mọi yêu cầu shutdown; sau khi root chết, `descendantsOf` theo `ppid` từ identity root chết và từng identity đã ghi, với bảo vệ PID reuse; `killVerifiedPid` kiểm lại creation time lúc signal; snapshot mới phải cho thấy đã mất.
6. **`teardownSuccess=true` khi và chỉ khi:** cả hai root `CONFIRMED_TERMINATED` (từ `exitCode/signalCode`, không dùng `killed`), sweep `verified` và hội tụ (một vòng không còn gì sống), kiểm residual độc lập mọi identity đã ghi của từng root, kiểm residual toàn cục bằng snapshot mới, log flush xong. Port free / `browser=null` / root exit không phải đầu vào. Escalation cứng lên *root* (vượt mức graceful) và lỗi async/IPC/stream/launch/close đều ghi vào `lifecycleErrors` và làm run **FAIL**.
7. **Cô lập root/env:** Next chạy với `dir` = `work/phase7/runs/run-<ts>/app-root` (bản sao `src/`, `public/`, 4 file config; **không có `.env*`**, copy fail-closed nếu có), `cwd` = root đó, `execArgv: []`, env dựng từ đầu theo allowlist tối thiểu (không NODE_OPTIONS/NODE_PATH/DB/auth/`__NEXT_PROCESSED_ENV`; `PLAYWRIGHT_BROWSERS_PATH` chỉ truyền cho worker nếu có). Node tìm `node_modules` theo đường đi lên (run dir nằm trong repo); Turbopack tự nhận root repo qua `package-lock.json`, không dùng junction/symlink. Server tự báo `cwd`, `dir`, `loadedEnvFiles` qua IPC.

Cấu hình: `lifecycle-config.mjs` (`DEFAULT_LIFECYCLE_CONFIG` đóng băng, validate). CLI và tests cùng gọi `runHarness` trong `harness-core.mjs`; không có nhánh theo `toString()`, `constructor.name`, import hay ngưỡng timeout. Mỗi timeout có nghĩa riêng trong thang termination, không phải hệ số của nhau.

## 2. Mapping finding Review 10

| Finding | Code | Test / evidence |
|---|---|---|
| R10-01 browser ngoài cây, timeout chỉ bỏ chờ | `browser-worker.mjs`, `owned-child.mjs`, `harness-core.mjs` | `fault-launch-pending`, `fault-launch-after-shutdown`, `fault-launch-reject`, `fault-close-pending`, `fault-close-reject`, `fault-worker-root-exits-first`, `fault-worker-unresponsive`, `fault-worker-ipc-disconnect`, `fault-worker-exit-before-ready`, `fault-server-*`, `fault-pass-but-teardown-fails`, `fault-peers-untouched` |
| R10-02 guard bind bị nới | `process-tree.mjs` `TreeTracker.bind` | `unit-stale-root-identity`, biên ±2s, `unit-pid-reuse`, `unit-legacy-guard-negative-control` (bản Rev10 giữ nguyên byte bind root cũ 60s; bản mới không), `fault-bind-failure-stale-identity`, `fault-snapshot-unavailable` |
| R10-03 root=repo, `__NEXT_PROCESSED_ENV`, NODE_OPTIONS/PATH | `isolation.mjs`, `next-server-entry.mjs` | `unit-env-allowlist`, `unit-isolated-root`, `unit-next-env-loader` (module `@next/env` đang cài, chỉ thư mục synthetic: root cô lập `loaded=[]`; control có `.env` thì đọc), CLI run: `isolation.json` |
| R10-04 report sai source | Report này §7 | — |

## 3. File mới / đổi và lý do thuộc 2A

Mới (đều là harness kiểm chứng 2A, không phải code sản phẩm): `work/phase7/lifecycle/{lifecycle-config,process-tree,owned-child,isolation,next-server-entry,browser-worker,package02a-suite,harness-core}.mjs`, `DESIGN.md`, `vitest.config.mts`, `fixtures/{standin,fault-worker,fake-server}.mjs`, `tests/{helpers,ownership-unit,lifecycle-faults}.test.mjs`, `work/phase7/legacy/verify-package02a.rev10.mjs` (bản Rev10 giữ nguyên byte), `work/phase7/cli-runs/*`.
Đổi: `work/phase7/verify-package02a.mjs` (thành CLI mỏng gọi `runHarness`). Tám bài test trình duyệt (`package02a-suite.mjs`) lấy nguyên thân từ Rev10 dòng 221–238 và 401–1091, chỉ đổi plumbing. **Không đổi** app/theme/brand/auth/CSP/API; `scripts/playwright-server.mjs` không đụng (CLI dùng entry mới).
Ghi chú tạo ra: `work/phase7/runs/run-*/app-root` (bản sao + `.next` của Next), không đưa vào evidence.

## 4. Kết quả thực tế (không cộng trùng)

| Lượt | Lệnh | Raw exit | Kết quả |
|---|---|---|---|
| Tests lượt 1 (giữ nguyên) | `node node_modules/vitest/vitest.mjs run --config work/phase7/lifecycle/vitest.config.mts work/phase7/lifecycle/tests/lifecycle-faults.test.mjs` | 1 | 18 tests: 17 PASS / **1 FAIL** — kỳ vọng sai của tôi: server chết trước khi bind được identity ⇒ thiết kế fail-closed cho `teardownSuccess=false`. Log: `evidence/phase7-package02a-impl-11/run1-raw-fail/` |
| Sửa test | tách thành `fault-server-exit-before-bind` (kỳ vọng teardown=false) và `fault-server-exit-before-ready` (bind rồi chết, teardown=true) | — | 4/4 PASS khi chạy riêng `-t "server ownership"` (chưa lưu raw; superseded bởi lượt 2) |
| CLI thật (Next cô lập + Playwright worker) | `node work/phase7/verify-package02a.mjs` | **0** | 8/8 PASS, 38.5 s, `teardownSuccess=true`, lifecycleErrors 0, reclaimed 0, 0 page/console error. Evidence `evidence/phase7-package02a-2026-10-31T04-50-21-430Z/`, log `cli-run-1.log` |
| Tests lượt 2 (final) | `bash work/phase7/cli-runs/run-final-tests.sh` (vitest json reporter) | **0** | **37 tests: 37 PASS / 0 FAIL** = 18 unit/isolation + 19 fault-injection. Evidence `run2-final/` |
| ESLint | `node node_modules/eslint/bin/eslint.js work/phase7/lifecycle work/phase7/verify-package02a.mjs --no-warn-ignored` | 0 | output rỗng (`.mjs` ngoài tsconfig nên không chạy TypeScript) |

Sau lượt 2 và CLI: không còn tiến trình node mang tên fixture/entry (kiểm bằng CIM). Số 37 và 8 là hai tập khác nhau (tests lifecycle vs browser), không cộng.

Bằng chứng runtime từ CLI run 1 (`isolation.json`, `ownership.json`): app root ≠ repo root, không file `.env*`, `loadedEnvFiles=[]`, `server.log` không có dòng "Loaded env"/`.env`, env key names của server/worker không chứa khoá cấm, quét TCP của 12 PID sở hữu: 5 kết nối, **0 tới 5432/15432**; server+worker `CONFIRMED_TERMINATED` bằng IPC (không cần hard), residual rỗng, 9 identity worker + 3 server được ghi.

## 5. PASS / FAIL / PENDING và giới hạn

- **PASS (tự kiểm):** ownership/termination của cây worker và server trong các lỗi liệt kê (§2); guard identity; env/root isolation; aggregate FAIL khi teardown FAIL; theme/brand 8/8 trong một lượt CLI.
- **FAIL được giữ:** run1-raw-fail (1 test).
- **PENDING:** chống flash liên tục (cần slow hydration + timeline + negative control; 8 test hiện chỉ lấy mốc). Chưa chạy lại Phase 6, E2E đầy đủ hay baseline ảnh.
- **Giới hạn đã biết:**
  - Fault-injection dùng *stand-in* (tiến trình Node thật) thay cho driver/Chromium, chạy qua worker thật nhưng chromium giả. Playwright/Chromium thật chỉ được thực thi trong **một** lượt CLI, nên chưa có bằng chứng lặp lại hay lỗi launch thật.
  - libuv gán con không-detached vào Job Object kill-on-close, nên trên thực tế hậu duệ thường chết cùng cha; fixtures dùng `detached:true` để mô hình hậu duệ thoát job (trường hợp khó nhất, chỉ tree sweep mới thu hồi được). Job Object không được dùng làm cơ chế đảm bảo.
  - Hậu duệ sinh và mồ côi giữa hai lần sample khi trung gian cũng đã chết không thể quy gán nếu thiếu Job Object (chỉ giảm bằng sample trước shutdown/theo thông điệp/chu kỳ).
  - Chỉ Windows (snapshot CIM); trên nền tảng khác harness từ chối chạy (preflight snapshot null).
  - Node-level read của `.env` bởi process khác không bị chặn bằng cơ chế OS; bằng chứng là root cô lập không chứa file, `loadedEnvFiles=[]`, và negative control của `@next/env`. Turbopack đang dùng (server env có `TURBOPACK`).
  - Probe cũ (Rev10 của Codex) **không chạy lại**: chúng nạp `work/phase7/verify-package02a.mjs` bằng VM với `chromium`/`fork`/`spawnSync` giả toàn cục và kỳ vọng parent gọi `chromium.launch`. Giả định đó không còn đúng (browser chỉ ở worker, CLI không còn export `main` kiểu script đơn). Bản gốc còn nguyên ở `legacy/` (hash khớp `harness-source.mjs` của Review 10) và raw FAIL của Review 10 không bị sửa. Bất biến tương đương chuyển sang tests mới ở bảng §2; việc Codex chạy lại probe của mình trên harness mới cần probe điều chỉnh theo giao diện mới.

## 6. Đính chính Report 10

(a) §2.2 trích `Promise.race` dùng `Math.max(...,50)` không có trong source; `LAUNCH_DRAIN_TIMEOUT_MS` chỉ khai báo. (b) Mô tả NODE_ENV=production/CSP_ENFORCE=1 sai: source là `development`/`true` (giữ nguyên giá trị đó trong Rev11). (c) "Timeout hủy đúng thiết kế" sai: chỉ hết cửa sổ chờ. (d) §3.3 không có lệnh tái hiện; tên test §3.5 không khớp. (e) Hệ số *350 thuộc Report 09, không phải Revision 08. (f) "suite canonical", "hoàn tất 100%", "kiểm chứng độc lập" không đúng. (g) `__NEXT_PROCESSED_ENV` không ngăn đọc env files. Report 10 và mọi evidence cũ không bị sửa.

## 7. Lệnh tái hiện

```powershell
# tests (cần thư mục evidence MỚI vì ghi write-once)
$env:P7_LIFECYCLE_EVIDENCE_DIR="D:/VAB AI/docs/reviews/evidence/<thư-mục-mới>/scenario-observations"
node node_modules/vitest/vitest.mjs run --config work/phase7/lifecycle/vitest.config.mts --reporter=json --outputFile=<kết-quả-mới>.json
# CLI
node work/phase7/verify-package02a.mjs
```

## 8. SHA256

Report: tính sau khi ghi, xem lệnh `sha256sum docs/reviews/PHASE7_PACKAGE02A_IMPLEMENTATION_REPORT_11.md` (một file không tự chứa hash của chính nó).

Source: `verify-package02a.mjs` C7E76080…312E4 · `legacy/verify-package02a.rev10.mjs` 5B96487B…D1256 · `lifecycle-config` A890FC39…3CC8 · `process-tree` CF6ED725…02E4 · `owned-child` 79BB4B45…3E3564 · `isolation` FF3A115E…D9023 · `next-server-entry` 86B695C8…DAE4F · `browser-worker` 9F7656B0…DD02 · `package02a-suite` 213F6A75…0756 · `harness-core` 22FB7502…D348 · `DESIGN.md` 32D49DEB…04C9 · `vitest.config.mts` ADE67C27…4A02 · `fixtures/fake-server` F57FF403…3066 · `fault-worker` 66F0D4F1…E23D · `standin` 2B82E9B5…023C · `tests/helpers` B4F54816…C2F1 · `lifecycle-faults.test` 683AB04B…9B13 · `ownership-unit.test` 677CE584…9D41.
(Hash đầy đủ nằm trong lệnh `sha256sum` ở phiên làm việc; dạng rút gọn để đọc, đối chiếu bằng cách tính lại.)

Sáu frozen files (không đổi bởi lượt này): `phase-5-enterprise-authorization.md` 3C300708…5D0D · `VAB_INTELLIGENCE_PROJECT_CONTEXT.md` 343B5E74…CDE12 · `phase-5-plan.md` C2F73872…DC09 · `_journal.json` 7E543C7A…0456 · `0007_snapshot.json` DCE2C54F…B841 · `schema.ts` CF18C494…91DD.

Evidence: index `phase7-package02a-impl-11/SHA256SUMS.json` (52 mục) **22EEE394D47CA82013113BEE46FF21BA39A3C482638F73BE67303E5289CD0743**; CLI run `SHA256SUMS.json` 58D9C60A…6D01, `manifest.json` B260D587…92C8.

## 9. Hash đầy đủ (SHA256, tính trước khi chốt report)

```text
C7E760804839FABF96E8AF0FB705EAC12E33E121CB6EA3555EF32AC2700312E4  work/phase7/verify-package02a.mjs
5B96487BADCF6AB79593AB9D229137ACBBB7660F3BD64945A79E7CCAE71D1256  work/phase7/legacy/verify-package02a.rev10.mjs
A890FC395750DDD1CDA66AED67015BE18461EA5F1F770C345CAD21D0CFE63CC8  work/phase7/lifecycle/lifecycle-config.mjs
CF6ED7258D0DD7B8212129DA066D3C567C4B8E90C4570E565F647B7FE05002E4  work/phase7/lifecycle/process-tree.mjs
79BB4B450DF1AEBBDFEA57460112DAD963DA235B6A24EDA9F3DFD363C73E3564  work/phase7/lifecycle/owned-child.mjs
FF3A115E1EBB243B7916586441887D9BF517FFC193FEFB3E5E052028503D9023  work/phase7/lifecycle/isolation.mjs
86B695C87A6134C5F493E4813068EE3FAB360C3FF9E85E6573C3C8D564DDAE4F  work/phase7/lifecycle/next-server-entry.mjs
9F7656B0CED92593ECD50D871B71B4E6318B6DC933361A985D3135B762DFDD02  work/phase7/lifecycle/browser-worker.mjs
213F6A75C43A41AEEE5DF8F44C5CCC5B563A95C94FF31F667F5393A872CE0756  work/phase7/lifecycle/package02a-suite.mjs
22FB75021C165857E60002196AE4A68E32B7CB6F5E775A041CAF48A4A325D348  work/phase7/lifecycle/harness-core.mjs
32D49DEBB0C12BF595F36AD2FD242093D0070629188A955BBAE744FDACA604C9  work/phase7/lifecycle/DESIGN.md
ADE67C279823AE9F628FF606A4925989BC5F0E7E935382EFB457EB3164664A02  work/phase7/lifecycle/vitest.config.mts
F57FF403727ABF0EAE3CB195AD626C8B6969BC41D715462B8DA6D315DAE43066  work/phase7/lifecycle/fixtures/fake-server.mjs
66F0D4F1D8E41CFBC6383648BBA89CD9621F1E4B09A5425F8CD7AA230985E23D  work/phase7/lifecycle/fixtures/fault-worker.mjs
2B82E9B5BE369BD683A71E5F851F364EFABD29CE1FCB17B034AE5DBACB68023C  work/phase7/lifecycle/fixtures/standin.mjs
B4F54816A0DBF1CF3323A715644947BAF1297A4DCD71396EF2BE0897D2D4C2F1  work/phase7/lifecycle/tests/helpers.mjs
683AB04B8E82E853E70AB9CB7B9F7E7C42607E802C23584B12375FEF35959B13  work/phase7/lifecycle/tests/lifecycle-faults.test.mjs
677CE584678DE1C4AA45C3AEA9F546B718E7F438020AFAFEBC284C93C25D9B41  work/phase7/lifecycle/tests/ownership-unit.test.mjs
3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D  docs/architecture/phase-5-enterprise-authorization.md
343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12  docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md
C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09  docs/roadmap/phase-5-plan.md
7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456  drizzle/meta/_journal.json
DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841  drizzle/meta/0007_snapshot.json
CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD  src/modules/database/schema.ts
22EEE394D47CA82013113BEE46FF21BA39A3C482638F73BE67303E5289CD0743  docs/reviews/evidence/phase7-package02a-impl-11/SHA256SUMS.json
58D9C60A7EFD53CF26DB50318EB916F0D3514243DF2FC5E2129EAB9A1D7A6D01  docs/reviews/evidence/phase7-package02a-2026-10-31T04-50-21-430Z/SHA256SUMS.json
B260D5879F1B02EF39ADB26932EACB19B769C7F1BB66B74E765F79A066E292C8  docs/reviews/evidence/phase7-package02a-2026-10-31T04-50-21-430Z/manifest.json
```
