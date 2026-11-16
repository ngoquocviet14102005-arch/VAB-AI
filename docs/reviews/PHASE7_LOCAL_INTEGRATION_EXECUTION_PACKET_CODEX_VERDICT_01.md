# Codex Verdict01 — Local Integration Execution Packet01

13/11/2026, Asia/Saigon. Workspace `D:\VAB AI`. Đầu vào: [Gemini Report01](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_01.md), packet01 và [prompt gốc](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_PROMPT_01.md).

**CHƯA CHẤP NHẬN execution packet: EP-01–03 OPEN.** Lỗi nằm ở validation/binding/composition mới. OA-01–05 vẫn CLOSED cho bộ candidate đã được [Verdict06](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_CODEX_VERDICT_06.md) chấp nhận; PFI-01–04 và UI/No-DB không mở lại. Không có quyền hạ tầng hay integration execution được cấp từ review này.

## Những phần đã kiểm độc lập

- Sáu file module/draft/SQL của packet01 khớp byte-for-byte với reviewer candidate06. Hash SQL vẫn `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`.
- Default và explicit dry-run trên copy riêng exit0, xuất13 bước `executed:false`. Bốn cờ `--run`, `--execute`, `--live`, `--apply` đều actual exit1, lỗi `EXECUTION_NOT_AUTHORIZED_DRY_RUN_ONLY`.
- Packet suite30/30 exit0; adapter suite57/57 exit0; reviewer copy bỏ provider guard chạy cùng adapter suite56/57, actual exit1. Những kết quả này tái hiện báo cáo tác giả nhưng chưa bao phủ các lỗi dưới đây.
- Fake happy path đạt9 stages. Đây là gọi adapter với dữ liệu giả, chưa chứng minh orchestration13 bước hay integration thật.

Kết quả tổng hợp: [independent-probes.json](../../work/phase7/local-integration-execution-packet-codex-review01/independent-probes.json). Commands/actual exits/stdout/stderr được lưu riêng trong [reviewer folder](../../work/phase7/local-integration-execution-packet-codex-review01/); [packet results](../../work/phase7/local-integration-execution-packet-codex-review01/packet-suite-results.json), [adapter results](../../work/phase7/local-integration-execution-packet-codex-review01/adapter-suite-results.json), [defective-module results](../../work/phase7/local-integration-execution-packet-codex-review01/adapter-provider-negative-results.json).

## EP-01 — P1 OPEN: integrity/manifest chưa được validate nhưng dry-run báo PASS

`entrypoint.mjs:42–73` chỉ kiểm7 file tồn tại và hash SQL. Không kiểm checksum các module khác hoặc schema/policy/step set/dependencies/isolation của manifest. Dòng198 lại tuyên bố “all candidate modules & SQL hash matched”. `generateExecutionPlan` kiểm thư mục `options.packetDir` nhưng đọc manifest từ thư mục module ở dòng93; nguồn được kiểm và nguồn được dùng có thể khác nhau.

Reviewer tái hiện trên copy riêng, chỉ chạy dry-run:

- Đổi `steps` thành `[]`: integrity `valid:true`, CLI exit0, xuất kế hoạch0 bước và thông báo completed successfully. [Actual exit](../../work/phase7/local-integration-execution-packet-codex-review01/empty-manifest.meta.json), [output](../../work/phase7/local-integration-execution-packet-codex-review01/empty-manifest.stdout.log).
- Đổi policy thành `ALLOW_LIVE`, declared synthetic port/DSN sang5432, Step01 publish thành `0.0.0.0:5432:5432`, thêm comment vô hại làm đổi hash guard: integrity vẫn `valid:true`, CLI exit0. Output vẫn tuyên bố network contract15432 trong khi command Step01 chứa host5432. Không command Docker nào được chạy. [Actual exit](../../work/phase7/local-integration-execution-packet-codex-review01/bad-isolation.meta.json), [plan](../../work/phase7/local-integration-execution-packet-codex-review01/bad-isolation/execution-plan.json).

Cần pin provenance/checksum6 file đã accepted, validate manifest13 IDs duy nhất cùng dependency graph/policy/isolation/ownership/binding contracts; dùng cùng canonical packet root để validate và generate. Sai contract phải lỗi/exit1, không được bỏ lỗi guard rồi fallback thành plan trông hợp lệ. PROPOSED hợp lệ được giữ rõ trạng thái, không cần hạ tầng thật để validate.

## EP-02 — P1 OPEN: manifest đã lệch Plan05 và chưa xuất đủ binding

