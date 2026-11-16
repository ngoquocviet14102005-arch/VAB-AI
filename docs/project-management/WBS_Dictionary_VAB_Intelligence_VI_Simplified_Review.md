# Bảng: Từ điển WBS dự án VAB Intelligence

**VAB Intelligence Simplified WBS Dictionary – REVIEW**

**Gốc WBS:** 0.0 VAB Intelligence.

Bảng mô tả 7 giai đoạn Level 1 và 47 gói công việc Level 2. Mốc quản lý T221 nằm ngoài cấu trúc WBS và không được đưa vào bảng.

| Level | Mã WBS | Tên công việc | Mô tả | Vai trò thực hiện |
|---|---|---|---|---|
| Level 1 | 1.0 | Giai đoạn 1 – Nền tảng | Thiết lập nền tảng kỹ thuật ban đầu cho VAB Intelligence, bao gồm môi trường phát triển, xác thực, giao diện cơ bản và cơ chế tích hợp cần thiết để hình thành đường cơ sở cho các giai đoạn tiếp theo. | Cả nhóm |
| Level 2 | 1.1 | Lập kế hoạch dự án và nền tảng kỹ thuật | Xác lập hướng triển khai và nền tảng kỹ thuật ban đầu của dự án, bao gồm môi trường phát triển, cơ sở dữ liệu, chiến lược kiểm thử, cấu trúc phản hồi AI và khung nhà cung cấp mô hình phục vụ phát triển và kiểm thử. | AI/RAG + BE/SEC |
| Level 2 | 1.2 | Xác thực | Xây dựng cơ chế đăng nhập, quản lý phiên và tài khoản kiểm thử; kiểm tra các trường hợp xác thực hợp lệ, không hợp lệ và xử lý lỗi liên quan trước khi tích hợp với giao diện. | BE/SEC + QA/DOC |
| Level 2 | 1.3 | Giao diện sản phẩm ban đầu | Thiết kế cấu trúc giao diện ban đầu của VAB Intelligence, gồm design token, wireframe, trang đăng nhập, bố cục ứng dụng và màn hình hội thoại; bảo đảm hiển thị phù hợp trên desktop và màn hình 390px. | FE/UX |
| Level 2 | 1.4 | Tích hợp, tài liệu và kết thúc giai đoạn | Tích hợp các thành phần của giai đoạn nền tảng thành luồng chạy thống nhất, hoàn thiện hướng dẫn sử dụng và tài liệu kỹ thuật, đồng thời rà soát điều kiện kết thúc giai đoạn. | PM + QA/DOC |
| Level 1 | 2.0 | Giai đoạn 2 – Tiếp nhận và quản lý tài liệu | Xây dựng chuỗi tiếp nhận và quản lý tài liệu từ tải lên, kiểm tra hợp lệ, phân tích nội dung, chia đoạn và embedding đến quản lý vòng đời tài liệu trong hệ thống. | Cả nhóm |
| Level 2 | 2.1 | Lập kế hoạch và mô hình tài liệu | Xác định kế hoạch tiếp nhận tài liệu và mô hình dữ liệu tương ứng, gồm lược đồ, migration, bộ tệp mẫu và cách tổ chức công việc để chuẩn bị cho luồng xử lý tài liệu. | BE/SEC + PM |
| Level 2 | 2.2 | Tải lên và xác thực | Xây dựng API và giao diện tải tài liệu, kết hợp vùng cách ly và kiểm tra định dạng, kích thước, nội dung đầu vào nhằm từ chối tệp không hợp lệ trước khi xử lý sâu hơn. | FE/UX + BE/SEC |
| Level 2 | 2.3 | Phân tích, chia đoạn và embedding | Triển khai luồng phân tích tài liệu, chia đoạn theo cấu trúc và tạo embedding để biến nội dung đầu vào thành các đơn vị có thể lập chỉ mục và truy xuất. | BE/SEC + AI/RAG |
| Level 2 | 2.4 | Vòng đời tài liệu và giao diện | Quản lý trạng thái và phiên bản tài liệu trong suốt vòng đời, đồng thời cung cấp giao diện chi tiết để người dùng theo dõi và thao tác với tài liệu đã tiếp nhận. | FE/UX + BE/SEC |
| Level 2 | 2.5 | Tích hợp, kiểm thử và kết thúc giai đoạn | Tích hợp toàn bộ luồng tiếp nhận tài liệu, thực hiện kiểm thử cơ sở dữ liệu và kiểm thử chức năng, xử lý sai lệch, cập nhật tài liệu và rà soát kết thúc giai đoạn. | QA/DOC + PM |
| Level 1 | 3.0 | Giai đoạn 3 – RAG, AI, hội thoại và trích dẫn nguồn | Hình thành năng lực RAG có căn cứ, kết hợp truy xuất, bảo vệ dữ liệu cá nhân, sinh câu trả lời, hội thoại và trích dẫn nguồn để hỗ trợ người dùng khai thác tri thức. | Cả nhóm |
| Level 2 | 3.1 | Lập kế hoạch RAG và bộ dữ liệu đánh giá | Xây dựng kế hoạch đánh giá RAG và bộ dữ liệu câu hỏi chuẩn, gồm các ca truy xuất, tập golden và tiêu chí đo chất lượng để làm cơ sở so sánh các cấu hình truy xuất. | QA/DOC + AI/RAG |
| Level 2 | 3.2 | Quy trình truy xuất | Phát triển quy trình truy xuất kết hợp từ khóa và vector, hợp nhất kết quả, chạy các ca kiểm thử và kiểm chứng khả năng tìm đúng đoạn nội dung trên cơ sở dữ liệu cục bộ. | AI/RAG + QA/DOC |
| Level 2 | 3.3 | Bảo mật dữ liệu và sinh câu trả lời có căn cứ | Bảo vệ dữ liệu cá nhân trước khi gọi mô hình và xây dựng cơ chế sinh câu trả lời có căn cứ từ nội dung truy xuất; luồng phải chặn an toàn khi bước bảo vệ hoặc kiểm tra thất bại. | BE/SEC + AI/RAG |
| Level 2 | 3.4 | Hội thoại, trích dẫn nguồn và trải nghiệm UX | Cung cấp trải nghiệm hội thoại có cấu trúc với trạng thái tải, lỗi và rỗng; kiểm tra trích dẫn, hiển thị mức căn cứ, lưu hội thoại, phản hồi và xử lý tệp đính kèm theo chính sách. | FE/UX + BE/SEC |
| Level 2 | 3.5 | Tích hợp, đánh giá và kết thúc giai đoạn | Tích hợp các thành phần RAG và hội thoại, chạy kiểm thử với tập golden, tinh chỉnh khi cần, ghi nhận kết quả và hoàn thiện tài liệu cùng rà soát kết thúc giai đoạn. | PM + QA/DOC |
| Level 1 | 4.0 | Giai đoạn 4 – Hồ sơ, xem nguồn, tìm kiếm tri thức và nền tảng AI Core | Hoàn thiện giao diện sản phẩm và các chức năng hồ sơ, xem nguồn, tìm kiếm tri thức, lựa chọn nhà cung cấp mô hình và đánh giá AI Core trong phạm vi nguyên mẫu cục bộ. | Cả nhóm |
| Level 2 | 4.1 | Chốt giao diện sản phẩm v1 | Xác lập đường cơ sở ổn định cho Product UI v1 và lớp tương tác, làm mốc kiểm soát để các thay đổi tiếp theo không phá vỡ trải nghiệm và hành vi đã thống nhất. | PM |
| Level 2 | 4.2 | Chức năng lõi và tìm kiếm tri thức | Phát triển các chức năng lõi gồm hồ sơ nghiệp vụ, xem nguồn, kiểm soát truy cập, kiểm toán và tìm kiếm tri thức; tích hợp chúng với điều hướng hội thoại và các API liên quan trong nguyên mẫu. | BE/SEC + FE/UX |
| Level 2 | 4.3 | Hoàn thiện UX và giao diện | Chuẩn hóa hệ thống giao diện, cải thiện bố cục đáp ứng, trạng thái tải, rỗng, lỗi và từ chối quyền; hoàn thiện cách trình bày câu trả lời, màn hình chính và trải nghiệm điều hướng. | FE/UX + QA/DOC |
| Level 2 | 4.4 | Khả năng dự phòng OpenAI | Thiết lập cơ chế dự phòng và kiểm soát cấu hình khi sử dụng OpenAI, bao gồm khóa gọi dịch vụ ở phía máy chủ, dữ liệu kiểm thử tổng hợp và bộ kiểm thử hợp đồng chạy được khi ngoại tuyến. | BE/SEC + QA/DOC |
| Level 2 | 4.5 | Định tuyến Gemini | Xây dựng cơ chế định tuyến Gemini theo tầng và chế độ, kiểm soát fallback và lỗi cấu hình, đồng thời xác minh hành vi định tuyến bằng bộ dữ liệu và kiểm thử chuyên biệt. | AI/RAG + BE/SEC |
| Level 2 | 4.6 | Đánh giá và chốt AI Core | Đánh giá AI Core qua các ca chuẩn, so sánh parser, reranker và nhà cung cấp mô hình; tổng hợp kết quả, xử lý lỗi và xác lập đường cơ sở AI Core cho phạm vi nguyên mẫu. | AI/RAG + QA/DOC |
| Level 2 | 4.7 | Chế độ hội thoại thích ứng | Triển khai các chế độ hội thoại thích ứng, cho phép lựa chọn cách phản hồi phù hợp với ý định và ngữ cảnh nhưng vẫn giữ kiểm soát truy xuất, phản hồi và kiểm toán nhất quán. | BE/SEC + FE/UX |
| Level 1 | 5.0 | Giai đoạn 5 – Phân quyền doanh nghiệp | Thiết lập nền tảng phân quyền doanh nghiệp cho nguyên mẫu, bao gồm mô hình quyền, thử nghiệm KHDN, không gian quản trị, ủy quyền tạm thời và kiểm toán cuối giai đoạn. | Cả nhóm |
| Level 2 | 5.1 | Đặc tả tổng thể | Xây dựng đặc tả tổng thể cho phân quyền doanh nghiệp, xác định yêu cầu ưu tiên, kiến trúc, mô hình tổ chức, nhóm hạn chế, ma trận quyền và ranh giới giữa các giai đoạn triển khai. | PM + AI/RAG |
| Level 2 | 5.2 | Nền tảng phân quyền | Phát triển nền tảng phân quyền gồm mô hình dữ liệu, migration, công cụ gieo dữ liệu, cơ chế đánh giá quyền, nhóm hạn chế, kiểm toán và kiểm thử ranh giới quyền trong ứng dụng. | BE/SEC + AI/RAG |
| Level 2 | 5.3 | Thử nghiệm KHDN | Chuẩn bị và kiểm chứng phạm vi thử nghiệm KHDN bằng dữ liệu tổng hợp, tài khoản mẫu, hành trình nghiệp vụ, bộ kiểm thử và báo cáo; phạm vi này không đồng nghĩa với triển khai thực tế. | QA/DOC + BE/SEC |
| Level 2 | 5.4 | Quản trị phân quyền | Xây dựng không gian quản trị tổ chức, người dùng, vai trò, chính sách và nhóm hạn chế; cung cấp bộ mô phỏng quyền dùng cùng đường đánh giá quyền của ứng dụng để kiểm tra quyết định truy cập. | BE/SEC + FE/UX |
| Level 2 | 5.5 | Ủy quyền tạm thời an toàn | Thiết lập vòng đời ủy quyền tạm thời an toàn, gồm tạo, kiểm tra hiệu lực, hết hạn, thu hồi, tích hợp vào đánh giá quyền và ghi kiểm toán; giao diện quản trị phải tuân thủ cùng ranh giới quyền. | AI/RAG + BE/SEC |
| Level 2 | 5.6 | Kiểm toán cuối Giai đoạn 5 | Thực hiện kiểm toán tổng thể Giai đoạn 5, tập trung vào bộ kiểm thử bảo mật và quản trị, tính toàn vẹn gán vai trò, ranh giới dữ liệu, hồi quy sau sửa lỗi và điều kiện đóng băng phạm vi. | QA/DOC + BE/SEC |
| Level 1 | 6.0 | Giai đoạn 6 – Tăng cường bảo mật và đánh giá | Tập trung tăng cường bảo mật và đánh giá nguyên mẫu thông qua rà soát cấu hình, kiểm thử đối kháng, quyền riêng tư, quan sát, kiểm toán và các cổng quyết định về mức sẵn sàng. | Cả nhóm |
| Level 2 | 6.1 | Phạm vi và đường cơ sở | Xác định phạm vi tăng cường bảo mật, tiêu chí đánh giá và đường cơ sở chất lượng của nguyên mẫu; phân biệt rõ nội dung có thể kiểm chứng cục bộ với các hạng mục production còn hoãn. | QA/DOC + PM |
| Level 2 | 6.2 | Mô hình đe dọa và cấu hình | Rà soát cấu hình fail-closed và cập nhật mô hình đe dọa cho các bề mặt tải lên, hội thoại, truy xuất, quản trị và dữ liệu nhạy cảm; ghi rõ kiểm soát hiện có và khoảng trống. | BE/SEC + PM |
| Level 2 | 6.3 | Phân quyền và đối kháng | Thiết kế và thực hiện các ca đối kháng cho prompt injection, rò rỉ quyền và truy xuất trái phép; kết hợp hồi quy phân quyền, quản trị, ủy quyền và tính tương đương của bộ mô phỏng. | AI/RAG + QA/DOC |
| Level 2 | 6.4 | Quan sát và kiểm toán | Rà soát độ phủ nhật ký kiểm toán và lớp quan sát, bảo đảm hành động nhạy cảm được ghi đúng phạm vi và telemetry không chứa PII, khóa bí mật hoặc nội dung thô không cần thiết. | BE/SEC + AI/RAG |
| Level 2 | 6.5 | Quyền riêng tư và PII | Mở rộng bộ ca PII, đánh giá Presidio và ranh giới dữ liệu gửi tới nhà cung cấp mô hình; kiểm tra để dữ liệu cá nhân gốc và nội dung ngoài phạm vi không rời khỏi ứng dụng. | BE/SEC + QA/DOC |
| Level 2 | 6.6 | Quét mã độc | Kiểm tra cơ chế quét mã độc theo hướng fail-closed, bổ sung ca kiểm thử và tách rõ kết quả từ bộ mô phỏng với validation bằng ClamAV thực tế khi môi trường phù hợp tồn tại. | BE/SEC + QA/DOC |
| Level 2 | 6.7 | Tăng cường bảo mật ứng dụng cục bộ | Tăng cường bảo mật ứng dụng cục bộ qua CSP, bảo vệ phiên và mutation, rà soát giao diện dưới chính sách bảo mật, đồng thời quét phụ thuộc và bí mật trong kho mã. | BE/SEC + FE/UX |
| Level 2 | 6.8 | Hợp nhất kiểm thử | Hợp nhất các bộ kiểm thử rời rạc thành danh mục có thể kiểm soát, xử lý các ca bị bỏ qua và chạy hồi quy toàn bộ sau các thay đổi tăng cường bảo mật. | QA/DOC |
| Level 2 | 6.9 | Đánh giá | Đánh giá lại chất lượng RAG, thực hiện kiểm tra tải nhẹ và khả năng phục hồi của RAG cùng bộ mô phỏng; kết quả chỉ phản ánh môi trường và cỡ mẫu đã ghi nhận. | AI/RAG + QA/DOC |
| Level 2 | 6.10 | Giới hạn và quyết định | Tổng hợp các giới hạn kỹ thuật và đánh giá cổng staging hoặc production, gồm cơ sở dữ liệu, migration, RLS, IdP/MFA và lưu giữ dữ liệu; không coi checklist là validation đã hoàn tất. | PM + BE/SEC |
| Level 2 | 6.11 | Báo cáo và cổng kiểm soát | Quản lý lỗi phát hiện trong giai đoạn, lập báo cáo tăng cường bảo mật và tổ chức cổng kiểm soát kết thúc; lỗi an ninh nghiêm trọng chưa xử lý phải ngăn quyết định thông qua. | BE/SEC + QA/DOC |
| Level 1 | 7.0 | Giai đoạn 7 – Hoàn thiện giao diện và sẵn sàng demo | Hoàn thiện chất lượng giao diện và khả năng trình diễn của sản phẩm thông qua cải thiện UX, khả năng tiếp cận, kiểm thử hồi quy, dữ liệu demo, tài liệu và hoạt động đóng dự án nội bộ. | Cả nhóm |
| Level 2 | 7.1 | Phạm vi | Xác định phạm vi hoàn thiện giao diện và tiêu chí sẵn sàng demo, giới hạn công việc ở cải thiện chất lượng và trình bày sản phẩm thay vì bổ sung chức năng nghiệp vụ mới. | PM |
| Level 2 | 7.2 | UX và trạng thái | Kiểm kê và hoàn thiện các trạng thái giao diện của chat, quản trị, bộ mô phỏng và ủy quyền; chuẩn hóa nhãn tiếng Việt, thông tin nguồn gốc và cách thể hiện tải, rỗng, lỗi hoặc từ chối. | FE/UX |
| Level 2 | 7.3 | Kiểm thử và hồi quy | Rà soát khoảng trống Playwright và visual baseline, mở rộng kiểm thử giao diện cho các màn hình cần thiết và chạy hồi quy cuối với điều kiện an ninh cùng dữ liệu kiểm thử được kiểm soát. | QA/DOC |
| Level 2 | 7.4 | Khả năng tiếp cận | Rà soát khả năng sử dụng bằng bàn phím, focus, ARIA, tương phản và reduced-motion; sửa các lỗi mức cao nhưng không diễn giải kết quả như chứng nhận accessibility chính thức. | FE/UX + QA/DOC |
| Level 2 | 7.5 | Responsive và hiệu năng | Xác minh giao diện đáp ứng trên các kích thước mục tiêu, đo hiệu năng cục bộ và kiểm thử nhanh trên nhiều trình duyệt; ghi rõ môi trường đo thay vì cam kết SLA production. | FE/UX + BE/SEC |
| Level 2 | 7.6 | Demo | Chuẩn bị hành trình demo trên dữ liệu tổng hợp, cơ chế reset, câu hỏi và kết quả kỳ vọng; tổ chức diễn tập, sửa lỗi và hoàn thiện ảnh minh họa mà không trình diễn chức năng chưa có. | FE/UX + BE/SEC |
| Level 2 | 7.7 | Tài liệu và bàn giao | Cập nhật tài liệu kho mã, rà soát nội dung, chuẩn bị gói bàn giao kỹ thuật và dự án, đồng thời kiểm tra hướng dẫn trên bản checkout sạch để bảo đảm khả năng sử dụng lại. | QA/DOC + BE/SEC |
| Level 2 | 7.8 | Thuyết trình | Chuẩn bị dàn bài, slide, phần trình bày AI Core và đánh giá; diễn tập để bảo đảm nội dung, số liệu và thời lượng nhất quán với tài liệu dự án. | PM + FE/UX |
| Level 2 | 7.9 | Rà soát và đóng dự án | Rà soát toàn bộ phạm vi, đóng băng đường cơ sở cuối và hoàn tất thủ tục đóng dự án nội bộ nhóm; không diễn giải hoạt động này thành nghiệm thu hoặc tiếp nhận của VietABank. | PM + QA/DOC |

## Chú giải vai trò

| Mã vai trò | Thành viên | Chức năng |
|---|---|---|
| PM | Phạm Phan Khánh Linh | Project Manager / System Integration |
| FE/UX | Trần Mai Trà My | Frontend / UX / Product Interface |
| AI/RAG | Lê Thị Ngọc Loan | AI / RAG Engineer |
| BE/SEC | Ngô Quốc Việt | Backend / Database / Security / Authorization |
| QA/DOC | Đặng Vũ Bảo Ngọc | QA / Testing / Documentation / Test Data |

*Nguồn: Nhóm tác giả xây dựng dựa trên WBS và Timeline dự án VAB Intelligence.*
