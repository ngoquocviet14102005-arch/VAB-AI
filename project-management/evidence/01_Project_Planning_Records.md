# Hồ sơ kế hoạch dự án

Đây là hồ sơ quản lý được chuẩn hóa và tái dựng từ Detailed Timeline, source code, Git history, test và tài liệu kỹ thuật hiện có.

<a id="T01"></a>
## T01 – Khởi động dự án và kế hoạch Phase 1

- **Ngày / Phase:** 14/08 / 1
- **Bằng chứng cần lưu:** Ghi chú kế hoạch
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ghi chú kế hoạch Phase 1
- **Điều kiện hoàn thành theo Timeline:** Cả nhóm đã đọc và thống nhất
- **Nội dung hồ sơ tái dựng:** Thống nhất cấu trúc repository và quy ước làm việc; xác định deliverable và tiêu chí nghiệm thu Phase 1 (khung ứng dụng, xác thực, giao diện nền); thống nhất cách tích hợp nhánh, cách rà soát và nguyên tắc cập nhật tài liệu
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/app/login/page.tsx`
  - `src/app/app/layout.tsx`
  - `src/components/app-shell.tsx`
  - `src/components/app-sidebar.tsx`
  - `src/components/login-form.tsx`
  - `src/components/chat-workspace.tsx`
  - `src/components/assistant-response.tsx`
  - `src/components/right-context-panel.tsx`
  - `src/components/source-viewer.tsx`
  - `src/components/states.tsx`
  - `e2e/visual.spec.ts`
  - `src/app/api/auth/login/route.ts`

<a id="T19"></a>
## T19 – Kế hoạch Phase 2

- **Ngày / Phase:** 20/08 / 2
- **Bằng chứng cần lưu:** Ghi chú kế hoạch
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kế hoạch Phase 2
- **Điều kiện hoàn thành theo Timeline:** D đã xem
- **Nội dung hồ sơ tái dựng:** Xác định quy tắc tải lên (định dạng, kích thước, magic bytes), luồng từ vùng cách ly sang vùng đã duyệt, hai vòng đời xử lý và quản trị tài liệu, các trường siêu dữ liệu gắn với mỗi đoạn
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/app/api/documents/upload/route.ts`
  - `src/app/api/documents/route.ts`
  - `src/modules/documents/application/document-service.ts`
  - `src/modules/documents/application/document-repository.ts`
  - `src/modules/documents/application/ingestion-service.ts`
  - `src/modules/documents/domain/governance.ts`
  - `src/modules/documents/domain/processing-jobs.ts`
  - `src/modules/files/application/file-validation.ts`
  - `src/modules/files/infrastructure/local-object-storage.ts`
  - `src/modules/documents/integration/phase2-database.test.ts`
  - `e2e/documents.spec.ts`

<a id="T22"></a>
## T22 – Rà soát tuần

- **Ngày / Phase:** 21/08 / 2
- **Bằng chứng cần lưu:** Ghi chú rà soát
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kế hoạch tuần
- **Điều kiện hoàn thành theo Timeline:** Người phụ trách được xác nhận
- **Nội dung hồ sơ tái dựng:** Đối chiếu kết quả tuần 1 với checklist Phase 1; xác nhận phạm vi và người phụ trách Phase 2
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/app/api/documents/upload/route.ts`
  - `src/app/api/documents/route.ts`
  - `src/modules/documents/application/document-service.ts`
  - `src/modules/documents/application/document-repository.ts`
  - `src/modules/documents/application/ingestion-service.ts`
  - `src/modules/documents/domain/governance.ts`
  - `src/modules/documents/domain/processing-jobs.ts`
  - `src/modules/files/application/file-validation.ts`
  - `src/modules/files/infrastructure/local-object-storage.ts`
  - `src/modules/documents/integration/phase2-database.test.ts`
  - `e2e/documents.spec.ts`
  - `src/modules/knowledge/application/parser.ts`

<a id="T55"></a>
## T55 – Rà soát tuần

- **Ngày / Phase:** 04/09 / 3
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kế hoạch tuần
- **Điều kiện hoàn thành theo Timeline:** Đã xác nhận
- **Nội dung hồ sơ tái dựng:** Rà soát tuần 3; xác nhận phần việc còn lại của Phase 3
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/rag/application/answer.ts`
  - `src/modules/rag/application/embeddings.ts`
  - `src/modules/rag/application/retrieval.ts`
  - `src/modules/rag/application/scope.ts`
  - `src/modules/rag/infrastructure/bge-reranker.ts`
  - `src/modules/rag/application/reranker.test.ts`
  - `src/modules/rag/application/security.test.ts`
  - `src/modules/rag/evaluation/rag-evaluation.test.ts`
  - `src/modules/rag/phase3-database.test.ts`
  - `src/app/api/knowledge/search/route.ts`
  - `src/modules/security/application/pii.ts`
  - `src/modules/security/application/pii-guard.ts`

<a id="T80"></a>
## T80 – Rà soát tuần

