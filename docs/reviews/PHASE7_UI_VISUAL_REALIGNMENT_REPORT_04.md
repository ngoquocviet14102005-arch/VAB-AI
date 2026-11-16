# Báo cáo Thực thi Kỹ thuật & Bàn giao Bằng chứng — Lượt Fix 03
## Nhiệm vụ: Tinh chỉnh Giao diện Thực tế theo Thiết kế Chốt (UI Visual Realignment Fix03)

- **Mã nhiệm vụ**: `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX03`
- **Thời gian thực hiện**: 07/11/2026, múi giờ Asia/Saigon
- **Không gian làm việc**: `D:\VAB AI`
- **Ranh giới thực thi**: Không kết nối cơ sở dữ liệu thật (No-DB, cổng 5432 / 15432 đóng), `gateEligible: false`. Không mở phạm vi Gói 5–6.
- **Văn bản căn cứ**:
  - `docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_CODEX_VERDICT_03.md`
  - `docs/design-explorations/vab-icons/login-refined.html`
  - `docs/design-explorations/vab-icons/admin-preview.js` & `admin-preview.css`
  - `docs/design-explorations/vab-icons/chat-preview.css`

---

## 1. Tóm tắt Kết quả Thực thi

Lượt Fix 03 đã giải quyết trực tiếp và triệt để các vấn đề được nêu trong Verdict 03:
1. **VA02 — Sửa cấu trúc Admin production, loại bỏ lặp tab và dữ liệu demo giả**:
   - `src/app/app/admin/layout.tsx` trở thành **nơi duy nhất** sở hữu shared frame: `<header className="admin-heading">`, `<AdminNavTabs />` (chính xác 1 thẻ `<nav>` với 7 tabs), và `<div className="admin-panel" id="admin-panel">{children}</div>`.
   - `src/components/admin/admin-overview-view.tsx` nhận prop `showHeaderAndNav?: boolean` (mặc định `false` khi lồng trong `AdminLayout`).
   - Xóa bỏ toàn bộ hardcoded demo ("Phạm Tuấn", "Lê Hoàng") khỏi source overview production; hiển thị tóm tắt yêu cầu chờ duyệt với đường link thật `<Link href="/app/admin/delegations">` (không còn nút chết `reviewButtonCount: 0`).
   - Sửa chú thích thống kê: truyền `usersWithV2Assignments` (13) hiển thị trung thực nhãn `13 đã gán quyền V2` thay vì chú thích demo gây hiểu nhầm cho tổng số người dùng (91).
   - Kiểm chứng độc lập bằng SSR probe `work/phase7/ui-visual-realignment-fix03/admin-render-probe.mjs`: cả 3 kịch bản `pendingCount = 0, 1, 3` đều trả về `navCount: 1`, `navLinkCount: 7`, `hardcodedDemoNamesPresent: false`, `reviewButtonCount: 0`, `totalShownWithAssignmentCaption: false`.
2. **VA01 — Đạt tính tương đồng (Parity) cho kịch bản đăng nhập lỗi**:
   - Sử dụng mật khẩu hợp lệ độ dài `WrongPass!23` và email `wrong@vab.com.vn`.
   - Cả hai bên đều vượt qua kiểm tra định dạng client (mật khẩu >= 8 ký tự).
   - Reference chạy simulated auth timer và hiển thị thông báo kết quả: `"Email hoặc mật khẩu chưa đúng. Vui lòng thử lại."`.
   - Actual nhận mã 401 từ mock auth và hiển thị: `"Email hoặc mật khẩu không chính xác."`.
   - Suite assert cụ thể nội dung lỗi invalid credentials ở cả hai bên.
3. **VA03 — Chuẩn hóa kích thước Login Card, Mobile Breakpoint và Source Drawer**:
   - Loại bỏ các class tiện ích Tailwind `flex items-center justify-center` khỏi `<main className="stage">` gây co rút card. Thiết lập chuẩn `.stage { display: grid; place-items: center; width: 100%; }` và `.login-card { width: 432px; max-width: min(432px, calc(100vw - 32px)); }`.
   - Bounding box trên 1440×900 đạt chính xác: `width: 432px`, `x: 504px` (`x + w = 936px`), khớp 1:1 với reference prototype.
   - Mobile 390×844: bỏ `hidden min-[420px]:block` trên `<small>`, hiển thị mô tả tác vụ và chiều cao card đạt ~68px (measured >= 64px, không còn bị co về 56px), không có tràn ngang (`scrollWidth <= 390`).
   - Source Drawer: xóa bỏ dòng `Trang {pageNumber}` bị lặp ở Document Header Card; thông tin vị trí trích dẫn (`Trang {pageNumber} • Mục {section}`) hiển thị duy nhất và trang nhã ở phần dẫn nhập trích đoạn.
