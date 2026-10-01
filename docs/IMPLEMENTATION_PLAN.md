# Implementation plan

## Phase 1 — Foundation (completed in this run)

- [x] Next.js/React/strict TypeScript/Tailwind foundation
- [x] Domain-oriented modular-monolith structure
- [x] PostgreSQL schema, pgvector preparation, migration, and synthetic seed
- [x] Credential authentication, signed secure cookie, RBAC, department helpers, and route protection
- [x] Audit/rate-limit/security/provider abstractions
- [x] Responsive application shell, premium login, dashboard, AI orb, motion/accessibility foundations
- [x] Unit/integration/E2E test suites and Docker developer workflow
- [x] Architecture, security, product, design, and future-RAG documentation

## Phase 2 — Document ingestion and management

- [x] Implemented and unit-tested: local object storage, quarantine promotion, fail-closed scanner contract, metadata editor, and transactional version workflow
- [x] Implemented and unit-tested: PDF/DOCX/XLSX/TXT parsing, bilingual OCR fallback contract, provenance chunking, bounded job retries, and lifecycle transitions
- [x] Implemented: Admin permission editor, authorization filters, concrete retrieval-scope filtering, and expiry/review indicators
- [x] Verified migrations and pgvector against PostgreSQL 17; `vector(1536)` and the one-Active-version partial unique index exist
- [x] Executed the idempotent seed twice and verified users, roles, departments, governed documents, versions, permissions, chunks, and jobs
- [x] Executed all six database-backed integration tests without skips
- [x] Executed all seven Playwright tests, including upload, version, list/detail/download, duplicate non-disclosure, and department isolation, without skips
- [ ] Production S3/MinIO, antivirus, OCR, and asynchronous worker adapters (deployment hardening; not required for the local Phase 2 implementation)

## Phase 3 — RAG, AI, chat, and citations

- [x] Provider adapters, deterministic 1536-dimensional embedding adapter, and permission-filtered vector/lexical retrieval
- [x] Grounded chat with server-side provider streaming, citation validation, refusal behavior, and usage accounting
- [x] Conversation persistence, policy-controlled attachments, PII redaction, and answer feedback

Phase 3 is **complete for the verified local/deterministic scope** as of 2026-09-29. Additive
migrations 0002/0003 are applied to PostgreSQL 17. The database verifies pgvector, HNSW/GIN
indexes, embedding constraints, and citation lifecycle behavior. Provider-specific semantic quality
and production deployment controls remain rollout gates, not unverified claims.

- [x] Implemented fake/compatible providers, strict vector validation, embedding fingerprints/states
- [x] Implemented SQL authorization before hybrid candidates, deterministic fusion and reranking
- [x] Implemented structured answers, safe stage streaming, citation validation and history rechecks
- [x] Implemented conversation UI/APIs, attachments, PII masking, feedback and usage records
- [x] Offline adversarial/unit/evaluation and full regression gates: 91 tests passed
- [x] Applied migrations and verified two unchanged backfill passes (7 skipped, 0 failed) on PostgreSQL
- [x] Executed Phase 2 regression (6/6) and Phase 3 suite (52/52) against PostgreSQL
- [x] Executed login → ask → citation → feedback → persisted history E2E (8/8 Playwright)
- [ ] Live-provider synthetic smoke (configuration incomplete; not executed)
- [ ] Production rollout gates: approve/configure a live provider, evaluate Vietnamese semantic
      quality and citation entailment, certify DLP/vision handling, and broaden conflict evaluation

## Phase 4 — Cases, source viewer, and knowledge search

Phase 4 is **complete for the verified local/deterministic scope** as of 2026-09-29. Migration 0004
is additive and preserves existing data.

- [x] Exact persisted citation/chunk source viewer with request-time reauthorization, surrounding
      context, provenance, current-version enforcement, secure download, and generic unavailable state
- [x] Immediate permission-revocation handling plus tampered-ID, cross-department, guessed-resource,
      current-vs-historical, and restricted-title/count non-disclosure tests
- [x] Paginated case workspace, conversation/message/citation references, independent case policy,
      escalation, resolution, reopening/archive rules, and PostgreSQL-enforced immutable event history
- [x] Case evidence validation, quarantine, scanning, checksum, protected storage/download/removal,
      audit coverage, and strict separation from approved knowledge
- [x] Authorization-first lexical/vector/hybrid knowledge search with governance filters, pagination,
      neutral relevance labels, explicit Manager/Admin historical mode, and shared source viewer
