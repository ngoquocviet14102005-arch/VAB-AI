# Phase 7 — Biên bản chốt (22/11/2026)

Phạm vi: **prototype** (dữ liệu mẫu, môi trường thử nội bộ). Production và staging thật vẫn là **`PENDING / NOT-LIVE-VALIDATED`**. Người lập: Claude (reviewer độc lập). Nhánh `phase-7`.

## 1. Kiểm thử cuối (chạy sau thay đổi cuối cùng của mã nguồn)

| Hạng mục | Lệnh / cách chạy | Kết quả |
| :--- | :--- | :--- |
| TypeScript | `npm run typecheck` | **0 lỗi** |
| ESLint | `npm run lint` (`--max-warnings=0`) | **0 lỗi, 0 cảnh báo** |
| Vitest, không DB | `vitest run`, không đặt `DATABASE_URL` | **681 đạt, 83 bỏ qua** (63 file đạt, 10 file tự bỏ qua) |
| Vitest, có DB | cùng lệnh, DB native 15432 mới dựng | **764/764 đạt** (73 file) |
| E2E Playwright | 7 file spec, app khởi động lại giữa các file | **34/34 đạt**: visual 7, chat 3, interaction-audit 5, auth 4, documents 4, phase4 1, admin 10 |
| Cài sạch theo `HANDOFF_TECHNICAL.md` | clone mới + cụm PG mới, xem `PHASE7_CLEAN_INSTALL_AND_JOURNEYC_DRYRUN_01.md` | Đạt (đã sửa lỗi `initdb` thiếu UTF8) |
| Smoke bản build production | `PHASE7_R08_NATIVE_RUN_RECORD_01.md` §10 | 37/37 và 13/13 |

Ghi chú: `visual.spec.ts` yêu cầu **danh sách Tình huống rỗng**, nên phải chạy trên DB vừa dựng lại. Lần chạy đầu trong đợt này lỗi ca `visual · cases` vì DB còn tình huống do lần e2e trước để lại; chạy lại trên DB sạch (không cập nhật ảnh chuẩn) đạt 7/7.

## 2. Thay đổi mã nguồn trong đợt chốt

