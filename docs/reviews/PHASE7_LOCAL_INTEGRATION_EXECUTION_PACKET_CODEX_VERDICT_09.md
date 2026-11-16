# Codex Verdict09 — Execution Packet09 / Fix08

14/11/2026, Asia/Saigon. Đầu vào: [Gemini Report09](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_REPORT_09.md), packet09, [Verdict08](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_08.md) và Fix08 prompt.

**CHẤP NHẬN Packet09 trong phạm vi kiểm chứng offline đã yêu cầu. EP-01 CLOSED; EP-02 và EP-03 tiếp tục CLOSED.** Các checkpoint OA/PFI/UI đã chấp nhận giữ nguyên đúng phạm vi trước đó. Không còn yêu cầu sửa packet từ review này; không cần Fix09 prompt.

## EP-01 đã khắc phục

`EXPECTED_STEP_BINDING_TYPES` quy định đầy đủ 13 step IDs: chỉ 07B và 12 là `function`, 11 bước còn lại là `cli`. Schema kiểm tra loại trước các kiểm tra theo vai trò và trước khi sinh plan; loại thiếu/null/không phải string/không khớp bị từ chối. Function phải có object `functionBinding`; CLI khai báo function metadata bị từ chối. Generator dùng trực tiếp loại đã kiểm tra, bỏ fallback `|| "cli"`.

Reviewer đã chạy lại độc lập trên bản sao mới, giữ nguyên bytes mã/test/manifest của author, không rebase và không sao chép generated outputs:

- Cả 11 CLI steps bị đổi thành `function`: schema invalid, CLI actual exit **1**, không ghi plan. Bao gồm cả 10 witnesses còn mở tại Verdict08.
- 8 trường hợp binding missing/null/number/unknown ở Step05 và 07B; 2 function steps đổi thành CLI; CLI có function metadata; function thiếu metadata: đều bị từ chối, actual exit **1**, không ghi plan.
- Tổng cộng **23 probes binding/metadata** mới đều chặn đúng. Plan hợp lệ có **13 IDs duy nhất**, không thiếu bước, đúng 11 CLI và 2 function.

[Independent probes và actual exits](../../work/phase7/local-integration-execution-packet-codex-review09/independent-probes.json), [step-set evidence](../../work/phase7/local-integration-execution-packet-codex-review09/step-set-evidence.json).

## Kiểm chứng và hồi quy

- Main packet **88/88 PASS, actual exit0**; offline adapter **57/57 PASS, actual exit0**. Cả 11 file `.mjs` qua syntax check. CLI mặc định và `--dry-run` exit0; `--run`, `--execute`, `--live`, `--apply` đều exit1.
- Sáu candidate files author09/reviewer09 khớp từng byte với accepted candidate06. SQL SHA-256 `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`. Common orchestration, fake composition, adapter suite và các candidate modules không đổi so với packet08.
- Các controls đã chấp nhận về Step01 exact template, migration binding, đủ 13 steps/DAG, executed flags, network aliases, actual-run containment, hash-before-import tiếp tục đạt. Tampered module marker không được evaluate. Hai manifest controls hợp lệ (alternate owned draft, benign owned output name) tiếp tục sinh plan thành công.
- **EP-02 giữ CLOSED:** producer report trùng declared output ở Steps09–11; parser dùng expectation sinh từ plan nhận report Step10 đúng và từ chối report ngoại lai. Cả 13 bước có explicit env; custom run/invocation context giữ đúng và mọi output nằm trong run root thực tế.
- **EP-03 giữ CLOSED:** 118 fake composition cases chỉ có hai positive controls thành công (`happy`, `explicit-complete-envelopes-happy`); các trường hợp thiếu/sai completion fields, provenance, counts, report/artifact và termination tiếp tục thất bại. Các present-invalid fields đã sửa tại Packet08 không hồi quy. Unbranded callbacks **0**; startup-error external shutdown **1**; failure và cleanup giữ đúng trong các controls.

[Copy provenance](../../work/phase7/local-integration-execution-packet-codex-review09/copy-provenance.json), [supplemental controls](../../work/phase7/local-integration-execution-packet-codex-review09/supplemental-probes.json), [env audit](../../work/phase7/local-integration-execution-packet-codex-review09/plan-env-audit.json), [Step10 consumer](../../work/phase7/local-integration-execution-packet-codex-review09/step10-plan-consumer.json).

Reviewer cố ý vô hiệu hóa riêng từng chốt trên các bản sao khác nhau và chạy chính main suite, không dùng kết quả author làm thay thế:

- Adapter provider-disabled: **56/57, exit1**.
- Packet policy-disabled: **87/88, exit1**.
- Migration binding-disabled: **87/88, exit1**.
- Actual containment-disabled: **86/88, exit1**.
- Step01 template-disabled: **84/88, exit1**.
- Expected binding gate-disabled: **85/88, exit1**.

Các negative mutations đều khiến suite thất bại như mong đợi. Chúng là bằng chứng test phát hiện lỗi cố ý đưa vào, không phải lỗi của clean Packet09.

## Bảo toàn và giới hạn chấp nhận

Snapshot reviewer09 kiểm tra **5628 protected files**, gồm **252 source files**; không changed/deleted, không thêm đường dẫn trong `src/scripts/e2e/drizzle`. Mọi snapshot trước đó từ preflight01–05, offline01–06 đến packet01–08 giữ nguyên; reviewer08 baseline **4324 files** không thay đổi. [Preservation audit](../../work/phase7/local-integration-execution-packet-codex-review09/preservation-audit.json). Đây là tập snapshot đã xác định, không phải toàn bộ filesystem.

Chỉ đọc và chạy các Node suites đã kiểm tra, dry-run command data, fake transports/callbacks/EventEmitter/clock và in-memory artifacts trên reviewer copies. Không chạy DB, Docker, migration/seed/backfill thật, Next server, browser journeys, live AI hoặc network probes; không đọc thông tin xác thực thật. Không sửa source/config/canonical state/author packet/evidence cũ; không thực hiện git mutations, branch/worktree hoặc cài đặt.

**Chấp nhận offline packet không đồng nghĩa đã kiểm chứng tích hợp thật.** `canonicalR08Status` vẫn **`NOT_VERIFIED_NOT_READY`**, `allStepsExecuted` vẫn **false**; DB-backed bot và các journeys thật vẫn **NOT RUN**. AppRoot recipe vẫn **PROPOSED**; sysadmin tiếp tục deferred. Verdict này không cấp quyền hạ tầng và không nâng trạng thái R08.

Vòng phối hợp tự động Fix08 → Packet09/Report09 → Codex Review09 đã hoàn tất. Dừng ở kết quả chấp nhận offline này.
