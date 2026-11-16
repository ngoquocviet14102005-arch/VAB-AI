# Hồ sơ bằng chứng kiểm thử

Đây là hồ sơ quản lý được chuẩn hóa và tái dựng từ Detailed Timeline, source code, Git history, test và tài liệu kỹ thuật hiện có.

## Lần chạy kiểm chứng hiện tại

Lần chạy `npm test` ngày 03/10/2026 là kiểm chứng hiện trạng checkout, không phải bằng chứng rằng kết quả lịch sử trong Timeline đã chạy đúng vào các ngày tái dựng. Log ghi nhận 306 test đạt, 59 test thất bại và 34 test bỏ qua; các lỗi chủ yếu liên quan kết nối CSDL bị chặn và môi trường Presidio cục bộ không khả dụng.

Tệp log: `current-verification/npm-test-2026-10-03.log`.

<a id="T04"></a>
## T04 – Chiến lược kiểm thử và bộ chạy test

- **Ngày / Phase:** 14/08 / 1
- **Bằng chứng cần lưu:** Ghi chú chiến lược
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Chiến lược; bộ chạy test
- **Điều kiện hoàn thành theo Timeline:** Bài test mẫu chạy đạt
- **Nội dung hồ sơ tái dựng:** Xác định các mức kiểm thử (đơn vị, tích hợp, đầu cuối) và nơi lưu bằng chứng nghiệm thu; cấu hình Vitest kèm một bài test mẫu; chọn Playwright cho kiểm thử đầu cuối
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

<a id="T09"></a>
## T09 – Tài khoản thử và test đơn vị xác thực

- **Ngày / Phase:** 17/08 / 1
- **Bằng chứng cần lưu:** Kết quả test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Tài khoản thử; test đơn vị
- **Điều kiện hoàn thành theo Timeline:** Test chạy đạt
- **Nội dung hồ sơ tái dựng:** Tạo tài khoản và phòng ban thử cho môi trường phát triển; viết test đơn vị cho trường hợp sai mật khẩu, cookie bị sửa, phiên hết hạn
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/auth/application/session.test.ts`
  - `e2e/auth.spec.ts`

<a id="T14"></a>
## T14 – Chạy test xác thực và kiểm tra 390px

- **Ngày / Phase:** 18/08 / 1
- **Bằng chứng cần lưu:** Nhật ký test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kết quả; danh sách lỗi
- **Điều kiện hoàn thành theo Timeline:** Mọi ca đã chạy và ghi nhận
- **Nội dung hồ sơ tái dựng:** Chạy các ca ở T10; kiểm tra thủ công 390px; ghi danh sách lỗi cho B và D
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `e2e/visual.spec.ts`
  - `src/modules/auth/application/session.test.ts`
  - `e2e/auth.spec.ts`

<a id="T15"></a>
## T15 – Sửa lỗi, test khói Playwright, duyệt giao diện

- **Ngày / Phase:** 19/08 / 1
- **Bằng chứng cần lưu:** Tệp test
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Giao diện đã sửa; test khói
- **Điều kiện hoàn thành theo Timeline:** Test khói đạt; có ghi chú duyệt
- **Artifact repository đã xác minh:**
  - `e2e/visual.spec.ts`
  - `src/modules/auth/application/session.test.ts`
  - `e2e/auth.spec.ts`

<a id="T16"></a>
## T16 – Sửa lỗi xác thực

- **Ngày / Phase:** 19/08 / 1
- **Bằng chứng cần lưu:** Kết quả test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Bản sửa lỗi
- **Điều kiện hoàn thành theo Timeline:** Test xác thực đạt
- **Nội dung hồ sơ tái dựng:** Sửa các lỗi xác thực từ T14; chạy lại test T09; bổ sung giới hạn tần suất truy cập lưu trong bộ nhớ nếu cần
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/auth/application/session.test.ts`
  - `e2e/auth.spec.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`

<a id="T21"></a>
## T21 – Tài liệu tổng hợp

- **Ngày / Phase:** 20/08 / 2
- **Bằng chứng cần lưu:** Danh sách tệp mẫu
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Bộ tệp mẫu
- **Điều kiện hoàn thành theo Timeline:** Bao phủ trường hợp hợp lệ và không hợp lệ
- **Nội dung hồ sơ tái dựng:** Soạn bộ tệp mẫu PDF, DOCX, XLSX, TXT gồm VAB-SOP-DIGITAL-042 (có tiêu đề và bảng), tệp nhiều trang, tệp quá cỡ, tệp sai magic bytes; lập danh sách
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

<a id="T26"></a>
## T26 – Ca kiểm thử nạp tài liệu

