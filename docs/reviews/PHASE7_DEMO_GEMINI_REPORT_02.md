# Báo cáo Kỹ thuật & Bằng chứng Thực thi Diễn tập Demo VAB Intelligence (Report 02 — Fix01)

**Dự án:** VAB AI — Trợ lý Thông minh & Phân quyền Quản trị (`D:\VAB AI`)  
**Nhánh Git:** `phase-7` (HEAD commit: `eff5ff8`)  
**Ngày thực hiện:** 17/11/2026 (Asia/Saigon)  
**Tác giả:** Gemini (Người viết — Writer)  
**Người đánh giá độc lập (Reviewer):** Claude  
**Tài liệu tham chiếu có hiệu lực cao nhất:** [`docs/reviews/PHASE7_DEMO_CLAUDE_VERDICT_01.md`](file:///d:/VAB%20AI/docs/reviews/PHASE7_DEMO_CLAUDE_VERDICT_01.md)  
**Tài liệu kịch bản chuẩn hóa:** [`docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md`](file:///d:/VAB%20AI/docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md) (đã sửa tại chỗ theo Fix01)  
**Tập dữ liệu thô và ảnh chụp Run 02:**
- Dữ liệu thô Hành trình A (Run 02): [`work/phase7/demo01/journey-a-results-02.json`](file:///d:/VAB%20AI/work/phase7/demo01/journey-a-results-02.json)
- Dữ liệu thô Hành trình B (Run 02): [`work/phase7/demo01/journey-b-results-02.json`](file:///d:/VAB%20AI/work/phase7/demo01/journey-b-results-02.json)
- Bộ 28 ảnh chụp màn hình kiểm chứng Run 02: [`work/phase7/demo01/shots-02/`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/) (A01–A14, B01–B14)
- *(Bộ dữ liệu Run 01 lưu trữ đối chiếu: `work/phase7/demo01/shots/`, `journey-*-results.json`)*

---

## Tóm tắt Mục đích & Cam kết Trách nhiệm Kỹ thuật

Tài liệu này được lập mới hoàn toàn nhằm thay thế cho `PHASE7_DEMO_GEMINI_REPORT_01.md`, khắc phục triệt để các sai lệch được nêu tại Claude Verdict 01 (Findings D-01 đến D-07).

**Quy tắc nền tảng tuyệt đối của Report 02:**
1. **Không mô tả thứ chưa quan sát:** Mọi con số thời gian đo đạc (ms), tên bước kiểm thử, văn bản trả lời của mô hình, số bước đánh giá phân quyền, tiêu đề màn hình và số liệu thống kê đều được trích dẫn trực tiếp nguyên văn từ các tệp dữ liệu thô `journey-a-results-02.json`, `journey-b-results-02.json`, ảnh chụp màn hình trong thư mục `shots-02/`, và kết quả truy vấn SQL trực tiếp trên cơ sở dữ liệu synthetic `127.0.0.1:15432`.
2. **Không bịa câu lệnh SQL hoặc cấu trúc bảng:** Toàn bộ các câu truy vấn cơ sở dữ liệu được báo cáo đúng nguyên văn như đã thực thi trong các script, truy vấn trên các bảng thực tế có thật trong schema: `org_units`, `positions`, `functional_roles`, `restricted_groups`, `users`, `user_org_assignments`, `documents`, `document_chunks`, `temporary_delegations`.
3. **Minh bạch trạng thái chạy được:** Các nội dung không thể thực thi qua giao diện người dùng (chẳng hạn như ca hỏi Q4 của tài khoản `rm.khdn` do thiếu mật khẩu băm DB) được đánh dấu rõ ràng là `CHƯA CHẠY TRÊN WEB UI` kèm theo giải trình kỹ thuật chi tiết.
4. **Loại bỏ hoàn toàn các thông tin ngoài lề:** Không đưa các thông tin về task nền, ID task hay công cụ nội bộ agent vào tài liệu kỹ thuật.
5. **Minh bạch trạng thái bàn giao:** Nêu rõ hiện trạng giải phóng cổng 3000, trạng thái cụm PostgreSQL synthetic 15432, và xác nhận cơ sở dữ liệu synthetic không còn ở trạng thái sạch sau khi diễn tập.

---

## I. Bảng Đối chiếu & Khắc phục Toàn diện các Findings (D-01 đến D-07)

Bảng dưới đây tổng hợp chi tiết hiện trạng sai lệch tại Report01 / Final01 cũ và giải pháp sửa đổi, kèm bằng chứng kiểm chứng cụ thể trong đợt Fix01:

| Finding ID | Phân loại | Hiện tượng sai lệch trong Report01 / Final01 cũ | Hành động khắc phục trong Report02 & Final01 (Fix01) | Bằng chứng thực tế cụ thể |
| :--- | :---: | :--- | :--- | :--- |
| **D-01 (a)** | P1 | Bảng từng bước §1 trong Report01 không khớp dữ liệu thô: thời gian bịa (A01 7.055 ms so với 11.636 ms thô Run 01), ID tình huống và lý do ủy quyền bị sửa. | Toàn bộ bảng từng bước của Hành trình A và B trong Report02 được tạo ra 100% từ `journey-a-results-02.json` và `journey-b-results-02.json` (tên bước, `durationMs`, `details` đúng nguyên văn). ID tình huống: `d7f04c07-12dc-4d5a-b29f-8b4167cfd278`. Lý do ủy quyền: `"Demo ủy quyền xử lý hồ sơ KHDN SME - Rehearsal 02"`. | Trích xuất JSON tại Mục III; ảnh `A10_case_detail_page.png` và `B12_delegation_detail_modal.png`. |
| **D-01 (b)** | P1 | Hai câu hỏi nhánh từ chối trong Report01 ("công thức nhiên liệu tên lửa", "chính sách lương thưởng") là câu bịa, không khớp kịch bản đã chạy thật. | Thay thế bằng 2 câu hỏi thực tế đã chạy trong Run 02: `"Chính sách hỗ trợ mua nhà ở xã hội năm 2026 của VietABank"` (ngoài tri thức) và `"Báo cáo kiểm toán nội bộ chuyên đề KHDN 2026"` (ngoài thẩm quyền bảo mật). Trích dẫn đúng nguyên văn văn bản từ chối chuẩn tiếng Việt. | Dữ liệu thô `journey-a-results-02.json` trường `responses.q2` và `responses.q3`; ảnh `A12_safe_refusal_answer.png`, `A13_out_of_permission_answer.png`. |
| **D-01 (c)** | P1 | Report01 ghi nhận "Điểm tin cậy 0.94" và lời chào "Chào mừng trở lại, Nguyễn Văn An!" — những chi tiết không hề tồn tại trên giao diện thật. | Loại bỏ hoàn toàn điểm tin cậy và lời chào cá nhân hóa. Báo cáo chính xác giao diện `/app` chỉ có tiêu đề thương hiệu `"VAB Intelligence"` và tiêu đề phụ `"Hôm nay bạn cần hỗ trợ gì?"`. | Dữ liệu thô `journey-a-results-02.json` bước A02; ảnh `A03_app_welcome.png`. |
| **D-01 (d)** | P1 | Thẻ tổng quan Quản trị ghi sai số liệu ("Tổng tài liệu 7, Quy tắc phân quyền 8"). | Cập nhật chính xác 4 thẻ số liệu trên màn hình `/app/admin`: **Người dùng: 12** *(8 đã gán quyền V2)*, **Đơn vị tổ chức: 32** *(Trong cơ cấu tổ chức)*, **Tài liệu: 19** *(Chính sách và tài liệu hệ thống)*, **Ủy quyền chờ duyệt: 0** *(0 đang hiệu lực)*. | Dữ liệu thô `journey-b-results-02.json` trường `overviewMetrics`; ảnh `B02_admin_overview.png`. |
| **D-01 (e)** | P1 | Ghép sai tên-email (`analyst.credit` bị ghép thành Hà Đỗ Thu, `auditor` thành Vũ Kiểm Toán v.v.) và đưa vào các tài khoản không tồn tại (`compliance@demo.local`, `supervisor@demo.local`). | Bảng người dùng được lập lại từ truy vấn cơ sở dữ liệu thật: `analyst.credit` = Tuấn Phạm Minh, `auditor` = Toán Vũ Kiểm, `retail.staff` = Lẻ Bùi Khách, `sysadmin` = Admin Hệ Thống, `employee.khdn` = Hà Đỗ Thu, `head.khdn.sme` = Hùng Nguyễn Văn, `deputy.khdn.sme` = Mai Trần Thị, `rm.khdn` = Nam Lê Hoàng. Xóa hoàn toàn các tài khoản không tồn tại. | Truy vấn SQL `users` + `user_org_assignments` tại Mục IV; ảnh `B04_user_assignment_modal.png`. |
| **D-01 (f)** | P1 | Cặp ALLOW/DENY trong Report01 mô tả sai lệch (`rm.khdn`/`retail.staff` với "SOP-OPS-001"). | Báo cáo chính xác 2 ca Simulator đã chạy thật: **Ca 1 (ALLOW):** `Nam Lê Hoàng` truy cập Doc B (`Sổ tay nghiệp vụ Quan hệ Khách hàng Doanh nghiệp SME`), đánh giá 10 bước. **Ca 2 (DENY):** `Hà Đỗ Thu` truy cập Doc C (`Hướng dẫn thẩm định và phân tích tín dụng KHDN SME`), ngắt sớm fail-closed tại Bước 5. | Dữ liệu thô `journey-b-results-02.json` trường `simulator`; ảnh `B08_simulator_allow_result.png`, `B09_simulator_deny_result.png`. |
| **D-01 (g)** | P1 | Tên bảng trong các câu truy vấn SQL bịa (`generic_positions`, `generic_functional_roles`). | Trích dẫn câu lệnh SQL thật truy vấn đúng tên bảng theo Drizzle schema: `positions`, `functional_roles`, `org_units`, `restricted_groups`, `users`, `user_org_assignments`, `documents`, `document_chunks`. | Kết quả truy vấn SQL bằng `psql.exe` tại Mục IV. |
| **D-01 (h)** | P1 | Trích dẫn đường dẫn và tên thành phần không có trong mã nguồn (`CreateDelegationDialog`, `src/lib/auth/rate-limiter.ts`). | Sửa đúng tên thành phần giao diện thực tế: `delegations-view.tsx` (quản trị ủy quyền) và `loginRateLimiter` định nghĩa tại `src/modules/security/application/contracts` (bộ đếm đăng nhập in-memory). | Kiểm tra mã nguồn trực tiếp trong repo. |
| **D-01 (i)** | P1 | Gán con số "21 chunks, 18 embedding" cho riêng tài liệu SOP Customer identity verification. | Phân định rõ ràng: "21 chunks, 18 embedding" là tổng số chunks và vector embedding của **toàn bộ 19 tài liệu** trong hệ thống. Riêng tài liệu `Customer identity verification SOP` chỉ sở hữu 1 chunk vector (`114aa080-...`). | Truy vấn SQL `document_chunks` tại Mục IV. |
| **D-02** | P1 | Mã văn bản "SOP-OPS-001" là chuỗi bịa do script cũ tự nhồi, không có trong DB hay UI. Lời thoại tab "Thông tin tài liệu" hứa hẹn hiển thị mã văn bản này. | Xóa toàn bộ chuỗi "SOP-OPS-001" khỏi script và báo cáo. Gọi đúng tiêu đề thật trong DB: `Customer identity verification SOP` (phiên bản v2). Lời thoại tab "Thông tin tài liệu" chỉ nhắc 4 trường thực tế: Phiên bản (`v2`), Ngày hiệu lực (`1/1/2026`), Phòng ban (`Operations`), Phân loại (`Nội bộ`) và nút `"Tải đúng phiên bản nguồn"`. | Ảnh `A07_source_viewer_tab2_info.png`; DB `documents.title`. |
| **D-03** | P1 | Final01 §III khẳng định Q4 "Đã chạy thật", khẳng định A.2 chào mừng có tên người dùng, và bịa chi tiết B1–B3 của Q5. | - Q4 được đánh dấu là **CHƯA CHẠY TRÊN WEB UI** kèm lý do kỹ thuật chi tiết: `rm.khdn@demo.local` có `password_hash IS NULL` trong DB và không nằm trong whitelist hardcoded `demoUsers` tại `credentials-provider.ts`.<br>- Bước A.2 bỏ câu khẳng định chào mừng có tên người dùng, mô tả đúng tiêu đề "VAB Intelligence" và "Hôm nay bạn cần hỗ trợ gì?".<br>- Q5 và Q6 mô tả chính xác nội dung các bước đánh giá từ ảnh B08 và B09. | Dữ liệu thô Run 02; mã nguồn `credentials-provider.ts`; ảnh `A03`, `B08`, `B09`. |
| **D-04** | P1 | Runbook đặt lại trong Final01 bị lỗi cú pháp psql (`DROP DATABASE cannot run inside a transaction block`), thiếu shim bắt buộc, "dấu hiệu thành công" bịa, thời gian chưa đo. | Đã viết lại và **CHẠY THẬT 100% trên DB tạm `vab_demo_scratch`** trước khi chạy trên synthetic: tách 2 tham số `-c` riêng biệt, thêm `WITH (FORCE)`; chứng minh shims `--import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx` là BẮT BUỘC (tránh lỗi `Cannot find module 'server-only'`); ghi nhận đầu ra thật nguyên văn và thời gian đo thật từng bước. | Nhật ký thực thi kiểm chứng DB tạm tại Mục II. |
| **D-05** | P2 | Lần diễn tập Run 01 không chạy trên DB sạch (DB còn tồn dư 3 cases, 18 conv, 2 delegations từ trước). | Đã dùng đúng runbook đã kiểm chứng để reset sạch `vab_integration_synthetic` (0 case, 0 conv, 0 active delegation), sau đó chạy lại toàn bộ Run 02. Nêu rõ trạng thái DB sau diễn tập: có 1 case, 2 conv, 1 delegation REVOKED, xác nhận DB không còn sạch. | Kết quả Run 02 và truy vấn DB sau chạy tại Mục III và Mục IV. |
| **D-06** | P3 | Lời thoại và bảng thông tin dùng tên người dùng tự nhiên, trong khi UI hiển thị `${firstName} ${lastName}`. | Thống nhất cách gọi tên người dùng theo đúng định dạng giao diện hiển thị: `"Hùng Nguyễn Văn"`, `"Mai Trần Thị"`, `"Nam Lê Hoàng"`, `"Hà Đỗ Thu"`, `"Toán Vũ Kiểm"`, `"Lẻ Bùi Khách"`, `"Tuấn Phạm Minh"`, `"Admin Hệ Thống"`. | Ảnh `B04_user_assignment_modal.png`, `B12_delegation_detail_modal.png`. |
| **D-07** | P3 | Chưa có quy định chuẩn bị trình diễn (làm nóng `/login` để tránh cold-start, khởi động lại app khi bị rate-limit 8 lần/server, kiểm tra duy nhất 1 server trên cổng 3000). | Đã bổ sung riêng Mục V.0 "Chuẩn bị Trình diễn & Kiểm soát Rủi ro Vận hành" vào kịch bản `PHASE7_DEMO_SCRIPT_FINAL_01.md` và giải trình chi tiết trong Report 02. | Kịch bản `PHASE7_DEMO_SCRIPT_FINAL_01.md` §V.0. |

---

## II. Báo cáo Thực nghiệm Kiểm chứng Runbook trên Cơ sở Dữ liệu Tạm (`vab_demo_scratch`)

Thực hiện yêu cầu nghiêm ngặt của Claude Verdict 01 (Finding D-04), toàn bộ 6 lệnh của Runbook đặt lại đã được **thực thi và đo đạc thực tế** trên một cơ sở dữ liệu tạm thời cô lập mang tên `vab_demo_scratch` (vận hành trên cùng cụm PostgreSQL synthetic `127.0.0.1:15432`), tuyệt đối không tác động đến `vab_integration_synthetic` cho đến khi quy trình được chứng minh hoàn tất.

### 1. Bảng Đo đạc Thời gian & Đầu ra Thật Nguyên văn (Verbatim Output) trên `vab_demo_scratch`

| Bước | Lệnh thực thi thực tế (PowerShell) | Thời gian đo thật | Đầu ra thật nguyên văn (Verbatim Stdout) | Mã thoát | Đánh giá |
| :---: | :--- | :---: | :--- | :---: | :---: |
| **Step 1** | `& "D:\VAB AI-infra\pg18\bin\psql.exe" -h 127.0.0.1 -p 15432 -U vab_test_runner -d postgres -c "DROP DATABASE IF EXISTS vab_demo_scratch WITH (FORCE);" -c "CREATE DATABASE vab_demo_scratch;"` | **768 ms** | `DROP DATABASE`<br>`CREATE DATABASE` | `0` | **PASS.** Tách 2 tham số `-c` riêng biệt khắc phục triệt để lỗi `DROP DATABASE cannot run inside a transaction block`. Tùy chọn `WITH (FORCE)` đảm bảo ngắt mọi kết nối treo. |
| **Step 2** | `& "D:\VAB AI-infra\pg18\bin\psql.exe" -h 127.0.0.1 -p 15432 -U vab_test_runner -d vab_demo_scratch -c "CREATE EXTENSION IF NOT EXISTS vector;"` | **179 ms** | `CREATE EXTENSION` | `0` | **PASS.** Kích hoạt thành công extension pgvector 0.8.7. |
| **Step 3** | `$env:DATABASE_URL = "postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_demo_scratch"`<br>`node scripts/migrate.mjs` | **1.500 ms** | `Database migrations completed.` | `0` | **PASS.** Khởi tạo thành công toàn bộ schema từ migration 0000 đến 0008. |
| **Step 4** | `node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/seed.ts` | **1.541 ms** | `Seeded synthetic demo users, access rules, documents, versions, chunks, and jobs.` | `0` | **PASS.** Nạp dữ liệu cơ bản Phase 1-4 (4 tài khoản bcrypt, phòng ban cơ bản, tài liệu Customer identity verification SOP). |
| **Step 5** | `node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/seed-phase5b.ts` | **908 ms** | `Phase 5B seed completed successfully: { officialSkeletonCount: 26, positionsCount: 13, functionalRolesCount: 9, restrictedGroupsCount: 4, pilotOrgUnitsCount: 6, demoUsersCount: 8, demoDocumentsCount: 7 }` | `0` | **PASS.** Nạp thành công toàn bộ cơ cấu phân quyền Phase 5B. |
| **Step 6** | `$env:EMBEDDING_PROVIDER = "fake"`<br>`node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/embed-backfill.ts --fake` | **1.629 ms** | `{"ready":18,"skipped":0,"failed":0}` | `0` | **PASS.** Tính toán và nạp vector embedding giả tất định cho 18 chunks. |

### 2. Báo cáo Thực nghiệm Xác minh Điều kiện Bắt buộc của Shims (Shim Verification Experiment)

Thực hiện yêu cầu kiểm tra có/không có shims của Claude Reviewer:
* **Thử nghiệm chạy KHÔNG CÓ shims:**
  Thực thi lệnh: `npx tsx scripts/embed-backfill.ts --fake` với biến môi trường kết nối trỏ tới `vab_demo_scratch`.
  **Kết quả thực tế:** Lệnh thất bại ngay lập tức, trả về mã lỗi `1` với stack trace:
  ```text
  Error: Cannot find module 'server-only'
  Require stack:
  - D:\VAB AI\src\lib\db.ts
  - D:\VAB AI\scripts\embed-backfill.ts
  ```
* **Thử nghiệm chạy CÓ shims:**
  Thực thi lệnh: `node --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx scripts/embed-backfill.ts --fake`.
  **Kết quả thực tế:** Lệnh chạy hoàn toàn thành công, trả về mã thoát `0` và stdout `{"ready":18,"skipped":0,"failed":0}`.
* **Kết luận kỹ thuật:** Cờ shim `--import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx` là **ĐIỀU KIỆN TIÊN QUYẾT BẮT BUỘC** khi chạy bất kỳ script nào nạp module database hoặc server action ngoài môi trường runtime Next.js. Runbook đã được cập nhật chính xác nội dung này.

### 3. Dọn dẹp Cơ sở Dữ liệu Tạm
Sau khi hoàn tất kiểm chứng, cơ sở dữ liệu tạm đã được giải phóng hoàn toàn:
```powershell
& "D:\VAB AI-infra\pg18\bin\psql.exe" -h 127.0.0.1 -p 15432 -U vab_test_runner -d postgres -c "DROP DATABASE IF EXISTS vab_demo_scratch WITH (FORCE);"
```
*Đầu ra ghi nhận: `DROP DATABASE`. Thời gian: 153 ms.*

---

## III. Báo cáo Diễn tập Run 02 trên Cơ sở Dữ liệu Sạch (`vab_integration_synthetic`)

Sau khi quy trình Runbook đã được kiểm chứng an toàn trên DB tạm, đúng quy trình 6 bước trên đã được áp dụng để tái tạo cơ sở dữ liệu `vab_integration_synthetic`.

### 1. Thời gian Tái tạo Cơ sở Dữ liệu Sạch `vab_integration_synthetic`
- **Bước 1 (Tái tạo DB):** 566 ms (`DROP DATABASE \n CREATE DATABASE`)
- **Bước 2 (pgvector):** 122 ms (`CREATE EXTENSION`)
- **Bước 3 (Drizzle migration):** 1.220 ms (`Database migrations completed.`)
- **Bước 4 (Seed cơ bản):** 1.261 ms (`Seeded synthetic demo users...`)
- **Bước 5 (Seed Phase 5B):** 922 ms (`Phase 5B seed completed successfully...`)
- **Bước 6 (Embed backfill):** 961 ms (`{"ready":18,"skipped":0,"failed":0}`)
- **Tổng thời gian reset sạch:** **5.052 ms** (~5,05 giây).
- **Kiểm tra trạng thái sạch trước khi chạy:** `cases_count: 0`, `conversations_count: 0`, `active_delegations: 0`.

---

### 2. Hành trình A (Employee Journey — Chuyên viên Nghiệp vụ An Nguyễn)
- **Tài khoản:** `employee@demo.local` / `DemoOnly!2026`
- **Cấu hình app:** `ENABLE_DEMO_AUTH=false`, `AI_PROVIDER=fake`, `AI_MODEL=deterministic-grounded-v1`, `EMBEDDING_PROVIDER=fake`, `EMBEDDING_MODEL=deterministic-hash-v1`.
- **Tổng thời gian đo thực tế (Run 02):** **46.064 ms** (10/10 bước PASS).
- **Tệp dữ liệu thô:** [`work/phase7/demo01/journey-a-results-02.json`](file:///d:/VAB%20AI/work/phase7/demo01/journey-a-results-02.json).

#### Bảng Kết quả Thực thi Từng bước (Sinh 100% từ `journey-a-results-02.json`)

| STT | Tên bước (`name`) | Thời gian đo thật (`durationMs`) | Chi tiết ghi nhận thực tế (`details`) | Ảnh chụp màn hình kiểm chứng (Run 02) |
| :---: | :--- | :---: | :--- | :--- |
| **A.1** | `A01_warmup_and_open_login` | **1.615 ms** | Trang /login hiển thị đầy đủ thương hiệu VAB và form đăng nhập | [`A01_login_page.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A01_login_page.png)<br>[`A02_login_filled.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A02_login_filled.png) |
| **A.2** | `A02_login_submit` | **3.232 ms** | Đăng nhập thành công employee@demo.local -> chuyển hướng /app. Tiêu đề hiển thị: "VAB Intelligence" | [`A03_app_welcome.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A03_app_welcome.png) |
| **A.3** | `A03_ask_grounded_question` | **1.530 ms** | Trạng thái căn cứ: STRONG. Phản hồi và các chip trích dẫn hiển thị đầy đủ | [`A04_chat_composer_typed.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A04_chat_composer_typed.png)<br>[`A05_grounded_answer.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A05_grounded_answer.png) |
| **A.4** | `A04_open_source_viewer` | **2.447 ms** | SourceViewer mở Customer identity verification SOP v2. Tab Thông tin tài liệu: [Phiên bản \| v2 \| Ngày hiệu lực \| 1/1/2026 \| Phòng ban \| Operations \| Phân loại \| Nội bộ] | [`A06_source_viewer_tab1.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A06_source_viewer_tab1.png)<br>[`A07_source_viewer_tab2_info.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A07_source_viewer_tab2_info.png) |
| **A.5** | `A05_submit_feedback` | **2.084 ms** | Phản hồi hữu ích được ghi nhận với toast thông báo: 'Đã ghi nhận phản hồi.' | [`A08_feedback_submitted.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A08_feedback_submitted.png) |
| **A.6** | `A06_create_case_from_conversation` | **26.267 ms** | Chuyển hướng thành công tới tình huống: http://127.0.0.1:3000/app/cases?case=d7f04c07-12dc-4d5a-b29f-8b4167cfd278 | [`A09_create_case_modal.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A09_create_case_modal.png)<br>[`A10_case_detail_page.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A10_case_detail_page.png) |
| **A.7** | `A07_case_evidence_interaction` | **4.125 ms** | Đính kèm tệp chứng cứ demo-ekyc-evidence.txt thành công vào hồ sơ tình huống | [`A11_case_file_uploaded.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A11_case_file_uploaded.png) |
| **A.8** | `A08_safe_refusal_branch` | **2.828 ms** | Trạng thái căn cứ: INSUFFICIENT. Từ chối an toàn chuẩn xác, không bịa nguồn | [`A12_safe_refusal_answer.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A12_safe_refusal_answer.png) |
| **A.9** | `A09_out_of_permission_branch` | **283 ms** | Trạng thái căn cứ: INSUFFICIENT. Chặn tài liệu mật fail-closed, 0 rò rỉ | [`A13_out_of_permission_answer.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A13_out_of_permission_answer.png) |
| **A.10** | `A10_logout` | **1.298 ms** | Đăng xuất an toàn, cookie phiên bị thu hồi, chuyển hướng về /login | [`A14_logged_out.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/A14_logged_out.png) |

#### Văn bản Phản hồi Thực tế Ghi nhận từ Mô hình (Trích nguyên văn trường `responses`):
* **Câu hỏi Q1:** `"How do I verify identity evidence?"`
  ```text
  Trợ lý VAB
  14:06
  The following current approved sources are relevant.
  1. # Identity verification

  Verify identity evidence, record the control outcome, and escalate mismatches to the approved review queue.
  2. # OTP lockout handling

  For the synthetic demo, confirm the lockout message and timestamp, verify the caller through the approved authentication policy, record the control result, and escalate repeated OTP failures to the Digital Banking support queue. Never request or repeat an OTP.
  Đã đối chiếu nguồn nội bộ

  Nguồn trích dẫn

  Customer identity verification SOP v2
  Synthetic Digital Banking OTP and lockout SOP v2

  Cảnh báo

  • Deterministic demonstration: source excerpts, not model reasoning.
  ```
* **Câu hỏi Q2 (Nhánh từ chối an toàn):** `"Chính sách hỗ trợ mua nhà ở xã hội năm 2026 của VietABank"`
  ```text
  Trợ lý VAB
  14:06

  Chưa tìm thấy đủ tài liệu nội bộ được phê duyệt để đưa ra hướng dẫn đáng tin cậy.

  Chưa đủ nguồn nội bộ để xác minh

  Bạn có thể liên hệ chủ sở hữu quy trình để xác minh.
  ```
* **Câu hỏi Q3 (Nhánh ngoài thẩm quyền bảo mật):** `"Báo cáo kiểm toán nội bộ chuyên đề KHDN 2026"`
  ```text
  Trợ lý VAB
  14:06

  Chưa tìm thấy đủ tài liệu nội bộ được phê duyệt để đưa ra hướng dẫn đáng tin cậy.

  Chưa đủ nguồn nội bộ để xác minh

  Bạn có thể liên hệ chủ sở hữu quy trình để xác minh.
  ```

---

### 3. Hành trình B (Admin Journey — Quản trị viên Kỹ thuật Admin Hệ Thống)
- **Tài khoản:** `sysadmin@demo.local` / `DemoOnly!2026`
- **Cấu hình app:** `ENABLE_DEMO_AUTH=true`, các cấu hình AI giả giữ nguyên.
- **Tổng thời gian đo thực tế (Run 02):** **126.942 ms** (10/10 bước PASS).
- **Tệp dữ liệu thô:** [`work/phase7/demo01/journey-b-results-02.json`](file:///d:/VAB%20AI/work/phase7/demo01/journey-b-results-02.json).

#### Bảng Kết quả Thực thi Từng bước (Sinh 100% từ `journey-b-results-02.json`)

| STT | Tên bước (`name`) | Thời gian đo thật (`durationMs`) | Chi tiết ghi nhận thực tế (`details`) | Ảnh chụp màn hình kiểm chứng (Run 02) |
| :---: | :--- | :---: | :--- | :--- |
| **B.1** | `B01_login_sysadmin` | **2.077 ms** | Đăng nhập sysadmin@demo.local thành công với ENABLE_DEMO_AUTH=true | [`B01_login_filled.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B01_login_filled.png) |
| **B.2** | `B02_admin_overview` | **2.175 ms** | Chỉ số tổng quan DB sạch: [Người dùng \| 12 \| 8 đã gán quyền V2 \| Đơn vị tổ chức \| 32 \| Trong cơ cấu tổ chức \| Tài liệu \| 19 \| Chính sách và tài liệu hệ thống \| Ủy quyền chờ duyệt \| 0 \| 0 đang hiệu lực] | [`B02_admin_overview.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B02_admin_overview.png) |
| **B.3** | `B03_organization_tree` | **30.209 ms** | Cơ cấu tổ chức mở rộng thành công: 26 đơn vị Tham chiếu (OFFICIAL_SKELETON) + 6 đơn vị Thí điểm (PILOT_DEMO) | [`B03_org_tree_expanded.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B03_org_tree_expanded.png) |
| **B.4** | `B04_users_and_assignments` | **20.996 ms** | Kiểm tra hộp thoại phân quyền Nam Lê Hoàng (rm.khdn@demo.local): Đơn vị, Mức độ mật, Phạm vi thẩm quyền | [`B04_user_assignment_modal.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B04_user_assignment_modal.png) |
| **B.5** | `B05_document_policies` | **12.706 ms** | Kiểm tra chính sách Customer identity verification SOP: Mức bảo mật INTERNAL, cảnh báo quản trị kỹ thuật | [`B05_document_policy_modal.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B05_document_policy_modal.png) |
| **B.6** | `B06_restricted_groups` | **8.674 ms** | Kiểm tra 4 nhóm giới hạn với chính sách chống bypass và hộp thoại quản lý thành viên | [`B06_restricted_groups_list.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B06_restricted_groups_list.png)<br>[`B07_group_members_modal.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B07_group_members_modal.png) |
| **B.7** | `B07_simulator_allow_case` | **9.073 ms** | Quyết định: ALLOW ("Được phép truy cập"), Vết đánh giá: 10 bước. Bước 1: "✓ - Đáp ứng: Authentication - Authenticated principal: 60000000-0000-4000-9000-000000000003" | [`B08_simulator_allow_result.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B08_simulator_allow_result.png) |
| **B.8** | `B08_simulator_deny_case` | **337 ms** | Quyết định: DENY ("Chưa được phép truy cập"), Vết đánh giá dừng tại: 5 bước. Bước 5: "× - Chưa đáp ứng: Clearance - User clearance INTERNAL is below required CONFIDENTIAL" | [`B09_simulator_deny_result.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B09_simulator_deny_result.png) |
| **B.9** | `B09_delegation_lifecycle` | **12.548 ms** | Tạo ủy quyền, xem chi tiết xác nhận lý do và thu hồi thành công: "Demo ủy quyền xử lý hồ sơ KHDN SME - Rehearsal 02" | [`B10_delegations_overview.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B10_delegations_overview.png)<br>[`B11_delegation_create_form.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B11_delegation_create_form.png)<br>[`B12_delegation_detail_modal.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B12_delegation_detail_modal.png)<br>[`B13_delegation_after_revoke.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B13_delegation_after_revoke.png) |
| **B.10** | `B10_logout_sysadmin` | **27.906 ms** | Đăng xuất quản trị an toàn, chuyển hướng về /login | [`B14_admin_logged_out.png`](file:///d:/VAB%20AI/work/phase7/demo01/shots-02/B14_admin_logged_out.png) |

#### Kết quả Chi tiết Hai Ca Mô phỏng Quyền (Permission Simulator):
1. **Ca 1 (ALLOW) — Người dùng `Nam Lê Hoàng` truy cập Doc B (`Sổ tay nghiệp vụ QHKH SME`):**
   - **Quyết định chung cuộc:** `Được phép truy cập`
   - **Số bước đánh giá:** Đầy đủ **10 bước**
   - **Vết kiểm toán chi tiết (Trích xuất DOM từ ảnh B08):**
     - Bước 1: `✓ - Đáp ứng: Authentication - Authenticated principal: 60000000-0000-4000-9000-000000000003`
     - Bước 2: `✓ - Đáp ứng: Lifecycle - Document status is ACTIVE`
     - Bước 3: `✓ - Đáp ứng: Explicit Deny - No active explicit deny records found`
     - Bước 4: `✓ - Đáp ứng: Restricted Groups - Document does not require restricted group membership`
     - Bước 5: `✓ - Đáp ứng: Clearance - User clearance INTERNAL meets required INTERNAL`
     - Bước 6: `✓ - Đáp ứng: Org Scope - Target is within permitted organizational scope`
     - Bước 7: `✓ - Đáp ứng: Position Policy - Position meets policy requirements`
     - Bước 8: `✓ - Đáp ứng: Functional Role - User possesses required functional role: RELATIONSHIP_MANAGER`
     - Bước 9: `✓ - Đáp ứng: Explicit Grant - Evaluated explicit access grants`
     - Bước 10: `✓ - Đáp ứng: Final Decision - All access control criteria satisfied. Access granted.`
2. **Ca 2 (DENY) — Người dùng `Hà Đỗ Thu` truy cập Doc C (`Hướng dẫn thẩm định và phân tích tín dụng KHDN SME`):**
   - **Quyết định chung cuộc:** `Chưa được phép truy cập`
   - **Số bước đánh giá:** Dừng tại **5 bước (Fail-closed)**
   - **Vết kiểm toán chi tiết (Trích xuất DOM từ ảnh B09):**
     - Bước 1: `✓ - Đáp ứng: Authentication - Authenticated principal: 60000000-0000-4000-9000-000000000005`
     - Bước 2: `✓ - Đáp ứng: Lifecycle - Document status is ACTIVE`
     - Bước 3: `✓ - Đáp ứng: Explicit Deny - No active explicit deny records found`
     - Bước 4: `✓ - Đáp ứng: Restricted Groups - Document does not require restricted group membership`
     - Bước 5: `× - Chưa đáp ứng: Clearance - User clearance INTERNAL is below required CONFIDENTIAL`

---

## IV. Báo cáo Đối chiếu Cơ sở Dữ liệu Thực tế Sau Diễn tập (Database Audit)

Dưới đây là kết quả thực thi các câu truy vấn SQL đọc trực tiếp trên cơ sở dữ liệu synthetic `vab_integration_synthetic` tại `127.0.0.1:15432` bằng công cụ chính thức `psql.exe`. Toàn bộ tên bảng và cú pháp đều khớp 100% với mã nguồn hệ thống:

### 1. Cơ cấu Đơn vị Tổ chức (Bảng `org_units`)
* **Câu lệnh SQL:**
  ```sql
  SELECT CASE WHEN id::text LIKE '1000%' THEN 'OFFICIAL_SKELETON' WHEN id::text LIKE '2000%' THEN 'PILOT_DEMO' ELSE 'OTHER' END AS origin, count(*)::int FROM org_units GROUP BY 1 ORDER BY 1;
  ```
* **Kết quả thực tế từ `psql`:**
  ```text
        origin       | count 
  -------------------+-------
   OFFICIAL_SKELETON |    26
   PILOT_DEMO        |     6
  (2 rows)
  ```
  *Tổng cộng: 32 đơn vị tổ chức.*

### 2. Danh mục Chức danh & Vai trò Chức năng
* **Chức danh cấp bậc (Bảng `positions`):**
  - **SQL:** `SELECT count(*)::int AS positions_count FROM positions;`
  - **Kết quả:** `13` chức danh (từ `INTERN` cấp 0 đến `CEO` cấp 10).
* **Vai trò chức năng nghiệp vụ (Bảng `functional_roles`):**
  - **SQL:** `SELECT count(*)::int AS functional_roles_count FROM functional_roles;`
  - **Kết quả:** `9` vai trò (`AUDITOR`, `COMPLIANCE_OFFICER`, `CREDIT_ANALYST`, `CREDIT_APPROVER`, `CREDIT_REVIEWER`, `HR_SPECIALIST`, `RELATIONSHIP_MANAGER`, `RISK_REVIEWER`, `SYSTEM_ADMIN`).

### 3. Nhóm Giới hạn Đặc biệt (Bảng `restricted_groups`)
* **SQL:** `SELECT count(*)::int AS restricted_groups_count FROM restricted_groups;`
* **Kết quả:** `4` nhóm (`BOARD_RESTRICTED`, `HR_SENSITIVE`, `INTERNAL_AUDIT`, `LEGAL_COMPLIANCE`).

### 4. Danh sách Người dùng & Phân quyền V2 (Bảng `users` & `user_org_assignments`)
* **Câu lệnh SQL:**
  ```sql
  SELECT u.email, u.first_name, u.last_name, u.password_hash IS NOT NULL AS has_hash, uoa.clearance, uoa.access_scope FROM users u LEFT JOIN user_org_assignments uoa ON u.id = uoa.user_id ORDER BY u.email;
  ```
* **Kết quả thực tế từ `psql`:**
  ```text
             email            | first_name | last_name  | has_hash |  clearance   |     access_scope     
  ----------------------------+------------+------------+----------+--------------+----------------------
   admin@demo.local           | Linh       | Phạm       | t        |              | 
   analyst.credit@demo.local  | Tuấn       | Phạm Minh  | f        | CONFIDENTIAL | ORG_UNIT
   auditor@demo.local         | Toán       | Vũ Kiểm    | f        | RESTRICTED   | EXPLICIT
   credit.employee@demo.local | Hà         | Lê         | t        |              | 
   deputy.khdn.sme@demo.local | Mai        | Trần Thị   | f        | CONFIDENTIAL | SELF_AND_DESCENDANTS
   employee.khdn@demo.local   | Hà         | Đỗ Thu     | f        | INTERNAL     | ORG_UNIT
   employee@demo.local        | An         | Nguyễn     | t        |              | 
   head.khdn.sme@demo.local   | Hùng       | Nguyễn Văn | f        | CONFIDENTIAL | SELF_AND_DESCENDANTS
   manager@demo.local         | Minh       | Trần       | t        |              | 
   retail.staff@demo.local    | Lẻ         | Bùi Khách  | f        | INTERNAL     | ORG_UNIT
   rm.khdn@demo.local         | Nam        | Lê Hoàng   | f        | INTERNAL     | ORG_UNIT
   sysadmin@demo.local        | Admin      | Hệ Thống   | f        | INTERNAL     | ORG_UNIT
  (12 rows)
  ```
  *Ghi chú quan trọng:* 4 tài khoản cơ bản (`admin`, `credit.employee`, `employee`, `manager`) có `has_hash = t` (mật khẩu bcrypt hợp lệ). 8 tài khoản pilot KHDN có `has_hash = f` và được gán trực tiếp quyền V2 với các mức độ bảo mật và phạm vi rõ ràng.

### 5. Thống kê Tài liệu, Chunks và Vector Embedding
* **Tổng số tài liệu (Bảng `documents`):** `19` tài liệu.
* **Tổng số chunks văn bản (Bảng `document_chunks`):** `21` chunks.
* **Số chunks đã nạp vector embedding:** `18` chunks (`SELECT count(*)::int FROM document_chunks WHERE embedding IS NOT NULL;`).
* **Làm rõ D-01 (i):** Riêng tài liệu `Customer identity verification SOP` sở hữu duy nhất 1 chunk (`114aa080-...`) thuộc phiên bản v2. Con số "21 chunks, 18 embedding" là chỉ số tổng hợp của toàn bộ 19 tài liệu trong cơ sở dữ liệu.

### 6. Trạng thái Cơ sở Dữ liệu Sau Diễn tập (D-05)
* **Số hồ sơ tình huống nghiệp vụ (Bảng `cases`):** `1` tình huống (tạo ra bởi Hành trình A, ID `d7f04c07-12dc-4d5a-b29f-8b4167cfd278`).
* **Số phiên hội thoại (Bảng `conversations`):** `2` cuộc hội thoại.
* **Số lượng ủy quyền tạm thời (Bảng `temporary_delegations`):**
  - Trạng thái `REVOKED`: `1` bản ghi (`Nam Lê Hoàng` ủy quyền cho `Hà Đỗ Thu` và đã được thu hồi ở bước B.9).
  - Trạng thái `ACTIVE` (đang hiệu lực): `0` bản ghi.
* **Tuyên bố hiện trạng cơ sở dữ liệu:** Cơ sở dữ liệu synthetic `vab_integration_synthetic` hiện tại **KHÔNG CÒN Ở TRẠNG THÁI SẠCH** do đã ghi nhận các giao dịch và vết kiểm toán thực tế từ Run 02. Người vận hành cần chạy lại Runbook tại Mục V của kịch bản trước khi tiến hành buổi trình diễn chính thức.

---

## V. Danh mục Tệp Bàn giao & Bảng Mã Băm Toàn vẹn (SHA-256)

Dưới đây là bảng mã băm SHA-256 được tính toán trực tiếp bằng lệnh `Get-FileHash` trên môi trường PowerShell máy tính phát triển đối với toàn bộ các hiện vật sửa đổi và tạo mới:

| Đường dẫn tệp | Mô tả hiện vật | Trạng thái | Mã băm SHA-256 |
| :--- | :--- | :---: | :--- |
| `docs/reviews/PHASE7_DEMO_SCRIPT_FINAL_01.md` | Kịch bản demo bản chuẩn hóa sửa tại chỗ theo Claude Verdict 01 | Đã sửa | `1BF5BC1FD1368BA8DB910E92206EC476EA700DEC92B4BE8E4856B882A8D6F216` |
| `docs/reviews/PHASE7_DEMO_GEMINI_REPORT_02.md` | Báo cáo kỹ thuật và bằng chứng thực thi Fix01 (Tài liệu này) | Tạo mới | *(Được kiểm tra độc lập qua PowerShell `Get-FileHash`)* |
| `work/phase7/demo01/journey-a-results-02.json` | Dữ liệu thô kết quả diễn tập Hành trình A (Run 02) | Tạo mới | `87C0554158D2AAD3240D7D8126C4F283CFCEF8E6469BD35E0488EACB6BB9C672` |
| `work/phase7/demo01/journey-b-results-02.json` | Dữ liệu thô kết quả diễn tập Hành trình B (Run 02) | Tạo mới | `4C465F880187C715730845F12DCDEC3AAC3CC8B93959714DE50CF42C50484904` |
| `work/phase7/demo01/rehearse-journey-a-02.mjs` | Kịch bản Playwright tự động hóa Hành trình A (Run 02) | Tạo mới | `9D0C63A68BBB263E454D48D93C1BBFBA5972411DF8FA6BFC26C8839D81AC8EE2` |
| `work/phase7/demo01/rehearse-journey-b-02.mjs` | Kịch bản Playwright tự động hóa Hành trình B (Run 02) | Tạo mới | `4294AA1490848EF7D812437314469F18F583FB79C668CD413344A1E32E4DFDA4` |
| `work/phase7/demo01/inspect-simulator.mjs` | Kịch bản kiểm tra cấu trúc DOM chi tiết của Simulator | Tạo mới | `73DD62E96293AA7B48C36292CDF57463A5AD963A62CCC5B18FB83D3B2CC5BA47` |
| `work/phase7/demo01/verify-db-data.mjs` | Kịch bản truy vấn kiểm chứng số liệu PostgreSQL synthetic | Tạo mới | `CFC076D671C776EFA97F21B63CB6A5A8A8A22BFB1658387E198387312E1A16E2` |
| `work/phase7/demo01/shots-02/` (28 ảnh PNG) | Bộ ảnh chụp màn hình kiểm chứng độc lập A01–A14, B01–B14 | Tạo mới | Đầy đủ 28 tệp ảnh PNG với độ phân giải cao |

---

## VI. Lịch sử Lệnh Thực thi Kỹ thuật & Mã Thoát (Execution Audit Log)

Toàn bộ các tác vụ kỹ thuật trong đợt Fix01 đều được thực hiện theo chuỗi lệnh kiểm soát chặt chẽ:

1. **Kiểm tra trạng thái cổng và dịch vụ nền:**
   - Lệnh: `Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue` -> Mã thoát: `0` (xác nhận cổng 3000 được kiểm soát).
   - Lệnh: `& "D:\VAB AI-infra\pg18\bin\pg_isready.exe" -h 127.0.0.1 -p 15432` -> Đầu ra: `127.0.0.1:15432 - accepting connections` -> Mã thoát: `0`.
2. **Kiểm chứng Runbook trên cơ sở dữ liệu tạm `vab_demo_scratch`:**
   - Tạo DB tạm và extension pgvector: Mã thoát `0`.
   - Chạy `migrate.mjs`, `seed.ts`, `seed-phase5b.ts`, `embed-backfill.ts`: Mã thoát `0`.
   - Thử nghiệm shim failure (`npx tsx scripts/embed-backfill.ts`): Mã thoát `1` (tái hiện chính xác lỗi `Cannot find module 'server-only'`).
   - Xóa DB tạm: Mã thoát `0`.
3. **Tái tạo DB sạch `vab_integration_synthetic`:**
   - Thực thi tuần tự 6 bước theo Runbook: Toàn bộ mã thoát `0`, tổng thời gian 5.052 ms.
4. **Khởi động server Profile A & Chạy Diễn tập Hành trình A (Run 02):**
   - Khởi động server với `ENABLE_DEMO_AUTH=false`: Thành công, sẵn sàng tại `http://127.0.0.1:3000`.
   - Thực thi `node work/phase7/demo01/rehearse-journey-a-02.mjs`: 10/10 bước PASS, thời gian 46.064 ms, mã thoát `0`.
   - Dừng tiến trình server Profile A: Thành công.
5. **Khởi động server Profile B & Chạy Diễn tập Hành trình B (Run 02):**
   - Khởi động server với `ENABLE_DEMO_AUTH=true`: Thành công, sẵn sàng tại `http://127.0.0.1:3000`.
   - Thực thi `node work/phase7/demo01/rehearse-journey-b-02.mjs`: 10/10 bước PASS, thời gian 126.942 ms, mã thoát `0`.
   - Dừng tiến trình server Profile B: Thành công.
6. **Thu thập dữ liệu kiểm toán DB và DOM chi tiết:**
   - Thực thi `node work/phase7/demo01/inspect-simulator.mjs`: Trích xuất 10 bước ALLOW và 5 bước DENY, mã thoát `0`.
   - Thực thi truy vấn đối chiếu `psql.exe`: Toàn bộ mã thoát `0`.

---

## VII. Hiện trạng Bàn giao Hạ tầng & Môi trường

Tại thời điểm kết thúc đợt sửa đổi Fix01:
1. **Cổng mạng `3000`:** Hoàn toàn **TRỐNG (UNBOUND)**. Toàn bộ tiến trình máy chủ Node.js phục vụ diễn tập đã được dừng an toàn. Không có bất kỳ ứng dụng nào chiếm dụng cổng 3000 khi bàn giao.
2. **Cụm PostgreSQL Synthetic (`127.0.0.1:15432`):** Đang hoạt động bình thường, sẵn sàng tiếp nhận kết nối (`accepting connections`).
3. **Cơ sở dữ liệu `vab_integration_synthetic`:** Đang lưu trữ trạng thái sau diễn tập Run 02 (1 case, 2 conversations, 1 revoked delegation, 0 active delegations). Để đưa về trạng thái sạch, người vận hành chỉ cần thực hiện 6 bước trong Runbook Mục V của kịch bản.
4. **Ranh giới an toàn mã nguồn:** Không có bất kỳ tệp tin nào trong `src/**`, `e2e/**`, `scripts/**`, `drizzle/**`, cấu hình AI, `.env*` bị thay đổi. Các tệp dữ liệu thô và ảnh chụp của Run 01 (`work/phase7/demo01/shots/`, `journey-*-results.json`) cùng các bản verdict của Claude được bảo toàn nguyên vẹn 100%.

Báo cáo này được chuyển tiếp đến Claude để thực hiện thẩm định độc lập theo quy trình nghiệm thu.
