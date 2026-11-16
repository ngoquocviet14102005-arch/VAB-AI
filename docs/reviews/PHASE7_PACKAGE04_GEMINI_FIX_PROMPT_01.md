# Gemini Fix01 — Gói 4 Chat Workspace

Task ID: `VAB-AI-P7-PACKAGE04-GEMINI-FIX01`  
Workspace: `D:\VAB AI`  
Đọc `docs/reviews/PHASE7_PACKAGE04_CODEX_VERDICT_01.md` và xử lý **F01–F07**. Gói 4 chưa được chấp nhận. Triển khai sửa, kiểm chứng rồi bàn giao Report02; không chỉ giải thích hoặc viết kế hoạch.

## Giữ nguyên phạm vi đã giao

Kế thừa `docs/reviews/PHASE7_PACKAGE04_GEMINI_IMPLEMENT_PROMPT_01.md`, AGENTS.md và hướng dẫn Next liên quan trong `node_modules/next/dist/docs/`. Giữ nhận diện refined/V-Line, cột đọc 760px, composer mặc định khoảng 102px, gửi 40px, nội dung **Be Vietnam Pro 16px/400/line-height 1.6**. Composer 108px hiện tại không phải finding buộc chỉnh đúng 102px bằng mọi giá.

Giữ bốn nhãn trong source đang đúng: “Tra cứu quy trình”, “Tóm tắt tài liệu”, “Phân tích tình huống”, “So sánh văn bản”. Chỉnh mô tả sai trong report mới; không đổi source theo danh sách sai của Report01. Không redesign lại toàn bộ chat từ đầu.

Không sửa backend/API/auth/session/guards/CSP, schema/migrations, AppShell/LoginScene/SceneCoordinator/LoginForm/sidebar/AccountMenu/Settings đã chốt. Giữ hành vi NDJSON, history/conversation URL/events, đính kèm, abort, copy, feedback, tạo hồ sơ, nguồn thật và trạng thái grounding. Không mở Gói 5–6, DB/live integration hay Gate; `gateEligible=false`.

## Sửa sản phẩm

1. **F01 — Drawer:** triển khai entry/exit thực 320ms với vị trí đóng→mở và mở→đóng. Giữ presence đúng trong exit, dọn animation/listener/scroll lock/focus khi đóng, hủy/unmount, đổi nguồn nhanh. Reduced motion đổi ngay và kết thúc trạng thái ổn định. Không giữ dữ liệu nguồn cũ sau khi đã chuyển sang nguồn khác hoặc khi hết quyền.
2. **F02 — Settings reduced motion:** nối trạng thái `useMotionPreference` vào root/CSS có scope hoặc cơ chế tương đương. Đưa delay về 0 chưa đủ: bỏ translation/entry/hover-icon/press motion và thời gian chờ; giữ phản hồi màu nhẹ. Kiểm cả OS, user setting và thay đổi khi animation đang chạy; không đổi cài đặt máy thật.
3. **F03 — Hover/press:** xử lý xung đột transform do entry animation `fill-mode:both`. Sau entry, thẻ nâng Y=-3px, icon dịch X=2px, press có phản hồi thật. Có thể tách wrapper hoặc giải phóng entry animation hợp lý; không dựa vào text CSS để tuyên bố đã chạy.
4. **F04 — Tabs/focus:** hoàn thiện tablist/tab/tabpanel, aria-selected/controls/label association, roving focus và ArrowLeft/Right/Home/End. Underline bám vị trí tab thực; focus ring rõ. Giữ Escape/focus containment và trả focus từ citation thật, có fallback khi trigger mất. Không chỉ chứng minh bằng nút fixture có opener truyền sẵn.
5. **F05 — Dark contrast:** dùng cặp foreground/background semantic phù hợp cho gửi/tải nguồn, kiểm cascade thực tế. Token `--on-blue` có sẵn; không nới màu toàn ứng dụng để sửa cục bộ. Kiểm dark/light/system, hover/focus/disabled, cảnh báo và nguồn của CHAT/GROUNDED/INSUFFICIENT. Chữ thường tối thiểu 4.5:1, icon/điều khiển thiết yếu tối thiểu 3:1.

## Thay harness kiểm chứng — F06

