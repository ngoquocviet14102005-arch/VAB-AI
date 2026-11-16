# Codex verdict — Phase 7 Gói 3 Gemini, vòng 04

Ngày **03/11/2026**, Asia/Saigon. Review Report04 / `VAB-AI-P7-PACKAGE03-GEMINI-FIX03`. Không sửa sản phẩm trong lượt review.

**Verdict: CHANGES REQUIRED — còn một finding UI chặn chốt Gói 3: F04, chuyển cảnh hai màn chưa đồng thời.** Các lỗi StrictMode, hủy exit khi reduce và kiểm origin của vòng03 đã được sửa, tái kiểm qua browser thật. **24/25 browser cases PASS; một ca đo timeline FAIL**, exit1; teardown/isolation/audit đạt. Lint/typecheck PASS. Lượt unit reviewer bị OOM, không xác nhận độc lập toàn80/80 của Gemini. Chưa mở Gói4–6; `gateEligible=false`; không đóng T255/T256/Gate hoặc production readiness.

## F04 — [P2] Hai animation600ms chạy nối đuôi thay vì cùng chuyển cảnh600ms

`src/components/account-menu.tsx` vẫn đợi timeout600ms sau callback slide-out rồi mới `router.replace`; `src/components/login-scene.tsx` chỉ khởi chạy entrance600ms khi trang login đã mount. `src/components/login-form.tsx` có cùng mẫu đợi600ms rồi navigate, AppShell mới entrance khi mount.

**Đo browser thật `R04-T01`, luồng logout với POST303 tổng hợp và public LoginPage thật:**

- AppShell outgoing CSS translate bắt đầu tại timestamp `1793697889293.9001`ms.
- Outgoing kết thúc tại `1793697889894.1`ms, sau **600.2ms**.
- Login entrance bắt đầu tại `1793697889986.1`ms; StrictMode cancel instance đầu và tạo lại instance sống lúc `1793697889987.8`ms.
- Instance sống hoàn tất lúc `1793697890626.7`ms.
- Như vậy login chỉ bắt đầu đi vào khoảng **694ms sau khi màn cũ bắt đầu**, sau khi outgoing đã kết thúc; toàn cặp mất khoảng **1,333ms**. Không có khoảng chồng nhau giữa hai màn.

Ca kiểm giữ nguyên duration600 và không tăng timeout/tolerance: chỉ đòi incoming bắt đầu trước khi outgoing kết thúc, một điều kiện cần của chuyển cảnh đồng thời. **FAIL**. Các pose và việc hoàn tất từng animation đã quan sát được; đây không còn là thiếu bằng chứng do browser crash ở vòng03. Đo native chỉ cho logout; nhánh login forward còn có vấn đề tương tự theo source, chưa được đo qua auth sống.

Yêu cầu đã chốt tại REV03/Design Alignment là login ra trái/app vào phải **đồng thời khoảng600ms**, logout ngược lại. Cần cơ chế phối hợp scene/navigation có vòng đời chung; không chỉ hai animation600ms độc lập. Giữ xác nhận auth/revoke thật trước success, sanitizeReturnTo, server guard và reduced-motion0ms. Không giữ/snapshot nội dung phiên đã logout để làm cảnh, không đưa app/auth giả vào sản phẩm. Không cần làm lại sidebar/chat/admin để sửa điểm này.

## Các lỗi vòng03 đã được xử lý

- **LoginScene StrictMode:** lưu intent qua replay; instance đầu cancel đúng, instance mới còn sống. `R03-C01` browser thật PASS: có pose x âm trong các frame trung gian và có native animation hoàn tất. Không còn dùng riêng việc gọi animate làm chuẩn.
- **Settings exit khi OS reduce bật:** handle exit được giữ và cancel/complete close; `R03-C02` browser thật PASS. Không còn chờ animation320ms cũ chạy hết.
- **Persisted user reduce:** `R03-C03` browser thật PASS, workspace không vẽ slide trong các frame được lấy mẫu khi preference lưu true.
- **Logout origin:** source đã so `parsed.origin === currentOrigin` cùng redirected/exact login path. Ca origin hồi quy được xem là sửa đúng; phần unit verifier độc lập chưa hoàn thành toàn suite do hạ tầng, không biến kết quả này thành live auth chứng nhận.
- **21/21 browser cases bàn giao** đều tái lập PASS độc lập: history of selectors/labels/motion/modal đã giữ, mobile nested Settings/scroll/focus, native logout mobile, theme và các probe cũ đều đạt assertions của chúng. Đây vẫn là UI No-DB/synthetic, không phải DB/auth integration thật.
- **Audit Fix03:** helper mới từ chối missing records/unconfirmed roots trong các cases bàn giao; wrapper mới đã đưa `audit.clean` vào verdict/exit, ghi audit theo run bằng write-once. Audit reviewer với proof lifecycle thật cho kết quả clean=true. Đây là lớp bổ sung dựa trên ownership/finalCheck của core đã review; không thay thế core hoặc chứng nhận mọi proof giả tùy ý.
- **Hash và tên ca của Report04:** 41/41 entries bàn giao khớp (21 evidence +20 key/frozen); 20 rows hash trong report khớp source thực; 21 names khớp manifest. Source-hashes-final khớp bytes. Các sai bảng hash và tên ca của Report03 không lặp ở bảng cuối Report04.

