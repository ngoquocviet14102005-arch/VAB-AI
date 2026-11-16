# Chỉ mục bằng chứng kỹ thuật

Chỉ mục này dẫn tới các artifact thật trong repository và các checkpoint Git đã xác minh.

<a id="T02"></a>
## T02 – Thiết kế token và wireframe

- **Ngày / Phase:** 14/08 / 1
- **Bằng chứng cần lưu:** docs/DESIGN_SYSTEM.md
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Token; wireframe
- **Điều kiện hoàn thành theo Timeline:** A đã xem và đồng ý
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

<a id="T03"></a>
## T03 – Thiết lập môi trường và cơ sở dữ liệu

- **Ngày / Phase:** 14/08 / 1
- **Bằng chứng cần lưu:** 0000_phase_1_foundation.sql
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Ứng dụng chạy cùng CSDL
- **Điều kiện hoàn thành theo Timeline:** Truy vấn thử thành công từ bản checkout mới
- **Artifact repository đã xác minh:**
  - `drizzle/0000_phase_1_foundation.sql`
  - `src/modules/database/schema.ts`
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

<a id="T05"></a>
## T05 – Khung bố cục và trang đăng nhập

- **Ngày / Phase:** 15/08 / 1
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Khung giao diện; trang đăng nhập
- **Điều kiện hoàn thành theo Timeline:** Hiển thị đúng ở desktop và 390px, không tràn ngang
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

<a id="T06"></a>
## T06 – Xác thực phía backend

- **Ngày / Phase:** 15/08 / 1
- **Bằng chứng cần lưu:** Mã xác thực
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Endpoint xác thực
- **Điều kiện hoàn thành theo Timeline:** Đăng nhập đúng nhận cookie, sai bị từ chối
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

<a id="T07"></a>
## T07 – Nối trang đăng nhập với xác thực

- **Ngày / Phase:** 17/08 / 1
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Luồng đăng nhập hoàn chỉnh
- **Điều kiện hoàn thành theo Timeline:** Đăng nhập và đăng xuất được trên trình duyệt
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

<a id="T08"></a>
## T08 – Lược đồ câu trả lời có cấu trúc

- **Ngày / Phase:** 17/08 / 1
- **Bằng chứng cần lưu:** Tệp lược đồ
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Lược đồ; dữ liệu mẫu
- **Điều kiện hoàn thành theo Timeline:** Dữ liệu mẫu qua kiểm tra lược đồ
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
  - `src/modules/ai/application/contracts.ts`

<a id="T11"></a>
## T11 – Tích hợp Phase 1

- **Ngày / Phase:** 18/08 / 1
- **Bằng chứng cần lưu:** README.md
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bản tích hợp
- **Điều kiện hoàn thành theo Timeline:** Luồng chạy thông suốt
- **Artifact repository đã xác minh:**
  - `drizzle/0000_phase_1_foundation.sql`
  - `src/modules/database/schema.ts`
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

<a id="T12"></a>
## T12 – Khung màn hình hội thoại

- **Ngày / Phase:** 18/08 / 1
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Khung hội thoại
- **Điều kiện hoàn thành theo Timeline:** Dữ liệu mẫu hiển thị đúng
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

<a id="T13"></a>
## T13 – Khung nhà cung cấp giả lập

- **Ngày / Phase:** 18/08 / 1
- **Bằng chứng cần lưu:** Mã nhà cung cấp
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Giao diện nhà cung cấp; nhà cung cấp giả lập
- **Điều kiện hoàn thành theo Timeline:** Trả về câu trả lời hợp lệ cho prompt thử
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
  - `src/modules/ai/application/contracts.ts`

<a id="T20"></a>
## T20 – Lược đồ tài liệu

