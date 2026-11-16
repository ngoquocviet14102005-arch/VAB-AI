# PHASE 7 · Đợt 06 — Kế hoạch đề xuất tích hợp thiết kế UI/UX và lộ trình thực thi — REV02

> **DRAFT — kế hoạch đề xuất tích hợp thiết kế UI/UX đã chốt; chưa sửa code ứng dụng, chưa chạy test/build/server, chưa được phép triển khai các gói công việc tiếp theo.**

**Mã nhiệm vụ**: VAB-AI-P7-DESIGN-ALIGNMENT-48271 (REV02 kế thừa VAB-AI-P7-T252-BATCH06-PLAN-01)  
**Ngày lập**: 30/10/2026 · **Người soạn**: Claude · **Trạng thái**: Chờ Codex review độc lập và chỉ thị từ người dùng.  

---

## Tóm tắt mục đích REV02

Bản REV02 được nâng cấp toàn diện từ REV01 dựa trên:
1. **Định hướng thiết kế UI/UX đã chốt**: Tích hợp đầy đủ các đặc tả từ cuộc thảo luận "Định hướng cải thiện UI/UX" (`01a18010-0fe6-79a1-bdfe-e80ebad63bba`), bộ bản mẫu [login-centered.html](<D:/VAB AI/docs/design-explorations/vab-icons/login-centered.html>) (bản cơ sở đã duyệt), [login-refined.html](<D:/VAB AI/docs/design-explorations/vab-icons/login-refined.html>) (bản tinh chỉnh và thiết kế admin), cùng các tài liệu đi kèm [README.md](<D:/VAB AI/docs/design-explorations/vab-icons/README.md>), [REFINEMENT.md](<D:/VAB AI/docs/design-explorations/vab-icons/REFINEMENT.md>) và [PHASE7_UI_DESIGN_ALIGNMENT_01.md](<D:/VAB AI/docs/reviews/PHASE7_UI_DESIGN_ALIGNMENT_01.md>).
2. **Kế thừa kết quả khảo sát Gói 1**: Giữ nguyên toàn bộ 5 phát hiện chất lượng runtime từ [PHASE7_BATCH06_PACKAGE01_REPORT.md](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PACKAGE01_REPORT.md>) (P7-G1-01 đến P7-G1-05) làm tiêu chuẩn nghiệm thu bắt buộc.
3. **Chuyển dịch trọng tâm kế hoạch**: Thay vì chỉ sửa lỗi nhỏ (nhãn enum, history 503, contrast) trên giao diện cũ, kế hoạch Phase 7 chuyển thành lộ trình tích hợp hệ thống thiết kế hoàn chỉnh: Theme Sáng/Tối/Hệ thống, Đăng nhập căn giữa + chuyển cảnh 600 ms hai chiều, App Shell & Avatar Menu, Chat Workspace cân đối (cột 760 px, composer thu gọn ~102 px, animation 4 ô tác vụ), và đồng bộ 7 mục Admin theo bản mẫu refined.
4. **Phân định rõ ràng bản mẫu**:
   - `login-centered.html` là **bản cơ sở đã duyệt** (baseline approved) cho bố cục login căn giữa, logo mask, dynamic greeting Việt Nam, theme switcher và chuyển cảnh login-to-chat.
   - `login-refined.html` là **bản tinh chỉnh** chứa các cập nhật mới nhất (bỏ mũi tên nút đăng nhập, bỏ ambient kicker, bỏ tagline thừa, composer 102 px, bỏ mũi tên chéo) và **bản mẫu thiết kế 7 màn Admin**. Các chi tiết của Admin là định hướng thiết kế giao diện, không tuyên bố mọi chi tiết runtime/dữ liệu mẫu đã được ngân hàng nghiệm thu.
   - Giữ nguyên logic nghiệp vụ thật: Không sao chép auth giả, toolbar thử nghiệm hoặc dữ liệu tĩnh từ bản mẫu vào ứng dụng.

---

## 0. Nền hiện hành và Ranh giới bảo toàn

1. **Gate Phase 6**: Đã đóng theo quyết định người dùng ngày 30/10/2026 tại phạm vi prototype trên dữ liệu synthetic (`PHASE6_PROTOTYPE_ACCEPTANCE_2026-10-30.md`, `PHASE6_GATE.md` §12). Runner R08 ACCEPTED với 34 định danh chuẩn. Các giới hạn đã ghi nhận: staging/production PENDING / NOT-LIVE-VALIDATED; upload/AI/embeddings/ClamAV thật chưa kiểm chứng ở production; nguyên nhân lỗi stability cũ và warning stream r04 chưa rõ.
2. **Phase 7**: Đã thực hiện xong **Gói 1 (Khảo sát runtime và kiểm kê)** theo cấp phép riêng (`PHASE7_PACKAGE01_AUTHORIZATION_2026-10-30.md`). Các gói triển khai tiếp theo (Gói 2 đến Gói 6) **chưa được phép thực hiện**. Cờ `phase7_started` giữ nguyên `false`.
3. **Quy tắc Next.js**: Tuân thủ `RULE[d:\VAB AI\AGENTS.md]`, đọc kỹ tài liệu trong `node_modules/next/dist/docs/` trước khi chạm vào bất kỳ cấu hình hoặc file đặc biệt nào (`error.tsx`, `loading.tsx`, route handlers).
4. **Ranh giới lượt này**: Chỉ tạo duy nhất tài liệu REV02; không sửa code ứng dụng, không sửa bản mẫu thiết kế, không sửa test, baseline, runner R08, Gate hay backlog; không chạy dev server, browser hay build; sáu frozen files giữ nguyên.

---

## 1. Đối chiếu Bản mẫu Thiết kế với Component Ứng dụng Thật

### 1.1 Bảng phân tích hiện trạng và khoảng cách tích hợp

