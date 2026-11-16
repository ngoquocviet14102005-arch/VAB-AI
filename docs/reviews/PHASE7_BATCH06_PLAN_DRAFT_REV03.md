# PHASE 7 · Đợt 06 — Kế hoạch Đề xuất Tích hợp Thiết kế UI/UX và Lộ trình Thực thi — REV03

> **DRAFT — kế hoạch đề xuất tích hợp thiết kế UI/UX đã chốt; chưa sửa code ứng dụng, chưa chạy test/build/server, chưa được phép triển khai các gói công việc tiếp theo.**

**Mã nhiệm vụ**: VAB-AI-P7-PLAN-REV03-63942 (REV03 kế thừa VAB-AI-P7-DESIGN-ALIGNMENT-48271 và VAB-AI-P7-T252-BATCH06-PLAN-01)  
**Ngày lập**: 30/10/2026 · **Người soạn**: Claude · **Trạng thái**: Chờ Codex review độc lập và chỉ thị từ người dùng.  

---

## Tóm tắt Mục đích Bản REV03

Bản **REV03** cập nhật và khắc phục toàn diện 4 phát hiện kỹ thuật (P7-REV02-01 đến P7-REV02-04) cùng các điểm đính chính từ [PHASE7_BATCH06_PLAN_CODEX_REVIEW_03.md](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_CODEX_REVIEW_03.md>):

1. **Xử lý P7-REV02-01 (Đưa hồ sơ kiểm chứng tối thiểu lên gói đầu)**: Không dồn việc kiểm chứng browser về Gói 6. Tách hồ sơ kiểm chứng thành hai cấp độ: (a) *Phase 7 Minimal Verification Harness* được dựng và kích hoạt ngay từ Gói 2A để đo computed CSS color, theme class và accessible names trên trình duyệt thật; (b) *Phase 7 Full Verification Suite* đặt tại Gói 6 để mở rộng hồi quy đa viewport và diễn tập demo.
2. **Xử lý P7-REV02-02 (Ranh giới đóng finding tương phản P7-G1-04 & đính chính tính toán)**:
   - Đính chính tỷ lệ tương phản lý thuyết của token `#61718a`: trên nền `#ffffff` là **4.956:1**; trên nền canvas `#f2f6fc` là **4.570:1** (không dùng con số 4.68:1 không chính xác). Cặp này đạt ngưỡng $\ge 4.5:1$ trên nền phẳng.
   - Xác định ranh giới nhất quán: Gói 2A thiết lập CSS variables / design tokens; đóng P7-G1-04 cho các component thuộc Gói 2A/2B (`HistoryWorkspace`, `states.tsx`, `ThemeProvider`, brand logo). Gói 5 là nơi thay thế toàn diện các class literal Tailwind `#98A2B3` và `#94A3B8` trong các view admin (`document-policies-view.tsx`, `users-admin-view.tsx`, `delegations-view.tsx`, `restricted-groups-view.tsx`).
   - Đưa `src/app/layout.tsx` vào danh sách file tác động của Gói 2A để mount `ThemeProvider`.
3. **Xử lý P7-REV02-03 (Ràng buộc Nonce / CSP Enforce & Cơ chế lưu trữ Theme)**:
   - Thiết kế tích hợp nonce theo chuẩn Next.js App Router và kiến trúc hiện có của `src/proxy.ts`: Server Component `layout.tsx` đọc `(await headers()).get('x-nonce')` để inject nonce hợp lệ vào inline script chống FOUC; không nới lỏng CSP, vượt qua kiểm tra với `CSP_ENFORCE=true`.
   - Cơ chế lưu trữ: Cookie `vab_theme` là nguồn ưu tiên cho Server-Side Rendering (SSR) trong `layout.tsx` để render class trên `<html>` chống FOUC; `localStorage` dùng để đồng bộ client. Nếu storage bị chặn (chế độ ẩn danh nghiêm ngặt), fallback về `@media (prefers-color-scheme: dark)`. Đây là mặc định kỹ thuật được kiểm chứng tự động, không bắt người dùng quyết định.
4. **Xử lý P7-REV02-04 (Rõ ràng về Visual Baseline & Runner R08 Phase 6)**:
   - Minh bạch về kỳ vọng hồi quy: Không hứa bộ 34 test Phase 6 qua R08 sẽ PASS nguyên vẹn trên ảnh baseline cũ 1280×720 khi Login và Chat đã được thiết kế lại. `e2e/visual.spec.ts` so sánh ảnh login và empty chat sẽ phát hiện diff có chủ đích.
   - Không nới lỏng ngưỡng tolerance, không thêm `skip` trong R08. Test chức năng qua R08 vẫn phải 100% PASS để chứng minh không hồi quy logic. Các thay đổi visual được quản lý độc lập qua hồ sơ Phase 7 với bộ baseline Phase 7 riêng.
5. **Các đính chính kỹ thuật khác**:
   - Sửa tham chiếu mã băm SHA-256 của Báo cáo Gói 1: `5F7D514CFF0481040BE7AC8A57AB639F44ED4B5B26ADC2FFB8535BB1B77290D3`.
   - Xử lý dependency delta giữa T255 và T256: Phân rã T256 thành phần Chat UI (Gói 4) và phần Glossary/Nhãn hoàn chỉnh (Gói 5). Gói 4 không tự ý đánh dấu hoàn tất T256 trước T255; T256 chỉ đóng sau khi T255 và Glossary tiếng Việt được áp dụng đồng bộ tại Gói 5. Không tự sửa backlog.
   - Ranh giới Admin Drawers: Không khái quát hóa mọi màn admin đều có drawer chỉnh sửa như tính năng mới. Tổ chức (Organization) và Mô phỏng (Simulator) giữ nguyên logic hiển thị và API hiện có. Chỉ tạo drawer cho các thao tác đã có API và logic thực tế (gán quyền user, sửa policy, tạo/duyệt ủy quyền).
   - Bảo toàn xác thực: Giữ nguyên `sanitizeReturnTo` (hỗ trợ cả JSON fetch và form POST native); API logout `/api/auth/logout` trả về HTTP 303 khi thành công, có nhánh lỗi nếu thất bại. Chuyển cảnh 600 ms chỉ kích hoạt sau khi server xác nhận hủy phiên.
   - Bỏ các từ phóng đại ("an toàn tuyệt đối", "dưới 15 giây"). Giữ tính provenance của Glossary.

---

## 0. Nền Hiện hành và Ranh giới Bảo toàn

1. **Gate Phase 6**: Đã đóng theo quyết định người dùng ngày 30/10/2026 tại phạm vi prototype trên dữ liệu synthetic (`PHASE6_PROTOTYPE_ACCEPTANCE_2026-10-30.md`, `PHASE6_GATE.md` §12). Runner R08 ACCEPTED với 34 định danh chuẩn. Các giới hạn đã ghi nhận: staging/production PENDING / NOT-LIVE-VALIDATED; upload/AI/embeddings/ClamAV thật chưa kiểm chứng ở production; nguyên nhân lỗi stability cũ và warning stream r04 chưa rõ.
2. **Phase 7**: Đã thực hiện xong **Gói 1 (Khảo sát runtime và kiểm kê)** theo cấp phép riêng (`PHASE7_PACKAGE01_AUTHORIZATION_2026-10-30.md`). Các gói triển khai tiếp theo (Gói 2A đến Gói 6) **chưa được phép thực hiện**. Cờ `phase7_started` giữ nguyên `false`.
3. **Quy tắc Next.js**: Tuân thủ `RULE[d:\VAB AI\AGENTS.md]`, đọc kỹ tài liệu trong `node_modules/next/dist/docs/` trước khi chạm vào bất kỳ cấu hình hoặc file đặc biệt nào (`error.tsx`, `loading.tsx`, route handlers, proxy CSP).
4. **Ranh giới lượt này**: Chỉ tạo duy nhất tài liệu REV03; không sửa code ứng dụng, không sửa bản mẫu thiết kế, không sửa test, baseline, runner R08, Gate hay backlog; không chạy dev server, browser hay build; sáu frozen files giữ nguyên.

---

## 1. Đối chiếu Bản mẫu Thiết kế với Component Ứng dụng Thật