- [x] Migration, real-database Phase 4 tests, full regression gates, Phase 4 E2E and production build
- [ ] Production S3/MinIO, enterprise malware scanner, distributed jobs/rate limits, and formal
      notification/team integration (rollout hardening; no notification is claimed)

Final gates: Phase 4 suite 21/21, complete Vitest suite 106/106, RAG evaluation 23/23,
Phase 2 database regression 6/6, Phase 3 regression 52/52, and complete Playwright suite 9/9.
Formatting, lint, strict typecheck, idempotent migration reapply, schema capability check, and the
Next.js production build passed. The expanded Phase 4 E2E also verified authorized source/case-file
downloads and immediate 404 responses after revocation or for guessed/cross-department resources.

## Phase 4.5 — End-to-end UX and product-quality pass

Phase 4.5 is **complete and verified** as of 2026-09-30. It is a presentation-only refinement of the
verified Phase 1–4 product and does not change authorization, retrieval, source reauthorization, case
policy, document lifecycle, or database contracts.

- [x] Consolidated color, surface, radius, focus, button, status, skeleton, and motion primitives
- [x] Refined responsive shell, active navigation, global search affordance, and context drawer
- [x] Added a time-aware Vietnamese welcome, restrained V/A ribbon AI orb, and useful quick starts
- [x] Reworked chat answers and processing states for assessment/action/warning/source hierarchy
- [x] Improved source provenance/context, knowledge filtering/results, case lifecycle/evidence/timeline,
      and dense document administration states without weakening any security boundary
- [x] Added useful loading, empty, unavailable, and permission-denied presentation states
- [x] Verified desktop and 390px layouts for the key workspaces with no page-level horizontal overflow
- [ ] External usability study and formal cross-browser/assistive-technology certification remain
      rollout work; this pass includes code-level semantics, focus, reduced-motion, and Playwright gates

Final gates: formatting check, lint, strict typecheck, complete Vitest suite 106/106, complete
Playwright suite 9/9, and the Next.js production build passed. The browser suite revalidated login/RBAC,
grounded chat and citations, document upload/version activation, source revocation, case evidence and
lifecycle, authorized knowledge search, and cross-department non-disclosure. Database-backed E2E waits
retain the same assertions with explicit latency budgets for the configured remote PostgreSQL service.

## Phase 4.6 — Optional live OpenAI provider

Phase 4.6 is **implemented and verified for offline contracts plus the real-database synthetic corpus**
as of 2026-09-30. It does not change the default deterministic runtime and does not begin Phase 5.

- [x] Added an explicit `LIVE_AI_ENABLED` gate and server-only OpenAI configuration
- [x] Added Responses API chat with `gpt-6-sol`, medium reasoning, Structured Outputs, typed SSE,
      `store: false`, cancellation, bounded output, and sanitized failure categories
- [x] Added `text-embedding-3-small` embeddings with exact 1536-dimension fail-closed validation
- [x] Preserved authorization-first retrieval, external-processing consent, PII masking, bounded
      context, local answer/citation revalidation, audit behavior, and usage persistence
- [x] Added gated synthetic image observation and safe short follow-up retrieval without assistant
      answers becoming authority
- [x] Added seven fixed external-allowed synthetic documents/eight versions covering OTP/lockout,
      authentication, Credit, Restricted security, prompt injection, insufficient evidence, conflict,
      and current-versus-Superseded guidance; seed reruns reconcile controlled classification/AI flags
- [x] Added a bounded ten-category `npm run test:live-ai` harness with zero-tolerance leak/citation/
      Superseded/injection/external-policy thresholds and non-secret latency/token reporting
- [x] Verified provider request/response, embedding dimension, Structured Outputs, typed streaming,
      image input, gate, timeout/auth/rate-limit/unavailable, and malformed-output behavior offline
- [x] Verified corpus counts, seed idempotency, current-version filtering, department/classification
      authorization, source-injection abstention, and safe follow-up behavior against PostgreSQL 17
- [ ] Execute the paid live smoke and live embedding backfill (not run: local key and live gate absent)
- [ ] Production rollout approval: contractual/data-residency review, certified DLP including images,
      Vietnamese semantic/citation-entailment evaluation, cost budgets, and operational monitoring

No live quality, latency, or provider token result is claimed until `npm run test:live-ai` executes
with the explicit gate. Missing live configuration is a remaining verification blocker, not a pass.
Final offline gates: PostgreSQL 17 capability/migration check and two corrected seed passes succeeded;
complete Vitest 123/123, Phase 2 database 6/6, Phase 3 69/69, Phase 4 21/21, RAG evaluation 23/23,
and Playwright 9/9 passed. Formatting, lint, strict typecheck, and the production build also passed.