- **Ngày / Phase:** 20/08 / 2
- **Bằng chứng cần lưu:** Tệp migration
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Lược đồ; migration
- **Điều kiện hoàn thành theo Timeline:** Migration áp dụng được
- **Artifact repository đã xác minh:**
  - `drizzle/0001_silent_mindworm.sql`
  - `drizzle/0002_many_wasp.sql`
  - `drizzle/0003_nosy_franklin_storm.sql`
  - `drizzle/0004_typical_groot.sql`
  - `drizzle/0005_familiar_speed_demon.sql`
  - `drizzle/0006_tiny_zodiak.sql`
  - `src/modules/database/schema.ts`
  - `src/app/api/auth/login/route.ts`
  - `src/app/api/auth/logout/route.ts`
  - `src/modules/auth/application/session.ts`
  - `src/modules/auth/application/session.test.ts`
  - `src/modules/auth/application/token.ts`

<a id="T23"></a>
## T23 – API tải lên và vùng cách ly

- **Ngày / Phase:** 21/08 / 2
- **Bằng chứng cần lưu:** Mã API
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Endpoint tải lên
- **Điều kiện hoàn thành theo Timeline:** File không hợp lệ bị từ chối; file hợp lệ tạo đủ ba bản ghi
- **Artifact repository đã xác minh:**
  - `src/app/api/auth/login/route.ts`
  - `src/app/api/auth/logout/route.ts`
  - `src/modules/auth/application/session.ts`
  - `src/modules/auth/application/session.test.ts`
  - `src/modules/auth/application/token.ts`
  - `src/modules/auth/infrastructure/credentials-provider.ts`
  - `src/proxy.ts`
  - `e2e/auth.spec.ts`
  - `src/app/api/documents/upload/route.ts`
  - `src/app/api/documents/route.ts`
  - `src/modules/documents/application/document-service.ts`
  - `src/modules/documents/application/document-repository.ts`

<a id="T24"></a>
## T24 – Giao diện tải lên và danh sách tài liệu

- **Ngày / Phase:** 22/08 / 2
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Giao diện tải lên
- **Điều kiện hoàn thành theo Timeline:** Tải lên được từ trình duyệt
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

<a id="T25"></a>
## T25 – Bộ phân tích tài liệu và bộ chạy job

- **Ngày / Phase:** 22/08 / 2
- **Bằng chứng cần lưu:** Mã phân tích
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ phân tích tài liệu
- **Điều kiện hoàn thành theo Timeline:** Tệp mẫu được phân tích thành khối
- **Artifact repository đã xác minh:**
  - `src/modules/knowledge/application/parser.ts`
  - `src/modules/knowledge/application/chunker.ts`
  - `src/modules/knowledge/application/chunker.test.ts`
  - `src/modules/knowledge/infrastructure/parsers.ts`
  - `src/modules/knowledge/infrastructure/parsers.test.ts`
  - `src/modules/knowledge/infrastructure/docling-parser.ts`
  - `scripts/docling/parse_document.py`
  - `docs/architecture/docling-ingestion.md`

<a id="T27"></a>
## T27 – Embedding

- **Ngày / Phase:** 24/08 / 2
- **Bằng chứng cần lưu:** Mã embedding
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Hàm embedding
- **Điều kiện hoàn thành theo Timeline:** Vector được lưu cho đoạn mẫu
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
  - `src/modules/ai/application/contracts.ts`

<a id="T28"></a>
## T28 – Chia đoạn theo cấu trúc

- **Ngày / Phase:** 24/08 / 2
- **Bằng chứng cần lưu:** Mã và test
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ chia đoạn
- **Điều kiện hoàn thành theo Timeline:** Test đạt trên tệp mẫu
- **Artifact repository đã xác minh:**
  - `src/modules/knowledge/application/parser.ts`
  - `src/modules/knowledge/application/chunker.ts`
  - `src/modules/knowledge/application/chunker.test.ts`
  - `src/modules/knowledge/infrastructure/parsers.ts`
  - `src/modules/knowledge/infrastructure/parsers.test.ts`
  - `src/modules/knowledge/infrastructure/docling-parser.ts`
  - `scripts/docling/parse_document.py`
  - `docs/architecture/docling-ingestion.md`

