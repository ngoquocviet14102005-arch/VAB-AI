# Báo Cáo Triển Khai & Tự Kiểm Chứng — Phase 7 Gói 2B (Impl 01)

- **Mã nhiệm vụ**: `VAB-AI-P7-PACKAGE02B-CLAUDE-IMPL01`
- **Ngày thực hiện**: `02/11/2026` (`Asia/Saigon`)
- **Căn cứ cấp phép**: `docs/reviews/PHASE7_PACKAGE02B_AUTHORIZATION_2026-11-02.md` (`SHA256: C586A1636FD080755E0ED85068313FE3FA46395BF65186D67D26B5EC2616C88C`)
- **Tài liệu đối chiếu đã đọc trước khi viết mã**:
  - `AGENTS.md` (`63F2C50380ED6303237CCE215CE27AF1D620D094C215E28D1B1538A3C070E3BB`) và tài liệu Next.js `16.3.6` cục bộ tại `node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`, `node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-client.md`
  - `docs/reviews/PHASE7_BATCH06_PLAN_DRAFT_REV03.md` (phần Gói 2B, `249E1D1D5200371CFB1FAB9473D19B19A22231E7DFDF26CDB923E399994A7A61`)
  - `docs/reviews/PHASE7_BATCH06_PLAN_CODEX_REVIEW_04.md` (`491AEDB1539AB56CDB20F3ABE78B1930245747BB842093D4E5CAD69E316098F9`)
  - `docs/reviews/PHASE7_UI_DESIGN_ALIGNMENT_01.md` (`E957E24A2E10DF926677BF3BF79C4C4E0B9D7105586A37664DA8210780325DE6`)
  - `docs/reviews/PHASE7_VERIFICATION_PROFILE_SPEC_DRAFT_01.md` (`5D489E11C2A340CC7F54877C5D0CFCB0ABE21CE8762CD435224C6142BF860332`)
  - `docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_16.md` (`69ED469C81392814552A66BDD5148664CA26F199A5E1318969816ABBCC41E5FA`)
- **Thư mục bằng chứng mới**: `docs/reviews/evidence/phase7-package02b-impl01/` (`150` tệp + chỉ mục `SHA256SUMS.json`)
- **Trạng thái Gate**: `gateEligible = false`. Kết quả trong tài liệu này là **tự kiểm chứng của lượt triển khai (self-check)**, không thay thế review độc lập của Codex và không đóng `T255`/`T256`, Gate hay production readiness.

---

## 1. Lỗi Trước Triển Khai & Hành Vi Sau Khi Sửa

### 1.1. `src/components/history-workspace.tsx` (P7-G1-01, P7-G1-02 bước 1, màu phạm vi 2B)

- **Trước khi sửa**:
  1. `useEffect` gọi `fetch("/api/conversations").then((res) => (res.ok ? res.json() : []))` kèm `.catch(() => {})`: mọi lỗi HTTP (`503`, `500`, `401`, ...), lỗi mất mạng (`TypeError: Failed to fetch`), phản hồi `200` không phải JSON đều bị nuốt thành mảng rỗng `[]` và hiển thị sai thành trạng thái rỗng thật `"Chưa có lịch sử hội thoại"`.
  2. Chỉ kiểm tra `Array.isArray(data)`: nếu phần tử trong mảng sai hình dạng (ví dụ `preview` là số hoặc phần tử `null`), thao tác render hoặc gõ tìm kiếm (`c.preview.toLowerCase()`) có thể gây crash runtime.
  3. Ô tìm kiếm bọc trong `<label>` nhưng không có văn bản nhãn thực (chỉ có icon `<Search>` và `placeholder`), dẫn đến tên truy cập rỗng (`P7-G1-02` bước 1).
  4. Dùng nhiều mã màu literal (`#98A2B3`, `#8090A5`, `#667085`, `#102D5C`, `#14213D`, `#D8E5F1`, `#E6EBF2`, `bg-white`, `#F8FAFD`) gây thiếu tương phản cho chữ phụ trên nền sáng và làm hỏng độ đọc trên nền tối (`.surface-card` giữ nền trắng cứng `#ffffff` dưới chữ sáng).
- **Sau khi sửa**:
  1. Tách tường minh `status: "loading" | "ready" | "error"` cùng hàm kiểm tra hình dạng `parseConversationList(data)`. Chỉ khi `res.ok === true` và JSON là mảng hợp lệ mới chuyển sang `"ready"`, và chỉ mảng rỗng hợp lệ `[]` mới hiển thị `"Chưa có lịch sử hội thoại"`. Mọi lỗi HTTP, lỗi mạng, JSON hỏng hoặc phần tử sai kiểu đều chuyển sang `"error"` (hiển thị `ErrorState`), tuyệt đối không biến thành empty và không crash khi người dùng gõ tìm kiếm.
  2. Thông báo lỗi tiếng Việt ngắn gọn, cố định (`"Không thể tải lịch sử hội thoại"` / `"Vui lòng thử lại sau ít phút. Nếu lỗi tiếp diễn, hãy liên hệ quản trị viên."`), không ghép nối hay hiển thị nội dung response, mã trạng thái, stack trace, SQL hay thông tin backend.
  3. Nút `"Thử lại"` chỉ gọi lại `GET /api/conversations` (`handleRetry`). Dùng `inFlightRef` (`AbortController`) kết hợp `generationRef`: khi đang có request pending thì `LoadingState` thay thế `ErrorState` và mọi lệnh gọi chồng đều là no-op; khi component unmount, request đang bay bị `abort()` và tăng `generationRef` để phản hồi trễ hoặc phản hồi của lần mount cũ không bao giờ ghi đè state mới. Tách `requestList` (thuần bất đồng bộ) và `applyResult` để tuân thủ quy tắc `react-hooks/set-state-in-effect` của ESLint Next 16 / React 19.
  4. Bảo toàn nguyên vẹn `query` của người dùng qua các lần lỗi/thử lại, cách nhóm 4 mốc thời gian (`Hôm nay`, `Hôm qua`, `7 ngày trước`, `Cũ hơn`), sự kiện mở hội thoại (`router.push` + `CustomEvent("app:open-conversation")`), thông báo không có kết quả khớp từ khóa (`"Không tìm thấy hội thoại nào phù hợp với từ khóa …"` tách biệt với empty thật), và giữ nguyên luồng `handleDelete` hiện có (không sửa API, không thêm CRUD, không gọi DELETE để thử retry).
  5. Gắn nhãn native `<label htmlFor="history-search-input" className="sr-only">Tìm kiếm lịch sử hội thoại</label>` liên kết trực tiếp với `<input id="history-search-input">`; giữ `placeholder` chỉ làm gợi ý, không bơm `aria-label`/`aria-labelledby` dư thừa; nút `"Xóa tìm kiếm"` là `<button type="button" aria-label="Xóa tìm kiếm">` dùng được bằng bàn phím (`Tab` / `Enter`) và trả focus về ô tìm kiếm.
  6. Chuyển toàn bộ màu chữ, viền, icon, trạng thái hover/focus và bề mặt của `HistoryWorkspace` sang các CSS variables thực tế đang có trong `src/app/globals.css` (`--ink`, `--text-secondary`, `--surface`, `--surface-soft`, `--surface-blue`, `--line`, `--input-line`, `--blue`, `--on-blue`, `--focus`, `--error`, `--error-bg`). Không giả định biến `--color-muted` không tồn tại.

### 1.2. `src/components/states.tsx`