| Khu vực / Thành phần | Bản mẫu thiết kế (`login-centered` & `login-refined`) | Component ứng dụng thật (`src/`) | Khoảng cách cần tích hợp |
|---|---|---|---|
| **Màu sắc & Token Theme** | Bộ 6 token màu VietABank: Canvas `#f2f6fc`, Surface `#ffffff`, Ink `#142b4d`, Supporting text `#61718a`, Action `#1756a9`, Symbol `#ec2027` + Dark tokens tương ứng. Theme Sáng / Tối / Theo hệ thống. | `globals.css` và Tailwind dùng màu rải rác: `#F5F8FC`, `#102D5C`, `#E6EBF2`, `#98A2B3`. Chưa có Theme Provider toàn diện (chưa hỗ trợ dark/system). | Cần xây dựng Design Tokens tập trung trong CSS variables, hỗ trợ class `.dark`, Theme Provider đọc preference từ cookie/localStorage và đồng bộ OS. |
| **Nhận diện Logo** | Logo VietABank dùng SVG alpha mask tạo bằng `build-bank-logo-mask.mjs` từ file gốc `public/brand/vietabank-logo.png`; loại bỏ sạch viền chữ nhật xanh, giữ sắc nét biểu tượng đỏ và wordmark tự đổi màu theo theme. | `src/app/login/page.tsx` và `top-bar.tsx` dùng thẻ `next/image` trỏ tới `/brand/vietabank-logo.png` nguyên bản (có nền xanh hoặc viền bo góc). | Thay thế bằng component SVG mask sạch, không viền xanh, wordmark đổi màu theo theme sáng/tối. |
| **Màn hình Đăng nhập** | Bố cục căn giữa (Centered layout), thẻ đăng nhập 420 px cân đối; ambient geometry V-Line tĩnh/chuyển động nhẹ (1 chu kỳ); Lời chào tiếng Việt động theo giờ (`Asia/Ho_Chi_Minh`) cố định trong phiên; Ngày tháng tiếng Việt tự cập nhật mỗi phút; Nút "Đăng nhập" bỏ mũi tên; Nút Hỗ trợ mở `<dialog>` native; Bỏ tagline thừa. | `src/app/login/page.tsx` là dạng chia đôi màn hình (Split-screen: panel trái màu xanh `#102D5C` với slogan, panel phải màu trắng chứa `LoginForm`). Nút submit có icon mũi tên. Lời chào chưa có ở login. | Chuyển toàn bộ `/login` sang layout căn giữa, bỏ split-screen, tích hợp dynamic greeting, help dialog, bỏ mũi tên nút submit và ambient kicker. |
| **Chuyển cảnh Đăng nhập / Đăng xuất** | Thành công: Login trượt sang trái, Chat trượt vào từ phải (600 ms, shared easing). Đăng xuất: Chat trượt sang phải, Login trượt từ trái vào (600 ms). Hỗ trợ `prefers-reduced-motion` (chuyển tức thì không trượt). | Hiện tại chuyển trang mặc định của Next.js (`redirect("/app")` hoặc `router.push`). Đăng xuất là form POST chuyển hướng tại `/app/settings`. Không có chuyển cảnh cảnh quan (scene transition). | Xây dựng cơ chế scene-transition hai chiều tại tầng layout/root, chỉ kích hoạt khi API auth trả về 200 thật. Đăng xuất kích hoạt chuyển cảnh ngược lại. |
| **Thanh điều hướng (App Shell & Sidebar)** | Sidebar thương hiệu VAB AI, icon bộ A / V-Line, nút "Cuộc hội thoại mới", chỉ dấu trượt (sliding marker) 240 ms theo mục active, mục "Gần đây" thu gọn được. Sidebar thu gọn 320 ms mượt mà. | `app-sidebar.tsx` dùng icon Lucide (`MessageSquare`, `FolderGit2`…), navigation link tĩnh, "Cài đặt" nằm trong menu chính, danh sách gần đây chưa có animation trượt. Đã có skip-link (`app-shell.tsx:24`). | Thay icon Lucide bằng bộ V-Line SVG, bổ sung sliding nav indicator, chuyển Cài đặt ra menu avatar, hỗ trợ thu gọn 320 ms chuẩn. |
| **Menu Tài khoản (Avatar Account Menu)** | Avatar "AN" ở đáy sidebar (desktop) hoặc góc trên bên phải (mobile). Click mở popup menu nổi bên ngoài: thông tin nhân viên, nút "Cài đặt" (mở Settings drawer bên phải) và nút "Đăng xuất" (chuyển cảnh ngược). | `top-bar.tsx` hiển thị tên người dùng và vai trò dạng badge tĩnh. Không có popup menu avatar. Muốn đăng xuất người dùng phải vào trang `/app/settings`. | Tạo component `AccountMenu` gắn vào avatar ở sidebar đáy (desktop) và top-bar (mobile). Hỗ trợ Escape, click-outside, phím mũi tên. |
| **Ngăn kéo Cài đặt (Settings Drawer)** | Drawer trượt từ phải (520 px / 380 px mobile, 320 ms), chọn theme Sáng/Tối/Hệ thống và bật/tắt giảm chuyển động. Không rời khỏi ngữ cảnh làm việc hiện tại. | `/app/settings` là một trang web riêng biệt (`page.tsx`), làm mất ngữ cảnh chat khi người dùng muốn đổi cấu hình hoặc đăng xuất. | Chuyển chức năng cài đặt giao diện thành drawer bên phải mở từ menu avatar. Giữ trang `/app/settings` làm fallback hoặc đồng bộ component drawer. |
| **Chat Workspace (Màn chào & Tác vụ)** | Cột đọc chuẩn `760px` căn giữa. Biểu tượng chữ ký Trợ lý SVG. Lời chào "Hôm nay bạn cần hỗ trợ gì?". Bốn ô tác vụ V-Line (Tra cứu quy trình, Tóm tắt tài liệu, Phân tích tình huống, So sánh văn bản) có animation so le (stagger 40 ms), hover nhấc 3 px, icon dịch 2 px, press feedback. | `chat-workspace.tsx` dùng `DynamicGreeting` cũ, 4 quick actions dạng thẻ ngang dùng icon Lucide (`Search`, `FileText`…), không thẳng hàng với composer, không có stagger animation, hover cơ bản. | Thay 4 ô tác vụ bằng bộ thẻ V-Line, căn chỉnh độ rộng 760 px, bổ sung hiệu ứng hover/lift/press và stagger entry, hỗ trợ reduced-motion. |
| **Hộp soạn thảo (Chat Composer)** | Chiều cao thu gọn ~102 px (single row textarea min-height 36 px, padding gọn), nút gửi tròn 40 px, bỏ tagline thừa. Nằm ngay dưới 4 ô tác vụ khi bắt đầu (760 px), tự chuyển xuống đáy khi có tin nhắn. | `chat-workspace.tsx` có composer cố định ở đáy màn hình ngay cả khi chưa có tin nhắn; chiều cao >130 px do có hàng toolbar đính kèm file và nút "Nghiên cứu sâu (chưa khả dụng)". | Tái cấu trúc composer theo bản refined: chiều cao 102 px, vị trí động (dưới tác vụ khi empty, chuyển xuống đáy khi thread active), bỏ tagline thừa. |
| **Ngăn kéo Nguồn (Source Drawer)** | Drawer trượt từ phải (320 ms), tab Trích đoạn / Thông tin tài liệu có thanh trượt underline, hỗ trợ Escape và khôi phục focus. | `source-viewer.tsx` là component ngăn kéo trượt, nhưng style chưa đồng bộ hệ màu và typography của bản refined. | Cập nhật style `source-viewer.tsx` theo token màu mới, hiệu ứng trượt tab và semantics trợ năng. |
| **7 màn hình Quản trị (Admin)** | Bản mẫu refined: Khung 1120 px, tab ngang chuyển nhanh. Tổng quan (dải 4 chỉ số, hàng chờ duyệt); Tổ chức (cây gập/mở); Người dùng, Chính sách, Nhóm, Simulator, Ủy quyền đều có drawer chỉnh sửa 520 px bên phải; Bảng cuộn tự thân trên mobile. | 7 màn admin nằm ở các route con `/app/admin/...` dùng view component tương ứng. Dùng modal trôi nổi (chưa có role dialog chuẩn - P7-G1-03), chữ mờ `#98A2B3` (P7-G1-04), lộ enum thô (P7-G1-05), bảng dễ tràn mobile. | Đồng bộ giao diện 7 mục admin theo bản mẫu refined: chuyển modal thành drawer bên phải 520 px, chuẩn hóa tab ngang, cuộn nội bộ cho bảng mobile, giải quyết triệt để 5 findings Gói 1. |

---

### 1.2 Phân nhóm chi tiết thành phần