<a id="T29"></a>
## T29 – Kiểm tra hợp lệ form tải lên

- **Ngày / Phase:** 25/08 / 2
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Form có kiểm tra hợp lệ
- **Điều kiện hoàn thành theo Timeline:** Tệp sai bị chặn trước khi gửi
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

<a id="T31"></a>
## T31 – Vòng đời tài liệu

- **Ngày / Phase:** 25/08 / 2
- **Bằng chứng cần lưu:** Mã dịch vụ; migration
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Dịch vụ vòng đời
- **Điều kiện hoàn thành theo Timeline:** Kích hoạt lần hai thay thế lần một; ACTIVE trùng bị chặn
- **Artifact repository đã xác minh:**
  - `drizzle/0001_silent_mindworm.sql`
  - `drizzle/0002_many_wasp.sql`
  - `drizzle/0003_nosy_franklin_storm.sql`
  - `drizzle/0004_typical_groot.sql`
  - `drizzle/0005_familiar_speed_demon.sql`
  - `drizzle/0006_tiny_zodiak.sql`
  - `src/modules/database/schema.ts`
  - `src/app/api/auth/login/route.ts`
  - `src/app/api/auth/logout/route.ts`
  - `src/modules/auth/application/session.ts`
  - `src/modules/auth/application/session.test.ts`
  - `src/modules/auth/application/token.ts`

<a id="T33"></a>
## T33 – Giao diện chi tiết tài liệu

- **Ngày / Phase:** 26/08 / 2
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Trang chi tiết
- **Điều kiện hoàn thành theo Timeline:** Thao tác chạy đúng với T31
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

<a id="T42"></a>
## T42 – Truy xuất từ khóa

- **Ngày / Phase:** 29/08 / 3
- **Bằng chứng cần lưu:** Mã truy xuất
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Truy xuất từ khóa
- **Điều kiện hoàn thành theo Timeline:** Tìm đúng đoạn cho câu hỏi mẫu
- **Artifact repository đã xác minh:**
  - `src/app/api/auth/login/route.ts`
  - `src/app/api/auth/logout/route.ts`
  - `src/modules/auth/application/session.ts`
  - `src/modules/auth/application/session.test.ts`
  - `src/modules/auth/application/token.ts`
  - `src/modules/auth/infrastructure/credentials-provider.ts`
  - `src/proxy.ts`
  - `e2e/auth.spec.ts`
  - `src/modules/knowledge/application/parser.ts`
  - `src/modules/knowledge/application/chunker.ts`
  - `src/modules/knowledge/application/chunker.test.ts`
  - `src/modules/knowledge/infrastructure/parsers.ts`

<a id="T43"></a>
## T43 – Bộ che dữ liệu cá nhân ban đầu

- **Ngày / Phase:** 29/08 / 3
- **Bằng chứng cần lưu:** Mã bộ che
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ che dữ liệu
- **Điều kiện hoàn thành theo Timeline:** Dữ liệu mẫu được che; lỗi thì chặn
- **Artifact repository đã xác minh:**
  - `src/modules/ai/application/contracts.ts`
  - `src/modules/ai/application/config.ts`
  - `src/modules/ai/application/routing.ts`
  - `src/modules/ai/application/routing.test.ts`
  - `src/modules/ai/infrastructure/providers.ts`
  - `src/modules/ai/infrastructure/transport.ts`
  - `src/modules/conversations/application/response.ts`
  - `src/modules/conversations/domain/types.ts`
  - `src/modules/security/application/pii.ts`
  - `src/modules/security/application/pii-guard.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.ts`

<a id="T45"></a>
## T45 – Truy xuất vector và hợp nhất

- **Ngày / Phase:** 31/08 / 3
- **Bằng chứng cần lưu:** Mã truy xuất
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Truy xuất kết hợp
- **Điều kiện hoàn thành theo Timeline:** Test đạt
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

<a id="T48"></a>
## T48 – Giao diện câu trả lời có cấu trúc

