# Báo cáo Kiểm chứng Gói 6 — Lượt 2: Kiểm các Gap UI/No-DB Còn Được Khai Báo (Report 01)

> **Bối cảnh & Trạng thái:**
> - Căn cứ kết luận từ [PHASE7_PACKAGE06_CODEX_VERDICT_05.md](file:///D:/VAB%20AI/docs/reviews/PHASE7_PACKAGE06_CODEX_VERDICT_05.md): Gói 6 Lượt 1 đã đạt **PASS**, các finding **P6-01, P6-02, P6-03, P6-04 đều CLOSED**.
> - Các gói tiền nhiệm (Gói 5 / P5-01/02/03, Visual Fix07 / R07-01/R07-02, F06) giữ nguyên trạng thái **CLOSED**.
> - Lượt 2 là lượt kiểm chứng độc lập các gap UI/No-DB đã được khai báo minh bạch trong `coverage-manifest.json` và `PHASE7_PACKAGE06_GEMINI_VERIFICATION_REPORT_05.md`. Đây **không phải Fix05**, không mở lại finding cũ, và không can thiệp mã nguồn sản phẩm (`src/` giữ nguyên 252 files, 0 files modified).
> - Môi trường tuân thủ nghiêm ngặt chỉ thị **UI/No-DB**: Không khởi chạy PostgreSQL (5432/15432), không truy cập session auth live, không can thiệp backend/R08/Gate.

---

## 1. Tóm tắt Kết quả Thực hiện Lượt 2

Toàn bộ 3 bộ kiểm chứng gap UI/No-DB được thực thi độc lập thông qua wrapper giám sát `safe-run.mjs`, thu thập đầy đủ exit status, stdout, stderr và kết quả có cấu trúc:

| Bộ kiểm chứng | Đối tượng & Phạm vi | Số checks | Kết quả | Exit code |
| :--- | :--- | :---: | :---: | :---: |
| **Suite 1: Knowledge Search Lifecycles** | `KnowledgeWorkspace` (`src/components/knowledge-workspace.tsx`): Busy pending skeleton, Error alert copy/role, Searched empty results. | 14/14 | **PASS** | 0 |
| **Suite 2: Delegation Keyboard Lifecycle** | `DelegationsView` (`src/components/admin/delegations-view.tsx`): Dialog semantics, initial focus, Tab forward wrap, Shift+Tab backward wrap, Escape dismiss & focus restore, clean unmount. | 13/13 | **PASS** | 0 |
| **Suite 3: Reduced Motion Protocol & Consumer** | `useMotionPreference` (`src/lib/use-reduced-motion.ts`) & `SettingsDrawer` (`src/components/settings-drawer.tsx`): Hook OR-rule, storage fallback, animation bypass, mid-flight entrance/exit animation cancellation, Chromium media emulation smoke. | 14/14 | **PASS** | 0 |
| **Preservation Audit** | Toàn bộ 252 files trong `src/`: 0 files modified, 0 files added, 0 files deleted. | — | **PRESERVED** | 0 |
| **TỔNG CỘNG** | **3 Suites kiểm chứng gap UI/No-DB** | **41/41** | **PASS (100%)** | **0** |

---

## 2. Chi tiết Kết quả Kiểm chứng Từng Gap

### 2.1. Gap 1 — Knowledge Workspace Search Lifecycles (`verify-knowledge-gap-states.mjs`)
- **Tập tin thực thi:** [`work/phase7/package06-round02-gemini-verification01/verify-knowledge-gap-states.mjs`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-verification01/verify-knowledge-gap-states.mjs)
- **Artifacts:**
  - Exit log: [`work/phase7/package06-round02-gemini-verification01/knowledge-gap.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-verification01/knowledge-gap.exit.json) (status: 0)
  - Stdout log: [`work/phase7/package06-round02-gemini-verification01/knowledge-gap.stdout.log`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-verification01/knowledge-gap.stdout.log)
  - Results JSON: [`work/phase7/package06-round02-gemini-verification01/knowledge-gap-results.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-verification01/knowledge-gap-results.json)
- **Phương pháp kiểm chứng:**
  - Nạp component thực [`KnowledgeWorkspace`](file:///D:/VAB%20AI/src/components/knowledge-workspace.tsx) với đầy đủ props bắt buộc (`departments`, `historicalAllowed`, `canManageDocuments`, `initialItems: []`, `initialTotal: 0`).
  - Sử dụng boundary fetch giả lập có trì hoãn (deferred Promise) và phản hồi HTTP có cấu trúc để đo lường chuyển dịch trạng thái trực tiếp trên DOM.
- **Các điểm kiểm chứng đạt 100%:**
  1. **Trạng thái Tìm kiếm Pending (Busy state):**
     - Khi form được submit với từ khóa $\ge 2$ ký tự (`"tín dụng"`), request `GET /api/knowledge/search?q=t%C3%ADn%20d%E1%BB%A5ng` được kích hoạt.
     - Trong khi Promise chưa resolve: xuất hiện phần tử thông báo tải `div[role="status"][aria-label="Đang tải kết quả"]` chứa 3 thanh skeleton loading (`div.skeleton`).
     - Nút tìm kiếm đổi text thành `"Đang tìm…"` và kích hoạt thuộc tính `disabled === true`.
     - Sau khi deferred Promise resolve với 2 items: trạng thái skeleton `role="status"` được dỡ bỏ khỏi DOM, nút quay lại label `"Tìm kiếm"` và re-enabled; các card tài liệu hiển thị đầy đủ tiêu đề và nội dung.
  2. **Trạng thái Lỗi Tìm kiếm (Error alert state):**
     - Khi endpoint trả về HTTP 500 (`Internal Server Error`), component render ngay lập tức hộp cảnh báo `div[role="alert"]`.
     - Thông điệp thông báo lỗi hiển thị chuẩn xác: `"Chưa thể hoàn tất tìm kiếm:"` và `"Không thể tìm kiếm lúc này. Vui lòng thử lại."`.
     - Trạng thái loading skeleton bị dỡ bỏ hoàn toàn, nút tìm kiếm quay lại trạng thái `disabled === false` để người dùng có thể thử lại.
  3. **Trạng thái Tìm kiếm Không Có Kết quả (Searched empty state):**
     - Khi endpoint trả về HTTP 200 với `{ items: [], total: 0 }`, component render vùng thông báo `div.workspace-empty`.
     - Nội dung thông báo hiển thị đúng: `"Chưa có tài liệu phù hợp. Hãy thử từ khóa khác."`.
     - Phân biệt tuyệt đối với trạng thái rỗng ban đầu (hướng dẫn tra cứu), không nhầm lẫn sang `role="alert"` thông báo lỗi, và loading skeleton đã được giải phóng.

---

### 2.2. Gap 2 — Delegation Create Modal Keyboard Lifecycle (`verify-delegation-keyboard-lifecycle.mjs`)
- **Tập tin thực thi:** [`work/phase7/package06-round02-gemini-verification01/verify-delegation-keyboard-lifecycle.mjs`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-verification01/verify-delegation-keyboard-lifecycle.mjs)
- **Artifacts:**
  - Exit log: [`work/phase7/package06-round02-gemini-verification01/delegation-lifecycle.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-verification01/delegation-lifecycle.exit.json) (status: 0)
  - Stdout log: [`work/phase7/package06-round02-gemini-verification01/delegation-lifecycle.stdout.log`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-verification01/delegation-lifecycle.stdout.log)
  - Results JSON: [`work/phase7/package06-round02-gemini-verification01/delegation-lifecycle-results.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-verification01/delegation-lifecycle-results.json)
- **Phương pháp kiểm chứng:**
  - Nạp component thực [`DelegationsView`](file:///D:/VAB%20AI/src/components/admin/delegations-view.tsx) với mock service allowlist.
  - Sử dụng JSDOM với mô phỏng focus/activeElement và event loop đầy đủ.
- **Các điểm kiểm chứng đạt 100%:**
  1. **Khởi tạo & Dialog Semantics:**
     - Nút kích hoạt mở modal `"Tạo ủy quyền"` (`button.admin-button.primary`) tồn tại và phản hồi click.
     - Khi mở, modal render cấu trúc dialog đạt chuẩn accessibility: `div[role="dialog"][aria-modal="true"]` với `aria-labelledby="admin-delegation-create-title"` liên kết đúng tiêu đề `"Tạo ủy quyền"`.
  2. **Initial Focus Entry:**
     - Ngay sau khi modal mở ra, focus tự động được đưa vào nút đóng modal (`button[aria-label="Đóng tạo ủy quyền"]`) thông qua `createCloseBtnRef`.
  3. **Focus Trap Forward Cycle (Tab):**
     - Dialog xác định chính xác danh sách 9 phần tử tương tác (nút đóng, 5 input/select form, 1 checkbox, nút Hủy, nút Lưu).
     - Khi focus đang ở phần tử cuối cùng (`button[type="submit"]` `"Lưu ủy quyền"`), bấm phím `Tab` kích hoạt focus trap: sự kiện bị `defaultPrevented`, focus vòng về phần tử đầu tiên (`button[aria-label="Đóng tạo ủy quyền"]`).
  4. **Focus Trap Backward Cycle (Shift+Tab):**
     - Khi focus đang ở phần tử đầu tiên (`button[aria-label="Đóng tạo ủy quyền"]`), bấm tổ hợp `Shift+Tab`: sự kiện bị `defaultPrevented`, focus vòng ngược về phần tử cuối cùng (`button[type="submit"]` `"Lưu ủy quyền"`).
  5. **Escape Key Dismissal & Focus Restoration:**
     - Nhấn phím `Escape`: modal dialog lập tức unmount khỏi DOM (`role="dialog"` không còn tồn tại).
     - Focus được trả về chuẩn xác nút trigger mở modal ban đầu (`"Tạo ủy quyền"`) thông qua cơ chế phục hồi bất đồng bộ (`setTimeout(..., 0)`).
  6. **Reopen & Close Cleanliness:**
     - Mở lại modal lần 2 và đóng bằng click chuột vào nút đóng: modal đóng hoàn toàn, không phát sinh memory leak hoặc listener thừa trên `window`.

---

### 2.3. Gap 3 — Reduced Motion Hook & Consumer SettingsDrawer Protocol (`verify-reduced-motion-protocol.mjs`)
- **Tập tin thực thi:** [`work/phase7/package06-round02-gemini-verification01/verify-reduced-motion-protocol.mjs`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-verification01/verify-reduced-motion-protocol.mjs)
- **Artifacts:**
  - Exit log: [`work/phase7/package06-round02-gemini-verification01/reduced-motion.exit.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-verification01/reduced-motion.exit.json) (status: 0)
  - Stdout log: [`work/phase7/package06-round02-gemini-verification01/reduced-motion.stdout.log`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-verification01/reduced-motion.stdout.log)
  - Results JSON: [`work/phase7/package06-round02-gemini-verification01/reduced-motion-protocol-results.json`](file:///D:/VAB%20AI/work/phase7/package06-round02-gemini-verification01/reduced-motion-protocol-results.json)
  - Visual Smoke Screenshot: [`docs/reviews/evidence/phase7-package06-round02-verification01/screenshots/settings-drawer-reduced-motion.png`](file:///D:/VAB%20AI/docs/reviews/evidence/phase7-package06-round02-verification01/screenshots/settings-drawer-reduced-motion.png)
- **Phương pháp kiểm chứng:**
  - Kiểm chứng giao thức ở 3 tầng: (1) Unit test cho hook thực [`useMotionPreference`](file:///D:/VAB%20AI/src/lib/use-reduced-motion.ts); (2) Lifecycle & animation cancellation trên component thực [`SettingsDrawer`](file:///D:/VAB%20AI/src/components/settings-drawer.tsx) qua Web Animations API; (3) Visual smoke trên trình duyệt Chromium thực qua Playwright media emulation.
- **Các điểm kiểm chứng đạt 100%:**
  1. **Hook Protocol & Quy tắc OR:**
     - Trạng thái mặc định: `isReducedMotion === false` khi `osReducedMotion === false` và `userReducedMotion === false`.
     - Toggle người dùng: gọi `setUserReducedMotion(true)` ghi nhận vào `localStorage` và cập nhật `isReducedMotion === true`; chuyển về `false` đưa trạng thái về bình thường.
     - Sự kiện OS `change`: khi hệ điều hành thay đổi thiết lập `(prefers-reduced-motion: reduce)`, subscriber kích hoạt và cập nhật `osReducedMotion === true`.
     - **Quy tắc OR cốt lõi:** Khi hệ điều hành yêu cầu reduced motion (`osReducedMotion === true`), tùy chọn cá nhân `userReducedMotion === false` **không thể ghi đè**. Trạng thái `isReducedMotion` luôn duy trì giá trị `true` ("Hệ điều hành luôn được tôn trọng").
     - **Cơ chế Fallback khi Storage bị chặn:** Khi `localStorage.setItem` ném lỗi (ví dụ QuotaExceeded hoặc Private Mode), hook tự động chuyển sang lưu trữ in-memory mà không làm crash ứng dụng.
  2. **Animation Cancellation trong SettingsDrawer:**
     - Mở drawer khi reduced motion đang bật: component hoàn toàn bỏ qua animation mở (số lần gọi `Element.prototype.animate` bằng 0).
     - Checkbox điều khiển trong drawer hiển thị ở trạng thái `checked` và `disabled` kèm thông báo giải thích: `"Hệ điều hành đang bật chế độ giảm chuyển động (luôn được tôn trọng)."`.
     - Khi mở drawer ở chế độ thường, animation xuất hiện được kích hoạt (`anim.playState === 'running'`). Nếu trong lúc animation đang chạy, reduced motion được bật lên: animation lập tức bị hủy bỏ (`anim.cancel()` được gọi ngay lập tức).
     - Khi đóng drawer ở chế độ thường, exit animation được kích hoạt. Nếu trong lúc animation đóng đang chạy, reduced motion được kích hoạt: animation bị hủy ngay lập tức và drawer chuyển thẳng sang trạng thái đã đóng (`onClose` được gọi và focus được phục hồi ngay mà không chờ animation kết thúc).
  3. **Playwright Chromium Media Emulation Smoke:**
     - Môi trường trình duyệt Chromium thực thi `page.emulateMedia({ reducedMotion: 'reduce' })`.
     - Kiểm tra trực tiếp trên window: `window.matchMedia('(prefers-reduced-motion: reduce)').matches === true`.
     - Ghi nhận ảnh chụp thực tế: [`settings-drawer-reduced-motion.png`](file:///D:/VAB%20AI/docs/reviews/evidence/phase7-package06-round02-verification01/screenshots/settings-drawer-reduced-motion.png) xác nhận checkbox `checked` và `disabled`.

---

## 3. Danh mục Artifacts & Bằng chứng Lineage

Toàn bộ các tập tin thực thi và kết quả được lưu trữ đồng bộ tại cả hai thư mục `work/` và `docs/reviews/evidence/`:

```
work/phase7/package06-round02-gemini-verification01/
├── safe-run.mjs
├── verify-knowledge-gap-states.mjs
├── knowledge-gap.exit.json
├── knowledge-gap.stdout.log
├── knowledge-gap.stderr.log
├── knowledge-gap-results.json
├── verify-delegation-keyboard-lifecycle.mjs
├── delegation-lifecycle.exit.json
├── delegation-lifecycle.stdout.log
├── delegation-lifecycle.stderr.log
├── delegation-lifecycle-results.json
├── verify-reduced-motion-protocol.mjs
├── reduced-motion.exit.json
├── reduced-motion.stdout.log
├── reduced-motion.stderr.log
├── reduced-motion-protocol-results.json
├── preservation-audit.mjs
├── preservation.exit.json
├── preservation.stdout.log
├── preservation.stderr.log
├── preservation-audit.json
├── round02-coverage-manifest.json
└── screenshots/
    └── settings-drawer-reduced-motion.png
```

Bản đối xứng (mirror) đầy đủ 100% không suy hao:
[`docs/reviews/evidence/phase7-package06-round02-verification01/`](file:///D:/VAB%20AI/docs/reviews/evidence/phase7-package06-round02-verification01/)

---

## 4. Bảo toàn Mã Nguồn Sản phẩm (`src/`)

- **Số lượng tập tin trong `src/`:** Chính xác **252** files (không thay đổi so với Lượt 1 Fix04).
- **Trạng thái Git Diff:** `git status --porcelain src/` xác nhận **0 tập tin nào trong `src/` bị sửa đổi, thêm mới hoặc xóa bỏ** trong suốt quá trình thực thi Lượt 2.
- **Kiểm tra TypeScript:** Lệnh `npx tsc --noEmit --incremental false` hoàn tất thành công với mã thoát `0`, không có lỗi type nào phát sinh.

Bảng kiểm mẫu SHA-256 đối với các component liên quan trực tiếp:

| Tập tin mã nguồn | Trạng thái | SHA-256 Hash |
| :--- | :---: | :--- |
| `src/components/knowledge-workspace.tsx` | Nguyên vẹn | `18d71255d52dc237f05e20d2787066e050f8d25ab96b877caeb77c925fc3d332` |
| `src/components/admin/delegations-view.tsx` | Nguyên vẹn | `f5810ce2f462a147f8ecf08d5f01c8c54f4179633dc7842c0f55bc5d9e8f9ce0` |
| `src/components/settings-drawer.tsx` | Nguyên vẹn | `ab085444c8fe3dded339b9d858b6bb7b1608315d23f7a843298f0d0193984667` |
| `src/lib/use-reduced-motion.ts` | Nguyên vẹn | `98b9a4ba22d8bb7676fb592f3e38895ba9a5e30fc650fa0625cd3eb585a7d89b` |

---

## 5. Danh mục Gaps Tiếp tục Được Khai Báo Là NOT RUN

Tuân thủ nghiêm ngặt nguyên tắc trung thực và minh bạch kỹ thuật, các hạng mục sau được bảo lưu trạng thái **NOT RUN** và không thuộc phạm vi kiểm chứng của Gói 6:

1. **PostgreSQL Database Engine & Live Migrations (`NOT RUN`):**
   - *Lý do:* Ranh giới Gói 6 tuân thủ chỉ thị UI/No-DB. Database engine trên các cổng 5432 hoặc 15432 không được khởi chạy trong môi trường kiểm chứng giao diện tĩnh cô lập.
2. **Live NextAuth & Production Session Cookies (`NOT RUN`):**
   - *Lý do:* Hệ thống xác thực được giả lập (mocked) theo thiết kế tại boundary session của component; không kết nối live IdP server hoặc trao đổi cookie trực tiếp.
3. **Live External LLM & Vector Embeddings (`NOT RUN`):**
   - *Lý do:* Yêu cầu kết nối external cloud API và database vector storage, nằm ngoài phạm vi UI client.

---

## 6. Kết luận & Chuyển giao Đánh giá

Lượt 2 kiểm chứng gap UI/No-DB đã hoàn tất trọn vẹn:
- 3/3 bộ kiểm chứng gap đã đạt **PASS (41/41 checks)** với mã thoát `0`.
- Toàn bộ bằng chứng exit logs, stdout, stderr, JSON results và ảnh chụp browser smoke đã được tạo lập và lưu trữ đầy đủ.
- Mã nguồn sản phẩm `src/` được bảo toàn nguyên vẹn 100% (252 files).

Hồ sơ và bằng chứng Lượt 2 sẵn sàng để Codex thực hiện review độc lập.