### 1.1 Bảng phân tích hiện trạng và khoảng cách tích hợp

| Khu vực / Thành phần | Bản mẫu thiết kế (`login-centered` & `login-refined`) | Component ứng dụng thật (`src/`) | Khoảng cách cần tích hợp |
|---|---|---|---|
| **Màu sắc & Token Theme** | Bộ 6 token màu VietABank: Canvas `#f2f6fc`, Surface `#ffffff`, Ink `#142b4d`, Supporting text `#61718a`, Action `#1756a9`, Symbol `#ec2027` + Dark tokens tương ứng. Theme Sáng / Tối / Theo hệ thống. | `globals.css` và Tailwind dùng màu rải rác: `#F5F8FC`, `#102D5C`, `#E6EBF2`, `#98A2B3`. Chưa có Theme Provider toàn diện (chưa hỗ trợ dark/system). | Xây dựng Design Tokens tập trung trong CSS variables, hỗ trợ class `.dark`, Theme Provider đọc preference từ cookie/localStorage và đồng bộ OS. |
| **Nhận diện Logo** | Logo VietABank dùng SVG alpha mask tạo bằng `build-bank-logo-mask.mjs` từ file gốc `public/brand/vietabank-logo.png`; loại bỏ sạch viền chữ nhật xanh, giữ sắc nét biểu tượng đỏ và wordmark tự đổi màu theo theme. | `src/app/login/page.tsx` và `top-bar.tsx` dùng thẻ `next/image` trỏ tới `/brand/vietabank-logo.png` nguyên bản (có nền xanh hoặc viền bo góc). | Thay thế bằng component SVG mask sạch, không viền xanh, wordmark đổi màu theo theme sáng/tối. |
| **Màn hình Đăng nhập** | Bố cục căn giữa (Centered layout), thẻ đăng nhập 420 px cân đối; ambient geometry V-Line tĩnh/chuyển động nhẹ (1 chu kỳ); Lời chào tiếng Việt động theo giờ (`Asia/Ho_Chi_Minh`) cố định trong phiên; Ngày tháng tiếng Việt tự cập nhật mỗi phút; Nút "Đăng nhập" bỏ mũi tên; Nút Hỗ trợ mở `<dialog>` native; Bỏ tagline thừa. | `src/app/login/page.tsx` là dạng chia đôi màn hình (Split-screen: panel trái màu xanh `#102D5C` với slogan, panel phải màu trắng chứa `LoginForm`). Nút submit có icon mũi tên. Lời chào chưa có ở login. | Chuyển toàn bộ `/login` sang layout căn giữa, bỏ split-screen, tích hợp dynamic greeting, help dialog, bỏ mũi tên nút submit và ambient kicker. Giữ `sanitizeReturnTo` và fallback native form POST. |
| **Chuyển cảnh Đăng nhập / Đăng xuất** | Thành công: Login trượt sang trái, Chat trượt vào từ phải (600 ms, shared easing). Đăng xuất: Chat trượt sang phải, Login trượt từ trái vào (600 ms). Hỗ trợ `prefers-reduced-motion` (chuyển tức thì không trượt). | Hiện tại chuyển trang mặc định của Next.js (`redirect("/app")` hoặc `router.push`). Đăng xuất là form POST chuyển hướng tại `/app/settings`. Không có chuyển cảnh cảnh quan (scene transition). | Xây dựng cơ chế scene-transition hai chiều tại tầng layout/root, chỉ kích hoạt khi API auth trả về 200 thật. Đăng xuất kích hoạt chuyển cảnh ngược lại chỉ sau khi server thu hồi phiên (HTTP 303). |
| **Thanh điều hướng (App Shell & Sidebar)** | Sidebar thương hiệu VAB AI, icon bộ A / V-Line, nút "Cuộc hội thoại mới", chỉ dấu trượt (sliding marker) 240 ms theo mục active, mục "Gần đây" thu gọn được. Sidebar thu gọn 320 ms mượt mà. | `app-sidebar.tsx` dùng icon Lucide (`MessageSquare`, `FolderGit2`…), navigation link tĩnh, "Cài đặt" nằm trong menu chính, danh sách gần đây chưa có animation trượt. Đã có skip-link (`app-shell.tsx:24`). | Thay icon Lucide bằng bộ V-Line SVG, bổ sung sliding nav indicator, chuyển Cài đặt ra menu avatar, hỗ trợ thu gọn 320 ms chuẩn. |
| **Menu Tài khoản (Avatar Account Menu)** | Avatar "AN" ở đáy sidebar (desktop) hoặc góc trên bên phải (mobile). Click mở popup menu nổi bên ngoài: thông tin nhân viên, nút "Cài đặt" (mở Settings drawer bên phải) và nút "Đăng xuất" (chuyển cảnh ngược). | `top-bar.tsx` hiển thị tên người dùng và vai trò dạng badge tĩnh. Không có popup menu avatar. Muốn đăng xuất người dùng phải vào trang `/app/settings`. | Tạo component `AccountMenu` gắn vào avatar ở sidebar đáy (desktop) và top-bar (mobile). Hỗ trợ Escape, click-outside, phím mũi tên. |
| **Ngăn kéo Cài đặt (Settings Drawer)** | Drawer trượt từ phải (520 px / 380 px mobile, 320 ms), chọn theme Sáng/Tối/Hệ thống và bật/tắt giảm chuyển động. Không rời khỏi ngữ cảnh làm việc hiện tại. | `/app/settings` là một trang web riêng biệt (`page.tsx`), làm mất ngữ cảnh chat khi người dùng muốn đổi cấu hình hoặc đăng xuất. | Chuyển chức năng cài đặt giao diện thành drawer bên phải mở từ menu avatar. Giữ trang `/app/settings` làm fallback hoặc đồng bộ component drawer. |
| **Chat Workspace (Màn chào & Tác vụ)** | Cột đọc chuẩn `760px` căn giữa. Biểu tượng chữ ký Trợ lý SVG. Lời chào "Hôm nay bạn cần hỗ trợ gì?". Bốn ô tác vụ V-Line (Tra cứu quy trình, Tóm tắt tài liệu, Phân tích tình huống, So sánh văn bản) có animation so le (stagger 40 ms), hover nhấc 3 px, icon dịch 2 px, press feedback. | `chat-workspace.tsx` dùng `DynamicGreeting` cũ, 4 quick actions dạng thẻ ngang dùng icon Lucide (`Search`, `FileText`…), không thẳng hàng với composer, không có stagger animation, hover cơ bản. | Thay 4 ô tác vụ bằng bộ thẻ V-Line, căn chỉnh độ rộng 760 px, bổ sung hiệu ứng hover/lift/press và stagger entry, hỗ trợ reduced-motion. |
| **Hộp soạn thảo (Chat Composer)** | Chiều cao thu gọn ~102 px (single row textarea min-height 36 px, padding gọn), nút gửi tròn 40 px, bỏ tagline thừa. Nằm ngay dưới 4 ô tác vụ khi bắt đầu (760 px), tự chuyển xuống đáy khi có tin nhắn. | `chat-workspace.tsx` có composer cố định ở đáy màn hình ngay cả khi chưa có tin nhắn; chiều cao >130 px do có hàng toolbar đính kèm file và nút "Nghiên cứu sâu (chưa khả dụng)". | Tái cấu trúc composer theo bản refined: chiều cao 102 px, vị trí động (dưới tác vụ khi empty, chuyển xuống đáy khi thread active), bỏ tagline thừa. |
| **Ngăn kéo Nguồn (Source Drawer)** | Drawer trượt từ phải (320 ms), tab Trích đoạn / Thông tin tài liệu có thanh trượt underline, hỗ trợ Escape và khôi phục focus. | `source-viewer.tsx` là component ngăn kéo trượt, nhưng style chưa đồng bộ hệ màu và typography của bản refined. | Cập nhật style `source-viewer.tsx` theo token màu mới, hiệu ứng trượt tab và semantics trợ năng. |
| **7 màn hình Quản trị (Admin)** | Bản mẫu refined: Khung 1120 px, tab ngang chuyển nhanh. Tổng quan (dải 4 chỉ số, hàng chờ duyệt); Tổ chức (cây gập/mở); Người dùng, Chính sách, Ủy quyền có drawer chỉnh sửa 520 px bên phải cho các thao tác sửa thật; Bảng cuộn tự thân trên mobile. | 7 màn admin nằm ở các route con `/app/admin/...` dùng view component tương ứng. Dùng modal trôi nổi (chưa có role dialog chuẩn - P7-G1-03), chữ mờ `#98A2B3` (P7-G1-04), lộ enum thô (P7-G1-05), bảng dễ tràn mobile. | Đồng bộ giao diện 7 mục admin theo bản mẫu refined: chuyển modal chỉnh sửa thành drawer bên phải 520 px cho các thao tác đã có API, chuẩn hóa tab ngang, cuộn nội bộ cho bảng mobile, giải quyết dứt điểm các findings Gói 1. |