- **Ngày / Phase:** 22/08 / 2
- **Bằng chứng cần lưu:** Danh sách ca
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ca kiểm thử
- **Điều kiện hoàn thành theo Timeline:** D đã xem
- **Nội dung hồ sơ tái dựng:** Viết ca cho tệp hợp lệ, quá cỡ, sai magic bytes và chuyển trạng thái
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/documents/integration/phase2-database.test.ts`
  - `e2e/documents.spec.ts`

<a id="T30"></a>
## T30 – Bước embedding trong job

- **Ngày / Phase:** 25/08 / 2
- **Bằng chứng cần lưu:** Kết quả test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Bước embedding trong luồng
- **Điều kiện hoàn thành theo Timeline:** Tệp mẫu đạt INDEX_READY kèm vector
- **Nội dung hồ sơ tái dựng:** Thêm bước embedding sau chia đoạn; đặt trạng thái INDEX_READY; thử trên tài liệu mẫu
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/documents/integration/phase2-database.test.ts`
  - `e2e/documents.spec.ts`
  - `src/modules/knowledge/application/chunker.test.ts`
  - `src/modules/knowledge/infrastructure/parsers.test.ts`
  - `src/modules/rag/application/reranker.test.ts`
  - `src/modules/rag/application/security.test.ts`
  - `src/modules/rag/evaluation/rag-evaluation.test.ts`
  - `src/modules/rag/phase3-database.test.ts`

<a id="T34"></a>
## T34 – Kiểm thử tích hợp CSDL Phase 2

- **Ngày / Phase:** 26/08 / 2
- **Bằng chứng cần lưu:** Tệp test
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** 6 kiểm thử
- **Điều kiện hoàn thành theo Timeline:** Chạy được trên CSDL cục bộ
- **Artifact repository đã xác minh:**
  - `src/modules/documents/integration/phase2-database.test.ts`
  - `e2e/documents.spec.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`

<a id="T35"></a>
## T35 – Xem lại và sửa theo kiểm thử

- **Ngày / Phase:** 26/08 / 2
- **Bằng chứng cần lưu:** Commit
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bản sửa
- **Điều kiện hoàn thành theo Timeline:** T34 đạt
- **Artifact repository đã xác minh:**
  - `src/modules/knowledge/application/parser.ts`
  - `src/modules/knowledge/application/chunker.ts`
  - `src/modules/knowledge/application/chunker.test.ts`
  - `src/modules/knowledge/infrastructure/parsers.ts`
  - `src/modules/knowledge/infrastructure/parsers.test.ts`
  - `src/modules/knowledge/infrastructure/docling-parser.ts`
  - `scripts/docling/parse_document.py`
  - `docs/architecture/docling-ingestion.md`

<a id="T38"></a>
## T38 – Chạy test Phase 2

- **Ngày / Phase:** 27/08 / 2
- **Bằng chứng cần lưu:** Nhật ký test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kết quả
- **Điều kiện hoàn thành theo Timeline:** Đã ghi nhận
- **Nội dung hồ sơ tái dựng:** Chạy bộ test đơn vị và tích hợp; ghi lỗi
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/documents/integration/phase2-database.test.ts`
  - `e2e/documents.spec.ts`
  - `src/modules/knowledge/application/chunker.test.ts`
  - `src/modules/knowledge/infrastructure/parsers.test.ts`

<a id="T44"></a>
## T44 – Ca độ liên quan truy xuất

- **Ngày / Phase:** 29/08 / 3
- **Bằng chứng cần lưu:** Danh sách ca
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ca kiểm thử
- **Điều kiện hoàn thành theo Timeline:** C đã xem
- **Nội dung hồ sơ tái dựng:** Viết cặp câu hỏi và đoạn kỳ vọng từ bộ tài liệu mẫu
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/rag/application/reranker.test.ts`
  - `src/modules/rag/application/security.test.ts`
  - `src/modules/rag/evaluation/rag-evaluation.test.ts`
  - `src/modules/rag/phase3-database.test.ts`

<a id="T46"></a>
## T46 – Tích hợp bộ che vào luồng gọi

- **Ngày / Phase:** 31/08 / 3
- **Bằng chứng cần lưu:** Kết quả test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Luồng gọi có bảo vệ
- **Điều kiện hoàn thành theo Timeline:** Dữ liệu cá nhân gốc không xuất hiện trong đầu vào nhà cung cấp ở test
- **Nội dung hồ sơ tái dựng:** Áp dụng bộ che cho câu hỏi, lịch sử, đoạn ngữ cảnh trước khi gọi nhà cung cấp; test cho trường hợp che thành công và chặn khi lỗi
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/ai/application/routing.test.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`

<a id="T47"></a>
## T47 – Chạy ca truy xuất

- **Ngày / Phase:** 31/08 / 3
- **Bằng chứng cần lưu:** Nhật ký
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kết quả
- **Điều kiện hoàn thành theo Timeline:** Đã ghi nhận
- **Nội dung hồ sơ tái dựng:** Chạy T44 với T42 và T45; ghi các trường hợp sai
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/rag/application/reranker.test.ts`
  - `src/modules/rag/application/security.test.ts`
  - `src/modules/rag/evaluation/rag-evaluation.test.ts`
  - `src/modules/rag/phase3-database.test.ts`

<a id="T50"></a>
## T50 – Bộ ca golden đầu tiên

