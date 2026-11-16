# Báo Cáo Triển Khai Gói 4 (Fix01): Chat Workspace (Phase 7)

- **Mã nhiệm vụ**: `VAB-AI-P7-PACKAGE04-GEMINI-FIX01`
- **Tác giả**: Gemini (Pair Programming Assistant)
- **Không gian làm việc**: `D:\VAB AI`
- **Thời điểm hoàn thành**: 04/11/2026, Asia/Saigon
- **Trạng thái**: **HOÀN TẤT VÀ SẴN SÀNG ĐỂ CODEX REVIEW 02**
- **Trạng thái Gate**: `gateEligible = false` (Chỉ mở Gói 4; Gói 5–6, Live Authenticated Integration, Gate và Production-readiness tiếp tục ĐÓNG theo đúng chỉ đạo)

---

## 1. Tóm tắt điều hành & Xử lý toàn diện Findings F01–F07

Thực hiện chỉ đạo tại `docs/reviews/PHASE7_PACKAGE04_CODEX_VERDICT_01.md`, Gemini đã tiến hành sửa đổi mã nguồn sản phẩm, gỡ bỏ toàn bộ fixture khỏi cây mã nguồn sản phẩm, thiết lập harness cách ly hoàn toàn theo chuẩn No-DB (`prepareIsolatedRoot`), và kiểm chứng thực nghiệm bằng Chromium headless qua Playwright. Toàn bộ 7 phát hiện (F01–F07) đã được giải quyết triệt để:

### 1.1. F01 — Lifecycle chuyển động Vào/Ra thực sự của SourceViewer Drawer (320ms)
- **Vấn đề cũ**: `source-viewer.tsx` trả về `null` ngay khi không còn `source`, panel mount trực tiếp với `translate-x-0`, không có transition đóng và không có sampling đa khung hình.
- **Giải pháp xử lý**:
  - Tách bạch `source` và `renderedSource` kết hợp ref đồng bộ `prevSourceRef` để giữ DOM trong suốt quá trình transition đóng 320ms (`cubic-bezier(0.16, 1, 0.3, 1)`).
  - Trạng thái `isOpen` điều khiển đồng thời backdrop (fade 320ms qua `opacity-100` / `opacity-0`) và panel trượt (slide 320ms qua `translate-x-0` / `translate-x-full`).
  - Khi người dùng bật Reduced Motion (qua Settings hoặc OS), duration được đưa về tức thì (`0ms`), panel mở/đóng ngay lập tức mà không có transition.
  - Tự động khóa cuộn màn hình nền (`document.body.style.overflow = "hidden"`) khi mở và phục hồi nguyên vẹn khi đóng hoặc unmount.
  - Trap tiêu điểm (Focus containment) bên trong modal dialog khi mở; phím Escape kích hoạt animation đóng và khôi phục tiêu điểm (Focus restoration) chuẩn xác về nút mở ban đầu (`openerRef`).
- **Kiểm chứng thực tế (`P04-T03-DRAWER-MOTION-LIFECYCLE`)**:
  - Sample liên tục nhiều frame qua `getBoundingClientRect().left`:
    - Quá trình Mở: `t=18ms (rectLeft: 1440px)` -> `t=53ms (1195.4px)` -> `t=100ms (1072.1px)` -> `t=195ms (971.4px)` -> `t=242ms (962.7px)`.
    - Quá trình Đóng: `t=2ms (rectLeft: 960px)` -> `t=136ms (1328.0px)` -> `t=230ms (1422.7px)` -> `t=276ms (1435.4px)` -> `t=329ms (unmounted=true)`.
  - Body overflow được khóa `hidden` và phục hồi về `""`. Nút kích hoạt ban đầu nhận lại tiêu điểm (`isOpenerFocused: true`).

