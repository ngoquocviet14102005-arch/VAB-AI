# Báo cáo Nghiệm thu Visual Realignment — Fix06

**Task ID**: `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX06`  
**Workspace**: `D:\VAB AI`  
**Thời điểm thực thi**: 09/11/2026, Asia/Saigon  
**Phạm vi**: Giao diện trực quan (UI / Visual Realignment), No-DB (`gateEligible: false`, cổng PostgreSQL 5432 / 15432 đóng hoàn toàn).  
**Tài liệu tham chiếu**:
- Quyết định đánh giá trước: [`PHASE7_UI_VISUAL_REALIGNMENT_CODEX_VERDICT_06.md`](file:///d:/VAB%20AI/docs/reviews/PHASE7_UI_VISUAL_REALIGNMENT_CODEX_VERDICT_06.md)
- Nguyên mẫu đối chiếu: `docs/design-explorations/vab-icons/login-refined.html`, `admin-preview.js`, `admin-preview.css`, `chat-preview.js`, `chat-preview.css`, `refined-preview.css`
- Bằng chứng kiểm thử: `docs/reviews/evidence/phase7-ui-visual-realignment-fix06/` (44 PNG, 22 cặp, SHA-256 verified)
- Probe artifacts: `work/phase7/ui-visual-realignment-fix06/`

---

## I. Tóm tắt Kết quả Thực thi (Executive Summary)

| Chỉ số | Kết quả Fix06 | Trạng thái |
| :--- | :--- | :--- |
| **Tổng số ca kiểm thử giao diện** | **22/22 PASS** (100% hoàn tất trong 98.9s) | ĐẠT |
| **Số lượng ảnh bằng chứng đối chiếu** | **44 PNG (22 cặp ref/actual)** | ĐẠT |
| **Page errors / Console errors / CSP Violations** | **0 / 0 / 0** | ĐẠT |
| **Lifecycle errors / Process leaks** | **0 (clean audit, teardown confirmed)** | ĐẠT |
| **Thay đổi baseline nguyên mẫu (`docs/`)** | **0 bytes (`referenceChanges: []`)** | BẢO TOÀN |
| **Interaction Probe (JSDOM Real Components)** | **3/3 cases PASS** (group-deny-trace, stale-subject, modal-escape) | ĐẠT |
| **Admin Render Probe (Single Nav / Stats)** | **PASS** (1 nav, 7 tabs, no dead buttons, no hardcoded demo users) | ĐẠT |
| **TypeScript Typecheck (`tsc --noEmit`)** | **0 errors** | ĐẠT |
| **Unit Test Suite (`vitest src/components src/app/app`)** | **16/16 files PASS, 109/109 tests PASS** | ĐẠT |

---

## II. Xử lý Chi tiết Theo Yêu cầu Verdict 06 (R06-01 … R06-05)

### 1. R06-01: Trình bày Đúng Kết quả Engine Phân quyền (`PermissionSimulatorView`)

- **Vấn đề Fix05**: `PermissionSimulatorView` tự suy diễn mảng 4 bước bằng cách kiểm tra substring `reasonCodes`. Khi engine trả về `DENY` do thiếu nhóm (`RESTRICTED_GROUP_REQUIRED`) với `evaluatedClearance = INTERNAL < RESTRICTED`, giao diện hiển thị sai bước nhóm là "Tài liệu không yêu cầu nhóm giới hạn bắt buộc" và bước độ mật là "Đáp ứng: Mức độ mật".
- **Giải pháp Fix06**:
  - `PermissionSimulatorView` chuyển sang sử dụng trực tiếp mảng `simulationResult.steps` do engine trả về (`SimulationResult.steps`) làm nguồn sự thật duy nhất (single source of truth).
  - Ánh xạ từng bước trực tiếp từ contract engine:
    - `outcome === "PASS" || outcome === "ALLOW"`: Hiển thị icon `✓`, tiêu đề `Đáp ứng: ${step.name}`, mô tả `step.description`, không gán class `.failed`.
    - `outcome === "DENY"`: Hiển thị icon `×`, tiêu đề `Chưa đáp ứng: ${step.name}`, mô tả `step.description`, gán class `.failed` (`li.failed`).
    - `outcome === "SKIP"`: Hiển thị icon `—`, tiêu đề `Bỏ qua: ${step.name}`, mô tả `step.description`, không gán class `.failed`.
  - Loại bỏ hoàn toàn fallback suy diễn và câu chữ bịa đặt "Tài liệu không yêu cầu nhóm giới hạn bắt buộc."
- **Kiểm chứng (`interaction-probe.mjs`)**:
  - `falselySaysNoGroupRequired: false`
  - `clearanceMarkedPassedDespiteInsufficientValue: false`
  - Rendered steps hiển thị trung thực trace 2 bước của engine:
    1. `✓ Đáp ứng: Explicit Deny` (`No explicit deny`, failed: false)
    2. `× Chưa đáp ứng: Restricted Groups` (`Required group membership absent`, failed: true)

---

### 2. R06-02: Ngăn Kết quả Rác & Trực quan Hóa Đúng Đối tượng (`PermissionSimulatorView`)

- **Vấn đề Fix05**: Sau khi mô phỏng người dùng A thành công (ALLOW), nếu người dùng chuyển dropdown sang người dùng B, header phán quyết lập tức đổi tên thành người dùng B (`users[1].name`) trong khi chưa bấm kiểm tra lại, hiển thị "Người dùng B · Được phép truy cập" (stale verdict binding).
- **Giải pháp Fix06**:
  - **Snapshot Binding**: Header phán quyết đọc trực tiếp từ bản snapshot đã đánh giá: `simulationResult.userSummary?.name` thay vì đọc từ state dropdown `selectedUser?.name`.
  - **Invalidation tức thì**: Khi người dùng thay đổi lựa chọn `selectedUserId` hoặc `selectedDocId`, gọi `setSimulationResult(null)` để vô hiệu hóa ngay phán quyết cũ, đưa giao diện kết quả về trạng thái rỗng ban đầu (`.admin-result-empty`: "Kiểm tra trước khi cấp quyền").
  - **Chống Race Condition**: Thêm `activeRequestIdRef` tăng dần theo từng lượt submit; các phản hồi mạng chậm hơn sẽ bị hủy bỏ và không bao giờ ghi đè lên kết quả của request mới nhất.
- **Kiểm chứng (`interaction-probe.mjs`)**:
  - `showsAllowUnderUnevaluatedUser: false`
  - `verdictAfterSelectionChange: ""` (về lại `.admin-result-empty` sạch sẽ ngay khi đổi lựa chọn dropdown).

---

### 3. R06-03: Khả năng Tiếp cận & Quản lý Tiêu điểm Modal / Drawer

- **Vấn đề Fix05**: Trong `CaseWorkspace`, ngăn chi tiết tình huống (`role="dialog" aria-modal="true"`) khi mở không tự động nhận tiêu điểm (`focusEnteredDrawer: false`) và không đóng được bằng phím Escape (`drawerStillOpenAfterEscape: true`).
- **Giải pháp Fix06**:
  - **`CaseWorkspace` Detail Drawer**:
    - Ghi nhận phần tử kích hoạt (`openerRef.current = e.currentTarget`).
    - Khi drawer mở (`selected` có giá trị), tiêu điểm tự động di chuyển vào nút Đóng (`detailCloseBtnRef.current?.focus()`) hoặc container drawer (`tabIndex={-1}`).
    - Lắng nghe sự kiện phím `window.addEventListener("keydown")`:
      - Phím `Escape`: Đóng drawer, cập nhật URL (`/app/cases`), và hoàn trả tiêu điểm về nút kích hoạt ban đầu (`openerRef.current?.focus()`).
      - Phím `Tab` / `Shift+Tab`: Khóa tiêu điểm (focus trap) tuần hoàn bên trong các phần tử tương tác của drawer.
      - Click nền đen mờ (backdrop): Gọi `closeDetail()`.
  - **Phân tầng với `SourceViewer` (Stacking Hierarchy)**:
    - Trong `src/components/source-viewer.tsx`, nâng z-index của container và backdrop lên `z-[60]`, drawer panel lên `z-[70]`. Drawer tình huống ở `z-50`.
    - Khi `SourceViewer` mở từ trích dẫn trong drawer tình huống (`sourceRef.current`), listener của `CaseWorkspace` sẽ bỏ qua phím `Escape` để `SourceViewer` tiêu thụ phím Escape đầu tiên, đóng trích dẫn và trả tiêu điểm về chip trích dẫn. Lượt Escape thứ hai mới đóng drawer tình huống.
  - **Chuẩn hóa trên toàn bộ 4 Drawer Quản trị**:
    - Áp dụng đầy đủ mẫu tương tác (`role="dialog" aria-modal="true"`, focus entry, Escape handler, Tab trap, backdrop click, opener restoration) cho:
      1. `src/components/admin/users-admin-view.tsx` (Drawer Chỉnh quyền người dùng)
      2. `src/components/admin/document-policies-view.tsx` (Drawer Chỉnh chính sách truy cập)
      3. `src/components/admin/delegations-view.tsx` (Drawer Chi tiết ủy quyền & Modal Tạo ủy quyền)
      4. `src/components/admin/restricted-groups-view.tsx` (Drawer Quản lý thành viên nhóm)
- **Kiểm chứng (`interaction-probe.mjs`)**:
  - `focusEnteredDrawer: true`
  - `drawerStillOpenAfterEscape: false`
  - `activeElementText: "Xem căn cứ liên quan ↗"` (hoàn trả tiêu điểm chính xác về đúng nút mở ban đầu).

---

### 4. R06-04: Cân bằng Không gian Chat Desktop & Đảm bảo Composer trên Màn hình Nhỏ

- **Vấn đề Fix05**: Trên desktop khi chưa có tin nhắn, cụm welcome nằm quá cao để lại khoảng trống lớn phía trên composer; trên viewport ngắn hoặc hẹp (mobile 320x568), nếu ép căn giữa tuyệt đối thì ô composer có nguy cơ bị đẩy ra ngoài hoặc bị che khuất.
- **Giải pháp Fix06**:
  - Đưa quy tắc CSS đã chốt từ nguyên mẫu `refined-preview.css` vào `src/app/globals.css`:
    ```css
    [data-chat-empty="true"] .chat-scroll {
      flex: 0 1 auto;
      margin-top: auto;
      padding-top: 24px;
      padding-bottom: 0;
    }
    [data-chat-empty="true"] .chat-welcome {
      margin: 0 auto;
      padding: 0;
    }
    [data-chat-empty="true"] .chat-composer-area {
      margin-bottom: auto;
      padding-top: 16px;
      padding-bottom: 24px;
    }
    @media (max-height: 640px) {
      [data-chat-empty="true"] .chat-scroll { margin-top: 0; flex: 1 1 auto; }
      [data-chat-empty="true"] .chat-composer-area { margin-bottom: 0; padding-top: 8px; padding-bottom: 12px; }
    }
    @media (max-width: 640px) {
      [data-chat-empty="true"] .chat-scroll { margin-top: 0; flex: 1 1 auto; }
      [data-chat-empty="true"] .chat-composer-area { margin-bottom: 0; padding-top: 8px; padding-bottom: 12px; }
    }
    ```
  - Trong `ChatWorkspace`:
    - Gán `data-chat-empty={isEmpty ? "true" : undefined}` trên container chính.
    - Giữ nguyên cấu trúc chỉ có DUY NHẤT 1 form composer cố định ở chân trang.
    - Trên desktop: Cặp `margin-top: auto` (trên `.chat-scroll`) và `margin-bottom: auto` (trên `.chat-composer-area`) phân bổ đều khoảng trống trên/dưới, tạo thành một cụm trung tâm thị giác đồng nhất (welcome signature + 4 action cards + composer).
    - Trên màn hình thấp (`max-height: 640px`) hoặc màn hình hẹp (`max-width: 640px` như iPhone SE 320x568): margin auto được tắt, composer ghim chắc chắn ở đáy màn hình, cuộn mượt mà không bị tràn (Case 21 mobile narrow 320x568 PASS).

---

### 5. R06-05: Loại bỏ Từ ngữ "Mẫu" & Trình bày Dữ liệu Trung thực

Toàn bộ các chuỗi văn bản mang tính chất demo/mẫu đã được chuẩn hóa sang ngôn ngữ ứng dụng ngân hàng chuyên nghiệp:
1. **`src/components/knowledge-workspace.tsx`**:
   - Nhãn tìm kiếm: Thay `"Tìm trong tài liệu mẫu"` bằng `"Tìm kiếm tài liệu"`.
   - Thông báo không có kết quả: Thay `"Chưa có tài liệu mẫu phù hợp. Hãy thử từ khóa khác."` bằng `"Chưa có tài liệu phù hợp. Hãy thử từ khóa khác."`.
   - Fallback loại văn bản: Thay `"Tài liệu mẫu"` bằng `"Quy trình"`.
2. **`src/components/history-workspace.tsx`**:
   - Đoạn mô tả: Thay `"Tiếp tục những trao đổi bạn đã thử trong phiên xem giao diện này."` bằng `"Tiếp tục các cuộc trao đổi trước đây của bạn."`.
   - Fallback trích đoạn: Thay `"Hội thoại mẫu"` bằng `"Nội dung cuộc hội thoại"`.
3. **`src/components/admin/permission-simulator-view.tsx`**:
   - Đoạn mô tả subhead: Thay `"Thử một người dùng với một chính sách tài liệu mẫu."` bằng `"Mô phỏng và kiểm tra quyền truy cập tài liệu theo chính sách phân quyền."`.
4. **`src/components/admin/org-tree-view.tsx`**:
   - Đơn vị cấp trên: Sử dụng hàm tra cứu đệ quy `findNode(initialTree, selectedNode.parentId)`. Nếu tìm thấy, hiển thị tên đơn vị thực (`parentNode.name`). Nếu không có parentId, hiển thị `"Không có (Cấp cao nhất)"`. Nếu parentId không có trong cây, hiển thị `"Chưa xác định"` (loại bỏ hoàn toàn việc hiển thị chuỗi UUID thô hoặc tự tiện gán "Hội sở").
   - Thông báo nhân sự: Thay `"Chưa có nhân sự mẫu được gán trực tiếp tại đơn vị này."` bằng `"Chưa có thông tin nhân sự cho đơn vị này."`.

---

## III. Bảng Bằng chứng 22 Cặp Giao diện (Fix06 Canonical Evidence)

Bằng chứng kiểm thử visual được lưu trữ độc lập tại:  
`docs/reviews/evidence/phase7-ui-visual-realignment-fix06/ui-visual-fix06-2026-11-09T03-58-27-784Z/`  
Mọi tệp hình ảnh được kiểm tra toàn vẹn băm SHA-256 qua `SHA256SUMS.json`.

| STT | Mã kiểm thử | Tên cặp màn hình | Hash Ảnh Thực tế (Actual SHA-256) | Hash Ảnh Nguyên mẫu (Reference SHA-256) | Kết quả |
| :---: | :--- | :--- | :--- | :--- | :---: |
| 1 | `VA-01` | `login-light-1440x900` | `45BE7037450BCEE343DBE21836AB8EFA...` | `F7C9E58075E49B1C422040075C3A4494...` | **PASS** |
| 2 | `VA-02` | `login-dark-1440x900` | `EF0CCDD56C3A2299F75C4520C3B4CB51...` | `575E6D157BB8C5B3EC129023D552A482...` | **PASS** |
| 3 | `VA-03` | `login-error-light-1440x900` | `A45B0F4C5C0DADF8176D14375293D7F2...` | `B7673459B9554CE37E5CC9B7F983B5D8...` | **PASS** |
| 4 | `VA-04` | `chat-empty-light-1440x900` | `7F07C795C1EB515B2954A6CDD247B98F...` | `4623E9ADB981250C44133B905D8E3052...` | **PASS** |
| 5 | `VA-05` | `chat-empty-dark-1440x900` | `E53F9C238A88399997E05D06E16133CD...` | `AE75E9406B88F75CCFA7D945A7317D22...` | **PASS** |
| 6 | `VA-06` | `chat-empty-light-390x844` | `FE18C4BB1D023F23B62C155FC84E9BE5...` | `C5023DAD96248D80DA3D59026991C369...` | **PASS** |
| 7 | `VA-07` | `chat-thread-light-1440x900` | `97E822ADA10466FD633A99FC28BB9C66...` | `09426C8B75BBA548E2284B9E2950E553...` | **PASS** |
| 8 | `VA-08` | `source-drawer-light-1440x900` | `8E360E4AB1C2BC70CC2EB66B83C811E2...` | `68A23909B91754DC5ACD5145D05DE243...` | **PASS** |
| 9 | `VA-09` | `settings-drawer-light-1440x900` | `9EC2A16C6EAD76B3C42CC0F6125F94AA...` | `8D43C80A60C171E51A5ECFA6530058BB...` | **PASS** |
| 10 | `VA-10` | `admin-overview-light-1440x900` | `B599B6E5D8DB5167FA18A29632284410...` | `9910D96672910ABE603A8CA7B0D014EC...` | **PASS** |
| 11 | `VA-11` | `knowledge-workspace-light-1440x900` | `47CCE2D87639B52496C85D6A01CB736B...` | `9D7F78AE166FF46C25E137156197A512...` | **PASS** |
| 12 | `VA-12` | `cases-workspace-light-1440x900` | `F2E65DC0C59CE744553D9A77932E5F07...` | `975F81D81EC8D89574C1497931EBE3C1...` | **PASS** |
| 13 | `VA-13` | `history-workspace-light-1440x900` | `9164978EFAE6EC3521DBEA265A1AB7D0...` | `58E8547EF3DD021DA02450273370E349...` | **PASS** |
| 14 | `VA-14` | `admin-organization-light-1440x900` | `AECF050C000C20AED05B56F04E6A4581...` | `F9E731116127B80CEF6BBB0846C16A7E...` | **PASS** |
| 15 | `VA-15` | `admin-users-light-1440x900` | `FD234A36A72D848280FD9E6205FC933D...` | `F4FDD0131C97B3D27B0276C6B58DA619...` | **PASS** |
| 16 | `VA-16` | `admin-delegations-light-1440x900` | `3DAFFB416B763F3202E265718D78B28A...` | `2511BEB3FD4A33B0ABDBED762F0C2D1B...` | **PASS** |
| 17 | `VA-17` | `admin-policies-light-1440x900` | `79EC688DD79BFA3F4E3DED4B5EB99D6A...` | `ED227BB40EF72E4FEA80EF859F793CEF...` | **PASS** |
| 18 | `VA-18` | `admin-groups-light-1440x900` | `0B030E34F6B2C28EE5DA673AD2BBADF0...` | `ABBCB2E16C351410BAA940AEF2C8A471...` | **PASS** |
| 19 | `VA-19` | `admin-simulator-light-1440x900` | `43FCABEDBEF1B71BDEA63ADCD794AF16...` | `0727FC9B72897109F68423ABB2DCEA43...` | **PASS** |
| 20 | `VA-20` | `tablet-layout-1024x768` | `2B674D95AE5DE284418F8DBFE2113916...` | `54A52C79DD0F7B3B6F4F567D35543AD8...` | **PASS** |
| 21 | `VA-21` | `mobile-narrow-320x568` | `4314C19D46822310B1956EC3A2FB223F...` | `D839BA0EFC690554EBDCBE824BB8A671...` | **PASS** |
| 22 | `VA-22` | `collapsed-sidebar-account-1440x900` | `2417D972BA234FBC46C8F489F6AE167C...` | `160BAEB10DA524301259F1568AE2D34C...` | **PASS** |

---

## IV. Kiểm tra Handoff & Toàn vẹn Workspace

Chạy script kiểm tra bàn giao độc lập `work/phase7/ui-visual-realignment-fix06/check-handoff.mjs`:
- `sourceCount`: 252 tệp mã nguồn.
- `referenceChanges`: `[]` (100% tệp trong `docs/design-explorations/vab-icons/` giữ nguyên trạng thái gốc từ `before-hashes.json`).
- `evidenceEntries`: 46 mục SHA-256 (44 PNG + 2 JSON manifest/summary).
- `evidenceProblems`: `[]` (tất cả các tệp bằng chứng hợp lệ, không có lỗi băm).
- `auditClean`: `true` (không rò rỉ tiến trình nền, cổng 13039 đóng hoàn toàn sau kiểm thử).

---

## V. Kết luận

Toàn bộ các yêu cầu từ `PHASE7_UI_VISUAL_REALIGNMENT_CODEX_VERDICT_06.md` đã được xử lý triệt để:
1. **Engine Trace Truthfulness**: Mô phỏng phân quyền kết nối trung thực với từng bước trace runtime của động cơ.
2. **Snapshot & Invalidation**: Không còn tình trạng phán quyết rác hiển thị dưới tên người dùng chưa đánh giá.
3. **Modal & Focus Accessibility**: Mọi drawer và modal tuân thủ nghiêm ngặt tiêu chuẩn ARIA dialog, tự động nhận tiêu điểm, hỗ trợ phím Escape và hoàn trả tiêu điểm chính xác.
4. **Chat Geometry**: Cụm rỗng căn giữa cân đối trên desktop và ghim đáy an toàn trên mobile/viewport thấp.
5. **Copy Neutralization**: Xóa bỏ hoàn toàn các chuỗi từ ngữ "mẫu", chuẩn hóa nghiệp vụ thực tế.

Mã nguồn sạch, kiểm thử đơn vị đạt 109/109 tests, typecheck đạt 0 lỗi, harness kiểm thử trực quan đạt 22/22 PASS.
Task `VAB-AI-P7-UI-VISUAL-REALIGNMENT-FIX06` đã sẵn sàng để reviewer nghiệm thu.
