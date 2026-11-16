# Gemini Visual Realignment Report 01 — Đưa UI Thực tế về Bản duyệt Thiết kế

- **Task ID**: `VAB-AI-P7-UI-VISUAL-REALIGNMENT01`
- **Thời gian**: 05/11/2026, Asia/Saigon
- **Workspace**: `D:\VAB AI`
- **Mục tiêu**: Mở lại đánh giá hình thức UI theo phản hồi của người dùng; đối chiếu toàn diện giao diện thực tế với bản mẫu chuẩn từ box chat **“Định hướng cải thiện UI/UX”** (ID: `01a18010-0fe6-79a1-bdfe-e80ebad63bba`); sửa đổi trực tiếp các component thật và bàn giao bằng chứng hình ảnh so sánh song song (**reference / actual**) trong full shell.
- **Ràng buộc kỹ thuật**: Duy trì `gateEligible = false`; không kết nối cơ sở dữ liệu thật (5432 / 15432); không mở Gói 5–6; bảo toàn toàn bộ logic xác thực, phân quyền, CSP/sanitizer, native forms và giữ nguyên cây Git dirty.

---

## 1. Nguồn Thiết kế Làm Chuẩn & Quyết định Đã Chốt

Chúng tôi căn cứ trực tiếp vào các tài liệu và mã nguồn thiết kế được chỉ định:
1. **Tài liệu đối chiếu**: [`PHASE7_UI_DESIGN_ALIGNMENT_01.md`](file:///d:/VAB%20AI/docs/reviews/PHASE7_UI_DESIGN_ALIGNMENT_01.md).
2. **Bản mẫu cơ sở & tinh chỉnh**:
   - [`docs/design-explorations/vab-icons/login-centered.html`](file:///d:/VAB%20AI/docs/design-explorations/vab-icons/login-centered.html) (baseline ban đầu).
   - [`docs/design-explorations/vab-icons/login-refined.html`](file:///d:/VAB%20AI/docs/design-explorations/vab-icons/login-refined.html) (bản cập nhật mới nhất chứa các tinh chỉnh cụ thể).
   - Các tệp định dạng: `chat-preview.css`, `refined-preview.css`, `admin-preview.css`, `REFINEMENT.md`.
3. **Quy định typography chat**: Nội dung tin nhắn chat và composer sử dụng **Be Vietnam Pro, 16px, weight 400, line-height 1.6** (theo quyết định chốt trong chat triển khai; giữ nguyên ngoại lệ có chủ đích này cho vùng đọc tài liệu nghiệp vụ tiếng Việt).

---

## 2. Chi tiết Các Sai lệch Đã Khắc phục trên Component Thật

### 2.1. Ô tác vụ (4 Action Cards) và Icon V-Line ([`chat-workspace.tsx`](file:///d:/VAB%20AI/src/components/chat-workspace.tsx))
- **Sai lệch trước sửa**: Implementation cũ bọc icon trong ô nền tròn/vuông màu xanh nhạt 32px (`bg-[var(--halo)]/50`) và thu nhỏ icon còn 20px; card bị gắn thêm `shadow-sm` và `hover:shadow-md` làm nổi khối, sai khác hình thức phẳng của reference.
- **Đã khắc phục**:
  - Loại bỏ hoàn toàn khối nền 32px bọc ngoài icon.
  - Render icon V-Line trực tiếp kích thước chuẩn `size={28}` (28×30px, stroke `var(--blue)`).
  - Đưa bề mặt card về dạng phẳng (flat) với viền thanh thoát `border border-[var(--border)]`, bo góc chuẩn `rounded-[10px]`, chiều cao `min-h-[80px]` và padding `p-4`.
  - Hiệu ứng tương tác: card nâng nhẹ `translateY(-3px)` khi hover, `translateY(-1px)` khi nhấn (active); icon tịnh tiến nhẹ `translateX(2px)` (`group-hover:translate-x-0.5`) đúng chuẩn micro-motion 160ms của reference.

### 2.2. Nút gửi & Nút dừng (Send & Abort Buttons) ([`chat-workspace.tsx`](file:///d:/VAB%20AI/src/components/chat-workspace.tsx))
- **Sai lệch trước sửa**: Implementation diễn giải nút gửi và nút dừng thành hình tròn (`rounded-full`), không khớp CSS reference.
- **Đã khắc phục**:
  - Chuyển đổi toàn bộ nút Gửi (`chat-send`) và nút Dừng (`Square`) ở cả 2 trạng thái (empty state và thread state) sang hình vuông **bo góc 10px** (`rounded-[10px]`) kích thước chuẩn **40×40px** (`h-10 w-10`), hiệu ứng nhấn `active:scale-95`.

### 2.3. Chiều cao & Bố cục Composer ([`chat-workspace.tsx`](file:///d:/VAB%20AI/src/components/chat-workspace.tsx))
- **Đã khắc phục**:
  - Chiều cao mặc định của composer được thu gọn về khoảng **102px** ở trạng thái 1 dòng (textarea min-height 36px, padding `10px 14px`, bo góc `14px`, shadow `0 4px 18px rgba(16,45,92,0.06)`).
  - Duy trì font Be Vietnam Pro 16px/1.6; nút đính kèm tài liệu và nút nghiên cứu sâu (chú thích rõ "Chưa khả dụng") được sắp xếp gọn gàng ở thanh công cụ dưới.
  - Khi chưa có tin nhắn, cụm Welcome + 4 Cards + Composer được căn giữa cân đối theo trục dọc trong cột đọc 760px. Khi có tin nhắn, composer cố định ở đáy và thread cuộn độc lập.

### 2.4. Khung giao diện Full AppShell & Sidebar ([`app-shell.tsx`](file:///d:/VAB%20AI/src/components/app-shell.tsx), [`app-sidebar.tsx`](file:///d:/VAB%20AI/src/components/app-sidebar.tsx), [`top-bar.tsx`](file:///d:/VAB%20AI/src/components/top-bar.tsx))
- **Sai lệch trước sửa**: Các lượt kiểm thử cũ chỉ chụp fixture cô lập không có AppShell; sidebar dùng kích thước 256px / 76px; topbar dùng chiều cao 56px; nút thu gọn và avatar chưa khớp reference.
- **Đã khắc phục**:
  - **Sidebar**: Điều chỉnh kích thước mở về đúng **244px** (`w-[244px]`), thu gọn về đúng **78px** (`w-[78px]`), và mobile drawer đạt **285px** (`max-w-[calc(100%-34px)]`).
  - **Brand Header**: Header sidebar đạt chiều cao `h-[69px]`; hiển thị logo VietABank chuẩn (65×46px khi mở, 46×33px khi thu gọn), tên "VAB Intelligence" 13px font-bold và phụ đề "Trợ lý công việc nội bộ" 10px.
  - **Nút Cuộc hội thoại mới**: Chiều cao 41px, bo góc 9px, nền `#1756A9` có viền mờ `border-white/15`, font 12px font-medium.
  - **Vạch chỉ mục điều hướng (Active Marker)**: Chiều cao 42px, bo góc 8px, nền mờ `#ffffff14` với vạch cyan rộng 3px (`bg-[#38C6F4]`) ở mép phải.
  - **Avatar & Menu tài khoản ở đáy Sidebar**:
    - Nút profile bo góc 8px với Avatar AN 31×31px nền `#2766B2` chữ trắng, tên 12px, chức danh 10px `#adc4e3`.
    - Nút thu gọn menu `.chat-collapse` đạt chiều cao 32px, viền mờ `border-white/15`, chữ 10px `#bbcee6`.
  - **TopBar**: Chiều cao đạt chuẩn **min-height 65px**, padding `12px 24px`, tiêu đề 13px font-semibold. Trên mobile, avatar AN hiển thị ở góc trên bên phải (kích thước 33×33px).

### 2.5. Thanh Điều hướng Quản trị (Admin Nav Tabs) ([`admin-nav-tabs.tsx`](file:///d:/VAB%20AI/src/components/admin/admin-nav-tabs.tsx))
- **Sai lệch trước sửa**: Tab active dùng nền xanh đậm đặc (`bg-[#1756A9] text-white`) làm nặng giao diện.
- **Đã khắc phục**:
  - Chuyển sang phong cách chuẩn của `admin-preview.css`: tab active dùng nền nhẹ `var(--art-fill, #e2ecf9)` và chữ xanh `var(--blue, #1756a9)` font-semibold; tab inactive dùng màu chữ `var(--muted)` hover nhẹ; thanh tab có viền dưới và hỗ trợ cuộn mượt mà.

---

## 3. Ma trận Đối chiếu Bằng chứng Hình ảnh (Reference vs Actual)

Chúng tôi thiết lập harness chuyên dụng [`run-visual-probe.mjs`](file:///d:/VAB%20AI/work/phase7/ui-visual-realignment01/run-visual-probe.mjs) trong môi trường isolated No-DB, kết nối Playwright để chụp và đối chiếu trực tiếp giữa bản mẫu chuẩn ([`login-refined.html`](file:///d:/VAB%20AI/docs/design-explorations/vab-icons/login-refined.html)) và ứng dụng thật trên cùng viewport, theme và trạng thái:

| STT | Trạng thái & Viewport | Ảnh Reference (Bản duyệt) | Ảnh Actual (Component thật) | Đánh giá Mức độ Khớp |
| :---: | :--- | :--- | :--- | :--- |
| 1 | **Login Sáng (Desktop 1440×900)** | [`login-light-1440x900-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/login-light-1440x900-ref.png) | [`login-light-1440x900-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/login-light-1440x900-actual.png) | Khớp bố cục form giữa, logo ngân hàng, lời chào cố định, nút Đăng nhập không mũi tên. |
| 2 | **Login Tối (Desktop 1440×900)** | [`login-dark-1440x900-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/login-dark-1440x900-ref.png) | [`login-dark-1440x900-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/login-dark-1440x900-actual.png) | Khớp màu nền dark, độ tương phản chữ, viền input và logo. |
| 3 | **Login Mobile (390×844)** | [`login-mobile-390x844-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/login-mobile-390x844-ref.png) | [`login-mobile-390x844-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/login-mobile-390x844-actual.png) | Khớp card co giãn tự nhiên, không tràn ngang, các nút hỗ trợ hiển thị rõ. |
| 4 | **Login Lỗi (Error State)** | [`login-error-state-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/login-error-state-ref.png) | [`login-error-state-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/login-error-state-actual.png) | Khớp banner thông báo lỗi màu đỏ nhạt, viền đỏ, chữ rõ nét. |
| 5 | **Chat Empty (Desktop 1440×900)** | [`chat-empty-desktop-1440x900-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/chat-empty-desktop-1440x900-ref.png) | [`chat-empty-desktop-1440x900-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/chat-empty-desktop-1440x900-actual.png) | Khớp full shell: sidebar 244px, topbar 65px, trục đọc 760px, 4 action cards phẳng với icon V-Line trực tiếp, nút gửi vuông bo góc 10px. |
| 6 | **Chat Empty (Sidebar thu gọn 78px)** | [`chat-empty-sidebar-collapsed-1440x900-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/chat-empty-sidebar-collapsed-1440x900-ref.png) | [`chat-empty-sidebar-collapsed-1440x900-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/chat-empty-sidebar-collapsed-1440x900-actual.png) | Khớp sidebar 78px, logo 46×33px, các icon căn giữa, nút mở rộng menu. |
| 7 | **Chat Empty Tối (Desktop 1440×900)** | [`chat-empty-dark-1440x900-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/chat-empty-dark-1440x900-ref.png) | [`chat-empty-dark-1440x900-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/chat-empty-dark-1440x900-actual.png) | Khớp giao diện tối, màu sắc thương hiệu và bề mặt surface dark. |
| 8 | **Chat Empty Tablet (1024×768)** | [`chat-empty-tablet-1024x768-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/chat-empty-tablet-1024x768-ref.png) | [`chat-empty-tablet-1024x768-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/chat-empty-tablet-1024x768-actual.png) | Khớp độ co giãn không gian làm việc giữa sidebar và canvas. |
| 9 | **Chat Empty Mobile (390×844)** | [`chat-empty-mobile-390x844-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/chat-empty-mobile-390x844-ref.png) | [`chat-empty-mobile-390x844-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/chat-empty-mobile-390x844-actual.png) | Khớp mobile topbar với nút menu hamburger và avatar AN 33px bên phải. |
| 10 | **Chat Empty Sanity (320×650)** | [`chat-empty-sanity-320px-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/chat-empty-sanity-320px-ref.png) | [`chat-empty-sanity-320px-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/chat-empty-sanity-320px-actual.png) | Không tràn ngang, welcome và composer giữ đúng trật tự truy cập. |
| 11 | **Chat Thread State (Desktop 1440×900)** | [`chat-thread-desktop-1440x900-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/chat-thread-desktop-1440x900-ref.png) | [`chat-thread-desktop-1440x900-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/chat-thread-desktop-1440x900-actual.png) | Khớp tin nhắn người dùng và phản hồi trợ lý, composer cố định đáy. |
| 12 | **Account Menu Popup (Desktop 1440×900)** | [`account-menu-desktop-1440x900-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/account-menu-desktop-1440x900-ref.png) | [`account-menu-desktop-1440x900-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/account-menu-desktop-1440x900-actual.png) | Khớp popup 238px bo góc 12px, mục Cài đặt và Đăng xuất (chữ đỏ). |
| 13 | **Settings Drawer (Desktop 1440×900)** | [`settings-drawer-desktop-1440x900-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/settings-drawer-desktop-1440x900-ref.png) | [`settings-drawer-desktop-1440x900-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/settings-drawer-desktop-1440x900-actual.png) | Khớp drawer 400px bên phải, chọn theme kèm 2 theme sample, toggle chuyển động. |
| 14 | **Source Viewer Drawer (Desktop 1440×900)** | [`source-drawer-desktop-1440x900-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/source-drawer-desktop-1440x900-ref.png) | [`source-drawer-desktop-1440x900-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/source-drawer-desktop-1440x900-actual.png) | Khớp drawer 440px bên phải, 2 tabs Trích đoạn / Thông tin tài liệu với vạch trượt. |
| 15 | **Admin Overview (Desktop 1440×900)** | [`admin-overview-1440x900-ref.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/admin-overview-1440x900-ref.png) | [`admin-overview-1440x900-actual.png`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/admin-overview-1440x900-actual.png) | Khớp cấu trúc tabs quản trị thanh thoát, metric strip 4 ô, dữ liệu hiển thị rõ ràng. |

---

## 4. Kết quả Kiểm thử Kỹ thuật & Không Regression

Mặc dù mở rộng điều chỉnh visual trên các component thật, chúng tôi bảo đảm 100% các hợp đồng kỹ thuật và không làm gãy các kiểm thử hiện có:
1. **Kiểm tra kiểu dữ liệu (`tsc --noEmit`)**: **0 lỗi (Exit Code 0)**.
2. **Kiểm thử Component Unit (`vitest run src/components/`)**: **99/99 tests PASS** trên toàn bộ 14 test suite (bao gồm `chat-workspace.test.tsx`, `app-sidebar.test.tsx`, `account-menu.test.tsx`, `login-form.test.tsx`...).
3. **Kiểm thử Hồi quy Lifecycle (`audit-findings-regression.test.ts`)**: **18/18 tests PASS**.
4. **Lượt chạy Visual Harness Thực tế (Port 13026)**:
   - Thời gian thực thi: 67.3s.
   - Tests: **1/1 PASS** (`VISUAL-REALIGNMENT-01`).
   - Lỗi runtime: 0 page errors, 0 console errors, 0 CSP violations, 0 lifecycle errors.
   - Dọn dẹp tiến trình: Cả 2 tiến trình (`server` PID 15264 và `browser-worker`) đều được xác nhận chấm dứt sạch sẽ (`CONFIRMED_TERMINATED`), cổng 13026 giải phóng hoàn toàn, `auditClean = true`, mã thoát thực tế của hệ điều hành: **`0`**.

---

## 5. Danh mục Hồ sơ Bằng chứng & SHA-256 Manifest

Toàn bộ 54 tệp bằng chứng hình ảnh (cặp `-ref.png` và `-actual.png`) cùng bảng băm đã được lưu trữ tại [`docs/reviews/evidence/phase7-ui-visual-realignment01/`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/):
- **Bảng băm toàn vẹn**: [`SHA256SUMS.json`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/SHA256SUMS.json)
- **Snapshot băm trước sửa**: [`before-hashes.json`](file:///d:/VAB%20AI/work/phase7/ui-visual-realignment01/before-hashes.json)
- **Danh mục các cặp ảnh so sánh**: [`visual-pairs-manifest.json`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/visual-pairs-manifest.json)
- **Summary kết quả harness**: [`visual-harness-summary.json`](file:///d:/VAB%20AI/docs/reviews/evidence/phase7-ui-visual-realignment01/visual-harness-summary.json)

---

## 6. Giới hạn & Điểm Khác biệt Còn lại

1. **Khác biệt do Dữ liệu Thật**:
   - Tên người dùng thật (`An Nguyễn`), vai trò thật (`Nhân viên`, `Quản trị viên`) và danh sách hội thoại từ API thật hiển thị thay cho các placeholder giả của prototype.
   - Các chức năng upload đính kèm, hủy câu trả lời đang sinh (abort), tạo tình huống từ trích đoạn được giữ nguyên vẹn logic nghiệp vụ.
2. **Typography Nội dung Chat**:
   - Theo quyết định riêng của người dùng cho nội dung hiển thị tiếng Việt, các đoạn hội thoại sử dụng `Be Vietnam Pro` 16px/1.6, trong khi các nhãn điều hướng, menu, bảng admin và login card tiếp tục dùng font hệ thống đồng nhất với prototype.
3. **Biên giới Dự án**:
   - `gateEligible = false`.
   - Gói 5–6, kết nối database PostgreSQL thật (5432 / 15432) và Gate kiểm duyệt tích hợp production **chưa được mở**.

---

*Nhiệm vụ đưa UI thực tế về đúng thiết kế đã chốt đã hoàn tất. Sẵn sàng để Codex và người dùng trực tiếp xem xét từng cặp ảnh so sánh.*