- **Ngày / Phase:** 01/09 / 3
- **Bằng chứng cần lưu:** Tệp ca
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ ca
- **Điều kiện hoàn thành theo Timeline:** C đã xem
- **Artifact repository đã xác minh:**
  - `src/modules/cases/application/policy.test.ts`
  - `src/modules/cases/phase4-database.test.ts`
  - `e2e/phase4.spec.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`
  - `evaluation/evaluation.test.ts`
  - `evaluation/reports/baseline-v1.1.md`
  - `evaluation/reports/docling-v1.1.md`
  - `evaluation/reports/parser-comparison.md`
  - `evaluation/reports/bge-v1.md`
  - `evaluation/reports/reranker-comparison.md`

<a id="T54"></a>
## T54 – Mở rộng ca golden

- **Ngày / Phase:** 03/09 / 3
- **Bằng chứng cần lưu:** Tệp ca
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ ca mở rộng
- **Điều kiện hoàn thành theo Timeline:** C đã xem
- **Artifact repository đã xác minh:**
  - `src/modules/auth/application/session.test.ts`
  - `e2e/auth.spec.ts`
  - `evaluation/evaluation.test.ts`
  - `evaluation/reports/baseline-v1.1.md`
  - `evaluation/reports/docling-v1.1.md`
  - `evaluation/reports/parser-comparison.md`
  - `evaluation/reports/bge-v1.md`
  - `evaluation/reports/reranker-comparison.md`
  - `evaluation/reports/presidio-v1.md`
  - `evaluation/reports/clamav-v1.1.md`
  - `evaluation/reports/langfuse-v1.md`
  - `evaluation/reports/ai-core-v1-final-audit.md`

<a id="T56"></a>
## T56 – Kiểm thử tích hợp Phase 3

- **Ngày / Phase:** 04/09 / 3
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ghi chú kiểm thử
- **Điều kiện hoàn thành theo Timeline:** Câu trả lời trích đúng đoạn
- **Nội dung hồ sơ tái dựng:** Đặt câu hỏi trên tài liệu mẫu đã nạp; kiểm tra trích dẫn và việc che dữ liệu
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

<a id="T58"></a>
## T58 – Chạy kiểm thử tích hợp và tập golden

- **Ngày / Phase:** 04/09 / 3
- **Bằng chứng cần lưu:** Nhật ký test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kết quả
- **Điều kiện hoàn thành theo Timeline:** Đã ghi nhận
- **Nội dung hồ sơ tái dựng:** Chạy luồng ở T56 và tập golden; ghi kết quả
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `evaluation/evaluation.test.ts`
  - `evaluation/reports/baseline-v1.1.md`
  - `evaluation/reports/docling-v1.1.md`
  - `evaluation/reports/parser-comparison.md`
  - `evaluation/reports/bge-v1.md`
  - `evaluation/reports/reranker-comparison.md`
  - `evaluation/reports/presidio-v1.md`
  - `evaluation/reports/clamav-v1.1.md`
  - `evaluation/reports/langfuse-v1.md`
  - `evaluation/reports/ai-core-v1-final-audit.md`

<a id="T60"></a>
## T60 – Đánh giá chất lượng truy xuất

- **Ngày / Phase:** 05/09 / 3
- **Bằng chứng cần lưu:** Bảng kết quả
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kết quả đánh giá
- **Điều kiện hoàn thành theo Timeline:** Số liệu được ghi lại
- **Nội dung hồ sơ tái dựng:** Chạy bộ câu hỏi mẫu; ghi tỷ lệ tìm đúng nguồn, thứ hạng và thời gian phản hồi; ghi nhận truy vấn chậm
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/knowledge/application/chunker.test.ts`
  - `src/modules/knowledge/infrastructure/parsers.test.ts`
  - `src/modules/rag/application/reranker.test.ts`
  - `src/modules/rag/application/security.test.ts`
  - `src/modules/rag/evaluation/rag-evaluation.test.ts`
  - `src/modules/rag/phase3-database.test.ts`
  - `src/modules/cases/application/policy.test.ts`
  - `src/modules/cases/phase4-database.test.ts`
  - `e2e/phase4.spec.ts`
  - `evaluation/evaluation.test.ts`
  - `evaluation/reports/baseline-v1.1.md`
  - `evaluation/reports/docling-v1.1.md`

<a id="T61"></a>
## T61 – Kiểm thử tích hợp CSDL Phase 3

- **Ngày / Phase:** 05/09 / 3
- **Bằng chứng cần lưu:** Tệp test
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** 12 kiểm thử
- **Điều kiện hoàn thành theo Timeline:** Đạt trên CSDL cục bộ
- **Artifact repository đã xác minh:**
  - `src/modules/rag/application/reranker.test.ts`
  - `src/modules/rag/application/security.test.ts`
  - `src/modules/rag/evaluation/rag-evaluation.test.ts`
  - `src/modules/rag/phase3-database.test.ts`

<a id="T72"></a>
## T72 – Ca kiểm thử nguồn và quyền

- **Ngày / Phase:** 08/09 / 4
- **Bằng chứng cần lưu:** Danh sách ca
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ca kiểm thử
- **Điều kiện hoàn thành theo Timeline:** D đã xem
- **Nội dung hồ sơ tái dựng:** Viết ca cho người được phép, không được phép, bị thu hồi quyền
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/cases/application/policy.test.ts`
  - `src/modules/cases/phase4-database.test.ts`
  - `e2e/phase4.spec.ts`
  - `evaluation/evaluation.test.ts`
  - `evaluation/reports/baseline-v1.1.md`
  - `evaluation/reports/docling-v1.1.md`
  - `evaluation/reports/parser-comparison.md`
  - `evaluation/reports/bge-v1.md`
  - `evaluation/reports/reranker-comparison.md`
  - `evaluation/reports/presidio-v1.md`
  - `evaluation/reports/clamav-v1.1.md`
  - `evaluation/reports/langfuse-v1.md`

