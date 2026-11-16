# Hồ sơ kiến trúc và quyết định

Đây là hồ sơ quản lý được chuẩn hóa và tái dựng từ Detailed Timeline, source code, Git history, test và tài liệu kỹ thuật hiện có.

<a id="T32"></a>
## T32 – Rà soát kiến trúc nạp tài liệu

- **Ngày / Phase:** 26/08 / 2
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ghi chú rà soát
- **Điều kiện hoàn thành theo Timeline:** Lệch so với kế hoạch được ghi nhận
- **Nội dung hồ sơ tái dựng:** Rà soát sơ đồ trạng thái và ranh giới quarantine, vùng đã duyệt, vùng đã xử lý so với kế hoạch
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

<a id="T41"></a>
## T41 – Phiên thiết kế kiến trúc RAG

- **Ngày / Phase:** 29/08 / 3
- **Bằng chứng cần lưu:** Ghi chú kiến trúc
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ghi chú giao diện
- **Điều kiện hoàn thành theo Timeline:** C và D đã xem
- **Nội dung hồ sơ tái dựng:** Chốt thứ tự xử lý (phân tích câu hỏi, giới hạn ứng viên, tìm kiếm, kiểm tra quyền, xếp hạng lại, chuẩn bị ngữ cảnh, che dữ liệu, gọi nhà cung cấp, kiểm tra trích dẫn) và giao diện giữa các khối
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

<a id="T65"></a>
## T65 – Phiên thiết kế Phase 4

- **Ngày / Phase:** 07/09 / 4
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Kế hoạch Phase 4
- **Điều kiện hoàn thành theo Timeline:** Đã xem
- **Nội dung hồ sơ tái dựng:** Xác nhận quy tắc truy cập V1 (phòng ban, vai trò, mức phân loại), cách xem nguồn, danh sách sự kiện hồ sơ và kiểm toán, các chế độ hội thoại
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

<a id="T67"></a>
## T67 – Thiết kế cổng nhà cung cấp mô hình

- **Ngày / Phase:** 07/09 / 4
- **Bằng chứng cần lưu:** Ghi chú thiết kế
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Bản thiết kế
- **Điều kiện hoàn thành theo Timeline:** D đã xem
- **Nội dung hồ sơ tái dựng:** Thiết kế cổng chung cho nhà cung cấp giả lập, HTTP tương thích, OpenAI, Gemini; cấu hình bằng biến môi trường; ràng buộc embedding 1536 chiều
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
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

<a id="T115"></a>
## T115 – Yêu cầu phân quyền và thứ tự ưu tiên

- **Ngày / Phase:** 21/09 / 5 Spec
- **Bằng chứng cần lưu:** Bản nháp
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Bản nháp đặc tả
- **Điều kiện hoàn thành theo Timeline:** D đã xem
- **Nội dung hồ sơ tái dựng:** Soạn UserAccessPrincipalV2, DocumentAccessPolicyV2, các phạm vi (SELF, ORG_UNIT, SELF_AND_DESCENDANTS, EXPLICIT, BANK_WIDE), nhóm hạn chế, chuỗi ưu tiên 10 bước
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

<a id="T117"></a>
## T117 – Bản nháp lược đồ đích

- **Ngày / Phase:** 21/09 / 5 Spec
- **Bằng chứng cần lưu:** Bản nháp
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Bản nháp
- **Điều kiện hoàn thành theo Timeline:** Khả thi với bảng hiện có
- **Nội dung hồ sơ tái dựng:** Phác thảo bảng cây đơn vị, chức vụ, vai trò chức năng, gán người dùng, chính sách tài liệu, ngoại lệ, nhóm hạn chế; đối chiếu với bảng Phase 4
- **Giới hạn:** Không xác nhận cuộc họp, chữ ký, phê duyệt hay thời điểm tạo lịch sử. Ngày và thời lượng giữ nguyên như nguồn Claude và mang mức RE khi Timeline ghi RE.
- **Artifact repository đã xác minh:**
  - `drizzle/0001_silent_mindworm.sql`
  - `drizzle/0002_many_wasp.sql`
  - `drizzle/0003_nosy_franklin_storm.sql`
  - `drizzle/0004_typical_groot.sql`
  - `drizzle/0005_familiar_speed_demon.sql`
  - `drizzle/0006_tiny_zodiak.sql`
  - `src/modules/database/schema.ts`
  - `src/modules/knowledge/application/parser.ts`
  - `src/modules/knowledge/application/chunker.ts`
  - `src/modules/knowledge/application/chunker.test.ts`
  - `src/modules/knowledge/infrastructure/parsers.ts`
  - `src/modules/knowledge/infrastructure/parsers.test.ts`

<a id="T121"></a>
## T121 – Thống nhất giao diện

- **Ngày / Phase:** 23/09 / 5A
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Ghi chú giao diện
- **Điều kiện hoàn thành theo Timeline:** C và D thống nhất
- **Nội dung hồ sơ tái dựng:** Chốt đầu vào, đầu ra, mã lý do của evaluateAuthorizationV2(); hợp đồng bộ tương thích V1/V2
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
  - `docs/architecture/phase-5-enterprise-authorization.md`

<a id="T143"></a>
## T143 – Xác định khung và nhánh thử nghiệm

- **Ngày / Phase:** 29/09 / 5B
- **Bằng chứng cần lưu:** Ghi chú
- **Phân loại audit:** MANAGEMENT_RECORD
- **Đầu ra theo Timeline:** Danh sách nút
- **Điều kiện hoàn thành theo Timeline:** D đã xem
- **Nội dung hồ sơ tái dựng:** Lấy danh sách 26 nút chính thức và 6 nút thử nghiệm từ Master Spec; xác định quy tắc: nút PILOT_DEMO là dữ liệu thử nghiệm, không phải đơn vị thực của VietABank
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