## Kiểm chứng reviewer04

**Browser** `phase7-package03-review04-2026-11-03T09-24-06-191Z`:

- 25 identities đủ, không missing/extra/duplicate; **24 PASS /1 FAIL, raw exit1**, duration55,003ms. Không đổi aggregate thành PASS vì21 ca cũ xanh.
- Ba native motion checks của reviewer03 nay PASS; F04 timeline mới FAIL như trên. Không cộng các reruns thành ca mới.
- `teardownSuccess=true`, `childRunClean=true`, `isolationVerified=true`, `portFreeAfter=true`, `audit.clean=true`, validationErrors=[], lifecycleErrors=[]. Page/console/CSP errors=0. Ownership finalCheck verified và không còn owned processes theo manifest.
- Isolated root/child env không đọc real env; No-DB TCP scan và @next/env theo isolation.json. API ngoài scope và ngoài origin bị chặn; POST logout trong phép đo là synthetic303. Không DB15432/5432/cloud, không auth bypass hoặc init/reset/reseed.

**Unit**:

- Lượt đầu không xuất results JSON: Node `FATAL ERROR ... Allocation failed - JavaScript heap out of memory`; PowerShell host cũng OOM, tool ghi shell exit `-532462766`. Child unit exit không được ghi thành công nên không suy raw exit0.
- Lượt02 đổi điều kiện chạy: chạy riêng sau static/browser đã kết thúc, Node wrapper lưu stdout/exit độc lập và env allowlist; không đổi tests, timeout hoặc threshold. Vẫn có workers OOM, **raw exit1**, duration41,613ms.
- JSON lượt02 tự ghi `success:true`, nhưng không đủ để PASS: thực tế có **57 assertions passed,4 pending**, thiếu19 cases (hai files không có assertion results). Tổng80 dự kiến chưa hoàn tất. Giữ nguyên raw logs/JSON; không biến pending/missing/crash thành skipped/PASS và không quy OOM là lỗi sản phẩm khi chưa có căn cứ.
- Các file motion reviewer03 có2 PASS, logout-origin1 PASS và audit Fix03 có5 PASS trong phần assertions đã chạy; full regression80 vẫn **chưa xác nhận độc lập**. Kết quả80/80 trong Report04 là self-check của Gemini.

**Static**: ESLint toàn src/components + hook motion **exit0**; repository tsc --noEmit --incremental false **exit0**. Các .mjs không được tsc bao phủ, được đọc và kiểm runtime ở phạm vi tương ứng. Không cài dependency hoặc đổi cấu hình hệ thống để gỡ OOM.

## Đính chính trước sửa và bảo toàn

`source-hashes-before.json` Fix03 chứa hash **sau sửa** cho ba file login-scene/account-menu/settings-drawer. Inventory-before thực lại khớp mốc reviewer03 và chứng minh đúng ba file đó thay đổi. Dùng inventory-before, không dùng tên file source-hashes-before như bằng chứng tự đủ. Giá trị trước đúng:

- login-scene: `FB46E7CB5E132AEC1847EAC9601971FAC427E55439EB99515B86EA623E996330`.
- account-menu: `238648FA4786A834044B46C0AB3E13F0E0346C1279BE9C8A7D19132DACBBFE60`.
- settings-drawer: `9D7E7D6E71790459C407A24C9C47A46A58AC4FD32BC1DB043C5287D1AE09FA6F`.

Before inventory4,441 / after4,480 entries, không có env, không file cũ bị xóa trong snapshot; chỉ ba product files đổi. 61/61 entries index reviewer03 giữ nguyên. Trong3,879 entries preservation mốc reviewer03 chỉ ba product files nói trên đổi; helper Fix01/Fix02, probes/reports/evidence cũ giữ bytes của mốc này. Việc helper Fix01 từng bị sửa ở Fix02 đã được Report04 thừa nhận, không chứng nhận lại lịch sử trước đó.

Raw unit/static logs của Gemini vẫn không ở21-file evidence index; kết luận reviewer dùng raw riêng đã lưu, không phục hồi lịch sử thiếu logs. Report04 gọi nguyên nhân resource vòng03 là bộ nhớ giới hạn; reviewer trước chỉ ghi tương quan và browser error, chưa chứng minh root cause duy nhất. Không dùng các câu “an toàn100%” để khép phạm vi chưa kiểm.

Reviewer04 chỉ thêm probes/config/evidence/verdict/prompt. Preservation-before/after3,977 entries và git status đối chiếu trong audit.json; không sửa app, env, auth/API/frozen/Gate/backlog hoặc source/probes cũ. Không commit/reset/clean/stash, spawn subagents, cài phần mềm, dừng peer processes hoặc đổi pagefile/registry.

Evidence: `docs/reviews/evidence/phase7-package03-codex-review-04/`; scripts: `work/phase7/codex-review-package03-04/`. Bàn giao sửa hẹp F04 tại `docs/reviews/PHASE7_PACKAGE03_GEMINI_FIX_PROMPT_04.md`; Report05/evidence mới rồi dừng. Chưa mở Gói4–6, auth live vẫn PENDING.
