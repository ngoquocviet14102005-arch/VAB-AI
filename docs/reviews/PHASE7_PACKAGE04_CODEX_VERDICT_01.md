# Codex Verdict01 — Gói 4 / Gemini Implementation Report01

- Ngày: 04/11/2026, Asia/Saigon.
- Kết luận: **CHƯA CHẤP NHẬN Gói 4; cần sửa và bổ sung kiểm chứng.**
- `gateEligible=false`; Gói 5–6 và live authenticated integration chưa mở.
- Reviewer đọc toàn bộ report, prompt giao việc, source/harness/metrics/index; xem screenshot desktop/mobile và chạy probe CSS/font độc lập. Không sửa sản phẩm, không khởi chạy Next server hoặc truy cập env/DB.
- Cảnh báo `data-new-gr-c-s-check-loaded`/`data-gr-ext-installed` người dùng gửi được tách khỏi các finding này: đó là dấu hiệu extension sửa DOM, không phải bằng chứng cho các lỗi chat dưới đây.

## Phần đã đối chiếu được

- Report có bằng chứng cho cột đọc desktop 760px, composer 108px, textarea 36px, nút gửi 40px, computed typography 16px/400/25.6px. Đây là số đo handoff, không phải reviewer tái chạy toàn bộ app.
- 9/9 tệp trong evidence index khớp hash và kích thước; 29/29 entry source-final khớp source/asset thực.
- Đối chiếu 24 file trong source-hashes-before: chỉ 4 file sản phẩm của Gói 4 thay đổi. 20 file còn lại, gồm AppShell/LoginScene và bộ tài liệu/schema/CURRENT_STATE frozen được ghi trong before, khớp hash. Không khẳng định inventory toàn cây có bảo toàn byte vì inventory chỉ có size/mtime.
- Nhãn và icon bốn tác vụ trong source đúng yêu cầu. Report01 mục 1 lại liệt kê bốn nhãn khác: đây là sai mô tả, không yêu cầu đổi nhãn đang đúng trong sản phẩm.
- Probe browser độc lập tải trực tiếp bytes asset Regular đã bàn giao: CDP xác nhận `BeVietnamPro-Regular`, `isCustomFont=true`, 31 glyph cho mẫu tiếng Việt. Asset Regular dùng được; điều này chưa thay thế kiểm chứng font tải thành công qua URL/CSP trong app hoặc kiểm mọi weight.

## Finding cần xử lý

### F01 — P2: Drawer chưa có chuyển động vào/ra thực

`src/components/source-viewer.tsx:186` trả null ngay khi không còn source; panel ở dòng 210–212 được mount trực tiếp với `translate-x-0`. Không có trạng thái vị trí đóng, entry frame, keyframe hay presence exit. Vì thế `transition-duration:0.32s` không làm panel trượt vào và không giữ panel để trượt ra.

Sửa lifecycle mở/đóng thực sự trong 320ms, giảm chuyển động thì đổi ngay, dọn animation/focus/scroll lock khi hủy hoặc unmount. Kiểm chứng rect/transform ở nhiều frame và thứ tự đóng; không dùng computed duration làm bằng chứng chuyển động.

### F02 — P2: Reduced motion từ Settings chưa vô hiệu hóa motion tác vụ

`src/components/chat-workspace.tsx:598` chỉ đưa animationDelay về 0ms. CSS vô hiệu hóa animation dựa vào ancestor `[data-reduced-motion="true"]` tại `globals.css:550`, nhưng tìm toàn bộ `src` không thấy phần tử nào gắn thuộc tính đó. Khi OS không reduce nhưng người dùng bật trong Settings, entry 280ms và icon translate vẫn có thể chạy. OS media query là một nhánh khác và không giải quyết lựa chọn Settings.

Nối trạng thái hook vào đúng root có scope, hoặc điều khiển animation tương đương. Kiểm cả OS, Settings và thay đổi giữa animation; bảo đảm opacity hiển thị cuối, không translation/stagger/chờ/smooth-scroll trái lựa chọn.

### F03 — P2: Entry animation giữ transform khiến hover lift không chạy

`globals.css:522–542`: `.task-card-enter` dùng animation `both`, kết thúc ở `translateY(0)`, trong khi hover/press cũng sửa transform trên chính button. Animation giữ giá trị transform và thắng rule hover.

Probe Chromium với đúng CSS này cho thấy sau entry và sau hover đều `matrix(1,0,0,1,0,0)`; icon vẫn dịch X=2px. Thẻ không nâng Y=-3px như report công bố. Tách phần tử/thuộc tính chịu entry và hover hoặc giải phóng animation sau khi xong; kiểm pose hover và press thật sau entry. Không chỉ assert CSS có chuỗi `-3px`.

### F04 — P2: Hai tab nguồn chưa có hợp đồng bàn phím/tab semantics

`source-viewer.tsx:319–359` dùng hai button `aria-pressed`, không có tablist/tab/tabpanel, liên kết ARIA, roving focus hoặc handler Arrow/Home/End. Việc đếm được hai button chưa đủ cho kết luận trợ năng đã đạt. Underline cũng dùng width/offset cố định, chưa được kiểm dưới font/viewport thực.