- Bổ sung `ErrorState` dùng chung (`role="alert"`, icon `CircleAlert` với `aria-hidden="true"`, tiêu đề/mô tả tiếng Việt an toàn mặc định, nút `"Thử lại"` tùy chọn qua `onRetry`, khóa click chồng khi `retrying = true`, dùng tokens `--error`, `--error-bg`, `--error-line`, `--surface`, `--ink`, `--blue`, `--on-blue`, `--focus`).
- Giữ tương thích 100% chữ ký props và nội dung mặc định của `EmptyState`, `LoadingState` (mở rộng thêm prop tùy chọn `label = "Đang tải nội dung"` để `HistoryWorkspace` truyền `"Đang tải lịch sử hội thoại"`, giữ mặc định cũ cho mọi nơi gọi `<LoadingState />`), và `PermissionDenied`.
- Do `.surface-card` và `.skeleton` trong `src/app/globals.css` đặt `background: #ffffff` / `#edf2f7` ngoài `@layer` (nên utility class Tailwind không ghi đè được mà `globals.css` thuộc nền tảng 2A cần bảo toàn), `states.tsx` và `history-workspace.tsx` gắn `style={{ background: "var(--surface)" }}` / `var(--surface-soft)` trực tiếp trên phần tử của mình (tương thích hoàn toàn với `style-src 'self' 'unsafe-inline'` hiện hữu trong `src/proxy.ts`, `cspViolationCount = 0`).

### 1.3. `src/components/page-header.tsx` (Giải trình liên hệ trực tiếp với Gói 2B)

- `HistoryWorkspace` render trực tiếp `<PageHeader eyebrow="Kho lưu trữ" title="Lịch sử hội thoại" description="…" />` làm phần đầu của màn hình lịch sử.
- Trước khi sửa, `PageHeader` dùng cứng `text-[#102D5C]` cho `<h1>` và `text-[#667085]` cho `<p>`: trên nền tối (`--bg: #0b1423`), tiêu đề `"Lịch sử hội thoại"` chỉ đạt tương phản **`1.32:1`** (gần như tàng hình) và mô tả đạt **`3.47:1`** (`< 4.5:1`).
- Thay đúng hai class màu chữ này sang `text-[var(--ink)]` và `text-[var(--text-secondary)]`, giữ nguyên hoàn toàn cấu trúc DOM, kích thước chữ, bố cục và props. Sau khi chuyển, tiêu đề đạt **`13.06:1`** (light) / **`15.79:1`** (dark) và mô tả đạt **`4.57:1`** (light) / **`9.66:1`** (dark).

---

## 2. Danh Sách Tệp Tác Động, Diff & Ảnh Chụp Có Chủ Đích

### 2.1. Tệp Sửa Đổi & Bổ Sung Trong Gói 2B

Bản diff đầy đủ của 3 tệp sản phẩm được lưu tại `docs/reviews/evidence/phase7-package02b-impl01/package02b-src.diff` (`SHA256: AEDC7114DA9AD80A9DB6FE13E698806CE1D2CCA5B1CC5EF602D146F17DD57FB8`).

| Đường dẫn tệp | Loại | Kích thước (bytes) | SHA256 trước | SHA256 sau | Mục đích & liên hệ trực tiếp với Gói 2B |
|:---|:---:|---:|:---|:---|:---|
| `src/components/history-workspace.tsx` | Sửa | `14,456` | `BD80E2753CD1C9131CA5CE6B0CF891AF9C9D78AD28DE84EA129FF46834FF1B95` | `CA35266A3C88BB65B9A13A7E4567F1781114ADBD03B1D8B5315598DC22A0DFAA` | Tách `loading`/`ready`/`error`, `parseConversationList`, retry an toàn chống chồng request/unmount race, nhãn native tìm kiếm, tokens light/dark |
| `src/components/states.tsx` | Sửa | `3,777` | `C5E3B3EBCA94635F28791CF5BC662E3FC8528BFEEADCFCE4BB952719B8AF0E1A` | `E86A8DD1DB188B8C48E9D2B75E78337B0E3D70B2BA8497C6D6A9225361ABFC86` | Bổ sung `ErrorState` có retry an toàn; chuyển màu `EmptyState`/`LoadingState`/`PermissionDenied` sang tokens hiện có, giữ tương thích consumer |
| `src/components/page-header.tsx` | Sửa | `660` | `839E2B3BF69B66497468940AD7A8577815A872DC54B9C6B378BB9BC321E69C69` | `ADD504751BB5E22E292ADC8B2BD8E5DE4474FDF30455E9B3053E5EB5C8415B3B` | Chuyển `h1`/`p` của header trực tiếp trong `HistoryWorkspace` từ literal `#102D5C`/`#667085` sang `--ink`/`--text-secondary` để đọc được trên dark/light |
| `src/components/history-workspace.test.tsx` | Mới | `13,805` | — | `0160077758A0689FB46682187A57EE4C096DD9081AFF8B628460C9D736949053` | `23` unit tests kiểm chứng hành vi hiển thị của `HistoryWorkspace` (list, empty, loading, 503, network, 6 dạng bad payload, retry, unmount/stale race, search label, no-results vs empty) |
| `src/components/states.test.tsx` | Mới | `2,589` | — | `24A0E93D315AD351631357FA367B00EA0B80EDF32239BF201BEC403D7F0736CD` | `6` unit tests kiểm chứng `ErrorState` (mặc định, click `Thử lại`, khóa `retrying`) và tương thích ngược cho `EmptyState`, `LoadingState`, `PermissionDenied` |
| `work/phase7/package02b/verify-package02b.mjs` | Mới | `4,402` | — | `7FCBEBE69B06AFF5AB07CED89D3017FD73E5E5634971D7DC308951F77B66E5EB` | Adapter CLI riêng của Gói 2B gọi `runHarness` của 2A trên cổng `13012`, kiểm định danh nghiêm ngặt và ghi `package02b-manifest.json` (`gateEligible=false`) |
| `work/phase7/package02b/prepare-app-2b.mjs` | Mới | `4,219` | — | `1A87D4010F40A19D8F3F5084A91E136FA2EBA395810C1308B4208BF0910D778E` | Tái sử dụng `prepareIsolatedRoot` của 2A rồi tạo trang fixture `/phase7-2b-history` **chỉ bên trong isolated run root**, băm lại cây thư mục và ghi `fixture-manifest.json` |
| `work/phase7/package02b/browser-worker-2b.mjs` | Mới | `397` | — | `AF8BB416F1CE3E15A2878D7B681046152B0DD2B810F3ED3EA9AE2722F476DB45` | Điểm vào browser worker của 2B, import nguyên vẹn `startWorker` từ `work/phase7/lifecycle/browser-worker.mjs` |
| `work/phase7/package02b/package02b-suite.mjs` | Mới | `25,770` | — | `81C4304B2F97ECED71E421BC76B93A2582C1F1778F3F43AD1BAB27D6B3263466` | `8` kịch bản trình duyệt tuần tự (`P7-2B-01..08`), chặn `/api/**` bằng dữ liệu synthetic GET, kiểm a11y/keyboard và đo tương phản thực tế trên desktop/mobile light/dark |
| `work/phase7/package02b/identities.mjs` | Mới | `665` | — | `336EE1CEA2286CBFC39A86FF58D38D06FFAD357F777123E53B3B25D00C0876D8` | Hàm `checkIdentities` từ chối mọi trường hợp thiếu (`missing`), thừa (`extra`) hoặc trùng (`duplicate`) định danh test |
| `work/phase7/package02b/vitest.units.config.mts` | Mới | `1,008` | — | `F47D545ED16719AF5A5E028EF237BCFDE473F346472CE8B6796AAC4F41B6E995` | Cấu hình Vitest `jsdom` cho unit tests 2B nằm trong repo, đặt `envDir` vào thư mục không có `.env*` để không bao giờ đọc `.env` của repo |
| `work/phase7/package02b/vitest.profile.config.mts` | Mới | `579` | — | `C4EA91C495DC55E22A644D43D56B0542E4D315DC49CC4822FE0FF00DF866690C` | Cấu hình Vitest `node` cho unit tests của profile/fixture 2B, đặt `envDir` cô lập không đọc `.env` |
| `work/phase7/package02b/tests/profile.test.mjs` | Mới | `2,725` | — | `796768F88385938140DA0AB4F2BF13886213E3D55B72FA2A20AC881F6EFF5F9B` | `6` unit tests xác minh `checkIdentities` (missing/extra/duplicate/disjoint với 2A) và `prepareApp2b` (chỉ tạo trong isolated root, không có trong `src/` repo, khớp hash) |
| `work/phase7/package02b/inventory.mjs` | Mới | `2,221` | `E42982294B4C1DA87A81E05B4BBC87DD25FB524C1ECAEB8464E91CA62A89C131` | `E42982294B4C1DA87A81E05B4BBC87DD25FB524C1ECAEB8464E91CA62A89C131` | Công cụ chụp snapshot chỉ đọc (`size` + `SHA256` + `git status`) trước và sau triển khai |