- **Ngày / Phase:** 01/09 / 3
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Giao diện câu trả lời
- **Điều kiện hoàn thành theo Timeline:** Dữ liệu mẫu hiển thị đúng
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

<a id="T49"></a>
## T49 – Sinh câu trả lời có căn cứ

- **Ngày / Phase:** 01/09 / 3
- **Bằng chứng cần lưu:** Mã sinh câu trả lời
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Luồng sinh câu trả lời
- **Điều kiện hoàn thành theo Timeline:** Trả về cấu trúc hợp lệ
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

<a id="T51"></a>
## T51 – Nối luồng RAG

- **Ngày / Phase:** 03/09 / 3
- **Bằng chứng cần lưu:** Mã luồng
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Luồng RAG
- **Điều kiện hoàn thành theo Timeline:** Câu hỏi được trả lời đầu cuối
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

<a id="T52"></a>
## T52 – Trạng thái đang tải, rỗng, lỗi

- **Ngày / Phase:** 03/09 / 3
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Các trạng thái giao diện
- **Điều kiện hoàn thành theo Timeline:** Mỗi trạng thái hiển thị đúng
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

<a id="T53"></a>
## T53 – Kiểm tra trích dẫn

- **Ngày / Phase:** 03/09 / 3
- **Bằng chứng cần lưu:** Mã kiểm tra
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ kiểm tra trích dẫn
- **Điều kiện hoàn thành theo Timeline:** Trích dẫn giả bị loại trong test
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

<a id="T59"></a>
## T59 – Biểu ngữ mức căn cứ

- **Ngày / Phase:** 05/09 / 3
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Trạng thái giao diện
- **Điều kiện hoàn thành theo Timeline:** Mỗi trạng thái hiển thị đúng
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

<a id="T66"></a>
## T66 – Ngăn xem nguồn

- **Ngày / Phase:** 07/09 / 4
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Ngăn xem nguồn
- **Điều kiện hoàn thành theo Timeline:** Hiển thị đúng theo hợp đồng dữ liệu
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

<a id="T68"></a>
## T68 – Kiểm soát truy cập V1

- **Ngày / Phase:** 07/09 / 4
- **Bằng chứng cần lưu:** Mã truy cập
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Kiểm soát truy cập
- **Điều kiện hoàn thành theo Timeline:** Test cho phép và từ chối đạt
- **Artifact repository đã xác minh:**
  - `src/modules/security/application/pii.ts`
  - `src/modules/security/application/pii-guard.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`
  - `scripts/presidio/guard.py`

<a id="T70"></a>
## T70 – Bộ chuyển đổi nhà cung cấp

- **Ngày / Phase:** 08/09 / 4
- **Bằng chứng cần lưu:** Mã chuyển đổi
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ chuyển đổi
- **Điều kiện hoàn thành theo Timeline:** Test giả lập đạt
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

<a id="T71"></a>
## T71 – API nguồn và kiểm toán

- **Ngày / Phase:** 08/09 / 4
- **Bằng chứng cần lưu:** Mã API
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** API nguồn
- **Điều kiện hoàn thành theo Timeline:** Người không có quyền nhận 404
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

<a id="T73"></a>
## T73 – Bộ điều hướng ý định

- **Ngày / Phase:** 09/09 / 4
- **Bằng chứng cần lưu:** Mã điều hướng
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ điều hướng
- **Điều kiện hoàn thành theo Timeline:** Mỗi chế độ được điều hướng đúng trong test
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

<a id="T74"></a>
## T74 – Backend hồ sơ nghiệp vụ

- **Ngày / Phase:** 09/09 / 4
- **Bằng chứng cần lưu:** Mã dịch vụ; migration
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Dịch vụ hồ sơ
- **Điều kiện hoàn thành theo Timeline:** Test vòng đời đạt
- **Artifact repository đã xác minh:**
  - `drizzle/0001_silent_mindworm.sql`
  - `drizzle/0002_many_wasp.sql`
  - `drizzle/0003_nosy_franklin_storm.sql`
  - `drizzle/0004_typical_groot.sql`
  - `drizzle/0005_familiar_speed_demon.sql`
  - `drizzle/0006_tiny_zodiak.sql`
  - `src/modules/database/schema.ts`
  - `src/components/case-workspace.tsx`
  - `src/app/api/cases/route.ts`
  - `src/app/api/cases/[id]/route.ts`
  - `src/modules/cases/application/service.ts`
  - `src/modules/cases/application/policy.ts`