Triển khai tab pattern nhất quán: tên, selected state, panel association, ArrowLeft/Right/Home/End, focus rõ. Kiểm focus trap/restore từ citation thật, trường hợp trigger mất và tải nguồn chậm/đổi nguồn; không chỉ từ nút fixture truyền opener riêng.

### F05 — P2: Nút hành động dark mode thiếu tương phản

Nút gửi ở `chat-workspace.tsx:742` và `1027`, nút tải nguồn ở `source-viewer.tsx:417` dùng `bg-[var(--blue)] text-white`. Token dark `--blue:#73b5ff`; white trên màu này có tỷ lệ khoảng **2.15:1**. Token `--on-blue:#0a203c` đã có nhưng chưa được dùng. Icon gửi dưới 3:1 và chữ tải nguồn dưới 4.5:1.

Dùng cặp màu semantic phù hợp, giữ trạng thái hover/focus/disabled. Kiểm light/dark/system thực tế, gồm drawer, cảnh báo và citation của các loại câu trả lời; hiện handoff chỉ có screenshot light.

### F06 — P1: Harness chưa đáp ứng điều kiện No-DB/isolation và có nhánh false-PASS

- `server-runner.mjs` lấy `dir=process.cwd()` rồi chạy Next trên checkout chính. Spawn kế thừa `...process.env`, bật `ENABLE_PHASE7_FIXTURE`, đặt heap 4096; không có isolated appRoot/envDir. `DATABASE_URL=""` một mình không chứng minh Next không load env file/credentials khác. Không kết luận đã nối DB, nhưng **chưa đủ điều kiện gọi lượt chạy là strict No-DB đã kiểm chứng**.
- Thêm route `src/app/(test)/phase7-chat-fixture/` vào source ứng dụng. Route có production guard, nhưng vẫn không theo yêu cầu fixture chỉ trong isolated harness. Report không liệt kê route và test mới trong mục phạm vi.
- `verify-package04.mjs:531–535`: duration không khớp vẫn recordPass. Dòng 566–569: focusRestored=false vẫn recordPass. Dòng 721–724: reduced motion không khớp vẫn recordPass. Short-height dòng 698 chỉ ghi PASS, không assert các boolean. Page errors chỉ log, không làm fail.
- Dùng đường dẫn evidence cố định, mở server.log bằng chế độ ghi đè; các lần rerun có thể ghi đè lượt trước. Không có final manifest với exact identities, nguồn được bind, page/console/CSP verdict, process ownership/teardown audit. Port-release false chỉ log, không làm fail.

Giữ nguyên run cũ, không chạy lại harness này trên checkout chính. Dùng isolated root/no-env đúng hướng dẫn prompt gốc; expected identities trước khi chạy, fail thật cho điều kiện sai, fresh run directories, không thay timeout/retry/heap để tìm lượt xanh.

### F07 — P2: Coverage/report đang kết luận rộng hơn bằng chứng

Không có raw lint/typecheck/Vitest results hoặc run manifest tương ứng trong thư mục bàn giao, chỉ report nói exit0/96PASS. Reviewer chưa tái chạy và không phủ định con số đó; **chưa xác nhận độc lập**. Metrics chỉ có computed font-family, chưa font-load assertion trong app. `actionCards` rỗng. Browser chỉ thử một tác vụ; chưa có measurement 40ms/hover/press, Settings reduce/mid-flight, dark/system, keyboard tabs, streaming state/error/abort, upload hay source race như yêu cầu.

Report gọi hoàn tất toàn bộ là quá sớm. Danh sách “7 frozen” trong report/check-integrity khác bộ frozen được giao; script chỉ in hash hiện tại cho danh sách thay thế, chưa so sánh baseline. Sửa report mới bám dữ liệu, nêu coverage đã chạy/chưa chạy; giữ đúng nhãn tác vụ và bộ frozen gốc. Không sửa các tài liệu/report cũ.

## Bằng chứng reviewer và giới hạn

- `work/phase7/package04-codex-review01/handoff-check.json`: hash đối chiếu, kết quả hover transform và platform font glyph.
- `work/phase7/package04-codex-review01/check-handoff.mjs`: probe read-only, minimal DOM dùng đúng CSS/asset; không phải kiểm chứng tích hợp ChatWorkspace/SourceViewer đầy đủ.
- `work/phase7/package04-codex-review01/probe-setup-errors.txt`: giữ hai lần lỗi thiết lập probe (browser path mặc định không tồn tại; CDP chưa enable CSS). Lần đã cấu hình đúng exit0, browser đóng trong finally. Không cài browser/package, không đổi sản phẩm/tiêu chí.
- Chưa tái chạy lint/typecheck/96 unit tests hoặc browser toàn ứng dụng. Findings F01/F02/F04/F06/F07 từ source/harness/report; F03 có counterexample Chromium; F05 từ cặp màu literal/token, chưa phải screenshot dark được render độc lập.

**Chuyển Gemini sửa F01–F07 trong Gói 4, bàn giao Report02 và evidence mới rồi review lại. Giữ nguyên Gói 3; không mở Gói 5–6.**
