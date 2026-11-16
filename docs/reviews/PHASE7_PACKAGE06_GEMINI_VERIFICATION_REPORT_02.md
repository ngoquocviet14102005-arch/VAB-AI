# Báo cáo Kiểm chứng Tổng hợp Gói 6 — Lượt 2 / Fix01 (UI/No-DB)

> **Mã tài liệu:** `docs/reviews/PHASE7_PACKAGE06_GEMINI_VERIFICATION_REPORT_02.md`  
> **Giai đoạn:** Phase 7 — Gói 6 (Kiểm chứng tổng hợp UI/No-DB và kịch bản demo — Vòng Fix01)  
> **Kế thừa:** `PHASE7_PACKAGE06_GEMINI_VERIFICATION_REPORT_01.md` và giải quyết dứt điểm 4 finding P2 tại `docs/reviews/PHASE7_PACKAGE06_CODEX_VERDICT_01.md`  
> **Người thực hiện:** Gemini Agent  
> **Người thẩm định:** Codex Reviewer  
> **Ngày lập:** 2026-11-10  
> **Kết quả thực thi tổng hợp:** **PASS (Control: 96/96 Playwright runs đạt chuẩn; 3/3 Failure Seams bắt lỗi chính xác; 74 JSDOM assertions đạt PASS; 0 lỗi TypeScript; 0 byte thay đổi trong `src/`)**  

---

## 1. Đối chiếu & Xử lý Khắc phục 4 Finding từ Codex Verdict 01

