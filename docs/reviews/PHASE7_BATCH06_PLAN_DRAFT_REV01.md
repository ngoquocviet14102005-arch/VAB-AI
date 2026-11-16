# PHASE 7 · Đợt 06 — Kế hoạch đề xuất (T252–T254, trình tự T255–T262) — REV01

> **DRAFT — khảo sát tĩnh và kế hoạch đề xuất; chưa sửa giao diện, chưa kiểm chứng runtime, chưa được phép triển khai các gói công việc.**

**Mã nhiệm vụ**: VAB-AI-P7-T252-BATCH06-PLAN-01 (REV01) · **Ngày**: 30/10/2026 · **Người soạn**: Claude · **Trạng thái**: chờ Codex review, sau đó chờ chỉ thị riêng của người dùng.
**REV01 — sửa theo Codex review kế hoạch 01 (CHANGES REQUESTED)**: (1) **P7-PLAN-01**: skip-link đã tồn tại trong `src/components/app-shell.tsx:24` — gỡ nhận định "không có skip-link" và mọi đề xuất thêm skip-link; thay bằng xác minh runtime bàn phím/focus; (2) **P7-PLAN-02**: runner R08 và manifest 34 định danh giữ đóng băng — bổ sung §3.5 đặc tả một hồ sơ kiểm chứng Phase 7 riêng, không dùng R08 cho test mới; (3) sửa mô tả baseline (4 desktop + 1 mobile + 2 cắt phần tử); (4) thay 9 quyết định bằng **mặc định kỹ thuật đề xuất** (§8) và chỉ giữ **một** quyết định thật sự của người dùng; (5) thêm các lưu ý về đếm ARIA, `HistoryWorkspace`, ranh giới lỗi Next và việc đọc Gate §12/open items trước khi chốt inventory. Bản gốc `PHASE7_BATCH06_PLAN_DRAFT.md` được giữ nguyên để đối chiếu (hash ghi ở review).

**Nhãn bằng chứng**: **[SRC]** quan sát từ source hiện tại (đã đọc, chưa chạy); **[CALC]** tính toán từ mã màu/số liệu trong source; **[LS]** bằng chứng lịch sử (lượt chạy cũ, không phải kiểm thử mới); **[CB]** chưa biết/chưa xác minh. Không mục nào trong tài liệu này là lỗi runtime đã tái hiện.

## 0. Nền hiện hành (không thay đổi bởi tài liệu này)
- Gate Phase 6 **đã đóng theo quyết định người dùng, chỉ ở phạm vi prototype** với giới hạn đã ghi (`PHASE6_PROTOTYPE_ACCEPTANCE_2026-10-30.md`). Runner R08 ACCEPTED. Smoke production chỉ chấp nhận hẹp cho đăng nhập/đọc trang; deviation no-fake S-PS01-01 còn mở; nguyên nhân các lỗi stability cũ và warning stream r04 chưa rõ; upload/AI/embeddings/live ClamAV/provider/IdP/cloud/RLS **chưa nghiệm thu**; staging/production **PENDING / NOT-LIVE-VALIDATED**.
- Phase 7 **chưa được phép mở** (`docs/EXECUTION_BACKLOG.md`, `PHASE6_PROTOTYPE_ACCEPTANCE`). Việc lập kế hoạch này được người dùng đồng ý; **không** đồng nghĩa cho phép thực hiện bất kỳ gói nào bên dưới. Cờ `phase7_started` không bị đổi.
- Tài liệu này chỉ thêm một file mới; không sửa app/UI/CSS/test/runner/baseline/Gate.

## 1. T252 — Phạm vi đề xuất của Phase 7 (prototype)

### 1.1 Mục tiêu (đề xuất)
Làm cho **prototype** dễ hiểu và dễ trình diễn trên dữ liệu synthetic, bằng cách: (1) trạng thái giao diện rõ ràng (loading/empty/error/success) ở các màn hiện có; (2) nhãn và thông báo tiếng Việt thống nhất; (3) hiển thị đúng ở 1440, 1024, 390 px; (4) tiếp cận cơ bản (bàn phím, focus, ARIA, tương phản) ở mức rà soát nội bộ, không phải chứng nhận; (5) hành trình demo có kịch bản và dữ liệu tất định.

### 1.2 Trong phạm vi (đề xuất)
Chỉ chỉnh **các màn hình và luồng đã tồn tại**: đăng nhập; chat + lịch sử; knowledge + tài liệu + xem nguồn; cases; admin (tổng quan, tổ chức, người dùng, chính sách, nhóm hạn chế, simulator, ủy quyền); audit (hiển thị placeholder hiện có); settings; màn từ chối truy cập. Nhãn/copy tiếng Việt, trạng thái, responsive, ARIA/focus/contrast; kiểm thử tương ứng với thay đổi; chuẩn bị hành trình demo (kịch bản, câu hỏi demo, dữ liệu seed đã có).

### 1.3 Ngoài phạm vi (không làm, không mặc nhiên được phép)
- Tính năng nghiệp vụ mới, dashboard mới, màn hình mới, truy vấn/bộ lọc audit thực sự (màn audit hiện là placeholder có chủ đích — [SRC] `src/app/app/audit/page.tsx`).
- Tích hợp **provider AI / ClamAV / SSO-IdP / cloud / RLS thật**; mở rộng sang production hoặc staging; sửa guard (`FILE_SCANNER`, fake-provider guard); xử lý deviation S-PS01-01.
- Thay đổi kiến trúc phân quyền, schema DB, migration, hạ tầng enterprise.
- Chạy lại toàn bộ kiểm thử Phase 6 chỉ để gom thêm lượt PASS; điều tra/khắc phục stability E2E (hạng mục riêng, vẫn OPEN).
- Chứng nhận tiếp cận (WCAG) chính thức; phê duyệt của VietABank.

### 1.4 Tiêu chí của Phase 7 (đề xuất, quan sát được)
Mỗi tiêu chí gắn với gói ở §5: (a) mọi màn trong §2 có đủ trạng thái loading/empty/error áp dụng được, được liệt kê trong bảng và kiểm bằng test/ảnh tương ứng; (b) không có chuỗi enum thô (vd. `OFFICIAL_SKELETON`) hiển thị cho người dùng cuối ngoài vùng kỹ thuật được duyệt; (c) mỗi màn trong §2 được kiểm ở 1440/1024/390 px không có tràn ngang, không che nội dung chính, không mất điều khiển; (d) điều hướng bàn phím và focus nhìn thấy được trên các điều khiển chính; tương phản chữ nhỏ ≥ 4,5:1 theo tính toán; (e) hành trình demo chạy lại được theo kịch bản với dữ liệu seed tất định; (f) mọi thay đổi có test hoặc ảnh baseline đi kèm, không nới assertion.