#### Nhóm A: Phần đã có (Logic nghiệp vụ thật — BẢO TOÀN NGUYÊN TRẠNG)
- Hệ thống xác thực thật: Quản lý session, cookies, CSRF/Origin validation, route guards, mã lỗi đăng nhập (`invalid_credentials`, `rate_limited`, `invalid_input`, `service_unavailable`).
- Backend Chat: Engine streaming SSE, xử lý hội thoại, trích dẫn tài liệu, phản hồi trợ lý, tạo case từ hội thoại.
- Backend Admin: `adminService` kết nối cơ sở dữ liệu thật cho 7 nghiệp vụ quản trị (Overview stats, Org units, Users, Policies, Groups, Simulator 10 bước kiểm tra, Delegations với quy trình xét duyệt).
- Các API routes admin với cơ chế bắt lỗi an toàn `handleAdminApiError`.
- Skip-link trợ năng đã có sẵn trong `app-shell.tsx:24`.

#### Nhóm B: Phần cần tích hợp (Từ bản mẫu thiết kế vào ứng dụng thật)
- **Hệ thống Design Tokens**: Biến CSS cho màu sắc, typography (tối thiểu 12 px cho copy phụ), bán kính bo góc, đổ bóng.
- **Theme Engine**: Chế độ Sáng / Tối / Hệ thống, lưu trữ cookie + localStorage, loại bỏ flash trắng khi tải trang.
- **Bộ Icon V-Line**: Bộ SVG A / V-Line bản quyền thương hiệu thay thế cho icon Lucide.
- **SVG Logo Stencil Mask**: Tách nền sạch cho logo VietABank, đổi màu chữ theo theme.
- **Màn hình Đăng nhập Căn giữa**: Layout trung tâm, ambient geometry nhẹ, dynamic greeting giờ Việt Nam (`Asia/Ho_Chi_Minh`), help dialog native, không mũi tên nút đăng nhập.
- **Chuyển cảnh Scene-Transition 600 ms**: Chuyển cảnh hai chiều giữa Login và Chat/App sau xác thực thật.
- **App Shell & Avatar Menu**: Thu gọn sidebar 320 ms, sliding nav marker, popup menu avatar ở đáy sidebar/topbar chứa Cài đặt và Đăng xuất.
- **Settings Drawer**: Ngăn kéo cài đặt trượt từ phải (Theme & Reduced Motion).
- **Chat Welcome & Task Grid**: Cột 760 px cân đối, 4 thẻ tác vụ V-Line có animation hover lift 3 px, nudge 2 px, stagger entry 40 ms.
- **Chat Composer Thu gọn**: 102 px, textarea 1 dòng tự co giãn, vị trí linh hoạt (dưới tác vụ khi trống, xuống đáy khi có tin).
- **7 mục Admin Refined**: Đồng bộ bố cục 1120 px, dải chỉ số 4 ô, hàng chờ phê duyệt, drawer chỉnh sửa 520 px bên phải, bảng cuộn tự thân trên mobile.
- **Chất lượng Gói 1**: Giải quyết triệt để 5 findings runtime (P7-G1-01, P7-G1-02, P7-G1-03, P7-G1-04, P7-G1-05).

#### Nhóm C: Phần chưa có thiết kế cụ thể trong bản mẫu (Kế thừa hệ thống thiết kế)
- **Kho tri thức (`/app/knowledge`)**: Kế thừa token màu, font chữ, icon V-Line, chuẩn hóa độ tương phản và trạng thái rỗng/lỗi.
- **Tài liệu Governance (`/app/documents` - 1363 dòng)**: Giữ nguyên toàn bộ logic phân tích/upload/chính sách; kế thừa token màu, bảng dữ liệu và drawer pattern.
- **Quản lý tình huống (`/app/cases`)**: Kế thừa token màu và typography; đồng bộ ngăn kéo chi tiết tình huống theo chuẩn drawer bên phải.
- **Lịch sử hội thoại (`/app/history`)**: Kế thừa layout chung, bổ sung trạng thái lỗi tách biệt với rỗng và nút Thử lại (sửa P7-G1-01).
- **Trang Kiểm toán (`/app/audit`)**: Giữ nguyên trạng thái placeholder có chủ đích; cập nhật copy tiếng Việt và diện mạo đồng bộ.
- **Trang Từ chối truy cập (`/app/forbidden`)**: Cập nhật giao diện cảnh báo thân thiện theo token mới; bổ sung nút quay lại trang chủ.

---

## 2. Tiêu chuẩn Chất lượng từ Khảo sát Runtime Gói 1

Toàn bộ 5 phát hiện từ `PHASE7_BATCH06_PACKAGE01_REPORT.md` là tiêu chuẩn nghiệm thu bắt buộc phải giải quyết xuyên suốt các gói triển khai:

1. **P7-G1-01 (History Error State)**: Khi API `/api/conversations` trả về lỗi (vd: 503 hoặc network error), UI phải hiển thị trạng thái lỗi rõ ràng kèm thông báo an toàn và nút "Thử lại", tuyệt đối không nuốt lỗi thành trạng thái "Chưa có lịch sử hội thoại".
2. **P7-G1-02 (Empty Accessible Names)**: Toàn bộ các ô nhập liệu, danh sách chọn (selects/comboboxes) tại Permission Simulator, Admin Users dialog, và ô tìm kiếm tại History/Delegations phải có nhãn truy cập hợp lệ (ưu tiên liên kết `htmlFor`/`id` hoặc thẻ `<label>` bọc ngoài, không bơm ARIA bừa bãi).
3. **P7-G1-03 (Dialog Semantics & Escape)**: Toàn bộ dialog/drawer (đặc biệt là dialog chỉnh sửa người dùng admin) phải sử dụng thẻ `<dialog>` native hoặc có semantics `role="dialog"`, `aria-modal="true"`, có tiêu đề liên kết qua `aria-labelledby`, đóng được bằng phím Escape, nút đóng có tên truy cập (`aria-label`), và bẫy/khôi phục focus đúng chuẩn.
4. **P7-G1-04 (Low Text Contrast)**: Loại bỏ triệt để việc dùng màu nhạt `#98A2B3` và `#94A3B8` cho văn bản nội dung. Thay thế bằng design token chuẩn (`#61718a` hoặc `#475467`) đảm bảo tỷ lệ tương phản tính toán $\ge 4.5:1$ trên nền trắng `#ffffff` và nền canvas `#f2f6fc`.
5. **P7-G1-05 (Technical Enums & Provenance Copy)**: Không hiển thị chuỗi kỹ thuật thô (`OFFICIAL_SKELETON`, `PILOT_DEMO`, `[PILOT]/[SKELETON]`) cho người dùng cuối. Áp dụng bảng thuật ngữ (Glossary) tiếng Việt chuẩn hóa, giữ nguyên giá trị enum dưới tầng API/DB.

---

## 3. Đối chiếu Dependency Backlog và Đề xuất Thứ tự Thực thi

