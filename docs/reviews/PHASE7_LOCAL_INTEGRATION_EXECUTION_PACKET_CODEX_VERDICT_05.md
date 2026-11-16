# Codex Verdict05 — Execution Packet05 / Fix04

13/11/2026, Asia/Saigon. Review độc lập [Gemini Report05](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_05.md), packet05 và [Fix04 prompt](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_04.md).

**CHƯA CHẤP NHẬN Packet05. EP-02 CLOSED trong phạm vi report binding và consumer identity; EP-01, EP-03 vẫn OPEN.** Các witness cụ thể của Verdict04 và policy/migration mutation controls đã sửa đúng. OA/PFI/UI đã accepted tiếp tục CLOSED đúng phạm vi; không suy kết quả offline thành permission chạy hạ tầng.

## Kết quả đạt và provenance

- Sáu candidate files ở author05 và reviewer05/control byte-identical accepted reviewer candidate06; SQL SHA256 `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`.
- Copy code/manifest nguyên bytes sang reviewer-owned control, **không rebase**, không copy sẵn plan/results: main packet **37/37 actual exit0**, main adapter **57/57 exit0**.11 syntax checks exit0; CLI default/explicit dry-run exit0,4refusals exit1.
- Toàn bộ invalid manifest cases Verdict02/03/04 đều reject actual exit1/no plan. Step01 exact template và seed05/06/backfill07 exact argv đã chặn các mutations trước. Function module canonical equality và network conflict checks đã đạt. Valid alternate packetDir/draft sinh plan exit0; tampered guard exit1, console marker không evaluate. Benign owned `logs/package.json` nay accepted.
- **EP-02 CLOSED:** producer env = declared report output cả09/10/11; Step10 generated identity đã resolve đúng canonical owned draft. Accepted parser dùng expectation từ generated plan nhận report đúng (**passed:true**) và từ chối foreign file (**passed:false**). Composition cũng đã bỏ việc lấy expected file từ actual report; foreign Step10 report fail, Step11 calls0. Không mở lại phần này chỉ vì EP-03 còn thiếu completion/provenance envelope.
- Missing/null/signal/conflicting exits và null-actual/zero-alias/timeout-true/interrupted-true đều fail trên cả09/10/11. DB/schema strict boolean có valid exit vẫn fail với chuỗi `"false"`; migration signal và missing markers fail. Malformed/nonempty stdout và full conflicting nested counts fail.
- Unbranded context external callbacks0; actual missing artifact chặn08–11. Startup-error fake child external shutdown1, journeys0; happy shutdown1. Primary journey failure giữ nguyên khi cleanup fail; preservation delta violation làm overall fail.
- Main adapter provider-disabled **56/57 exit1**; main packet policy-disabled **36/37 exit1**, migration-binding-disabled **36/37 exit1**. Policy mutation blind spot của reviewer04 đã được sửa, không còn finding đó ở vòng này.

[Copy provenance](../../work/phase7/local-integration-execution-packet-codex-review05/copy-provenance.json), [independent probes/commands/actual exits](../../work/phase7/local-integration-execution-packet-codex-review05/independent-probes.json), [supplemental probes](../../work/phase7/local-integration-execution-packet-codex-review05/supplemental-probes.json), [plan consumer evidence](../../work/phase7/local-integration-execution-packet-codex-review05/step10-plan-consumer.json). Mỗi subprocess có metadata/stdout/stderr riêng; composition cases lưu stages/counters riêng. Reviewer không chạy author entrypoint/helpers ghi evidence tại author path.

## EP-01 — P1 OPEN: containment vẫn là prefix; shell/binding schema chưa strict

Các cases sau đều **valid:true, actual CLI exit0, có plan**:

1. Output Step02 **`{runRoot}/../virtual-run-root-foreign/step02.log`**. Dòng552–553 thay root bằng `C:/virtual-run-root`, normalize rồi kiểm raw `startsWith`, nên sibling `C:\virtual-run-root-foreign` vẫn được nhận. Output thực trong plan resolve thành `D:\VAB AI\work\phase7\runs\virtual-run-root-foreign\step02.log`, **ngoài runRoot**. Accepted `validatePathSegmentContainment` trả `valid:false/PATH_ESCAPES_BASE_DIRECTORY` trên chính output đó.
2. Recipe copied config destination **`{appRoot}/../../../../package.json`**. Dòng572–577 chỉ kiểm template prefix, không normalize destination. Resolve bằng cùng validated context cho `D:\VAB AI\work\package.json`, ngoài runRoot; accepted containment cũng reject. Recipe là PROPOSED, reviewer chỉ tính đường dẫn dưới dạng data, không tạo/chạm file target hay junction.
3. Step03 **`shell:'cmd.exe'`** vẫn được emit ở `options.shell`. Dòng424 chỉ reject `=== true`, chưa bắt buộc boolean false; shell string là shell-enabled option trong Node spawn contract. Không command migration nào được execute.
4. Step08 cwd đổi về repoRoot vẫn valid vì dòng429 explicitly cho phép, dù accepted isolated server cwd phải là `{appRoot}`. Step03 `bindingType:'function'` cũng được emit mà không có functionBinding, trái binding type của migration. Đây là plan/dispatch metadata mâu thuẫn; không khẳng định composition đã chạy các metadata này.
5. `{logsDir}` được allow ở86 nhưng generator không resolve nó: Step02 output `{runRoot}/{logsDir}/step02.log` còn literal `{logsDir}` trong success plan. Cần một resolver chung, reject template còn dư sau resolve và kiểm canonical containment/equality theo vai trò field.