4. **VA04 — Nâng cấp Suite Kiểm tra & Thu thập CSP**:
   - Đăng ký bộ lắng nghe sự kiện `securitypolicyviolation` **trước khi tải trang** thông qua `context.addInitScript(...)`.
   - Thu thập vi phạm CSP trên cả hai phía (reference và actual), không swallow lỗi collection.
   - Bổ sung assertion đo đạc card width, vị trí `x`, cấu trúc 1 nav/7 tabs admin, và chiều cao mobile task cards.
   - Chỉnh sửa mô tả chi tiết trong manifest đúng thực tế kiểm chứng.
5. **VA05 — Bàn giao Bằng chứng & Môi trường Cách ly**:
   - 20 ảnh chụp màn hình đối chiếu (10 cặp) lưu trữ tại `docs/reviews/evidence/phase7-ui-visual-realignment-fix03/`.
   - 10/10 test case đạt PASS, 0 CSP violations, 0 page errors, 0 console errors, tiến trình teardown sạch (`auditClean: true`).
   - Toàn bộ 99 unit tests của 14 component suites trong `src/components/` đạt PASS.

---

## 2. Chi tiết Giải pháp Kỹ thuật

### 2.1. Tái cấu trúc Admin Frame & Layout (`VA02`)

- **Tệp chỉnh sửa**:
  - `src/app/app/admin/layout.tsx`:
    ```tsx
    return (
      <div className="admin-view w-full max-w-[1120px] mx-auto py-2" aria-label="Khu vực quản trị">
        <header className="admin-heading">
          <div>
            <h1 id="admin-title" tabIndex={-1} className="text-3xl font-bold tracking-tight text-[var(--ink)]">
              Quản trị hệ thống
            </h1>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Quản lý tổ chức, người dùng và quyền truy cập nội bộ.
            </p>
          </div>
        </header>
        <AdminNavTabs />
        <div className="admin-panel" id="admin-panel">
          {children}
        </div>
      </div>
    );
    ```
  - `src/components/admin/admin-overview-view.tsx`:
    - Thêm `showHeaderAndNav?: boolean` (mặc định `false`). Khi `false`, view chỉ kết xuất nội dung bên trong panel (các thẻ metric, lưới quản trị, ghi chú).
    - Thêm `usersWithV2Assignments?: number`. Khi được cung cấp, metric 1 hiển thị chú thích `${usersWithV2Assignments} đã gán quyền V2` thay vì dòng caption giả định `Đã gán đơn vị và vai trò`.
    - Thay thế hàng demo hardcode "Phạm Tuấn", "Lê Hoàng" bằng cơ chế render `reviewItems` có kiểu dữ liệu đầy đủ hoặc hiển thị banner tóm tắt trung thực kèm `<Link href="/app/admin/delegations">Chuyển đến trang duyệt ủy quyền ({pendingCount}) →</Link>`.
  - `src/app/app/admin/page.tsx`:
    - Truyền `usersWithV2Assignments={stats.users.withV2Assignments}` và `showHeaderAndNav={false}`.

### 2.2. Khắc phục Lệch Geometry Login Card & Mobile Breakpoint (`VA03`)

- **Tệp chỉnh sửa**:
  - `src/components/login-scene.tsx`:
    - Xóa `flex-1 flex items-center justify-center p-4` khỏi `<main className="stage">`.
    - Bổ sung style cố định kích thước: `style={{ width: "432px", maxWidth: "min(432px, calc(100vw - 32px))", padding: "26px 32px 23px" }}`.
  - `src/app/globals.css`:
    - Cập nhật `.stage { display: grid; place-items: center; flex: 1; padding: 25px 20px 31px; position: relative; z-index: 1; width: 100%; }`.
    - Cập nhật `.login-card { width: 432px; max-width: min(432px, calc(100vw - 32px)); ... }`.
    - Khi viewport <= 500px, `.login-card { width: 100%; max-width: calc(100vw - 32px); }`.
  - `src/components/chat-workspace.tsx`:
    - Đổi `<small className="hidden min-[420px]:block ...">` thành `<small className="block truncate text-xs text-[var(--muted)] mt-0.5 leading-normal">`.
    - Đổi chiều cao tối thiểu của thẻ tác vụ: `min-h-[66px] sm:min-h-[80px]`.
  - `src/components/source-viewer.tsx`:
    - Bỏ thẻ `Trang {data.chunk.pageNumber}` khỏi `Document Header Card`, giữ lại vị trí trích dẫn chi tiết tại phần dẫn nhập trích đoạn `Trang {data.chunk.pageNumber} • Mục {data.chunk.section}`.

### 2.3. Parity Kịch bản Đăng nhập Lỗi (`VA01`) & Suite Assertions (`VA04`)

