# Mục Lục Tài Liệu Dự Án VAB Intelligence (Project Package Index)

**Mã công việc**: T274 — Đóng gói tài liệu dự án  
**Dự án**: VAB Intelligence (`D:\VAB AI`)  
**Phiên bản kho mã**: Nhánh `phase-7` (HEAD commit `eff5ff8`)  
**Ngày lập**: 16/11/2026  
**Phạm vi áp dụng**: Nguyên mẫu phần mềm độc lập sử dụng dữ liệu tổng hợp (synthetic prototype); không phải hệ thống đã được VietABank nghiệm thu hoặc vận hành chính thức.

---

## Mục lục

1. [Quy ước phân loại trạng thái tài liệu](#1-quy-ước-phân-loại-trạng-thái-tài-liệu)
2. [Nhóm Quản lý & Quy hoạch Dự án (Project Management)](#2-nhóm-quản-lý--quy-hoạch-dự-án-project-management)
3. [Nhóm Đặc tả Sản phẩm & Thiết kế Giao diện (Product & Design)](#3-nhóm-đặc-tả-sản-phẩm--thiết-kế-giao-diện-product--design)
4. [Nhóm Kiến trúc & Kỹ thuật Hệ thống (Architecture & Engineering)](#4-nhóm-kiến-trúc--kỹ-thuật-hệ-thống-architecture--engineering)
5. [Nhóm An ninh & Mô hình Đe dọa (Security & Threat Model)](#5-nhóm-an-ninh--mô-hình-đe-dọa-security--threat-model)
6. [Nhóm Đánh giá, Báo cáo Gate & Kiểm toán (Audits & Gate Reviews)](#6-nhóm-đánh-giá-báo-cáo-gate--kiểm-toán-audits--gate-reviews)
7. [Nhóm Kịch bản Trình diễn & Bàn giao (Demo & Handoff)](#7-nhóm-kịch-bản-trình-diễn--bàn-giao-demo--handoff)
8. [Vị trí Bằng chứng Kiểm thử & Vết Thực thi (Evidence Storage)](#8-vị-trí-bằng-chứng-kiểm-thử--vết-thực-thi-evidence-storage)

---

## 1. Quy ước phân loại trạng thái tài liệu

Mỗi tài liệu trong kho lưu trữ được gắn nhãn định danh trạng thái rõ ràng nhằm đảm bảo tính toàn vẹn thông tin và tránh nhầm lẫn giữa tài liệu điều hành hiện hành và tài liệu lịch sử:

- **`[CHUẨN HIỆN HÀNH / CANONICAL]`**: Nguồn sự thật (Single Source of Truth) đang được áp dụng trực tiếp cho việc phát triển, kiểm thử, quản lý và vận hành dự án tại thời điểm hiện tại.
- **`[LỊCH SỬ / ĐÓNG BĂNG (FROZEN)]`**: Tài liệu ghi nhận các mốc nghiệm thu, biên bản kiểm toán hoặc kế hoạch của các giai đoạn trước (Phase 1–6). Tuyệt đối **không chỉnh sửa hoặc ghi đè** để bảo toàn lịch sử dự án.
- **`[BẢN THẢO / ĐANG XỬ LÝ (IN PROGRESS)]`**: Tài liệu đang trong quá trình soạn thảo, hoàn thiện hoặc đang chờ rà soát độc lập từ các bên liên quan.

---

## 2. Nhóm Quản lý & Quy hoạch Dự án (Project Management)

| Tên tài liệu & Đường dẫn | Trạng thái | Mục đích & Phạm vi nội dung |
| :--- | :---: | :--- |
| **`Timeline_v2_Canonical.md`**<br>[docs/project-management/Timeline_v2_Canonical.md](project-management/Timeline_v2_Canonical.md) | **`[CHUẨN HIỆN HÀNH]`** | Nguồn sự thật quản lý dự án duy nhất (Timeline V2). Xác định toàn bộ vòng đời 83 ngày lịch (15/08 – 05/11/2026), 283 tasks, định mức 3h/người/ngày, phân bổ 5 vai trò (A–E). Đóng băng tại commit `bfa884b`. |
| **`EXECUTION_BACKLOG.md`**<br>[docs/EXECUTION_BACKLOG.md](EXECUTION_BACKLOG.md) | **`[CHUẨN HIỆN HÀNH]`** | Sổ đăng ký công việc thực thi chi tiết 62 nhiệm vụ canonical (T222–T283) từ Phase 6 đến Phase 7, tiêu chí hoàn thành và ma trận phân công trách nhiệm. |
| **`CURRENT_STATE.md`**<br>[docs/CURRENT_STATE.md](CURRENT_STATE.md) | **`[CHUẨN HIỆN HÀNH]`** | Hiện trạng kỹ thuật, kết quả đo lường quality gates thực tế (TypeScript, Lint, Vitest, E2E), hạ tầng CSDL native 18.6 và danh sách các phát hiện sản phẩm đang mở (cập nhật 16/11/2026). |
| **`IMPLEMENTATION_PLAN.md`**<br>[docs/IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | **`[CHUẨN HIỆN HÀNH]`** | Kế hoạch triển khai kỹ thuật chi tiết qua 7 Phase của dự án; ghi nhận đầy đủ các mốc hoàn thành và trạng thái thực tế. |
| **`VAB_INTELLIGENCE_PROJECT_CONTEXT.md`**<br>[docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md](reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md) | **`[LỊCH SỬ / ĐÓNG BĂNG]`** | Bản đặc tả bối cảnh dự án phục vụ báo cáo đánh giá tiến độ môn học tại mốc snapshot 04/10/2026. |
| **`Claude_Timeline_Original.md`**<br>[docs/project-management/Claude_Timeline_Original.md](project-management/Claude_Timeline_Original.md) | **`[LỊCH SỬ / ĐÓNG BĂNG]`** | Dự thảo timeline sơ khởi của Claude; đã được chuẩn hóa và thay thế hoàn toàn bởi Timeline V2 Canonical. |
| **`WBS_Dictionary_*` & `WBS_*`**<br>[docs/project-management/](project-management) | **`[LỊCH SỬ / ĐÓNG BĂNG]`** | Bộ từ điển phân rã công việc WBS (bản tiếng Việt, bản rút gọn, bản v2) và các sơ đồ mạng công việc AOA/AON (định dạng PDF, PNG, Draw.io). |

---

## 3. Nhóm Đặc tả Sản phẩm & Thiết kế Giao diện (Product & Design)

| Tên tài liệu & Đường dẫn | Trạng thái | Mục đích & Phạm vi nội dung |
| :--- | :---: | :--- |
| **`PRODUCT_SPEC.md`**<br>[docs/PRODUCT_SPEC.md](PRODUCT_SPEC.md) | **`[CHUẨN HIỆN HÀNH]`** | Đặc tả yêu cầu sản phẩm phần mềm, phân định ranh giới trợ lý hội thoại nội bộ, tra cứu quy định ngân hàng, quản lý hồ sơ vụ việc và quản trị phân quyền. |
| **`DESIGN_SYSTEM.md`**<br>[docs/DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | **`[CHUẨN HIỆN HÀNH]`** | Quy chuẩn hệ thống thiết kế (Design System): bảng mã màu sắc lấy cảm hứng từ nhận diện VietABank, kiểu chữ, khoảng cách, trạng thái component và các token CSS chuẩn. |
| **`docs/ui-reference/final/`**<br>[docs/ui-reference/final/](ui-reference/final) | **`[CHUẨN HIỆN HÀNH]`** | Thư mục lưu trữ bộ ảnh chụp màn hình tham chiếu giao diện hoàn thiện của ứng dụng. Tuyệt đối không tự ý ghi đè. |
| **`docs/design-explorations/`**<br>[docs/design-explorations/](design-explorations) | **`[LỊCH SỬ / ĐÓNG BĂNG]`** | Các bản nghiên cứu biểu tượng, biểu trưng VietABank và định hướng hình thức ban đầu. |

---

## 4. Nhóm Kiến trúc & Kỹ thuật Hệ thống (Architecture & Engineering)

| Tên tài liệu & Đường dẫn | Trạng thái | Mục đích & Phạm vi nội dung |
| :--- | :---: | :--- |
| **`ARCHITECTURE.md`**<br>[docs/ARCHITECTURE.md](ARCHITECTURE.md) | **`[CHUẨN HIỆN HÀNH]`** | Kiến trúc tổng thể hệ thống: mô hình Modular Monolith trên Next.js App Router, phân tầng Domain/Application/Infrastructure, nguyên tắc phụ thuộc một chiều. |
| **`FUTURE_RAG_ARCHITECTURE.md`**<br>[docs/FUTURE_RAG_ARCHITECTURE.md](FUTURE_RAG_ARCHITECTURE.md) | **`[CHUẨN HIỆN HÀNH]`** | Định hướng kiến trúc đường ống RAG nâng cao: chiến lược chia đoạn ngữ nghĩa, tích hợp Graph RAG, reranker phân tán và cơ chế tự đánh giá chất lượng câu trả lời. |
| **`HANDOFF_TECHNICAL.md`**<br>[docs/HANDOFF_TECHNICAL.md](HANDOFF_TECHNICAL.md) | **`[CHUẨN HIỆN HÀNH]`** | Gói bàn giao kỹ thuật: yêu cầu hệ thống, quy trình cài đặt sạch trên Windows (Docker & Native), cấu hình các nhà cung cấp AI, hướng dẫn chạy test và xử lý sự cố. |
| **`phase-5-enterprise-authorization.md`**<br>[docs/architecture/phase-5-enterprise-authorization.md](architecture/phase-5-enterprise-authorization.md) | **`[LỊCH SỬ / ĐÓNG BĂNG]`** | Kiến trúc chi tiết của công cụ phân quyền doanh nghiệp Engine V2: 10 bước đánh giá, nguyên tắc Explicit Deny tuyệt đối, mức độ bảo mật và nhóm giới hạn. |
| **`docling-ingestion.md`**<br>[docs/architecture/docling-ingestion.md](architecture/docling-ingestion.md) | **`[LỊCH SỬ / ĐÓNG BĂNG]`** | Kiến trúc tích hợp bộ phân tích văn bản chuyên sâu IBM Docling qua tiến trình Python con cô lập (`.venv-docling`). |

---

## 5. Nhóm An ninh & Mô hình Đe dọa (Security & Threat Model)

| Tên tài liệu & Đường dẫn | Trạng thái | Mục đích & Phạm vi nội dung |
| :--- | :---: | :--- |
| **`SECURITY.md`**<br>[docs/SECURITY.md](SECURITY.md) | **`[CHUẨN HIỆN HÀNH]`** | Nền tảng an ninh thông tin: phân tích 6 bề mặt đe dọa, ma trận hành vi fail-closed, cơ chế che dữ liệu nhạy cảm (PII), chống tấn công prompt injection và kế hoạch hardening môi trường ngân hàng. |

---

## 6. Nhóm Đánh giá, Báo cáo Gate & Kiểm toán (Audits & Gate Reviews)

| Tên tài liệu & Đường dẫn | Trạng thái | Mục đích & Phạm vi nội dung |
| :--- | :---: | :--- |
| **`phase-5-final-audit.md`**<br>[evaluation/reports/phase-5-final-audit.md](../evaluation/reports/phase-5-final-audit.md) | **`[LỊCH SỬ / ĐÓNG BĂNG]`** | Biên bản kiểm toán độc lập đóng băng Phase 5 tại commit `210e82b`. |
| **`PHASE6_GATE.md`**<br>[docs/reviews/PHASE6_GATE.md](reviews/PHASE6_GATE.md) | **`[LỊCH SỬ / ĐÓNG BĂNG]`** | Báo cáo đóng Gate Phase 6 ngày 30/10/2026; tổng hợp kết quả runner R08, smoke standalone và 16 hard gates của AI Core. |
| **`PHASE7_R08_NATIVE_RUN_RECORD_01.md`**<br>[docs/reviews/PHASE7_R08_NATIVE_RUN_RECORD_01.md](reviews/PHASE7_R08_NATIVE_RUN_RECORD_01.md) | **`[CHUẨN HIỆN HÀNH — ĐÃ CHẤP NHẬN 18/11/2026, PROTOTYPE]`** | Bản ghi chạy tương đương R08 thủ công trên PostgreSQL native 18.6: ánh xạ Plan05, kết quả 34/34 e2e và 753/753 vitest, sai lệch/giới hạn; bằng chứng nhỏ tại `reviews/PHASE7_R08_NATIVE_EVIDENCE/`. |
| **`PHASE6_PROTOTYPE_ACCEPTANCE_2026-10-30.md`**<br>[docs/reviews/PHASE6_PROTOTYPE_ACCEPTANCE_2026-10-30.md](reviews/PHASE6_PROTOTYPE_ACCEPTANCE_2026-10-30.md) | **`[LỊCH SỬ / ĐÓNG BĂNG]`** | Quyết định nghiệm thu chính thức của người dùng: đóng Phase 6 Gate chỉ ở phạm vi prototype độc lập, chấp nhận các giới hạn kỹ thuật đã ghi nhận. |
| **`PHASE7_LOCAL_INTEGRATION_INFRA_EXECUTION_REPORT_01.md`**<br>[docs/reviews/PHASE7_LOCAL_INTEGRATION_INFRA_EXECUTION_REPORT_01.md](reviews/PHASE7_LOCAL_INTEGRATION_INFRA_EXECUTION_REPORT_01.md) | **`[CHUẨN HIỆN HÀNH]`** | Báo cáo thực thi hạ tầng CSDL native PostgreSQL 18.6 + pgvector v0.8.7 (cổng 15432) và kết quả chạy kiểm thử E2E baseline (Addendum 1–7). |
| **`PHASE7_A11Y_RESPONSIVE_CLAUDE_VERDICT_01.md`**<br>[docs/reviews/PHASE7_A11Y_RESPONSIVE_CLAUDE_VERDICT_01.md](reviews/PHASE7_A11Y_RESPONSIVE_CLAUDE_VERDICT_01.md) | **`[CHUẨN HIỆN HÀNH]`** | Phán quyết độc lập của Claude ngày 16/11/2026: chấp nhận gói sửa tiếp cận & responsive Phase 7, ghi nhận các lỗi đã vá và các phát hiện đang mở (R-01 đến R-06). |
| **Các báo cáo trao đổi `*_CODEX_*`, `*_CLAUDE_*`, `*_GEMINI_*`**<br>[docs/reviews/](reviews) | **`[LỊCH SỬ / ĐÓNG BĂNG]`** | Các bản ghi trao đổi phản biện độc lập giữa các AI reviewer/implementer trong từng đợt công việc. |

---

## 7. Nhóm Kịch bản Trình diễn & Bàn giao (Demo & Handoff)

| Tên tài liệu & Đường dẫn | Trạng thái | Mục đích & Phạm vi nội dung |
| :--- | :---: | :--- |
| **`PHASE7_DEMO_*`**<br>[docs/reviews/](reviews) | **`[CHUẨN HIỆN HÀNH]`** (kịch bản: `PHASE7_DEMO_SCRIPT_FINAL_01.md`) | Kịch bản trình diễn (hành trình A, B, C), dữ liệu kịch bản và câu hỏi mẫu. Kết quả ghi trong kịch bản là của AI giả tất định; kết quả AI thật trên staging xem `PHASE7_CLOSING_RECORD_01.md`. |
| **`PHASE7_DOCS_HANDOFF_GEMINI_REPORT_01.md`**<br>[docs/reviews/PHASE7_DOCS_HANDOFF_GEMINI_REPORT_01.md](reviews/PHASE7_DOCS_HANDOFF_GEMINI_REPORT_01.md) | **`[LỊCH SỬ — ĐÃ REVIEW]`** | Báo cáo của Gemini về tài liệu bàn giao (T270–T274); bản đã review và sửa là `docs/HANDOFF_TECHNICAL.md`. |
| **`PHASE7_CLEAN_INSTALL_AND_JOURNEYC_DRYRUN_01.md`**<br>[docs/reviews/PHASE7_CLEAN_INSTALL_AND_JOURNEYC_DRYRUN_01.md](reviews/PHASE7_CLEAN_INSTALL_AND_JOURNEYC_DRYRUN_01.md) | **`[CHUẨN HIỆN HÀNH]`** | Bản ghi chạy cài sạch theo `HANDOFF_TECHNICAL.md` và dry-run tự động Hành trình C (21/11/2026). |
| **`PHASE7_JOURNEY_C_PRESENTER_RUNSHEET_01.md`**<br>[docs/reviews/PHASE7_JOURNEY_C_PRESENTER_RUNSHEET_01.md](reviews/PHASE7_JOURNEY_C_PRESENTER_RUNSHEET_01.md) | **`[CHUẨN HIỆN HÀNH]`** | Phiếu chạy cho người trình bày Hành trình C. |
| **`PHASE7_CLOSING_RECORD_01.md`**<br>[docs/reviews/PHASE7_CLOSING_RECORD_01.md](reviews/PHASE7_CLOSING_RECORD_01.md) | **`[CHUẨN HIỆN HÀNH]`** | Biên bản chốt Phase 7: phạm vi, bằng chứng kiểm thử cuối, staging, đo AI, giới hạn. |
| **`PHASE7_TESTER_INVITATION_01.md`**<br>[docs/reviews/PHASE7_TESTER_INVITATION_01.md](reviews/PHASE7_TESTER_INVITATION_01.md) | **`[CHUẨN HIỆN HÀNH]`** | Thư mời và phiếu phản hồi cho người thử bản staging nội bộ (không chứa mật khẩu). |

---

## 8. Vị trí Bằng chứng Kiểm thử & Vết Thực thi (Evidence Storage)

Nhằm giữ cho dung lượng kho mã Git luôn tinh gọn và tuân thủ các quy tắc bảo vệ mã nguồn, các tệp dữ liệu kiểm thử kích thước lớn, log thô và ảnh chụp màn hình tạm thời **không được commit vào Git** (được khai báo trong `.gitignore`).

### 8.1. Cấu trúc các thư mục lưu trữ bằng chứng cục bộ

1. **Thư mục `work/` (`D:\VAB AI\work\`)**:
   - `work/phase7/runs/claude-live-01/`: Lưu trữ log máy chủ (`server.log`), kết quả chạy E2E từng đợt (`full/`, `full-demo/`).
   - `work/phase7/runs/claude-live-01/snapshots-before/`: Lưu trữ bản sao lưu các ảnh snapshot cũ trước khi cập nhật.
2. **Thư mục `docs/reviews/evidence/` (`D:\VAB AI\docs\reviews\evidence\`)**:
   - Chứa các file bằng chứng kiểm thử tự động định dạng JSON và log thô từ các đợt chạy trước:
     - `batch01-test-results.json`
     - `phase6-e2e-r03-test-results.json`
     - `batch05-r03-concurrency-metrics.json`
3. **Thư mục `test-results/` (`D:\VAB AI\test-results\`)**:
   - Thư mục do Playwright tự động sinh ra khi chạy kiểm thử E2E; lưu trữ các đoạn video quay lại màn hình bị lỗi, ảnh chụp màn hình khi assertion thất bại và tệp nén Playwright Trace (`trace.zip`).

### 8.2. Hướng dẫn tái lập và truy xuất bằng chứng

Do toàn bộ kịch bản kiểm thử đều được tự động hóa và có tính tất định (deterministic), người đánh giá hoặc quản trị viên có thể tái lập lại toàn bộ bằng chứng kiểm thử trên máy cục bộ bằng cách:

1. Thiết lập CSDL native theo hướng dẫn tại [docs/HANDOFF_TECHNICAL.md](HANDOFF_TECHNICAL.md).
2. Chạy bộ kiểm thử E2E Playwright:
   ```powershell
   npm run test:e2e
   ```
   Hoặc chạy từng file spec riêng biệt để sinh ra log mới.
3. Chạy bộ kiểm thử Vitest toàn diện và xuất file báo cáo JSON:
   ```powershell
   node scripts/run-full-suite.mjs --batch=manual-verification
   ```