<a id="T75"></a>
## T75 – Giao diện hồ sơ nghiệp vụ

- **Ngày / Phase:** 09/09 / 4
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Giao diện hồ sơ
- **Điều kiện hoàn thành theo Timeline:** Hiển thị đúng theo hợp đồng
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

<a id="T76"></a>
## T76 – Nối hồ sơ và chế độ hội thoại

- **Ngày / Phase:** 10/09 / 4
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Luồng hồ sơ
- **Điều kiện hoàn thành theo Timeline:** Tạo và leo thang được hồ sơ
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

<a id="T77"></a>
## T77 – Tích hợp điều hướng

- **Ngày / Phase:** 10/09 / 4
- **Bằng chứng cần lưu:** Mã luồng
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Chat có điều hướng
- **Điều kiện hoàn thành theo Timeline:** Test đạt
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

<a id="T78"></a>
## T78 – Nhật ký kiểm toán

- **Ngày / Phase:** 10/09 / 4
- **Bằng chứng cần lưu:** Mã kiểm toán
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Nhật ký kiểm toán
- **Điều kiện hoàn thành theo Timeline:** Sự kiện được ghi nhận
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

<a id="T82"></a>
## T82 – Sửa lỗi và kiểm tra 390px

- **Ngày / Phase:** 11/09 / 4
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bản sửa
- **Điều kiện hoàn thành theo Timeline:** Không tràn ngang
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

<a id="T92"></a>
## T92 – Trạng thái theo chế độ hội thoại

- **Ngày / Phase:** 15/09 / 4.8
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Trạng thái giao diện
- **Điều kiện hoàn thành theo Timeline:** Mỗi trạng thái hiển thị đúng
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

<a id="T94"></a>
## T94 – Tích hợp Docling

- **Ngày / Phase:** 15/09 / 4.8B
- **Bằng chứng cần lưu:** parse_document.py
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ chuyển đổi Docling
- **Điều kiện hoàn thành theo Timeline:** Phân tích được tệp mẫu; quay về parser cũ khi lỗi
- **Artifact repository đã xác minh:**
  - `src/modules/knowledge/application/parser.ts`
  - `src/modules/knowledge/application/chunker.ts`
  - `src/modules/knowledge/application/chunker.test.ts`
  - `src/modules/knowledge/infrastructure/parsers.ts`
  - `src/modules/knowledge/infrastructure/parsers.test.ts`
  - `src/modules/knowledge/infrastructure/docling-parser.ts`
  - `scripts/docling/parse_document.py`
  - `docs/architecture/docling-ingestion.md`

<a id="T96"></a>
## T96 – Tích hợp BGE reranker

- **Ngày / Phase:** 16/09 / 4.8C
- **Bằng chứng cần lưu:** Mã bộ chuyển đổi
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ chuyển đổi xếp hạng lại
- **Điều kiện hoàn thành theo Timeline:** Xếp hạng lại được ứng viên mẫu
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

<a id="T101"></a>
## T101 – Tích hợp Presidio

- **Ngày / Phase:** 17/09 / 4.8D
- **Bằng chứng cần lưu:** Mã bộ che
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ che Presidio
- **Điều kiện hoàn thành theo Timeline:** Che được dữ liệu thử; lỗi thì chặn
- **Artifact repository đã xác minh:**
  - `src/modules/security/application/pii.ts`
  - `src/modules/security/application/pii-guard.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`
  - `scripts/presidio/guard.py`

<a id="T104"></a>
## T104 – Rà soát khả năng tiếp cận và 390px