- **Tệp chỉnh sửa**:
  - `work/phase7/ui-visual-realignment-fix03/visual-suite.mjs`:
    - Dùng `context.addInitScript(...)` để cài đặt bộ bắt `securitypolicyviolation` ngay từ chu kỳ nạp tài liệu đầu tiên.
    - Trong `VA-03`: nhập `wrong@vab.com.vn` và mật khẩu 12 ký tự `WrongPass!23`. Đợi simulated auth hiển thị `"Email hoặc mật khẩu chưa đúng"`, phía actual hiển thị `"Email hoặc mật khẩu không chính xác"`.
    - Đo đạc resolved bounding box của `.login-card` trên 1440×900: `Math.abs(cardBox.width - 432) <= 2` và `Math.abs(cardBox.x - 504) <= 2`.
    - Kiểm tra mobile task card height >= 64px và mô tả hiển thị rõ ràng.
    - Kiểm tra admin overview: `navCount === 1`, `tabCount === 7`, `metricCount === 4`, không có tên demo, không có dead action.

---

## 3. Bằng chứng Thực thi & Kết quả Kiểm định

### 3.1. Kết quả Chạy Harness Thực tế (`run-visual-probe.mjs`)

- **Thời gian chạy**: Hoàn thành sau 49.6 giây
- **Cổng thử nghiệm**: `13035` (cách ly, sạch sẽ sau teardown)
- **Tổng số ca kiểm thử**: 10/10 PASS
- **Chỉ số lỗi**:
  - `cspViolationCount`: 0
  - `pageErrorsCount`: 0
  - `consoleErrorsCount`: 0
  - `lifecycleErrorsCount`: 0
  - `reclaimedDescendantsCount`: 0
- **Kết luận vòng đời**: `verdict: "PASS"`, `teardownSuccess: true`, `childRunClean: true`, `auditClean: true`.

### 3.2. Kết quả SSR Probe Phân rã Cấu trúc Admin

Tệp thực thi: `work/phase7/ui-visual-realignment-fix03/admin-render-probe.mjs`  
Kết quả cho cả 3 mức `pendingCount` (0, 1, 3):
```json
[
  {
    "pendingCount": 0,
    "navCount": 1,
    "navLinkCount": 7,
    "hardcodedDemoNamesPresent": false,
    "queueRowCount": 0,
    "reviewButtonCount": 0,
    "reviewButtonsHaveHref": [],
    "totalShownWithAssignmentCaption": false
  },
  {
    "pendingCount": 1,
    "navCount": 1,
    "navLinkCount": 7,
    "hardcodedDemoNamesPresent": false,
    "queueRowCount": 0,
    "reviewButtonCount": 0,
    "reviewButtonsHaveHref": [],
    "totalShownWithAssignmentCaption": false
  },
  {
    "pendingCount": 3,
    "navCount": 1,
    "navLinkCount": 7,
    "hardcodedDemoNamesPresent": false,
    "queueRowCount": 0,
    "reviewButtonCount": 0,
    "reviewButtonsHaveHref": [],
    "totalShownWithAssignmentCaption": false
  }
]
```

### 3.3. Bảng Đối chiếu Ảnh Chụp Thực tế (Visual Evidence Manifest)

Toàn bộ ảnh và checksum được lưu trữ tại `docs/reviews/evidence/phase7-ui-visual-realignment-fix03/`:

| STT | Trường hợp kiểm thử | Ảnh Reference (Mẫu duyệt) | Ảnh Actual (Màn hình thật) | Checksum SHA-256 Actual |
|---|---|---|---|---|
| 1 | `VA-01-LOGIN-LIGHT-DESKTOP` | `login-light-1440x900-ref.png` | `login-light-1440x900-actual.png` | `9298A5A16AA0EA86CF4221690A4677681DBFE696B067736A5DB612DE18201823` |
| 2 | `VA-02-LOGIN-DARK-DESKTOP` | `login-dark-1440x900-ref.png` | `login-dark-1440x900-actual.png` | `881F7D01745DDAEDA636D5094A92763B3903E8B2F236B5155C186AF340C43EA8` |
| 3 | `VA-03-LOGIN-ERROR-STATE` | `login-error-state-1440x900-ref.png` | `login-error-state-1440x900-actual.png` | `B3A217270AEDA09F6BCB0481715386C1CCC6C90BC08BBBAE5C891D195F550C6A` |
| 4 | `VA-04-CHAT-EMPTY-LIGHT-DESKTOP`| `chat-empty-light-1440x900-ref.png` | `chat-empty-light-1440x900-actual.png` | `4CEDB24C2B449D45624302425D7E5B22FD663AA43A44899B7DFDFF8087A30829` |
| 5 | `VA-05-CHAT-EMPTY-DARK-DESKTOP` | `chat-empty-dark-1440x900-ref.png` | `chat-empty-dark-1440x900-actual.png` | `47BA3DEE57687A0A80550DDB2FE9496D1AB629065A356F639AA3C32F512F0686` |
| 6 | `VA-06-CHAT-THREAD-DESKTOP` | `chat-thread-light-1440x900-ref.png` | `chat-thread-light-1440x900-actual.png` | `1FE30BABDC25FEE5F1019DE2823E0F78BF7DA05F96CFA17DC973C25BC4F5B696` |
| 7 | `VA-07-SETTINGS-DRAWER-DESKTOP` | `settings-drawer-light-1440x900-ref.png` | `settings-drawer-light-1440x900-actual.png` | `AB84DBF960942B36122AE6B5FF647080723DD92B5651E9B8999C8672044E440D` |
| 8 | `VA-08-SOURCE-DRAWER-READY-DESKTOP` | `source-drawer-light-1440x900-ref.png` | `source-drawer-light-1440x900-actual.png` | `9604FEF9D05C95A4661472D33D8533E7E293DC3EAB9F24A9E0A949A8EA38C031` |
| 9 | `VA-09-ADMIN-OVERVIEW-DESKTOP` | `admin-overview-light-1440x900-ref.png` | `admin-overview-light-1440x900-actual.png` | `6335DC335F525E63F539DF52B350DDD4FED945B3A1E8419470C288E11796BA1E` |
| 10 | `VA-10-CHAT-EMPTY-MOBILE` | `chat-empty-light-390x844-ref.png` | `chat-empty-light-390x844-actual.png` | `5D69C72183CE3C31FE6B58846A778F582ECEB4D991DC7C70F7A9C01FD18525D4` |