1. **Provider `compatible`** (`src/modules/ai/infrastructure/providers.ts`): cổng như `api.stali.vn` bỏ qua `response_format: json_schema`. Provider nay đưa schema vào prompt, trích và kiểm tra JSON, thử lại một lần rồi mới từ chối an toàn. Test: `compatible-provider.test.ts`.
2. **Sửa câu trả lời có gợi ý không kèm nguồn** (`repairUncitedHandling` trong `src/modules/rag/application/answer.ts`, gọi ở `service.ts`): khi model nói đúng rằng "nguồn không đủ" nhưng thêm gợi ý không trích dẫn, các gợi ý đó chuyển sang "thông tin còn thiếu" thay vì làm hỏng cả câu trả lời. Không bao giờ hiển thị gợi ý không có nguồn như hướng dẫn; kiểm tra trích dẫn sai vẫn từ chối. Test: `answer-repair.test.ts`.
3. **Script staging** (`scripts/staging/`), `eslint.config.mjs` bỏ qua `.staging/**`, tài liệu bàn giao (§4.5 sửa lệnh bị mất dấu `\`, thêm §4.6 và §4.7).

## 3. Staging (thử nội bộ, không phải production)

- Chạy trên máy của chủ dự án, bản `NODE_ENV=production`, `CSP_ENFORCE=true`, `ENABLE_DEMO_AUTH=false`, CSDL riêng `vab_staging`, **mật khẩu ngẫu nhiên từng tài khoản**, link HTTPS cố định qua Tailscale Funnel, AI Gemini trực tiếp (stali là phương án dự phòng). Cách bật: shortcut "Chay VAB Staging" hoặc `scripts/staging/start-staging.ps1`.
- Máy phải bật và không ngủ; nội dung câu hỏi và đoạn tài liệu mẫu được gửi tới Google Gemini.

**Đo AI (21/11/2026, 12 câu hỏi, pipeline thật, mẫu nhỏ chỉ để tham khảo):**

| | stali `gemini-3.8-flash` | Gemini trực tiếp |
| :--- | :--- | :--- |
| Hoàn tất | 10/12 | 11/12 |
| Thời gian trung vị / chậm nhất | ~14 s / 45 s (một ca quá thời gian) | ~2,3 s / ~5,9 s |

Đo trước khi có `repairUncitedHandling`; không đo lại sau đó.

## 4. Hành trình C trên staging với AI thật (22/11/2026)

Chạy tự động qua link công khai, 7 tài khoản đăng nhập bằng mật khẩu riêng (limiter 8 lần/server). Bằng chứng ngoài git: `work/phase7/journeyc-staging-real/` (`dryrun-results.json`, ảnh chụp).

| Tài khoản | Hành vi quan sát | Đúng kỳ vọng phân quyền |
| :--- | :--- | :---: |
| `rm.khdn` vào `/app/admin` | Chuyển về `/app/forbidden` | Có |
| `rm.khdn` hỏi tài liệu SME | Trích "Sổ tay nghiệp vụ Quan hệ Khách hàng Doanh nghiệp SME" | Có |
| `rm.khdn` hỏi nội dung tài liệu thẩm định | Chỉ trích "Quy trình vận hành chung KHDN", nói rõ tài liệu chỉ nêu phạm vi, liệt kê thông tin còn thiếu; **không có nội dung tài liệu mật** | Có |
| `analyst.credit`, `head.khdn.sme` hỏi cùng câu | Trích tài liệu thẩm định tín dụng (mức `CONFIDENTIAL`) | Có |
| `auditor` hỏi báo cáo kiểm toán | Trích "Báo cáo kiểm toán nội bộ chuyên đề rủi ro tín dụng doanh nghiệp" | Có |
| `employee.khdn` hỏi cùng câu | Từ chối ("chưa tìm thấy đủ tài liệu…"), không thấy báo cáo kiểm toán | Có |
| `retail.staff` hỏi tài liệu SME | Từ chối (khác đơn vị) | Có |
| `sysadmin` vào admin, hỏi tài liệu kiểm toán | Vào được `/app/admin`; chat bị từ chối | Có |

Kết quả tự động 9/10 kiểm tra; ca còn lại (`rm.khdn` câu thẩm định) do dấu kiểm tra quá lỏng: model nhắc lại cụm từ trong câu hỏi khi nói tài liệu không có nội dung đó. Kiểm tra bằng dấu nhận diện chính xác của tài liệu mật (`chỉ số tài chính, phương pháp chiết khấu dòng tiền`) cho kết quả **không có rò rỉ**. Hành vi phân quyền không phụ thuộc nhà cung cấp AI.

Câu trả lời của AI thật **khác nhau mỗi lần** và đôi khi mất dấu tiếng Việt (đã gặp một lần ở `analyst.credit`); kịch bản demo vì vậy không thể ghi câu chữ cố định.

## 5. Hạn chế còn mở (không giấu)

1. **Chưa có người thật dùng thử staging hay chạy Hành trình C có người trình bày** (dry-run tự động không thay thế).
2. AI qua stali kém ổn định hơn (xem §3); với Gemini vẫn có thể có khoảng 1/12 câu thất bại ở thời điểm đo trước khi sửa. Chưa đo lại sau sửa.
3. Mục Open Findings 4 (múi giờ form ủy quyền) và 5 (cấu trúc tương tác lồng nhau ở Lịch sử) chưa được xác minh lại.
4. Chưa kiểm: máy chủ chạy lâu dài, tên miền riêng, HTTPS tại hạ tầng của ngân hàng, upload kèm ClamAV/Docling, tải đồng thời, build Docker, nhánh Docker của §2.3, dữ liệu thật.
5. Khóa `AI_API_KEY` của stali nằm trong `.env.local` và đã được dùng khi thử: **nên đổi khóa**.
6. Mật khẩu `DemoOnly!2026` vẫn dùng cho môi trường dev/test; staging dùng mật khẩu riêng.

## 6. Việc cần chủ dự án quyết định

Push nhánh `phase-7` và merge vào `main`; chọn người nhận bàn giao; mời người thử staging; quyết định tên miền riêng và hạ tầng staging thật.