### 3.1 Ràng buộc hiện tại trong Execution Backlog
Chuỗi nhiệm vụ Phase 7 trong `docs/EXECUTION_BACKLOG.md`:
$$\text{T251} \rightarrow \text{T252} \rightarrow \{\text{T253}, \text{T254}, \text{T259}\} \rightarrow \text{T255} \rightarrow \text{T256} \rightarrow \{\text{T257}, \text{T258}, \text{T260}\} \rightarrow \text{T261} \rightarrow \text{T262}$$
- **T255**: Tinh chỉnh trạng thái, simulator & delegation UX (Đợt 07, phụ thuộc T253).
- **T256**: Tinh chỉnh chat & thống nhất nhãn tiếng Việt (Đợt 07, phụ thuộc T255).
- **T257**: Rà soát tiếp cận nội bộ (ARIA, focus, contrast) (Đợt 06/07, phụ thuộc T256).
- **T258**: Xác minh responsive 1440, 1024, 390 (Đợt 06/07, phụ thuộc T256).

### 3.2 Phân tích điểm bất hợp lý kỹ thuật nếu làm máy móc theo backlog
Nếu triển khai máy móc theo thứ tự T255 trước T256:
- T255 yêu cầu tinh chỉnh Simulator và Delegation (màn Admin) TRƯỚC KHI T256 làm Chat và Shell!
- Trong kiến trúc giao diện người dùng, 7 màn Admin nằm bên trong App Shell và dùng chung Theme/Design Tokens với Login và Chat. Nếu làm Admin trước Shell và Chat, chúng ta sẽ phải dựng giao diện admin trên nền Shell cũ (chưa có theme, chưa có icon V-Line, chưa có layout chuẩn), sau đó đến T256 lại phải đập đi sửa lại App Shell!

### 3.3 Đề xuất phân chia gói theo trình tự công nghệ (Engineering Flow)
Để tôn trọng backlog mà không gây lãng phí kỹ thuật, đề xuất phân rã công việc thành 5 gói tiếp theo (Gói 2 đến Gói 6) theo đúng nguyên tắc:
$$\text{Nền tảng (Tokens/Theme)} \rightarrow \text{Login/Shell/Avatar} \rightarrow \text{Chat Workspace} \rightarrow \text{Admin \& Nghiệp vụ} \rightarrow \text{Kiểm chứng}$$

Ánh xạ tương thích với backlog:
- **Gói 2** (Nền tảng Theme, Tokens & Error State): Xử lý phần nền tảng của T253/T255; giải quyết P7-G1-01 và P7-G1-04.
- **Gói 3** (Login Centered, App Shell, Avatar Menu & Chuyển cảnh): Xử lý phần khung của T256 và App Shell.
- **Gói 4** (Chat Workspace Refined & Task Animation): Hoàn thành phần Chat của T256.
- **Gói 5** (Đồng bộ 7 mục Admin & Màn hình nghiệp vụ): Hoàn thành toàn diện T255 (Simulator/Delegation UX) và chuẩn hóa nhãn tiếng Việt (T256 Glossary).
- **Gói 6** (Hồ sơ kiểm chứng Phase 7, Responsive, Accessibility & Demo): Hoàn thành T254, T257, T258, T261, T262, T259.

*Lưu ý: Không tự ý sửa file `EXECUTION_BACKLOG.md`. Kế hoạch này ghi rõ đề xuất ánh xạ để người dùng và Codex phê duyệt.*

---

## 4. Chi tiết Các Gói Triển khai (Gói 1 đến Gói 6)

### Gói 1 — Khảo sát Runtime và Kiểm kê Hiện trạng (T252, T253, T254) — **ĐÃ HOÀN TẤT**
- **Trạng thái**: Đã thực hiện và đóng vào ngày 30/10/2026.
- **Kết quả đã nghiệm thu**:
  - Báo cáo khảo sát: `docs/reviews/PHASE7_BATCH06_PACKAGE01_REPORT.md` (SHA256: `955d8f63…`).
  - Bảng kiểm kê runtime: `docs/reviews/PHASE7_BATCH06_RUNTIME_INVENTORY_01.md`.
  - Dự thảo bảng thuật ngữ: `docs/reviews/PHASE7_BATCH06_GLOSSARY_DRAFT_01.md`.
  - Đặc tả hồ sơ kiểm chứng: `docs/reviews/PHASE7_VERIFICATION_PROFILE_SPEC_DRAFT_01.md`.
  - 5 phát hiện chất lượng được xác nhận tại runtime (P7-G1-01 đến P7-G1-05).

---

### Gói 2 — Nền tảng Design Tokens, Theme Switcher, Icon V-Line & Xử lý Trạng thái Cơ sở
> **ĐỀ XUẤT LÀ GÓI TRIỂN KHAI ĐẦU TIÊN (ĐỦ NHỎ, AN TOÀN, CẦN THIẾT CHO MỌI MÀN HÌNH)**

- **Mục tiêu**: Thiết lập nền tảng kiểu dáng (tokens), cơ chế đổi theme (Sáng/Tối/Hệ thống), bộ tài nguyên biểu tượng A / V-Line, mask logo VietABank sạch nền, đồng thời giải quyết ngay 2 phát hiện chất lượng cấp bách từ Gói 1 (P7-G1-01 và P7-G1-04).
- **Phạm vi chi tiết**:
  1. **Design Tokens & Contrast (P7-G1-04)**: Định nghĩa biến CSS trong `src/app/globals.css` cho bộ màu VietABank chuẩn: Canvas `#f2f6fc`, Surface `#ffffff`, Ink `#142b4d`, Supporting text `#61718a` (đạt tương phản $4.68:1 \ge 4.5:1$ trên nền canvas và $4.95:1$ trên trắng), Action `#1756a9`, Symbol `#ec2027` cùng dark mode tokens tương ứng (`--bg`, `--surface`, `--ink`, `--muted`, `--primary`, `--border`).
  2. **Theme Switcher Engine**: Xây dựng Theme Context/Hook gọn nhẹ hỗ trợ 3 chế độ (`light`, `dark`, `system`), lưu cookie + localStorage, tự động lắng nghe sự kiện `prefers-color-scheme`, chèn script head chống FOUC (Flash of Unstyled Content). Hỗ trợ `prefers-reduced-motion`.
  3. **Logo Stencil Mask**: Tích hợp helper SVG mask từ `build-bank-logo-mask.mjs` vào component hiển thị logo ngân hàng: loại bỏ hoàn toàn viền chữ nhật xanh, hiển thị biểu tượng đỏ chuẩn và chữ VIETABANK đổi màu tự động theo theme.
  4. **Bộ Icon A / V-Line**: Đưa các file SVG A / V-Line từ `docs/design-explorations/vab-icons/assets/` vào ứng dụng (tạo component SVG chuẩn cho: Trợ lý, Kho tri thức, Tình huống, Tóm tắt, Admin, So sánh văn bản).
  5. **Component Trạng thái Chuẩn & Sửa lỗi Lịch sử (P7-G1-01 & P7-G1-02 bước 1)**:
     - Bổ sung `ErrorState` vào `src/components/states.tsx` với icon cảnh báo, thông điệp tiếng Việt thân thiện và nút "Thử lại" (Retry).
     - Cập nhật `src/components/history-workspace.tsx`: Xóa bỏ các lệnh `.catch(() => {})` nuốt lỗi; phân tách rõ 3 trạng thái: Đang tải (`LoadingState`), Trống (`EmptyState` - "Chưa có lịch sử hội thoại"), và Lỗi (`ErrorState` - "Không thể tải lịch sử hội thoại" + nút Thử lại an toàn).
     - Bổ sung `aria-label` và nhãn native cho ô tìm kiếm trong `HistoryWorkspace` (giải quyết một phần P7-G1-02).
