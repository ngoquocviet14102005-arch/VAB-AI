# Codex Verdict04 — Gói 6 lượt 1 / Gemini Fix03 Report04

10/11/2026, Asia/Saigon. Workspace `D:\VAB AI`.

**P6-01 CLOSED; P6-03 giữ CLOSED. P6-02/P6-04 còn OPEN ở phần hồ sơ coverage/demo. Chưa chốt PASS toàn lượt Gói6.** Các lỗi fixture được giao đã sửa; lượt tiếp theo chỉ cần chỉnh tài liệu và giới hạn claim, không yêu cầu sửa source, thay runner hoặc chạy thêm ma trận UI.

## Kết quả được công nhận

- Reviewer chạy bản sao nguyên bytes interaction script Fix03: **20/20 checks PASS, actual exit0**. Knowledge initial results/filter/empty và SourceViewer unavailable mới đều đạt. Skip-link chỉ còn một target; bài kiểm được ghi nhận là markup, không nâng thành keyboard navigation.
- Chạy nguyên bytes main runner Fix03 bằng CLI subsets, output riêng: **Knowledge3/3 và Cases3/3 PASS**, actual exit0, không runtime errors. Xem ảnh mới xác nhận Knowledge có result và Case hiện `CASE-2026-001`.
- Reproduce Knowledge filter bằng cùng setup/source/props main runner như probe lỗi reviewer03: button có, errors=[], actual exit0. Component không còn nhận initialCollections sai hoặc thiếu departments. `CaseListItem` đã có reference/owner và bỏ target fallback main.
- AST checker reviewer04 lấy payload main runner: assistantResponseSchema accepted, Source fields không thiếu, message/citation/detail của review-doc đều INTERNAL. Handler simulator với `{userId:'u1',documentId:'risk-doc'}` trả `{result}` có DENY và CLEARANCE_INSUFFICIENT; cấu trúc kết quả dùng các fields SimulationResult. Các checks ALLOW/DENY ở interaction là **mock contract**, không phải thực thi engine hoặc UI submit. Đủ đóng P6-01; không suy mock ALLOW/DENY thành quyết định quyền thật.
- Author control raw104/104 PASS,104unique identities,23surfaces,fontLoaded104 được đối soát với script/source hashes. Reviewer không chạy fresh toàn104.

## P6-03 — giữ CLOSED, lineage đã sửa

10 bộ exit/stdout/stderr được dẫn ở Report04 đều tồn tại. Control và interaction/inherited suites actual exit0; năm negative seams exit1 đúng. Missing-send/composer/offscreen là subset1, duplicate là subset2, empty-matrix expected104/executed0. Không gọi các negative subsets là full104.

Phần runner từ browser verification/measurements tới aggregate/cleanup/exit **giữ nguyên bytes so Fix02** đã được reviewer03 chạy guard probes. Guard suffix cũng khớp riêng; xem `guard-bindings.json`. Không cần chạy lại các seam không đổi chỉ để giữ CLOSED. Không có finding guard mới trong lượt này.

## P6-02 — chức năng đã tiến bộ; OPEN chỉ vì coverage còn nhận quá mức

Nhận các smoke mới và bảng coverage MụcIV. Chấp nhận reuse Documents loading/nested Escape và các suite đã đạt theo exact case/source binding. Không yêu cầu mọi state×viewport hoặc test thêm để giữ lời dẫn.

Cần sửa các điểm hồ sơ cụ thể:

1. Bảng coverage thiếu forbidden mặc dù raw có `forbidden-1440x900-light`, `forbidden-1024x768-light`, `forbidden-390x844-light`. Thêm row từ bằng chứng có sẵn.
2. Knowledge busy/error có trong source nhưng chưa chạy trong20checks; bảng chỉ ghi initial results/filter/initial empty, chưa khai báo gap. Thêm NOT RUN cho busy/error, có thể thêm no-results nếu chưa có coverage. NOT RUN không đồng nghĩa bắt buộc DB/auth; các state này có thể kiểm synthetic nhưng **chưa kiểm trong lượt hiện tại**. Không cần thêm test ở lượt đóng hồ sơ.
3. Row “Reduced Motion — Tôn trọng cài đặt chuyển động — KẾ THỪA — validate-fix07-matrix.mjs” không có assertion phù hợp. Suite đó có8case simulator/Case, còn motion preference được stub true; đó không phải kiểm hành vi preference/cancellation. Dẫn exact test cũ thực sự có và còn binding nếu tìm được; nếu không ghi NOT RUN/không đo hành vi ở Gói6. Không nhận snapshot dark là kiểm theme switching hoặc motion thật.
4. Mapping `/app/admin/restricted-groups` dẫn `admin-restricted-groups-*.png`, nhưng index/file thực dùng **`admin-restricted-*.png`**. Route và screenshot identity có thể khác, phải dẫn đúng. Dùng tên assertion/case key để tránh lẫn TEST group8/9/10 với assertion thứ8/9/10.
5. Kết luận “hoàn tất100% mọi yêu cầu/smoke” vượt phạm vi bảng hiện tại. Thay bằng kết quả UI/No-DB thực chạy, exact inherited coverage và gap rõ ràng. Không nâng snapshot markup thành hydrated browser interaction/authenticated integration.