---

## 4. Báo cáo Trung thực về Phạm vi Còn Mở & Ranh giới Thẩm định

Để tuân thủ nghiêm ngặt tinh thần đánh giá khách quan của Codex Reviewer trong VA05:

1. **Phạm vi đã hoàn tất & nghiệm thu đối chiếu trực quan**:
   - Màn hình Đăng nhập (Sáng/Tối/Lỗi xác thực): Khớp hình học kích thước 432px, căn giữa `x: 504px`, logo và biểu tượng V-Line đúng tỷ lệ, không còn icon mũi tên thừa, bắt lỗi xác thực đồng nhất.
   - Không gian Chat (Sáng/Tối/Mobile): Thanh header kính mờ contrast chuẩn, cột đọc 760px chuẩn typography Be Vietnam Pro 16px/400/1.6, luồng hội thoại hoàn tất ổn định ở trạng thái sẵn sàng nhập câu hỏi mới, thẻ tác vụ mobile 390px hiển thị đầy đủ dòng mô tả đạt chiều cao ~68px.
   - Hai ngăn kéo chức năng (Settings / Source Drawer): Settings đạt giới hạn 400px với lưới theme mẫu 2 cột 83px vô hiệu hóa tương tác trong aria-hidden; Source Drawer đạt giới hạn 440px mở từ citation trích dẫn trong luồng chat hoàn tất, loại bỏ lặp thẻ trích đoạn và lặp thông tin số trang.
   - Shared Admin Frame & Overview: Header quản trị và thanh điều hướng 7 tabs do production layout sở hữu duy nhất; overview view loại bỏ hoàn toàn dữ liệu demo giả và nút chết; số liệu thống kê người dùng được chú thích trung thực.

2. **Phạm vi còn mở & Ghi nhận hiện trạng**:
   - **Các trang con của Quản trị (Admin Subpages)**: Các trang `/app/admin/users`, `/app/admin/delegations`, `/app/admin/organization`, `/app/admin/policies`, `/app/admin/restricted-groups`, `/app/admin/simulator` hiện thừa hưởng shared frame chuẩn từ `AdminLayout`. Tuy nhiên nội dung chi tiết bên trong từng trang con chưa nằm trong bộ chụp đối chiếu 10 ca của đợt Realignment này.
   - **Các không gian chức năng khác**: `/app/knowledge`, `/app/cases`, `/app/history` là các không gian nghiệp vụ thuộc Gói 5–6 (phụ thuộc cơ sở dữ liệu thật hoặc backend engine), hiện giữ nguyên hiện trạng kỹ thuật đã đạt và chưa đưa vào phạm vi nghiệm thu hình thức đợt này.
   - **Ranh giới No-DB**: Lệnh `npm test` rộng (chứa các suite integration phụ thuộc PostgreSQL đang đóng) không được chạy trong đợt này để tránh báo động giả; toàn bộ 14 file test component (`src/components/`, 99 bài test) đều chạy độc lập và đạt PASS 100%.

3. **Tính toàn vẹn mã nguồn & Tree dirty**:
   - Không chạy `git commit`, `git reset`, `git stash`, hay `git clean`.
   - Giữ nguyên toàn bộ 5 tệp baseline reference gốc trong `docs/design-explorations/vab-icons/` không chỉnh sửa.
