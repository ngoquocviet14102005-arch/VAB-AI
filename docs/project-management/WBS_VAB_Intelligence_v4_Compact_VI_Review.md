# VAB Intelligence WBS v4 – Vietnamese Compact Review

> Vietnamese-language review version of the approved compact WBS layout. Geometry, hierarchy, connectors, process bars, WBS codes, task counts and hours are unchanged.

## Phase terminology

| WBS | English | Vietnamese |
|---|---|---|
| 1.0 | Phase 1 – Foundation | Nền tảng |
| 2.0 | Phase 2 – Document Ingestion & Management | Tiếp nhận và quản lý tài liệu |
| 3.0 | Phase 3 – RAG, AI, Chat & Citations | RAG, AI, hội thoại và trích dẫn nguồn |
| 4.0 | Phase 4 – Cases, Source Viewer, Knowledge Search & AI Core Baseline | Hồ sơ, xem nguồn, tìm kiếm tri thức và nền tảng AI Core |
| 5.0 | Phase 5 – Enterprise Authorization | Phân quyền doanh nghiệp |
| 6.0 | Phase 6 – Security Hardening & Evaluation | Tăng cường bảo mật và đánh giá |
| 7.0 | Phase 7 – Visual Polish & Demo Readiness | Hoàn thiện giao diện và sẵn sàng demo |

## Work Package terminology

| WBS | Source label | Vietnamese label |
|---|---|---|
| 1.1 | Project Planning & Technical Foundation | Lập kế hoạch dự án và nền tảng kỹ thuật |
| 1.2 | Authentication | Xác thực |
| 1.3 | Initial Product Interface | Giao diện sản phẩm ban đầu |
| 1.4 | Integration, Documentation & Phase Close | Tích hợp, tài liệu và kết thúc giai đoạn |
| 2.1 | Planning & Document Model | Lập kế hoạch và mô hình tài liệu |
| 2.2 | Upload & Validation | Tải lên và xác thực |
| 2.3 | Parsing, Chunking & Embeddings | Phân tích, chia đoạn và embedding |
| 2.4 | Document Lifecycle & Interface | Vòng đời tài liệu và giao diện |
| 2.5 | Integration, Testing & Phase Close | Tích hợp, kiểm thử và kết thúc giai đoạn |
| 3.1 | RAG Planning & Evaluation Dataset | Lập kế hoạch RAG và bộ dữ liệu đánh giá |
| 3.2 | Retrieval Pipeline | Quy trình truy xuất |
| 3.3 | Privacy & Grounded Generation | Bảo mật dữ liệu và sinh câu trả lời có căn cứ |
| 3.4 | Chat, Citations & Conversation UX | Hội thoại, trích dẫn nguồn và trải nghiệm UX |
| 3.5 | Integration, Evaluation & Phase Close | Tích hợp, đánh giá và kết thúc giai đoạn |
| 4.1 | Product UI v1 Freeze | Chốt giao diện sản phẩm v1 |
| 4.2 | Core & Knowledge Search | Chức năng lõi và tìm kiếm tri thức |
| 4.3 | UX & Visual Polish | Hoàn thiện UX và giao diện |
| 4.4 | OpenAI Resilience | Khả năng dự phòng OpenAI |
| 4.5 | Gemini Routing | Định tuyến Gemini |
| 4.6 | Evaluation & AI Core Freeze | Đánh giá và chốt AI Core |
| 4.7 | Adaptive Conversation Modes | Chế độ hội thoại thích ứng |
| 5.1 | Master Specification | Đặc tả tổng thể |
| 5.2 | Authorization Foundation | Nền tảng phân quyền |
| 5.3 | KHDN Pilot | Thử nghiệm KHDN |
| 5.4 | Permission Administration | Quản trị phân quyền |
| 5.5 | Secure Temporary Delegation | Ủy quyền tạm thời an toàn |
| 5.6 | Final Phase 5 Audit | Kiểm toán cuối Giai đoạn 5 |
| 6.1 | Phạm vi và baseline | Phạm vi và đường cơ sở |
| 6.2 | Mô hình đe dọa và cấu hình | Mô hình đe dọa và cấu hình *(retained)* |
| 6.3 | Phân quyền và đối kháng | Phân quyền và đối kháng *(retained)* |
| 6.4 | Quan sát và audit | Quan sát và kiểm toán |
| 6.5 | Quyền riêng tư và PII | Quyền riêng tư và PII *(retained)* |
| 6.6 | Quét mã độc | Quét mã độc *(retained)* |
| 6.7 | Cứng hóa ứng dụng cục bộ | Tăng cường bảo mật ứng dụng cục bộ |
| 6.8 | Hợp nhất kiểm thử | Hợp nhất kiểm thử *(retained)* |
| 6.9 | Đánh giá | Đánh giá *(retained)* |
| 6.10 | Giới hạn và quyết định | Giới hạn và quyết định *(retained)* |
| 6.11 | Báo cáo và gate | Báo cáo và cổng kiểm soát |
| 7.1 | Phạm vi | Phạm vi *(retained)* |
| 7.2 | UX và trạng thái | UX và trạng thái *(retained)* |
| 7.3 | Kiểm thử và hồi quy | Kiểm thử và hồi quy *(retained)* |
| 7.4 | Tiếp cận | Khả năng tiếp cận |
| 7.5 | Responsive và hiệu năng | Responsive và hiệu năng *(retained)* |
| 7.6 | Demo | Demo *(retained)* |
| 7.7 | Tài liệu và bàn giao | Tài liệu và bàn giao *(retained)* |
| 7.8 | Thuyết trình | Thuyết trình *(retained)* |
| 7.9 | Rà soát và đóng dự án | Rà soát và đóng dự án *(retained)* |

## Management milestone terminology

| English | Vietnamese |
|---|---|
| MANAGEMENT MILESTONE | MỐC QUẢN LÝ DỰ ÁN |
| T221 – Reporting Status Date | T221 – Mốc ngày trạng thái báo cáo |
| Outside Phase hierarchy | Ngoài cấu trúc các giai đoạn |

## Intentionally retained technical terms

- `VAB Intelligence`, WBS codes, task counts, hours, `P1`–`P7`, `T221`, `RE`, `RAG`, `AI`, `UI`, `UX`, `PII`, `KHDN`, `OpenAI`, `Gemini`, `embedding`, `Responsive`, and `Demo` are retained because they are established product, evidence, acronym, or software-project terms.

## Reconciliation

- 1 root; 7 Phase nodes; 47 Work Package nodes.
- Phase work: 282 Tasks / 608.5h.
- T221: 2.5h / RE, outside the Phase hierarchy.
- Project total: 283 Tasks / 611.0h.
- Process overlay: Initiating P1; Planning P1–P3; Executing P2–P7; Monitoring & Control P1–P7; Closing P7.