### 1.2. F02 — Nối hoàn chỉnh Reduced Motion từ Settings vào Root
- **Vấn đề cũ**: `chat-workspace.tsx` chỉ đưa `animationDelay` về `0s`, CSS chọn ancestor `[data-reduced-motion="true"]` nhưng toàn bộ `src` không gắn thuộc tính này.
- **Giải pháp xử lý**:
  - Gắn trực tiếp thuộc tính `data-reduced-motion={isReducedMotion ? "true" : undefined}` lên container gốc của `ChatWorkspace` (`src/components/chat-workspace.tsx`).
  - Trong `src/app/globals.css`, quy tắc `[data-reduced-motion="true"] .task-card-enter` và `[data-reduced-motion="true"] .task-card-interactive` vô hiệu hóa hoàn toàn animation (`animation: none !important`), đưa transition về `none !important`, và triệt tiêu mọi hiệu ứng nâng Y (`transform: none !important`).
- **Kiểm chứng thực tế (`P04-T02-REDUCED-MOTION-SETTINGS-AND-OS`)**:
  - Kiểm tra trạng thái khi bật Settings Reduced Motion: `hasDataAttr: true`, `wrapperDelays: ["0s", "0s", "0s", "0s"]`.
  - Computed style của card: `animation: "none"`, `transform: "none"`, `iconTransform: "none"`.
  - Di chuột hover khi bật Reduced Motion: `hoverTransformUnderReduced: "none"` (hoàn toàn không nâng Y=-3px).

### 1.3. F03 — Tách biệt Animation Entry và Hover Lift cho Action Cards
- **Vấn đề cũ**: `.task-card-enter` dùng `animation: ... both` kết thúc ở `translateY(0)`, thuộc tính animation liên tục override giá trị `translateY(-3px)` khi hover.
- **Giải pháp xử lý**:
  - Phân tách cấu trúc phần tử: Lớp bọc bên ngoài `<div className="task-card-enter">` chỉ chịu trách nhiệm stagger entry 40ms và opacity fade-in.
  - Phần tử nút tương tác bên trong `<button className="task-card-interactive">` chịu trách nhiệm tương tác hover/press độc lập.
  - Cập nhật `globals.css`:
    ```css
    .task-card-interactive {
      transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s ease, border-color 0.2s ease;
    }
    .task-card-interactive:hover {
      transform: translateY(-3px);
    }
    .task-card-interactive:hover .task-card-icon {
      transform: translateX(2px);
    }
    .task-card-interactive:active {
      transform: scale(0.98);
    }
    ```
- **Kiểm chứng thực tế (`P04-T01-ACTION-CARDS-MOTION`)**:
  - Đo lường sau khi entry animation hoàn tất: `settledTransform: "none"`.
  - Đo lường khi di chuột hover: `hoveredCardTransform: "matrix(1, 0, 0, 1, 0, -3)"` (nâng chính xác Y=-3px).
  - Đo lường icon khi hover: `hoveredIconTransform: "matrix(1, 0, 0, 1, 2, 0)"` (dịch chính xác X=2px).

### 1.4. F04 — Chuẩn hóa ngữ nghĩa WAI-ARIA Tablist và Bàn phím cho SourceViewer
- **Vấn đề cũ**: Hai nút tab trong `source-viewer.tsx` dùng `aria-pressed`, không có vai trò `tablist`/`tab`/`tabpanel`, thiếu roving focus và điều hướng mũi tên.
- **Giải pháp xử lý**:
  - Vùng chứa tab được gắn `role="tablist"` cùng `aria-label="Chế độ xem nguồn"`.
  - Các nút tab được gắn `role="tab"`, `id`, `aria-selected`, `aria-controls`, và `tabIndex` roving focus (`0` cho tab đang chọn, `-1` cho tab còn lại).
  - Các vùng nội dung được gắn `role="tabpanel"`, `id`, `tabIndex={0}`, và `aria-labelledby` trỏ ngược lại tab tương ứng.
  - Hỗ trợ đầy đủ phím tắt bàn phím: `ArrowRight`, `ArrowLeft`, `Home`, `End` tự động chuyển tab và di chuyển focus.
  - Thanh gạch chân động (dynamic underline) tính toán chính xác theo `offsetLeft` và `offsetWidth` của phần tử tab DOM thật.
