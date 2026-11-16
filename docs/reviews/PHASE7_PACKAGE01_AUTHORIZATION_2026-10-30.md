# Phase7 — Chỉ thị mở Gói1 (30/10/2026)

**Người dùng đã cho phép mở Phase7 chỉ ở Gói1 khảo sát runtime cục bộ.** Codex hỏi rõ: “Bạn cho phép mở Phase7 chỉ với Gói1: khảo sát runtime cục bộ, không sửa app/baseline, không triển khai Gói2–5 hay production, đúng không?” Người dùng trả lời **ok** trong chat01a1871d-b0e4-73e3-8038-056f9c9b14d6.

Thực thi: 2026-10-30T15:03:45.382Z → 2026-10-30T15:05:37.399Z; trạng thái PACKAGE01_COMPLETED_WITH_FINDINGS. Đây là bước khảo sát, không phải Gate nghiệm thu Phase7. Gói2–5 và production chưa được cấp phép. Gate Phase6 vẫn đóng ở phạm vi prototype, các giới hạn và PENDING / NOT-LIVE-VALIDATED giữ nguyên.

Phạm vi: app dev cô lập, synthetic15432 đã verifyIsolation, tài khoản synthetic, một server/Chrome do task sở hữu, navigation đọc và login; ảnh/log mới, mô phỏng GET503 chỉ tại browser. Không tạo hội thoại/case, upload, gửi AI, đổi quyền, lưu user, reseed/reset DB, sửa app/baseline/runner, cài phần mềm hoặc commit.

Hồ sơ Gate/acceptance Phase6 được giữ nguyên hash theo phạm vi tài liệu mới của Gói1. Các cờ Phase7 chưa mở trong hồ sơ đó phản ánh thời điểm trước chỉ thị mới; **chỉ thị trong tài liệu này supersede riêng quyền bắt đầu Gói1**, không sửa lịch sử hoặc cho phép toàn bộ Phase7. Cần đọc kèm báo cáo Gói1 hiện hành.

Evidence nguồn ủy quyền: [authorization.json](evidence/phase7-package01-2026-10-30T15-03-45-382Z/authorization.json). Kế hoạch dùng: PHASE7_BATCH06_PLAN_DRAFT_REV01.md và PHASE7_BATCH06_PLAN_CODEX_REVIEW_02.md; câu tham chiếu cũ§3.4 không cấp quyền dùng R08 cho test mới.