### 2.2. Ảnh Chụp Trình Duyệt Thay Đổi Có Chủ Đích (Lượt Cuối `cli-run-06`: `phase7-package02b-2026-11-02T09-40-05-900Z`)

Không sửa đổi bất kỳ ảnh baseline cũ nào của Phase 6 / R08 (`e2e/` không đổi `100%`). Toàn bộ `19` ảnh PNG dưới đây là bằng chứng quan sát mới của Gói 2B trong `docs/reviews/evidence/phase7-package02b-impl01/browser-runs/phase7-package02b-2026-11-02T09-40-05-900Z/package02b/`:

| Tệp ảnh (`package02b/...`) | SHA256 | Nội dung thay đổi giao diện có chủ đích được ghi nhận |
|:---|:---|:---|
| `01-error-503-light.png` | `9DAC5210D90BFD8875B8C9FDE67B9C92E60D82C78FAE7CAFC072F3037DF0DD95` | Desktop `1280x800` Light: `GET /api/conversations` trả `503` (kèm body chứa chuỗi nhạy cảm giả lập) hiển thị `ErrorState` nền `--error-bg` (`#fff0f2`), viền `--error-line`, chữ `--error` (`#af2638`) + nút `"Thử lại"` màu `--blue` (`#1756a9`), không lộ lỗi backend và không báo empty |
| `01-list-after-retry-light.png` | `EEB07CD48F60D9A9BBFD2BF04196C45DE812F86C77C8624B6150AE2476F8840C` | Desktop `1280x800` Light: Sau khi nhấn `"Thử lại"`, `GET 200` hiển thị danh sách 3 hội thoại nhóm theo `HÔM NAY`, `HÔM QUA`, `CŨ HƠN` với chữ phụ `--text-secondary` (`#61718a`) rõ nét |
| `02-error-network-again-light.png` | `73F8C11EE6F3F78D4647EF7C81BF4D8745B6023F34CB79E55F4D49366A547FC9` | Desktop `1280x800` Light: Mất mạng lần đầu -> nhấn `"Thử lại"` tiếp tục mất mạng -> giữ vững `ErrorState` và nút `"Thử lại"` hoạt động |
| `02-empty-light.png` | `94B9AB68D24C6FA068BC004B66237AF456B6CFE86B48A9AA304BC491BA299820` | Desktop `1280x800` Light: Nhấn `"Thử lại"` lần 2 trả `GET 200 []` -> hiển thị đúng empty state thật `"Chưa có lịch sử hội thoại"` và nút `"Bắt đầu hội thoại mới"` |
| `03-error-bad-payload-light.png` | `B492B7BAB3D2677B45232341442536B360D369D2DAFACFA735D9E80DB0C7335E` | Desktop `1280x800` Light: `GET 200` trả payload sai hình dạng (`{"items":[]}`) -> hiển thị `ErrorState` ngay cả sau khi gõ vào ô tìm kiếm (`"a"`), không crash |
| `04-search-clear-focused-light.png` | `BA028F4E976FA3ABE26B368B084030CB79A47CA6F365D34C747C1F32349E6163` | Desktop `1280x800` Light: Gõ `"kyc"` bằng bàn phím lọc còn 1 hội thoại, nhấn `Tab` đưa focus vào nút `"Xóa tìm kiếm"` có vòng focus `--focus` |
| `04-no-results-light.png` | `63DDF56DABB05F24E6C84F73FA1EE7194A42557EAF266473BE0DEC18D348ACF1` | Desktop `1280x800` Light: Từ khóa không khớp hiển thị `"Không tìm thấy hội thoại nào phù hợp với từ khóa …"`, tách biệt hoàn toàn với empty thật |
| `05-error-dark.png` | `CAF402C53DECDAAC69045B5A1BB27B46317AB2EA38CE0A1DD7FE91C0B51DE137` | Desktop `1280x800` Dark: `ErrorState` trên nền `--error-bg` (`#36232e`), tiêu đề `--error` (`#ffb6c0`, `8.84:1`), mô tả `--ink` (`#e7eef8`, `12.52:1`), nút `"Thử lại"` (`#0a203c` trên `#73b5ff`, `7.61:1`) |
| `05-list-dark.png` | `5485692699AC5FCD36E5DEBEA441DAACA181B6B1EC2156A573213045DF6C4B53` | Desktop `1280x800` Dark: Thẻ danh sách dùng `--surface` (`#111f33`) trên `--bg` (`#0b1423`), tiêu đề `#e7eef8` (`14.19:1`), preview/timestamp `#acbdd5` (`8.67:1`), badge `#73b5ff`/`#172f4b` (`6.33:1`) |
| `05-empty-dark.png` | `3D3D769DA6A1079195494723F4EA1A2D068A5D24321FC890B0EA3342E524C2B0` | Desktop `1280x800` Dark: Trạng thái rỗng thật trên nền `--surface` (`#111f33`) đồng bộ dark tokens |
| `06-error-light.png` / `06-list-light.png` / `06-empty-light.png` | `73F8C11E…` / `2BBAC3FE…` / `94B9AB68…` | Desktop `1280x800` Light: Bộ 3 bề mặt đối chứng đo tương phản trực tiếp (`P7-2B-06`) |
| `07-error-light.png` / `07-list-light.png` / `07-empty-light.png` | `0BF90EDE…` / `156ADA41…` / `69F8FAA0…` | Mobile `390x844` Light: Bộ 3 bề mặt không tràn ngang (`scrollWidth <= innerWidth`) (`P7-2B-07`) |
| `08-error-dark.png` / `08-list-dark.png` / `08-empty-dark.png` | `F7C41DF8…` / `1E6D5747…` / `F55EEFFA…` | Mobile `390x844` Dark: Bộ 3 bề mặt dark trên thiết bị di động, chữ truncate gọn, không tràn ngang (`P7-2B-08`) |

---

## 3. Định Danh Kiểm Thử Kỳ Vọng, Lệnh Chạy & Kết Quả Thực Tế (Giữ Nguyên Mọi Lượt FAIL)

### 3.1. Expected Test Identities Của Profile Browser 2B (`phase7-package02b-history`)

Hoàn toàn tách rời khỏi 8 định danh `P7-2A-01..P7-2A-08` của Gói 2A. Hàm `checkIdentities` từ chối mọi trường hợp thiếu, thừa (kể cả `P7-2A-ERROR`) hoặc trùng lặp:

1. `P7-2B-01`: Desktop `1280x800` Light — `LoadingState` khi request đang chờ, `HTTP 503` (có payload nhạy cảm giả lập) -> `ErrorState` (không báo empty, không rò rỉ nội dung lỗi) -> click `"Thử lại"` -> ẩn nút retry khi đang tải, chỉ phát sinh đúng `1` GET ở pha retry -> `GET 200` hiển thị danh sách nhóm ngày đúng.
2. `P7-2B-02`: Desktop `1280x800` Light — Lỗi mạng (`abort`) -> `ErrorState` -> click `"Thử lại"` tiếp tục lỗi mạng -> giữ `ErrorState` -> click `"Thử lại"` lần 2 trả `GET 200 []` -> hiển thị đúng empty thật `"Chưa có lịch sử hội thoại"`.
3. `P7-2B-03`: Desktop `1280x800` Light — `GET 200` với 3 loại payload không dùng được (`{"items":[]}`, `[{id:1,title:null}]`, HTML non-JSON) -> luôn vào `ErrorState`, không báo empty, gõ tìm kiếm sau đó không gây `pageerror`.
4. `P7-2B-04`: Desktop `1280x800` Light — Kiểm tra `<label for="history-search-input">` native có text `"Tìm kiếm lịch sử hội thoại"`, không có `aria-label`/`aria-labelledby` dư, `placeholder` khác tên nhãn, `ariaSnapshot` nhận diện `textbox "Tìm kiếm lịch sử hội thoại"`, kích hoạt label đưa focus vào input, `Tab` tới input -> gõ từ khóa lọc theo preview -> `Tab` tới nút `"Xóa tìm kiếm"` -> `Enter` xóa từ khóa và trả focus về input -> từ khóa không khớp hiện thông báo khác empty thật.
5. `P7-2B-05`: Desktop `1280x800` Dark — Đo màu thực tế (`getComputedStyle` + alpha compositing) trên `16` phần tử thuộc `ErrorState`, `PageHeader`, `Search`, `List`, `Empty`; yêu cầu `100%` đạt tương phản `>= 4.5:1` và thẻ `.surface-card` đổi theo dark theme.
6. `P7-2B-06`: Desktop `1280x800` Light — Đo màu thực tế trên cùng `16` phần tử ở giao diện sáng; yêu cầu `100%` đạt `>= 4.5:1`.
7. `P7-2B-07`: Mobile `390x844` Light — Đo màu thực tế trên `16` phần tử + kiểm tra `scrollWidth <= innerWidth` (không tràn ngang).
8. `P7-2B-08`: Mobile `390x844` Dark — Đo màu thực tế trên `16` phần tử + kiểm tra thẻ dark surface + `scrollWidth <= innerWidth`.

Ngoài `8` kịch bản browser trên, Gói 2B có **`29` unit tests component duy nhất** (`23` trong `src/components/history-workspace.test.tsx` + `6` trong `src/components/states.test.tsx`) và **`6` unit tests profile/fixture duy nhất** (`work/phase7/package02b/tests/profile.test.mjs`). **Các lượt chạy lại sau khi sửa tuyệt đối không được cộng dồn thành test case mới.**

### 3.2. Bảng Toàn Bộ Lượt Thực Thi Trong Quá Trình Triển Khai

Mọi cấu hình Vitest đều đặt `envDir: import.meta.dirname` (thư mục `work/phase7/package02b` không chứa tệp `.env*`) nên không bao giờ đọc `.env`/`.env.local` của repository. Mọi deadline trong `DEFAULT_LIFECYCLE_CONFIG` giữ nguyên từ Gói 2A (`overallDeadlineMs = 180000`, `serverReadyMs = 45000`, `workerReadyMs = 30000`, `warmupMs = 5000`, `gracefulMs = 5000`, `workerCloseMs = 4000`).

| STT | Thư mục bằng chứng (`phase7-package02b-impl01/...`) | Lệnh thực thi chính xác | Raw Exit | Thời lượng (`ms`) | Kết quả thực tế & Chẩn đoán trung thực |
|:---:|:---|:---|:---:|---:|:---|
| 1 | `units-run-01/` | `node node_modules\vitest\vitest.mjs run --config work\phase7\package02b\vitest.units.config.mts --reporter=verbose --reporter=json --outputFile.json=...` | `1` | `5,516` | **FAIL (`28/29` PASS, `1` FAIL)**. `jsdom` không cài đặt hành vi chuyển focus tự động khi `fireEvent.click` lên `<label for="...">`. Giữ nguyên raw log; chuyển kiểm tra kích hoạt label sang Chromium thật ở `P7-2B-04`. |
| 2 | `units-run-02/` | Cùng lệnh Vitest `vitest.units.config.mts` | `0` | `4,605` | **PASS (`29/29`)** trên bản trước khi chỉnh rule lint. |
| 3 | `profile-units-run-01/` | `node node_modules\vitest\vitest.mjs run --config work\phase7\package02b\vitest.profile.config.mts --reporter=verbose --reporter=json --outputFile.json=...` | `0` | `1,417` | **PASS (`6/6`)** xác minh `checkIdentities` và `prepareApp2b`. |
| 4 | `cli-run-01/` + `browser-runs/phase7-package02b-2026-11-02T09-31-49-496Z/` | `node work\phase7\package02b\verify-package02b.mjs` | `1` | `151,470` | **FAIL (`0/8` PASS, `teardownSuccess=true`, `childRunClean=true`)**. Lỗi kịch bản test mới viết: (a) Next dev chạy React `StrictMode` gọi effect 2 lần ở pha mount nên `script.shift()` làm lệch thứ tự mock; (b) `getByRole('alert')` đụng `#__next-route-announcer__` của Next (`strict mode violation`); (c) gọi `checkIdentities(m.tests)` thiếu tham số `EXPECTED_IDENTITIES` sau khi tách module. |
| 5 | `cli-run-02/` + `browser-runs/phase7-package02b-2026-11-02T09-35-15-178Z/` | `node work\phase7\package02b\verify-package02b.mjs` | `1` | `27,611` | **FAIL (`7/8` PASS, `1` FAIL tại `P7-2B-04`, `teardownSuccess=true`, `childRunClean=true`)**. `locator('label[for="history-search-input"]').click({ force: true })` bắn tọa độ chuột vào phần tử `.sr-only` (`1x1 px`, `clip: rect(0,0,0,0)`) nên không kích hoạt label; cả `64/64` phép đo màu ở `P7-2B-05..08` đều đã PASS. |
| 6 | `cli-run-03/` + `browser-runs/phase7-package02b-2026-11-02T09-35-58-111Z/` | `node work\phase7\package02b\verify-package02b.mjs` | `0` | `26,821` | **PASS (`8/8` PASS, `teardownSuccess=true`, `childRunClean=true`, `isolationVerified=true`, `0` lỗi page/console/CSP/lifecycle)** sau khi đổi kiểm tra kích hoạt label sang `getByLabel` + `el.click()` trên DOM thật. (Chạy trước bước sửa lint ở dòng 7). |
| 7 | `static-run-01/` | `node node_modules\eslint\bin\eslint.js --max-warnings=0 ...` và `node node_modules\typescript\bin\tsc --noEmit --incremental false` | ESLint `1` / `tsc` `0` | `6,786` / `7,844` | **ESLint FAIL (`1` lỗi `react-hooks/set-state-in-effect` tại `src/components/history-workspace.tsx:82`)**; `tsc` **PASS (`0` lỗi)**. Giữ nguyên raw log; tách `requestList` và `applyResult` trong `history-workspace.tsx`. |
| 8 | `units-run-03/` | Cùng lệnh Vitest `vitest.units.config.mts` (trên mã nguồn cuối) | `0` | `4,942` | **PASS (`29/29`)** trên mã nguồn cuối (`CA35266A…`). |
| 9 | `profile-units-run-02/` | Cùng lệnh Vitest `vitest.profile.config.mts` (trên mã nguồn cuối) | `0` | `1,239` | **PASS (`6/6`)** trên mã nguồn cuối. |
| 10 | `static-run-02/` | `node node_modules\eslint\bin\eslint.js --max-warnings=0 src/components/history-workspace.tsx src/components/states.tsx src/components/page-header.tsx src/components/history-workspace.test.tsx src/components/states.test.tsx work/phase7/package02b/*.mjs work/phase7/package02b/tests/*.mjs` + `node node_modules\typescript\bin\tsc --noEmit --incremental false` | ESLint `0` / `tsc` `0` | `5,176` / `11,869` | **PASS (`0` lỗi, `0` cảnh báo)** cho cả ESLint và `tsc --noEmit --incremental false` trên mã nguồn cuối. |
| 11 | `cli-run-04/` + `browser-runs/phase7-package02b-2026-11-02T09-37-40-155Z/` | `node work\phase7\package02b\verify-package02b.mjs` (chạy ngay `4s` sau khi `tsc` kết thúc) | `1` | `15,664` | **FAIL (`0/8` PASS, `teardownSuccess=true`, `childRunClean=false`)**. `browser worker exited before suite-result (code 3221226505, signal null)` (`0xC0000409`). `checkIdentities` từ chối đúng `missing=[P7-2B-01..08], extra=[P7-2A-ERROR]`. Cây tiến trình vẫn được thu hồi sạch (`teardownSuccess=true`). |
| 12 | `cli-run-05/` + `browser-runs/phase7-package02b-2026-11-02T09-38-07-755Z/` | `node work\phase7\package02b\verify-package02b.mjs` (chạy nối tiếp ngay sau `cli-run-04`, `preRunFreeMB = 1671`) | `1` | `10,797` | **FAIL (`0/8` PASS, `teardownSuccess=false`, `childRunClean=false`)**. `[OWNERSHIP] browser worker identity could not be bound`: harness đóng an toàn (fail-closed), không gửi `{type:"run"}` cho worker, thu hồi server sạch và đánh dấu `teardownSuccess=false` đúng hợp đồng 2A vì không gắn được identity của worker lúc fork; hậu kiểm xác nhận `0` tiến trình còn sống. |
| 13 | `cli-run-06/` + `browser-runs/phase7-package02b-2026-11-02T09-40-05-900Z/` | `node work\phase7\package02b\verify-package02b.mjs` (sau 60 giây nghỉ hạ tải, **không sửa mã, không tăng timeout/retry**, ghi kèm `pre-memory.txt`: `preRunFreeMB=2116`, `freeVirtualMB=1214/20165`) | `0` | `32,947` (`manifest: 32,845`) | **PASS (`8/8` PASS, `identities.ok=true`, `teardownSuccess=true`, `childRunClean=true`, `isolationVerified=true`, `portFreeAfter=true`, `0` lỗi page/console/CSP/lifecycle)** trên mã nguồn cuối. |

