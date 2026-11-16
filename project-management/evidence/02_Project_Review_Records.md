# Hồ sơ rà soát dự án

Đây là hồ sơ quản lý được chuẩn hóa và tái dựng từ Detailed Timeline, source code, Git history, test và tài liệu kỹ thuật hiện có.

<a id="T17"></a>
## T17 – Tài liệu Phase 1

- **Ngày / Phase:** 19/08 / 1
- **Bằng chứng cần lưu:** Tài liệu
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Hướng dẫn; bản tóm tắt
- **Điều kiện hoàn thành theo Timeline:** A làm theo được hướng dẫn
- **Nội dung hồ sơ tái dựng:** Viết hướng dẫn cài đặt môi trường và tóm tắt kết quả kiểm thử Phase 1
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/app/api/auth/login/route.ts`
  - `src/app/api/auth/logout/route.ts`
  - `src/modules/auth/application/session.ts`
  - `src/modules/auth/application/session.test.ts`
  - `src/modules/auth/application/token.ts`
  - `src/modules/auth/infrastructure/credentials-provider.ts`
  - `src/proxy.ts`
  - `e2e/auth.spec.ts`
  - `src/app/login/page.tsx`
  - `src/app/app/layout.tsx`
  - `src/components/app-shell.tsx`
  - `src/components/app-sidebar.tsx`

<a id="T18"></a>
## T18 – Rà soát kết thúc Phase 1 (mốc quản lý tái dựng)

- **Ngày / Phase:** 19/08 / 1
- **Bằng chứng cần lưu:** Biên bản rà soát
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Biên bản rà soát
- **Điều kiện hoàn thành theo Timeline:** Checklist đạt
- **Nội dung hồ sơ tái dựng:** Chạy lại test, đối chiếu kết quả với checklist, ghi nhận Phase 1 hoàn thành. Không có bằng chứng về Git checkpoint riêng cho phase này; deliverable được tích hợp vào baseline frozen 3e33e2c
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

<a id="T36"></a>
## T36 – Rà soát tích hợp Phase 2

- **Ngày / Phase:** 27/08 / 2
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ghi chú rà soát
- **Điều kiện hoàn thành theo Timeline:** Luồng chạy được
- **Nội dung hồ sơ tái dựng:** Trên CSDL sạch chạy luồng từ tải lên đến INDEX_READY và kích hoạt; đối chiếu với kế hoạch
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `drizzle/0001_silent_mindworm.sql`
  - `drizzle/0002_many_wasp.sql`
  - `drizzle/0003_nosy_franklin_storm.sql`
  - `drizzle/0004_typical_groot.sql`
  - `drizzle/0005_familiar_speed_demon.sql`
  - `drizzle/0006_tiny_zodiak.sql`
  - `src/modules/database/schema.ts`
  - `src/app/api/documents/upload/route.ts`
  - `src/app/api/documents/route.ts`
  - `src/modules/documents/application/document-service.ts`
  - `src/modules/documents/application/document-repository.ts`
  - `src/modules/documents/application/ingestion-service.ts`

<a id="T37"></a>
## T37 – Duyệt giao diện Phase 2

- **Ngày / Phase:** 27/08 / 2
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ghi chú
- **Điều kiện hoàn thành theo Timeline:** Màn hình dùng được
- **Nội dung hồ sơ tái dựng:** Đi qua các màn hình tải lên, trạng thái, kích hoạt; ghi lỗi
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
  - `src/app/api/documents/upload/route.ts`

<a id="T39"></a>
## T39 – Rà soát tuần và kết thúc Phase 2 (mốc quản lý tái dựng)

- **Ngày / Phase:** 28/08 / 2
- **Bằng chứng cần lưu:** Biên bản
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Biên bản rà soát
- **Điều kiện hoàn thành theo Timeline:** Tiêu chí đạt
- **Nội dung hồ sơ tái dựng:** Rà soát tuần 2; đối chiếu tiêu chí Phase 2; ghi nhận Phase 2 hoàn thành. Không có bằng chứng về Git checkpoint riêng; deliverable nằm trong baseline 3e33e2c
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

<a id="T40"></a>
## T40 – Tài liệu Phase 2

- **Ngày / Phase:** 28/08 / 2
- **Bằng chứng cần lưu:** Tài liệu
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Tài liệu
- **Điều kiện hoàn thành theo Timeline:** Khớp trạng thái đã cài
- **Nội dung hồ sơ tái dựng:** Mô tả luồng nạp tài liệu, sơ đồ trạng thái, kết quả kiểm thử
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

<a id="T57"></a>
## T57 – Tinh chỉnh

- **Ngày / Phase:** 04/09 / 3
- **Bằng chứng cần lưu:** Kết quả ca
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Truy xuất đã tinh chỉnh
- **Điều kiện hoàn thành theo Timeline:** Kết quả không kém đi
- **Nội dung hồ sơ tái dựng:** Điều chỉnh ngưỡng tương đồng và số kết quả theo ca của E; sửa lỗi phát hiện ở T56
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/rag/application/reranker.test.ts`
  - `src/modules/rag/application/security.test.ts`
  - `src/modules/rag/evaluation/rag-evaluation.test.ts`
  - `src/modules/rag/phase3-database.test.ts`

