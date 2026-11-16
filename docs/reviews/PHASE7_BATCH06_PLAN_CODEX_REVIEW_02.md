# Phase7 · Đợt06 — Codex review02 (DRAFT REV01)

Ngày30/10/2026. **Kết luận: ACCEPTED cho bản kế hoạch chuẩn bị Gói1, kèm1 lỗi biên tập P3 không chặn. Không còn finding P0–P2 chặn kế hoạch.** Review này không cho phép mở Phase7 hay chạy runtime; vẫn cần chỉ thị trực tiếp của người dùng cho Gói1. Không cấp phép Gói2–5.

## Hai finding đã xử lý

- **P7-PLAN-01: CLOSED/FIXED IN PLAN**. REV01 nhận diện skip-link hiện có, bỏ đề xuất thêm trùng, chuyển sang kiểm Tab/Enter/focus ở1440/1024/390. Đối chiếu source hash không đổi so review01.
- **P7-PLAN-02: CLOSED/FIXED IN PLAN**. §3.5 mô tả manifest/config Phase7 riêng, ownership/provenance+cleanup, lifecycle bounded, lỗi async/teardown ảnh hưởng PASS và nhãn kết quả riêng. R08/manifest34 định danh giữ nguyên; Gói4 nêu rõ không chạy test mới qua R08. Gói1 chỉ đặc tả, chưa xây runner/profile mới.

Các sửa baseline4desktop+1mobile+2crops, đánh giá semantics/native HTML thay vì đếm ARIA, và ràng buộc đọc Gate§12/open items trước khi chốt inventory đều đã có. Mặc định giữ baseline1280 hiện có, không cài dependency mới, không đổi copy/assertion ở Gói1, demo synthetic dev và giữ dependency T257/T258 cho phép khảo sát trước nhưng không hoàn tất task sai thứ tự là phù hợp.

## Một lưu ý không chặn

**P7-REV01-N01 — P3**, [REV01:97](D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV01.md:97): §3.4 vẫn có câu dùng runnerR08 và DBsynthetic cho các kiểm tra đề xuất. Cần đọc câu này theo §3.5/Gói4: test Phase7 mới dùng hồ sơ riêng; R08 chỉ dùng cho bộ hồi quy34 định danh cũ. Đề nghị sửa câu khi cập nhật tài liệu tiếp theo; không cần thêm vòng review chỉ cho câu này. Không có quyền nới manifest R08 hoặc chạy test mới dựa vào câu cũ.

## Gói1 đủ rõ để xin phép thực hiện

- Local dev app cô lập; DBsynthetic127.0.0.1:15432 sau verifyIsolation; tài khoản synthetic; một server, deadline có giới hạn, helper owned teardown đã review.
- Điều hướng đọc trước; login có thể ghi audit. Output mới, ảnh/log khảo sát không đưa vào baseline; không sửa app/copy/assertion/seed/schema; không production/cloud/live scanner/provider; không tự cài tool.
- Đọc Gate§12/open items và source cần thiết; inventory ghi source-only/reproduced/not-reproduced/not-applicable, không biến thiếu coverage thành lỗi.
- Giả lập lỗi ở lớp browser/tạo dữ liệu demo chỉ trong phạm vi được duyệt, có provenance+cleanup nếu có business writes; không dừng DB/services người dùng. Không chạy lại bộ34 test để gom PASS.
- Bàn giao inventory theo viewport, glossary dự thảo và đặc tả profile kiểm chứngPhase7; chưa thực hiện các gói sửaUI2–5.

Chỉ cần người dùng xác nhận một phạm vi: **cho phép bắt đầu Phase7 · Gói1 khảo sát runtime local theo giới hạn trên**. Các lựa chọn kỹ thuật routine dùng mặc địnhREV01, không hỏi lại9 mục. Xác nhận này không mặc nhiên cho phép sửaUI, production hoặc Gói2–5.

## Hash và bảo toàn

- Full SHA256 bản gốc: ad95f92a5442b0a91efb33f1867c35bfc5150be021b79985b454cf4427ac91ae, khớp review01, không thay đổi.
- REV01 body hash theo footer: 98c687fff49de3a5df05b24b3cc46889a3ec4bc3564bc4b0dc35a11a2ac50a89, đã kiểm khớp.
- REV01 full-file SHA256: c2394e0c7fe40bd28956b9022abd1fdafeb4e70fafe533902c9c81d5bec878fc (gồm footer, nên khác body hash).
- Mười file Gate/backlog/current-state/frozen khớp hash từ review01; 12 source/config files và7 PNG baseline được đối chiếu không đổi. Phase6Gate vẫn CLOSED ở phạm vi prototype; phase7_authorized=false, phase7_started=false; production/staging vẫn PENDING / NOT-LIVE-VALIDATED.
- Reviewer không sửa REV01/source/Gate, không chạy server/browser/DB/build/test. Chỉ tạo review và evidence mới.

Evidence: [independent-inspection.json](evidence/phase7-batch06-plan-review-02/independent-inspection.json), [submitted REV01](evidence/phase7-batch06-plan-review-02/submitted-plan-rev01.md). SHA256SUMS.txt bao phủ regular files trong evidence, loại chính manifest khỏi tự hash.
