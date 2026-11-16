# Codex Verdict06 — Offline Adapter / Fix05 và reviewer candidate

12/11/2026, Asia/Saigon. Workspace `D:\VAB AI`.

**CHẤP NHẬN gói offline là Revision06 kèm reviewer candidate hiệu chỉnh bên dưới. OA-01–05 CLOSED trong phạm vi implementation/offline đã kiểm.** Không áp dụng kết luận này cho raw adapter06 đứng riêng ở nhánh Step10 còn dùng suffix matching. DB/app/browser/R08 integration vẫn NOT RUN/NOT READY; chưa promote hoặc cấp quyền hạ tầng/thực thi.

Đầu vào: [report06](PHASE7_LOCAL_INTEGRATION_OFFLINE_ADAPTER_GEMINI_REPORT_06.md) và `work/phase7/local-integration-offline-adapter06/`. Các file gốc của tác giả và evidence lịch sử được giữ nguyên.

## Acceptance candidate và hiệu chỉnh duy nhất

Bản được dùng tiếp: [reviewer-candidate](../../work/phase7/local-integration-offline-adapter-codex-review06/reviewer-candidate/guard-and-plan-builder.mjs) trong `work/phase7/local-integration-offline-adapter-codex-review06/reviewer-candidate/`.

Raw Revision06 đã sửa bốn case được giao, nhưng Step10 vẫn nhận mọi đường dẫn kết thúc bằng admin-phase7-smoke.spec.draft.ts. Reviewer tái hiện same-name foreign draft được valid:true, rồi sửa **riêng điều kiện lựa chọn Step10** trên copy:

```javascript
approvedTargets.length === 1 &&
path.resolve(repoRoot, approvedTargets[0]) === path.resolve(defaultDraftSpec)
```

Candidate chỉ nhận đúng draft thuộc packet khi canonicalize từ cwd repoRoot; giữ default/explicit owned draft và status PROPOSED. Không cần thêm vòng viết lại adapter để chép thay đổi này. File guard là bản candidate có hiệu lực; sáu file khác (lifecycle, corpus, result/cleanup, SQL, draft và main suite) byte-identical với tác giả. [Candidate check/provenance](../../work/phase7/local-integration-offline-adapter-codex-review06/candidate-check.json), [checker](../../work/phase7/local-integration-offline-adapter-codex-review06/candidate-check.mjs).

Đây là hiệu chỉnh work-only, không sửa scripts/e2e/source/config, không thực thi plan hay khám phá tests. Khi chuyển packet, giữ cùng một bộ module imports để private context brand không bị chia giữa các bản guard khác nhau.

## Kết quả độc lập

- Raw author suite trên copy riêng:57/57, actual exit0. [Metadata](../../work/phase7/local-integration-offline-adapter-codex-review06/author-control/run-meta.json).
- Candidate main suite:57/57, actual exit0. [Metadata](../../work/phase7/local-integration-offline-adapter-codex-review06/reviewer-candidate/run-meta.json).
- Candidate copy bỏ provider guard, chạy cùng main suite:56/57,1FAIL, actual exit1. [Metadata](../../work/phase7/local-integration-offline-adapter-codex-review06/candidate-negative/run-meta.json). Không dùng một mini runner tự đặt exit1 thay bằng chứng main-suite mutation.
- Candidate recheck reviewer03:9controls,0/27 tái hiện; reviewer04:4controls,0/7; reviewer05:3controls,0/4. [27cases](../../work/phase7/local-integration-offline-adapter-codex-review06/candidate-recheck-review03.json), [7cases](../../work/phase7/local-integration-offline-adapter-codex-review06/candidate-residual-probes.json), [4cases](../../work/phase7/local-integration-offline-adapter-codex-review06/candidate-selection-phase-probes.json).
-9candidate-check assertions đạt, gồm raw foreign-draft witness, candidate reject foreign path, accept đúng absolute/relative owned draft, giữ proposed/default và kiểm delta chỉ một điều kiện (bỏ qua khác biệt line endings).

## Phạm vi đóng findings

- **OA-01 CLOSED cho candidate:** branded context, accepted DSN/bootstrap/paths, step09/11 exact targets, step10 exact owned draft PROPOSED, reporter+allowlist env/output wiring và các path guards đã kiểm offline. Chưa chứng minh OS/runtime isolation của appRoot hay hoàn thành mọi live execution binding.
- **OA-02/03/04 giữ CLOSED:** lifecycle/corpus nguyên hash so với version đã accepted, result parser không bị thay logic; deadline/error/shutdown/clock/provenance/vector/result/failure-exit controls và regression checks được giữ.
- **OA-05 CLOSED trong DI/offline scope:** missing/malformed journal phải fail trước callbacks, no-container dựa journal/phase, active owned resource không được bỏ qua, N/A không bị gọi removed=true; giữ context/dependency/ownership/residual/outcome gates. Đây là contract với journal/transports tin cậy của cùng packet, không phải xác nhận Docker identity thực.
- PFI-01–04, UI/No-DB checkpoints giữ CLOSED đúng phạm vi; không suy offline PASS thành grounded retrieval, DB-backed auth/session, browser journey hoặc live AI PASS.

## Preservation và điểm dừng

252/252src giữ nguyên. Các tập preflight393/337/424/438/456files và offline473/512/557/609/662files không đổi; snapshot reviewer06 gồm714files liên quan không đổi, không có added paths trong src/scripts/e2e/drizzle. [Preservation audit](../../work/phase7/local-integration-offline-adapter-codex-review06/preservation-audit.json). Không đại diện toàn filesystem.

Chỉ chạy inspected offline modules, fake callbacks/clock/filesystem, source/hash analysis và reviewer-copy suites. Không DB/app/Docker/server/browser/discovery/build/live AI/install, không thay dirty checkout/canonical state hoặc promote.

Bước tiếp theo: [prompt Execution Packet01](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_GEMINI_PROMPT_01.md), đóng gói work-owned bộ chạy ở chế độ dry-run và hồ sơ thực thi có thể review. Chưa xin/chấp nhận ngầm quyền cài đặt hay chạy DB/app từ verdict offline này.
