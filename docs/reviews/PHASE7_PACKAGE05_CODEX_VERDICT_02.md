# Codex Verdict02 — Gói 5 / Gemini Fix01 Report02

10/11/2026, Asia/Saigon. Workspace `D:\VAB AI`.

**CHƯA PASS toàn bộ Gói 5. P5-02 CLOSED; P5-01 PARTIALLY RESOLVED; P5-03 OPEN.** Các ca focus/Tab/Escape sau khi detail tải xong đã sửa đạt. Không mở lại visual Fix07, R07-01/R07-02 hoặc F06; chưa mở Gói 6/backend/DB/Gate.

Reviewer chỉ tạo hồ sơ mới tại `work/phase7/package05-codex-review02/`; không sửa sản phẩm. Chạy JSDOM với synthetic GET allowlist, replay browser fixture trong Chromium không server và chặn network. Không nạp env/credentials hoặc dùng DB.

## P5-01 — P2 / PARTIALLY RESOLVED: Đóng detail lúc đang tải chưa có hiệu lực

Ghi nhận **18/18 assertions tác giả được replay fresh và PASS / actual exit0**, bao gồm Escape1/Escape2 của nested modal và glossary. Probe gốc reviewer16 cũng được thực thi như một phần probe mở rộng: cả16 đã PASS. Không cộng các assertion trùng nhau thành coverage mới.

Phần còn thiếu thuộc yêu cầu loading → loaded/close paths đã giao trong Verdict01 và Fix Prompt01:

1. Mở chi tiết tài liệu và giữ request GET ở trạng thái pending.
2. Nhấn Escape khi overlay “Đang tải chi tiết tài liệu” đang hiện.
3. Overlay vẫn tồn tại; giải phóng response thì drawer vẫn mở và nhận focus trở lại.

Nguồn: `src/components/documents/documents-workspace.tsx:172`, `:409`, `:896`. `onClose={() => setSelected(undefined)}` không clear `detailLoading`, trong khi điều kiện mount là `selected || detailLoading`. `openDetail` không invalidate request khi đóng và vẫn `setSelected` sau response muộn.

`loading-probe.mjs` render **DocumentsWorkspace thật**, giữ cùng source loader/counterexample gốc, chỉ thêm deferred GET. Output `loading-results.json`: **19 assertions /17PASS /2FAIL /actual exit1**, không exception. Ba assertion bổ sung: loading xuất hiện PASS; Escape dismiss overlay FAIL; response sau close không mở lại FAIL. Đây là lỗi có thể tái hiện, không phải khác biệt metadata hoặc tab scheduling của JSDOM.

Cần đóng được overlay/loading session ngay khi người dùng dismiss và vô hiệu hóa response/error/finally của request đã đóng. Response muộn không được mở lại hoặc làm thay đổi phiên drawer mới. Giữ focus restore, paths đã đạt sau loaded và nested Escape. Không cần sửa backend hay simulator để giải quyết lỗi client này.

## P5-02 — CLOSED: Nhãn phân loại tài liệu

Knowledge filter hiện hiển thị `RESTRICTED` → “Hạn chế”, khớp shared ClassificationBadge. Enum/value vẫn `RESTRICTED`. Cả probe tác giả replay và probe reviewer đều xác nhận đạt; không còn yêu cầu sửa phần glossary này.

## P5-03 — P2 / OPEN: Browser fixture chưa gắn với UI thật và runner bỏ qua FAIL

`work/phase7/package05-gemini-fix01/browser-scoped-measurements.mjs` đã chạy Chromium thật, nhưng chưa chứng minh kết luận PASS cho UI hiện tại:

- Dòng11–15 lấy **CSS build Fix07 cũ**. Chèn thêm raw globals.css có `@import "tailwindcss"` không biên dịch utility classes mới trong source.
- Dòng78–139 dùng HTML viết tay, không render OrgTree/Modal hiện tại. Official badge fixture dùng **blue,11px**, trong source là **emerald,9px**; nền/border dark cũng khác. Hash source không làm fixture này trở thành component thật.
- Dòng241–296 đo responsive trên các khối HTML rút gọn. Org fixture thiếu banner đầy đủ, các nút mở rộng/thu gọn, tree/detail grid và copy thật; dialog chỉ là khối tĩnh đơn giản. Số đo không chứng minh layout của các vùng sản phẩm đã được yêu cầu.
- Chính author JSON có **hai contrast FAIL ở dark**: official badge2.09:1, pilot badge1.12:1. Reviewer replay fresh thấy cùng kết quả và **actual OS exit0**. Dòng344–350 chỉ thoát1 khi exception; failed measurements không tác động exit. Report02 chọn các hàng PASS rồi kết luận mọi finding đã hoàn tất là không phù hợp với raw.
- Hai FAIL trên là của surrogate fixture, **không đủ để khẳng định sản phẩm thật đang có chính hai tỷ lệ đó**. Không chỉnh màu sản phẩm theo fixture sai; phải đo lại source thật trước.

Yêu cầu còn lại:

1. Render markup của component hiện tại với synthetic props và wrapper thực tương ứng; biên dịch utilities từ source hiện tại bằng tooling đã cài. Có thể dùng isolated browser fixture No-DB, không cần authenticated app/DB hoặc full Gói 6.
2. Đo đủ nội dung OrgTree banner/badges, table wrappers và Documents dialog/drawer liên quan ở320/390px; computed colors light/dark trên nền thực. Gắn hash source, CSS biên dịch, fixture và script; không chỉ hash source không được render.
3. Kết quả thiếu selector/measurement, contrast dưới ngưỡng, overflow hoặc lỗi runtime phải làm lượt kiểm thất bại và actual exit khác0; cleanup browser vẫn hoàn tất. Không coi badge text nhỏ là được miễn ngưỡng4.5:1 vì là badge. Màu có alpha cần compositing theo nền thực, không chỉ bỏ alpha khi lấy RGB.
4. Giữ raw FAIL cũ; report mới ghi rõ giới hạn fixture trước và đo mới. Nếu source thật có lỗi trong vùng này, sửa hẹp sau khi đã có bằng chứng, không mở lại toàn bộ realignment.

## Kiểm chứng và bảo toàn

- Delta từ snapshot reviewer01: đúng **3 source files** (`documents-workspace.tsx`, `knowledge-workspace.tsx`, `org-tree-view.tsx`). globals.css không đổi. **7/7 hash bindings** trong Report02 khớp source/scripts hiện tại.
- `verify-package05-fix01.mjs`: fresh replay trong reviewer02,18/18PASS,exit0. `loading-probe.mjs`: original16PASS + supplementary pending1PASS/2FAIL,actual exit1.
- `validate-fix07-matrix.mjs`: fresh replay, **8 scenarios/27assertions PASS /exit0**. Pending ownership của simulator, trace, response ordering, stale rejection và Case/SourceViewer nesting giữ đạt.
- Browser replay giữ logic đo tác giả, chỉ chuyển output sang thư mục reviewer02 và chặn mọi network bằng Playwright route:18 contrast records,2FAIL,2viewport recordsPASS,**actual exit0**. Có browser.close trong finally; không khởi động server.
- TypeScript `--noEmit --incremental false`: **exit0**.
- 39 unit tests và lint là kết quả tác giả báo; reviewer02 không tái chạy các bộ không liên quan. Nợ lint của reviewer01 không bị biến thành PASS hoặc finding mới.
- `snapshot-before.json`, `report-bindings.json`, `review-audit.json` và các file `*.stdout.log`, `*.stderr.log`, `*.exit.json` ở reviewer02 lưu source binding, preservation và actual exits. Source cùng các hồ sơ tác giả/reviewer cũ được đối chiếu sau review.

**Bước tiếp theo:** sửa hẹp loading dismissal/request ownership của P5-01 và hoàn thiện kiểm chứng P5-03 theo `PHASE7_PACKAGE05_GEMINI_FIX_PROMPT_02.md`. P5-02 giữ CLOSED. Không mở gói mới.