- **File dự kiến tác động**:
  - `src/app/globals.css` (tokens, theme variables, contrast tokens)
  - `src/components/theme-provider.tsx` (mới: quản lý theme context)
  - `src/components/brand/vab-logo.tsx` (mới: logo stencil mask)
  - `src/components/icons/v-line-icons.tsx` (mới: bộ icon V-Line)
  - `src/components/states.tsx` (thêm ErrorState)
  - `src/components/history-workspace.tsx` (sửa P7-G1-01, P7-G1-02)
  - `src/components/history-workspace.test.tsx` (unit test kiểm chứng trạng thái lỗi/rỗng/retry)
- **Dependency**: Gói 1 đã hoàn tất; thuộc nền tảng T253, chuẩn bị cho T255/T256.
- **Tiêu chí nghiệm thu (Quan sát được)**:
  - Chuyển đổi theme Sáng/Tối/Hệ thống tức thì, lưu lại sau khi reload, không flash trắng.
  - Tỷ lệ tương phản của văn bản phụ đạt $\ge 4.5:1$ theo kiểm tra tính toán và DOM render.
  - Khi mock API `/api/conversations` trả về 503, `HistoryWorkspace` hiển thị đúng thông báo lỗi và nút "Thử lại"; bấm Thử lại khi API hồi phục thì tải lại danh sách bình thường; không còn hiện tượng báo "Chưa có lịch sử hội thoại".
  - Ô tìm kiếm lịch sử có tên truy cập hợp lệ trong Chrome Accessibility tree.
  - Logo VietABank hiển thị sạch nền trên cả nền sáng và tối.
- **Kiểm chứng trên ứng dụng thật**:
  - Unit test / DOM test cho `ThemeProvider`, `HistoryWorkspace` (mock 200 list, 200 empty, 503 error, retry click).
  - Khảo sát headless đo computed CSS color trên nền thật.
  - Không chạy R08, không sửa runner cũ.

---

### Gói 3 — Đăng nhập Căn giữa, App Shell, Avatar Menu & Chuyển cảnh 600 ms Hai chiều
- **Mục tiêu**: Tích hợp giao diện đăng nhập căn giữa đã duyệt, cơ chế chuyển cảnh 600 ms hai chiều, khung ứng dụng (App Shell), thanh điều hướng thu gọn và menu tài khoản avatar.
- **Phạm vi chi tiết**:
  1. **Đăng nhập Căn giữa (`/login`)**:
     - Thay thế layout split-screen cũ tại `src/app/login/page.tsx` bằng bố cục centered panel 420 px từ `login-centered.html` / `login-refined.html`.
     - Ambient geometry V-Line tĩnh/chuyển động chậm (1 chu kỳ).
     - Lời chào tiếng Việt động theo giờ (`Asia/Ho_Chi_Minh`), cố định suốt phiên đăng nhập.
     - Ngày tháng tiếng Việt tự cập nhật mỗi phút độc lập.
     - Giữ nguyên các mã lỗi và logic xác thực thật trong `login-form.tsx`. Bỏ icon mũi tên trong nút Đăng nhập. Nút "Hỗ trợ đăng nhập" mở `<dialog>` trợ năng native (`#help-dialog`). Bỏ tagline thừa.
  2. **Cơ chế Chuyển cảnh Hai chiều (Scene Transition)**:
     - Đăng nhập thành công: Khi API POST `/api/auth/login` trả về 200, kích hoạt animation trượt màn hình login sang trái đồng thời chat/app trượt vào từ bên phải trong 600 ms (shared easing curve).
     - Đăng xuất: Khi chọn Đăng xuất từ menu avatar, kích hoạt animation trượt ngược lại (chat trượt sang phải, login trượt từ trái vào) trong 600 ms, xóa state phiên làm việc, giữ nguyên theme đã chọn.
     - Tôn trọng `prefers-reduced-motion`: Hoàn tất chuyển đổi ngay lập tức (0 ms), không trượt.
  3. **App Shell & Điều hướng (Sidebar)**:
     - Cập nhật `app-sidebar.tsx`: Sử dụng logo VietABank SVG mask, icon V-Line chuẩn, nút "Cuộc hội thoại mới", chỉ dấu trượt (sliding marker) 240 ms theo route active.
     - Chuyển "Cài đặt" ra khỏi menu chính; chuyển vào menu avatar.
     - Thu gọn sidebar (320 ms transition, chế độ chỉ hiện icon, nhãn ẩn an toàn, nút toggle rõ ràng).
     - Mobile menu: Drawer trượt từ trái kèm backdrop mờ, hỗ trợ Escape và bẫy focus. Giữ nguyên skip-link (`app-shell.tsx:24`).
  4. **Menu Avatar & Ngăn kéo Cài đặt**:
     - Avatar "AN" (hoặc tên viết tắt của người dùng thật từ session) đặt ở đáy sidebar (desktop) hoặc góc trên bên phải (mobile header).
     - Nhấn avatar mở popup menu: Tóm tắt thông tin người dùng, nút mở "Cài đặt", nút "Đăng xuất".
     - Popup menu mở nổi bên ngoài sidebar (không bị cắt khi sidebar thu gọn), hỗ trợ Escape, click outside, phím mũi tên.
     - Cài đặt mở ngăn kéo bên phải (Settings Drawer - 520 px desktop / full-width mobile, 320 ms): Chọn theme Sáng/Tối/Hệ thống và bật/tắt giảm chuyển động. Hỗ trợ Escape và khôi phục focus.
- **File dự kiến tác động**:
  - `src/app/login/page.tsx`, `src/components/login-form.tsx`
  - `src/components/login-scene-transition.tsx` (mới hoặc tích hợp vào layout root)
  - `src/components/app-shell.tsx`, `src/components/app-sidebar.tsx`, `src/components/top-bar.tsx`
  - `src/components/account-menu.tsx` (mới: avatar popup menu)
  - `src/components/settings-drawer.tsx` (mới: drawer cài đặt bên phải)
  - `src/components/dynamic-greeting.tsx` (đồng bộ logic múi giờ Việt Nam cố định phiên)
- **Dependency**: Gói 2 hoàn tất (Tokens, Theme, Icons, Logo mask).
- **Tiêu chí nghiệm thu**:
  - Giao diện đăng nhập căn giữa hoàn chỉnh ở 1440, 1024, 390 px.
  - Lời chào đúng khung giờ Việt Nam, không đổi khi chưa reload.
  - Chuyển cảnh 600 ms mượt mà khi đăng nhập thành công; chuyển cảnh ngược khi đăng xuất.
  - Avatar menu hoạt động chuẩn ở cả trạng thái sidebar mở rộng, thu gọn và trên mobile.
  - Drawer Cài đặt mở/đóng mượt mà, lưu theme và motion preference.

---