> **Lưu ý minh bạch về `cli-run-04` và `cli-run-05`**: Cả hai lượt đều được giữ nguyên toàn bộ raw log, `manifest.json`, `package02b-manifest.json`, `ownership.json` và `isolation.json` trong thư mục bằng chứng. Quan sát bộ nhớ hệ thống lúc chạy (`freeVirtualMB = 1,214 MB / 20,165 MB` ngay sau các tiến trình `tsc`/`eslint`/Vitest) gợi ý áp lực commit memory của Windows là **giả thuyết hợp lý** cho mã thoát `0xC0000409` và việc snapshot WMI/CIM không kịp bắt worker mới fork; tuy nhiên đây **chưa phải nguyên nhân gốc được chứng minh tuyệt đối**, và bàn giao này không tuyên bố harness miễn nhiễm lỗi dưới mọi mức tải máy chủ.

### 3.3. Tổng Hợp Tương Phản Đã Quan Sát Trên Bề Mặt Thực (`contrast-observations.json`)

Trong `cli-run-06` (`P7-2B-05`..`P7-2B-08`), worker đo trực tiếp màu chữ và nền hiệu dụng (tính cả alpha compositing từ tổ tiên DOM) trên `16` phần tử × `4` tổ hợp (`1280x800` / `390x844` × `light` / `dark`) = **`64` phép đo**, lưu tại `browser-runs/phase7-package02b-2026-11-02T09-40-05-900Z/package02b/contrast-observations.json` (`9AC82007F085F8AE57EB9652865EE31846F0220C76D7B48F3216635E53E85EDF`):

| Bề mặt / Thành phần | Light (`fg` trên `bg` -> tỷ lệ) | Dark (`fg` trên `bg` -> tỷ lệ) | Ngưỡng áp dụng | Kết quả |
|:---|:---|:---|:---:|:---:|
| `PageHeader` — tiêu đề `Lịch sử hội thoại` | `#142b4d` / `#f2f6fc` -> **`13.06:1`** | `#e7eef8` / `#0b1423` -> **`15.79:1`** | `>= 4.5:1` | Đạt |
| `PageHeader` — mô tả phụ | `#61718a` / `#f2f6fc` -> **`4.57:1`** | `#acbdd5` / `#0b1423` -> **`9.66:1`** | `>= 4.5:1` | Đạt |
| `Search` — placeholder & chữ nhập | `#61718a` / `#ffffff` -> **`4.96:1`**; `#142b4d` -> **`14.17:1`** | `#acbdd5` / `#111f33` -> **`8.67:1`**; `#e7eef8` -> **`14.19:1`** | `>= 4.5:1` | Đạt |
| `ErrorState` — tiêu đề lỗi / mô tả / nút `Thử lại` | `#af2638` / `#fff0f2` -> **`6.02:1`**; `#142b4d` -> **`12.82:1`**; `#ffffff` / `#1756a9` -> **`7.14:1`** | `#ffb6c0` / `#36232e` -> **`8.84:1`**; `#e7eef8` -> **`12.52:1`**; `#0a203c` / `#73b5ff` -> **`7.61:1`** | `>= 4.5:1` | Đạt |
| `List` — nhãn nhóm ngày & số lượng `(n)` | `#61718a` / `#f2f6fc` -> **`4.57:1`** | `#acbdd5` / `#0b1423` -> **`9.66:1`** | `>= 4.5:1` | Đạt |
| `List` — tiêu đề hội thoại / preview & timestamp / badge | `#142b4d` / `#ffffff` -> **`14.17:1`**; `#61718a` -> **`4.96:1`**; `#1756a9` / `#ebf3fc` -> **`6.38:1`** | `#e7eef8` / `#111f33` -> **`14.19:1`**; `#acbdd5` -> **`8.67:1`**; `#73b5ff` / `#172f4b` -> **`6.33:1`** | `>= 4.5:1` | Đạt |
| `Empty` — tiêu đề / mô tả / nút `Bắt đầu hội thoại mới` | `#142b4d` / `#ffffff` -> **`14.17:1`**; `#61718a` -> **`4.96:1`**; `#ffffff` / `#1756a9` -> **`7.14:1`** | `#e7eef8` / `#111f33` -> **`14.19:1`**; `#acbdd5` -> **`8.67:1`**; `#0a203c` / `#73b5ff` -> **`7.61:1`** | `>= 4.5:1` | Đạt |

*(Kết luận tương phản này chỉ giới hạn trong các phần tử và bề mặt đã đo trực tiếp ở trên của Gói 2B, không suy rộng cho toàn ứng dụng.)*

---