---

### 1.2 Phân nhóm chi tiết thành phần

#### Nhóm A: Phần đã có (Logic nghiệp vụ thật — BẢO TOÀN NGUYÊN TRẠNG)
- Hệ thống xác thực thật: Quản lý session, cookies, CSRF/Origin validation, route guards, `sanitizeReturnTo`, hỗ trợ đăng nhập qua API JSON và native form POST, mã lỗi (`invalid_credentials`, `rate_limited`, `invalid_input`, `service_unavailable`).
- API đăng xuất `/api/auth/logout`: Trả về HTTP 303 Redirect khi thành công, mã lỗi khi thất bại.
- Backend Chat: Engine streaming SSE, xử lý hội thoại, trích dẫn tài liệu, phản hồi trợ lý, tạo case từ hội thoại.
- Backend Admin: `adminService` kết nối cơ sở dữ liệu thật cho 7 nghiệp vụ quản trị (Overview stats, Org units, Users, Policies, Groups, Simulator 10 bước kiểm tra, Delegations với quy trình xét duyệt).
- Các API routes admin với cơ chế bắt lỗi an toàn `handleAdminApiError`.
- Skip-link trợ năng đã có sẵn trong `app-shell.tsx:24`.

#### Nhóm B: Phần cần tích hợp (Từ bản mẫu thiết kế vào ứng dụng thật)
- **Hệ thống Design Tokens**: Biến CSS cho màu sắc, typography (tối thiểu 12 px cho copy phụ), bán kính bo góc, đổ bóng.
- **Theme Engine**: Chế độ Sáng / Tối / Hệ thống, lưu trữ cookie + localStorage, loại bỏ flash trắng khi tải trang bằng Server Component nonce injection.
- **Bộ Icon V-Line**: Bộ SVG A / V-Line bản quyền thương hiệu thay thế cho icon Lucide.
- **SVG Logo Stencil Mask**: Tách nền sạch cho logo VietABank, đổi màu chữ theo theme.
- **Màn hình Đăng nhập Căn giữa**: Layout trung tâm, ambient geometry nhẹ, dynamic greeting giờ Việt Nam (`Asia/Ho_Chi_Minh`), help dialog native, không mũi tên nút đăng nhập.
- **Chuyển cảnh Scene-Transition 600 ms**: Chuyển cảnh hai chiều giữa Login và Chat/App sau xác thực thật.
- **App Shell & Avatar Menu**: Thu gọn sidebar 320 ms, sliding nav marker, popup menu avatar ở đáy sidebar/topbar chứa Cài đặt và Đăng xuất.
- **Settings Drawer**: Ngăn kéo cài đặt trượt từ phải (Theme & Reduced Motion).
- **Chat Welcome & Task Grid**: Cột 760 px cân đối, 4 thẻ tác vụ V-Line có animation hover lift 3 px, nudge 2 px, stagger entry 40 ms.
- **Chat Composer Thu gọn**: 102 px, textarea 1 dòng tự co giãn, vị trí linh hoạt (dưới tác vụ khi trống, xuống đáy khi có tin).
- **7 mục Admin Refined**: Đồng bộ bố cục 1120 px, dải chỉ số 4 ô, hàng chờ phê duyệt, drawer chỉnh sửa 520 px bên phải cho các thao tác nghiệp vụ thật, bảng cuộn tự thân trên mobile.
- **Chất lượng Gói 1**: Giải quyết triệt để 5 findings runtime (P7-G1-01, P7-G1-02, P7-G1-03, P7-G1-04, P7-G1-05).

#### Nhóm C: Phần chưa có thiết kế cụ thể trong bản mẫu (Kế thừa hệ thống thiết kế)
- **Kho tri thức (`/app/knowledge`)**: Kế thừa token màu, font chữ, icon V-Line, chuẩn hóa độ tương phản và trạng thái rỗng/lỗi.
- **Tài liệu Governance (`/app/documents` - 1363 dòng)**: Giữ nguyên toàn bộ logic phân tích/upload/chính sách; kế thừa token màu, bảng dữ liệu và drawer pattern; không bịa thêm tính năng ngoài scope.
- **Quản lý tình huống (`/app/cases`)**: Kế thừa token màu và typography; đồng bộ ngăn kéo chi tiết tình huống theo chuẩn drawer bên phải.
- **Lịch sử hội thoại (`/app/history`)**: Kế thừa layout chung, bổ sung trạng thái lỗi tách biệt với rỗng và nút Thử lại (sửa P7-G1-01).
- **Trang Kiểm toán (`/app/audit`)**: Giữ nguyên trạng thái placeholder có chủ đích; cập nhật copy tiếng Việt và diện mạo đồng bộ.
- **Trang Từ chối truy cập (`/app/forbidden`)**: Cập nhật giao diện cảnh báo thân thiện theo token mới; bổ sung nút quay lại trang chủ.

---

## 2. Tiêu chuẩn Chất lượng từ Khảo sát Runtime Gói 1

Toàn bộ 5 phát hiện từ `PHASE7_BATCH06_PACKAGE01_REPORT.md` (SHA256: `5F7D514CFF0481040BE7AC8A57AB639F44ED4B5B26ADC2FFB8535BB1B77290D3`) là tiêu chuẩn chất lượng bắt buộc:

1. **P7-G1-01 (History Error State)**: Khi API `/api/conversations` trả về lỗi (vd: 503 hoặc network error), UI phải hiển thị trạng thái lỗi rõ ràng kèm thông báo an toàn và nút "Thử lại", tuyệt đối không nuốt lỗi thành trạng thái "Chưa có lịch sử hội thoại". (Giải quyết tại Gói 2B).
2. **P7-G1-02 (Empty Accessible Names)**: Toàn bộ các ô nhập liệu, danh sách chọn (selects/comboboxes) tại Permission Simulator, Admin Users dialog, và ô tìm kiếm tại History/Delegations phải có nhãn truy cập hợp lệ (ưu tiên liên kết `htmlFor`/`id` hoặc thẻ `<label>` bọc ngoài, không bơm ARIA bừa bãi). (Giải quyết một phần tại Gói 2B, hoàn thành tại Gói 5).
3. **P7-G1-03 (Dialog Semantics & Escape)**: Toàn bộ dialog/drawer (đặc biệt là dialog chỉnh sửa người dùng admin) phải sử dụng thẻ `<dialog>` native hoặc có semantics `role="dialog"`, `aria-modal="true"`, có tiêu đề liên kết qua `aria-labelledby`, đóng được bằng phím Escape, nút đóng có tên truy cập (`aria-label`), và bẫy/khôi phục focus đúng chuẩn. (Giải quyết tại Gói 5).
4. **P7-G1-04 (Low Text Contrast - Phân bổ 2 bước)**:
   - *Đính chính tính toán*: Token màu chữ phụ `#61718a` trên nền trắng `#ffffff` đạt tỷ lệ tương phản **4.956:1**; trên nền canvas `#f2f6fc` đạt **4.570:1**. Cả hai đều đạt ngưỡng WCAG AA $\ge 4.5:1$ cho chữ nhỏ trên nền phẳng. Dark mode và các nền phức tạp khác được kiểm tra riêng bằng browser harness.
   - *Ranh giới đóng lỗi*: Gói 2A định nghĩa các biến CSS semantic (`--muted-foreground`, v.v.) và thay thế các literal `#98A2B3` / `#94A3B8` trong các component cơ sở dùng chung (`states.tsx`, `HistoryWorkspace`). Gói 5 là nơi thay thế toàn diện các class literal Tailwind `#98A2B3` trong 4 view admin (`document-policies-view.tsx:271`, `users-admin-view.tsx:231`, `restricted-groups-view.tsx:184`, `delegations-view.tsx:435,471`).