<a id="T79"></a>
## T79 – Ca kiểm thử hồ sơ, kiểm toán, điều hướng

- **Ngày / Phase:** 10/09 / 4
- **Bằng chứng cần lưu:** Danh sách ca
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ca kiểm thử
- **Điều kiện hoàn thành theo Timeline:** D đã xem
- **Nội dung hồ sơ tái dựng:** Viết ca cho vòng đời hồ sơ, sự kiện kiểm toán, 7 chế độ
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/ai/application/routing.test.ts`
  - `src/modules/cases/application/policy.test.ts`
  - `src/modules/cases/phase4-database.test.ts`
  - `e2e/phase4.spec.ts`
  - `src/modules/observability/application/observability.test.ts`
  - `e2e/interaction-audit.spec.ts`

<a id="T83"></a>
## T83 – Kiểm thử tích hợp CSDL Phase 4

- **Ngày / Phase:** 11/09 / 4
- **Bằng chứng cần lưu:** Tệp test
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** 41 kiểm thử
- **Điều kiện hoàn thành theo Timeline:** Chạy được cục bộ
- **Artifact repository đã xác minh:**
  - `src/modules/cases/application/policy.test.ts`
  - `src/modules/cases/phase4-database.test.ts`
  - `e2e/phase4.spec.ts`
  - `src/modules/observability/application/observability.test.ts`
  - `e2e/interaction-audit.spec.ts`

<a id="T84"></a>
## T84 – Xử lý phát hiện từ kiểm thử

- **Ngày / Phase:** 11/09 / 4
- **Bằng chứng cần lưu:** Commit
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bản sửa
- **Điều kiện hoàn thành theo Timeline:** T83 đạt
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

<a id="T86"></a>
## T86 – Chạy bộ test Phase 4

- **Ngày / Phase:** 12/09 / 4
- **Bằng chứng cần lưu:** Nhật ký test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kết quả
- **Điều kiện hoàn thành theo Timeline:** Đã ghi nhận
- **Nội dung hồ sơ tái dựng:** Chạy test đơn vị, tích hợp, Playwright; ghi lỗi
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/cases/application/policy.test.ts`
  - `src/modules/cases/phase4-database.test.ts`
  - `e2e/phase4.spec.ts`
  - `src/modules/observability/application/observability.test.ts`
  - `e2e/interaction-audit.spec.ts`

<a id="T89"></a>
## T89 – Cổng đánh giá và nhãn trạng thái

- **Ngày / Phase:** 14/09 / 4.8
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Danh sách cổng
- **Điều kiện hoàn thành theo Timeline:** Đã xem
- **Nội dung hồ sơ tái dựng:** Xác định cổng đánh giá cho từng thành phần AI Core; thống nhất bộ nhãn (IMPLEMENTED, TESTED, REAL-RUNTIME-VALIDATED, NOT-LIVE-VALIDATED) để kết quả chỉ chạy trên bộ mô phỏng không bị báo cáo như kiểm chứng thật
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

<a id="T90"></a>
## T90 – Bộ chạy đo baseline

- **Ngày / Phase:** 14/09 / 4.8A
- **Bằng chứng cần lưu:** Mã bộ chạy
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ chạy đo
- **Điều kiện hoàn thành theo Timeline:** Chạy được trên ca mẫu
- **Artifact repository đã xác minh:**
  - `src/modules/ai/application/contracts.ts`
  - `src/modules/ai/application/config.ts`
  - `src/modules/ai/application/routing.ts`
  - `src/modules/ai/application/routing.test.ts`
  - `src/modules/ai/infrastructure/providers.ts`
  - `src/modules/ai/infrastructure/transport.ts`
  - `src/modules/conversations/application/response.ts`
  - `src/modules/conversations/domain/types.ts`
  - `src/modules/rag/application/answer.ts`
  - `src/modules/rag/application/embeddings.ts`
  - `src/modules/rag/application/retrieval.ts`
  - `src/modules/rag/application/scope.ts`

<a id="T91"></a>
## T91 – Bộ 34 ca golden