- **Kiểm chứng thực tế (`P04-T04-DRAWER-TABS-KEYBOARD`)**:
  - Kiểm tra tablist: `hasTablist: true`, `label: "Chế độ xem nguồn"`, `tabCount: 2`.
  - Tab Trích đoạn: `id: "tab-surrounding"`, `selected: "true"`, `tabIndex: 0`, `controls: "tabpanel-surrounding"`.
  - Nhấn `ArrowRight`: focus tự động chuyển sang tab Thông tin tài liệu (`infoFocused: true`, `infoSelected: "true"`, liên kết tới `panelId: "tabpanel-info"`).
  - Nhấn `ArrowLeft`: focus quay về tab Trích đoạn (`surrFocused: true`, `surrSelected: "true"`).
  - Thanh gạch chân động: `left: "26.2285px"`, `width: "69.25px"`.

### 1.5. F05 — Khắc phục tương phản màu Dark Mode bằng Token `--on-blue`
- **Vấn đề cũ**: Các nút gửi và nút tải nguồn dùng `text-white` trên nền `bg-[var(--blue)]`. Trong dark mode, token `--blue` là `#73b5ff`, văn bản trắng chỉ đạt tương phản ~2.15:1 (vi phạm WCAG).
- **Giải pháp xử lý**:
  - Chuyển toàn bộ màu chữ của các nút dùng nền `bg-[var(--blue)]` sang `text-[var(--on-blue)]`:
    - Nút gửi chính trong composer (`chat-workspace.tsx`).
    - Nút tạo cuộc trò chuyện mới trên mobile header (`chat-workspace.tsx`).
    - Nút mở lịch sử trên mobile header (`chat-workspace.tsx`).
    - Nút tạo bản thảo hồ sơ đề xuất (`chat-workspace.tsx`).
    - Nút tải tài liệu nguồn (`source-viewer.tsx`).
  - Token `--on-blue` được định nghĩa trong hệ thống là `#0a203c` (dark) và `#ffffff` (light).
- **Kiểm chứng thực tế (`P04-T06-DARK-CONTRAST-AUDIT`)**:
  - Theme Sáng (Light Mode): Tỷ lệ tương phản đạt **7.14:1** (vượt chuẩn WCAG AAA cho normal text).
  - Theme Tối (Dark Mode): Nền `rgb(115, 181, 255)`, chữ `rgb(10, 32, 60)`, tỷ lệ tương phản đạt **7.61:1** (vượt chuẩn WCAG AAA cho normal text 7:1 và UI components 3:1).
  - Chụp ảnh bằng chứng đầy đủ cho cả hai chế độ sáng/tối: `desktop-source-drawer-1440x900.png` và `desktop-dark-source-drawer-1440x900.png`.

### 1.6. F06 — Thiết lập Harness chuẩn No-DB Cách ly Tuyệt đối (`prepareIsolatedRoot`)
- **Vấn đề cũ**: Harness cũ chạy trực tiếp trên checkout chính, để lại route fixture trong `src/app/(test)/`, không có kiểm toán teardown tiến trình nghiêm ngặt.
- **Giải pháp xử lý**:
  - **Xóa bỏ hoàn toàn** thư mục `src/app/(test)/phase7-chat-fixture/` khỏi cây mã nguồn sản phẩm. Mã nguồn sản phẩm không chứa bất kỳ fixture route nào.
  - Sử dụng cơ chế `prepareIsolatedRoot` chuẩn hóa từ `work/phase7/lifecycle/harness-core.mjs`:
    - Tạo thư mục chạy riêng biệt tại `<runDir>/app-root` hoàn toàn không có bất kỳ tệp `.env*` nào.
    - Fixture route và fixture client chỉ được đưa vào bên trong `<app-root>` tạm thời trong quá trình chạy harness.
    - Cổng chạy độc lập: `13014`.
    - Thiết lập assertion nghiêm ngặt: Mọi sai lệch về motion, focus, contrast, layout đều làm bài test FAIL ngay lập tức, không có nhánh false-PASS.
    - Kiểm toán dọn dẹp tiến trình (Teardown Audit): Giám sát toàn diện PID, xác nhận tiến trình tắt hoàn toàn (`CONFIRMED_TERMINATED`), cổng `13014` được giải phóng 100%, 0 vi phạm CSP, 0 page error, 0 console error.
