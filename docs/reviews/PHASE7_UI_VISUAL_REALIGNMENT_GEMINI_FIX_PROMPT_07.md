# Gemini — Fix07: Kết thúc2lỗi hẹp còn lại

Task `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX07`, workspace `D:\VAB AI`.

Đọc Verdict07. Codex đã kiểm lại độc lập: engine trace render đúng, stale verdict sau đổi selection không còn, Case/Source nested Escape+focus hoạt động ở ca reduced-motion; copy data đã trung thực, composer desktop/mobile cải thiện. **Không redesign9màn hoặc sửa lại những phần đã đóng.** Chỉ sửa2finding sau.

## R07-01 — Pending ownership khi invalidate selection

Hiện tại: submit A chậm → đổi select B → activeRequestId tăng nhưng isSimulating còn true → response A bị bỏ qua → finally cũng bỏ reset pending → button disabled vĩnh viễn. Handle user/doc đều mắc cùng logic.

Hoàn thiện invalidate/cancel để:

- Đổi user/doc trong lúc chờ không làm kẹt UI. Có thể reset pending của request bị invalidate/cancel và quản lý request ownership rõ ràng; token check vẫn phải chặn stale response.
- Người dùng có thể submit lựa chọn mới mà không reload. Response/error/finally của request cũ không được thay result/error/pending của request mới.
- Giữ result header/detail/trace gắn đúng response snapshot, giữ clear/invalidate kết quả khi đổi input.
- Không xóa requestId guard để lấy button xanh, không sửa engine/API/auth hoặc dùng response giả thành kết quả production.

Regression thực chất với deferred fetch (không chỉ Promise trả ngay):

1. A đang chờ → đổi user B → A hoàn tất: button phục hồi, không verdict A.
2. A đang chờ → đổi document → có thể chạy lựa chọn mới.
3. A đang chờ → đổi B → submit B → cho A về trước B: A không tắt pending hoặc thay kết quả của B.
4. Cho B hoàn tất rồi A về muộn: vẫn giữ verdict/snapshot B, button không kẹt.
5. Tương tự khi old request reject/non-OK; cleanup không làm hỏng UI mới.

Assertions phải kiểm button enabled/disabled, loading label, số/body request và snapshot kết quả, không chỉ absence của stale verdict. Có thể copy/adapt reviewer probe sang thư mục author mới; không chạy/ghi đè raw trong thư mục reviewer.

## R07-02 — Căn trái welcome theo reading column

Rule `.chat-welcome { margin:0 auto }` trong flex-column khiến welcome desktop shrink/center riêng. Expanded1440: welcome~x634, cards/composer~x462; collapsed: welcome~551, cards/composer~379.

Sửa width/inline margins/align-self phù hợp để icon/h1/intro thẳng left edge với task grid/composer trong reading column760px, giữ text-left. Đo bounding boxes thực, so reference cùng viewport/sidebar state trong tolerance hợp lý.

Giữ vertical centering mới, composer pinned320×568/short-height, thread behavior, một form sống và font Be Vietnam Pro16/400/1.6 đúng vùng reading/composer. Chỉ cần smoke expanded/collapsed desktop và320px sau thay đổi liên quan; không đổi prototype hoặc chụp lại toàn22case nhiều lần thay việc sửa2finding.

## Kiểm chứng và bàn giao

Đọc AGENTS.md và guide Next cài trong node_modules liên quan trước code. Giữ các regression cũ về engine trace/ALLOW subject/modal source stack. Chạy typecheck/lint và các test liên quan thực sự; JSDOM kiểm race/state, browser No-DB kiểm geometry cần thiết. Không sửa test/timeout/retry/core/golden/baseline để xanh.

Tạo mới (nếu đã tồn tại dùng suffix):

- `docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_REPORT_08.md`.
- `work/phase7/ui-visual-realignment-fix07/`.
- `docs/reviews/evidence/phase7-ui-visual-realignment-fix07/`.

Report trả lời2finding bằng source changes, delayed-response assertions và ảnh/box measurements liên quan; giữ raw logs, source/reference binding và ownership/teardown theo pipeline sẵn có. Không mô tả observation log không có assert thành một bộ tests tự động PASS.

F06 pipeline kỹ thuật vẫn CLOSED. No-DB: isolated appRoot/env allowlist, không credential/env thật, DB5432/15432/cloud/seed/migrate, npm test rộng tự nạp.env, dependency/system install, subagent, commit/push/reset/clean/stash hoặc dừng process không owned. Không đổi CURRENT_STATE/backlog/Gate hoặc mở nghiệp vụ Gói5–6.

**Sửa2điểm hẹp, giữ thành quả đã có và bàn giao để review. Không mở vòng redesign toàn bộ hoặc tự công bố UI đã được người dùng nghiệm thu.**