[Canonical boundary reproduction](../../work/phase7/local-integration-execution-packet-codex-review05/canonical-boundary-evidence.json), [sibling escape plan](../../work/phase7/local-integration-execution-packet-codex-review05/manifest-cases/output-normalized-sibling-escape/execution-plan.json), [recipe traversal plan](../../work/phase7/local-integration-execution-packet-codex-review05/manifest-cases/recipe-traversal-escape/execution-plan.json), [shell string plan](../../work/phase7/local-integration-execution-packet-codex-review05/manifest-cases/step03-shell-string/execution-plan.json). Các CLI case metadata/exit nằm trong independent-probes.json và files cùng tên.

Cần dùng runContext thật để resolve và accepted segment containment; không mô phỏng root bằng string prefix, không blacklist tên witness. Kiểm shell đúng type/value, cwd đúng từng step và bindingType đúng contract trước emit.

## EP-03 — P1 OPEN: result chưa có typed envelope và provenance; counts chọn nguồn PASS

**Completion schema:** `validateProcessCompletion` dòng30/33 chỉ reject booleans `true`, còn stdout/stderr/provenance chưa được validate. Trên từng journey09/10/11, passing report + exits0 với **`timedOut:'true', interrupted:'true', stdout:17, stderr:null`** vẫn overall **success:true**. Happy defaults429–431 vẫn chỉ thêm exits vào bare report; chưa có mandatory completion envelope như Fix04 yêu cầu.

Cũng trên cả09/10/11, thêm **runId khác, invocationId khác, reportFile thuộc foreign run** vào fake result vẫn PASS: consumer chỉ dùng report object và exits, không kiểm provenance. Đây là missing gate trên fake transport result; reviewer không đọc report file ngoài runRoot và không khẳng định đã replay được file thực. Cần contract tối thiểu cho report reference + run/invocation do runner tạo từ context/plan, được xác thực trước parser; không bỏ qua malformed/missing/conflicting fields.

**Counts schema/source:** vòng93 chỉ so conflict khi cả hai bộ counts đều đầy đủ và đúng `typeof number`. Những fake Step07 results sau vẫn overall **success:true**, đến đủ journeys:

- stdout JSON `{failed:2, counts:{ready:1,skipped:0,failed:0}}`: top-level fail2 bị bỏ qua vì thiếu ready/skipped ở cấp đó.
- stdout JSON `{ready:1,skipped:0,failed:0,counts:{ready:1,skipped:0,failed:'2'}}`: nested invalid value bị bỏ qua, lấy top-level PASS.
- stdout có counts failed0 nhưng normalized `res07.counts.failed:2`: không đối chiếu, chỉ dùng stdout.
- stdout hiện diện nhưng rỗng + fallback counts PASS: vẫn không có explicit normalized-only discriminator/provenance để phân biệt fixture với process stdout bị thiếu.

Không yêu cầu mọi alternative counts representation đều bắt buộc tồn tại; **khi một representation đã được khai báo thì phải validate đầy đủ và so nhất quán**, hoặc reject field không thuộc selected schema. Không coi partial/invalid object như absent rồi lấy nguồn còn lại. Có thể hỗ trợ raw-process và normalized-only fake transports với discriminator rõ, không tự fallback theo truthiness.

[Wrong completion types09](../../work/phase7/local-integration-execution-packet-codex-review05/composition-step9-invalid-completion-field-types.json), [foreign provenance09](../../work/phase7/local-integration-execution-packet-codex-review05/composition-step9-foreign-report-provenance.json), [partial conflicting counts](../../work/phase7/local-integration-execution-packet-codex-review05/composition-counts-partial-conflicting-top-level.json), [invalid nested counts](../../work/phase7/local-integration-execution-packet-codex-review05/composition-counts-invalid-nested-with-valid-top-level.json), [stdout/normalized conflict](../../work/phase7/local-integration-execution-packet-codex-review05/composition-counts-stdout-vs-normalized-conflict.json). Cases10/11, empty stdout và toàn bộ counters có trong independent-probes.json.

## Preservation và bước tiếp theo

Snapshot trước/sau: **252src**, **2.031 current protected files**, và mọi snapshot trước gồm1444 reviewer04/1157 reviewer03/909 reviewer02/785 reviewer01/714 offline06 không đổi; **0 added paths** trong src/scripts/e2e/drizzle. Author05/report05 và evidence cũ được bảo toàn trong tập snapshot; không tuyên bố toàn filesystem. [Preservation audit](../../work/phase7/local-integration-execution-packet-codex-review05/preservation-audit.json).

Chỉ read/hash và inspected Node offline dry-run/main suites trên copies mới; mọi child/lifecycle/DB là EventEmitter/callback giả và artifacts in-memory. Không DB/network/Docker/WSL/install/migration/seed/backfill/Next/browser/discovery/build/live AI, không sửa dirty source/config/canonical state/evidence cũ; không branch/worktree/commit/push/reset/clean/stash/revert.

Tiếp theo: [Gemini Fix05 prompt](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_FIX_PROMPT_05.md) cho packet06/report06, chỉ EP-01/EP-03 còn mở và giữ EP-02 CLOSED đúng phạm vi. R08 vẫn NOT VERIFIED/NOT READY; DB-backed bot/journeys thật NOT RUN. Chưa có quyền chạy hạ tầng.