## Phase 4.7.3 — Gemini adaptive model routing

Phase 4.7.3 is an additive routing and verification increment and does not begin Phase 5.

- [x] Added tiered Gemini selectors with backward-compatible legacy configuration: DEFAULT
      `gemini-3.5-flash-lite`/MEDIUM, PREMIUM `gemini-3.8-flash`/HIGH, and FALLBACK
      `gemini-3.1-flash-lite`
- [x] Added deterministic post-authorization routing: material conflict, at least four distinct
      approved source documents requiring synthesis, or a trusted internal complexity reason can
      select PREMIUM; query length and user phrasing cannot
- [x] Enforced a one-call PREMIUM budget with no retry or fallback
- [x] Limited DEFAULT fallback to rate-limit, timeout, network, and unavailable transport classes;
      authentication, safety, malformed structured output, citation, authorization, PII, and
      external-processing failures still fail closed
- [x] Preserved deterministic, compatible, compatible-internal, OpenAI, and legacy Gemini behavior
- [x] Persisted requested/actual tier and model plus deterministic routing reason through additive
      migration `0006_tiny_zodiak.sql`; existing thinking/fallback/token/latency/timestamp fields remain
- [x] Preserved `gemini-embedding-2` at exactly 1536 dimensions and exact provider/model/fingerprint
      vector-space isolation
- [x] Added a calibrated 0.70 Gemini vector confidence floor so unrelated vector-only matches abstain
      without weakening permission, lifecycle, external-processing, or citation checks
- [x] Added offline route, model, thinking, fallback-eligibility, quota, compatibility, and metadata
      regressions
- [x] Changed `npm run test:live-gemini` to the bounded DEFAULT-only Phase 4.7.3 suite; it verifies
      structured MEDIUM-thinking generation, embedding/backfill idempotency, Vietnamese grounding,
      same-conversation follow-up, and insufficient-evidence abstention without invoking PREMIUM
- [x] Live DEFAULT verification passed on 2026-09-30 with the actual
      `gemini-3.5-flash-lite`, MEDIUM thinking, no fallback, `gemini-embedding-2` at 1536 dimensions,
      two grounded current-version cases, one fail-closed insufficient case, and zero security counters
- [ ] PREMIUM live verification is intentionally skipped to preserve quota; mocked transport and
      routing tests verify `gemini-3.8-flash`/HIGH selection, single-call behavior, and no fallback

Final verified gates: migration apply/reapply and PostgreSQL 17/pgvector/index/column checks passed;
complete Vitest 148/148, Phase 2 database 6/6, Phase 3 94/94, Phase 4 21/21, RAG evaluation 23/23,
and Playwright 9/9 passed. Formatting, lint, strict typecheck, and the Next.js production build passed.
The database contains isolated deterministic and Gemini synthetic vector spaces; the bounded Gemini
backfill rerun skipped all seven already-current eligible chunks twice with zero failures.

## Adaptive conversation modes

- [x] Added deterministic pre-retrieval modes for conversation, product help, general work,
      attachments, internal knowledge, authorized case context, and out-of-scope requests
- [x] Added a typed server-only product capability manifest containing only implemented features
- [x] Bypassed retrieval and operational grounding UI for social, product, general, and attachment
      turns while preserving DEFAULT Gemini model routing for model-assisted work
- [x] Preserved strict authorization, governance, grounding, structured/citation validation, source
      reauthorization, and abstention for internal knowledge
- [x] Added authorized case context as untrusted evidence that never becomes approved knowledge
- [x] Added edit-only follow-up reuse without retrieval and substantive internal follow-up retrieval
- [x] Added discriminated chat/grounded response contracts, compact grounded presentation, and legacy
      response normalization
- [x] Added targeted router, manifest, database-orchestration, authorization, attachment, follow-up,
      missing-evidence, and response-rendering tests

## Phase 5 — Admin, audit, feedback, and analytics

- [ ] Full admin CRUD, audit explorer/export, quality dashboards, feedback triage, system settings

## Phase 6 — Security hardening and evaluation

- [ ] Entra ID/OIDC, central sessions, distributed rate limits, CSP, RLS decision, retention policies
- [ ] RAG evaluation set, authorization adversarial tests, threat-model review, penetration testing

## Phase 7 — Visual polish and demo readiness

- [ ] Production content states, responsive QA, performance budgets, cross-browser/accessibility audit