## 2. T253 — Kiểm kê màn hình và trạng thái (khảo sát tĩnh)

**Cách đọc bảng.** Số liệu "tín hiệu tĩnh" là đếm chuỗi trong file (loading/empty/error/ARIA…); đây chỉ là chỉ báo thô, **không** phải đánh giá chất lượng hay lỗi. "Điểm cần khảo sát" là giả thuyết từ source, cần xác minh trên ứng dụng trước khi coi là lỗi. Ưu tiên: **P1** ảnh hưởng demo/luồng chính, **P2** cải thiện rõ, **P3** nếu còn thời gian.

| # | Màn hình | Route / file chính | Trạng thái hiện có [SRC] | Điểm cần khảo sát / cải thiện | Ưu tiên (lý do) |
|---|---|---|---|---|---|
| 1 | Đăng nhập | `/login` — `src/app/login/page.tsx`, `src/components/login-form.tsx` (152 dòng) | Loading: `pending` khi submit. Error: `role="alert"` với 4 mã lỗi (`invalid_credentials`, `rate_limited`, `invalid_input`, `service_unavailable`) + lỗi kết nối. Success: chuyển hướng. Có unit test `login-form.test.tsx`. Không có empty (không áp dụng) | Kiểm nhãn thông báo từng mã lỗi; focus vào alert sau lỗi (chưa thấy trong source — [CB]); nút hiện/ẩn mật khẩu có `aria-label` (đã có) | P2 — màn đầu tiên của demo, đã khá đầy đủ |
| 2 | Chat | `/app` — `src/app/app/page.tsx`, `src/components/chat-workspace.tsx` (927), `assistant-response.tsx`, `assistant-feedback.tsx`, `ask-ai-input.tsx`, `ai-orb.tsx` | Loading: nhãn tiến trình theo giai đoạn ("Đang xử lý…", "Đang tìm và đối chiếu nguồn…"…), "Đang tải cuộc hội thoại…". Error: `role="alert"` (dòng ~715) và thông báo trong state; có nhánh rate-limit "Thử lại sau 60 giây". Empty: màn chào (`showWelcome`). Success: câu trả lời có nguồn/feedback. Test đơn vị cho response/feedback/orb | (a) bảng ánh xạ giai đoạn dùng khóa tiếng Anh nội bộ ("Understanding input"…) — kiểm xem khóa có lộ ra UI không (chỉ nhãn đã ánh xạ được thấy trong source); (b) nhãn "Hội sở chính" và tiêu chuẩn an toàn (backlog T256); (c) vùng thông báo trạng thái cho trình đọc màn hình (có 1 `role=status/aria-live` — [CB] đủ chưa) | **P1** — luồng demo chính (chat → citation → case) |
| 3 | Lịch sử hội thoại | `/app/history` — `src/app/app/history/page.tsx`, `src/components/history-workspace.tsx` (254) | Loading: có (3 tín hiệu). Empty: "Chưa có lịch sử hội thoại". **Error: không có thông báo** — nguồn có `.catch(() => {})` (dòng ~36) và `catch {}` (dòng ~90) nuốt lỗi, và nhánh phản hồi HTTP không-ok trả mảng rỗng (theo Codex review) nên lỗi có thể lẫn với trạng thái trống | Khi API lỗi người dùng có thể thấy trạng thái trống/không đổi mà không biết lỗi — **giả thuyết từ source [SRC], chưa tái hiện**. Không có breakpoint responsive trong file (0 tiền tố `sm:/md:/lg:`) — cần xem qua container cha | **P1** — trạng thái lỗi bị che có thể làm demo khó hiểu |
| 4 | Knowledge + xem nguồn | `/app/knowledge` — `src/app/app/knowledge/page.tsx`, `knowledge-workspace.tsx` (417), `source-viewer.tsx` (310), `embedding-diagnostics.tsx` | Loading, empty, error (`role=alert` + "Thử lại"), `role=status`. Page có `try/catch` + thông báo lỗi dự phòng (Đợt 01, backlog T253). Visual baseline 1280×720 [LS] | Thông báo "Không tải được trạng thái embedding" dùng chung cho lỗi GET và POST (Codex review S-R01-01) — cân nhắc tách lời nhắn; `focus-visible` không thấy trong `knowledge-workspace` (0 tín hiệu) — [CB] đã có style focus mặc định? | P2 |
| 5 | Tài liệu (governance) | `/app/documents` — `src/app/app/documents/page.tsx`, `src/components/documents/documents-workspace.tsx` (1363 dòng) | Loading, empty, error (có thử lại), `role=status`; page có `try/catch`. Là component lớn nhất | Độ phức tạp cao → rủi ro thiếu nhất quán nhãn/trạng thái giữa các tab; **không có visual baseline** [SRC e2e/…snapshots]; upload cần scanner thật → ngoài phạm vi kiểm production | P2 (kiểm kê), P3 (chỉnh) |
| 6 | Cases | `/app/cases` — `src/app/app/cases/page.tsx`, `src/components/case-workspace.tsx` (857) | Loading (3), empty (6), error (`role=alert`, retry), `role=status`; page `try/catch` + fallback (Đợt 01). Ngăn kéo chi tiết case trên mobile (thử nghiệm có tên "Quay lại danh sách") | Test mobile liên quan (interaction-audit:246) từng FAIL trong lượt cũ với lỗi cấp phát phía server [LS, Codex verdict E-R08-01] — **không** suy ra lỗi giao diện; khảo sát luồng tạo case → chi tiết ở 390 px | **P1** — nằm trong hành trình demo |
| 7 | Admin — Tổng quan | `/app/admin` — `src/app/app/admin/page.tsx` (158), `admin/layout.tsx`, `admin-nav-tabs.tsx` | Dữ liệu `await adminService.getOverviewStats()` ở server, **không có try/catch** trong page; **không có `error.tsx`** trong `src/app` ([SRC]: 0 file) | Lỗi DB/service ở server có thể rơi vào trang lỗi mặc định của Next — **giả thuyết [SRC], chưa tái hiện**; tab điều hướng admin có 1 ARIA | P2 |
| 8 | Admin — Tổ chức | `/app/admin/organization` — `org-tree-view.tsx` (229) | Empty (1). Hiển thị trực tiếp nhãn `OFFICIAL_SKELETON` / `PILOT_DEMO` (dòng 84, 92, 167–169) | Enum thô hiển thị cho người dùng cuối; backlog T256 yêu cầu rà soát nhãn này. Cần quyết định nhãn tiếng Việt (§8) | P2 (nhãn) |
| 9 | Admin — Người dùng | `/app/admin/users` — `users-admin-view.tsx` (509) | Error (2), nút lưu có "Đang lưu…"; **không empty**, **0 ARIA**; bảng nhiều cột (11 tín hiệu responsive) | Dùng `[PILOT]/[SKELETON]` trong danh sách chọn (dòng 359) — nhãn kỹ thuật; bảng ở 390 px — [CB]; thiếu ARIA cho bảng/biểu mẫu | P2 |
| 10 | Admin — Chính sách tài liệu | `/app/admin/policies` — `document-policies-view.tsx` (641) | Error (2); "Đang lưu…"; 0 ARIA | Cùng nhóm với #9; chữ `#98A2B3` dùng làm nội dung ("Chưa xác định", "Tiêu chuẩn") — xem §3 | P2 |
| 11 | Admin — Nhóm hạn chế | `/app/admin/restricted-groups` — `restricted-groups-view.tsx` (299) | Empty (1), error (4); 0 ARIA; chữ `#98A2B3` ở trạng thái rỗng (dòng 184) | Như #10 | P3 |
| 12 | Admin — Simulator | `/app/admin/simulator` — `permission-simulator-view.tsx` (452) | Error (2); "Đang đánh giá…" trên nút chạy; bảng vết kiểm 10 bước; 0 ARIA | Kết quả mô phỏng chưa rõ vùng thông báo cho trình đọc màn hình — [CB]; backlog T255 | P2 |
| 13 | Admin — Ủy quyền | `/app/admin/delegations` — `delegations-view.tsx` (795) | Error (5), empty (1); "Đang xử lý…"; nhiều trạng thái (đã xác nhận trong source: `ACTIVE`, `PENDING_APPROVAL`, `EXPIRED`, `REVOKED`, có lọc theo từng trạng thái); 0 ARIA; chữ `#98A2B3` (dòng 435, 471) | Nhiều nhánh trạng thái → nên có bảng trạng thái–nhãn thống nhất; backlog T255; đã có e2e chức năng [LS] | P2 |
| 14 | Audit | `/app/audit` — `src/app/app/audit/page.tsx` (19) | Chỉ `EmptyState`: "Chưa tải dữ liệu kiểm toán… lên kế hoạch cho giai đoạn tiếp theo" | Placeholder có chủ đích; thông điệp "giai đoạn tiếp theo" có thể gây hiểu nhầm khi demo → chỉ xét sửa **copy**, không thêm tính năng | P3 |
| 15 | Cài đặt | `/app/settings` — `src/app/app/settings/page.tsx` (126) | Trang server tĩnh, đăng xuất bằng form POST; không loading/empty/error (không áp dụng nhiều) | Rà nhãn, thứ tự focus, nút đăng xuất; e2e có kiểm điều khiển cài đặt [LS] | P3 |
| 16 | Từ chối truy cập | `/app/forbidden` — `src/app/app/forbidden/page.tsx` → `PermissionDenied` (`states.tsx`) | Biểu tượng + tiêu đề "Bạn không có quyền truy cập" + mô tả; **không có hành động tiếp theo** (liên kết quay lại) | Thêm đường thoát (quay về trang chính) là thay đổi UX nhỏ — cần quyết định; test đang assert đúng tiêu đề này nên đổi chữ sẽ ảnh hưởng test | P3 |
| 17 | Khung ứng dụng (shell) | `src/app/app/layout.tsx`, `app-shell.tsx`, `app-sidebar.tsx` (299), `top-bar.tsx`, `right-context-panel.tsx` | 12 ARIA label; nhiều breakpoint (23); menu mobile "Mở menu" | **Đã có skip-link** "Chuyển đến nội dung chính" (`app-shell.tsx:24`, trỏ tới `#main-content` tại `app-shell.tsx:40`, ẩn bằng dịch chuyển và hiện khi `focus`) — cần **xác minh runtime**: Tab đầu tiên làm nó hiện ra, Enter chuyển focus/cuộn tới `<main>`, hoạt động ở 390/1024/1440; `lang="vi"` đã có (`src/app/layout.tsx`) | P2 (xác minh tiếp cận, không thêm skip-link) |