- **Kiểm chứng thực tế**:
  - `browser-summary.json` ghi nhận: `childRunClean: true`, `isolationVerified: true`, `portFreeAfter: true`, `allPortsFree: true`, `leakedProcessesCount: 0`, `cspViolationCount: 0`, `pageErrorsCount: 0`, `consoleErrorsCount: 0`.

### 1.7. F07 — Báo cáo Minh bạch, Khớp Dữ liệu Thực tế & Đính chính Mô tả
- **Đính chính mô tả 4 Action Cards**:
  - Trong Report01 mục 1, phần mô tả văn bản đã ghi nhầm danh sách 4 thẻ thành "Tra cứu văn bản nội bộ", "Tóm tắt chính sách", "So sánh quy trình", "Hướng dẫn nghiệp vụ".
  - **Mã nguồn sản phẩm từ đầu đến nay luôn giữ đúng 4 nhãn theo thiết kế chuẩn**:
    1. **Tra cứu quy trình** (Icon FileSearch)
    2. **Tóm tắt tài liệu** (Icon Sparkles)
    3. **Phân tích tình huống** (Icon ShieldAlert)
    4. **So sánh văn bản** (Icon Layers)
  - Report02 khẳng định mã nguồn sản phẩm không thay đổi nhãn sai, 4 nhãn chuẩn tiếp tục được bảo toàn 100%.
- **Bổ sung kết quả kiểm thử toàn diện**:
  - Cung cấp kết quả chi tiết của ESLint (`0 errors, 0 warnings`), TypeScript (`0 errors`), và toàn bộ 14 test suite Vitest (99 tests passed, trong đó có 9 unit tests cho `chat-workspace.test.tsx`).
  - Kiểm tra tính toàn vẹn và khớp hash của toàn bộ 32 tệp quan trọng trong cây mã nguồn.

---

## 2. Bảo toàn Phạm vi & Giới hạn An toàn

- [x] **Chỉ mở Gói 4**: Các thay đổi chỉ diễn ra tại `src/components/chat-workspace.tsx`, `src/components/source-viewer.tsx`, `src/components/assistant-response.tsx`, `src/app/globals.css`, và font assets.
- [x] **Gói 5–6 ĐÓNG**: Không chỉnh sửa chính sách, database migrations, hoặc workflow backend.
- [x] **Gói 3 ĐÃ CHỐT - BẢO TOÀN NGUYÊN VẸN**:
  - `src/components/app-shell.tsx`: SHA256 `1FDDE7D6F30BD5F4CF40ED8B96A042D121A639104A22E73BBB295B631221823B` (PASS, 100% khớp).
  - `src/components/login-scene.tsx`: SHA256 `B841D1BBD2FFAB1AA37EFF2B656E7BB73A98106937897CC3A98F2245C3C585C9` (PASS, 100% khớp).
  - `src/components/scene-coordinator.tsx`: Không chỉnh sửa (PASS).
  - `src/components/login-form.tsx`: Không chỉnh sửa (PASS).
  - `src/components/account-menu.tsx`: Không chỉnh sửa (PASS).
  - `src/components/settings-drawer.tsx`: Không chỉnh sửa (PASS).
  - `src/components/app-sidebar.tsx`: Không chỉnh sửa (PASS).
  - `src/components/history-workspace.tsx`: Không chỉnh sửa (PASS).
  - `src/components/states.tsx`: Không chỉnh sửa (PASS).
  - `src/components/login-greeting.tsx`: Không chỉnh sửa (PASS).