| Mã Finding | Mức độ | Trạng thái trước | Biện pháp Khắc phục Kỹ thuật trong Lượt Fix01 | Trạng thái sau Fix01 |
| :--- | :---: | :---: | :--- | :---: |
| **P6-01** (Fixture, Component, Font) | P2 | OPEN | • Loại bỏ props giả `initialMessages`/`user` trong `ChatWorkspace`. Kích hoạt tải hội thoại thực bằng mock endpoint allowlist `/api/conversations/conv-fdi`, hiển thị đầy đủ `.chat-thread`, user bubble, assistant markdown và thẻ trích dẫn.<br>• Tích hợp `SourceViewer` thật từ `src/components/source-viewer.tsx` (bỏ stub `() => null`). Bổ sung mock citation context và bắt đúng nút đóng `aria-label="Đóng nguồn"`.<br>• Cung cấp đầy đủ props chuẩn TypeScript cho `KnowledgeWorkspace`, `CaseWorkspace` (dùng status chuẩn `INVESTIGATING`, bỏ `IN_PROGRESS`), `HistoryWorkspace` (dùng `preview`, bỏ `snippet`), `SettingsDrawer` (`aria-label="Đóng cài đặt"`).<br>• Bỏ hoàn toàn catch-all `fetch`. Triển khai strict allowlist: chỉ trả về synthetic payload đã khai báo, từ chối ném lỗi đối với mọi request ngoài danh mục.<br>• Nhúng font tự lưu trữ **Be Vietnam Pro** (Regular, Medium, SemiBold) dạng base64 data URI trực tiếp vào CSS, gọi `document.fonts.load()` và kiểm chứng `document.fonts.check('16px "Be Vietnam Pro"') === true` trên toàn bộ 96 lượt chạy. | **ĐÃ KHẮC PHỤC (CLOSED)** |
| **P6-02** (Coverage Mapping & Gaps) | P2 | OPEN | • Đối chiếu chính xác theo bản kiểm kê gốc `PHASE7_BATCH06_RUNTIME_INVENTORY_01.md`: **16 nhóm trang + shell dùng chung + 5 drawers/modals tương tác**.<br>• Khai báo trước danh mục định danh (`EXPECTED_MANIFEST`) gồm **96 bản ghi** (22 bề mặt x đa viewport x Light/Dark theme).<br>• Phân định minh bạch giữa: (1) Kết quả đo đạc viewport thực tế bằng Playwright Chromium, (2) Kiểm chứng tương tác bẫy focus/Escape bằng JSDOM, (3) Các bài kiểm tra kế thừa từ Fix07/Gói 5 không đổi source, và (4) Hạng mục cần Authenticated Integration về sau. | **ĐÃ KHẮC PHỤC (CLOSED)** |
| **P6-03** (Chống False PASS trong Runner) | P2 | OPEN | • Thêm cơ chế kiểm tra `EXPECTED_MANIFEST`: số lượng thực chạy khác số lượng khai báo lập tức bị coi là `FAIL` (chặn đứng `empty-matrix`).<br>• Kiểm tra tọa độ vùng nhìn thực của Composer (`top >= -1 && bottom <= windowInnerHeight + 1 && left >= -1 && right <= windowInnerWidth + 1 && width > 0 && height > 0`) và tính khả dụng của nút gửi (chặn đứng `offscreen-composer` trôi top 2000px).<br>• Bắt buộc kiểm tra các thẻ ngữ nghĩa đặc thù theo từng màn hình (`requiredTargets`); thiếu bất kỳ thẻ nào bị đánh rớt `FAIL` (chặn đứng `missing-composer`).<br>• Tái lập và xác nhận cả 3 failure witnesses đều cho kết quả `FAIL` và mã thoát nonzero (`status: 1`). Lượt control sạch đạt `PASS` tuyệt đối (`status: 0`). | **ĐÃ KHẮC PHỤC (CLOSED)** |
| **P6-04** (Kịch bản Demo & Persona) | P2 | OPEN | • Soạn mới hoàn toàn `docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_02.md`.<br>• Gắn nhãn 4 mức độ kỹ thuật riêng biệt cho từng bước thao tác: `[ẢNH ĐÃ RENDER / ĐO VIEWPORT]`, `[THAO TÁC JSDOM ĐÃ KIỂM CHỨNG]`, `[CHỈ SOẠN KỊCH BẢN DEMO]`, `[CẦN AUTHENTICATED INTEGRATION VỀ SAU]`.<br>• Thống nhất Persona: Nhân viên Nguyễn Văn An (Clearance `INTERNAL`) được phép xem quy trình `INTERNAL` trong Chat; sau đó bị từ chối `DENY` (`INSUFFICIENT_CLEARANCE`) trong Simulator khi thử truy cập tài liệu mật `RESTRICTED`. Quản trị viên xử lý bằng việc cấp Ủy quyền tạm thời.<br>• Làm rõ cơ chế tương tác hai bước của Simulator: đổi chọn đối tượng sẽ hủy kết quả cũ, bắt buộc bấm nút "Kiểm tra truy cập" để sinh kết quả mới.<br>• Loại bỏ các giả định không có căn cứ (IronSession, MinIO, SSE), sử dụng đúng thuật ngữ kỹ thuật của mã nguồn (JOSE JWT, ndjson streaming). | **ĐÃ KHẮC PHỤC (CLOSED)** |

---

## 2. Bảng Đối chiếu Độ phủ Toàn diện (Comprehensive Coverage Mapping)

Đối chiếu chi tiết 16 trang nghiệp vụ và shell từ bản kiểm kê gốc `PHASE7_BATCH06_RUNTIME_INVENTORY_01.md`:

