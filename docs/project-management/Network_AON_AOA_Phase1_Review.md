# VAB Intelligence Network Diagrams - Phase 1 REVIEW

## 1. Scope and selection rationale

Phase 1 - Foundation is used as the representative network because it is a complete, manageable dependency network for an academic report: **18 activities, 26 immediate-predecessor relationships, and 35.0 source effort hours**. The complete project has 283 tasks and 404 predecessor relationships and would not remain readable as a single report figure. Phase 1 was completed by the 04/10 status date.

## 2. Activity and predecessor table

| Activity ID | Activity Name | Duration | Immediate Predecessor(s) |
|---|---|---:|---|
| T001 | Xác định hướng triển khai và kế hoạch Phase 1 | 1.5h | None |
| T002 | Thiết kế token và wireframe | 2h | T001 |
| T003 | Thiết lập môi trường và cơ sở dữ liệu | 3h | T001 |
| T004 | Chiến lược kiểm thử và bộ chạy test | 1.5h | T001 |
| T005 | Lược đồ câu trả lời có cấu trúc | 2h | T001 |
| T006 | Khung bố cục và trang đăng nhập | 2.5h | T002, T003 |
| T007 | Xác thực phía backend | 3h | T003 |
| T008 | Khung nhà cung cấp giả lập | 1.5h | T005 |
| T009 | Tài khoản thử và test đơn vị xác thực | 1.5h | T007 |
| T010 | Ca kiểm thử xác thực và checklist Phase 1 | 1.5h | T004, T007 |
| T011 | Nối trang đăng nhập với xác thực | 2h | T006, T007 |
| T012 | Tích hợp Phase 1 | 2h | T011, T009 |
| T013 | Chạy test xác thực và kiểm tra 390px | 1.5h | T010, T012 |
| T014 | Sửa lỗi xác thực | 1.5h | T013 |
| T015 | Tài liệu Phase 1 | 1h | T013 |
| T016 | Khung màn hình hội thoại | 2.5h | T011, T005 |
| T017 | Sửa lỗi, test khói Playwright, duyệt giao diện | 3h | T016, T013 |
| T018 | Rà soát kết thúc Phase 1 (mốc quản lý tái dựng) | 1.5h | T017, T014, T015 |

### Source metadata audit

| Activity ID | Date | Owner | Evidence classification |
|---|---|---|---|
| T001 | 15/08 | Phạm Phan Khánh Linh | RE – Tái dựng |
| T002 | 15/08 | Trần Mai Trà My | ES – Có bằng chứng |
| T003 | 15/08 | Ngô Quốc Việt | ES – Có bằng chứng |
| T004 | 15/08 | Đặng Vũ Bảo Ngọc | RE – Tái dựng |
| T005 | 15/08 | Lê Thị Ngọc Loan | ES – Có bằng chứng |
| T006 | 16/08 | Trần Mai Trà My | ES – Có bằng chứng |
| T007 | 16/08 | Ngô Quốc Việt | ES – Có bằng chứng |
| T008 | 16/08 | Lê Thị Ngọc Loan | ES – Có bằng chứng |
| T009 | 16/08 | Đặng Vũ Bảo Ngọc | RE – Tái dựng |
| T010 | 16/08 | Đặng Vũ Bảo Ngọc | RE – Tái dựng |
| T011 | 17/08 | Trần Mai Trà My | RE – Tái dựng |
| T012 | 17/08 | Phạm Phan Khánh Linh | RE – Tái dựng |
| T013 | 17/08 | Đặng Vũ Bảo Ngọc | RE – Tái dựng |
| T014 | 17/08 | Ngô Quốc Việt | RE – Tái dựng |
| T015 | 17/08 | Đặng Vũ Bảo Ngọc | RE – Tái dựng |
| T016 | 18/08 | Trần Mai Trà My | RE – Tái dựng |
| T017 | 19/08 | Trần Mai Trà My | RE – Tái dựng |
| T018 | 19/08 | Phạm Phan Khánh Linh | RE – Tái dựng |

## 3. AON definition

Activity-on-Node represents every real activity as a node and every immediate-predecessor relationship as a directed arrow from predecessor to successor. Parallel branches remain explicit, and merge nodes show activities that require multiple predecessors.

## 4. AOA definition