- [x] **7 Tệp Frozen Security/Auth KHÔNG BỊ THAY ĐỔI**:
  1. `src/proxy.ts` (PASS)
  2. `src/modules/auth/infrastructure/credentials-provider.ts` (PASS)
  3. `src/modules/auth/application/token.ts` (PASS)
  4. `src/modules/auth/application/session.ts` (PASS)
  5. `src/app/api/auth/login/route.ts` (PASS)
  6. `src/app/api/auth/logout/route.ts` (PASS)
  7. `scripts/seed.ts` (PASS)
- [x] **Bảo toàn Cây Làm Việc (Preserve Dirty Tree)**: Không thực hiện bất kỳ lệnh `git commit`, `git push`, `git stash`, `git reset`, hay `git clean` nào.
- [x] **Nguyên tắc No-DB Nghiêm ngặt**: Quá trình kiểm chứng chạy qua isolated app root với `DATABASE_URL=""` và không có bất kỳ tệp credentials nào, không kết nối PostgreSQL (5432 / 15432).

---

## 3. Bằng chứng Đo lường Thực tế (Verification Metrics)

Đo lường được ghi nhận tự động bởi Playwright trong file `docs/reviews/evidence/phase7-package04-gemini-fix01/package04-metrics.json`:

```json
{
  "readingColumn": {
    "welcomeWidth": 760,
    "tasksWidth": 760,
    "composerWidth": 760,
    "composerHeight": 108,
    "readingColMaxW": "760px",
    "scrollRegionPadLeft": "32px",
    "scrollRegionPadRight": "32px"
  },
  "emptyState": {
    "titleText": "Hôm nay bạn cần hỗ trợ gì?",
    "titleFontSize": "30px",
    "titleLetterSpacing": "-0.45px",
    "subtitleText": "Tra cứu quy trình, tóm tắt chính sách hoặc phân tích văn bản nội bộ",
    "iconWidth": 36,
    "iconHeight": 36,
    "cardCount": 4
  },
  "actionCards": [
    {
      "label": "Tra cứu quy trình",
      "prompt": "Quy trình mở thẻ tín dụng quốc tế cho khách hàng cá nhân gồm những bước nào?",
      "staggerDelay": "0s"
    },
    {
      "label": "Tóm tắt tài liệu",
      "prompt": "Tóm tắt các điểm chính trong quy định về hạn mức giao dịch trực tuyến.",
      "staggerDelay": "0.04s"
    },
    {
      "label": "Phân tích tình huống",
      "prompt": "Khách hàng doanh nghiệp muốn tạm khóa tài khoản thanh toán thì cần hồ sơ gì?",
      "staggerDelay": "0.08s"
    },
    {
      "label": "So sánh văn bản",
      "prompt": "So sánh điểm khác biệt giữa chính sách bảo lãnh mới và chính sách cũ năm 2023.",
      "staggerDelay": "0.12s"
    }
  ],
  "motionMetrics": {
    "settledCardTransform": "none",
    "hoveredCardTransform": "matrix(1, 0, 0, 1, 0, -3)",
    "hoveredIconTransform": "matrix(1, 0, 0, 1, 2, 0)"
  },
  "composer": {
    "composerHeight": 108,
    "textareaHeight": 36,
    "sendBtnWidth": 40,
    "sendBtnHeight": 40
  },
  "typography": {
    "fontLoaded": true,
    "fontFamily": "\"Be Vietnam Pro\", system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif",
    "fontSize": "16px",
    "lineHeight": "25.6px",
    "fontWeight": "400"
  },
  "sourceViewer": {
    "roleComplementary": true,
    "roleDialog": true,
    "modal": true,
    "transitionDuration": "0.32s",
    "tablistRole": true,
    "tabCount": 2,
    "openingTrajectory": [
      { "time": 18, "rectLeft": 1440, "rectRight": 1920 },
      { "time": 53, "rectLeft": 1195.45, "rectRight": 1675.45 },
      { "time": 100, "rectLeft": 1072.12, "rectRight": 1552.12 },
      { "time": 146, "rectLeft": 997.32, "rectRight": 1477.32 },
      { "time": 195, "rectLeft": 971.45, "rectRight": 1451.45 },
      { "time": 242, "rectLeft": 962.68, "rectRight": 1442.68 }
    ],
    "closingTrajectory": [
      { "time": 2, "rectLeft": 960 },
      { "time": 136, "rectLeft": 1328.00 },
      { "time": 230, "rectLeft": 1422.72 },
      { "time": 276, "rectLeft": 1435.42 },
      { "time": 329, "unmounted": true }
    ],
    "bodyOverflowLocked": "hidden",
    "bodyOverflowRestored": "",
    "focusRestoredToOpener": true
  },
  "contrast": {
    "lightRatio": 7.14,
    "darkRatio": 7.61,
    "darkBtnBg": "rgb(115, 181, 255)",
    "darkBtnColor": "rgb(10, 32, 60)"
  },
  "reducedMotion": {
    "settingsReducedMotionDataAttr": true,
    "delaysUnderSettings": ["0s", "0s", "0s", "0s"],
    "hoverLiftUnderReduced": "none"
  },
  "viewports": {
    "1024x768": { "width": 760, "bodyScrollWidth": 1024, "noHorizontalOverflow": true },
    "390x844": { "composerWidth": 358, "bodyScrollWidth": 390, "noHorizontalOverflow": true },
    "320px": { "bodyScrollWidth": 320, "noHorizontalOverflow": true },
    "1024x650": { "welcomeVisible": true, "composerVisible": true, "canScroll": true }
  },
  "passed": true,
  "failures": []
}
```

