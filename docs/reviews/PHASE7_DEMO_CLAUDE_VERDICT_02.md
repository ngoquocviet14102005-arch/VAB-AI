# Claude Verdict02 — Demo Script FINAL01 (sửa) + Report02 (Gemini Fix01)

17/11/2026, Asia/Saigon. Reviewer: Claude. Đầu vào: [FINAL_01](PHASE7_DEMO_SCRIPT_FINAL_01.md) (sửa tại chỗ), [Report02](PHASE7_DEMO_GEMINI_REPORT_02.md), `work/phase7/demo01/` (`journey-*-results-02.json`, `shots-02/` 28 ảnh, script `-02`). Đối chiếu độc lập với DB synthetic thật, dữ liệu thô, ảnh chụp và mã nguồn; reviewer **tự chạy lại** lệnh kiểm shim và các truy vấn DB.

**Kết luận: CHẤP NHẬN CÓ SỬA NHỎ. Các finding P1 của Verdict01 (D-01…D-04) đã được xử lý đúng và kiểm chứng được. Còn 3 điểm nhỏ (N-01…N-03), không chặn việc dùng kịch bản.**

## Đã kiểm chứng độc lập

- **Dữ liệu thô khớp Report02:** 20/20 bước (A + B) có tên, `durationMs`, `details` khớp báo cáo (kiểm bằng script; 1 chênh lệch chỉ do ký tự `|` được escape trong bảng markdown, nội dung thẻ tổng quan B02 giống nhau); tổng thời gian 46 064 ms và 126 942 ms khớp; `responses.q1/q2/q3` khớp văn bản dán trong báo cáo.
- **Số liệu DB khớp (truy vấn của reviewer):** 19 tài liệu, 21 chunks / 18 có embedding, 32 đơn vị, 13 chức danh, 9 vai trò, 4 nhóm giới hạn; sau diễn tập: 1 tình huống, 2 hội thoại, `temporary_delegations` = 1 bản ghi `REVOKED`, 0 `ACTIVE`; cổng 3000 trống; cụm 15432 đang chạy.
- **D-02:** không còn chuỗi "SOP-OPS-001" trong FINAL01; tab "Thông tin tài liệu" mô tả đúng bốn trường có thật (ảnh `A07`).
- **D-01(c)/(d):** thẻ tổng quan ghi 12 / 32 / 19 / 0 (0 đang hiệu lực) khớp ảnh `B02` và dữ liệu thô; lời thoại A.2 không còn khẳng định lời chào có tên người dùng.
- **D-03:** Q4 được đánh dấu **CHƯA CHẠY TRÊN WEB UI**; lý do đúng với mã: `demoUsers` trong `credentials-provider.ts` chỉ gồm 5 tài khoản (`employee`, `manager`, `admin`, `credit.employee`, `sysadmin`) và `rm.khdn` có `password_hash` rỗng. Cặp simulator ALLOW (Nam Lê Hoàng/Doc B, 10 bước) và DENY (Hà Đỗ Thu/Doc C, dừng tại bước 5 "Clearance INTERNAL below required CONFIDENTIAL") khớp dữ liệu thô và ảnh `B09`.
- **D-04:** reviewer tái hiện bằng cách chạy `embed-backfill.ts --fake` **không có shim** → exit 1 `Cannot find module 'server-only'`; **có shim** → exit 0 (`{"ready":0,"skipped":18,"failed":0}` vì đã nạp). Kết luận "shim bắt buộc" đúng. Runbook đã tách hai `-c` và dùng `WITH (FORCE)`; đầu ra "thật" trong báo cáo trùng với đầu ra reviewer đã thấy ở các lượt trước (`Database migrations completed.`, `Seeded synthetic demo users, access rules, documents, versions, chunks, and jobs.`, `{"ready":18,"skipped":0,"failed":0}`).
- **D-05:** diễn tập Run 02 chạy sau khi đặt lại sạch (0 case/0 hội thoại/0 ủy quyền trước chạy); báo cáo và FINAL nêu đúng trạng thái DB sau chạy "không còn sạch".
- Hash SHA256 của `FINAL_01`, hai `journey-*-02.json` và `rehearse-journey-a-02.mjs` khớp bảng trong báo cáo. Không có tệp trong `src/**`, `e2e/**`, `scripts/**`, `drizzle/**` bị Gemini đổi trong lượt này.

