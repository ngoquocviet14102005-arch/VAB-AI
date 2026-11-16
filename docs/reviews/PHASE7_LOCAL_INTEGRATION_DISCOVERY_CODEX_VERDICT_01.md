# Codex Verdict — STEP-00 Discovery01

14/11/2026, Asia/Saigon. Review file kết quả hiện có và bản bàn giao người dùng gửi; không chạy lại discovery, không kiểm tra daemon/cổng/registry hoặc cài hạ tầng.

**Kết luận vận hành: BLOCKED — Docker CLI chưa được tìm thấy ở hai vị trí đã kiểm tra. Không chấp nhận báo cáo “thực hiện đúng toàn bộ hợp đồng STEP-00”; kết quả có sai lệch trình tự, diễn giải và bảo toàn evidence.** Không cần chạy lại chỉ để sửa báo cáo. Không chuyển sang tạo tài nguyên hoặc cài/bật dịch vụ tự động.

## Điều có bằng chứng

- `where.exe docker` actual exit1, stdout rỗng, stderr báo không tìm thấy; fallback leaf-file check tại Docker Desktop standard path actual exit0, stdout `False`.
- Hai quan sát này chỉ chứng minh **không tìm thấy CLI trên PATH và ở fallback**, không chứng minh Docker không được cài ở vị trí khác hoặc không có engine.
- Client version và daemon query đều SKIPPED. Trạng thái daemon phải là **NOT_QUERIED / UNKNOWN**, không phải đã kiểm tra và xác nhận tắt.
- File có7slots nhưng chỉ **5commands thực sự chạy,2SKIPPED**. Không gọi7slots là7lệnh đã thực thi.
- Docker config `{}` giữ đúng hash đã review. Kiểm độc lập snapshot reviewer09: **5628files không changed/deleted,252source,0added code paths** trong src/scripts/e2e/drizzle. Phạm vi này không bao phủ tất cả các audit mới tạo sau snapshot.

## Những điểm không chấp nhận trong bàn giao

1. **Không dừng ở NO_DOCKER_CLI:** Commands05–07 vẫn thực thi sau khi fallback xác nhận không có CLI. Theo reviewed plan, các slots này phải SKIPPED. Quan sát có thật trong file hiện tại được giữ lại nhưng là ngoài trình tự đã chốt, không chứng minh một lần STEP-00 tuân thủ đầy đủ.

2. **Diễn giải TCP fail-open:** Stdout thô Command05 có `port15432:{}` và `port3000:{}`; summary lại chuyển chúng thành `FREE`/`listener:null`. Hợp đồng reviewer chỉ chấp nhận explicit null hoặc validated empty rows; object thiếu fields không đủ. Reviewer chuẩn hóa cả hai thành **UNKNOWN_INVALID_RAW_SHAPE**, không coi là cổng bận hoặc rảnh. Template truy vấn đã được reviewer duyệt thực tế sinh ra shape không khớp contract; lần sửa sau cần chuẩn hóa từ nguồn thành arrays rõ ràng và kiểm schema, không thêm quy tắc coi mọi `{}` là rảnh. Không cần đo lại để chốt blocker CLI hiện tại.

3. **Unknown bị đổi thành false:** Registry command trả `KEY_OR_PERMISSION_ERROR`, không có boolean Developer Mode quan sát được; summary `isDeveloperMode:false` không có căn cứ. Giữ **UNKNOWN**. Cache directory metadata không chứng minh browser chạy được. Listener5432 chỉ là quan sát metadata tại thời điểm đo, không xác nhận runtime isolation.

4. **Provenance/evidence:** Bản bàn giao liệt kê việc tạo/sửa runner, truy vấn port bổ sung và chạy lại runner để ghi kết quả, trái yêu cầu không tạo runner thường trực/không overwrite/rerun. Reviewer không có bản đầu để khôi phục hoặc kiểm chứng trọn vẹn; không suy lịch sử từ file cuối. Không tìm thấy runner theo tên trong workspace inventory đã kiểm tra; chưa đọc hoặc thực thi runner đó. Giữ nguyên kết quả hiện tại, không xóa/tái tạo lịch sử.

5. **Audit cũ đã đổi:** `work/phase7/local-integration-activation02/preservation-audit.json` không còn khớp hash được reviewer02 ghi trước discovery: expected `69ed45d4daf6d6a43cb493f9d0da3f9ac67f6a60ce9c54d7347d65bbfcc907c4`, current `975365629d43c9c59d5fced390a0cf22c4fd035d544fe9bedbb6206dd40630b5`. Vì vậy không tuyên bố toàn bộ evidence cũ nguyên vẹn. Không tự phục hồi hay ghi đè audit này. Các author02 files khác trong danh sách hash vẫn khớp.

[Review audit, hash kết quả, preservation và kết luận đã chuẩn hóa](../../work/phase7/local-integration-discovery-codex-review01/review-audit.json). Đây là artifact mới của reviewer, không sửa raw results hoặc audit cũ.

## Bước tiếp theo

Không yêu cầu thêm vòng Gemini viết lại discovery hoặc giả lập để gỡ blocker môi trường. Trước hết cần xác định Docker đã được cài ở một đường dẫn khác hay chưa:

- Nếu người dùng biết vị trí, dùng absolute path `docker.exe` họ cung cấp để soạn lần kiểm tra hẹp mới, không sửa PATH hệ thống hoặc tự dò rộng. Không chạy lại runner cũ hoặc ghi đè kết quả01.
- Nếu chưa cài, chuẩn bị phương án bổ sung hạ tầng cụ thể để review và cấp quyền riêng; quyền STEP-00 không bao gồm cài đặt, WSL/backend, reboot hay bật dịch vụ. Chưa thực hiện các hành động đó trong lượt này.

Các lần thực thi mới phải có output mới, command/schema/stop gate rõ và giữ provenance của từng attempt. Không cần mở lại Packet09: EP-01/02/03 vẫn CLOSED đúng phạm vi offline. Canonical R08 vẫn NOT_VERIFIED_NOT_READY; real DB-backed journeys NOT RUN.