<a id="T62"></a>
## T62 – Rà soát kết thúc Phase 3 (mốc quản lý tái dựng)

- **Ngày / Phase:** 06/09 / 3
- **Bằng chứng cần lưu:** Biên bản
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Biên bản rà soát
- **Điều kiện hoàn thành theo Timeline:** Tiêu chí đạt
- **Nội dung hồ sơ tái dựng:** Kiểm tra tiêu chí và kết quả; ghi nhận Phase 3 hoàn thành. Không có bằng chứng về Git checkpoint riêng; deliverable nằm trong baseline 3e33e2c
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

<a id="T63"></a>
## T63 – Duyệt giao diện Phase 3

- **Ngày / Phase:** 06/09 / 3
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ghi chú
- **Điều kiện hoàn thành theo Timeline:** Dùng được
- **Nội dung hồ sơ tái dựng:** Đi qua các trạng thái câu trả lời; ghi lỗi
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

<a id="T64"></a>
## T64 – Tài liệu Phase 3

- **Ngày / Phase:** 06/09 / 3
- **Bằng chứng cần lưu:** Tài liệu
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Tài liệu
- **Điều kiện hoàn thành theo Timeline:** Khớp mã nguồn
- **Nội dung hồ sơ tái dựng:** Mô tả hành vi truy xuất, che dữ liệu, kết quả kiểm thử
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

<a id="T81"></a>
## T81 – Rà soát tích hợp Phase 4

- **Ngày / Phase:** 11/09 / 4
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Bản tích hợp
- **Điều kiện hoàn thành theo Timeline:** Hành trình chạy được
- **Nội dung hồ sơ tái dựng:** Gộp nhánh; chạy hành trình đăng nhập, tải tài liệu, hỏi đáp, xem nguồn, tạo hồ sơ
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

<a id="T85"></a>
## T85 – Nội dung trợ giúp và duyệt giao diện Phase 4

- **Ngày / Phase:** 12/09 / 4
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Nội dung trợ giúp
- **Điều kiện hoàn thành theo Timeline:** Màn hình dùng được
- **Nội dung hồ sơ tái dựng:** Soạn nội dung chế độ PRODUCT_HELP (tải lên, hỏi đáp, trích dẫn, hồ sơ); duyệt các màn hình Phase 4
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
  - `src/app/api/documents/upload/route.ts`

<a id="T87"></a>
## T87 – Tài liệu Phase 4

- **Ngày / Phase:** 12/09 / 4
- **Bằng chứng cần lưu:** Tài liệu
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Tài liệu
- **Điều kiện hoàn thành theo Timeline:** Khớp mã nguồn
- **Nội dung hồ sơ tái dựng:** Mô tả ngăn nguồn, hồ sơ, danh sách sự kiện kiểm toán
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
  - `src/components/case-workspace.tsx`

<a id="T88"></a>
## T88 – Rà soát kết thúc Phase 4 (mốc quản lý tái dựng)

- **Ngày / Phase:** 12/09 / 4
- **Bằng chứng cần lưu:** Biên bản
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Biên bản rà soát
- **Điều kiện hoàn thành theo Timeline:** Tiêu chí đạt
- **Nội dung hồ sơ tái dựng:** Kiểm tra tiêu chí; ghi nhận Phase 4 hoàn thành. Không có bằng chứng về Git checkpoint riêng; deliverable nằm trong baseline 3e33e2c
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

<a id="T114"></a>
## T114 – Kiểm tra giao diện lần cuối

- **Ngày / Phase:** 20/09 / 4.8
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ghi chú
- **Điều kiện hoàn thành theo Timeline:** Không có hồi quy
- **Nội dung hồ sơ tái dựng:** Kiểm tra lại desktop và 390px trên bản đã đóng băng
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

<a id="T122"></a>
## T122 – Yêu cầu bộ tiếp hợp truy xuất

- **Ngày / Phase:** 23/09 / 5A
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Yêu cầu
- **Điều kiện hoàn thành theo Timeline:** D đã xem
- **Nội dung hồ sơ tái dựng:** Mô tả hành vi candidateAuthorizationScope và authorizeCandidates cho tài liệu V1 và V2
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
  - `docs/architecture/phase-5-enterprise-authorization.md`
  - `docs/roadmap/phase-5-plan.md`