Contrast18/18 có bằng chứng Gói5 đã nghiệm thu, được phép dẫn KẾ THỪA theo Verdict04 Gói5, không gọi đo mới trên104ảnh. Không cần đo lại contrast.

## P6-04 — các sửa chính đạt; OPEN ở giới hạn evidence và hành trình demo

**Đã đạt:** actor admin và subject An tách rõ; iron-session/SSE đã bỏ; code denial giữ đúng nhưng kết quả UI submit là conditional draft; action-card khác nhập FDI; skip-link là markup; delegation lifecycle không còn tự nhận JSDOM đã chạy.

**Cần sửa tài liệu, không cần thêm test:**

- Draft04 định nghĩa nhãn JSDOM vẫn gồm “bẫy focus” và gán toàn bộ cho interaction script20checks. Script này kiểm open/Escape/restore, không có Tab/Shift+Tab focus-trap assertion. Những trap checks hiện có nằm trong Documents suites; nếu nhắc, gắn riêng đúng suite/flow, không mượn sang chat/account/delegation.
- Ghi rõ ảnh main runner dùng synthetic user EMPLOYEE+ADMIN, departmentCodes VAB_HQ/CNTT; interaction/draft persona nhân viên là EMPLOYEE/KHDN. Ảnh dùng để review layout, chưa chứng minh đúng persona chỉ có EMPLOYEE được vào admin hoặc đúng profile nghiệp vụ. Chỉ cần khai báo boundary, không đổi fixtures/ảnh để đồng nhất mọi persona.
- Cases/History và admin overview/tổ chức/người dùng/chính sách đã được nhắc ở phần bổ sung nhưng chưa thành chuỗi hai hành trình gốc với điều kiện/kết quả/fallback. Đặc biệt **logout hoàn toàn chưa có**. Viết gọn hành trình nhân viên tới Cases/History rồi logout, hành trình admin qua các phân hệ rồi simulator/delegation. Logout/auth/session và thao tác dữ liệu chưa kiểm ghi CHỈ SOẠN/CẦN INTEGRATION; không thực hiện live.
- Data/schema/mock contract cần nhãn kiểm hợp đồng riêng, không gộp thành thao tác người dùng đã diễn tập. Bản thảo cần fallback thực dụng: mở snapshot đã có khi integration/dữ liệu chưa sẵn; không giả vờ thao tác đã chạy.
- Sửa các đường dẫn restricted ở demo theo index thật và references TEST group/assertion cho rõ. Bàn giao nói171files nhưng kiểm tại thời điểm review là **160work/160mirror**, cùng exact relative set và bytes; không cần tạo thêm file để đủ171.

## Toàn vẹn và điểm dừng

- **252/252 source files nguyên SHA-256 so reviewer03**. Gói5/P5-01/02/03, VisualFix07/R07-01/02 và F06 giữ CLOSED.
- **160/160 work↔mirror files** khớp relative identities/bytes;22source bindings và runner hash khớp.104records của author được kiểm raw; reviewer fresh6viewport records +20interaction checks và probes hợp đồng nêu trên, không cộng thành full104.
- Snapshot trước/sau giữ nguyên **378artifacts** tác giả/mirror/reviewer03/Report04/Draft04; xem `work/phase7/package06-codex-review04/review-audit.json`.
- Không sửa sản phẩm, canonical state/Gate/baseline; không server/DB/credentials/live AI/deploy. Không mở thêm lỗi sản phẩm từ các mock test này.

**Bước tiếp theo:** `PHASE7_PACKAGE06_GEMINI_FIX_PROMPT_04.md` chỉ sửa hồ sơ: Report05/Draft05 và manifest/addendum nhỏ. Không cần lặp104ảnh,20checks hoặc guard seams. Chốt khi coverage/evidence/limitations và demo trung thực, không phụ thuộc thêm tổng số test.
