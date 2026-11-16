# Prompt Gemini — Gói 6 lượt 1 / Fix04: hoàn thiện hồ sơ

Tiếp tục tại `D:\VAB AI`, checkout/dirty tree hiện tại, không worktree. Đọc AGENTS.md, `docs/reviews/PHASE7_PACKAGE06_CODEX_VERDICT_04.md`, Report04/Draft04 và prompt Gói6 gốc. Thực hiện chỉnh hồ sơ và bàn giao, không chỉ xác nhận rồi chờ.

**P6-01 CLOSED; P6-03 CLOSED. Chỉ hoàn thiện tài liệu cho P6-02/P6-04.** Source252files, runner/fixtures/scripts/results/ảnh cũ giữ nguyên bytes. Không thêm test, chụp ảnh, chạy lại104matrix/20interaction/seams hoặc sửa sản phẩm để xử lý các điểm dưới đây. Gói5/VisualFix07/F06 giữ CLOSED.

## 1. Coverage đúng bằng chứng và giới hạn

Tạo Report05 và coverage manifest/addendum mới có source route/surface/state, phương pháp, exact identity/assertion/evidence và NEW RUN/INHERITED/NOT RUN/N/A. Phân biệt kết quả từ Fix03 với công việc **chỉ cập nhật hồ sơ Fix04**, không gọi các test cũ là mới chạy ở Fix04.

- Thêm forbidden bằng3identities/ảnh có sẵn. Route admin restricted-groups dùng screenshot prefix thực `admin-restricted-`, không phải `admin-restricted-groups-`. Dùng screenshot-index.json làm nguồn; không đổi tên ảnh.
- Khai báo Knowledge busy/error và các state chưa kiểm là NOT RUN, với lý do “chưa thực thi smoke trong lượt UI/No-DB”, không quy tất cả NOT RUN thành cần DB/auth. Initial empty khác searched/no-results; không lấy một case nhận cả hai. Có thể gom các gap còn lại thành rows ngắn theo source hiện có, không tạo capability giả.
- Reduced-motion: validate-fix07-matrix chỉ có8case simulator/Case và stub motion=true, không chứng minh preference/cancellation. Nếu có exact old test/case và hash binding hợp lệ thì dẫn; nếu không ghi NOT RUN/không đo hành vi Gói6. Không cần chạy test mới. Dark snapshots chỉ chứng minh geometry/render ở fixture theme, không theme-switching thật.
- Documents loading/focus/trap/nested Escape được kế thừa đúng checks; SourceViewer unavailable, Knowledge filter/initial empty, chat/account Escape restore mới ở Fix03 được giữ đúng tên assertion. Không gán focus trap từ Documents cho overlay khác.
- Contrast18/18 là KẾ THỪA Gói5, có thể dẫn `PHASE7_PACKAGE05_CODEX_VERDICT_04.md`/raw phù hợp; không nhận là đo mới trên104snapshots.
- Dùng tên assertion hoặc key cụ thể; nếu dẫn TEST8/9/10, ghi rõ là nhóm test chứ không assertion thứ8/9/10. Kiểm mọi file/path được dẫn tồn tại, phân biệt route path với tên ảnh.

Không giữ kết luận “100%mọi yêu cầu/trạng thái đã kiểm”. Nêu đúng phạm vi kỹ thuật đã đạt và gap được khai báo; giới hạn chưa test không buộc tạo thêm vòng thực thi trong lượt đóng hồ sơ này.

## 2. Hoàn thiện Draft05