Đối chiếu [Plan05 manifest](../../work/phase7/local-integration-preflight05/command-plan-manifest.json) với packet01:

- Step01 dòng62–63 dùng tên container cố định, `-p 15432:5432`, bỏ labels owner/runId và đường dẫn capture container ID. Plan05 yêu cầu tên theo runId, `127.0.0.1:15432:5432`, ownership labels và CID được xác nhận. Metadata “loopback” hiện không phản ánh command.
- Step03 dòng108 đổi `node scripts/migrate.mjs` sang Drizzle CLI mà chưa có giải thích/contract tương đương. Step04 dòng128 trỏ `scripts/verify-schema.ts` không tồn tại và bỏ predicates đã thống nhất từ `check-database.mjs` (`vectorInstalled`, `vectorColumnValid`, `activeVersionIndexExists`). Status PROPOSED_INTEGRATION không nêu dependency thiếu này.
- `acceptedIdentities` của journey là email/persona strings, không phải identity `{file,line,title,project}` mà result parser nhận. Step11 còn ghi admin trong khi cả `auth.spec.ts:15` và `documents.spec.ts:78` đăng nhập employee. Fake composition tự dựng title “employee chat smoke”, khác title thực `login → grounded answer → citation → feedback → persisted history` ở chat:2; do đó chưa kiểm nối manifest → selection → expected report identities.
- Generator lấy args từ accepted guard nhưng bỏ `options.env`/`jsonReportFile` khỏi output, dùng lại `step.cwd` và các outputs còn `{reportsDir}`. `envContract` là tên tượng trưng, không có mapping cụ thể `PLAYWRIGHT_JSON_OUTPUT_NAME` → đúng report file, stdout/stderr/meta. Chưa đủ để review tính nhất quán producer/consumer của artifact.

Cần phục hồi accepted Plan05 bindings; tách personas khỏi exact test identities; xuất đường dẫn/env/output contract theo cùng runContext, không đọc ambient env. Helper/profile chưa triển khai phải PROPOSED/BLOCKED kèm lý do cụ thể. Recipe appRoot vẫn chỉ là hồ sơ, chưa cần tạo junction hoặc chạy server.

## EP-03 — P1 OPEN: composition không chứng minh dependency halting và bỏ cleanup khi lỗi sau startup

`fake-composition.mjs:82` tự dựng counts envelope, không có fake Step07 process result → wrapper → owned artifact store → Step07B reader. Stage7 gọi riêng verifier lỗi/startup lỗi sau khi happy server và report đã chạy; không có dispatcher/counters chứng minh server/journeys không được dispatch khi dependency fail.

Lỗi failure path tái hiện được: reviewer đổi đúng một fake report result từ `passed` sang `failed`, instrument số fake shutdown messages. Stage5 startup PASS, Stage6 FAIL, hàm return ở dòng226 trước cleanup dòng266; **shutdown calls0, không đến Stage8 hoặc preservation Stage9**. [Failed-journey audit](../../work/phase7/local-integration-execution-packet-codex-review01/fake-composition-failed-journey.json). Không có child/server/container thật được tạo; đây là lỗi composition fake, không phải một tài nguyên thật bị rò rỉ.

Cần một work-owned orchestration path dùng injected transports/artifact store và dùng nó cho cả happy/failure tests; counts/provenance phải đến từ fake step result, consumers đọc đúng artifact của run/invocation. Assert downstream dispatch count0 khi dependency fail; dùng unwind/finally chạy owned cleanup và preservation sau lỗi/exception, giữ primary failure và báo cleanup failure riêng. Không sửa lại các primitive OA đã accepted để che lỗi caller.

## Preservation và bước tiếp theo

252/252 src giữ nguyên; snapshot hiện785 protected files không đổi; baseline reviewer06 gồm714 files và các snapshot cũ đều không đổi. Không thêm file trong src/scripts/e2e/drizzle. [Preservation audit](../../work/phase7/local-integration-execution-packet-codex-review01/preservation-audit.json). Đây là các tập được snapshot, không tuyên bố toàn filesystem.

Chỉ chạy inspected Node offline harnesses và dry-run trên reviewer copies. Không DB5432/15432/cloud, Docker/WSL/system changes, migrations/seed/backfill, Next/server/browser/discovery/build/live AI; không sửa author evidence/canonical state/dirty files.

Bước tiếp theo: [Gemini Fix01](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_01.md), sửa đúng EP-01–03 ở packet02, giữ dry-run only. R08 NOT VERIFIED/NOT READY; DB-backed bot và journeys vẫn NOT RUN. Chưa chuyển sang cài/chạy hạ tầng.