- **Ngày / Phase:** 14/09 / 4.8A
- **Bằng chứng cần lưu:** Tệp ca
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ golden
- **Điều kiện hoàn thành theo Timeline:** 34 ca đã được xem lại
- **Artifact repository đã xác minh:**
  - `src/modules/cases/application/policy.test.ts`
  - `src/modules/cases/phase4-database.test.ts`
  - `e2e/phase4.spec.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`
  - `evaluation/evaluation.test.ts`
  - `evaluation/reports/baseline-v1.1.md`
  - `evaluation/reports/docling-v1.1.md`
  - `evaluation/reports/parser-comparison.md`
  - `evaluation/reports/bge-v1.md`
  - `evaluation/reports/reranker-comparison.md`

<a id="T93"></a>
## T93 – Chạy baseline, chỉ số proxy, bộ chuyển đổi Ragas

- **Ngày / Phase:** 15/09 / 4.8A
- **Bằng chứng cần lưu:** baseline-v1.1.md; run_ragas.py
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Báo cáo baseline
- **Điều kiện hoàn thành theo Timeline:** Báo cáo nêu rõ proxy không phải Ragas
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
  - `evaluation/runner.ts`
  - `evaluation/evaluation.test.ts`

<a id="T97"></a>
## T97 – Rà soát kết quả baseline

- **Ngày / Phase:** 16/09 / 4.8A
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ghi chú rà soát
- **Điều kiện hoàn thành theo Timeline:** Sai lệch được ghi nhận
- **Nội dung hồ sơ tái dựng:** Kiểm tra thủ công một mẫu kết quả baseline; xác nhận cách diễn đạt trong báo cáo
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

<a id="T98"></a>
## T98 – Bộ ca xếp hạng lại

- **Ngày / Phase:** 16/09 / 4.8C
- **Bằng chứng cần lưu:** Tệp ca
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** 13 ca
- **Điều kiện hoàn thành theo Timeline:** Đã xem
- **Artifact repository đã xác minh:**
  - `src/modules/rag/application/reranker.test.ts`
  - `src/modules/rag/application/security.test.ts`
  - `src/modules/rag/evaluation/rag-evaluation.test.ts`
  - `src/modules/rag/phase3-database.test.ts`

<a id="T99"></a>
## T99 – Mở rộng kiểm thử đầu cuối

- **Ngày / Phase:** 17/09 / 4.8
- **Bằng chứng cần lưu:** Tệp test
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** 9 kịch bản
- **Điều kiện hoàn thành theo Timeline:** 9/9 đạt
- **Artifact repository đã xác minh:**
  - `e2e/visual.spec.ts`

<a id="T100"></a>
## T100 – Benchmark BGE

- **Ngày / Phase:** 17/09 / 4.8C
- **Bằng chứng cần lưu:** bge-v1.md; reranker-comparison.md
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Báo cáo benchmark
- **Điều kiện hoàn thành theo Timeline:** Số liệu được ghi lại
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
  - `src/modules/audit/application/audit-service.ts`
  - `src/modules/analytics/application/metrics.ts`

<a id="T102"></a>
## T102 – Bộ ca PII

- **Ngày / Phase:** 17/09 / 4.8D
- **Bằng chứng cần lưu:** Tệp ca
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** 24 ca
- **Điều kiện hoàn thành theo Timeline:** Đã xem
- **Artifact repository đã xác minh:**
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`

<a id="T105"></a>
## T105 – Benchmark Docling

- **Ngày / Phase:** 18/09 / 4.8B
- **Bằng chứng cần lưu:** docling-v1.1.md; parser-comparison.md
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Báo cáo benchmark
- **Điều kiện hoàn thành theo Timeline:** Số liệu được ghi lại
- **Artifact repository đã xác minh:**
  - `src/modules/knowledge/application/parser.ts`
  - `src/modules/knowledge/application/chunker.ts`
  - `src/modules/knowledge/application/chunker.test.ts`
  - `src/modules/knowledge/infrastructure/parsers.ts`
  - `src/modules/knowledge/infrastructure/parsers.test.ts`
  - `src/modules/knowledge/infrastructure/docling-parser.ts`
  - `scripts/docling/parse_document.py`
  - `docs/architecture/docling-ingestion.md`
  - `evaluation/runner.ts`
  - `evaluation/evaluation.test.ts`
  - `evaluation/dataset/golden-dataset-v1.json`
  - `evaluation/reports/baseline-v1.1.md`

<a id="T107"></a>
## T107 – Benchmark Presidio

- **Ngày / Phase:** 18/09 / 4.8D
- **Bằng chứng cần lưu:** presidio-v1.md
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Báo cáo
- **Điều kiện hoàn thành theo Timeline:** Số liệu được ghi lại
- **Artifact repository đã xác minh:**
  - `src/modules/security/application/pii.ts`
  - `src/modules/security/application/pii-guard.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`
  - `scripts/presidio/guard.py`
  - `evaluation/runner.ts`
  - `evaluation/evaluation.test.ts`
  - `evaluation/dataset/golden-dataset-v1.json`
  - `evaluation/reports/baseline-v1.1.md`

<a id="T108"></a>
## T108 – Bộ ca ClamAV

- **Ngày / Phase:** 18/09 / 4.8E
- **Bằng chứng cần lưu:** Tệp ca
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** 14 ca
- **Điều kiện hoàn thành theo Timeline:** Đã xem
- **Artifact repository đã xác minh:**
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`