- Nhãn JSDOM: interaction20checks kiểm open/Escape/restore/query/filter/unavailable/markup và contract; không có Tab/Shift+Tab focus-trap checks. Bỏ chữ “bẫy focus” khỏi claim chung của suite này. Nếu dẫn Documents trap, ghi đúng flow/suite kế thừa. Giữ delegation lifecycle là draft và skip-link là markup.
- Khai báo boundary: ảnh main Fix03 dùng user EMPLOYEE+ADMIN, VAB_HQ/CNTT; nhân viên dự kiến trong kịch bản/interaction là EMPLOYEE/KHDN. Các ảnh là bằng chứng layout synthetic, không chứng minh quyền/profile của persona nhân viên. Không sửa main fixture hoặc chạy lại ảnh chỉ để thống nhất tên/vai trò.
- Sắp xếp rõ hai hành trình gốc, có điều kiện, thao tác/kết quả mong đợi, evidence có thật và fallback ngắn:
  1. Nhân viên: login→chat/citation→SourceViewer→Cases/History→**logout**.
  2. Admin có quyền thích hợp: overview→tổ chức/người dùng/chính sách→simulator→delegation.
- Các bước Cases/History/admin chỉ mới render phải phân biệt snapshot với điều hướng/tác vụ; logout/login/auth/session chưa thực thi giữ CHỈ SOẠN/CẦN INTEGRATION. Không thực hiện logout/live auth để chứng minh bản thảo.
- Fallback: dùng snapshot/fixture đã có khi authenticated integration/dữ liệu chưa sẵn, nói rõ đang xem ảnh thay diễn tập. Không nhận engine đã chạy từ handler mock.
- Dùng nhãn KIỂM HỢP ĐỒNG DỮ LIỆU/MOCK cho schema và handler trực tiếp; giữ CLEARANCE_INSUFFICIENT là conditional expected theo dataset/policy draft, không engine certification. Không ép số bước trace.
- Sửa screenshot prefix restricted và dẫn test/group/assertion đúng nghĩa. Tên cơ chế session/readSessionToken, chat application/x-ndjson đã sửa được giữ; dữ liệu nghiệp vụ synthetic.

## 3. Tính lại metadata từ đĩa và bảo toàn

Reviewer04 xác nhận160workfiles/160mirrorfiles Fix03, exact relative set/bytes; không phải171. Report mới dẫn số thực tại thời điểm kiểm và phạm vi đếm, không tạo file để đủ số cũ. Có104ảnh root; ảnh negative subsets là bằng chứng seam riêng, không cộng thành screenshot surface mới.

Kế thừa control104/104author,20/20interaction, các exits/guards đã tồn tại và reviewer04 focused probes bằng exact paths/hash bindings. Không tạo exit mới giả, không gọi reviewer đã chạy full104; không chạy lại chúng.

Đối soát SHA-256 source252files và các hồ sơ/raw cũ trước/sau bằng read-only scripts nếu cần; git status/diff không thay byte/hash comparison và dirty tree cũ vẫn tồn tại. Kiểm đường dẫn trong hồ sơ mới. Không sửa Report04/Draft04/raw/reviewer04.

## 4. Bàn giao và dừng

Tạo mới:

- `docs/reviews/PHASE7_PACKAGE06_GEMINI_VERIFICATION_REPORT_05.md`.
- `docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_05.md`.
- `work/phase7/package06-gemini-fix04/` và `docs/reviews/evidence/phase7-package06-verification05/` chỉ chứa manifest/addendum/preservation/link checks mới cần thiết, không copy lại toàn bộ160files chỉ để có thư mục mới. Dẫn về evidence04 bất biến cho kết quả thực thi cũ.

Nếu tên đã có, dùng revision tiếp theo. Report giữ P6-01/03 CLOSED, đối chiếu từng điểm hồ sơ P6-02/04, evidence cũ kế thừa, gap, giới hạn và không tự nhận Codex nghiệm thu. Không cộng số test hoặc mở task mới. Chỉ cần hồ sơ đúng bằng chứng để bàn giao Codex chốt vòng.

No-DB/env allowlist/synthetic; không credentials/env thật, DB5432/15432/cloud, seed/migrate, npm test rộng, paidAPI, dependency/system install, subagent, commit/push/reset/clean/stash/đổibranch/dừng process không owned. Không sửa CURRENT_STATE/backlog/Gate/prototype/baseline hoặc mở R08/backend/deploy/giai đoạn tiếp theo. Hoàn tất hồ sơ rồi dừng chờ review.