### Gói 4 — Chat Workspace Tinh chỉnh & Bốn ô Tác vụ Animation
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
     - Hỗ trợ `prefers-reduced-motion`: Bỏ qua hiệu ứng dịch chuyển, giữ phản hồi màu sắc nhẹ nhàng.
     - Nhấp vào ô tác vụ tự động điền câu hỏi mẫu vào composer và focus con trỏ.
  3. **Hộp soạn thảo Thu gọn (Refined Composer ~102 px)**:
     - Giảm chiều cao mặc định từ ~130 px xuống ~102 px.
     - Textarea 1 dòng (min-height 36 px) tự co giãn khi gõ nhiều dòng, padding 10px 14px.
     - Nút gửi hình tròn 40 px với icon mũi tên lên, tự kích hoạt khi có nội dung.
     - Loại bỏ các tagline phụ thừa thãi ("Phím Enter để gửi…") và các mũi tên chéo trang trí không cần thiết.
     - Giữ nguyên các chức năng đính kèm tệp nếu có, bố trí gọn gàng trong thanh công cụ mini.
  4. **Luồng Tin nhắn & Ngăn kéo Xem Nguồn (Source Viewer Drawer)**:
     - Tin nhắn người dùng và trợ lý hiển thị thoáng, khoảng cách dòng 1.8, font 15 px.
     - Cập nhật `source-viewer.tsx` thành dạng drawer trượt từ phải (320 ms) đồng bộ phong cách refined: tab Trích đoạn / Thông tin tài liệu có thanh trượt underline, hỗ trợ Escape, focus containment và khôi phục focus về chip trích dẫn nguồn ban đầu.
- **File dự kiến tác động**:
  - `src/components/chat-workspace.tsx`
  - `src/components/assistant-response.tsx`
  - `src/components/source-viewer.tsx`
  - CSS animation cho task cards và composer transition trong `globals.css`
- **Dependency**: Gói 3 hoàn tất (App Shell, Theme, Navigation). Thuộc T256.
- **Tiêu chí nghiệm thu**:
  - Màn hình chat trống cân đối hoàn hảo trong cột 760 px ở 1440, 1024, 390 px.
  - 4 ô tác vụ có animation hover/press/stagger mượt mà; tắt chuyển động khi bật reduced motion.
  - Composer cao ~102 px, chuyển vị trí trơn tru khi bắt đầu cuộc trò chuyện.
  - Drawer xem nguồn mở/đóng mượt mà, chuyển tab bằng phím mũi tên, đóng bằng Escape.

---

### Gói 5 — Đồng bộ 7 mục Admin theo Bản mẫu Refined & Các Màn hình Nghiệp vụ
- **Mục tiêu**: Tích hợp toàn diện thiết kế 7 mục Admin từ `login-refined.html` / `admin-preview.js`, áp dụng ngăn kéo chỉnh sửa 520 px bên phải, xử lý cuộn bảng mobile, và giải quyết triệt để các findings P7-G1-02, P7-G1-03, P7-G1-04, P7-G1-05 trên toàn bộ các màn hình nghiệp vụ.
- **Phạm vi chi tiết**:
  1. **7 Mục Quản trị Đồng bộ (Bố cục 1120 px & Thanh Tab ngang)**:
     - **Tổng quan (`/app/admin`)**: Dải 4 chỉ số nổi bật (Người dùng, Đơn vị tổ chức, Tài liệu, Ủy quyền chờ duyệt); Hàng chờ xem xét ủy quyền cấp bách; Tóm tắt phạm vi quản lý.
     - **Tổ chức (`/app/admin/organization`)**: Cây cơ cấu đơn vị có nút gập/mở phân cấp, thẻ chi tiết thông tin đơn vị bên cạnh. Thay thế nhãn enum thô `OFFICIAL_SKELETON`, `PILOT_DEMO` bằng thuật ngữ tiếng Việt chuẩn theo Glossary (sửa **P7-G1-05**).
     - **Người dùng (`/app/admin/users`)**: Bảng danh sách người dùng có ô tìm kiếm và bộ lọc đơn vị/vai trò; Thay thế modal trôi nổi cũ bằng **Ngăn kéo chỉnh sửa 520 px bên phải** (Admin Edit Drawer). Áp dụng thẻ `<dialog>` native hoặc `role="dialog"`, hỗ trợ Escape, nút đóng có `aria-label`, giải quyết triệt để **P7-G1-03**. Gắn `htmlFor`/`id` cho 4 select phân quyền (sửa **P7-G1-02**). Thay thế nhãn `[PILOT]/[SKELETON]` (sửa **P7-G1-05**).
     - **Chính sách Tài liệu (`/app/admin/policies`)**: Bảng chính sách, ngăn kéo chỉnh sửa bên phải. Thay thế toàn bộ chữ `#98A2B3` bằng token tương phản cao (sửa **P7-G1-04**).
     - **Nhóm Hạn chế (`/app/admin/restricted-groups`)**: Danh sách nhóm hạn chế và quản lý thành viên, thay thế chữ mờ trạng thái rỗng bằng token chuẩn (sửa **P7-G1-04**).
     - **Mô phỏng Quyền (`/app/admin/simulator`)**: Giao diện đánh giá quyền với 2 combobox có nhãn native rõ ràng (sửa **P7-G1-02**), hiển thị trực quan vết kiểm tra 10 bước và kết quả Cho phép / Từ chối rõ ràng.
     - **Ủy quyền (`/app/admin/delegations`)**: Bảng quản lý ủy quyền với các trạng thái rõ ràng (`ACTIVE`, `PENDING`, `EXPIRED`, `REVOKED`), ngăn kéo tạo/duyệt ủy quyền bên phải.
  2. **Tối ưu Bảng trên Mobile**:
     - Bọc toàn bộ bảng dữ liệu admin trong vùng chứa cuộn ngang tự thân (`overflow-x: auto`), đảm bảo không gây tràn tài liệu (document overflow = 0) ở 390 px và 320 px.
  3. **Đồng bộ Các Màn hình Nghiệp vụ Khác**:
     - **Kho tri thức (`/app/knowledge`)**: Áp dụng token màu mới, icon V-Line, chuẩn hóa focus và thông điệp lỗi embedding.
     - **Quản lý Tài liệu (`/app/documents`)**: Kế thừa token màu, typography và drawer style; giữ nguyên logic phân tích/governance hiện có.
     - **Quản lý Tình huống (`/app/cases`)**: Đồng bộ giao diện danh sách và ngăn kéo chi tiết case theo chuẩn 520 px.
     - **Trang Cài đặt (`/app/settings`)**: Giữ route server tĩnh nhưng cập nhật diện mạo đồng bộ với Settings Drawer.
     - **Trang Từ chối Truy cập (`/app/forbidden`)**: Bổ sung liên kết rõ ràng "Quay về trang chính" để tránh bẫy người dùng.
- **File dự kiến tác động**:
  - `src/components/admin/admin-nav-tabs.tsx`
  - `src/app/app/admin/page.tsx`
  - `src/components/admin/admin-drawer.tsx` (mới: ngăn kéo dùng chung 520 px cho admin)
  - `src/components/admin/org-tree-view.tsx` (sửa P7-G1-05)
  - `src/components/admin/users-admin-view.tsx` (sửa P7-G1-02, P7-G1-03, P7-G1-05)
  - `src/components/admin/document-policies-view.tsx` (sửa P7-G1-04)
  - `src/components/admin/restricted-groups-view.tsx` (sửa P7-G1-04)
  - `src/components/admin/permission-simulator-view.tsx` (sửa P7-G1-02)
  - `src/components/admin/delegations-view.tsx` (sửa P7-G1-04)
  - `src/components/knowledge-workspace.tsx`, `case-workspace.tsx`, `src/app/app/forbidden/page.tsx`