## 4. Cô Lập No-DB, Teardown, Hậu Kiểm Tiến Trình & Bảo Toàn Nền Tảng 2A

### 4.1. Bằng Chứng Cô Lập, CSP & No-DB (`cli-run-06/isolation.json` & `fixture-manifest.json`)

- **Isolated App Root**: `D:\VAB AI\work\phase7\package02b\runs\run-2026-11-02T09-40-05-900Z\app-root` (`isolatedRootIsRepoRoot = false`, `envFilesInIsolatedRoot = []`, `fileCount = 247`, `treeSha256 = 5103F41536F0526432E6E0F90A000946D28855DFDAC96FC22F384EACAA0B9DF1`).
- **Xác nhận từ chính tiến trình Next Server (`@next/env` telemetry)**: `status = "ok"`, `loadedEnvFiles = []`, `cwd === dir === effectiveDir`, `forbiddenKeysPresent = { server: [], worker: [] }`. Không có bất kỳ khóa DB hay secret nào (`DATABASE_URL`, `PG*`, `AUTH_SECRET`, `NODE_OPTIONS`, ...) trong môi trường của server hoặc worker.
- **No-DB TCP Scan khi cây tiến trình đang sống**: `tcpScan = "ok"`, quét `12` PID thuộc sở hữu của server + browser worker, ghi nhận `5` kết nối nội bộ và **`dbConnections = []`** (`0` kết nối tới cổng `5432` hoặc `15432`). Mọi request `/api/**` trong trình duyệt bị chặn tại tầng Playwright route; chỉ `GET /api/conversations` được trả dữ liệu synthetic, mọi phương thức/đường dẫn khác sẽ bị abort và ghi lỗi `unexpected` (`unexpected = []` trong tất cả kịch bản).
- **Fixture cô lập**: `src/app/(test)/phase7-2b-history/page.tsx` (`SHA256: 0FD323A663B01621E90A9251C354E1788DACA498E393E5CD9CC4775D42978E5F`) chỉ tồn tại trong `app-root` của lượt chạy, **không tồn tại trong `src/` của repository**, có guard `NODE_ENV === "production" || ENABLE_PHASE7_FIXTURE !== "true" -> notFound()`, chạy dưới `CSP_ENFORCE=true` của `src/proxy.ts` thật với `cspViolationCount = 0`, và 3 tệp sản phẩm copy vào `app-root` khớp `100%` SHA256 với bản gốc trong `src/`.

### 4.2. Teardown & Hậu Kiểm Tiến Trình Hệ Thống (`post-execution-process-audit.json`)

- Trong `cli-run-06`, `ownership.json` (`94F38548DA92EE78362E13D0E4C51505DFE7A7888706E3480FDEEC13E884A4DA`) xác nhận cả `browserWorker` và `server` đều đạt `outcome = "CONFIRMED_TERMINATED"`, `confirmed = true`, `aliveAfterTeardown = []`, `portFreeAfter = true`.
- Hậu kiểm độc lập sau toàn bộ quá trình (`post-execution-process-audit.json`, `SHA256: CD66DF6D452CDF5C8843F66CBA559E2F5A313E089FEB2A244D11AEF0F4E6BE8F`) đối chiếu toàn bộ identity `(pid, created)` đã ghi trong `ownership.json` của **cả 6 lượt chạy (`cli-run-01..06`)** với snapshot tiến trình Windows hiện hành và quét `Win32_Process` command line: **`aliveRecordedOwnedIdentities = []`**, **`suspiciousCommandLineMatches = []`**, **`leakedCount = 0`**, cổng `13012` và `13002` đều trống (`true`). Không dừng bất kỳ tiến trình nào nằm ngoài sở hữu đã chứng minh.

### 4.3. Kế Thừa Nền Tảng 2A & Đối Chiếu Inventory Trước/Sau (`integrity-audit.json`)

- Theo đúng chỉ thị hạn chế tải kiểm thử khi không sửa nền tảng 2A, lượt này **không chạy lại** bộ `21` fault scenarios (`lifecycle-faults.test.mjs`), `23` aggregate scenarios (`lifecycle-aggregate.test.mjs`), `22` unit + visual controls của `anti-flash`, hay `8` browser tests của `verify-package02a.mjs`. Các kết quả đó được **kế thừa từ `PHASE7_PACKAGE02A_CODEX_VERDICT_16.md`** (với đầy đủ giới hạn đã nêu tại Verdict 16) dựa trên chứng minh bất biến byte-for-byte dưới đây, và **không được tính cộng vào số lượng test của Gói 2B**.
- Đối chiếu tự động `inventory-before.json` (`3,335` mục) với `inventory-after.json` (`3,345` mục) tại `integrity-audit.json` (`SHA256: FDD555CBE98FDBFEE18FF2E3DEA5505AE33238FAA668308A6CA8D4B4E210909E`):
  - **`deletedCount = 0`** (không xóa bất kỳ tệp nào).
  - **`modifiedCount = 3`**: chỉ đúng `src/components/history-workspace.tsx`, `src/components/states.tsx`, `src/components/page-header.tsx`.
  - **`unchangedCount = 3,332`**: toàn bộ `3,332/3,332` tệp còn lại trong snapshot đầu vào giữ nguyên `100%` byte-for-byte, bao gồm:
    - `6/6` frozen files (`allSixFrozenIntact = true`), `docs/CURRENT_STATE.md`, `docs/EXECUTION_BACKLOG.md`, `AGENTS.md`;
    - Toàn bộ `32/32` tệp `work/phase7/lifecycle/**` và `work/phase7/verify-package02a.mjs` (`lifecycleAllUnchanged = true`);
    - Toàn bộ `2,541/2,541` tệp báo cáo/evidence/probes lịch sử của Gói 2A (`package02aHistoryAllUnchanged = true`);
    - Toàn bộ `37/37` tệp `e2e/**` và `scripts/**` gồm R08/canonical/baselines (`e2eAndScriptsAllUnchanged = true`);
    - Toàn bộ tệp nền tảng theme/brand 2A (`src/app/globals.css`, `src/app/layout.tsx`, `src/components/theme-provider.tsx`, `src/components/theme-script.ts`, `src/components/brand/vab-logo.tsx`, `src/components/icons/v-line-icons.tsx`, `src/app/(test)/phase7-fixture/**`) và toàn bộ các tệp dirty có sẵn ngoài phạm vi 2B.
  - **Giới hạn tuyên bố về dirty tree**: Việc xác nhận `3,332` tệp ngoài phạm vi 2B không thay đổi byte nào trong lượt này chỉ chứng minh **bảo toàn nguyên trạng cây làm việc hiện có**, tuyệt đối **không tuyên bố rằng toàn bộ lịch sử thay đổi chưa commit của dirty tree trước Gói 2B đã được kiểm chứng hay chứng nhận**.

---

## 5. Phần Chưa Kiểm Chứng & Các Hạng Mục Ngoài Phạm Vi Gói 2B

1. **Chưa đóng các finding toàn cục / gói sau**:
   - `P7-G1-02` mới xử lý bước 1 cho ô tìm kiếm tại `HistoryWorkspace`; các ô nhập/chọn thiếu nhãn tại Admin Users dialog, Permission Simulator và Delegations thuộc **Gói 5** (vẫn OPEN).
   - `P7-G1-04` mới xử lý cho `HistoryWorkspace`, `states.tsx` và `PageHeader`; các mã literal `#98A2B3` / `#94A3B8` trong 4 view Admin (`document-policies-view.tsx`, `users-admin-view.tsx`, `restricted-groups-view.tsx`, `delegations-view.tsx`) và các màn hình ngoài phạm vi thuộc **Gói 5** (vẫn OPEN).
   - Ghi nhận ngoài phạm vi (không sửa trong 2B để bảo toàn `src/app/globals.css` của 2A): quy tắc `.surface-card` (`background: #ffffff`) và `.skeleton` (`background: #edf2f7`) trong `src/app/globals.css` vẫn là CSS không phân tầng (`unlayered`); Gói 2B chỉ ghi đè bằng token `--surface` / `--surface-soft` trên phần tử của `states.tsx` và `history-workspace.tsx`.
   - Không mở Gói 3–6 (chưa đổi bố cục `/login` căn giữa, App Shell, sidebar, avatar menu, chuyển cảnh 600 ms, giao diện Chat mới hay 7 màn Admin). Không đóng `T255`, `T256`, Gate hay production readiness (`gateEligible = false`).