<a id="T112"></a>
## T112 – Kiểm thử hồi quy toàn bộ

- **Ngày / Phase:** 19/09 / 4.8
- **Bằng chứng cần lưu:** Nhật ký test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Bản tổng hợp
- **Điều kiện hoàn thành theo Timeline:** Kết quả đầy đủ
- **Nội dung hồ sơ tái dựng:** Chạy test đơn vị, tích hợp, 34 ca golden, Playwright; tổng hợp kết quả (chạy sau T110 và T111 cùng ngày)
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `evaluation/evaluation.test.ts`
  - `evaluation/reports/baseline-v1.1.md`
  - `evaluation/reports/docling-v1.1.md`
  - `evaluation/reports/parser-comparison.md`
  - `evaluation/reports/bge-v1.md`
  - `evaluation/reports/reranker-comparison.md`
  - `evaluation/reports/presidio-v1.md`
  - `evaluation/reports/clamav-v1.1.md`
  - `evaluation/reports/langfuse-v1.md`
  - `evaluation/reports/ai-core-v1-final-audit.md`

<a id="T116"></a>
## T116 – Bảng tổng hợp nhãn trạng thái AI Core

- **Ngày / Phase:** 21/09 / 5 Spec
- **Bằng chứng cần lưu:** Bảng
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Bảng tổng hợp
- **Điều kiện hoàn thành theo Timeline:** A đã xem
- **Nội dung hồ sơ tái dựng:** Lập bảng tổng hợp kết quả và nhãn từ các báo cáo thành phần, để Master Spec không trộn kết quả mô phỏng với kiểm chứng thật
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
  - `evaluation/runner.ts`
  - `evaluation/evaluation.test.ts`
  - `evaluation/dataset/golden-dataset-v1.json`
  - `evaluation/reports/baseline-v1.1.md`

<a id="T118"></a>
## T118 – Danh sách kịch bản T01–T18

- **Ngày / Phase:** 21/09 / 5 Spec
- **Bằng chứng cần lưu:** Mục trong đặc tả
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Danh sách kịch bản
- **Điều kiện hoàn thành theo Timeline:** A đã xem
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

<a id="T124"></a>
## T124 – Ma trận test đơn vị

- **Ngày / Phase:** 23/09 / 5A
- **Bằng chứng cần lưu:** Ma trận
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ma trận
- **Điều kiện hoàn thành theo Timeline:** D đã xem
- **Nội dung hồ sơ tái dựng:** Lập ma trận kết quả kết thúc cho từng bước trong 10 bước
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

<a id="T128"></a>
## T128 – Kiểm tra migration và test bước 1–5

- **Ngày / Phase:** 24/09 / 5A
- **Bằng chứng cần lưu:** Kết quả test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kết quả; test
- **Điều kiện hoàn thành theo Timeline:** Không có câu lệnh phá hủy; test đạt
- **Nội dung hồ sơ tái dựng:** Quét SQL tìm câu lệnh phá hủy; áp dụng vào CSDL tạm; viết test bước 1–5 theo ma trận
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`
  - `src/modules/authorization/application/policy-loader.test.ts`
  - `src/modules/authorization/application/runtime-retrieval.test.ts`

<a id="T132"></a>
## T132 – Test bước 6–10

- **Ngày / Phase:** 25/09 / 5A
- **Bằng chứng cần lưu:** Tệp test
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Test
- **Điều kiện hoàn thành theo Timeline:** Đạt
- **Artifact repository đã xác minh:**
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`
  - `src/modules/authorization/application/policy-loader.test.ts`
  - `src/modules/authorization/application/runtime-retrieval.test.ts`

<a id="T133"></a>
## T133 – Bộ kiểm thử ranh giới

- **Ngày / Phase:** 26/09 / 5A
- **Bằng chứng cần lưu:** Mã kiểm thử
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ kiểm thử
- **Điều kiện hoàn thành theo Timeline:** Phát hiện được rò rỉ trong ca âm tính
- **Artifact repository đã xác minh:**
  - `src/modules/ai/application/contracts.ts`
  - `src/modules/ai/application/config.ts`
  - `src/modules/ai/application/routing.ts`
  - `src/modules/ai/application/routing.test.ts`
  - `src/modules/ai/infrastructure/providers.ts`
  - `src/modules/ai/infrastructure/transport.ts`
  - `src/modules/conversations/application/response.ts`
  - `src/modules/conversations/domain/types.ts`
  - `src/modules/rag/application/answer.ts`
  - `src/modules/rag/application/embeddings.ts`
  - `src/modules/rag/application/retrieval.ts`
  - `src/modules/rag/application/scope.ts`

<a id="T138"></a>
## T138 – Kiểm thử ranh giới