| STT | Bề mặt / Trang theo Inventory Gốc | Đường dẫn / Component Thực tế | Phương pháp Kiểm chứng Thực thi | Mã Ảnh chụp Minh chứng | Ghi chú Trạng thái & Ranh giới |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | `login` | `/login`<br>`LoginScene` | Playwright Chromium (4 viewports, Light & Dark) | `login-1440x900-light.png`<br>`login-320x568-dark.png` (8 ảnh) | **PASS** — Đạt chuẩn contrast > 4.5:1, không tràn ngang. Flow auth backend thuộc vòng tích hợp. |
| **2** | `chat` (Welcome Empty) | `/app`<br>`ChatWorkspace` (Empty) | Playwright Chromium (4 viewports, Light & Dark) | `chat-welcome-1440x900-light.png`<br>`chat-welcome-320x568-light.png` (8 ảnh) | **PASS** — Kiểm tra 4 action cards, composer hiển thị đúng font Be Vietnam Pro, nút gửi disabled khi trống. |
| **3** | `chat` (Active Thread & Citation) | `/app?conversation=conv-fdi`<br>`ChatWorkspace` | Playwright Chromium (4 viewports, Light & Dark) | `chat-thread-1440x900-light.png`<br>`chat-thread-390x844-light.png` (8 ảnh) | **PASS** — Tải hội thoại thực qua allowlist fetch: có `.chat-thread`, user bubble, assistant markdown, thẻ trích dẫn. |
| **4** | `source-viewer` (Nguồn trích dẫn) | `SourceViewer` Drawer<br>`source-viewer.tsx` | Playwright Chromium (3 viewports, Light) + JSDOM | `source-viewer-1440x900-light.png`<br>`source-viewer-390x844-light.png` (3 ảnh) | **PASS** — Drawer mở vừa vặn (`dialogPass = true`), hiển thị Điều 3.2, tabs trích đoạn, nút đóng `aria-label="Đóng nguồn"`. |
| **5** | `documents` (Danh sách) | `/app/documents`<br>`DocumentsWorkspace` | Playwright Chromium (4 viewports, Light & Dark) | `documents-1440x900-light.png`<br>`documents-320x568-dark.png` (8 ảnh) | **PASS** — Bảng dữ liệu tự động cuộn nội bộ khi màn hình hẹp, không gây tràn ngang toàn trang. |
| **6** | `documents-intake` (Modal tải lên) | Modal Tải tài liệu lên<br>`DocumentsWorkspace` | Playwright Chromium (3 viewports, Light) + JSDOM | `documents-intake-1440x900-light.png` (3 ảnh) | **PASS** — Đạt 28/28 assertions bẫy focus, phím Escape đóng modal và phục hồi focus. |
| **7** | `documents-detail` (Ngăn chi tiết) | Detail Drawer Phiên bản<br>`DocumentsWorkspace` | Playwright Chromium (3 viewports, Light) + JSDOM | `documents-detail-1440x900-light.png` (3 ảnh) | **PASS** — Đạt kiểm chứng session ownership (request cũ trả về muộn không đè session mới). |
| **8** | `knowledge` | `/app/knowledge`<br>`KnowledgeWorkspace` | Playwright Chromium (3 viewports, Light) | `knowledge-1440x900-light.png` (3 ảnh) | **PASS** — Truyền đầy đủ props items, kiểm tra bộ lọc phân loại "Hạn chế" chuẩn glossary. |
| **9** | `cases` | `/app/cases`<br>`CaseWorkspace` | Playwright Chromium (3 viewports, Light) | `cases-1440x900-light.png` (3 ảnh) | **PASS** — Lưới thẻ tình huống (`.case-grid`, `.case-card`), status chuẩn `INVESTIGATING`. |
| **10** | `history` | `/app/history`<br>`HistoryWorkspace` | Playwright Chromium (3 viewports, Light) | `history-1440x900-light.png` (3 ảnh) | **PASS** — Danh sách hội thoại, ô tìm kiếm `#history-search-input`, snippet tóm tắt. |
| **11** | `settings` (Trang tài khoản) | `/app/settings`<br>`SettingsPage` | Playwright Chromium (3 viewports, Light) | `settings-1440x900-light.png` (3 ảnh) | **PASS** — Hiển thị thẻ thông tin nhân sự, email nội bộ và phân quyền tài khoản. |
| **12** | `settings-drawer` (Ngăn cài đặt) | `SettingsDrawer`<br>`settings-drawer.tsx` | Playwright Chromium (3 viewports, Light) + JSDOM | `settings-drawer-1440x900-light.png` (3 ảnh) | **PASS** — Dialog cài đặt mở vừa vặn khung nhìn, nút đóng có nhãn `aria-label="Đóng cài đặt"`. |
| **13** | `forbidden` | `/app/forbidden`<br>`PermissionDenied` | Playwright Chromium (3 viewports, Light) | `forbidden-1440x900-light.png` (3 ảnh) | **PASS** — Thông báo lỗi từ chối truy cập (403) chuẩn VAB. |
| **14** | `audit` (Nhật ký kiểm toán) | `/app/audit`<br>`AuditPage` | Playwright Chromium (3 viewports, Light) | `audit-1440x900-light.png` (3 ảnh) | **PASS** — Màn hình placeholder theo đúng hiện trạng source: `EmptyState` "Chưa tải dữ liệu kiểm toán". |
| **15** | `admin-overview` | `/app/admin`<br>`AdminOverviewView` | Playwright Chromium (3 viewports, Light) | `admin-overview-1440x900-light.png` (3 ảnh) | **PASS** — 4 thẻ thống kê hệ thống hiển thị sắc nét trong khung `AdminFrame`. |
| **16** | `admin-organization` | `/app/admin/organization`<br>`OrgTreeView` | Playwright Chromium (4 viewports, Light & Dark) | `admin-organization-1440x900-light.png`<br>`admin-organization-320x568-dark.png` (8 ảnh) | **PASS** — Cây phân cấp đơn vị: huy hiệu `Tham chiếu` (Official Skeleton) & `Thí điểm` (Pilot Demo). |
| **17** | `admin-users` | `/app/admin/users`<br>`UsersAdminView` | Playwright Chromium (4 viewports, Light & Dark) | `admin-users-1440x900-light.png`<br>`admin-users-320x568-dark.png` (8 ảnh) | **PASS** — Bảng người dùng có thanh cuộn nội bộ khi màn hình hẹp (< 720px), không vỡ layout. |
| **18** | `admin-policies` | `/app/admin/policies`<br>`DocumentPoliciesView` | Playwright Chromium (3 viewports, Light) | `admin-policies-1440x900-light.png` (3 ảnh) | **PASS** — Bảng chính sách tài liệu V2, liên kết đơn vị và chức vụ hợp lệ. |
| **19** | `admin-restricted` | `/app/admin/restricted-groups`<br>`RestrictedGroupsView` | Playwright Chromium (3 viewports, Light) | `admin-restricted-1440x900-light.png` (3 ảnh) | **PASS** — Danh sách nhóm kiểm soát rủi ro và thành viên được gán quyền. |
| **20** | `admin-simulator` | `/app/admin/simulator`<br>`PermissionSimulatorView` | Playwright Chromium (3 viewports, Light) + JSDOM | `admin-simulator-1440x900-light.png` (3 ảnh) | **PASS** — Nút "Kiểm tra truy cập" (`submit`), đạt 8/8 kịch bản chống stale kết quả. |
| **21** | `admin-delegations` (Danh sách) | `/app/admin/delegations`<br>`DelegationsView` | Playwright Chromium (3 viewports, Light) | `admin-delegations-1440x900-light.png` (3 ảnh) | **PASS** — Bảng ủy quyền tạm thời với các trạng thái "Đang hiệu lực", "Chờ duyệt". |
| **22** | `admin-delegations-create` (Modal tạo) | Modal Tạo ủy quyền<br>`DelegationsView` | Playwright Chromium (3 viewports, Light) + JSDOM | `admin-delegations-create-1440x900-light.png` (3 ảnh) | **PASS** — Modal mở với bẫy focus, nút đóng có nhãn `aria-label="Đóng tạo ủy quyền"`. |

