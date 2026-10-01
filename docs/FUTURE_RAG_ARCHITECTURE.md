# Future permission-aware RAG architecture

## Required sequence

1. Authenticate the user and construct a server-owned principal (user, roles, departments).
2. Resolve eligible active document versions with deny-overrides-allow ACLs, classification clearance, effective/expiry dates, and AI-processing flags.
3. Search only the eligible corpus using hybrid lexical/vector retrieval. Never retrieve broadly and filter afterward.
4. Rerank with governed metadata and preserve chunk/document/version identifiers.
5. Build the prompt after PII controls; permit an external provider only when every source allows external AI processing.
6. Generate an advisory answer and validate that claims have valid citations to the exact approved version.
7. Persist sanitized conversation, citations, usage, feedback hooks, and an audit event.

`buildRetrievalScope`, `getAuthorizedKnowledgeScope`, `getRetrievableChunksScope`, and `PermissionAwareRetriever` are the implemented extension points. The scope explicitly requires active, unexpired, AI-allowed, index-ready content. Provider contracts for embeddings, LLM, OCR, scanning, redaction, and object storage isolate future vendor choices.

Chunk rows carry the exact document/version ids plus page, sheet, heading, section, classification, department, governance status, document type, version number, effective date, and JSON parser/OCR provenance. Phase 3 applies the authorized SQL scope before lexical/vector candidate generation. Eligible chunks use validated `vector(1536)` embeddings with provider/model/content fingerprints; selecting a model with another dimension requires an explicit schema migration and re-embedding rather than truncation or padding.

Activation updates both version and chunk governance status transactionally. Superseded and archived chunks remain stored for audit but are excluded by the retrieval scope. Expired active documents are surfaced for admin review and must be excluded at query time even before a lifecycle maintenance job marks them `EXPIRED`.

## Retrieval policy

An explicit user deny wins over every allow. Otherwise user, department, or role allow may grant access. Public documents may be globally visible only after the governance team approves that policy. `DRAFT`, `SUPERSEDED`, `EXPIRED`, and `ARCHIVED` content is excluded from ordinary answers. Administrators do not automatically bypass document confidentiality unless the approved access matrix says they do.

## Evaluation gates

Before production: permission-leak tests, expired/superseded-source tests, citation entailment, abstention accuracy, Vietnamese retrieval quality, prompt-injection resistance, PII handling, latency/cost budgets, and human operational review. No provider adapter should be enabled until these gates and data-processing approvals are documented.

## Verified Phase 3 implementation and production gates

Implemented modules: `rag/application/scope.ts` (SQL authorization), `retrieval.ts`
(lexical/cosine/fusion/reranking/context bounds), `embeddings.ts` (idempotent backfill),
`answer.ts` (versioned prompt, structured response, grounding and citations),
`ai/infrastructure/providers.ts` (fake and compatible HTTP adapters), and
`conversations/application` (ownership, evidence, persistence and feedback).

Grounding is STRONG only with valid cited evidence and no declared missing information/conflict;
PARTIAL requires evidence with missing information or a conflict; INSUFFICIENT has no reliable
approved grounding. Numeric confidence percentages are never generated. Conflicts are detected
conservatively for opposite obligations concerning the same action; model-declared conflicts
require at least two valid source references. This is not comprehensive contradiction detection.

The migration adds an HNSW cosine index without training-data requirements, suitable for future
growth, plus a lexical GIN index. Current materialized-scope exact search deliberately avoids
approximate-neighbor recall loss on a small corpus. Large-corpus indexing/query plans and Vietnamese
semantic retrieval quality still need measured evaluation with an approved embedding model.

Offline evaluation contains 23 synthetic queries covering current/superseded sources, departments,
restricted documents, missing evidence, conflicts, PII, source injection and fabricated citation
attempts. It uses shared policy/fusion/fake-provider code. PostgreSQL integration tests separately
exercise exact lexical/vector/hybrid queries, backfill idempotency, ownership, persistence, external
restrictions, provider failures, cancellation, attachments and citations. Both gates passed on
2026-09-29; the offline set passed 23/23, the Phase 3 suite passed 52/52, and Playwright passed 8/8.

Live-provider smoke is separate and synthetic-only. Missing credentials are reported as unverified.
The compatible adapter consumes token streams server-side while withholding unvalidated output;
an explicitly approved internal adapter supports bounded image analysis. Live-provider behavior,
multilingual quality/entailment evaluation, DLP certification and broad conflict analysis are not
claimed verified.

Phase 4 now reuses the authorized retrieval predicate for direct lexical/vector/hybrid knowledge
search and adds a shared exact-source viewer for persisted citations and search results. Source access
is rechecked at view/download time, including after permission revocation. Default direct search keeps
the Phase 3 current/effective/unexpired/AI-allowed/`INDEX_READY` boundary; explicit Manager/Admin
historical review can inspect Superseded/Expired sources only with a prominent non-current label.
Case citations remain references and never widen retrieval scope or promote resolved case evidence
into approved knowledge.

## Phase 4.6 optional provider implementation

The vendor-neutral future boundary now has a concrete, opt-in OpenAI implementation. Chat uses the
Responses API with `gpt-6-sol`, medium reasoning, strict Structured Outputs, typed streaming, bounded
output, and provider-side storage disabled. Embeddings use `text-embedding-3-small` and must return
exactly 1536 floats; changing dimensions still requires a schema migration and controlled re-embedding.
The existing fake and compatible adapters remain available, and the fake adapters remain the default.

The live evaluation harness is deliberately not a general production switch. It works only with the
seven fixed synthetic documents and their eight versions, caps embedding work and chat categories,
records source/version/grounding/citation/structure/latency/token summaries, and enforces zero leakage,
fabricated-citation, Superseded-source, prompt-injection, and external-processing violations. The
corpus includes current/superseded OTP guidance, authentication, Credit, Restricted security,
adversarial source text, missing evidence, conflicting controls, synthetic image evidence, and a
follow-up. Missing credentials or a disabled gate means live results are unverified, not skipped-pass.

## Phase 4.7.3 Gemini adaptive implementation

The same provider contracts include Gemini without replacing the deterministic, compatible, or OpenAI
adapters. Ordinary grounded work uses `gemini-3.5-flash-lite` with MEDIUM thinking. A deterministic,
post-authorization router selects `gemini-3.8-flash` with HIGH thinking only for material conflict,
complex synthesis across at least four distinct approved documents, or trusted application-declared
complexity. User wording and prompt length never promote a request. PREMIUM has a one-call budget and
no fallback. Only safe DEFAULT transport failures can select `gemini-3.1-flash-lite`.

`gemini-embedding-2` remains at the existing 1536-dimensional database contract. Query/document
retrieval prefixes, provider/model/title-aware fingerprints, and exact retrieval-space matching prevent
incompatible vector mixing and make controlled backfill idempotent. A Gemini-specific 0.70 vector
confidence floor rejects unrelated vector-only matches while lexical/hybrid evidence remains available.

The Phase 4.7.3 Gemini harness is intentionally DEFAULT-only. It verifies the exact DEFAULT model,
MEDIUM thinking, structured output, 1536-dimensional embedding, idempotent synthetic backfill,
Vietnamese grounded/follow-up behavior, and a no-source abstention. It asserts that fallback and
PREMIUM were not used. PREMIUM live verification remains a separately authorized quota-consuming step.
