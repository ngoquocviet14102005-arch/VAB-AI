Nhiệm vụ: VAB-AI-P7-PACKAGE02A-CLAUDE-REV15
Workspace: D:\VAB AI

Đọc AGENTS.md, PHASE7_PACKAGE02A_CODEX_VERDICT_14.md, authorization 2026-10-30 và UI_DESIGN_ALIGNMENT_01 trong docs/reviews. Đọc relevant Next docs cục bộ trước khi viết code liên quan Next. Làm đúng phạm vi 2A đã cấp phép; không hỏi lại quyền trong phạm vi đó.

Vòng 14 Codex đã tự chạy lại 71 unit/visual + 21 fault + 23 aggregate + 17 theme + 8 CLI: tất cả PASS. Cleanup ownership R13-01 đã đóng. Startup gate, worker ownership, isolation và detector bắt flash sau rAF đã đạt. GIỮ các phần này. Chỉ còn P7-2A-R14-01 về giới hạn khoảng thời gian chưa quan sát.

1. Tái hiện trước khi sửa bằng probe độc lập trong work/phase7/codex-review-package02a-14/reviewer.test.mjs, case “maximum unobserved gap…”. Đọc raw JSON trong docs/reviews/evidence/phase7-package02a-codex-review-14/reviewer-observations/independent-screencast-delivery-gap.json. Không ghi đè nguồn probe/output cũ.

2. Sửa anti-flash-verifier.mjs đúng nghĩa thời gian:
- Screencast metadata.timestamp là frame swap point; lúc callback nhận event là delivery time. PNG không chứng minh trạng thái xuyên suốt khoảng giữa hai mốc đó.
- Screenshot chỉ là một ảnh có thời điểm còn bất định trong bracket request/response, không phải continuous coverage của cả bracket.
- Không dùng next.startMs - previous.endMs làm giới hạn trên khoảng thời gian chưa quan sát, không mặc định midpoint là capture instant chính xác.
- Tính bound bảo thủ, phân biệt capture cadence / delivery latency / timing uncertainty. Tính cả biên đầu/cuối của cửa sổ mà báo cáo tuyên bố. Nếu dữ liệu không đủ suy bound, ghi unknown/PARTIAL và giải thích, không gán số quá nhỏ hoặc khẳng định độ nhạy dựa trên nó.
- Hai swap tại 40/200 ms nhận event tại 140/300 ms phải không được báo upper bound 60 ms. Việc thêm delivery latency mà không thêm frame không được cải thiện coverage.
- Không đổi threshold, phân loại phase hoặc lọc frame để né case này. Không yêu cầu mọi frame tuyệt đối; kết luận có giới hạn đúng theo phép đo là đủ.

3. Thêm tests có ý nghĩa cho delivery chậm, screenshot bracket dài/chồng nhau và biên cửa sổ. Chạy probes độc lập tương đương trên API production. Giữ đúng các controls A/B (render light, final dark), C (post-only), D (missing measurement).

4. Kiểm chứng đúng phần đổi: anti-flash units + Chromium controls, CLI cô lập thật và lint liên quan. Không chạy lại toàn bộ 21 fault/23 aggregate nếu không đổi lifecycle/cleanup. Nếu đổi phần đó thì giải thích và chạy các checks tương ứng. Mỗi run output mới/write-once, lưu raw exit, FAIL và latency/mốc thời gian thật. Không cộng lặp các lượt rerun.

5. Xuất PHASE7_PACKAGE02A_IMPLEMENTATION_REPORT_15.md và evidence rev15 mới. Đính chính con số worst gap 74.6 ms trong Report 14: đó là số theo công thức chưa đúng upper-bound, không phải bằng chứng VAB AI flash. Báo rõ phép tính mới, giới hạn, trạng thái no-flash trong các mẫu đã quan sát; không tuyên bố absolute/CONFIRMED_ZERO_FLASH. Kèm SHA256 đầy đủ report/source/index/six frozen; tách self-check khỏi review độc lập.

Ranh giới: không sửa theme sản phẩm/bố cục/login/chat/admin hoặc mở 2B; không đổi auth/session/returnTo/authorization/API/CSP/guard. Không commit/push/reset/clean/stash, cài dependencies/phần mềm hoặc spawn subagents. Bảo toàn dirty tree, source/probes/reports/evidence cũ, R08 read-only, canonical specs/baseline, Gate docs, CURRENT_STATE, EXECUTION_BACKLOG và sáu frozen files theo authorization. Không đọc .env/credentials thật, không truy cập DB5432/cloud, không init/reset/reseed; ưu tiên No-DB cô lập. Chỉ dừng process có ownership đã kiểm. Không thay architecture đã PASS. Xuất bàn giao mới rồi dừng cho Codex review, không tự tiếp gói sau.
