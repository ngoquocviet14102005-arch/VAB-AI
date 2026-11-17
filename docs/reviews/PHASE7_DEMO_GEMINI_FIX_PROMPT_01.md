# Prompt Gemini — Fix01: sửa kịch bản demo và báo cáo theo Claude Verdict01

Tiếp tục tại `D:\VAB AI`, nhánh **`phase-7`**. Đọc `AGENTS.md`, [PHASE7_DEMO_CLAUDE_VERDICT_01.md](PHASE7_DEMO_CLAUDE_VERDICT_01.md) (nguồn có hiệu lực), `docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md`, `docs/reviews/PHASE7_DEMO_GEMINI_REPORT_01.md`, và dữ liệu thô `work/phase7/demo01/journey-a-results.json`, `journey-b-results.json`, `shots/`.

**Quy tắc nền (vi phạm lần trước):** *mọi chi tiết nêu trong kịch bản/báo cáo phải trích được tới một dòng dữ liệu thô, một kết quả truy vấn DB hoặc một ảnh chụp có thật.* Không mô tả "đã thấy" thứ chưa quan sát. Không viết SQL "đã chạy" khác với câu lệnh thật trong script. Chỗ không có bằng chứng: ghi `CHƯA CHẠY` hoặc xóa.

## Việc cần làm

1. **Tạo mới (không sửa đè) `docs/reviews/PHASE7_DEMO_GEMINI_REPORT_02.md`** thay Report01. Mọi bảng phải sinh từ `journey-a-results.json`/`journey-b-results.json` (tên bước, `durationMs`, `details` đúng nguyên văn) và từ truy vấn DB **chạy lại thật** (đưa câu lệnh đúng như script, bảng đúng: `org_units`, `positions`, `functional_roles`, `restricted_groups`, `users`, `documents`, `document_chunks`). Sửa D-01 (a)–(i). Bỏ mục "Task 235"/`manage_task`. Nêu rõ trạng thái cổng 3000 và DB khi bàn giao.
2. **Sửa `PHASE7_DEMO_SCRIPT_FINAL_01.md` tại chỗ** (giữ tên file):
   - **D-02:** bỏ mọi "SOP-OPS-001"; gọi tài liệu bằng tiêu đề thật `Customer identity verification SOP` (phiên bản v2). Lời thoại tab "Thông tin tài liệu" chỉ nói các trường có thật trên màn hình: Phiên bản, Ngày hiệu lực, Phòng ban, Phân loại và nút "Tải đúng phiên bản nguồn" (xem ảnh `A07`).
   - **D-03:** Q4 phải **chạy thật** (rm.khdn, câu hỏi về Doc C; cần đăng nhập `rm.khdn@demo.local`: kiểm tra tài khoản này có `password_hash` — nếu không, hoặc dùng `ENABLE_DEMO_AUTH=true`, hoặc đánh dấu Q4 là `CHƯA CHẠY` kèm lý do) và dán văn bản thật; bỏ câu khẳng định "tiêu đề chào mừng hiển thị tên người dùng" (A.2); bước B1–B3 của Q5 chỉ ghi những gì ảnh `B08` thật sự hiển thị.
   - **D-06:** dùng tên đúng như màn hình (`firstName lastName`: "Hùng Nguyễn Văn", "Mai Trần Thị", "Nam Lê Hoàng", "Hà Đỗ Thu", "Toán Vũ Kiểm", "Lẻ Bùi Khách", "Tuấn Phạm Minh", "Admin Hệ Thống").
   - **D-07:** thêm mục chuẩn bị trình diễn: làm nóng `/login` trước khi gửi form; khởi động lại app khi bị đá về `/login` (giới hạn 8 lần/server); cổng 3000 chỉ một server.
3. **Runbook đặt lại (D-04): viết lại và CHẠY THẬT từng lệnh trên DB tạm trước.** Quy trình: tạo DB tạm `vab_demo_scratch` (cùng cụm 15432, **không đụng `vab_integration_synthetic` cho tới bước cuối**), chạy cả 6 bước trên đó, ghi **đầu ra thật** (nguyên văn) và thời gian đo thật, kiểm tra mỗi lệnh với và không có `--import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx` để biết cái nào bắt buộc, rồi xóa DB tạm. Sửa lỗi bước 1 (hai `-c` riêng, `WITH (FORCE)`), thay "dấu hiệu thành công" bằng đầu ra thật.
4. **Diễn tập lại trên DB sạch (D-05):** sau khi runbook đã được kiểm chứng trên DB tạm, dùng đúng runbook đó đặt lại `vab_integration_synthetic` (DB synthetic, dữ liệu 100% tổng hợp), khởi động app như trong prompt trước (AI giả, embedding giả, không nạp `.env.local`; A: `ENABLE_DEMO_AUTH=false`; B: `true`), chạy lại hai hành trình bằng các script hiện có (có thể sửa script trong `work/phase7/demo01/` để ghi thêm các chi tiết cần cho kịch bản, ví dụ chuỗi hiển thị thật của từng màn hình) và ghi kết quả thô **mới** sang `journey-a-results-02.json`, `journey-b-results-02.json` + ảnh mới `shots-02/`. Không ghi đè dữ liệu thô/ảnh cũ. Kịch bản FINAL phải trỏ tới ảnh `shots-02`.
5. **Chỉ báo cáo trạng thái DB sau diễn tập** (số tình huống, hội thoại, ủy quyền đang hiệu lực) và nói rõ DB không còn "sạch" sau khi chạy.

## Ranh giới cứng

- Giữ nguyên các ranh giới ở prompt demo trước: không sửa `src/**`, `e2e/**` (kể cả ảnh visual), `scripts/**`, `drizzle/**`, cấu hình AI, `.env*`, `.gitignore`; không commit/đổi nhánh/`git reset|clean|stash`; không đọc `.env.local`; không gọi API AI thật; không đụng DB 5432 (`D:\PostgreSQL`) hay Supabase; không cài dependency; không tạo script mới trong `scripts/`.
- Chỉ được ghi: `docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md` (sửa tại chỗ), `docs/reviews/PHASE7_DEMO_GEMINI_REPORT_02.md` (mới), `work/phase7/demo01/**` (thêm file `-02`, `shots-02/`). Không sửa `PHASE7_DEMO_GEMINI_REPORT_01.md`, `PHASE7_DEMO_CLAUDE_VERDICT_01.md`.
- Cụm PostgreSQL synthetic ở `127.0.0.1:15432` (`D:\VAB AI-infra`) hiện đang chạy. **Nếu tắt: dừng và báo.** Không tự cài/khởi động dịch vụ DB. DSN: `postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/<tên DB>`.
- Cổng 3000: kiểm tra trống trước khi khởi động; chỉ dừng tiến trình do chính bạn khởi động.

## Bàn giao

Báo cáo 02 ghi: (1) bảng đối chiếu từng finding D-01…D-07 → đã sửa thế nào + bằng chứng, (2) kết quả chạy runbook trên DB tạm (lệnh, đầu ra thật, thời gian đo), (3) kết quả diễn tập lại (dữ liệu thô 02), (4) file đã ghi + SHA256, (5) lệnh đã chạy và mã thoát, (6) giới hạn. Rồi dừng và bàn giao **Claude** review.