5. **P7-G1-05 (Technical Enums & Provenance Copy)**: Không hiển thị chuỗi kỹ thuật thô (`OFFICIAL_SKELETON`, `PILOT_DEMO`, `[PILOT]/[SKELETON]`) cho người dùng cuối. Áp dụng bảng thuật ngữ (Glossary) tiếng Việt chuẩn hóa, giữ nguyên giá trị enum dưới tầng API/DB, bảo toàn tính provenance (nguồn gốc dữ liệu, cấp phân loại và tên vai trò nghiệp vụ). (Giải quyết tại Gói 5).

---

## 3. Quản lý Hồ sơ Kiểm chứng, CSP Nonce & Visual Baseline

### 3.1 Hồ sơ Kiểm chứng Phase 7 Phân tầng (Xử lý P7-REV02-01)
Để khắc phục tình trạng hồ sơ kiểm chứng bị xếp sau các gói cần dùng nó, hệ thống kiểm chứng Phase 7 được chia làm hai cấp độ rõ ràng:

1. **Phase 7 Minimal Verification Harness (Kích hoạt ngay tại Gói 2A)**:
   - Được xây dựng như một script harness Playwright nhẹ (`work/phase7/verify-minimal.mjs`), kế thừa các biện pháp bảo vệ từ `PHASE7_VERIFICATION_PROFILE_SPEC_DRAFT_01.md`.
   - Vận hành trên môi trường dev cô lập, synthetic DB 15432 hoặc chế độ no-DB (tùy theo test case), có deadline cố định, teardown tiến trình bằng `TreeTracker`, thư mục kết quả riêng biệt (`docs/reviews/evidence/phase7-subset-...`), gắn nhãn `gateEligible=false`.
   - Cung cấp khả năng quan sát trình duyệt thực tế ngay từ Gói 2A: Đo màu computed CSS trên DOM render thật để nghiệm thu tương phản $\ge 4.5:1$; kiểm tra class `.dark` trên thẻ `<html>`; kiểm tra lỗi CSP violation trên console; kiểm tra tên truy cập trong Accessibility tree; kiểm tra phím Tab/Escape.
   - Các Gói 3, 4, 5 đều sử dụng harness này để nghiệm thu từng phần ngay khi hoàn thành code của gói đó, không phải chờ đến Gói 6.
2. **Phase 7 Full Verification Suite (Tổng kết tại Gói 6)**:
   - Tích hợp toàn bộ test specs Phase 7 (`e2e/phase7/*.spec.ts`) vào runner kiểm chứng hoàn chỉnh.
   - Thực hiện ma trận độ phủ đa viewport (1440×900, 1024×768, 390×844), chạy visual baseline so sánh ảnh mới của Phase 7, và diễn tập kịch bản demo đầu-cuối.
   - Tuyệt đối không can thiệp, không sửa đổi runner R08 Phase 6.

### 3.2 Kiến trúc CSP Nonce & Cơ chế Lưu trữ Theme (Xử lý P7-REV02-03)
1. **Tương thích CSP Nonce với Next.js App Router**:
   - Theo kiến trúc đã thiết lập tại `src/proxy.ts`, mỗi request được sinh một chuỗi nonce ngẫu nhiên và truyền qua header `x-nonce` cùng với `Content-Security-Policy: script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`.
   - Trong `src/app/layout.tsx`, component `RootLayout` là một Async Server Component:
     ```tsx
     import { headers } from "next/headers";
     export default async function RootLayout({ children }: { children: React.ReactNode }) {
       const nonce = (await headers()).get("x-nonce") ?? undefined;
       // Sử dụng nonce cho inline script chống FOUC
     }
     ```
   - Mọi inline script chèn vào `<head>` để đồng bộ theme trước khi render đều phải mang thuộc tính `nonce={nonce}`.
   - **Tiêu chí kiểm chứng với `CSP_ENFORCE=true`**:
     * Trình duyệt không xuất hiện lỗi `Refused to execute inline script because it violates the following Content Security Policy directive...`.
     * Lần đầu truy cập tuân theo theme hệ thống của OS (`prefers-color-scheme`).
     * Khi reload trang, theme light/dark đã chọn được giữ nguyên, không có hiện tượng giật sáng (flash trắng/FOUC).
     * Thay đổi theme của OS khi đang chọn chế độ System được cập nhật tức thì qua event listener.
     * Không có cảnh báo Hydration Mismatch trong console.
2. **Quy tắc Lưu trữ Preference**:
   - **Cookie `vab_theme`** (giá trị: `light` | `dark` | `system`): Là nguồn dữ liệu ưu tiên cho Server-Side Rendering (SSR). Server đọc cookie này để render trực tiếp class `dark` (nếu có) trên thẻ `<html>`, loại bỏ 100% hiện tượng flash trắng.
   - **`localStorage`**: Dùng để lưu trữ song song phía client và kích hoạt đồng bộ giữa các tab trình duyệt.
   - **Độ ưu tiên**: Khi tải trang lần đầu, Server đọc Cookie. Client component khi mount sẽ đồng bộ lại `localStorage`. Khi người dùng đổi theme trên giao diện, cập nhật đồng thời cả Cookie và `localStorage`.
   - **Fallback khi bị chặn storage**: Trong môi trường ẩn danh nghiêm ngặt hoặc khi cookie/storage bị chặn, hệ thống tự động fallback về CSS media query `@media (prefers-color-scheme: dark)` thông qua CSS native, đảm bảo không crash ứng dụng.

### 3.3 Quản lý Visual Baseline & Quy ước Hồi quy R08 (Xử lý P7-REV02-04)
1. **Phân định rõ ràng kỳ vọng hồi quy**:
   - Bộ 34 định danh test chuẩn trong `run-all-e2e-shards-r08.mjs` của Phase 6 đi kèm các file snapshot 1280×720 cũ trong `e2e/visual.spec.ts-snapshots/` (`login.png`, `chat-empty.png`, `chat-mobile.png`).
   - Khi giao diện Login và Chat được thiết kế lại ở Gói 3 và Gói 4, các bài test so sánh ảnh trong `e2e/visual.spec.ts` (dòng 27–30 và 33–43) **chắc chắn sẽ phát hiện diff hình ảnh có chủ đích**.
   - **Cam kết kỹ thuật trung thực**: Kế hoạch Phase 7 KHÔNG hứa hẹn "R08 34/34 PASS nguyên vẹn trên visual baseline cũ". Kế hoạch cam kết:
     * Toàn bộ các test chức năng (functional/auth/admin/documents) trong R08 vẫn phải 100% PASS để chứng minh không có hồi quy logic nghiệp vụ.
     * Các diff hình ảnh trong `visual.spec.ts` được ghi nhận rõ là **thay đổi visual có chủ đích (intentional visual update)**, không phải lỗi hồi quy chức năng.
     * Tuyệt đối không tự ý tăng ngưỡng dung sai (threshold/maxDiffPixelRatio), không thêm `skip` vào runner R08 để làm đẹp báo cáo.
2. **Bộ Baseline Phase 7 Riêng**:
   - Toàn bộ visual regression testing cho giao diện mới được chuyển sang chạy trong **Hồ sơ kiểm chứng Phase 7 riêng** với thư mục snapshots riêng (`e2e/phase7-snapshots/`) ở các kích thước chuẩn 1440×900, 1024×768 và 390×844.
   - Cập nhật baseline cũ của Phase 6 (nếu cần đồng bộ) chỉ được thực hiện sau khi có chỉ thị riêng của người dùng và review từng ảnh diff.

---

## 4. Đối chiếu Backlog & Đề xuất Trình tự Thực thi