- Không chạy lại `verify-package04.mjs` cũ trên checkout chính. Giữ nguyên script, Report01, server.log, metrics, screenshot và hashes cũ. Không ghi đè raw FAIL/infra hoặc evidence của bất kỳ lượt nào.
- Tạo isolated appRoot chỉ với source/config/font cần chạy, đối chiếu byte với source bàn giao; fixture route/client nằm **chỉ trong isolated root**. Loại bỏ riêng hai file route/client `src/app/(test)/phase7-chat-fixture/` do Gói 4 thêm vào source sản phẩm sau khi lưu before bytes. Không động vào fixture Gói 3 hoặc file khác chỉ vì tên có “fixture”.
- Không đọc/hash/copy `.env` hoặc credentials; không kế thừa toàn bộ env thật. Dùng env allowlist tối thiểu và thư mục env rỗng, bảo đảm Next chạy trong isolated root không load env checkout. Không nối DB5432/15432/cloud, không seed/migrate. `DATABASE_URL=""` một mình không phải bằng chứng đủ.
- Dùng real components, fixture network đúng NDJSON/source API. Router/context seam chỉ ở harness; không thêm production branch theo probe, route/env bypass auth, giữ sensitive DOM hoặc monkeypatch Node/fs/prototype.
- Khai báo expected identities và viewport/theme trước khi chạy. Các điều kiện không đạt phải FAIL: font, motion pose/time, focus restore, short-height, reduced motion, page/console/CSP error và teardown. Không dùng `recordPass` ở cả hai nhánh. Kiểm CSP tích cực, không suy “không thấy error” thành đã enforce.
- Run directories mới theo run ID, raw logs riêng, manifest/summary trong finally kể cả lỗi. Ghi actual exits, expected/actual/missing cases, source/config/test/font hashes, process/cổng ownership, teardown/port-free. Không kill peer process hoặc chỉ dựa port để xác định ownership. Chạy tuần tự, batch nhỏ; không đổi heap/timeout/retry/skip để tìm lượt xanh.
- Nếu gặp browser crash/setup error, giữ nguyên lượt và giới hạn kết luận; lượt thu hẹp có ID riêng. Không gọi thiếu manifest hoặc teardown lỗi là audit sạch.

## Bổ sung bằng chứng và sửa kết luận — F07

Đọc counterexample của reviewer ở `work/phase7/package04-codex-review01/handoff-check.json`. Probe này chứng minh hover bị giữ transform và asset Regular hiển thị tiếng Việt, không phải toàn bộ app đã PASS. Không sửa probe reviewer hoặc diễn giải nó thành đã kiểm mọi yêu cầu.

Kiểm chứng tối thiểu:

- Cả bốn tác vụ: nhãn/icon/câu mẫu/focus, không tự POST; entry stagger thực 40ms và hover/press sau entry; OS/user/mid-flight reduced motion.
- Drawer: pose nhiều frame lúc mở và đóng 320ms, reduced immediate, hai tab bàn phím, containment/restore từ citation, unavailable/historical/missing metadata, nguồn A→B nhanh và close-during-fetch không cập nhật muộn.
- Layout 1440×900/1024×768/390×844, sanity 320px và short-height; empty/thread, trục cột theo workspace sau sidebar, composer đáy và thread cuộn riêng. Kiểm cả light/dark/system bằng dữ liệu thật trong harness, không chỉ screenshot light.
- Font tải qua URL local thành công dưới CSP, FontFace ready và glyph tiếng Việt; đo nội dung assistant/source/composer 16px/400/25.6px. Computed font-family một mình chưa đủ. Ghi nguồn chính thức và license/hash font, không gọi CDN runtime.
- Composer multiline/reset/Shift+Enter/IME/empty/busy/single POST, attachment, NDJSON state/complete/error và abort; giữ đường nối history/copy/feedback/case/source. Test trọng tâm theo rủi ro, không thêm chức năng minh họa.
- Lint/typecheck và unit/component liên quan với raw stdout/stderr/exit, môi trường no-env. Phân biệt số tác giả báo trước đây với số mới chạy; không giả định phải đúng 96 tests. Không sửa historical tests để xanh, không chạy canonical R08 hoặc cập nhật golden baselines.

Bảo toàn bộ frozen gốc trong prompt/verdict Gói 3, gồm tài liệu architecture/context/roadmap, `drizzle/meta/_journal.json`, `drizzle/meta/0007_snapshot.json`, database schema và `docs/CURRENT_STATE.md`; không thay bằng một danh sách khác rồi chỉ in current hashes. Snapshot before là bytes thực ở đầu Fix01, không phải HEAD. Inventory size/mtime không chứng minh byte-for-byte. Bảo toàn dirty tree, không commit/push/reset/clean/stash, không cài dependencies/subagent/system changes.

## Bàn giao

Tạo mới:

- `docs/reviews/PHASE7_PACKAGE04_GEMINI_IMPLEMENTATION_REPORT_02.md`.
- `work/phase7/package04-gemini-fix01/`.
- `docs/reviews/evidence/phase7-package04-gemini-fix01/`.

Nếu tên tồn tại, chọn hậu tố mới. Report02 trả lời từng F01–F07 bằng source change + test/evidence đúng run; liệt kê đầy đủ file thay đổi, raw outcomes, coverage chưa chạy và giới hạn. Index bind source/config/scripts/tests/font/report/evidence, tránh hash tự tham chiếu. Giữ hash AppShell/LoginScene theo Verdict11. Không đổi Report01 hoặc hồ sơ reviewer cũ.

**Hoàn tất sửa và bàn giao Report02 rồi dừng để Codex review. Không công bố Gói 4 accepted, Gate-ready hoặc mở Gói 5–6.**