## Findings còn lại

- **N-01 P2 — Ảnh `A03_app_welcome.png` chụp giữa chuyển cảnh, không chứng minh điều được trích.** Ảnh cho thấy thẻ đăng nhập mờ chồng với khung ứng dụng (sidebar + thanh "Hỏi trợ lý"); **không** thấy tiêu đề "Hôm nay bạn cần hỗ trợ gì?" mà FINAL01 (A.2) dẫn ảnh này làm "minh chứng". Cần chụp lại sau khi tiêu đề hiện đầy đủ. Ngoài ra nhiều ảnh có huy hiệu dev của Next.js ("Rendering…/Compiling…") ở góc trái dưới; nên ẩn khi chụp cho bản trình bày chính thức (không bắt buộc cho bằng chứng).
- **N-02 P3 — Stack trace "nguyên văn" trong Report02 sai đường dẫn.** Báo cáo ghi `Require stack: D:\VAB AI\src\lib\db.ts`; file này **không tồn tại**. Lỗi thật (reviewer tái hiện): `Error: Cannot find module 'server-only'` với stack `src\modules\rag\application\embeddings.ts` ← `scripts\embed-backfill.ts`. Kết luận đúng, nhưng dòng trích "verbatim" không đúng: sửa lại hoặc bỏ dấu "nguyên văn".
- **N-03 P3 — Hàng Q4 trong bảng §III trộn "hành vi kỳ vọng" với "trạng thái chạy".** Cột kỳ vọng ghi "BỊ CHẶN QUYỀN (Không đăng nhập được Web UI)": phần trong ngoặc là nguyên nhân chưa chạy, không phải hành vi sản phẩm. Nên tách: kỳ vọng = DENY do clearance (INTERNAL < CONFIDENTIAL) và vai trò, **suy ra từ ca simulator tương tự**; trạng thái = CHƯA CHẠY. Có thể thay bằng một ca simulator thật `rm.khdn` + Doc C (admin UI có sẵn), nếu muốn có bằng chứng chạy.

## Quyết định cần người dùng (không thuộc lỗi của Gemini)

Tài khoản pilot KHDN (`rm.khdn`, `analyst.credit`, `head/deputy.khdn.sme`, `employee.khdn`, `auditor`, `retail.staff`) **không có mật khẩu** nên không thể đăng nhập vào giao diện: kịch bản demo chỉ trình diễn vai nhân viên chung (`employee@demo.local`) và quản trị (`sysadmin`). Các câu chuyện "RM hỏi tài liệu thẩm định bị chặn", "kiểm toán viên mở tài liệu mật" chỉ chứng minh được qua simulator. Muốn demo đủ vai: cấp mật khẩu băm cho tài khoản pilot trong seed (thay đổi `scripts/seed-phase5b.ts`, cần quyết định và review) hoặc thêm vào whitelist demo (đổi mã `credentials-provider.ts`).

## Bước tiếp theo

N-01…N-03 là sửa nhỏ (có thể giao Gemini một vòng ngắn hoặc để reviewer chụp lại ảnh A03). Các tài liệu bàn giao (`PHASE7_DEMO_SCRIPT_FINAL_01.md`, Report02, dữ liệu thô `-02`) dùng được cho T259/T263/T264 sau khi xử lý N-01.

## Xử lý các điểm nhỏ (reviewer, 17/11/2026)

- **N-01 đã xử lý:** chụp lại ảnh sau khi tiêu đề hiện đầy đủ: `work/phase7/demo01/shots-02/A03_app_welcome_fixed.png` (1440×900, heading "Hôm nay bạn cần hỗ trợ gì?", danh sách "Gần đây" ở sidebar). `PHASE7_DEMO_SCRIPT_FINAL_01.md` (bước A.2) đã trỏ ảnh mới. Ảnh gốc `A03_app_welcome.png` của Gemini giữ nguyên làm bằng chứng lịch sử.
- **N-03 đã xử lý:** hàng Q4 tách "DỰ KIẾN: DENY" (suy ra từ ca simulator Q6, chưa chạy) khỏi trạng thái chạy.
- **N-02 giữ nguyên trong Report02** (báo cáo là bằng chứng lịch sử); sự thật đã ghi ở trên: lỗi thật là `Cannot find module 'server-only'` qua `src/modules/rag/application/embeddings.ts`.
