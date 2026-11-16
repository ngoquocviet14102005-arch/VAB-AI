# Phase7 · Đợt06 — Codex review kế hoạch01

Ngày30/10/2026. Input: PHASE7_BATCH06_PLAN_DRAFT.md. **Kết luận: CHANGES REQUESTED cho bản kế hoạch — 2 finding P2 cần sửa; không mở Phase7 hoặc sửa UI trong review này.** Hướng phân chia công việc và giới hạn prototype phù hợp; cần sửa nhận định source và đường chạy test trước khi dùng kế hoạch để triển khai. Không yêu cầu quay lại sửa runner R08 hay mở lại Gate Phase6.

## 1. Hai điểm cần chỉnh trong kế hoạch

### P7-PLAN-01 — P2: Skip-link already exists; do not plan a duplicate

Vị trí: [DRAFT:53](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT.md:53>). Bằng chứng: [app-shell.tsx:24](<D:/VAB AI/src/components/app-shell.tsx:24>).

Replace missing-link claim with existing link + runtime keyboard/focus verification. Remove adding skip-link as an assumed fix.

### P7-PLAN-02 — P2: R08 canonical manifest cannot validate an expanded Phase7 test set

Vị trí: [DRAFT:134](<D:/VAB AI/docs/reviews/PHASE7_BATCH06_PLAN_DRAFT.md:134>). Bằng chứng: [run-all-e2e-shards-r08.mjs:823](<C:/Users/admin/Documents/Codex/2026-10-27/d-vab-ai/work/phase6-live/run-all-e2e-shards-r08.mjs:823>).

Keep R08 and its canonical manifest frozen. Plan a separate bounded isolated Phase7 verification profile/manifest with provenance+cleanup/lifecycle requirements; new tests must not be claimed runnable through unchanged R08. This task only specifies that profile, no new harness/code execution.


R08 hiện dùng EXPECTED_34_IDENTITIES và kiểm missing/count/identity chính xác; config chỉ nhận8 spec chuẩn. Thêm test vào cùng spec làm expected count vượt manifest; thêm spec mới cũng không tạo được manifest hợp lệ trong R08. Không nới integrity checks hoặc chỉnh runner đã ACCEPTED để giải quyết việc mở rộng test Phase7. Gói1 chỉ cần xác định kiến trúc kiểm chứng riêng; chưa xây hoặc chạy profile mới.

## 2. Đối chiếu tĩnh khác

- Hash theo phạm vi footer DRAFT khai báo khớp ff722f2479844b5725b199f5b0106741e802f734756aa2a35cca0e1fe1bfaae1; full-file hash khác vì bao gồm footer, được lưu trong evidence. Không chỉnh bản gốc.
- AST của8 specs đếm34 test, khớp inventory. Đọc PNG IHDR xác nhận7 baseline:4 desktop1280x720,1 mobile390x844,2 crops772x470 và768x106. Câu4 full+3 crops cần sửa; không có baseline1440/1024.
- HistoryWorkspace có .catch(() => {}) và nhánh HTTP non-ok trả[]; đây là source evidence hợp lệ cho nguy cơ lỗi bị lẫn với trạng thái trống, chưa phải tái hiện runtime.
- Không có error/loading/not-found/global-error.tsx trong src/app tại thời điểm review. Điều này riêng lẻ không chứng minh cần thêm đủ mọi file; khi sửa phải chọn boundary phù hợp và đọc tài liệu Next cục bộ.
- Raw provenance labels trong org tree và năm vị trí màu chữ nhạt được nêu có trong source. Tính lại contrast#98A2B3 trên trắng='+contrasts[0].ratio.toFixed(3)+', trên#F0F4FA='+contrasts[1].ratio.toFixed(3)+'. Đây là token calculation, không thay computed style/ảnh trên runtime.
- Đếm0 aria-* không chứng minh một view không tiếp cận được: admin users có table/th/label/button native. Ngược lại một số icon-only controls/label association có thể cần xem thực tế. Đánh giá computed accessible name, semantics và hành vi, không thêm ARIA hàng loạt theo số đếm.
- Kế hoạch công khai chưa đọc toàn bộ một số file lớn và Gate; trước khi chốt inventory Gói1 cần đọc đầy đủ phần open items, acceptance§12 và source liên quan. Không cần đọc mọi dòng lịch sử không liên quan hoặc chạy lại Phase6.