- **Dependency**: Gói 2 (Tokens, states), Gói 3 (Shell), Gói 4 (Chat, Drawers). Thuộc T255, T256.
- **Tiêu chí nghiệm thu**:
  - 7 mục admin đồng bộ hoàn hảo theo bản mẫu refined; tất cả thao tác sửa mở trong drawer 520 px bên phải, giữ nguyên ngữ cảnh nền.
  - Không còn chuỗi enum thô `OFFICIAL_SKELETON`/`PILOT_DEMO` hiển thị cho người dùng cuối.
  - Bảng dữ liệu không làm tràn ngang trang trên mobile (document overflow = 0 ở 390 px).
  - Khắc phục 100% các lỗi P7-G1-02 (accessible names), P7-G1-03 (dialog semantics & Escape), P7-G1-04 (contrast), P7-G1-05 (glossary).
  - Toàn bộ kết nối API và backend logic thật của admin hoạt động chính xác.

---

### Gói 6 — Hồ sơ Kiểm chứng Phase 7, Visual Regression Đa Viewport & Kịch bản Demo
- **Mục tiêu**: Xây dựng runner kiểm chứng Phase 7 độc lập (không chạm R08 Phase 6), đo đạc responsive 1440/1024/390 px, cập nhật visual baseline Phase 7, rà soát tiếp cận và chuẩn bị kịch bản demo hoàn chỉnh.
- **Phạm vi chi tiết**:
  1. **Hồ sơ Kiểm chứng Phase 7 Riêng (Phase 7 Verification Profile)**:
     - Thực hiện theo đúng đặc tả `docs/reviews/PHASE7_VERIFICATION_PROFILE_SPEC_DRAFT_01.md`: Tạo manifest định danh riêng cho Phase 7, tách biệt hoàn toàn khỏi 34 định danh của R08 Phase 6.
     - Tuyệt đối không nới lỏng timeout, không thêm `skip`, không sửa runner R08 đã đóng băng.
     - Đảm bảo cơ chế provenance, token vòng đời, dọn dẹp dữ liệu chính xác sau khi chạy.
  2. **Kiểm chứng Responsive & Accessibility**:
     - Kiểm tra toàn bộ màn hình ở 3 viewport: 1440×900, 1024×768, 390×844 px. Xác nhận không có lỗi tràn ngang, không che khuất nội dung, không mất điều khiển.
     - Kiểm tra điều hướng bàn phím: Tab đi qua các điều khiển theo thứ tự tự nhiên, `focus-visible` hiển thị rõ, phím Escape đóng tất cả các drawer và dialog.
     - Đo đạc tỷ lệ tương phản computed trên DOM render thật.
  3. **Visual Baseline Mới cho Phase 7**:
     - Tạo bộ snapshot baseline mới cho các màn hình đã tích hợp thiết kế (Login, Chat Empty, Chat Conversation, Source Drawer, Admin Overview, Admin Users Drawer, Mobile views).
     - Lưu trữ tại thư mục snapshot riêng của Phase 7, không ghi đè bất thường lên baseline cũ nếu không được phê duyệt.
  4. **Kịch bản Demo Tinh chỉnh (Hành trình tất định)**:
     - Luồng 1 (Nhân viên tác nghiệp): Đăng nhập căn giữa $\rightarrow$ Chuyển cảnh 600 ms $\rightarrow$ Chat hỏi quy trình $\rightarrow$ Xem trích dẫn nguồn bằng Drawer $\rightarrow$ Tạo tình huống nghiệp vụ $\rightarrow$ Đăng xuất chuyển cảnh ngược.
     - Luồng 2 (Quản trị viên): Đăng nhập Admin $\rightarrow$ Vào tab Quản trị $\rightarrow$ Xem chỉ số & hàng chờ $\rightarrow$ Mở drawer phân quyền người dùng $\rightarrow$ Chạy mô phỏng quyền 10 bước $\rightarrow$ Phê duyệt ủy quyền.
- **File dự kiến tác động**:
  - `work/phase7/run-phase7-verification.mjs` (mới: runner độc lập)
  - `work/phase7/phase7-manifest.json` (mới: manifest kiểm chứng)
  - `e2e/phase7/*.spec.ts` (mới: các bài test Phase 7)
  - Thư mục snapshots visual baseline mới.
  - `docs/reviews/PHASE7_DEMO_SCRIPT.md` (kịch bản demo chi tiết)
- **Dependency**: Gói 2–5 hoàn tất. Hoàn thành T254, T257, T258, T261, T262, T259.
- **Tiêu chí nghiệm thu**:
  - 100% test trong hồ sơ Phase 7 đạt PASS, `skipped = 0`, `flaky = 0`.
  - Bộ 34 test Phase 6 chạy lại qua R08 vẫn PASS nguyên vẹn (hồi quy an toàn).
  - Không có document overflow ở cả 3 viewport trên tất cả các màn hình.
  - Kịch bản demo chạy trơn tru, tất định trên dữ liệu synthetic.

---

## 5. Rà soát Chi tiết Gói Đề xuất Triển khai Đầu tiên: Gói 2

Nhằm đảm bảo tính an toàn, có thể kiểm soát và dễ dàng review độc lập bởi Codex cũng như phê duyệt bởi người dùng, **Gói 2** được chọn làm gói triển khai đầu tiên với các đặc tính sau:

1. **Phạm vi cô lập**: Chỉ tập trung vào cấu hình token màu CSS, theme context, các component hiển thị SVG (icons V-Line, logo mask), và chuẩn hóa component trạng thái `ErrorState` trong `states.tsx` kèm việc sửa lỗi `HistoryWorkspace`.
2. **Không gây xáo trộn bố cục lớn**: Chưa thay đổi layout split-screen của trang login, chưa thay đổi cấu trúc App Shell, chưa can thiệp vào luồng chat streaming hay các trang admin.
3. **Giải quyết dứt điểm 2 finding chất lượng ngay từ đầu**:
   - Khắc phục lỗi **P7-G1-01**: Tách trạng thái lỗi và bổ sung retry cho lịch sử hội thoại khi gặp 503.
   - Khắc phục lỗi **P7-G1-04**: Giải quyết tận gốc vấn đề màu chữ tương phản thấp bằng cách đưa token `#61718a` / `#475467` vào CSS variables.
4. **Tạo nền móng kỹ thuật vững chắc**: Tất cả các gói sau (Login, Chat, Admin) đều phụ thuộc vào bộ token màu và theme context này. Nếu không làm Gói 2 trước, các gói sau sẽ không có biến màu và icon để áp dụng.
5. **Dễ kiểm chứng và đánh giá**:
   - Kiểm chứng bằng unit test và DOM snapshot cục bộ cho `HistoryWorkspace` và `ThemeProvider`.
   - Kiểm tra mã màu tính toán bằng script headless không ghi đè dữ liệu.
   - Hoàn toàn không ảnh hưởng đến database, không cần mock phức tạp, thời gian chạy dưới 15 giây.

---

## 6. Điểm Còn Cần Quyết định Thật sự

Các quyết định thiết kế cốt lõi (nhận diện VietABank, icon A/V-Line, login căn giữa, chuyển cảnh 600 ms hai chiều, avatar menu, composer thu gọn 102 px, animation 4 ô tác vụ, 7 mục admin refined) **đã được chốt** trong tài liệu và thảo luận; không hỏi lại. 