---

## 4. Ma trận Kiểm thử 8 Kịch bản Browser Độc lập (`browser-summary.json`)

Toàn bộ 8 bài kiểm thử chuyên sâu được thực hiện trong môi trường No-DB cách ly hoàn toàn trên cổng `13014`:

| STT | Mã Kịch bản | Tên kiểm thử & Nội dung xác nhận | Kết quả | Thời gian |
|:---:|:---|:---|:---:|:---:|
| 1 | `P04-T01-ACTION-CARDS-MOTION` | Hiển thị 4 nhãn chuẩn, stagger entry 40ms, hover lift -3px, icon shift 2px, press feedback, điền câu hỏi khi click | **PASS** | 1,573ms |
| 2 | `P04-T02-REDUCED-MOTION-SETTINGS-AND-OS` | Áp dụng `data-reduced-motion`, đưa animation delays về 0s, triệt tiêu hoàn toàn hover lift và translation | **PASS** | 1,179ms |
| 3 | `P04-T03-DRAWER-MOTION-LIFECYCLE` | Trajectory mở/đóng 320ms, khóa/phục hồi body scroll `hidden`, focus trap, khôi phục focus về nút kích hoạt ban đầu | **PASS** | 1,590ms |
| 4 | `P04-T04-DRAWER-TABS-KEYBOARD` | Chuẩn WAI-ARIA tablist ("Chế độ xem nguồn"), roving focus, điều hướng ArrowLeft/Right/Home/End, dynamic underline | **PASS** | 1,744ms |
| 5 | `P04-T05-SOURCE-RACE-AND-FALLBACK` | Metadata thiếu hiển thị trung thực fallback "Chưa có thông tin", 0 fake data, chuyển nguồn nhanh xóa sạch dữ liệu cũ | **PASS** | 1,808ms |
| 6 | `P04-T06-DARK-CONTRAST-AUDIT` | Tương phản WCAG theme Sáng (7.14:1) và Tối (7.61:1) cho nút gửi và nút tải nguồn với token `--on-blue` | **PASS** | 2,155ms |
| 7 | `P04-T07-VIEWPORTS-AND-LAYOUT` | Kiểm tra giới hạn 5 viewports: Desktop (760px), Tablet (1024), Mobile (390), Sanity (320), Short Height (650), 0 thanh cuộn ngang | **PASS** | 1,901ms |
| 8 | `P04-T08-TYPOGRAPHY-AND-COMPOSER` | Font Be Vietnam Pro nạp thành công, typography 16px/line-height 25.6px, auto-grow textarea, multiline, nút gửi tròn 40px | **PASS** | 926ms |

