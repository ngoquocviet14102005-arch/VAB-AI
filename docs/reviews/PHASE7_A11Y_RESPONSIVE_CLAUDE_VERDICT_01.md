# Claude Verdict01 — A11y + Responsive Report01 (Gemini)

16/11/2026, Asia/Saigon. Reviewer: Claude. Đầu vào: [Report01](PHASE7_A11Y_RESPONSIVE_GEMINI_REPORT_01.md), diff working tree trên nhánh `phase-7` (checkpoint `4427846`), 14 file đã sửa + `a11y-phase7.test.tsx` mới. Reviewer tự chạy lại kiểm tra và e2e trên DB synthetic 127.0.0.1:15432 (PostgreSQL 18.6 + pgvector 0.8.7, AI giả); không dùng `.env.local`.

**Kết luận: CHẤP NHẬN CÓ SỬA. Phần lớn sửa đổi đúng và đã được kiểm chứng; có 1 hồi quy P1 (đã vá ở lượt review), 1 spec vỡ (đã vá), 1 điểm báo cáo chưa chính xác. Không có thay đổi vượt ranh giới cấm.**

## Đã kiểm chứng độc lập

- `tsc --noEmit` exit 0. `vitest run src/components`: 15 file / 108 test PASS (khớp báo cáo).
- eslint các file Gemini sửa/thêm: sạch (khớp báo cáo). **Toàn bộ `src`** có 1 error + 7 warning, nhưng ở file **không phải Gemini sửa** (`delegations-view.tsx`: `any` + 2 biến thừa; `document-policies-view.tsx`; `app-sidebar.tsx`; `login-scene.tsx`) — nợ lint từ đợt UI Phase 7 đã commit (`2741110`), xem finding R-05.
- e2e trên app khởi động mới (Profile B): `chat` 3/3, `phase4` 1/1, `interaction-audit` 5/5 (sau R-02), `visual`: xem R-03.
- Token màu mới tồn tại trong `globals.css` (`--input-line`, `--focus`, `--error*`, `--surface-soft`, `--muted`, `--line`, `--ink`). Bẫy focus/Esc/khóa cuộn ở hộp thoại tạo tình huống và trả focus: có trong mã, `interaction-audit` mobile (mở/đóng) qua.

## Findings