2. **Phạm vi API & luồng xóa**:
   - Không sửa route `/api/conversations` hoặc `/api/conversations/[id]`, không thêm CRUD, và không sửa đổi xử lý lỗi của luồng `DELETE` hiện có (theo đúng ranh giới cấp phép chỉ sửa luồng `GET` danh sách).
3. **Giới hạn của kiểm chứng trình duyệt No-DB**:
   - Kiểm chứng browser 2B mount `HistoryWorkspace` thật trên trang fixture cô lập `/phase7-2b-history` (`NODE_ENV=development`, `ENABLE_PHASE7_FIXTURE=true`) với phản hồi `GET /api/conversations` synthetic tại tầng Playwright route; chưa chạy luồng tích hợp thật qua đăng nhập `/login` -> `/app/history` nối PostgreSQL sống hoặc chạy hồi quy đầy đủ R08 `34` định danh (thuộc phạm vi tích hợp/hồi quy ở Gói 6).
   - Hai lượt lỗi hạ tầng `cli-run-04` (`0xC0000409`) và `cli-run-05` (`ownership bind failed`) vẫn là FAIL thực tế được lưu giữ; không khẳng định độ ổn định tuyệt đối dưới tải đồng thời cao.

---

## 6. Bảng Đối Chiếu SHA256 Đầy Đủ

### 6.1. Sáu Tệp Đóng Băng (Six Frozen Files) & Hồ Sơ Quản Trị Được Bảo Toàn

| Đường dẫn tệp | SHA256 | Trạng thái |
|:---|:---|:---:|
| `docs/architecture/phase-5-enterprise-authorization.md` | `3C30070815F9AC4B852C0BCD79DCA19E6B5C6EFACCB997AFBFDDE375C1495D0D` | Khớp 100% |
| `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md` | `343B5E74AFCE0F38D75791FB844CA516010EDD6FFD69DB3746ADEE506C2CDE12` | Khớp 100% |
| `docs/roadmap/phase-5-plan.md` | `C2F738720E9E6AAF1D4A1B9988BE86426813925397D1A4B4A3E1ACFE26BEDC09` | Khớp 100% |
| `drizzle/meta/_journal.json` | `7E543C7AB208ED6D528E162274FAE10150F04F186A029DFF63AC7D751E800456` | Khớp 100% |
| `drizzle/meta/0007_snapshot.json` | `DCE2C54FDB834B8036050946266A2375B0E513F0DC9DBFCE27E58BBA574BB841` | Khớp 100% |
| `src/modules/database/schema.ts` | `CF18C49401AA122677AC1BF9A735D49376868B0C55C8B4E912632E11B0A691DD` | Khớp 100% |
| `docs/CURRENT_STATE.md` | `4A0021663C3425D0AD7782CC2BE73EB9332D788B877247BF571A3FB13EB59B4C` | Bảo toàn 100% |
| `docs/EXECUTION_BACKLOG.md` | `43E7B60461F268F52221CFBAC534569D80027B9D93276A228DBDE77686FCE099` | Bảo toàn 100% |

### 6.2. Các Tệp Nền Tảng 2A & Bảo Vệ Sản Phẩm Được Giữ Nguyên Byte-for-Byte

| Đường dẫn tệp | SHA256 | Trạng thái |
|:---|:---|:---:|
| `docs/reviews/PHASE7_PACKAGE02A_CODEX_VERDICT_16.md` | `69ED469C81392814552A66BDD5148664CA26F199A5E1318969816ABBCC41E5FA` | Bảo toàn 100% |
| `docs/reviews/PHASE7_PACKAGE02A_IMPLEMENTATION_REPORT_16.md` | `620BA77AC6EBD3436678C0C9D925341CCF1C0347AABA62D5B7DA456F34C5CC61` | Bảo toàn 100% |
| `work/phase7/verify-package02a.mjs` | `371A29BA2D7943DCF1892DA6F07633F9AE921F21E245469AB881935075392E50` | Bảo toàn 100% |
| `work/phase7/lifecycle/harness-core.mjs` | `BCC8FAEF96F15F039306A8D16C32029D7E9DF2391BE346010BBEE6087308DBEC` | Bảo toàn 100% |
| `work/phase7/lifecycle/browser-worker.mjs` | `9F7656B0CED92593ECD50D871B71B4E6318B6DC933361A985D3135B762DFDD02` | Bảo toàn 100% |
| `work/phase7/lifecycle/owned-child.mjs` | `D504A65A4A05C6E5B75EAB86110407BA13AD4FDDA89734494D72326443AD41AB` | Bảo toàn 100% |
| `work/phase7/lifecycle/process-tree.mjs` | `CF6ED7258D0DD7B8212129DA066D3C567C4B8E90C4570E565F647B7FE05002E4` | Bảo toàn 100% |
| `work/phase7/lifecycle/isolation.mjs` | `FF3A115E1EBB243B7916586441887D9BF517FFC193FEFB3E5E052028503D9023` | Bảo toàn 100% |
| `work/phase7/lifecycle/isolation-telemetry.mjs` | `6628E8A95A3E518CB328707B8525078A64A2875B2D28639A807E22AEE9C2641F` | Bảo toàn 100% |
| `work/phase7/lifecycle/lifecycle-config.mjs` | `DE77A6EA73A131BE8650D1B4AE59749B5F31B17F4ECDEF42B9C5622D223DF4D5` | Bảo toàn 100% |
| `work/phase7/lifecycle/next-server-entry.mjs` | `F623F2A1BBD66AA41CD8B0362134BD70666EB0027CFD028E97117D301B00B02C` | Bảo toàn 100% |
| `work/phase7/lifecycle/anti-flash-verifier.mjs` | `C8C875BA0B3E2CF27BB7B26C63610A334FCDF74937DB0B6A3A766B8B2C35421C` | Bảo toàn 100% |
| `work/phase7/lifecycle/package02a-suite.mjs` | `5377E0E32C9AB530450A85752CE00A686B92EEAB856C3B6F9F110FDE336A014D` | Bảo toàn 100% |
| `src/app/globals.css` | `B94E15B2562654336D2841995E9C4C56CF8A4311B99BA58A1EA39DDBD98A58DC` | Bảo toàn 100% |
| `src/app/layout.tsx` | `D99419F079933EDA67CF8FECC7C64F1B67EF27EC62B999F383637F60399F9A0C` | Bảo toàn 100% |
| `src/components/theme-provider.tsx` | `9184EE5FD98F70DAC93963103E2637434722818F3AC730D588ADCDEBBB1318AA` | Bảo toàn 100% |
| `src/components/theme-script.ts` | `6AE9D6E28DE89596D12BF6603EE0BF3E09845D4E895B2081BE4D7F5746A9CBE4` | Bảo toàn 100% |
| `src/proxy.ts` | `29B2ED5625B23E6F18522D985A5E8FEE0BE3CA14A44425762AE2A85E2D0C9110` | Bảo toàn 100% |
| `src/app/api/conversations/route.ts` | `73EC5D551170B1E0160C9A1890345F17BC7C39136070FD6C6B4D169BB01F47ED` | Bảo toàn 100% |
| `src/app/api/conversations/[id]/route.ts` | `528FE587B182B9D3746FF19051389C443D27F4D687DB446BBC4982B5E9FBE845` | Bảo toàn 100% |