**Tổng kết ma trận:** 22 bề mặt độc lập = 96 bản ghi đo đạc Chromium (`EXPECTED_MANIFEST`). Toàn bộ 16 trang từ inventory gốc được kiểm kê minh bạch, không làm tròn hay che giấu gap.

---

## 3. Bằng chứng Thực thi: Lượt Control và 3 Phép thử Bắt lỗi (P6-03)

Toàn bộ các lượt chạy được thực thi qua bộ kiểm soát tiến trình `safe-run.mjs`, ghi nhận đầy đủ `stdout.log`, `stderr.log` và mã thoát thực tế (`exit.json`) tại thư mục `work/phase7/package06-gemini-fix01/` và đã được sao chép đối chứng sang `docs/reviews/evidence/phase7-package06-verification02/`:

```
work/phase7/package06-gemini-fix01/
├── control.exit.json           -> status: 0 (PASS tuyệt đối)
├── control.stdout.log          -> Ghi nhận 96/96 measurements PASS
├── control.stderr.log          -> Rỗng (0 lỗi)
├── missing-composer.exit.json  -> status: 1 (FAIL chính xác)
├── missing-composer.stderr.log -> [RECORD FAIL] chat-welcome-* -> targets:false
├── offscreen-composer.exit.json-> status: 1 (FAIL chính xác)
├── offscreen-composer.stderr.log-> [RECORD FAIL] chat-welcome-* -> composer:false (top 2000px)
├── empty-matrix.exit.json      -> status: 1 (FAIL chính xác)
├── empty-matrix.stderr.log     -> [GUARD REJECTION] Manifest has 0 execution records! Setting FAIL.
├── fix07-matrix.exit.json      -> status: 0 (8/8 scenarios, 27 assertions PASS)
├── loading-probe.exit.json     -> status: 0 (19/19 checks PASS)
└── documents-lifecycle.exit.json -> status: 0 (28/28 checks PASS)
```

