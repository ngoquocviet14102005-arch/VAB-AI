# Prompt Gemini — Thực hiện duy nhất STEP-00 đã review

Tiếp tục tại `D:\VAB AI`. Đọc `AGENTS.md` và:

- `docs/reviews/PHASE7_LOCAL_INTEGRATION_ACTIVATION_CODEX_VERDICT_02.md`.
- `work/phase7/local-integration-activation-codex-review02/reviewed-next-step.json`.

**Chỉ thị thực thi khi người dùng gửi prompt này:** Thực hiện duy nhất `STEP-00-READONLY-INFRASTRUCTURE-DISCOVERY` theo reviewed plan và reviewer addendum. Phạm vi cho phép chỉ gồm kiểm kê dưới đây rồi dừng. Không coi đây là quyền chạy runbook tích hợp, sửa môi trường hay chuyển sang chặng tiếp theo.

## Nguồn có hiệu lực

Dùng `reviewed-next-step.json` và Verdict02; không chạy raw `activation02/next-step.json` như hợp đồng độc lập. Packet09 đã đạt offline, EP-01/02/03 CLOSED. Không tạo Packet10, không chạy lại packet/adapter suites. Không sửa bất kỳ plan/verdict/evidence cũ hoặc đổi các cờ lịch sử `executionAuthorized:false`, `executed:false`; chúng ghi nhận trạng thái lúc bàn giao. Ghi sự cho phép của chỉ thị mới và những lệnh thực sự đã chạy trong kết quả mới, không sửa lịch sử.

## Việc được thực hiện

Chạy đúng 7 command slots của reviewed plan, theo thứ tự và preconditions:

1. Resolve Docker CLI qua PATH; chỉ nhận absolute path tới leaf file `docker.exe`, không `.bat/.cmd` hoặc nội dung không rõ.
2. Kiểm tra fallback Docker Desktop path nếu bước01 không tìm thấy executable hợp lệ. Nếu vẫn không resolve được thì lưu BLOCKED và dừng; không cài hoặc quét toàn ổ đĩa.
3. Đọc client version bằng chính absolute executable đã resolve.
4. Truy vấn daemon qua duy nhất local named pipe `npipe:////./pipe/docker_engine`, với exact argv/timeout/clean-env contract trong reviewed plan. Không dò pipe khác, remote endpoint hoặc đổi context/mode.
5. Đọc local TCP listening table cho15432/3000/5432 theo command có cấu trúc đã duyệt; không socket connect, không HTTP hoặc SQL query.
6. Đọc tín hiệu Developer Mode trong registry.
7. Đọc metadata thư mục cache Playwright; không chạy browser hoặc discovery tests.

Thực thi trực tiếp executable/argv, `shell:false`, không paste prose double-quoted có `$variables` vào outer PowerShell. Không eval/Invoke-Expression command data. Nếu cần điều phối bằng mã ngắn, dùng trong bộ nhớ của tool hiện có; không tạo runner/entrypoint thường trực hoặc thêm dependencies. Không spawn cửa sổ tương tác; lệnh tạm thời phải có deadline5–10giây như plan, chấm dứt và chờ tiến trình discovery owned nếu timeout. Không kill tiến trình/service có sẵn.

Trước Docker commands, kiểm tra hash config `{}` đã chuẩn bị trong `empty-docker-config/config.json`; tái kiểm sau lệnh. Build child env đúng resolutionContract, không kế thừa DOCKER_* ngoài DOCKER_CONFIG đã bind; null nghĩa là xóa key. Không đọc user Docker config, `.env` hoặc credentials thật. Nếu hash sai, placeholder chưa resolve, output/schema sai hoặc không thể giữ scope thì ghi BLOCKED/FAIL rồi dừng, không tự sửa plan để chạy tiếp.

## Gating và ghi kết quả

- Áp dụng `resultEvaluationAddendum` trong reviewed plan. Required command chỉ thành công khi actual exit0, signal null, không timeout và output hợp lệ. Spawn error/timeout/malformed output không bao giờ chuyển thành PASS.
- PATH miss được chuyển tới fallback; lỗi required command khác dừng ngay. Informational registry/cache errors chỉ ghi UNKNOWN, không suy ra quyền symlink hoặc browser launchability.
- Ghi lý do đúng bằng chứng. Pipe không có không chứng minh Docker chưa cài hoặc phải đổi container mode; timeout không chứng minh daemon đã tắt.
- Cổng chỉ được ghi nhận không có listener nếu query và schema thành công. Port5432 chỉ lưu metadata, không can thiệp host Postgres. Kết quả là quan sát tại thời điểm đo, không chứng nhận runtime isolation.
- Kể cả BLOCKED/FAIL, lưu đủ7slots; lệnh không chạy là SKIPPED, không giả actual exit0. Ghi actual executable/argv/cwd/start-end UTC/exit/signal/timeout/stdout/stderr và dữ liệu đã parse; không ghi secret env values.

**Output mới duy nhất:**

`work/phase7/local-integration-activation-codex-review02/discovery-results.json`

File này chưa tồn tại lúc Codex review. Kiểm tra trước ghi; nếu đã tồn tại, không overwrite hoặc chạy lặp discovery. Đọc kết quả cũ và bàn giao để Codex xác định bước tiếp theo. Chỉ khi chưa có file mới thực hiện lần kiểm kê này. Không tạo thêm report files/log files riêng; stdout/stderr/meta nằm trong JSON duy nhất. Nếu không lưu được JSON, báo lỗi trực tiếp, không tuyên bố đã lưu thành công.

Kết quả phải có schemaVersion, generatedAt, stepId, overallStatus, stopConditionTriggered, summary, commandResults theo reviewed plan. Thêm nguồn chỉ thị hiện tại và thời điểm trong metadata, phân biệt với flags lịch sử của proposal. Không gọi output discovery là integration PASS.

## Dừng và bàn giao

Khi xong hoặc gặp BLOCKED, dừng và trả lời tiếng Việt ngắn: overallStatus, những lệnh thực sự đã chạy, lý do dừng, Docker endpoint/các cổng đã đo hay SKIPPED, đường dẫn JSON và lựa chọn cần người dùng quyết định nếu có. Không tự khắc phục lỗi hoặc chạy chặng tiếp theo. Không cần thêm vòng proposal03 chỉ để nhắc lại quyền STEP-00 này.

Không cài/bật/tắt Docker/WSL/service, pull image, tạo/xóa container/volume, đổi context/mode/PATH/registry/ACL, giải phóng cổng hoặc kill tiến trình hiện có. Không kết nối DB5432/15432/cloud, migrate/seed/backfill, Next/app/browser/Playwright/build/live AI. Không sửa source/config/canonical/author/reviewer evidence cũ, git mutations/branch/worktree hoặc subagents. R08 vẫn NOT_VERIFIED_NOT_READY; DB-backed journeys thật NOT RUN.