<a id="T125"></a>
## T125 – Rà soát lược đồ

- **Ngày / Phase:** 23/09 / 5A
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ghi chú rà soát
- **Điều kiện hoàn thành theo Timeline:** Chỗ thiếu được ghi nhận
- **Nội dung hồ sơ tái dựng:** Đối chiếu migration 0007 với Master Spec (sau T123 cùng ngày)
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `drizzle/0007_phase_5a_enterprise_authorization.sql`
  - `src/modules/database/schema.ts`
  - `docs/architecture/phase-5-enterprise-authorization.md`
  - `docs/roadmap/phase-5-plan.md`
  - `src/modules/authorization/domain/engine-v2.ts`
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`
  - `src/modules/authorization/application/policy-loader.ts`
  - `src/modules/authorization/application/policy-loader.test.ts`
  - `src/modules/authorization/application/runtime-retrieval.test.ts`
  - `src/modules/authorization/infrastructure/seed-data.ts`
  - `scripts/seed-phase5b.ts`

<a id="T126"></a>
## T126 – Rà soát hiển thị khi không có quyền

- **Ngày / Phase:** 24/09 / 5A
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ghi chú rà soát
- **Điều kiện hoàn thành theo Timeline:** Kết luận rõ ràng
- **Nội dung hồ sơ tái dựng:** Kiểm tra cách giao diện hiện phản hồi 404 giống nhau và trạng thái từ chối; xác nhận có cần thay đổi hay không (giao diện v1 đã frozen)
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
  - `src/modules/security/application/pii.ts`

<a id="T130"></a>
## T130 – Bộ dựng phạm vi và authorizeCandidates

- **Ngày / Phase:** 25/09 / 5A
- **Bằng chứng cần lưu:** Mã truy xuất
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Hàm phạm vi
- **Điều kiện hoàn thành theo Timeline:** Test đạt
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
  - `src/modules/rag/application/answer.ts`

<a id="T137"></a>
## T137 – Áp dụng migration, kiểm tra đường chạy

- **Ngày / Phase:** 27/09 / 5A
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** CSDL đã kiểm chứng
- **Điều kiện hoàn thành theo Timeline:** Các đường chạy đã xác minh
- **Nội dung hồ sơ tái dựng:** Áp dụng 0007 vào PostgreSQL 17 cục bộ; kiểm tra đường V1 và V2 với chính sách thử; ghi chú migration và engine
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `drizzle/0007_phase_5a_enterprise_authorization.sql`
  - `src/modules/database/schema.ts`
  - `docs/architecture/phase-5-enterprise-authorization.md`
  - `docs/roadmap/phase-5-plan.md`
  - `src/modules/authorization/domain/engine-v2.ts`
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`
  - `src/modules/authorization/application/policy-loader.ts`
  - `src/modules/authorization/application/policy-loader.test.ts`
  - `src/modules/authorization/application/runtime-retrieval.test.ts`
  - `src/modules/authorization/infrastructure/seed-data.ts`
  - `scripts/seed-phase5b.ts`

<a id="T141"></a>
## T141 – Cập nhật tài liệu luồng RAG

- **Ngày / Phase:** 28/09 / 5A
- **Bằng chứng cần lưu:** Tài liệu
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Tài liệu
- **Điều kiện hoàn thành theo Timeline:** Khớp mã nguồn
- **Nội dung hồ sơ tái dựng:** Cập nhật thứ tự xử lý (kiểm tra quyền trước xếp hạng lại)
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
  - `docs/architecture/phase-5-enterprise-authorization.md`
  - `docs/roadmap/phase-5-plan.md`

<a id="T162"></a>
## T162 – Tổng hợp trạng thái tại mốc cắt báo cáo

- **Ngày / Phase:** 04/10 / Kết thúc
- **Bằng chứng cần lưu:** Tài liệu
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Bảng trạng thái; sổ bằng chứng
- **Điều kiện hoàn thành theo Timeline:** Khớp tài liệu dự án
- **Nội dung hồ sơ tái dựng:** Cập nhật bảng trạng thái (phần frozen, cổng chờ staging, 5C và 5D còn kế hoạch); kiểm tra không dùng cách diễn đạt production-ready; lập sổ bằng chứng kèm nhãn tái dựng
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/knowledge/application/parser.ts`
  - `src/modules/knowledge/application/chunker.ts`
  - `src/modules/knowledge/application/chunker.test.ts`
  - `src/modules/knowledge/infrastructure/parsers.ts`
  - `src/modules/knowledge/infrastructure/parsers.test.ts`
  - `src/modules/knowledge/infrastructure/docling-parser.ts`
  - `scripts/docling/parse_document.py`
  - `docs/architecture/docling-ingestion.md`