### Chi tiết 4 Kết quả Kiểm chứng Chính:

1. **Lượt Control Sạch (Clean Control Run):**
   - Lệnh: `node work/phase7/package06-gemini-fix01/safe-run.mjs control work/phase7/package06-gemini-fix01/full-verification-runner.mjs`
   - Bản ghi khai báo trước: **96** | Bản ghi thực chạy: **96**
   - Đạt chuẩn (`PASS`): **96/96** | Thất bại (`FAIL`): **0**
   - Lỗi tràn ngang trang (`hasPageHorizontalOverflow`): **0**
   - Cuộn nội bộ bảng (`tableScrollPass`): **96/96**
   - Độ vừa vặn của Dialog/Drawer (`dialogPass`): **96/96**
   - Khả năng sử dụng của Composer (`composerPass`): **16/16** (Chat surfaces)
   - Tải font Be Vietnam Pro (`fontLoaded`): **96/96**
   - Lỗi Runtime (Page errors / Console errors): **0**
   - **Mã thoát thực tế:** `0` (`PASS`).

2. **Phép thử 1: Missing Composer (`--seam=missing-composer`):**
   - Hành vi tiêm lỗi: Xóa bỏ thẻ textarea composer khỏi DOM.
   - Kết quả runner: Lập tức phát hiện thiếu target ngữ nghĩa bắt buộc, đánh dấu 8 bản ghi `chat-welcome` là `FAIL` (`targets: false`).
   - Tổng kết: 88 PASS, 8 FAIL.
   - **Mã thoát thực tế:** `1` (`FAIL`) — Không còn tình trạng false PASS.

3. **Phép thử 2: Offscreen Composer (`--seam=offscreen-composer`):**
   - Hành vi tiêm lỗi: Đặt vị trí composer fixed tại `top: 2000px` (nằm ngoài viewport 568px/844px/900px).
   - Kết quả runner: Kiểm tra biên độ tọa độ phát hiện composer nằm ngoài viewport (`inViewport = false`), đánh dấu 8 bản ghi `chat-welcome` là `FAIL` (`composer: false`).
   - Tổng kết: 88 PASS, 8 FAIL.
   - **Mã thoát thực tế:** `1` (`FAIL`) — Không còn tình trạng chỉ kiểm tra width mà bỏ qua vị trí màn hình.

4. **Phép thử 3: Empty Matrix (`--seam=empty-matrix`):**
   - Hành vi tiêm lỗi: Yêu cầu runner thực thi ma trận rỗng (0 bản ghi).
   - Kết quả runner: Guard 1 kích hoạt ngay từ đầu: `[GUARD REJECTION] Manifest has 0 execution records! Setting FAIL.`
   - Tổng kết: 0 executed, 0 passed.
   - **Mã thoát thực tế:** `1` (`FAIL`) — Không còn tình trạng ma trận rỗng vẫn trả về PASS.

---

## 4. Kiểm chứng Hồi quy Bộ Probe Kế thừa (JSDOM Interactions)

Các bộ probe tương tác chuyên sâu đã được sao chép và thực thi độc lập với đầy đủ log:
1. `validate-fix07-matrix.mjs`:
   - 8 kịch bản / 27 assertions: `group-deny-trace`, `stale-result-subject`, `user-change-during-pending`, `doc-change-during-pending`, `interleaved-a-before-b`, `interleaved-b-before-a`, `old-request-rejected`, `case-detail-modal`.
   - Kết quả: **27/27 PASS**, mã thoát `0`.
