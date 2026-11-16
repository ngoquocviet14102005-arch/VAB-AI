# Codex Verdict01 — Gói 6 lượt 1 / Gemini Report01

10/11/2026, Asia/Saigon. Workspace `D:\VAB AI`.

**CHƯA PASS Gói 6 lượt 1.** Ghi nhận source sản phẩm được bảo toàn, có75ảnh/75records geometry và các probe hồi quy đã có. Còn bốn finding P2 về fixture, coverage, tiêu chí PASS và demo. Không có bằng chứng trong lượt này để mở lại finding sản phẩm của Gói 5/Visual Fix07/F06; các checkpoint đó giữ CLOSED.

Reviewer đọc runner/report/demo, xem ảnh actual, đối chiếu source/evidence và chạy các counterexample có phạm vi nhỏ trong thư mục mới. Không sửa sản phẩm, chạy server/DB, nạp env/credentials hoặc rerun toàn bộ75ảnh. Đây là review tính đúng đắn của hồ sơ QA, không phải redesign.

## P6-01 — P2 / OPEN: Fixture và ảnh chưa thể hiện các trạng thái được đặt tên

Vị trí runner `work/phase7/package06-gemini-verification01/full-verification-runner.mjs:81`, `:100`, `:104`, `:127`, `:216`, `:229`, `:759`, `:822`.

- `ChatWorkspace` thực chỉ nhận firstName/showWelcome, không nhận initialMessages/user. Fixture truyền initialMessages cho chat-thread nên messages vẫn rỗng; không có thread/citation. Reviewer xem ảnh chat-thread desktop: vẫn là welcome.4/8cặp PNG thread/welcome cùng viewport/theme còn **giống hệt bytes**. Focused replay cũng ghi `.chat-thread` count0 và welcomePresent=true.
- SourceViewer được thay bằng `() => null`, mặc dù report tuyên bố có coverage SourceViewer. Knowledge truyền `{}` thiếu props bắt buộc, không mở filters; Case fixture dùng IN_PROGRESS thay vì status hiện có INVESTIGATING và thiếu các field mà UI thực hiển thị. History truyền snippet thay vì preview. Harness JS transpile-only bỏ qua các lỗi hợp đồng props này; `tsc` dự án không kiểm các fixture `.mjs`.
- Fetch là catch-all `ok:true,json:{}` thay vì allowlist synthetic endpoint/payload. Không thể dùng nó làm chứng cứ các luồng tài liệu/citation/query trả dữ liệu đúng.
- Ảnh welcome được chụp ngay sau setContent, khi task-card stagger chưa hoàn tất; ảnh actual desktop/mobile được xem mới hiện card đầu, các card sau chưa hiện. Đây là capture timing của harness, không phải bằng chứng sản phẩm mất capability.
- Browser chặn mọi request nhưng không phục vụ font self-hosted. Focused browser witness ghi `fontLoaded:false` cho Be Vietnam Pro. Theme hook bị hardcode light, motion preference/motion implementation được stub, rồi snapshot HTML không hydrate vào Chromium; không chứng minh theme controls, motion hoặc thao tác browser thực.

Cần fixtures đúng contract/source thực, tạo thread hoàn tất qua synthetic API/searchParams/events mà component hỗ trợ; load SourceViewer thật. Chờ state-ready, fonts và animation settle bằng điều kiện rõ ràng trước chụp. Có thể dùng snapshot DOM thật cho geometry nhưng phải tách khỏi interaction tests; không nhận props giả hoặc no-op component làm bằng chứng bề mặt thật.

## P6-02 — P2 / OPEN: Coverage mapping chưa khớp inventory và phạm vi đã giao

Inventory gốc ghi rõ **16nhóm trang +shell dùng chung**: có settings, audit và shell/skip-link. Report01 đổi thành15route views +Documents/SourceViewer drawers rồi tuyên bố bao phủ100%, không phải mapping đúng của inventory gốc.

Raw thực có15screen keys:6risk screens ×4viewport ×2theme=48records,9screen keys còn lại ×3viewport ×light=27records; tổng75 là hợp lý cho **ma trận chọn lọc này**, không phải15×4×2=120. Không yêu cầu tự tăng lên120; cần công bố chính xác identities và lý do chọn các theme/state.

Khoảng trống cần xử lý hoặc ghi NOT RUN thay vì PASS:

- Settings/account surfaces chưa được mở; settings/audit của inventory cũ chưa được mapping trung thực.
- Toàn bộ75measurements có **dialogFound=false**. Documents intake/detail chỉ được nhắc qua JSDOM probe kế thừa, chưa có browser fit của trạng thái mở trong full shell; SourceViewer không được render trong runner này.
- Chưa có state matrix cho loading/empty/error/unavailable quan trọng; không có evidence mới cho flow filters/open drawers/create delegation/account interactions như report/demo mô tả.
- Các ca motion/reduced-motion và accessible names/focus cần mapping rõ phần kế thừa từ verdict cũ, phần mới chạy và phần chưa kiểm. Snapshot HTML tĩnh không tự kiểm focus trap.

Cần coverage manifest theo route/surface/state/viewport/theme/method, đối chiếu inventory gốc mà không ép số17. Bổ sung các bề mặt được prompt giao còn thiếu bằng test tập trung, không tạo mọi tổ hợp vô nghĩa. Evidence cũ có thể được kế thừa nếu bind cùng source và ghi rõ, không gắn thành kết quả browser mới.

## P6-03 — P2 / OPEN: Runner có ba false PASS đã tái hiện

Vị trí runner `:782`, `:785`, `:813`, `:871`, `:907`.

Reviewer tạo copies trong `work/phase7/package06-codex-review01/`, chỉ giới hạn target thành chat-thread/320×568/light và biến đổi fixture input; giữ nguyên geometry/aggregate/exit implementation. Không sửa source sản phẩm hoặc helper tác giả. Kết quả:

1. **Missing composer:** xóa textarea/target khỏi DOM. Witness composerPresent=false nhưng composerUsable mặc địnhtrue;1/1measurementPASS,aggregatePASS,actual exit0.
2. **Composer ngoài vùng nhìn:** đặt textarea fixed top2000px. Witness top2000/bottom2036 trong viewport cao568; vì chỉ kiểm width, composer vẫnPASS,aggregatePASS,actual exit0.
3. **Empty matrix:** không chọn measurement nào.0measurements/0screenshots nhưng aggregatePASS,actual exit0.

Focused control cũng PASS1/1 nhưng không có thread đúng tên. Phép thử này không được tính là rerun75/75, và các lỗi tiêm không phải lỗi UI sản phẩm thật.

Cần manifest expected identities/counts trước chạy; thiếu/duplicate/partial/skipped không được thành fullPASS. Theo từng state phải có required targets: thread/messages/citation, composer và send, dialog, table… Thiếu target dự kiến phảiFAIL, target không áp dụng phảiN/A. Kiểm composer/send trong bounds, visibility và khả năng sử dụng theo trạng thái; width>0 không đủ. Với trạng thái input trống, send disabled có thể đúng, không ép enabled mọi lúc.

Giữ collectors/actual exits/cleanup đã được Gói5 xác minh; kiểm các guard mới trên runner chính với failure injections, không chương trình aggregate riêng. Mỗi run có output mới, stdout/stderr/OS exit và preservation/binding; không ghi đè rawFAIL của lượt trước.

## P6-04 — P2 / OPEN: Demo gắn nhãn diễn tập vượt evidence và có kỳ vọng mâu thuẫn

Vị trí `docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_01.md` §1–6, đặc biệt bước1.1/1.3/1.4/2.4.

- Login submit/chuyển cảnh, gửi chat/citation và mở SourceViewer được gắn “ĐÃ KIỂM CHỨNG FIXTURE” dù runner chỉ snapshot login/empty chat và stub SourceViewer. Kiểm SourceViewer từ Case trong Fix07 không chứng minh hành trình chat →citation→source mới này. P5-01 là Documents lifecycle, không phải test mở citation từ chat.
- Cùng employee clearanceINTERNAL được cho xem câu trả lời dẫn tài liệuRESTRICTED, rồi ở Simulator lại kỳ vọngDENY do thiếu clearance. Cần tách principal được quyền đọc và principal bị từ chối hoặc chọn tài liệu/phân quyền synthetic phù hợp; không dùng ADMIN như bypass quyền đọc.
- Simulator thực cần submit nút “Kiểm tra truy cập”. Đổi selection invalidates verdict, không tự đánh giá; bước2.4 lại mô tả tự tính/cập nhật kết quả khi chọn. Phải dùng trace/response snapshot thực của fixture, không viết trước lời giải thích tùy ý.
- Các bước tạo/open drawer, history của “phiên vừa thực hiện”, contrast login hoặc chuyển cảnh chưa có evidence tương ứng không thể được suy từ75ảnh. Nhãn draft/integration cần áp dụng cho từng thao tác, không chỉ ghi disclaimer chung rồi gọi toàn flow “diễn tập”.
- Các giả định Iron Session/MinIO/SSE không có chứng cứ tương ứng trong lượt này; source auth token dùngJOSE và endpoint chat hiện trảapplication/x-ndjson. Dùng capability/source thực hoặc giữ mô tả tích hợp chung khi chưa xác minh, không suy thêm dependency.

Cần bản demo mới gắn evidence id cụ thể cho từng assertion/thao tác. “Ảnh render đã đo” khác “đã chạy thao tác”; phần mới chỉ soạn phải giữ CHỈ SOẠN KỊCH BẢN. Câu hỏi/tài liệu/câu trả lời synthetic phải nhất quán và ghi rõ dữ liệu demo, không trình bày thành quy định ngân hàng đã được phê duyệt.

## Bằng chứng được công nhận và bảo toàn

- Raw có75measurements/75PNG và19source bindings khớp hiện tại.85/85file work/evidence bản sao khớp bytes. Công nhận đây là output của ma trận snapshot đã mô tả, chưa công nhận các kết luận coverage100%/mọi flowPASS.
- **252/252source files khớp checkpoint Gói5 Verdict04**. Reviewer xác minh source nguyên bytes; không phát hiện product delta. Gói5/Fix07/F06 giữ CLOSED.
- 27/19/28assertions là các suite kế thừa có coverage trùng nhau, không phải74assertions mới độc lập. Source không đổi nên giữ các kết quả reviewer trước; reviewer Gói6 không chạy lại ba suite hoặc typecheck không bị tác động. Kết quả chạy lại trong Report01 là tác giả báo.
- Reviewer xem actual PNG chat-thread desktop, welcome320, admin overview; chạy4focused probes(control/missing/offscreen/empty), mỗi probe giữ stdout/stderr/actual exit. Không chạy full75 hoặc DB/server.
- `snapshot-before.json`, `reviewer-witness.json`, từng `verification-summary.json` và `review-audit.json` ở `work/phase7/package06-codex-review01/` lưu raw/provenance.172artifact tác giả được bảo toàn trước/sau review; không sửa report/demo cũ.

**Bước tiếp theo:** chỉ sửa harness/fixtures/coverage/demo theo `PHASE7_PACKAGE06_GEMINI_FIX_PROMPT_01.md`, giữ source sản phẩm nguyên trạng. Nếu QA trung thực phát hiện lỗi sản phẩm mới, giữ rawFAIL và bàn giao finding; không tự sửa app hoặc mở DB/R08/Gate.