### 4.1 Phân tích Dependency Delta (T255 vs T256)
- **Quy định Backlog canonical**: T253 $\rightarrow$ T255 (Simulator & Delegation UX - Admin) $\rightarrow$ T256 (Chat & Nhãn tiếng Việt) $\rightarrow$ {T257, T258}.
- **Thực tế kỹ thuật giao diện**: App Shell và Chat là không gian chứa đựng chính, nơi người dùng đăng nhập và điều hướng sang Admin. Làm Admin trước Shell và Chat sẽ dẫn đến việc phải dựng admin trên khung cũ rồi sau đó đập đi làm lại.
- **Giải pháp xử lý mâu thuẫn mà không sửa Backlog**:
  - Đề xuất phân rã T256 thành hai phần:
    * **T256-part-A (Chat UI & Shell)**: Triển khai khung App Shell (Gói 3) và Chat Workspace (Gói 4). Lúc này T256 chưa được đánh dấu hoàn tất.
    * **T255 (Admin & Simulator UX)**: Triển khai đồng bộ 7 mục Admin tại Gói 5, hoàn thành trọn vẹn T255 đúng theo điều kiện tiên quyết của backlog.
    * **T256-part-B (Glossary & Tích hợp Nhãn tiếng Việt)**: Áp dụng toàn diện bảng thuật ngữ tiếng Việt cho cả Admin và Chat tại Gói 5. Đến đây, T256 mới chính thức được đóng sau T255!
  - File `EXECUTION_BACKLOG.md` giữ nguyên trạng; sự điều chỉnh này được ghi nhận như đề xuất phân kỳ thực thi để người dùng và Codex phê duyệt.

---

## 5. Chi tiết Các Gói Triển khai (Gói 1 đến Gói 6)

### Gói 1 — Khảo sát Runtime và Kiểm kê Hiện trạng (T252, T253, T254) — **ĐÃ HOÀN TẤT**
- **Trạng thái**: Đã thực hiện và đóng vào ngày 30/10/2026.
- **Báo cáo**: `docs/reviews/PHASE7_BATCH06_PACKAGE01_REPORT.md` (SHA256: `5F7D514CFF0481040BE7AC8A57AB639F44ED4B5B26ADC2FFB8535BB1B77290D3`).
- **Kết quả**: 5 findings runtime (P7-G1-01 đến P7-G1-05), 17 nhóm inventory, glossary dự thảo, đặc tả verification profile draft.

---

### Gói 2A — Nền tảng Design Tokens, Theme Engine, Icon V-Line, Logo Mask & Minimal Verification Harness
> **ĐỀ XUẤT LÀ GÓI TRIỂN KHAI ĐẦU TIÊN (ĐỦ NHỎ, CÓ BỘ ĐO BROWSER RIÊNG, KHÔNG THAY ĐỔI BỐ CỤC)**

- **Mục tiêu**: Thiết lập nền tảng kiểu dáng (tokens), cơ chế đổi theme Sáng/Tối/Hệ thống tương thích CSP nonce và SSR chống FOUC, bộ tài nguyên biểu tượng A / V-Line, mask logo VietABank sạch nền, và kích hoạt ngay harness kiểm chứng browser tối thiểu để xác nhận runtime.
- **Phạm vi chi tiết**:
  1. **Design Tokens & Biến CSS (P7-G1-04 bước 1)**:
     - Khai báo các biến CSS trong `src/app/globals.css`: Bộ màu VietABank chuẩn (`--color-canvas: #f2f6fc`, `--color-surface: #ffffff`, `--color-ink: #142b4d`, `--color-muted: #61718a`, `--color-primary: #1756a9`, `--color-symbol: #ec2027`) và dark mode tokens tương ứng (`--bg`, `--surface`, `--ink`, `--muted`, `--primary`, `--border`).
     - Tỷ lệ tương phản lý thuyết được kiểm chứng: Chữ `#61718a` trên nền `#ffffff` đạt 4.956:1; trên `#f2f6fc` đạt 4.570:1 ($\ge 4.5:1$).
  2. **Theme Switcher Engine & CSP Nonce (P7-REV02-03)**:
     - Tạo `src/components/theme-provider.tsx` quản lý Theme Context (3 chế độ: `light`, `dark`, `system`), lưu Cookie `vab_theme` và `localStorage`.
     - Cập nhật `src/app/layout.tsx`: Async Server Component đọc nonce qua `(await headers()).get('x-nonce')` và đọc cookie theme ban đầu để render class `.dark` ngay trên thẻ `<html>` chống FOUC.
     - Kiểm chứng không vi phạm CSP khi chạy với `CSP_ENFORCE=true`. Hỗ trợ fallback khi storage bị chặn.
  3. **Logo VietABank SVG Mask**:
     - Tạo component `src/components/brand/vab-logo.tsx`: Tích hợp logic SVG mask từ `build-bank-logo-mask.mjs` loại bỏ viền chữ nhật xanh, giữ sắc nét biểu tượng đỏ và wordmark tự đổi màu theo theme.
  4. **Bộ Icon A / V-Line SVG**:
     - Đưa các icon A / V-Line từ thư mục assets vào `src/components/icons/v-line-icons.tsx`.
  5. **Phase 7 Minimal Verification Harness (P7-REV02-01)**:
     - Tạo script `work/phase7/verify-minimal.mjs`: Runner Playwright nhẹ chạy trên dev local cô lập, deadline kiểm soát, teardown qua `TreeTracker`, thư mục output riêng `docs/reviews/evidence/phase7-subset-package02a/`, `gateEligible=false`.
     - Chạy kiểm tra DOM thực tế: Đo computed CSS color của `--color-muted` trên nền thật; kiểm tra class `.dark` khi đổi theme; kiểm tra không có CSP violation console error.
- **File dự kiến tác động**:
  - `src/app/globals.css`
  - `src/app/layout.tsx` (mount ThemeProvider, SSR nonce & theme class)
  - `src/components/theme-provider.tsx` (mới)
  - `src/components/brand/vab-logo.tsx` (mới)
  - `src/components/icons/v-line-icons.tsx` (mới)
  - `work/phase7/verify-minimal.mjs` (mới: minimal harness)
- **Dependency**: Gói 1 hoàn tất; nền tảng T253.
- **Tiêu chí nghiệm thu**:
  - Chuyển đổi 3 chế độ Theme mượt mà, lưu vào Cookie và localStorage.
  - Minimal harness chạy PASS: computed CSS của `--color-muted` đạt tương phản $\ge 4.5:1$ trên DOM render thật; không có lỗi CSP violation nào trong console khi `CSP_ENFORCE=true`.
  - Logo VietABank hiển thị sắc nét, không còn viền chữ nhật xanh trên cả theme sáng và tối.
  - Không sửa R08, không sửa logic nghiệp vụ hay bố cục các trang.

---

### Gói 2B — Component Trạng thái Dùng chung & Xử lý Lỗi Lịch sử Hội thoại (P7-G1-01, P7-G1-02 bước 1)
- **Mục tiêu**: Chuẩn hóa component trạng thái `ErrorState` có retry an toàn, khắc phục triệt để lỗi nuốt 503 tại Lịch sử hội thoại (P7-G1-01) và bổ sung tên truy cập cho ô tìm kiếm (P7-G1-02 bước 1).
- **Phạm vi chi tiết**:
  1. **Component Trạng thái Chuẩn (`src/components/states.tsx`)**:
     - Bổ sung `ErrorState` dùng chung với biểu tượng cảnh báo theo token mới, thông điệp tiếng Việt thân thiện, và nút "Thử lại" (Retry).
  2. **Khắc phục Lỗi Lịch sử Hội thoại (`src/components/history-workspace.tsx`)**:
     - Xóa bỏ các lệnh `.catch(() => {})` nuốt lỗi.
     - Phân định rõ 3 trạng thái: Đang tải (`LoadingState`), Rỗng (`EmptyState`), và Lỗi (`ErrorState` khi API `/api/conversations` trả về 503 hoặc network error).
     - Nút "Thử lại" cho phép kích hoạt tải lại danh sách hội thoại mà không làm biến mất giao diện.
     - Bổ sung `aria-label` và nhãn native cho ô tìm kiếm lịch sử (sửa P7-G1-02 bước 1).
     - Cập nhật màu chữ phụ trong `HistoryWorkspace` sang token `--color-muted` mới (đóng P7-G1-04 cho history).
