# Codex Verdict — Activation Proposal01

14/11/2026, Asia/Saigon. Review tĩnh Proposal01, Report01 và `activation01/next-step.json`; đối chiếu mã Packet09 và inventory lịch sử. Không thực thi bất kỳ command nào trong proposal.

**CHƯA CHẤP NHẬN hồ sơ để đưa bước STEP-00 ra cấp quyền/chạy.** Chọn kiểm kê chỉ đọc là hướng phù hợp, nhưng hợp đồng lệnh và bản đồ implementation cần hiệu chỉnh dưới đây. EP-01/02/03 của Packet09 vẫn CLOSED; không mở lại packet.

## ACT-01 — P1: chưa cố định Docker endpoint cục bộ

`DISCOVERY-03` chỉ gọi `docker info --format {{.ServerVersion}}`; không có endpoint/context/env contract. Do đó hồ sơ chưa chứng minh đích Docker là local như phạm vi đã mô tả. `LOCAL_LOOPBACK_INSPECTION_ONLY` cũng không diễn đạt đúng IPC tới local daemon. Đường dẫn Docker được tìm qua `where.exe`, nhưng các commands sau vẫn gọi tên `docker` thay vì absolute executable đã xác định; fallback tiêu chuẩn được nói tới nhưng chưa có command/condition tương ứng.

Cần chỉ rõ cách resolve và tái sử dụng executable, endpoint IPC local được phép, môi trường không kế thừa Docker target/context ngoài ý muốn, timeout và điều kiện không xác định endpoint. Không dò remote engine, không đọc credentials Docker. Nếu chưa chứng minh được local endpoint thì BLOCKED, không gọi daemon theo mặc định không xác định. Hồ sơ phải ghi rõ `docker info` có giao tiếp daemon, còn đọc bảng TCP không mở kết nối DB.

## ACT-02 — P1: chưa phân biệt lỗi đọc bảng TCP với không có bản ghi

Commands04–06 dùng `Get-NetTCPConnection ... -ErrorAction SilentlyContinue`. Tiêu chí chỉ kiểm output không rỗng; không quy định kết quả thành công có cấu trúc, lỗi truy vấn, stderr, exit code và timeout. Lỗi quyền/cmdlet/CIM có thể bị ẩn, để trống output như trường hợp không có socket. Không được suy trống output là cổng rảnh hoặc suy mọi lỗi `docker info` là daemon đang tắt.

Cần kết quả riêng `OK`/`ERROR`/`TIMEOUT`/`SKIPPED`, actual exit/stdout/stderr, timeout hữu hạn cho mỗi lệnh, và chỉ đánh giá cổng khi truy vấn thành công. Có thể thiết kế truy vấn toàn bảng TCP thành công rồi lọc các port trong dữ liệu; lỗi phải UNKNOWN/BLOCKED/FAIL, không PASS. Định nghĩa rõ xử lý Listen/bind-conflict và những socket state còn lại. Port5432 chỉ là quan sát metadata, không chứng minh isolation. Developer Mode/cache directory chỉ là tín hiệu, không chứng minh tạo symlink hoặc browser binary khả dụng.

## ACT-03 — P2: readiness map không khớp mã hiện có

Proposal dẫn các exports không tồn tại: `verifyPostBackfillCorpusVector`, `startIsolatedAppServer`, `pollServerReadiness`, `guardedServerTeardown`. Mã thật dùng `verifyCorpusReadiness({dbQueryFn,...})`, `ServerLifecycleManager.startServer/stopServer`; `ChildOwnershipJournal` đã hiện thực journal trong memory, chỉ persistence/crash recovery còn thiếu. Không mô tả toàn bộ ownership journal là chưa hiện thực.

Step07 script có stdout counts; orchestration tạo run/invocation envelope và ghi qua artifactStore trong memory. Vì vậy đường đi ra file thật vẫn cần adapter/store thực tế, không thể kết luận chỉ thiếu DB. Lộ trình phải có process/ownership/cleanup bridge được chuẩn bị và review trước khi tạo tài nguyên phụ thuộc vào chúng; cleanup áp dụng trên mọi nhánh thất bại, không chỉ sau journeys thành công. Không thay guarded cleanup bằng `docker rm -f` chỉ dựa tên/PID.

## ACT-04 — P2: provenance và bằng chứng bảo toàn

Inventory có timestamp **2026-11-11T05:21:00Z**, không phải quan sát ngày13/11 như Proposal01 ghi. Node version/host Postgres/port availability phải mang nguồn và thời điểm lịch sử, không coi là thông số hiện tại vừa đo.

Report01 khẳng định bảo toàn byte-for-byte nhưng không kèm audit artifact hoặc commands/hash evidence mới. Reviewer đã kiểm độc lập: snapshot5628 files không changed/deleted,252source,0added code paths trong src/scripts/e2e/drizzle. Đây là tập snapshot reviewer09, không bao phủ mọi file ngoài snapshot. Lượt sửa cần lưu bằng chứng mới vào thư mục mới, không chạy helper ghi vào evidence cũ.

[Static review và preservation evidence](../../work/phase7/local-integration-activation-codex-review01/static-review.json), [helper chỉ đọc hồ sơ](../../work/phase7/local-integration-activation-codex-review01/static-review.mjs).

## Tiếp theo

Dùng [Fix01 prompt](PHASE7_LOCAL_INTEGRATION_ACTIVATION_GEMINI_FIX_PROMPT_01.md) để tạo Proposal02/next-step02/Report02. Chỉ hiệu chỉnh hồ sơ, không viết real bridge, không chạy discovery, không rerun offline packet suites. Sau khi hồ sơ cụ thể đạt mới đưa đúng bước STEP-00 cho người dùng cấp quyền. Chưa có quyền hạ tầng; R08 vẫn NOT_VERIFIED_NOT_READY, journeys thật NOT RUN.