- **Ngày / Phase:** 18/09 / 4.8
- **Bằng chứng cần lưu:** Mã giao diện
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bản sửa
- **Điều kiện hoàn thành theo Timeline:** Không tràn ngang ở 390px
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

<a id="T106"></a>
## T106 – Cổng quét ClamAV

- **Ngày / Phase:** 18/09 / 4.8E
- **Bằng chứng cần lưu:** Mã cổng quét
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Cổng quét
- **Điều kiện hoàn thành theo Timeline:** Lỗi quét làm dừng nạp tài liệu trong test
- **Artifact repository đã xác minh:**
  - `src/modules/security/application/pii.ts`
  - `src/modules/security/application/pii-guard.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`
  - `scripts/presidio/guard.py`

<a id="T110"></a>
## T110 – Cổng theo dõi Langfuse

- **Ngày / Phase:** 19/09 / 4.8F
- **Bằng chứng cần lưu:** langfuse-v1.md
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Cổng theo dõi; báo cáo
- **Điều kiện hoàn thành theo Timeline:** Lỗi theo dõi không ảnh hưởng hội thoại; bộ giả lập đạt
- **Artifact repository đã xác minh:**
  - `src/modules/security/application/pii.ts`
  - `src/modules/security/application/pii-guard.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`
  - `scripts/presidio/guard.py`
  - `src/modules/audit/application/audit-service.ts`
  - `src/modules/analytics/application/metrics.ts`
  - `src/modules/observability/application/observability.test.ts`
  - `src/modules/observability/infrastructure/langfuse-adapter.ts`

<a id="T111"></a>
## T111 – Bộ giả lập ClamAV

- **Ngày / Phase:** 19/09 / 4.8E
- **Bằng chứng cần lưu:** clamav-v1.1.md
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ giả lập; báo cáo
- **Điều kiện hoàn thành theo Timeline:** 14 ca chạy xong
- **Artifact repository đã xác minh:**
  - `src/modules/security/application/pii.ts`
  - `src/modules/security/application/pii-guard.ts`
  - `src/modules/security/application/provider-boundary.test.ts`
  - `src/modules/security/infrastructure/presidio-guard.ts`
  - `src/modules/security/infrastructure/presidio-guard.test.ts`
  - `src/modules/security/infrastructure/clamav-scanner.ts`
  - `src/modules/security/infrastructure/clamav-scanner.test.ts`
  - `scripts/presidio/guard.py`

<a id="T113"></a>
## T113 – Rà soát đóng băng AI Core v1

- **Ngày / Phase:** 20/09 / 4.8
- **Bằng chứng cần lưu:** 3e33e2c; ai-core-v1-final-audit.md
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bản đóng băng
- **Điều kiện hoàn thành theo Timeline:** Tiêu chí đạt
- **Artifact repository đã xác minh:**
  - `src/modules/audit/application/audit-service.ts`
  - `src/modules/analytics/application/metrics.ts`
  - `src/modules/observability/application/observability.test.ts`
  - `src/modules/observability/infrastructure/langfuse-adapter.ts`
  - `src/modules/observability/infrastructure/sanitizer.ts`
  - `e2e/interaction-audit.spec.ts`
  - `evaluation/runner.ts`
  - `evaluation/evaluation.test.ts`
  - `evaluation/dataset/golden-dataset-v1.json`
  - `evaluation/reports/baseline-v1.1.md`
  - `evaluation/reports/docling-v1.1.md`
  - `evaluation/reports/parser-comparison.md`
- **Checkpoint Git đã xác minh:**
  - `3e33e2c2c3da36df5a6bd495f818562b436aae41` — audit: freeze VAB Intelligence AI Core v1 — 2026-10-02T17:47:20+07:00

<a id="T119"></a>
## T119 – Hoàn thiện Master Spec

- **Ngày / Phase:** 22/09 / 5 Spec
- **Bằng chứng cần lưu:** a7aa22e; docs/architecture/phase-5-enterprise-authorization.md
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Master Spec frozen
- **Điều kiện hoàn thành theo Timeline:** Đã rà soát và ghi nhận
- **Artifact repository đã xác minh:**
  - `docs/architecture/phase-5-enterprise-authorization.md`