- **R-01 P1 — Hồi quy bàn phím ở trang Lịch sử (A11Y-P7-06). ĐÃ VÁ bởi reviewer.** Dòng hội thoại thành `role="button"` với `onKeyDown` Enter/Space; phím từ nút "Thao tác" và mục menu **nổi bọt** lên dòng nên Enter/Space trên nút menu **điều hướng sang hội thoại** thay vì mở menu (đã tái hiện bằng Playwright: URL đổi, `aria-expanded` không bật; chuột vẫn hoạt động). Sửa: `if (e.target !== e.currentTarget) return;` tại `src/components/history-workspace.tsx` (trong `onKeyDown`), thêm test hồi quy ở `history-workspace.test.tsx`. Test Gemini viết chỉ kiểm Enter trên dòng nên không bắt được. **Bài học cho lượt sau:** mỗi sửa tương tác phải có test phím trên phần tử con.
- **R-02 P2 — Spec vỡ bởi đổi nhãn (A11Y-P7-02). ĐÃ VÁ.** Nút đóng hộp thoại tạo tình huống đổi thành "Đóng hộp thoại tạo tình huống"; tên này chứa chuỗi con "tạo tình huống" nên `dialog.getByRole("button",{name:"Tạo tình huống"})` ở `interaction-audit.spec.ts` bị strict-mode. Nhãn mới tốt hơn; sửa spec dùng `exact: true`. Báo cáo ghi "giữ nguyên hợp đồng test" nhưng không chạy e2e (DB tắt) nên không phát hiện.
- **R-03 P2 — Ảnh gốc visual lệch, phần lớn do reviewer. ĐANG XỬ LÝ.** `visual` 6/7 lệch ảnh (22–21 000 px). Diff cho thấy ảnh gốc vẫn có biểu tượng tìm kiếm và khối tên góc phải trên: **ảnh gốc được tạo trước khi người dùng yêu cầu bỏ hai thành phần đó** (lỗi của reviewer, không phải Gemini). Phần nhỏ còn lại (vùng nút phản hồi ở câu trả lời có căn cứ, nút phản hồi 28×28) là hệ quả có chủ ý của sửa a11y. Test `cases` còn fail vì DB đã có tình huống từ `phase4`. Xử lý: đặt lại DB sạch, tạo lại ảnh gốc, kiểm chứng lặp lại. **ĐÃ XONG:** 6/7 ảnh được cập nhật (login, chat-empty, chat-grounded-answer, chat-mobile, knowledge, cases; `chat-conversational-answer` không đổi); chạy lại không cờ cập nhật trên server khởi động mới: **visual 7/7 PASS**. Ghi chú: test `visual · knowledge` chạy ngay sau khi khởi động server lạnh có thể thất bại ở bước đăng nhập (form gửi 400 vì điền trước khi trang nạp xong) — chập chờn của test, nên chạy test `login` trước để làm nóng.
- **R-04 P3 — Mô tả không chính xác ở Báo cáo (A11Y-P7-14).** Báo cáo nói top-bar `md:hidden`, sidebar `hidden md:block`. Thực tế breakpoint là `lg`: khối tài khoản ở top-bar nay `lg:hidden` (reviewer đã đổi), sidebar footer chỉ hiện ở `lg+`. Cây truy cập không gồm phần tử ẩn bằng CSS nên hai nút trùng tên không cùng tồn tại trong một viewport. **Đề xuất quyết định 2: Phương án 1 (giữ nguyên).**
- **R-05 P3 — Cấu trúc tương tác lồng nhau (A11Y-P7-06).** Dòng lịch sử `role="button"` chứa nút "Thao tác" bên trong là mẫu *nested-interactive* (axe cảnh báo). R-01 đã chặn lỗi chức năng; cấu trúc đúng là tách vùng tiêu đề thành link/nút riêng và để nút menu là anh em, không lồng. Hoãn cho lượt sau (cần thiết kế lại một phần).
- **R-06 P3 — Nợ lint toàn dự án.** 1 error, 7 warning ở file không thuộc Gemini (xem trên); `eslint . --max-warnings=0` đang đỏ. Cần một lượt dọn riêng.

## Chấp nhận / Giữ nguyên

A11Y-P7-01 (tương phản dark ở chi tiết tình huống), 02 (focus trap), 03 (modal tạo case từ chat), 04 (tên nút nền mờ "Đóng ngăn nguồn tham khảo" vs nút X "Đóng nguồn" — đã kiểm: spec dùng hộp thoại + `exact`), 05 (`aria-current="page"`), 07, 08, 09, 10, 11, 12 (reduced motion toàn cục: chấp nhận; lưu ý `!important` sẽ đóng băng spinner khi bật "Giảm chuyển động", đúng ý) — chấp nhận ở mức mã + test + e2e đã chạy; **chưa** đo tương phản bằng công cụ trên trình duyệt (Gemini cũng nêu giới hạn này).

## Quyết định người dùng (đề xuất của reviewer)

1. Ngăn "Lịch sử hội thoại" trên mobile trong chat không có nút mở: **Phương án B** (xóa mã thừa, dùng `/app/history`) hợp lý và ít rủi ro; Phương án A (thêm nút "Lịch sử" ở top-bar mobile) là cải thiện UX. **Người dùng chọn B (16/11/2026): đã thực hiện** — gỡ state `historyOpen`, ngăn trượt lịch sử và backdrop khỏi `chat-workspace.tsx` (cùng import `MessageSquare`, `Plus`, `X` không còn dùng); mobile dùng trang `/app/history`. Kiểm chứng sau gỡ: `tsc` 0, eslint 0, vitest component 15 file / 109 test, e2e visual 7/7, chat 3/3, interaction-audit 5/5, phase4 1/1.
2. Hai nút "Mở menu tài khoản": giữ nguyên (xem R-04).

## Bước tiếp theo

Reviewer hoàn tất R-03 (ảnh gốc), sau đó commit các thay đổi (Gemini + vá reviewer) lên `phase-7` nếu người dùng đồng ý. Gemini: không cần vòng sửa lại cho R-01/R-02; có thể nhận việc kế tiếp (kịch bản demo T259/T264 hoặc dọn lint R-06).