- **Ngày / Phase:** 11/09 / 4
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kế hoạch tuần
- **Điều kiện hoàn thành theo Timeline:** Đã xác nhận
- **Nội dung hồ sơ tái dựng:** Rà soát tuần 4; xác nhận phần việc còn lại của Phase 4
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/components/case-workspace.tsx`
  - `src/app/api/cases/route.ts`
  - `src/app/api/cases/[id]/route.ts`
  - `src/modules/cases/application/service.ts`
  - `src/modules/cases/application/policy.ts`
  - `src/modules/cases/application/policy.test.ts`
  - `src/modules/cases/phase4-database.test.ts`
  - `e2e/phase4.spec.ts`
  - `src/modules/audit/application/audit-service.ts`
  - `src/modules/analytics/application/metrics.ts`
  - `src/modules/observability/application/observability.test.ts`
  - `src/modules/observability/infrastructure/langfuse-adapter.ts`

<a id="T95"></a>
## T95 – Rà soát tiến độ 4.8

- **Ngày / Phase:** 16/09 / 4.8
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Mẫu báo cáo
- **Điều kiện hoàn thành theo Timeline:** Đã xem
- **Nội dung hồ sơ tái dựng:** Kiểm tra tiến độ 4.8A đến 4.8C; chuẩn hóa mẫu báo cáo đánh giá từng thành phần
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `evaluation/runner.ts`
  - `evaluation/evaluation.test.ts`
  - `evaluation/dataset/golden-dataset-v1.json`
  - `evaluation/reports/baseline-v1.1.md`
  - `evaluation/reports/docling-v1.1.md`
  - `evaluation/reports/parser-comparison.md`
  - `evaluation/reports/bge-v1.md`
  - `evaluation/reports/reranker-comparison.md`
  - `evaluation/reports/presidio-v1.md`
  - `evaluation/reports/clamav-v1.1.md`
  - `evaluation/reports/langfuse-v1.md`
  - `evaluation/reports/ai-core-v1-final-audit.md`

<a id="T103"></a>
## T103 – Rà soát tuần

- **Ngày / Phase:** 18/09 / 4.8
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kế hoạch tuần
- **Điều kiện hoàn thành theo Timeline:** Đã xác nhận
- **Nội dung hồ sơ tái dựng:** Rà soát tuần 5; xác nhận phần việc 4.8 còn lại
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `evaluation/runner.ts`
  - `evaluation/evaluation.test.ts`
  - `evaluation/dataset/golden-dataset-v1.json`
  - `evaluation/reports/baseline-v1.1.md`
  - `evaluation/reports/docling-v1.1.md`
  - `evaluation/reports/parser-comparison.md`
  - `evaluation/reports/bge-v1.md`
  - `evaluation/reports/reranker-comparison.md`
  - `evaluation/reports/presidio-v1.md`
  - `evaluation/reports/clamav-v1.1.md`
  - `evaluation/reports/langfuse-v1.md`
  - `evaluation/reports/ai-core-v1-final-audit.md`

<a id="T129"></a>
## T129 – Rà soát tuần

- **Ngày / Phase:** 25/09 / 5A
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kế hoạch tuần
- **Điều kiện hoàn thành theo Timeline:** Đã xác nhận
- **Nội dung hồ sơ tái dựng:** Rà soát tuần 6; xác nhận kế hoạch 5A
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `docs/architecture/phase-5-enterprise-authorization.md`
  - `docs/roadmap/phase-5-plan.md`
  - `drizzle/0007_phase_5a_enterprise_authorization.sql`
  - `src/modules/authorization/domain/engine-v2.ts`
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`
  - `src/modules/authorization/application/policy-loader.ts`
  - `src/modules/authorization/application/policy-loader.test.ts`
  - `src/modules/authorization/application/runtime-retrieval.test.ts`
  - `src/modules/authorization/infrastructure/seed-data.ts`
  - `scripts/seed-phase5b.ts`

<a id="T146"></a>
## T146 – Rà soát phạm vi 5B

- **Ngày / Phase:** 30/09 / 5B
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ghi chú rà soát
- **Điều kiện hoàn thành theo Timeline:** Không có mô tả sai
- **Nội dung hồ sơ tái dựng:** Đối chiếu khung và nhánh thử nghiệm với Master Spec; kiểm tra không có nút PILOT_DEMO nào bị mô tả như đơn vị thật của VietABank
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `docs/architecture/phase-5-enterprise-authorization.md`
  - `docs/roadmap/phase-5-plan.md`
  - `drizzle/0007_phase_5a_enterprise_authorization.sql`
  - `src/modules/authorization/domain/engine-v2.ts`
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`
  - `src/modules/authorization/application/policy-loader.ts`
  - `src/modules/authorization/application/policy-loader.test.ts`
  - `src/modules/authorization/application/runtime-retrieval.test.ts`
  - `src/modules/authorization/infrastructure/seed-data.ts`
  - `scripts/seed-phase5b.ts`

<a id="T154"></a>
## T154 – Rà soát tuần

- **Ngày / Phase:** 02/10 / 5B
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Checklist
- **Điều kiện hoàn thành theo Timeline:** Đã xác nhận
- **Nội dung hồ sơ tái dựng:** Rà soát tuần 7; xác nhận checklist đóng băng 5B
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `docs/architecture/phase-5-enterprise-authorization.md`
  - `docs/roadmap/phase-5-plan.md`
  - `drizzle/0007_phase_5a_enterprise_authorization.sql`
  - `src/modules/authorization/domain/engine-v2.ts`
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`
  - `src/modules/authorization/application/policy-loader.ts`
  - `src/modules/authorization/application/policy-loader.test.ts`
  - `src/modules/authorization/application/runtime-retrieval.test.ts`
  - `src/modules/authorization/infrastructure/seed-data.ts`
  - `scripts/seed-phase5b.ts`