- **Checkpoint Git đã xác minh:**
  - `a7aa22e60d0aa948dcd28a2a4eb02b20ca352a8b` — docs: define Phase 5 enterprise authorization architecture — 2026-10-02T18:00:04+07:00

<a id="T120"></a>
## T120 – Thiết kế cổng ranh giới

- **Ngày / Phase:** 22/09 / 5 Spec
- **Bằng chứng cần lưu:** Mục trong đặc tả
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Định nghĩa cổng
- **Điều kiện hoàn thành theo Timeline:** A đã xem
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

<a id="T123"></a>
## T123 – Migration 0007

- **Ngày / Phase:** 23/09 / 5A
- **Bằng chứng cần lưu:** 0007_phase_5a_enterprise_authorization.sql
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Migration 0007
- **Điều kiện hoàn thành theo Timeline:** Không có câu lệnh phá hủy
- **Artifact repository đã xác minh:**
  - `drizzle/0007_phase_5a_enterprise_authorization.sql`
  - `src/modules/database/schema.ts`
  - `src/modules/knowledge/application/parser.ts`
  - `src/modules/knowledge/application/chunker.ts`
  - `src/modules/knowledge/application/chunker.test.ts`
  - `src/modules/knowledge/infrastructure/parsers.ts`
  - `src/modules/knowledge/infrastructure/parsers.test.ts`
  - `src/modules/knowledge/infrastructure/docling-parser.ts`
  - `scripts/docling/parse_document.py`
  - `docs/architecture/docling-ingestion.md`
  - `docs/architecture/phase-5-enterprise-authorization.md`
  - `docs/roadmap/phase-5-plan.md`

<a id="T127"></a>
## T127 – Engine bước 1–5

- **Ngày / Phase:** 24/09 / 5A
- **Bằng chứng cần lưu:** Mã engine
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Engine bước 1–5
- **Điều kiện hoàn thành theo Timeline:** Test đơn vị đạt
- **Artifact repository đã xác minh:**
  - `src/app/api/auth/login/route.ts`
  - `src/app/api/auth/logout/route.ts`
  - `src/modules/auth/application/session.ts`
  - `src/modules/auth/application/session.test.ts`
  - `src/modules/auth/application/token.ts`
  - `src/modules/auth/infrastructure/credentials-provider.ts`
  - `src/proxy.ts`
  - `e2e/auth.spec.ts`
  - `src/app/api/documents/upload/route.ts`
  - `src/app/api/documents/route.ts`
  - `src/modules/documents/application/document-service.ts`
  - `src/modules/documents/application/document-repository.ts`

<a id="T131"></a>
## T131 – Engine bước 6–10 và duyệt cây

- **Ngày / Phase:** 25/09 / 5A
- **Bằng chứng cần lưu:** Mã engine
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Engine hoàn chỉnh
- **Điều kiện hoàn thành theo Timeline:** Test đơn vị đạt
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

<a id="T134"></a>
## T134 – Bộ tiếp hợp tương thích V1/V2

- **Ngày / Phase:** 26/09 / 5A
- **Bằng chứng cần lưu:** Mã tiếp hợp
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bộ tiếp hợp
- **Điều kiện hoàn thành theo Timeline:** 50 test đạt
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

<a id="T135"></a>
## T135 – Mốc triển khai Phase 5A