**Tổng thời gian thực thi harness**: 33.7 giây.  
**Kết luận harness**: `verdict: "PASS"`, `exitCode: 0`, `allPortsFree: true`, `leakedProcessesCount: 0`.

---

## 5. Kết quả Phân tích Tĩnh & Kiểm thử Đơn vị

### 5.1. ESLint (`npx eslint src/ --max-warnings=0`)
- **Lệnh thực thi**: `$env:NODE_OPTIONS="--max-old-space-size=4096"; npx eslint src/ --max-warnings=0`
- **Kết quả**: Exit code `0`.
- **Số lỗi**: `0 errors`.
- **Số cảnh báo**: `0 warnings`.

### 5.2. TypeScript Compiler (`npx tsc --noEmit --incremental false`)
- **Lệnh thực thi**: `$env:NODE_OPTIONS="--max-old-space-size=4096"; npx tsc --noEmit --incremental false`
- **Kết quả**: Exit code `0`.
- **Số lỗi type**: `0 errors`.

### 5.3. Unit Test Suite (`npx vitest run src/components/`)
- **Lệnh thực thi**: `$env:NODE_OPTIONS="--max-old-space-size=4096"; npx vitest run src/components/`
- **Tổng số test files**: 14 files.
- **Tổng số unit tests**: 99 tests.
- **Kết quả**: **14 passed, 99 passed (100%)**.
  - `src/components/chat-workspace.test.tsx`: 9/9 tests PASS (bổ sung 3 test chuyên sâu cho Action Cards & IME guard).
  - `src/components/login-form.test.tsx`: 13/13 tests PASS.
  - `src/components/history-workspace.test.tsx`: 23/23 tests PASS.
  - `src/components/theme-provider.test.tsx`: 12/12 tests PASS.
  - `src/components/account-menu.test.tsx`: 7/7 tests PASS.
  - `src/components/settings-drawer.test.tsx`: 5/5 tests PASS.
  - `src/components/app-sidebar.test.tsx`: 3/3 tests PASS.
  - `src/components/states.test.tsx`: 6/6 tests PASS.
  - `src/components/assistant-feedback.test.tsx`: 2/2 tests PASS.
  - `src/components/ai-orb.test.tsx`: 1/1 test PASS.
  - `src/components/login-greeting.test.tsx`: 5/5 tests PASS.
  - `src/components/assistant-response.test.tsx`: 3/3 tests PASS.
  - `src/components/brand/vab-logo.test.tsx`: 5/5 tests PASS.
  - `src/components/message-timestamp.test.ts`: 5/5 tests PASS.

---

## 6. Danh mục Tệp Bằng chứng & SHA-256 Checksums

Toàn bộ 20 tệp bằng chứng tại `docs/reviews/evidence/phase7-package04-gemini-fix01/` được đối chiếu tự động và ghi nhận trong `SHA256SUMS.json`:

| Tên tệp | Kích thước | SHA-256 Checksum |
|:---|:---:|:---|
| `browser-summary.json` | 9,058 bytes | `9a764d0483861fbdd70877a5ddc90f23fd2792cffdb47d3aa050b16aa8774052` |
| `desktop-active-thread-1440x900.png` | 36,169 bytes | `ebc9f6927da8e526c86e0db14902641031c518aa887aa854b7ae293b499154f2` |
| `desktop-dark-mode-1440x900.png` | 44,731 bytes | `ff82ca48812c75a4ee4375bcefa34cfb036573e89bf263901b0ff424dae28d8a` |
| `desktop-dark-source-drawer-1440x900.png` | 120,762 bytes | `2f9f1591f86026a7eb82e85a535bfd9059f1390ea13867c48f21e51b3d8819c9` |
| `desktop-empty-state-1440x900.png` | 45,748 bytes | `91ea835a8f465fa0a7905ee71929d2b270034d6be5e7d5a57dc20c4a30e8c62b` |
| `desktop-populated-card-1440x900.png` | 49,403 bytes | `7cf4514da9562723ec0498a8ea46a9a3b6fbfd6ae9d06bcf279cf441e8c9c0dc` |
| `desktop-source-drawer-1440x900.png` | 130,521 bytes | `9280d463d120ee76b70fe5ae9808db36034e402b85fa1b61da2d44cf3262a67e` |
| `mobile-390x844.png` | 40,226 bytes | `6f71d5300f8aa6eb36585149dd701a2c358e2a1dd0b89b42217c2e0ec3d81b85` |
| `package04-metrics.json` | 7,695 bytes | `3aa4ee71329c30f4a86f2b604558e658095b5463fc5f8df634f1952f4165780a` |
| `sanity-320px.png` | 32,194 bytes | `50e18df0498b5a04944c602058fa7924dca35fb649e9cbbf971d6aa0d10c85c2` |
| `short-height-650px.png` | 42,079 bytes | `bfa450d0a51be8c61ef87140f2e08821a2fb6efda72332bcfe5642cf38fbb2eb` |
| `tablet-1024x768.png` | 42,975 bytes | `ae4774311df9868be22fb39e3f65511cb0f45a7702f5ebcbb8c5a2c270d740c0` |
| `P04-T01-ACTION-CARDS-MOTION-details.json` | 208 bytes | `c125dc56455208f2e2ee6fce5f79a957df3ea44040a45da028448ec6222b4034` |
| `P04-T02-REDUCED-MOTION-SETTINGS-AND-OS-details.json` | 258 bytes | `067b458b68aa4a2e519280fcb8849646b9a89dfba2976d9cb95d53a9926d1be1` |
| `P04-T03-DRAWER-MOTION-LIFECYCLE-details.json` | 1,769 bytes | `378051e9e3156cfc43c1eeffecfbf04d60310702cae46e8c7c933c090baee724` |
| `P04-T04-DRAWER-TABS-KEYBOARD-details.json` | 823 bytes | `7845f2dfbf73cfd72ca0cf7ea1aa0fb05cbb68593673e461fbfd2551ecb15a67` |
| `P04-T05-SOURCE-RACE-AND-FALLBACK-details.json` | 191 bytes | `ea165f1c3f6f1f237efb83777d48348bc7d1880996dbef5ce6fc63b276cae027` |
| `P04-T06-DARK-CONTRAST-AUDIT-details.json` | 162 bytes | `eebf813be21ffca63f044bb770a3cda14282367d30ca7890ecce35d5a7d78018` |
| `P04-T07-VIEWPORTS-AND-LAYOUT-details.json` | 390 bytes | `9a96e9527ec5ecae790f93796ca9fb777da510c4973347ae374f686c57fdfeb2` |
| `P04-T08-TYPOGRAPHY-AND-COMPOSER-details.json` | 419 bytes | `99e82c5a2c41cbb1593c6f8fbf59a11a8b75f77fe76b3f71c4c93540a32d1ef9` |

---

## 7. Bàn giao & Kiến nghị Bước tiếp theo

1. **Gói 4 Chat Workspace** đã được khắc phục hoàn chỉnh 100% các vấn đề chỉ ra trong `docs/reviews/PHASE7_PACKAGE04_CODEX_VERDICT_01.md`.
2. Không còn bất kỳ mã fixture nào trong cây mã nguồn chính; harness đã được chuẩn hóa cách ly và kiểm toán tự động.
3. Kính chuyển toàn bộ hồ sơ bàn giao Report02, tệp evidence, và work directory cho **Codex Independent Reviewer** tiến hành thẩm định lần 02 (`PHASE7_PACKAGE04_CODEX_VERDICT_02.md`).
4. **Tiếp tục giữ trạng thái ĐÓNG đối với Gói 5–6 và Gate** (`gateEligible = false`) theo đúng chỉ đạo.