- **Ngày / Phase:** 27/09 / 5A
- **Bằng chứng cần lưu:** Nhật ký test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kết quả
- **Điều kiện hoàn thành theo Timeline:** Cả 5 cổng đạt
- **Nội dung hồ sơ tái dựng:** Chạy 5 kiểm thử: ranh giới bộ xếp hạng lại, ranh giới LLM, tách biệt quản trị viên, ưu tiên từ chối tường minh, giới hạn nhóm hạn chế (sau T136, T137 cùng ngày)
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/rag/application/reranker.test.ts`
  - `src/modules/rag/application/security.test.ts`
  - `src/modules/rag/evaluation/rag-evaluation.test.ts`
  - `src/modules/rag/phase3-database.test.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`
  - `src/modules/authorization/application/policy-loader.test.ts`
  - `src/modules/authorization/application/runtime-retrieval.test.ts`

<a id="T139"></a>
## T139 – Kiểm thử hồi quy giao diện

- **Ngày / Phase:** 27/09 / 5A
- **Bằng chứng cần lưu:** Nhật ký test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kết quả
- **Điều kiện hoàn thành theo Timeline:** Không có hồi quy
- **Nội dung hồ sơ tái dựng:** Chạy lại kiểm thử đầu cuối ở desktop và 390px sau tích hợp
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `e2e/visual.spec.ts`
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`
  - `src/modules/authorization/application/policy-loader.test.ts`
  - `src/modules/authorization/application/runtime-retrieval.test.ts`
  - `evaluation/evaluation.test.ts`
  - `evaluation/reports/baseline-v1.1.md`
  - `evaluation/reports/docling-v1.1.md`
  - `evaluation/reports/parser-comparison.md`
  - `evaluation/reports/bge-v1.md`
  - `evaluation/reports/reranker-comparison.md`
  - `evaluation/reports/presidio-v1.md`

<a id="T140"></a>
## T140 – Hồi quy golden và báo cáo 5A

- **Ngày / Phase:** 28/09 / 5A
- **Bằng chứng cần lưu:** phase-5a-runtime-validation.md
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Báo cáo
- **Điều kiện hoàn thành theo Timeline:** 34/34 không đổi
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
  - `evaluation/runner.ts`

<a id="T145"></a>
## T145 – Tài khoản và tài liệu mẫu

- **Ngày / Phase:** 29/09 / 5B
- **Bằng chứng cần lưu:** Danh sách
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Tài khoản; tài liệu mẫu
- **Điều kiện hoàn thành theo Timeline:** A đã xem
- **Nội dung hồ sơ tái dựng:** Soạn 8 tài khoản @demo.local và 7 tài liệu mẫu A–G (mức bảo mật tối thiểu, đơn vị sở hữu, chính sách, nhóm hạn chế)
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/security/application/pii.ts`
  - `src/modules/security/application/pii-guard.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`
  - `scripts/presidio/guard.py`
  - `docs/architecture/phase-5-enterprise-authorization.md`
  - `docs/roadmap/phase-5-plan.md`
  - `drizzle/0007_phase_5a_enterprise_authorization.sql`
  - `src/modules/authorization/domain/engine-v2.ts`

<a id="T147"></a>
## T147 – Ca truy xuất V2

- **Ngày / Phase:** 30/09 / 5B
- **Bằng chứng cần lưu:** Tệp ca
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ ca
- **Điều kiện hoàn thành theo Timeline:** E đã xem
- **Artifact repository đã xác minh:**
  - `src/modules/rag/application/reranker.test.ts`
  - `src/modules/rag/application/security.test.ts`
  - `src/modules/rag/evaluation/rag-evaluation.test.ts`
  - `src/modules/rag/phase3-database.test.ts`
  - `src/modules/cases/application/policy.test.ts`
  - `src/modules/cases/phase4-database.test.ts`
  - `e2e/phase4.spec.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`

<a id="T149"></a>
## T149 – Nạp tài liệu mẫu

- **Ngày / Phase:** 30/09 / 5B
- **Bằng chứng cần lưu:** Dữ liệu mẫu
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Dữ liệu đã nạp
- **Điều kiện hoàn thành theo Timeline:** Truy xuất được
- **Artifact repository đã xác minh:**
  - `drizzle/0001_silent_mindworm.sql`
  - `drizzle/0002_many_wasp.sql`
  - `drizzle/0003_nosy_franklin_storm.sql`
  - `drizzle/0004_typical_groot.sql`
  - `drizzle/0005_familiar_speed_demon.sql`
  - `drizzle/0006_tiny_zodiak.sql`
  - `src/modules/database/schema.ts`
  - `docs/architecture/phase-5-enterprise-authorization.md`
  - `docs/roadmap/phase-5-plan.md`
  - `drizzle/0007_phase_5a_enterprise_authorization.sql`
  - `src/modules/authorization/domain/engine-v2.ts`
  - `src/modules/authorization/domain/engine-v2.test.ts`

<a id="T150"></a>
## T150 – Kiểm thử trải nghiệm với tài khoản demo

- **Ngày / Phase:** 01/10 / 5B
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ghi chú trải nghiệm
- **Điều kiện hoàn thành theo Timeline:** Đã ghi nhận
- **Nội dung hồ sơ tái dựng:** Đăng nhập bằng vài tài khoản demo, quan sát kết quả hỏi đáp và ngăn nguồn, ghi nhận trải nghiệm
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

<a id="T151"></a>
## T151 – Test runtime trên CSDL

- **Ngày / Phase:** 01/10 / 5B
- **Bằng chứng cần lưu:** Tệp test
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bài test
- **Điều kiện hoàn thành theo Timeline:** Đạt
- **Artifact repository đã xác minh:**
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`
  - `src/modules/authorization/application/policy-loader.test.ts`
  - `src/modules/authorization/application/runtime-retrieval.test.ts`