- **Ngày / Phase:** 26/09 / 5A
- **Bằng chứng cần lưu:** dd06ceb; phase-5a-authorization-foundation.md
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Mốc triển khai
- **Điều kiện hoàn thành theo Timeline:** Bộ test đạt
- **Artifact repository đã xác minh:**
  - `src/modules/knowledge/application/parser.ts`
  - `src/modules/knowledge/application/chunker.ts`
  - `src/modules/knowledge/application/chunker.test.ts`
  - `src/modules/knowledge/infrastructure/parsers.ts`
  - `src/modules/knowledge/infrastructure/parsers.test.ts`
  - `src/modules/knowledge/infrastructure/docling-parser.ts`
  - `scripts/docling/parse_document.py`
  - `docs/architecture/docling-ingestion.md`
  - `docs/architecture/phase-5-enterprise-authorization.md`
  - `docs/roadmap/phase-5-plan.md`
  - `drizzle/0007_phase_5a_enterprise_authorization.sql`
  - `src/modules/authorization/domain/engine-v2.ts`
- **Checkpoint Git đã xác minh:**
  - `dd06ceba3e8049de12290468b72d1d30c222f834` — phase: add enterprise authorization foundation — 2026-10-02T18:20:31+07:00

<a id="T136"></a>
## T136 – Tích hợp runtime

- **Ngày / Phase:** 27/09 / 5A
- **Bằng chứng cần lưu:** Mã luồng
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Đường chạy đã tích hợp
- **Điều kiện hoàn thành theo Timeline:** Chạy được trên dữ liệu seed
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

<a id="T142"></a>
## T142 – Rà soát đóng băng Phase 5A

- **Ngày / Phase:** 28/09 / 5A
- **Bằng chứng cần lưu:** 7188f17
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bản đóng băng
- **Điều kiện hoàn thành theo Timeline:** Tiêu chí đạt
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
- **Checkpoint Git đã xác minh:**
  - `7188f1772a6c00660930da2131900756995b9dec` — phase: validate Authorization V2 runtime integration — 2026-10-02T20:01:36+07:00

<a id="T144"></a>
## T144 – Mô hình dữ liệu seed

- **Ngày / Phase:** 29/09 / 5B
- **Bằng chứng cần lưu:** Mã seed
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Mô hình seed
- **Điều kiện hoàn thành theo Timeline:** Số nút khớp
- **Artifact repository đã xác minh:**
  - `src/modules/ai/application/contracts.ts`
  - `src/modules/ai/application/config.ts`
  - `src/modules/ai/application/routing.ts`
  - `src/modules/ai/application/routing.test.ts`
  - `src/modules/ai/infrastructure/providers.ts`
  - `src/modules/ai/infrastructure/transport.ts`
  - `src/modules/conversations/application/response.ts`
  - `src/modules/conversations/domain/types.ts`
  - `docs/architecture/phase-5-enterprise-authorization.md`
  - `docs/roadmap/phase-5-plan.md`
  - `drizzle/0007_phase_5a_enterprise_authorization.sql`
  - `src/modules/authorization/domain/engine-v2.ts`

<a id="T148"></a>
## T148 – Seed idempotent

- **Ngày / Phase:** 30/09 / 5B
- **Bằng chứng cần lưu:** seed-phase5b.ts
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Tập lệnh seed
- **Điều kiện hoàn thành theo Timeline:** Không có bản ghi trùng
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

<a id="T159"></a>
## T159 – Rà soát đóng băng Phase 5B

- **Ngày / Phase:** 03/10 / 5B
- **Bằng chứng cần lưu:** bac1f4c
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Bản đóng băng
- **Điều kiện hoàn thành theo Timeline:** Tiêu chí đạt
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
- **Checkpoint Git đã xác minh:**
  - `bac1f4c1248a8c88cbd6db024db2a6055461235d` — phase: add VAB organization skeleton and KHDN pilot — 2026-10-02T21:11:56+07:00

<a id="T161"></a>
## T161 – Báo cáo Phase 5B

- **Ngày / Phase:** 03/10 / 5B
- **Bằng chứng cần lưu:** phase-5b-khdn-pilot.md
- **Phân loại audit:** EXISTING
- **Đầu ra theo Timeline:** Báo cáo
- **Điều kiện hoàn thành theo Timeline:** Khớp kết quả
- **Artifact repository đã xác minh:**
  - `drizzle/0000_phase_1_foundation.sql`
  - `src/modules/database/schema.ts`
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