### 6.3. Chỉ Mục Bằng Chứng Trọng Tâm Trong `docs/reviews/evidence/phase7-package02b-impl01/`

| Đường dẫn tương đối trong `phase7-package02b-impl01/` | SHA256 | Ý nghĩa |
|:---|:---|:---|
| **`SHA256SUMS.json`** | `AEDF4E83DE6DFC73AF6177F49B12571B77E3C96267481A14BB478116BF200271` | Chỉ mục SHA256 (UTF-8 không BOM) của toàn bộ `150` tệp bằng chứng + source/frozen/preserved hashes |
| `inventory-before.json` | `564956EF7AA6F2D85A77351794623CDB7CD01051F972323F45804DA4EABA67B7` | Snapshot `3,335` mục trước khi sửa mã sản phẩm |
| `inventory-after.json` | `D86C0E47B703C3D68AE38AD21607E625D020AD277ACAF7FEAF7538D46A45B41B` | Snapshot `3,345` mục sau khi hoàn tất mã & kiểm thử |
| `integrity-audit.json` | `FDD555CBE98FDBFEE18FF2E3DEA5505AE33238FAA668308A6CA8D4B4E210909E` | Đối chiếu tự động `before` vs `after` (`3` modified, `10` added, `0` deleted, `6/6` frozen khớp) |
| `post-execution-process-audit.json` | `CD66DF6D452CDF5C8843F66CBA559E2F5A313E089FEB2A244D11AEF0F4E6BE8F` | Hậu kiểm tiến trình & cổng mạng: `leakedCount = 0`, cổng `13012` & `13002` trống |
| `package02b-src.diff` | `AEDC7114DA9AD80A9DB6FE13E698806CE1D2CCA5B1CC5EF602D146F17DD57FB8` | Diff đầy đủ của `history-workspace.tsx`, `states.tsx`, `page-header.tsx` |
| `units-run-01/results.json` | `18284D841678B8E515160D21B2AFF8A86B413497E6E4C4AE776A4E56C1264A5A` | Lượt unit đầu (`28/29`, raw FAIL do label-click trên `jsdom`) |
| `units-run-02/results.json` | `0C2853B7C7DC4FE16BC9FC9A316D2C71671BFECB2863DDC9D3982801C91AB7D2` | Lượt unit 2 (`29/29 PASS`) |
| `units-run-03/results.json` | `64C94865FF8D1DC947A86D35E54D81257F4E685D5485616AC776C22E120DB83E` | Lượt unit cuối trên mã nguồn bàn giao (`29/29 PASS`, `exit 0`) |
| `profile-units-run-02/results.json` | `70C6AE40E8E5AB711E96E92043865886364535A071EF2AEB9DC048F8ADE320EA` | Lượt unit profile/fixture cuối (`6/6 PASS`, `exit 0`) |
| `static-run-01/eslint-raw.log` | `96AA344787CC6A75D37EABB9A2058BF5E4D2D3175657134BA8A7040D865F7853` | Raw log lượt ESLint đầu (`exit 1`, `react-hooks/set-state-in-effect`) |
| `static-run-02/eslint-raw.log` / `tsc-raw.log` | `E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855` | Raw log rỗng (`0` lỗi, `exit 0`) cho ESLint và `tsc --noEmit --incremental false` cuối |
| `browser-runs/phase7-package02b-2026-11-02T09-31-49-496Z/manifest.json` | `6E11FD1BC7315E2314491AEC68268E62C3C2AA60CAA6CB03A3905F616C095A32` | Manifest raw FAIL `cli-run-01` (`0/8`) |
| `browser-runs/phase7-package02b-2026-11-02T09-35-15-178Z/package02b-manifest.json` | `20C1DF14D618A926011C0DE9B80D0163556DA8B8485C4F14FD5BB84D90A19CC4` | Manifest 2B raw FAIL `cli-run-02` (`7/8`) |
| `browser-runs/phase7-package02b-2026-11-02T09-35-58-111Z/package02b-manifest.json` | `33286C5835A1AE8348286267B3C2073E77A44B9613B15292EB26A564D8219A2B` | Manifest 2B PASS `cli-run-03` (`8/8`, trước khi sửa lint) |
| `browser-runs/phase7-package02b-2026-11-02T09-37-40-155Z/package02b-manifest.json` | `2F73E7F0685FFEC15E3B504EF6C6F1706F344E5E0777FE471A8C4CB85FAE092D` | Manifest 2B raw FAIL `cli-run-04` (worker exit `3221226505`) |
| `browser-runs/phase7-package02b-2026-11-02T09-38-07-755Z/package02b-manifest.json` | `920D335ACC71EAC79F02DB8542A849900D35F12EAB474825A193BED3EEBF8E48` | Manifest 2B raw FAIL `cli-run-05` (`ownership bind failed`) |
| **`browser-runs/phase7-package02b-2026-11-02T09-40-05-900Z/package02b-manifest.json`** | `4D0F7DE9B17BEFAF8C6A8E86564B25B9BF4923C4D7B1078C288D0F737E2E298F` | **Manifest 2B PASS trên mã nguồn cuối (`cli-run-06`)**: `8/8 PASS`, `identities.ok=true`, `gateEligible=false` |
| `browser-runs/phase7-package02b-2026-11-02T09-40-05-900Z/manifest.json` | `A5D9DC7DA0E1954F5AC655B4016C3E1FE51C5E719C3DA99A0AA516FB16E0DC28` | Base harness manifest của `cli-run-06` (`teardownSuccess=true`, `childRunClean=true`) |
| `browser-runs/phase7-package02b-2026-11-02T09-40-05-900Z/fixture-manifest.json` | `23B44134B128D6B7D9655FC1764D9D5C1571449DEA26A85071D6EFF3EDCC0B6D` | Xác nhận hash trang fixture cô lập & 3 tệp sản phẩm trong `app-root` |
| `browser-runs/phase7-package02b-2026-11-02T09-40-05-900Z/isolation.json` | `594829DAFC8F8F1D59C534B7AB9F3849BA6627527002A94C12346DEFDC454D52` | Bằng chứng cô lập môi trường, `@next/env` `loadedEnvFiles=[]` & `dbConnections=[]` |
| `browser-runs/phase7-package02b-2026-11-02T09-40-05-900Z/ownership.json` | `94F38548DA92EE78362E13D0E4C51505DFE7A7888706E3480FDEEC13E884A4DA` | Bằng chứng thu hồi toàn bộ tiến trình con owned của `cli-run-06` |
| `browser-runs/phase7-package02b-2026-11-02T09-40-05-900Z/package02b/contrast-observations.json` | `9AC82007F085F8AE57EB9652865EE31846F0220C76D7B48F3216635E53E85EDF` | `64` phép đo màu/tương phản thực tế trên desktop/mobile light/dark (`min = 4.57:1`) |

---

## 7. Kết Luận Bàn Giao

Triển khai riêng Gói 2B đã hoàn tất đúng phạm vi được cấp phép tại `PHASE7_PACKAGE02B_AUTHORIZATION_2026-11-02.md`, dừng hoàn toàn trước Gói 3–6, bảo toàn nguyên trạng nền tảng Gói 2A, sáu tệp đóng băng, hồ sơ Gate/backlog và dirty tree hiện hữu, sẵn sàng để **Codex review độc lập**.
