# Phase7 — Hồ sơ kiểm chứng riêng, SPEC DRAFT01

**Chỉ đặc tả; chưa xây/chạy profile, chưa thêm tests.** Survey Gói1 dùng thư viện Playwright để quan sát, gateEligible=false; không chạy R08 main. Phải review đặc tả và cho phép gói triển khai trước khi có code profile.

## Tách khỏi Phase6

- Giữ nguyên runner R08, e2e-ownership-r08.mjs, EXPECTED_34_IDENTITIES và evidence cũ. Không nới count/identity checks để nhận test mới.
- Phase7 dùng testDir/testMatch/config/manifest và output riêng; không sửa/ghi đè8 spec canonical hoặc baseline cũ chỉ để phục vụ survey. Sau các thay đổi UI được duyệt, hồi quy Phase6 là lượt riêng với nguồn/version và kết quả mới, không gán lại hash evidence cũ.
- Manifest Phase7 định danh theo test+viewport+role; từ chối missing/extra/duplicate, skipped/flaky/unexpected hoặc results missing/unparseable. Ví dụ dự kiến: p7-history-api503@390, p7-admin-user-dialog@1440, p7-skip-link@1024. Đây là ví dụ thiết kế, chưa phải tests đã tồn tại hoặc PASS.

## Bảo vệ dữ liệu / vòng đời

- Collision check output trước mọi truy cậpDB; verifyIsolation bắt buộc cho synthetic127.0.0.1:15432/vab_phase6_test; không đọc.env,5432/cloud. Không init/reset/reseed.
- Mỗi run token khác nhau; DATABASE_URL gắn application_name tới cả server và test-side DB clients. Module provenance đã review được dùng như library, không sửa. Guard trigger/schema phải đạt; không tự cài/repair DDL thiếu trong survey.
- Baseline full-row digests/count/ID, storage byte hashes, audit ID+row preservation và process inventory trước/sau. audit chỉ append do các thao tác thực tế; không xóa để ép count. Các UPDATE vào baseline không được provenance INSERT theo dõi, nên phải tránh hoặc thiết kế riêng và được duyệt.
- Cleanup chỉ sau writers được xác nhận gone và chỉ ID/provenance token của run; giữ shared/peer data. Không suy ownership từ tên E2E/SYNTHETIC. Storage pending journal được giữ nếu unlink thất bại; retry đúng root, chống junction; leftovers làm run FAIL.
- Spawn/ready/Playwright/navigation/overall run có deadline riêng; attach child/stream/error listeners sớm; không tin killed flag. Teardown đọc exit thật, exact identity +tree helpers đã review; IPC/async/teardown errors làm run FAIL. Nếu không chắc writer đã gone, bỏ cleanup và giữ journal, không báo PASS. Không signal tiến trình ngoài ownership.
- Browser là process sở hữu riêng, có handle và xác minh creation identity. Chặn network ngoài local và mutation ngoài manifest; login được phép ghi audit; test tạo dữ liệu chỉ khi có phạm vi/provenance rõ.
- Lưu log có scrub, manifest code/build hashes, expected identities, teardown, cleanup và results bằng write-once. Next-generated file thay đổi phải lưu bản trước/during/sau và khôi phục đúng bytes khi task chỉ khảo sát; không sửa tay nội dung để đoán phiên bản cũ.

## Kết luận kết quả

- Survey/development subset luôn gateEligible=false. Chỉ có gateEligible cho manifest Phase7 đã được người dùng chốt và review, không dùng tiêu chí hoặc số34/34 của Phase6 để suy ra.
- Không tăng retry/timeout/assertion/skip để che lỗi. Nếu infrastructure crash, ghi FAIL và bằng chứng; chạy lại chỉ theo giả thuyết hoặc thay đổi điều kiện rõ, giữ nguyên lượt lỗi.
- Hồi quy UI theo thay đổi, có baseline ảnh xem từng diff. Giữ toàn bộ1280 hiện có; bổ sung1440/1024/390 có mục tiêu, chỉ cập nhật ảnh cũ khi có thay đổi chủ đích được duyệt. Không cài axe/dependency mới mặc nhiên.
- Không mock fake-provider trong production; profile dev synthetic và production/live integration là hai phạm vi khác nhau, guard production giữ nguyên.

## Review trước khi triển khai

Probe profile tương lai phải phá các nhánh collision-beforeDB, result missing/invalid, testPASS+teardownFAIL, startup exit0/nonzero/timeout, IPC errors, browser noexit, provenance peer/savepoint/shared storage, late writer, pending unlink retry, baseline mutation và journal leftovers. Reuse library không chứng minh tự động wrapper/profile mới an toàn; không gọi profile mới là ACCEPTED chỉ vì helper R08 đã được review.