### 2.1 Quan sát xuyên suốt [SRC]
1. **Không có `error.tsx`, `loading.tsx`, `not-found.tsx`, `global-error.tsx` nào** trong `src/app` (đã đếm: 0). Phiên bản Next của dự án có thay đổi so với kiến thức phổ biến (AGENTS.md); **mọi quyết định dùng các file đặc biệt này phải đọc tài liệu trong `node_modules/next/dist/docs/` trước khi code**. Việc thiếu các file này **riêng lẻ không chứng minh cần thêm đủ mọi file**; khi sửa phải chọn ranh giới phù hợp (theo segment, theo mức độ lỗi) sau khi đọc tài liệu Next cục bộ. Hiện trạng xử lý lỗi nằm rải rác trong component (try/catch + `role="alert"`) ở knowledge/cases/documents, còn lại (admin, history) không đồng nhất.
2. **Component trạng thái dùng chung** (`src/components/states.tsx`): `EmptyState`, `LoadingState` (`role="status"`, skeleton), `PermissionDenied`. Không có `ErrorState` dùng chung; thông báo lỗi do từng component tự dựng — cơ hội thống nhất (nếu được phê duyệt).
3. **Nhóm admin có 0–1 thuộc tính ARIA mỗi view** (`admin-nav-tabs` 1, `org-tree-view` 1, còn lại 0) trong khi các khối chat/cases/knowledge có 12–23. Số đếm này **không chứng minh** view không tiếp cận được: ví dụ `users-admin-view` dùng phần tử native (`table`/`th`/`label`/`button`) có ngữ nghĩa sẵn. Ngược lại một số điều khiển chỉ-có-biểu-tượng hoặc liên kết nhãn có thể thiếu tên truy cập. Đánh giá phải dựa trên **tên truy cập tính toán, ngữ nghĩa và hành vi thực tế**, không thêm ARIA hàng loạt theo số đếm — [CB].
4. **Tương phản [CALC]**: `#98A2B3` trên `#FFFFFF` = 2,58:1 và trên `#F0F4FA` = 2,33:1 (<4,5:1 cho chữ nhỏ); `#94A3B8` = 2,56:1. Hai màu này xuất hiện 28 lần trong `src/components`+`src/app`; một số lần là placeholder/icon trang trí (có thể ngoại lệ), nhưng ít nhất 5 lần là **chữ nội dung** trong admin (delegations-view:435,471; document-policies-view:234,271; restricted-groups-view:184). `#EC2938` (màu lỗi) trên trắng = 4,25:1 và trên nền đỏ nhạt `bg-red-50` thấp hơn (nền thực tế chưa tính — [CB]). `#667085` trên `#F0F4FA` = 4,51:1 (sát ngưỡng). Đây là **tính toán từ mã màu trong source, chưa đo trên giao diện đã render**.
5. **Nhãn kỹ thuật lộ ra UI** [SRC]: `OFFICIAL_SKELETON`, `PILOT_DEMO`, `[PILOT]/[SKELETON]` ở admin (hàng #8, #9). Backlog T256 đã nêu "Hội sở chính", "tiêu chuẩn an toàn", `OFFICIAL_SKELETON/PILOT_DEMO`.
6. **Điều chưa kiểm** [CB]: hành vi runtime, thứ tự focus, vùng live, nội dung render thật ở 1440/1024/390, dark/contrast thực tế của nền chồng lớp.

## 3. T254 — Kiểm kê Playwright và visual baseline

### 3.1 Những gì đang có [SRC + LS]
- 8 file spec trong `e2e/` (1368 dòng): `admin` (10 test: 7 của Phase 5C + 3 của 5D), `auth` (3), `capture` (1, chụp ảnh ra thư mục, không so baseline), `chat` (3), `documents` (4), `interaction-audit` (5), `phase4` (1), `visual` (7). **34 định danh** — đây là danh mục chuẩn của Phase 6 (E2E 34/34 là kết quả lịch sử đã được ghi trong Gate Phase 6, không phải lượt mới).
- Baseline ảnh (`e2e/visual.spec.ts-snapshots/`, nhãn nền tảng **`chromium-win32`**): `login` 1280×720, `chat-empty` 1280×720, `knowledge` 1280×720, `cases` 1280×720, `chat-grounded-answer` 772×470 (cắt phần tử), `chat-conversational-answer` 768×106 (cắt phần tử), `chat-mobile` **390×844**. Test visual dùng đồng hồ cố định (`page.clock.setFixedTime`). Cấu hình repo (`playwright.config.ts`) chỉ có project `chromium` (Desktop Chrome → 1280×720 mặc định), `workers: 1`, `retries` chỉ khi `CI`; các lượt Gate Phase 6 dùng cấu hình riêng ở workspace runner, không phải file này.
- Khung responsive không phải ảnh: `chat.spec.ts:102` (cuộn sidebar ở 1440×900, 1440×700, 1024×768), `interaction-audit.spec.ts:246` (390×844 rồi 1024×768: kiểm "Mở menu", ngăn kéo lịch sử/case, bàn phím), `capture.spec.ts` (chụp 1440×900, 1440×700, 1024×768, 390×844 vào thư mục, không so sánh).
- Unit test giao diện: `login-form`, `ai-orb`, `assistant-response`, `assistant-feedback`, `message-timestamp`.
- **Không có công cụ kiểm tiếp cận tự động** (không có `axe` trong `package.json`); tiếp cận chỉ gián tiếp qua `getByRole`/tên truy cập trong test chức năng.

### 3.2 Phân biệt bằng chứng
Toàn bộ mục 3.1 là **bằng chứng lịch sử/đọc source**. Chưa có kiểm thử mới, chưa chụp ảnh, chưa cập nhật baseline trong nhiệm vụ này. Baseline hiện có không được tự động coi là còn khớp với giao diện sau các thay đổi UI ở Phase 7.

### 3.3 Ma trận độ phủ (màn hình × loại kiểm)
| Màn hình | Test chức năng (nguồn) | Visual baseline | 1440 | 1024 | 390 | Trạng thái lỗi/rỗng được assert |
|---|---|---|---|---|---|---|
| Đăng nhập | auth, interaction#1, phase6 smoke [LS] | 1280×720 | không | không | không | lỗi đăng nhập: chưa thấy assert riêng trong spec — [CB] |
| Chat | chat×3, interaction#2, visual×4 | 1280×720 (rỗng), cắt phần tử, 390 | capture (không so sánh) | chat.spec:102, interaction | visual mobile, interaction | rate-limit/lỗi stream: [CB] |
| Lịch sử | chat#2, interaction#5 | không | không | chat.spec | interaction | **lỗi API: không** |
| Knowledge/nguồn | interaction#3, phase4, visual | 1280×720 | không | không | không | lỗi tải: [CB] |
| Tài liệu | documents×4, interaction#4 | **không** | không | không | không | [CB] |
| Cases | phase4, interaction#5, visual | 1280×720 | không | interaction (trang chủ) | interaction (ngăn kéo) | lỗi tải: [CB] |
| Admin (6 màn) | admin.spec×7 | **không** | không | không | **không** | không |
| Ủy quyền | admin.spec 5D×3 | **không** | không | không | không | trạng thái hết hạn có test [LS] |
| Audit / Settings | interaction#4 | **không** | không | không | không | — |
| Forbidden | auth, admin.spec#1 | **không** | không | không | không | tiêu đề được assert (ràng buộc khi đổi copy) |
**Khoảng trống chính [SRC]**: baseline chỉ có **4 ảnh desktop 1280×720** (login, chat-empty, knowledge, cases) + **1 ảnh mobile 390×844** (chat-mobile) + **2 ảnh cắt phần tử** (772×470, 768×106); **không có baseline** cho tài liệu, mọi màn admin, ủy quyền, audit, settings, forbidden; **không có baseline ở 1440 và 1024**; baseline gắn nền tảng `win32`; không có kiểm tiếp cận tự động; trạng thái lỗi/rỗng hầu như không được assert.

### 3.4 Kiểm tra đề xuất (chưa chạy)
- **Viewport**: 1440×900, 1024×768, 390×844 cho từng màn trong §2 (mặc định đề xuất §3.6: giữ nguyên baseline 1280×720 hiện có, thêm các viewport này như kiểm tra bổ sung).
- **Bàn phím/focus**: Tab qua điều khiển chính theo thứ tự hợp lý; `focus-visible` nhìn thấy; Escape đóng ngăn kéo/dialog (một phần đã có); không bẫy focus.
- **ARIA**: tên truy cập cho nút/biểu mẫu/bảng; vùng thông báo (`role=status/alert`) cho trạng thái động; `lang="vi"` đã có.
- **Contrast**: tính tỷ lệ từ token màu cho chữ nội dung (ngưỡng đề xuất 4,5:1 chữ nhỏ, 3:1 chữ lớn/UI) rồi xác minh trên ảnh/DOM thực.
- **Cách thực hiện nếu được phép**: bổ sung test **theo thay đổi** (mỗi gói UI kèm test cho trạng thái/nhãn mà nó chạm), không viết lại bộ Phase 6; cập nhật baseline chỉ khi diff ảnh có chủ đích và được duyệt; dùng runner R08 và DB synthetic theo ràng buộc cũ; không tăng timeout/retry, không nới assertion, không thêm skip để che lỗi.

### 3.5 Hồ sơ kiểm chứng Phase 7 riêng (xử lý P7-PLAN-02) — chỉ đặc tả, chưa xây, chưa chạy
**Vì sao không dùng R08 cho test mới.** [SRC] `run-all-e2e-shards-r08.mjs` kiểm bằng danh mục cố định `EXPECTED_34_IDENTITIES` (missing/count/identity chính xác: `totals.expected !== expectedForRun.length` ⇒ FAIL) và `gate-e2e.config.mjs` chỉ nhận 8 spec chuẩn trong `testMatch`. Thêm test vào cùng spec làm số kỳ vọng vượt manifest; thêm spec mới thì không có định danh hợp lệ trong manifest. **R08 và manifest 34 định danh giữ đóng băng (đã ACCEPTED); không nới kiểm tra toàn vẹn, không sửa runner để chứa test Phase 7.**

**Đặc tả hồ sơ riêng (để Gói 1 xác định kiến trúc; chưa có code):**
1. Manifest riêng của Phase 7 (danh sách định danh test Phase 7, tách khỏi 34 định danh Phase 6), với kiểm tra thiếu/thừa/trùng định danh và `skipped/flaky/unexpected = 0`.
2. Cấu hình Playwright riêng (`testMatch` riêng, thư mục output mới mỗi lượt, chống va chạm thư mục trước mọi truy cập DB).
3. **Provenance + cleanup**: token theo run, `DATABASE_URL` gắn `application_name`, cleanup chính xác theo ID đã ghi (dùng module sở hữu đã được review như thư viện, không sửa); từ chối cleanup khi writer chưa dừng; journal rỗng khi kết thúc.
4. **Lifecycle**: server do mình khởi tạo, readiness có deadline, teardown xác nhận bằng exit quan sát được, cây tiến trình owned (`TreeTracker`), lỗi IPC/stream/async đưa vào kết quả; PASS chỉ khi mọi điều kiện đạt; exit code khác 0 khi thất bại.
5. `gateEligible`/nhãn kết quả riêng cho Phase 7, **không** trộn với số 34/34 của Phase 6; báo cáo tách lượt lịch sử, lượt Claude và lượt Codex.
6. Không thay đổi `retries`, timeout, assertion hay thêm `skip` để che lỗi; lỗi hạ tầng tái diễn thì ghi nhận và hỏi, không retry che lỗi.
Hồ sơ này chỉ được xây trong một gói sau khi người dùng cho phép và Codex review đặc tả; Gói 4 phụ thuộc vào đó.

### 3.6 Mặc định kỹ thuật đề xuất (thay cho việc hỏi người dùng từng lựa chọn)
| Chủ đề | Mặc định đề xuất |
|---|---|
| Baseline | Giữ **toàn bộ** baseline 1280×720 hiện có; thêm kiểm tra 1440×900, 1024×768, 390×844 và baseline mới có mục tiêu **chỉ sau khi** có bằng chứng runtime và thay đổi UI có chủ đích; không thay thế hàng loạt |
| Công cụ | Dùng Playwright đã cài + kiểm tra DOM/thủ công; **không** cài axe hay dependency mới trong gói đầu |
| Tiếp cận | Rà soát nội bộ, không chứng nhận; kiểm ngữ nghĩa native, bàn phím/focus, tương phản thực tế; không thêm ARIA hàng loạt |
| Dependency T257/T258 | Cho phép khảo sát sơ bộ sớm; việc sửa và xác minh hoàn tất sau T256; không viết lại dependency chuẩn của backlog |
| Copy | Gói 1 chỉ soạn glossary dự thảo cho thuật ngữ hiện có; giữ phân biệt provenance, không tuyên bố cấu trúc đã được ngân hàng phê duyệt; không đổi copy/assertion ở Gói 1 |
| Demo | Dev local, dữ liệu synthetic; chỉ dùng mock tất định hiện có cho demo được duyệt sau này, **không** fake provider ở production; hành trình chính chat → citation → case, admin/ủy quyền là tùy chọn trên tính năng hiện có |

## 4. Đối chiếu dependency backlog
Chuỗi theo backlog: **T252 → T253, T254, T259**; **T253 → T255 → T256 → {T257, T258, T260}**; **{T258, T257} → T261**; **{T254, T261} → T262**; T263/T266–T269/T273/T275/T276 đang **Bị chặn** (cần PostgreSQL cô lập, diễn tập demo).

**Mâu thuẫn cần ghi nhận**: ghi chú backlog nói T257 và T258 "kế hoạch/đánh giá trong Đợt 06", nhưng cột dependency yêu cầu **T256** (Đợt 07) hoàn thành trước. Kế hoạch này xử lý bằng cách: trong Đợt 06 chỉ làm **phần khảo sát/lập kế hoạch đo** của T257/T258 (không sửa, không chạy); phần **xác minh sau chỉnh sửa** thuộc sau T256, đúng dependency. Đây là mặc định ở §3.6 (khảo sát sơ bộ sớm, sửa/xác minh hoàn tất sau T256, không viết lại dependency chuẩn của backlog); chỉ hỏi lại nếu người dùng muốn khác.

## 5. Các gói công việc đề xuất
Mỗi gói đủ: task, đầu ra, phạm vi file dự kiến, dependency, tiêu chí nghiệm thu quan sát được, cách kiểm chứng, điều kiện dừng. **Chưa gói nào được phép thực hiện.**

### Gói 1 — Khảo sát và chốt phạm vi (T252, T253, T254)
- **Đầu ra**: (1) văn bản chốt phạm vi/tiêu chí Phase 7 (từ §1 và mặc định §8) được người dùng cho phép bắt đầu; (2) bảng kiểm kê màn hình **đã xác minh trên ứng dụng** (bổ sung cột "tái hiện: có/không/không áp dụng" cho từng giả thuyết §2); (3) bảng kiểm kê test/baseline và ma trận độ phủ cuối cùng; (4) danh sách hạng mục ưu tiên cho Gói 2–3; (5) glossary dự thảo cho các thuật ngữ hiện có (chưa đổi copy); (6) **đề xuất hồ sơ kiểm chứng Phase 7 riêng** (§3.5) — chỉ đặc tả, chưa xây/chạy. Trước khi chốt inventory phải **đọc đầy đủ** `PHASE6_GATE.md` §12 và các open items (S-PS01-01, stability, warning r04) và source liên quan; không cần đọc mọi dòng lịch sử không liên quan hay chạy lại Phase 6.
- **File dự kiến**: chỉ tài liệu mới dưới `docs/reviews/` (tên mới, không ghi đè); không đổi source, không đổi copy, không đổi assertion, không đổi visual baseline.
- **Dependency**: T251 (đã đóng). T253←T252; T254←T252.
- **Nghiệm thu**: mỗi dòng §2 có trạng thái xác minh ghi rõ nguồn (đường dẫn ảnh chụp/log hoặc "chỉ source"); mỗi giả thuyết ghi **được tái hiện** hay **chưa**; các mặc định §3.6 được áp dụng hoặc có ghi chú điều chỉnh (không yêu cầu người dùng ký từng lựa chọn kỹ thuật).
- **Phạm vi xác minh runtime (khi người dùng cho phép Gói 1)**: ứng dụng dev **cô lập**, DB synthetic 127.0.0.1:15432 qua `manage-db.mjs` + `verifyIsolation`, tài khoản synthetic, **một server tại một thời điểm**, deadline có giới hạn, teardown của tiến trình do mình tạo dùng helper đã được review (`terminateChild`/`TreeTracker`); ảnh/log vào thư mục output mới, **không** đưa vào baseline; không production/cloud/scanner/provider thật. Đăng nhập có thể ghi `audit_logs`. Chỉ điều hướng đọc trước; tạo dữ liệu demo chỉ khi phạm vi đã cho phép và có provenance + cleanup; không đổi seed, không reset DB. Trạng thái lỗi được mô phỏng ở lớp browser (chặn/đổi phản hồi request) khi được duyệt — không dừng DB, không thay dịch vụ của người dùng. Không chạy thêm bộ 34 test chỉ để gom PASS.
- **Trạng thái trong inventory**: mỗi mục ghi một trong `source-only` / `reproduced` / `not-reproduced` / `not-applicable`, tách **thiếu coverage** khỏi **lỗi đã tái hiện**; bằng chứng theo từng viewport (1440/1024/390).
- **Dừng/hỏi**: cần chỉ thị của người dùng cho việc mở Gói 1 (quyết định duy nhất ở §8); các gói 2–5 chỉ được xét sau review đầu ra Gói 1.

### Gói 2 — Nhãn tiếng Việt, trạng thái và luồng ưu tiên (T255, T256)
- **Đầu ra**: bảng thuật ngữ/nhãn thống nhất (kể cả cách hiển thị `OFFICIAL_SKELETON`/`PILOT_DEMO`, "Hội sở chính", thông điệp lỗi embedding, copy audit/forbidden); bổ sung trạng thái lỗi/rỗng còn thiếu cho history và admin theo mẫu đã duyệt; cải tiến nhỏ cho chat/cases/delegations/simulator theo danh mục ưu tiên P1–P2.
- **File dự kiến (sau khi duyệt)**: `src/components/history-workspace.tsx`, `src/components/admin/{org-tree,users-admin,document-policies,restricted-groups,permission-simulator,delegations}-view.tsx`, `src/components/{states,chat-workspace,case-workspace,knowledge-workspace}.tsx`, các `page.tsx` admin; có thể thêm file đặc biệt của Next (`error.tsx`, v.v.) **chỉ sau khi đọc tài liệu Next cục bộ** và được duyệt. Test đi kèm: `e2e/admin.spec.ts`, unit test mới/điều chỉnh.
- **Dependency**: T253 → T255 → T256.
- **Nghiệm thu**: (a) không còn enum thô trong vùng người dùng cuối của danh sách được duyệt; (b) mỗi màn trong danh mục có đủ trạng thái áp dụng được, và mỗi trạng thái mới có test assert nội dung/role; (c) test Phase 6 liên quan **vẫn đạt không đổi assertion** — nếu một assertion phải đổi vì copy đổi, ghi rõ lý do và được duyệt (ví dụ chuỗi "Bạn không có quyền truy cập" đang được `auth.spec.ts` assert).
- **Kiểm chứng**: unit/component test và e2e **theo thay đổi**; ảnh trước/sau đính kèm; không chạy lại toàn bộ Phase 6.
- **Quy tắc copy**: Gói 1 không đổi copy/assertion. Ở các gói sau, đổi wording **cùng với** cập nhật assertion kiểm đúng wording mới trong một thay đổi UI có chủ đích **không** phải là nới assertion; chỉ xin quyết định riêng khi thay đổi ý nghĩa nghiệp vụ, claim an toàn hoặc mở rộng phạm vi. Không cam kết mọi thay đổi nhỏ phải thêm test + ảnh: dùng kiểm chứng phù hợp từng loại (unit/e2e/DOM/ảnh) hoặc ghi N/A có lý do.
- **Dừng/hỏi**: đổi copy làm thay đổi ý nghĩa nghiệp vụ hoặc claim an toàn; cần thêm tính năng (vd. ErrorState dùng chung có thay đổi lớn) ngoài phạm vi; chỉnh làm lộ thay đổi hành vi nghiệp vụ.

### Gói 3 — Responsive và tiếp cận (T257, T258, T261; T260 tùy chọn)
- **Đầu ra**: (khảo sát) báo cáo rà tiếp cận nội bộ và xác minh responsive 1440/1024/390 cho các màn trong §2 với danh sách lỗi có bằng chứng; (sửa, sau T256) sửa lỗi phát hiện (chỉ những gì runtime xác nhận): tên truy cập thực sự thiếu cho điều khiển chỉ-biểu-tượng/nhãn liên kết, `focus-visible` thiếu (chỉ sau khi xác minh runtime), màu chữ nội dung dưới 4,5:1 (thay token màu), bố cục bảng admin ở 390 px.
- **File dự kiến**: `src/app/globals.css` (token màu/focus), `src/components/app-shell.tsx`, `app-sidebar.tsx`, `admin/*-view.tsx`, các component có chữ `#98A2B3`/`#94A3B8`.
- **Dependency**: T256 → T257, T258, T260; T258+T257 → T261. T260 (ngân sách hiệu năng) là P3 và đo cục bộ — **chỉ đề xuất, không đưa vào cam kết Đợt 06**.
- **Nghiệm thu**: (a) mỗi màn không tràn ngang và không mất điều khiển chính ở 3 viewport (kiểm bằng DOM/ảnh); (b) chữ nội dung đạt ≥4,5:1 theo tính toán token và xác minh trên DOM, ngoại lệ (placeholder/trang trí) được liệt kê; (c) Tab/Shift+Tab đi qua điều khiển chính theo thứ tự và focus nhìn thấy; (d) mỗi lỗi sửa có test hồi quy.
- **Kiểm chứng**: test Playwright mới theo viewport; nếu muốn dùng công cụ quét tiếp cận tự động (vd. axe) thì là **dependency mới, ngoài mặc định §3.6** nên cần quyết định riêng; mặc định là dùng Playwright đã cài + kiểm tra DOM/thủ công có checklist và ảnh (không thêm ARIA hàng loạt).
- **Dừng/hỏi**: cần cài thư viện; sửa màu làm thay đổi nhận diện thương hiệu; lỗi bố cục cần thiết kế lại thay vì chỉnh nhỏ.

### Gói 4 — Kiểm thử theo thay đổi (T254 → T262)
- **Đầu ra**: bộ test/baseline mở rộng cho các màn **được chỉnh ở Gói 2–3** (ưu tiên: lịch sử, admin tiêu biểu, forbidden, ủy quyền, mobile cases); kế hoạch baseline đa viewport (1440/1024/390) và chính sách cập nhật baseline; quy ước tên baseline/nền tảng.
- **File dự kiến**: `e2e/*.spec.ts` (thêm test), `e2e/visual.spec.ts` và thư mục snapshot (thêm ảnh mới; **không ghi đè ảnh cũ nếu không có thay đổi có chủ đích**), có thể cấu hình viewport. Không sửa runner R08/ownership.
- **Dependency**: T254 + T261 → T262.
- **Nghiệm thu**: mỗi màn trong danh mục có ít nhất một kiểm tra trạng thái chính; baseline mới được tạo từ lượt chạy ghi rõ commit/nền tảng và được duyệt từng ảnh; diff ảnh cũ chỉ ở vùng thay đổi có chủ đích; không có `skip`/tăng timeout/retry/nới assertion mới.
- **Kiểm chứng**: test **mới của Phase 7 không chạy qua R08** (R08 giữ nguyên, chỉ còn dùng để chạy lại bộ 34 định danh chuẩn của Phase 6 khi cần hồi quy). Chúng chạy qua **hồ sơ kiểm chứng Phase 7 riêng** đặc tả ở §3.5 (chưa xây): một runner/server tại một thời điểm, DB synthetic, output mới, báo cáo tách rõ lượt mới và lịch sử; **không** chạy lại toàn bộ 34 test chỉ để gom PASS (hồi quy cuối T273 chỉ khi được phép).
- **Dừng/hỏi**: lỗi hạ tầng tái diễn (crash browser/cấp phát — hạng mục stability còn OPEN) → ghi nhận, không retry che lỗi, hỏi người dùng; ảnh baseline phụ thuộc nền tảng `win32` mà người nhận demo dùng máy khác.

### Gói 5 — Hành trình demo và bàn giao (T259, T264; T263 và các task diễn tập bị chặn)
- **Đầu ra**: kịch bản hành trình demo (chat → citation → case, thêm admin/ủy quyền nếu duyệt) với câu hỏi demo và kết quả kỳ vọng tất định; danh sách điều kiện cần (dữ liệu seed, tài khoản synthetic); tài liệu bàn giao Đợt 06.
- **File dự kiến**: tài liệu mới dưới `docs/`; T263 (xác minh seed 26+6 nút) cần PostgreSQL cô lập — **Bị chặn** theo backlog nên chỉ lập kế hoạch; T264 phụ thuộc T259 và dùng **mock provider tất định**, không dùng provider thật.
- **Dependency**: T252 → T259 → {T263, T264}; diễn tập T266–T269 và T273/T275/T276 **không** thuộc Đợt 06.
- **Nghiệm thu**: kịch bản chạy lại được từng bước theo thứ tự với dữ liệu synthetic đã có; mỗi bước nêu rõ trạng thái giao diện kỳ vọng và điều **không** được hứa (upload/AI thật, ClamAV, production).
- **Kiểm chứng**: duyệt kịch bản bằng đọc + (nếu được phép) chạy thử thủ công trên dev server local, ghi lại; không là diễn tập chính thức.
- **Dừng/hỏi**: kịch bản đòi hỏi tính năng chưa có hoặc provider/ClamAV thật; DB cô lập chưa sẵn sàng (T263).

### Trình tự đề xuất (tóm tắt)
Gói 1 → (quyết định người dùng) → Gói 2 → Gói 3 (phần khảo sát có thể song song với cuối Gói 2; phần sửa sau T256) → Gói 4 → Gói 5. Mỗi gói kết thúc bằng báo cáo + review độc lập (Codex) trước khi sang gói tiếp theo.

## 6. Điều kiện dừng chung
Dừng và hỏi người dùng khi: cần tính năng/hạ tầng ngoài §1.2; cần provider/ClamAV/SSO/cloud thật; cần cài phần mềm/đổi cấu hình hệ thống; một thay đổi buộc đổi assertion hiện có hoặc cập nhật baseline cũ; xuất hiện lỗi hạ tầng tái diễn; một giả thuyết §2 hóa ra là lỗi nghiệp vụ/bảo mật (báo cáo riêng, không sửa lặng lẽ).

## 7. Rủi ro đã nhận diện
(1) Giả thuyết từ source có thể không đúng trên runtime — vì vậy Gói 1 yêu cầu xác minh trước khi sửa. (2) Đổi copy ảnh hưởng assertion hiện có và ảnh baseline. (3) Baseline gắn `chromium-win32` nên khó tái hiện trên máy khác. (4) Stability E2E chưa xác định nguyên nhân; có thể làm chậm Gói 4. (5) `documents-workspace.tsx` (1363 dòng) và các view admin lớn khó review nếu gộp thay đổi — chia nhỏ theo màn. (6) Phiên bản Next đặc biệt (AGENTS.md): cần đọc tài liệu cục bộ trước khi dùng file đặc biệt hoặc API mới.

## 8. Quyết định thật sự cần người dùng
**Chỉ còn một quyết định**: có cho phép **mở Phase 7 · Gói 1** — khảo sát và xác minh runtime **cục bộ** trong giới hạn ở §5 (Gói 1: ứng dụng dev cô lập, DB synthetic 15432 sau `verifyIsolation`, tài khoản synthetic, một server tại một thời điểm, deadline có giới hạn, teardown owned, output mới, không production/cloud/scanner/provider thật, không sửa app/baseline) hay chưa. Tài liệu này không tự cấp phép. Gate Phase 6 vẫn CLOSED ở phạm vi prototype; staging/production vẫn PENDING / NOT-LIVE-VALIDATED.
Các lựa chọn kỹ thuật còn lại (baseline, công cụ, mức tiếp cận, dependency T257/T258, copy, demo) dùng **mặc định ở §3.6**; chỉ quay lại hỏi người dùng khi một gói sau đó thay đổi ý nghĩa nghiệp vụ/claim an toàn, mở rộng phạm vi, hoặc cần cài dependency/đổi cấu hình hệ thống.

## 9. Danh sách nguồn đã đọc
- `docs/reviews/PHASE6_PROTOTYPE_ACCEPTANCE_2026-10-30.md` (toàn văn); `docs/EXECUTION_BACKLOG.md` (các dòng T251–T279); `docs/reviews/PHASE6_GATE.md` (chỉ phần đầu: phiên bản `v1.17-phase6-prototype-accepted-by-user`, tasks, verdict), `PHASE6_GATE.json` (chỉ các khóa cấp cao: `gate_status = PHASE6_GATE_CLOSED_PROTOTYPE_ACCEPTED_WITH_RECORDED_LIMITATIONS`, `phase7_started:false`), `docs/CURRENT_STATE.md` (chỉ các dòng 12, 43 và các hàng V01/V02/V11/V17/V18/V19 qua tìm kiếm). **Chưa đọc toàn văn** ba file này; các phần còn lại (vd. §12 của Gate, các mục open items) chưa được rà.
- Source: `src/app/**/page.tsx`, `layout.tsx` (liệt kê), `src/app/login/page.tsx`, `src/app/app/{page,history/page,audit/page,forbidden/page,settings/page}.tsx` và phần đầu `src/app/app/{cases,knowledge,documents}/page.tsx`, `src/app/app/admin/{page,layout}.tsx` (+ lệnh `await` trong các page admin); `src/components/{states,login-form,chat-workspace (trích),history-workspace (trích),case-workspace (trích nhãn),org-tree-view,users-admin-view,document-policies-view,restricted-groups-view,permission-simulator-view,delegations-view (trích)}.tsx`; đếm chuỗi tĩnh trên 17 nhóm màn hình (script đọc, không chạy ứng dụng).
- Test: `e2e/*.spec.ts` (đọc tiêu đề test, vùng viewport, assertion chọn lọc), `playwright.config.ts`, kích thước ảnh của 7 file trong `e2e/visual.spec.ts-snapshots/`.
- Tính toán tương phản bằng công thức WCAG trên mã màu lấy từ class Tailwind trong source.
- Bổ sung REV01: `src/components/app-shell.tsx` (dòng 18–40: skip-link và `#main-content`), `run-all-e2e-shards-r08.mjs` (khối kiểm manifest quanh dòng 818–830 và `EXPECTED_34_IDENTITIES`), `gate-e2e.config.mjs` (`testMatch`), `PHASE6_GATE.md` (đoạn S-PS01-01 dòng ~367 và §12 dòng ~402–406, chỉ đọc lướt), `PHASE6_GATE.json` (khóa cấp cao), review "Phase7 · Đợt06 — Codex review kế hoạch 01".

## 10. Giả định và phần chưa xác minh
- Mọi mục ở §2 là **quan sát tĩnh**; không có lỗi runtime nào được tái hiện; "giả thuyết" có thể sai. Trạng thái hiển thị thực tế (nội dung render, thứ tự focus, vùng live, layout 1440/1024/390) **chưa xác minh**.
- Đếm chuỗi tĩnh là chỉ báo thô (có thể bỏ sót trạng thái do component con hoặc đếm nhầm); không dùng làm thước đo chất lượng.
- Nền thực tế của chữ trong tính toán tương phản chưa kiểm; ngoại lệ trang trí chưa phân loại đầy đủ cho 28 vị trí.
- Chưa đọc toàn văn Gate §12 và các open items: **Gói 1 phải đọc đầy đủ trước khi chốt inventory** (không cần đọc mọi dòng lịch sử không liên quan).
- Chưa đọc toàn bộ `documents-workspace.tsx`, `case-workspace.tsx`, `chat-workspace.tsx`, `knowledge-workspace.tsx`, `source-viewer.tsx`; chưa đọc toàn văn từng spec; chưa kiểm nội dung các ảnh baseline (chỉ kích thước).
- Ghi chú mô tả của backlog (vd. Đợt 06/07/08) được lấy làm nguyên văn; chưa đối chiếu với `Timeline_v2_Canonical.md`.
- Không biết người nhận demo/nền tảng chạy demo; không biết ngân sách thời gian cho Phase 7.
- Hạng mục stability E2E, deviation S-PS01-01 và warning stream r04 còn mở và có thể ảnh hưởng thời gian Gói 4; kế hoạch không giả định chúng đã được giải quyết.

## 11. Bảo toàn khi lập tài liệu (REV01)
Chỉ tạo file này (REV01); bản gốc `PHASE7_BATCH06_PLAN_DRAFT.md` không bị sửa. Không sửa app, UI, CSS, test, runner, ownership, baseline, Gate Phase 6 hay cờ `phase7_started`; không chạy server/browser/build/test/DB; không đọc `.env`; không commit/reset/clean/stash; sáu frozen files không đụng. (Một script đếm chuỗi và tính tương phản chạy trong bộ nhớ, không ghi file.)

---

**SHA256 của tài liệu này** (tính trên toàn bộ nội dung từ đầu file đến hết dòng `---` ngay phía trên, không gồm dòng này và dòng trống trước nó): `98c687fff49de3a5df05b24b3cc46889a3ec4bc3564bc4b0dc35a11a2ac50a89`