- **File dự kiến tác động**:
  - `src/components/states.tsx`
  - `src/components/history-workspace.tsx`
  - `src/components/history-workspace.test.tsx` (unit test mô phỏng 200 list, 200 empty, 503 error, retry click)
- **Kiểm chứng**: Chạy qua `verify-minimal.mjs` với mock HTTP 503 tại browser; kiểm tra accessibility tree của ô tìm kiếm.
- **Tiêu chí nghiệm thu**: Khi API 503, UI hiện thông báo lỗi và nút Thử lại, không hiện "Chưa có lịch sử hội thoại". Ô tìm kiếm có tên truy cập hợp lệ.

---

### Gói 3 — Đăng nhập Căn giữa, App Shell, Avatar Menu & Chuyển cảnh 600 ms Hai chiều
- **Mục tiêu**: Tích hợp giao diện đăng nhập căn giữa đã duyệt, cơ chế chuyển cảnh 600 ms hai chiều, khung ứng dụng (App Shell), thanh điều hướng thu gọn và menu tài khoản avatar.
- **Phạm vi chi tiết**:
  1. **Đăng nhập Căn giữa (`/login`)**:
     - Thay thế layout split-screen cũ tại `src/app/login/page.tsx` bằng bố cục centered panel 420 px từ `login-centered.html` / `login-refined.html`.
     - Ambient geometry V-Line tĩnh/chuyển động chậm (1 chu kỳ).
     - Lời chào tiếng Việt động theo giờ (`Asia/Ho_Chi_Minh`), cố định suốt phiên đăng nhập; ngày tháng tiếng Việt tự cập nhật mỗi phút.
     - Giữ nguyên các mã lỗi và logic xác thực thật trong `login-form.tsx`. Bỏ icon mũi tên trong nút Đăng nhập. Nút "Hỗ trợ đăng nhập" mở `<dialog>` trợ năng native (`#help-dialog`). Bỏ tagline thừa.
     - **Bảo toàn xác thực**: Giữ nguyên `sanitizeReturnTo` và cơ chế fallback form POST native khi không có JavaScript.
  2. **Cơ chế Chuyển cảnh Hai chiều (Scene Transition)**:
     - Đăng nhập thành công: Khi API POST `/api/auth/login` trả về 200, kích hoạt animation trượt màn hình login sang trái đồng thời chat/app trượt vào từ bên phải trong 600 ms (shared easing curve).
     - Đăng xuất: Nhấn Đăng xuất trong menu avatar gọi API `/api/auth/logout`. **Chỉ kích hoạt animation trượt ngược (chat trượt sang phải, login trượt từ trái vào trong 600 ms) sau khi server xác nhận hủy phiên (HTTP 303 Redirect)**. Nếu API lỗi, hiển thị thông báo lỗi, không tự ý chuyển cảnh.
     - Tôn trọng `prefers-reduced-motion`: Hoàn tất chuyển đổi ngay lập tức (0 ms), không trượt.
  3. **App Shell & Điều hướng (Sidebar)**:
     - Cập nhật `app-sidebar.tsx`: Sử dụng logo VietABank SVG mask, icon V-Line chuẩn, nút "Cuộc hội thoại mới", chỉ dấu trượt (sliding marker) 240 ms theo route active. Chuyển Cài đặt vào menu avatar.
     - Thu gọn sidebar (320 ms transition, chế độ icon, nút toggle rõ ràng).
     - Mobile menu: Drawer trượt từ trái kèm backdrop mờ, hỗ trợ Escape và bẫy focus. Giữ nguyên skip-link (`app-shell.tsx:24`).
  4. **Menu Avatar & Ngăn kéo Cài đặt**:
     - Avatar "AN" (hoặc tên/initials từ session) đặt ở đáy sidebar (desktop) hoặc góc trên bên phải (mobile header).
     - Nhấn avatar mở popup menu nổi bên ngoài: Tóm tắt người dùng, nút "Cài đặt" và nút "Đăng xuất". Hỗ trợ Escape, click outside, phím mũi tên.
     - Cài đặt mở ngăn kéo bên phải (Settings Drawer - 520 px desktop / 380 px mobile, 320 ms): Chọn theme Sáng/Tối/Hệ thống và bật/tắt giảm chuyển động. Hỗ trợ Escape và khôi phục focus.
- **File dự kiến tác động**:
  - `src/app/login/page.tsx`, `src/components/login-form.tsx`
  - `src/components/login-scene-transition.tsx` (mới)
  - `src/components/app-shell.tsx`, `src/components/app-sidebar.tsx`, `src/components/top-bar.tsx`
  - `src/components/account-menu.tsx` (mới)
  - `src/components/settings-drawer.tsx` (mới)
  - `src/components/dynamic-greeting.tsx` (chuẩn hóa giờ Việt Nam cố định phiên)
- **Dependency**: Gói 2A và 2B hoàn tất. Thuộc T256-part-A.
- **Kiểm chứng**: Kiểm tra qua `verify-minimal.mjs` cho luồng login 200, chuyển cảnh 600 ms, logout 303, đóng mở menu avatar và Settings drawer bằng phím Escape.

---

### Gói 4 — Chat Workspace Tinh chỉnh, 760 px Column, Composer 102 px & Bốn ô Tác vụ Animation
- **Mục tiêu**: Tái cấu trúc không gian Chat theo bản tinh chỉnh `login-refined.html`, thu gọn composer ~102 px, căn chỉnh độ rộng cột đọc 760 px và phục hồi đầy đủ animation cho 4 ô tác vụ.
- **Phạm vi chi tiết**:
  1. **Bố cục Cột đọc 760 px Cân đối**:
     - Đồng bộ độ rộng màn chào (`chat-welcome`), luồng tin nhắn (`chat-thread`) và hộp soạn thảo (`chat-composer`) về cùng một cột đọc chuẩn tối đa `760px` (`--reading-width: 760px`), căn giữa không gian làm việc.
     - Khi chưa có tin nhắn: Cụm lời chào, 4 tác vụ và composer được căn giữa theo chiều dọc trong viewport (`margin-top: auto; margin-bottom: auto`).
     - Khi có tin nhắn: Composer tự động di chuyển xuống đáy màn hình; luồng tin nhắn cuộn độc lập.
  2. **Màn chào Trợ lý & 4 Ô tác vụ V-Line**:
     - Biểu tượng Chữ ký Trợ lý V-Line SVG. Tiêu đề "Hôm nay bạn cần hỗ trợ gì?", mô tả ngắn gọn.
     - 4 ô tác vụ chuẩn: Tra cứu quy trình, Tóm tắt tài liệu, Phân tích tình huống, So sánh văn bản.
     - Hiệu ứng xuất hiện so le (stagger entry 40 ms), hover nhấc nhẹ 3 px, icon dịch 2 px, phản hồi khi nhấn (press feedback).
     - Hỗ trợ `prefers-reduced-motion`: Bỏ qua hiệu ứng dịch chuyển, giữ phản hồi màu sắc nhẹ nhàng. Nhấn vào tác vụ điền câu hỏi mẫu vào composer.
  3. **Hộp soạn thảo Thu gọn (Refined Composer ~102 px)**:
     - Giảm chiều cao mặc định từ ~130 px xuống ~102 px.
     - Textarea 1 dòng (min-height 36 px) tự co giãn khi gõ nhiều dòng, padding gọn 10px 14px.
     - Nút gửi hình tròn 40 px với icon mũi tên lên. Loại bỏ tagline phụ thừa và mũi tên chéo trang trí.
  4. **Luồng Tin nhắn & Ngăn kéo Xem Nguồn (Source Viewer Drawer)**:
     - Cập nhật `source-viewer.tsx` thành dạng drawer trượt từ phải (320 ms) đồng bộ phong cách refined: tab Trích đoạn / Thông tin tài liệu có thanh trượt underline, hỗ trợ Escape, focus containment và khôi phục focus về chip trích dẫn nguồn ban đầu.
- **File dự kiến tác động**:
  - `src/components/chat-workspace.tsx`
  - `src/components/assistant-response.tsx`
  - `src/components/source-viewer.tsx`
  - CSS animations trong `globals.css`