Chỉ còn **các điểm kỹ thuật thực sự sau đây** cần thống nhất trước hoặc trong khi phê duyệt triển khai:

1. **Phê duyệt Kế hoạch REV02**: Người dùng và Codex xác nhận kế hoạch REV02 đã phản ánh đúng và đủ định hướng thiết kế UI/UX đã chốt, thay thế cho kế hoạch REV01 (vốn chỉ tập trung vào sửa lỗi nhỏ).
2. **Quyền triển khai Gói 2**: Cấp quyền mở thực hiện Gói 2 trên môi trường dev local cô lập với cơ sở dữ liệu synthetic 15432, không tác động đến production, không sửa runner R08, không commit/push Git.
3. **Cơ chế lưu trữ Theme Preference**: Đề xuất lưu trạng thái Sáng/Tối/Hệ thống vào cả Cookie (để Server-Side Rendering của Next.js đọc và render đúng class `.dark` ngay từ server) và `localStorage` (để đồng bộ tức thì ở client). Người dùng/Codex xác nhận phương án này.
4. **Đường thoát trên Màn hình Forbidden (`/app/forbidden`)**: Xác nhận việc thêm nút "Quay lại trang chính" trên màn hình từ chối truy cập (sẽ yêu cầu cập nhật assertion kiểm tra tiêu đề và nút trong `auth.spec.ts` ở gói sau đó mà không làm nới lỏng kiểm tra phân quyền).
5. **Xác nhận tính chất bản mẫu Admin**: Xác nhận thiết kế 7 mục admin trong `login-refined.html` là định hướng cấu trúc giao diện và trải nghiệm (bố cục, chỉ số, drawer bên phải, cuộn bảng mobile), còn toàn bộ logic nghiệp vụ, phân quyền và dữ liệu thực tế tiếp tục gắn chặt với backend `adminService` hiện có.

---

## 7. Rủi ro Nhận diện và Biện pháp Phòng ngừa

| # | Rủi ro nhận diện | Mức độ | Biện pháp kiểm soát & phòng ngừa |
|---|---|---|---|
| 1 | **Chuyển cảnh 600 ms bị giật hoặc xung đột với Next.js router** | Trung bình | Sử dụng CSS transition với `transform: translate3d` tận dụng tăng tốc phần cứng; chỉ kích hoạt chuyển cảnh sau khi có tín hiệu auth 200 thành công; hỗ trợ `prefers-reduced-motion` tắt chuyển cảnh ngay lập tức. |
| 2 | **FOUC (Flash of Unstyled Content) khi đổi Theme** | Thấp | Nhúng inline script nhỏ tại thẻ `<head>` trong `layout.tsx` đọc cookie/localStorage trước khi DOM vẽ lần đầu để gán ngay class `.dark`. |
| 3 | **Cập nhật nhãn tiếng Việt làm rớt assertions trong test Phase 6** | Trung bình | Ở Gói 2 và Gói 3, không đổi các chuỗi đang bị `auth.spec.ts` assert (như "Bạn không có quyền truy cập"). Khi triển khai Gói 5–6, cập nhật assertion đồng bộ với nhãn mới trong hồ sơ Phase 7, không nới lỏng kiểm tra. |
| 4 | **Drawer Admin bên phải che khuất bảng dữ liệu trên màn hình hẹp** | Thấp | Trên màn hình desktop ( $\ge 1024$ px), drawer rộng 520 px giữ lại ít nhất 500 px ngữ cảnh nền; trên mobile ( $<680$ px), drawer mở chiếm toàn màn hình kèm nút Đóng rõ ràng và hỗ trợ phím Escape. |
| 5 | **Bộ nhớ và độ ổn định E2E khi chạy test giao diện mới** | Trung bình | Sử dụng hồ sơ kiểm chứng Phase 7 độc lập, chạy tuần tự từng shard nhỏ, dọn dẹp tiến trình triệt để bằng `TreeTracker`, không chạy chung với runner R08 Phase 6. |

---

## 8. Danh mục Tài liệu Đầu vào Đã Tham chiếu

1. **Văn bản định hướng và khảo sát Phase 7**:
   - `docs/reviews/PHASE7_UI_DESIGN_ALIGNMENT_01.md` (Đối chiếu hướng thiết kế đã chốt).
   - `docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV01.md` (Bản thảo kế hoạch Đợt 06 lần 1).
   - `docs/reviews/PHASE7_BATCH06_PACKAGE01_REPORT.md` (Báo cáo khảo sát runtime Gói 1).
   - `docs/reviews/PHASE7_BATCH06_PACKAGE02_PROPOSAL_01.md` (Đề xuất gói tiếp theo lần 1).
   - `docs/reviews/PHASE7_BATCH06_RUNTIME_INVENTORY_01.md` (Kiểm kê runtime 17 nhóm màn hình).
   - `docs/reviews/PHASE7_BATCH06_GLOSSARY_DRAFT_01.md` (Bản thảo Glossary nhãn tiếng Việt).
   - `docs/reviews/PHASE7_VERIFICATION_PROFILE_SPEC_DRAFT_01.md` (Đặc tả hồ sơ kiểm chứng Phase 7 riêng).
2. **Bộ bản mẫu thiết kế**:
   - `docs/design-explorations/vab-icons/login-centered.html` (Bản cơ sở đã duyệt).
   - `docs/design-explorations/vab-icons/login-refined.html` (Bản tinh chỉnh và thiết kế admin).
   - `docs/design-explorations/vab-icons/README.md` (Lịch sử và mô tả bản mẫu).
   - `docs/design-explorations/vab-icons/REFINEMENT.md` (Đặc tả tinh chỉnh và brief admin).
   - `docs/design-explorations/vab-icons/refined-preview.css`, `chat-preview.css`, `admin-preview.css`.
   - `docs/design-explorations/vab-icons/chat-preview.js`, `admin-preview.js`.
3. **Hồ sơ quản lý dự án & Trạng thái nền**:
   - `docs/reviews/PHASE6_GATE.md` và `PHASE6_GATE.json` (§12 User Acceptance).
   - `docs/reviews/PHASE6_PROTOTYPE_ACCEPTANCE_2026-10-30.md`.
   - `docs/CURRENT_STATE.md` (Mục V17, V22, V23, V24).
   - `docs/EXECUTION_BACKLOG.md` (Nhiệm vụ T251 đến T265).
   - `AGENTS.md` (Quy tắc Next.js và frozen files).

---

## 9. Bảo toàn và Xác nhận Trạng thái

- Quá trình soạn thảo kế hoạch REV02 hoàn toàn là thao tác tạo tài liệu mới tại `D:\VAB AI\docs\reviews\PHASE7_BATCH06_PLAN_DRAFT_REV02.md`.
- Các file tài liệu cũ (`REV01`, `PACKAGE01_REPORT`, `GATE`, `CURRENT_STATE`, `EXECUTION_BACKLOG`) được giữ nguyên vẹn, không bị ghi đè hay sửa đổi.
- Không sửa code ứng dụng, không sửa test, không cài đặt thêm package, không chạy máy chủ, không chạm cơ sở dữ liệu.
- Dừng lại sau khi xuất bản tài liệu REV02 để Codex review độc lập và chờ chỉ thị tiếp theo từ người dùng.

---