<a id="T152"></a>
## T152 – Kiểm tra ranh giới V2

- **Ngày / Phase:** 01/10 / 5B
- **Bằng chứng cần lưu:** Nhật ký test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kết quả
- **Điều kiện hoàn thành theo Timeline:** Số đếm bằng 0
- **Nội dung hồ sơ tái dựng:** Chạy truy xuất theo tài khoản có bộ theo dõi; xác nhận 0 đoạn trái phép tới BGE (V1, V2) và tới nhà cung cấp (sau T151 cùng ngày)
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/ai/application/routing.test.ts`
  - `src/modules/rag/application/reranker.test.ts`
  - `src/modules/rag/application/security.test.ts`
  - `src/modules/rag/evaluation/rag-evaluation.test.ts`
  - `src/modules/rag/phase3-database.test.ts`
  - `src/modules/observability/application/observability.test.ts`
  - `e2e/interaction-audit.spec.ts`
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`
  - `src/modules/authorization/application/policy-loader.test.ts`
  - `src/modules/authorization/application/runtime-retrieval.test.ts`

<a id="T153"></a>
## T153 – Kịch bản T01–T18

- **Ngày / Phase:** 01/10 / 5B
- **Bằng chứng cần lưu:** engine-v2-scenarios.test.ts
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ kịch bản
- **Điều kiện hoàn thành theo Timeline:** 18 kịch bản đạt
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

<a id="T155"></a>
## T155 – Chạy lại seed

- **Ngày / Phase:** 02/10 / 5B
- **Bằng chứng cần lưu:** Nhật ký
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kết quả
- **Điều kiện hoàn thành theo Timeline:** Không có bản ghi trùng
- **Nội dung hồ sơ tái dựng:** Chạy lại seed; xác nhận 0 bản ghi trùng; 26 + 6 nút
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`
  - `src/modules/authorization/application/policy-loader.test.ts`
  - `src/modules/authorization/application/runtime-retrieval.test.ts`

<a id="T156"></a>
## T156 – Chạy lại Playwright

- **Ngày / Phase:** 02/10 / 5B
- **Bằng chứng cần lưu:** Nhật ký test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kết quả
- **Điều kiện hoàn thành theo Timeline:** 9/9 đạt
- **Nội dung hồ sơ tái dựng:** Chạy lại kiểm thử đầu cuối
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `e2e/visual.spec.ts`
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`
  - `src/modules/authorization/application/policy-loader.test.ts`
  - `src/modules/authorization/application/runtime-retrieval.test.ts`

<a id="T157"></a>
## T157 – Hồi quy golden dưới V2

- **Ngày / Phase:** 02/10 / 5B
- **Bằng chứng cần lưu:** Báo cáo
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kết quả
- **Điều kiện hoàn thành theo Timeline:** 34/34
- **Nội dung hồ sơ tái dựng:** Chạy lại 34 ca golden trên đường V2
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
  - `evaluation/runner.ts`

<a id="T158"></a>
## T158 – Hồi quy toàn bộ và kiểm tra chất lượng

- **Ngày / Phase:** 02/10 / 5B
- **Bằng chứng cần lưu:** Nhật ký test
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kết quả chất lượng
- **Điều kiện hoàn thành theo Timeline:** 368 định nghĩa, 319 đạt, 49 bỏ qua; kiểm tra sạch
- **Nội dung hồ sơ tái dựng:** Chạy T01–T18, golden, toàn bộ bộ test, typecheck, ESLint, Prettier
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `src/modules/authorization/domain/engine-v2.test.ts`
  - `src/modules/authorization/domain/engine-v2-scenarios.test.ts`
  - `src/modules/authorization/application/policy-loader.test.ts`
  - `src/modules/authorization/application/runtime-retrieval.test.ts`
  - `evaluation/evaluation.test.ts`
  - `evaluation/reports/baseline-v1.1.md`
  - `evaluation/reports/docling-v1.1.md`
  - `evaluation/reports/parser-comparison.md`
  - `evaluation/reports/bge-v1.md`
  - `evaluation/reports/reranker-comparison.md`
  - `evaluation/reports/presidio-v1.md`
  - `evaluation/reports/clamav-v1.1.md`