2. `verify-loading-probe.mjs`:
   - 19 checks: Khử pending GET khi bấm Escape, không mở lại detail khi response về muộn, Escape lồng nhau đóng modal trên trước và trả focus chuẩn, thuật ngữ "Hạn chế" đồng nhất.
   - Kết quả: **19/19 PASS**, mã thoát `0`.
3. `verify-documents-lifecycle.mjs`:
   - 28 checks: Quyền sở hữu phiên (Session ownership), chuyển đổi Document A -> Document B khi A đang pending, kết quả cũ của A không ghi đè B, stale error không hiển thị trên phiên mới.
   - Kết quả: **28/28 PASS**, mã thoát `0`.

---

## 5. Bằng chứng Bảo toàn Mã nguồn Tuyệt đối (Source Preservation Audit)

Bảng đối chiếu mã băm SHA-256 khẳng định 20 tệp nguồn trọng yếu và toàn bộ thư mục `src/` không hề bị thay đổi hay can thiệp bất kỳ byte nào trong suốt quá trình thực hiện Fix01:

| Tệp Nguồn Sản phẩm | SHA-256 Checkpoint Gói 5 | SHA-256 Sau Gói 6 Fix01 | Trạng thái Bảo toàn |
| :--- | :--- | :--- | :---: |
| `src/components/documents/documents-workspace.tsx` | `c122dae42dcbe84e02982ae72a4e9a016b2340f2e192f45bb62d5560f0cfa39d` | `c122dae42dcbe84e02982ae72a4e9a016b2340f2e192f45bb62d5560f0cfa39d` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/knowledge-workspace.tsx` | `18d71255d52dc237f05e20d2787066e050f8d25ab96b877caeb77c925fc3d332` | `18d71255d52dc237f05e20d2787066e050f8d25ab96b877caeb77c925fc3d332` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/admin/org-tree-view.tsx` | `e27a51a177cd13bf8cb80fcdc58125f5dca003be431cf38439d383c1468948e9` | `e27a51a177cd13bf8cb80fcdc58125f5dca003be431cf38439d383c1468948e9` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/admin/admin-frame.tsx` | `c3370c4cc3c9f1372b416733b025113c1c13d2fe0aec7be135b91ccbf4c20fc5` | `c3370c4cc3c9f1372b416733b025113c1c13d2fe0aec7be135b91ccbf4c20fc5` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/admin/admin-nav-tabs.tsx` | `98ff6fc05623875a4da28f1c78898a4a91337a81eea1e09a6ba7fbb4d3d47c1b` | `98ff6fc05623875a4da28f1c78898a4a91337a81eea1e09a6ba7fbb4d3d47c1b` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/admin/admin-overview-view.tsx` | `7a5426cf5567b6050c69b9b364945512743d244e1fef5fa4a39d8ae2d0e35edc` | `7a5426cf5567b6050c69b9b364945512743d244e1fef5fa4a39d8ae2d0e35edc` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/admin/users-admin-view.tsx` | `cd4c8f5cb151a5273d0d5023ee0a1d797fae66156ea8808c06a6fea24a1be717` | `cd4c8f5cb151a5273d0d5023ee0a1d797fae66156ea8808c06a6fea24a1be717` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/admin/document-policies-view.tsx` | `8b8b8b01c95f7e6963c61ade48f52cdaf4bb6dbb78de61f198e86c5339feaad4` | `8b8b8b01c95f7e6963c61ade48f52cdaf4bb6dbb78de61f198e86c5339feaad4` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/admin/restricted-groups-view.tsx` | `b165fc32849b99e26e709d109b22661b90663a3af5d54aa585c966e8fcaad794` | `b165fc32849b99e26e709d109b22661b90663a3af5d54aa585c966e8fcaad794` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/admin/permission-simulator-view.tsx`| `ec900161679d1a86ef9454e2a900e6cfc425d0430330d1f1d25b211de6c3aa5d` | `ec900161679d1a86ef9454e2a900e6cfc425d0430330d1f1d25b211de6c3aa5d` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/admin/delegations-view.tsx` | `f5810ce2f462a147f8ecf08d5f01c8c54f4179633dc7842c0f55bc5d9e8f9ce0` | `f5810ce2f462a147f8ecf08d5f01c8c54f4179633dc7842c0f55bc5d9e8f9ce0` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/chat-workspace.tsx` | `d678ce979d888d011b281c20ea95bee4fa279e69372bf50d7e4d9d54ede1a82e` | `d678ce979d888d011b281c20ea95bee4fa279e69372bf50d7e4d9d54ede1a82e` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/case-workspace.tsx` | `a8ac456318e39f8651a17ab098d7d9e41121eabf77b6209c8d50317c4be3ac44` | `a8ac456318e39f8651a17ab098d7d9e41121eabf77b6209c8d50317c4be3ac44` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/history-workspace.tsx` | `5a757c421be00378ea07045d7d02f5b46bbc1fee835a2c284adb1693462db99f` | `5a757c421be00378ea07045d7d02f5b46bbc1fee835a2c284adb1693462db99f` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/source-viewer.tsx` | `073bf95caccd43c254b341fe224f7919c274c622e7fc869bdb4aba998563c3af` | `073bf95caccd43c254b341fe224f7919c274c622e7fc869bdb4aba998563c3af` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/settings-drawer.tsx` | `ab085444c8fe3dded339b9d858b6bb7b1608315d23f7a843298f0d0193984667` | `ab085444c8fe3dded339b9d858b6bb7b1608315d23f7a843298f0d0193984667` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/states.tsx` | `f8f0ad911f5514f6bd578965259f13e4b43f483ce94e5998c97e4d5bcae46618` | `f8f0ad911f5514f6bd578965259f13e4b43f483ce94e5998c97e4d5bcae46618` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/app-shell.tsx` | `d24a9552d3188058292948d4369a04acebdaeb46934e3d37ff528f4a51d9ceb4` | `d24a9552d3188058292948d4369a04acebdaeb46934e3d37ff528f4a51d9ceb4` | **KHÔNG ĐỔI (0 byte)** |
| `src/components/login-scene.tsx` | `b4bb612dfa1707d44275e72cc2ce0fcff59b6550c49dc21ad04b8dfb7128f771` | `b4bb612dfa1707d44275e72cc2ce0fcff59b6550c49dc21ad04b8dfb7128f771` | **KHÔNG ĐỔI (0 byte)** |
| `src/app/globals.css` | `df6a98b8719baaa2be55ff5b6aee7d46519d04d3f3da8043afeb75af66985c28` | `df6a98b8719baaa2be55ff5b6aee7d46519d04d3f3da8043afeb75af66985c28` | **KHÔNG ĐỔI (0 byte)** |

---

## 6. Ranh giới Kỹ thuật & Bàn giao Codex Thẩm định

1. **Ranh giới nghiệm thu:**
   - Báo cáo này hoàn thành kiểm chứng tổng hợp trong phạm vi **UI / No-DB** của Gói 6 (Lượt 1 / Fix01).
   - Không tuyên bố hoàn thành toàn bộ Phase 7, không tự đóng các Gate tích hợp có cơ sở dữ liệu (PostgreSQL 5432), không xác nhận cảm nhận trực quan cuối cùng của người dùng.
   - Các luồng kết nối cơ sở dữ liệu thật, streaming LLM thật và cookie phiên JOSE thật sẽ được nghiệm thu trong giai đoạn Authenticated Integration (R08/Gate).
2. **Hồ sơ bàn giao đính kèm:**
   - Báo cáo kiểm chứng: `docs/reviews/PHASE7_PACKAGE06_GEMINI_VERIFICATION_REPORT_02.md`.
   - Bản thảo kịch bản demo: `docs/reviews/PHASE7_DEMO_SCRIPT_DRAFT_02.md`.
   - Toàn bộ bằng chứng đo đạc, log thực thi, kết quả kiểm thử và 96 ảnh chụp PNG tại: `docs/reviews/evidence/phase7-package06-verification02/`.
   - Kính chuyển hồ sơ tới **Codex Reviewer** để tiến hành thẩm định và ban hành **Verdict 02 (Gói 6)**.