## 3. Mặc định đề xuất để không đẩy9 quyết định cho người dùng

- **baseline**: Keep all current1280 baselines; add1440x900/1024x768/390x844 checks and targeted new baselines only after runtime evidence and intentional UI changes. No wholesale replacement.
- **tools**: Use installed Playwright +manual/DOM checks initially; no new axe/dependency installation in package1.
- **accessibility**: Internal review, not conformance certification. Verify native semantics and actual keyboard/focus/contrast. No mandatory ARIA inflation.
- **dependencies**: Preliminary survey T257/T258 may inform plan early; fixes/completion verification remain after T256. No need to rewrite canonical dependencies to run a preliminary survey.
- **copy**: Prepare provisional glossary for existing terms; preserve provenance distinctions and avoid claiming official bank-approved structure. During package1 do not change copy or assertions.
- **demo**: Synthetic local dev with existing deterministic mocks only for later approved demo; not fake providers in production. Main journey chat→citation→case; admin/delegation optional existing-feature journey.

Đổi wording và cập nhật assertion kiểm đúng wording mới trong một thay đổi UI có chủ đích không tự động là nới assertion. Với Gói1 không sửa copy; các gói sau chỉ xin quyết định riêng nếu thay ý nghĩa/nghiệp vụ/claim an toàn hoặc mở rộng phạm vi. Không yêu cầu người dùng ký tên9 lựa chọn kỹ thuật. Tránh cam kết mọi thay đổi nhỏ phải thêm test+ảnh; dùng kiểm chứng phù hợp từng loại và ghi N/A có lý do.

## 4. Bản giao việc Gói1 sau khi kế hoạch được sửa và người dùng cho phép

- Mục tiêu: xác minh inventory các màn đang có; ưu tiên shell/history/chat/cases và mẫu admin; đối chiếu keyboard/focus, trạng thái loading/empty/error và viewport1440/1024/390. Không sửa app hoặc visual baseline.
- Phạm vi dự kiến cần duyệt: local dev app cô lập, DB synthetic15432 đã verifyIsolation, tài khoản synthetic, một server tại một thời điểm; ảnh/log output mới, deadline bounded, teardown owned dùng helper đã review; không production/cloud/live scanner/provider. Không chạy thêm bộ34 test chỉ để gom PASS.
- Các thao tác đăng nhập có thể ghi audit; thao tác tạo demo data chỉ được thực hiện khi phạm vi đã cho phép và có provenance+cleanup. Không đổi seed/reset DB. Read-only navigation trước; trạng thái lỗi dùng thiết kế mô phỏng ở lớp browser khi được duyệt, không dừng DB hoặc thay services người dùng.
- Đầu ra: inventory có trạng thái source-only/reproduced/not-reproduced/not-applicable; bằng chứng theo viewport; glossary dự thảo; proposal kiểm chứng Phase7 riêng; danh sách ưu tiên cho các gói sửa sau. Phân biệt thiếu coverage và lỗi đã tái hiện.
- Chỉ sau review đầu ra mới xét Gói2–5. Không tự mở các gói đó.

**Hiện chỉ còn một nhóm quyết định thực sự cần người dùng: có cho mở Phase7 Gói1 và khảo sát runtime local trong giới hạn nêu trên hay chưa.** Review này không tự cấp phép. Gate Phase6 vẫn CLOSED ở phạm vi prototype; production/staging vẫn PENDING / NOT-LIVE-VALIDATED.

## 5. Bảo toàn và evidence

Reviewer chỉ tạo report và evidence mới, không sửa DRAFT/source/test/baseline/Gate, không cài thư viện, chạy app/DB/browser/build/test, commit hoặc dùng subagent. Hash10 tài liệu bảo vệ/frozen và source đã đọc được lưu để đối chiếu; không chứng minh các thao tác trong phiên của tác giả nếu không có baseline độc lập trước phiên đó.

Evidence: [independent-inspection.json](evidence/phase7-batch06-plan-review-01/independent-inspection.json), [submitted-plan.md](evidence/phase7-batch06-plan-review-01/submitted-plan.md). Source links trong findings trỏ tới file đã kiểm. Chỉ cần một lượt chỉnh kế hoạch xử lý hai finding, không có yêu cầu test ứng dụng mới cho bản sửa tài liệu.