Activity-on-Arrow represents every real activity exactly once as an arrow. Numbered event nodes represent activity start/finish events. Zero-duration dummy arrows preserve the same immediate-predecessor logic where event merging alone would introduce an incorrect dependency.

## 5. Dummy activity table

| Dummy ID | From Event | To Event | Reason required |
|---|---:|---:|---|
| D1 | 3 | 5 | Merge T002 and T003 before T006. |
| D2 | 6 | 7 | Add T007 to T004 before T010 without changing T009. |
| D3 | 6 | 8 | Add T007 to T006 before T011. |
| D4 | 10 | 11 | Add T011 to T009 before T012. |
| D5 | 9 | 13 | Add T010 to T012 before T013. |
| D6 | 10 | 12 | Carry T011 to the T016 merge event. |
| D7 | 4 | 12 | Carry T005 to the T016 merge event. |
| D8 | 14 | 15 | Add T013 to T016 before T017. |
| D9 | 16 | 17 | Add T015 to T014 and T017 before T018. |

All dummy activities have **0h** duration. Nine dummies are used; none represents real project work.

## 6. CPM calculations

| Activity | Duration | ES | EF | LS | LF | Total Float | Critical |
|---|---:|---:|---:|---:|---:|---:|---|
| T001 | 1.5 | 0 | 1.5 | 0 | 1.5 | 0 | Yes |
| T002 | 2 | 1.5 | 3.5 | 3 | 5 | 1.5 | No |
| T003 | 3 | 1.5 | 4.5 | 1.5 | 4.5 | 0 | Yes |
| T004 | 1.5 | 1.5 | 3 | 8.5 | 10 | 7 | No |
| T005 | 2 | 1.5 | 3.5 | 8.5 | 10.5 | 7 | No |
| T006 | 2.5 | 4.5 | 7 | 5 | 7.5 | 0.5 | No |
| T007 | 3 | 4.5 | 7.5 | 4.5 | 7.5 | 0 | Yes |
| T008 | 1.5 | 3.5 | 5 | 16 | 17.5 | 12.5 | No |
| T009 | 1.5 | 7.5 | 9 | 8 | 9.5 | 0.5 | No |
| T010 | 1.5 | 7.5 | 9 | 10 | 11.5 | 2.5 | No |
| T011 | 2 | 7.5 | 9.5 | 7.5 | 9.5 | 0 | Yes |
| T012 | 2 | 9.5 | 11.5 | 9.5 | 11.5 | 0 | Yes |
| T016 | 2.5 | 9.5 | 12 | 10.5 | 13 | 1 | No |
| T013 | 1.5 | 11.5 | 13 | 11.5 | 13 | 0 | Yes |
| T014 | 1.5 | 13 | 14.5 | 14.5 | 16 | 1.5 | No |
| T015 | 1 | 13 | 14 | 15 | 16 | 2 | No |
| T017 | 3 | 13 | 16 | 13 | 16 | 0 | Yes |
| T018 | 1.5 | 16 | 17.5 | 16 | 17.5 | 0 | Yes |

The CPM calculation is valid because the Phase 1 predecessor graph is complete, all referenced predecessors exist, and the graph is acyclic. Source effort is additive person-work (**35.0h**); CPM network duration is elapsed dependency-path duration (**17.5h**) and is lower because activities run in parallel.

## 7. Critical Path

**T001 → T003 → T007 → T011 → T012 → T013 → T017 → T018**

Network duration: **17.5h**. There is one critical path.

## 8. AON vs AOA comparison

| AON | AOA |
|---|---|
| Easier to construct and read. | Activities are represented by arrows. |
| Activity information is contained in nodes. | Numbered event nodes represent starts and finishes. |
| Dummy activities are normally unnecessary. | Dummy activities may be required to preserve exact precedence logic. |

## 9. Validation summary

- Phase 1 real activities: **18**.
- Immediate-predecessor relationships: **26**.
- Source effort: **35.0h**.
- AON graph is acyclic and contains every real activity exactly once.
- AOA contains **18 event nodes**, every real activity exactly once, and **9 zero-duration dummy activities**.
- Dummy-only reachability reproduces every original immediate-predecessor set exactly.
- No extra real dependency is introduced and no predecessor is lost.
- Both diagrams use the same activity names, durations, and source network.
- AOA has one synthetic Start Event and one Finish Event; these are events, not activities.