- **Dependency**: Gói 3 hoàn tất. Thuộc T256-part-A.
- **Kiểm chứng**: Kiểm tra layout 760 px tại 1440, 1024, 390 px; kiểm tra animation stagger và hover; kiểm tra Escape trên source drawer qua `verify-minimal.mjs`.

---

### Gói 5 — Đồng bộ 7 mục Admin theo Bản mẫu Refined & Các Màn hình Nghiệp vụ
- **Mục tiêu**: Tích hợp thiết kế 7 mục Admin từ `login-refined.html` / `admin-preview.js`, áp dụng ngăn kéo chỉnh sửa 520 px bên phải cho các thao tác nghiệp vụ thật, tối ưu bảng cuộn mobile, đóng triệt để các findings P7-G1-02, P7-G1-03, P7-G1-04 (admin) và P7-G1-05 (glossary). Hoàn thành T255 và T256-part-B.
- **Phạm vi chi tiết**:
  1. **7 Mục Quản trị Đồng bộ (Khung 1120 px & Tab ngang)**:
     - **Tổng quan (`/app/admin`)**: Dải 4 chỉ số thống kê (Người dùng, Đơn vị tổ chức, Tài liệu, Ủy quyền chờ duyệt); Hàng chờ xem xét ủy quyền; Tóm tắt phạm vi quản lý.
     - **Tổ chức (`/app/admin/organization`)**: Cây cơ cấu đơn vị có nút gập/mở phân cấp, thẻ chi tiết đơn vị. Áp dụng thuật ngữ thân thiện theo Glossary, không đổi enum API (sửa **P7-G1-05**). *Không tự tạo drawer chỉnh sửa vì tổ chức hiện tại chỉ hỗ trợ xem cấu trúc.*
     - **Người dùng (`/app/admin/users`)**: Bảng người dùng có tìm kiếm và bộ lọc; thay modal cũ bằng **Ngăn kéo chỉnh sửa 520 px bên phải** cho thao tác gán đơn vị/vai trò thật. Áp dụng `<dialog>` native, `role="dialog"`, `aria-labelledby`, đóng bằng Escape, nút đóng có `aria-label` (sửa triệt để **P7-G1-03**). Gắn `htmlFor`/`id` cho 4 select phân quyền (sửa **P7-G1-02**). Thay thế nhãn `[PILOT]/[SKELETON]` (sửa **P7-G1-05**).
     - **Chính sách Tài liệu (`/app/admin/policies`)**: Bảng chính sách, ngăn kéo chỉnh sửa bên phải cho thao tác sửa chính sách thật. Thay thế toàn bộ class literal `text-[#98A2B3]` bằng token `--color-muted` (sửa triệt để **P7-G1-04**).
     - **Nhóm Hạn chế (`/app/admin/restricted-groups`)**: Quản lý nhóm và thành viên, thay thế chữ mờ trạng thái rỗng bằng token chuẩn (sửa **P7-G1-04**).
     - **Mô phỏng Quyền (`/app/admin/simulator`)**: Giao diện đánh giá quyền với 2 combobox có nhãn native rõ ràng (sửa **P7-G1-02**), hiển thị vết kiểm tra 10 bước trực quan. *Không tạo drawer chỉnh sửa vì simulator là công cụ đánh giá.*
     - **Ủy quyền (`/app/admin/delegations`)**: Bảng ủy quyền các trạng thái (`ACTIVE`, `PENDING`, `EXPIRED`, `REVOKED`), ngăn kéo tạo/duyệt ủy quyền bên phải cho thao tác thật. Thay thế chữ `#98A2B3` (sửa **P7-G1-04**).
  2. **Tối ưu Bảng Mobile**:
     - Bọc toàn bộ bảng admin trong container cuộn ngang nội bộ (`overflow-x: auto`), xác nhận document overflow = 0 ở 390 px và 320 px.
  3. **Đồng bộ Các Màn hình Nghiệp vụ Khác**:
     - `knowledge-workspace.tsx`, `case-workspace.tsx`, `documents-workspace.tsx`: Áp dụng token màu mới, thay thế màu mờ, chuẩn hóa typography.
     - `src/app/app/forbidden/page.tsx`: Bổ sung liên kết an toàn "Quay về trang chính" để tránh bẫy người dùng.
- **File dự kiến tác động**:
  - `src/components/admin/admin-nav-tabs.tsx`
  - `src/app/app/admin/page.tsx`
  - `src/components/admin/admin-drawer.tsx` (mới: drawer 520 px dùng chung)
  - `src/components/admin/{org-tree,users-admin,document-policies,restricted-groups,permission-simulator,delegations}-view.tsx`
  - `src/components/knowledge-workspace.tsx`, `case-workspace.tsx`, `src/app/app/forbidden/page.tsx`
- **Dependency**: Gói 2A, 2B, 3, 4 hoàn tất. Hoàn thành trọn vẹn T255 và T256-part-B.
- **Kiểm chứng**: Kiểm tra qua `verify-minimal.mjs` cho các thao tác admin: mở/đóng user drawer bằng Escape, đo computed contrast của text chính sách, kiểm tra accessible names của combobox simulator, kiểm tra overflow bảng ở 390 px.

---

### Gói 6 — Hồ sơ Kiểm chứng Phase 7 Đầy đủ, Visual Regression Đa Viewport & Kịch bản Demo
- **Mục tiêu**: Hoàn thiện toàn bộ test suite Phase 7, tạo bộ visual baseline mới cho Phase 7 (1440, 1024, 390 px), chạy hồi quy chức năng với R08, và chuẩn bị kịch bản diễn tập demo.
- **Phạm vi chi tiết**:
  1. **Phase 7 Full Verification Suite (T254, T261, T262)**:
     - Mở rộng script runner Phase 7 (`work/phase7/run-phase7-verification.mjs`) với đầy đủ test specs (`e2e/phase7/*.spec.ts`).
     - Chạy kiểm tra ma trận 3 viewport: 1440×900, 1024×768, 390×844 px trên toàn bộ 17 nhóm màn hình, xác nhận không có document-level overflow.
     - Tạo bộ snapshot visual baseline mới cho Phase 7 trong `e2e/phase7-snapshots/`.
  2. **Hồi quy Chức năng với Runner R08**:
     - Chạy lại runner R08 Phase 6 để chứng minh 100% test chức năng (auth, admin, documents, chat logic) không bị hồi quy.
     - Ghi nhận và phân tích các diff hình ảnh trong `visual.spec.ts` như các cập nhật visual có chủ đích của Phase 7, lập báo cáo đối chiếu ảnh trước/sau.
  3. **Kịch bản Demo Tinh chỉnh (T259, T264)**:
     - Soạn thảo tài liệu kịch bản demo tất định trên dữ liệu synthetic:
       * Luồng 1 (Nhân viên tác nghiệp): Login căn giữa $\rightarrow$ Chuyển cảnh 600 ms $\rightarrow$ Chat hỏi quy trình $\rightarrow$ Mở Drawer xem nguồn trích dẫn $\rightarrow$ Tạo tình huống nghiệp vụ $\rightarrow$ Đăng xuất chuyển cảnh ngược.
       * Luồng 2 (Quản trị viên): Đăng nhập Admin $\rightarrow$ Tab Quản trị $\rightarrow$ Xem chỉ số & hàng chờ $\rightarrow$ Mở drawer phân quyền người dùng $\rightarrow$ Chạy mô phỏng quyền $\rightarrow$ Phê duyệt ủy quyền.
- **File dự kiến tác động**:
  - `work/phase7/run-phase7-verification.mjs`
  - `work/phase7/phase7-manifest.json`
  - `e2e/phase7/*.spec.ts`
  - Thư mục snapshots baseline Phase 7 mới.
  - `docs/reviews/PHASE7_DEMO_SCRIPT.md`
- **Dependency**: Gói 2A đến Gói 5 hoàn tất. Hoàn thành T254, T257, T258, T261, T262, T259.
- **Tiêu chí nghiệm thu**: 100% test Phase 7 PASS; R08 functional PASS; baseline Phase 7 đầy đủ; kịch bản demo chạy trơn tru từng bước.

---

## 6. Rà soát Chi tiết Gói Đề xuất Triển khai Đầu tiên: Gói 2A

**Gói 2A** được chọn làm gói đầu tiên mở thực hiện vì các đặc tính vượt trội:

1. **Phạm vi hoàn toàn độc lập và không rủi ro bố cục**:
   - Chỉ bổ sung biến màu CSS trong `globals.css`, tạo ThemeProvider context, đưa component SVG icons V-Line và SVG mask logo vào dự án.
   - Không thay đổi bố cục trang login hiện tại, không thay đổi App Shell, không sửa chat hay admin.
2. **Có công cụ kiểm chứng trình duyệt thực tế đi kèm ngay lập tức (P7-REV02-01)**:
   - Đi kèm script `work/phase7/verify-minimal.mjs` cho phép đo lường trực tiếp trên trình duyệt Chrome headless:
     * Đo computed CSS color thực tế của `--color-muted` trên nền canvas và surface để xác nhận tỷ lệ tương phản $\ge 4.5:1$.
     * Kiểm tra class `.dark` được thêm/xóa đúng khi đổi theme.
     * Kiểm tra bảng console không xuất hiện bất kỳ lỗi CSP violation nào với `CSP_ENFORCE=true`.
3. **Giải quyết dứt điểm rủi ro CSP Nonce và Flash FOUC (P7-REV02-03)**:
   - Tích hợp chuẩn xác nonce từ `src/proxy.ts` qua Async Server Component `layout.tsx`, kiểm chứng tự động trước khi triển khai các màn hình tiếp theo.
4. **Là điều kiện tiên quyết cho toàn bộ Phase 7**:
   - Nếu không có Design Tokens và ThemeProvider của Gói 2A, các gói sau (Login, Chat, Admin) không thể hiển thị đúng màu sắc và icon thương hiệu.

---

## 7. Điểm Còn Cần Quyết định Thật sự

Các quyết định thiết kế cốt lõi (nhận diện VietABank, icon A/V-Line, login căn giữa, chuyển cảnh 600 ms hai chiều, avatar menu, composer 102 px, animation 4 ô tác vụ, 7 mục admin refined, cơ chế lưu trữ theme cookie/localStorage, CSP nonce) **đã có giải pháp kỹ thuật hoàn chỉnh và không cần hỏi lại người dùng**.

**Chỉ còn 2 quyết định phê duyệt:**
1. **Phê duyệt Kế hoạch REV03**: Người dùng và Codex xác nhận kế hoạch REV03 đã khắc phục triệt để 4 findings của Codex review 03 và đồng thuận với lộ trình 6 gói triển khai (Gói 2A $\rightarrow$ Gói 2B $\rightarrow$ Gói 3 $\rightarrow$ Gói 4 $\rightarrow$ Gói 5 $\rightarrow$ Gói 6).
2. **Cấp quyền triển khai Gói 2A**: Người dùng ra lệnh cho phép bắt đầu thực thi Gói 2A trên môi trường dev local cô lập với cơ sở dữ liệu synthetic 15432, không sửa production, không sửa runner R08, không commit/push Git.

---

## 8. Bảng Rủi ro & Biện pháp Phòng ngừa

| # | Rủi ro nhận diện | Mức độ | Biện pháp kiểm soát & phòng ngừa |
|---|---|---|---|
| 1 | **Lỗi CSP violation khi inject inline theme script** | Trung bình | Đọc nonce trực tiếp qua `(await headers()).get('x-nonce')` trong `layout.tsx` theo hướng dẫn Next.js App Router; kiểm chứng tự động bằng `verify-minimal.mjs` với `CSP_ENFORCE=true`. |
| 2 | **FOUC (Flash of Unstyled Content) khi tải trang** | Thấp | Server Component đọc Cookie `vab_theme` và gán class `.dark` trực tiếp lên thẻ `<html>` ngay từ phía server trước khi stream HTML về client. |
| 3 | **Diff visual ngoài dự kiến làm rớt test cũ** | Thấp | Tách riêng visual snapshots của Phase 7 sang thư mục riêng; runner R08 chỉ kiểm tra tính toàn vẹn chức năng; ghi nhận các diff ảnh là thay đổi có chủ đích của Phase 7. |
| 4 | **Đăng xuất chuyển cảnh trước khi server hủy phiên** | Thấp | Ràng buộc animation chuyển cảnh ngược 600 ms chỉ kích hoạt sau khi API `/api/auth/logout` trả về HTTP 303 Redirect; có nhánh hiển thị lỗi nếu API thất bại. |
| 5 | **Tràn bảng admin trên màn hình mobile hẹp** | Thấp | Bọc toàn bộ bảng admin trong container cuộn ngang tự thân (`overflow-x: auto`), kiểm tra document-level overflow = 0 ở 390 px và 320 px. |

---

## 9. Danh mục Nguồn tham chiếu & Hash Chính xác

1. **Văn bản review và khảo sát Phase 7**:
   - `docs/reviews/PHASE7_BATCH06_PLAN_CODEX_REVIEW_03.md` (Codex review 03 — CHANGES REQUESTED).
   - `docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV02.md` (Bản thảo REV02 — SHA256: `1A4CCDC19898E8AF322419729A861EFB34E62374B60C73F76643FCA585CFFA95`).
   - `docs/reviews/PHASE7_UI_DESIGN_ALIGNMENT_01.md` (Đối chiếu hướng thiết kế đã chốt — SHA256: `E957E24A2E10DF926677BF3BF79C4C4E0B9D7105586A37664DA8210780325DE6`).
   - `docs/reviews/PHASE7_BATCH06_PACKAGE01_REPORT.md` (Báo cáo khảo sát runtime Gói 1 — SHA256 chính xác: `5F7D514CFF0481040BE7AC8A57AB639F44ED4B5B26ADC2FFB8535BB1B77290D3`).
   - `docs/reviews/PHASE7_BATCH06_RUNTIME_INVENTORY_01.md` (Kiểm kê runtime 17 nhóm màn hình).
   - `docs/reviews/PHASE7_BATCH06_GLOSSARY_DRAFT_01.md` (Dự thảo Glossary nhãn tiếng Việt).
   - `docs/reviews/PHASE7_VERIFICATION_PROFILE_SPEC_DRAFT_01.md` (Đặc tả hồ sơ kiểm chứng Phase 7).
2. **Bộ bản mẫu thiết kế**:
   - `docs/design-explorations/vab-icons/login-centered.html` (Bản cơ sở đã duyệt).
   - `docs/design-explorations/vab-icons/login-refined.html` (Bản tinh chỉnh và thiết kế admin).
   - `docs/design-explorations/vab-icons/README.md` & `REFINEMENT.md`.
   - `docs/design-explorations/vab-icons/refined-preview.css`, `chat-preview.css`, `admin-preview.css`.
   - `docs/design-explorations/vab-icons/chat-preview.js`, `admin-preview.js`.
3. **Hồ sơ quản lý dự án & Quy chuẩn**:
   - `node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md` (Tài liệu CSP & Nonce Next.js).
   - `src/proxy.ts` (Kiến trúc CSP header và nonce hiện có).
   - `docs/reviews/PHASE6_GATE.md` và `PHASE6_GATE.json` (§12 User Acceptance).
   - `docs/reviews/PHASE6_PROTOTYPE_ACCEPTANCE_2026-10-30.md`.
   - `docs/CURRENT_STATE.md` và `docs/EXECUTION_BACKLOG.md`.
   - `AGENTS.md` (Quy tắc Next.js và frozen files).

---

## 10. Bảo toàn và Xác nhận Trạng thái

- Quá trình soạn thảo kế hoạch REV03 hoàn toàn là thao tác tạo tài liệu mới tại `D:\VAB AI\docs\reviews\PHASE7_BATCH06_PLAN_DRAFT_REV03.md`.
- Các file tài liệu cũ (`REV01`, `REV02`, `PACKAGE01_REPORT`, `GATE`, `CURRENT_STATE`, `EXECUTION_BACKLOG`) được giữ nguyên vẹn, không bị ghi đè hay sửa đổi.
- Không sửa code ứng dụng, không sửa test, không cài đặt thêm package, không chạy máy chủ, không chạm cơ sở dữ liệu.
- Dừng lại sau khi xuất bản tài liệu REV03 để Codex review độc lập và chờ chỉ thị tiếp theo từ người dùng.

---
