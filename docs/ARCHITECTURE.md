# Architecture

## Decision summary

VAB Intelligence is a TypeScript modular monolith on Next.js App Router. A single deployable keeps Phase 1 operations simple while domain boundaries prevent page code from becoming the system architecture. Modules live under `src/modules/<domain>` and use `domain`, `application`, and `infrastructure` layers where each distinction has real value. Shared visual components live in `src/components`; routes compose them but do not own authorization rules.

We use **Drizzle ORM** because its typed SQL model keeps PostgreSQL concepts visible, works naturally with pgvector, and produces reviewable migrations. This is preferable here to a heavier generated client because retrieval and access queries will need deliberate SQL and index control.

Authentication uses a replaceable `AuthProvider` contract, database-verified bcrypt credentials, and short-lived signed HttpOnly cookies. This provides a small secure MVP boundary while leaving room for a future Entra ID/OIDC provider. Authorization is separate from authentication and remains unchanged when the identity provider changes.

## Runtime boundaries

- Server components/layouts: identity lookup and route authorization.
- Route handlers: validated mutations and authentication endpoints.
- Domain modules: enums, rules, and policy functions without framework state.
- Application modules: use-case contracts such as audit and permission-aware retrieval.
- Infrastructure: PostgreSQL and provider adapters.
- Client components: interaction and motion only; never authoritative access decisions.

## Module map

Foundation modules are present for `auth`, `users`, `roles`, `departments`, `documents`, `knowledge`, `rag`, `ai`, `cases`, `conversations`, `files`, `security`, `audit`, `feedback`, `analytics`, and `admin`. Empty future behavior is represented only by provider/retrieval contracts, not pretend implementations.

## Data and storage

PostgreSQL is the system of record. The migration enables `vector`, and `document_chunks.embedding` is `vector(1536)` with model metadata. This dimension is an initial compatibility assumption and must be migrated if a different embedding model is selected. Binary content stays behind `ObjectStorage`; the database records immutable keys, MIME type, byte size, and checksum.

## Phase 2 document pipeline

The upload route is a Node.js Route Handler and follows this order: authenticate Admin → Zod metadata validation → extension, size, and content-signature validation → SHA-256 duplicate check → quarantine write → scanner → approved-original promotion → transactional document/version/job persistence → extraction/OCR orchestration → structure-aware chunk replacement → `INDEX_READY`. Uploads remain `DRAFT`; activation is a separate audited transaction.

`ObjectStorage` now supports put/read/move/exists/delete and short-lived opaque read tokens. `LocalObjectStorage` is the practical development adapter and separates `quarantine`, `approved/originals`, `processed`, and `temporary`. Keys are containment-checked and never returned by document APIs. An S3/MinIO adapter can replace it without changing document services.

Parsers are registered behind `DocumentParser`. PDF retains page provenance, DOCX converts headings and tables to markdown-oriented blocks, XLSX emits per-sheet markdown tables, and TXT retains paragraph order. Images and scanned/empty PDFs flow to `OCRProvider` with Vietnamese and English requested. The default OCR adapter is intentionally unconfigured and fails safely instead of fabricating text.

Chunking groups blocks only within a common page, sheet, heading, and section context. Chunk rows snapshot document id, version id, classification, department, governance status, type, version number, effective date, and additional JSON provenance. The vector column remains null in Phase 2.

## Lifecycle and processing jobs

Governance (`DRAFT`, `ACTIVE`, `SUPERSEDED`, `EXPIRED`, `ARCHIVED`) is separate from processing (`UPLOADED` through `INDEX_READY`, plus `FAILED`/`ARCHIVED`). The domain module defines allowed transitions. A partial unique index permits only one `ACTIVE` version per logical document. Activation supersedes the prior active version and updates chunk status inside one database transaction.

Jobs support queued, running, retrying, completed, and failed outcomes with bounded attempts and safe error codes/messages. Reprocessing deletes and recreates chunks transactionally, making it idempotent. The current MVP runs processing in the upload request and exposes manual retry; a durable worker should claim queued/retrying jobs before production scale-out.

## Permission boundary

`canUserViewDocument` is the single deny-overrides-allow policy for user, role, and department principals plus classification clearance. Owner/owner-department access is the default when no matching ACL exists. Admin capability permits mutations but does not silently bypass a document ACL. Repository methods apply the policy before list/detail/duplicate/download responses. `getAuthorizedKnowledgeScope` and `getRetrievableChunksScope` are the explicit Phase 3 boundary.

## Assumptions recorded for Phase 1

- Vietnamese is the primary interface language; code and technical docs use English identifiers.
- Desktop is primary, tablet is fully usable, and mobile navigation/context use drawers.
- One primary deployment region and one PostgreSQL database are sufficient initially.
- A signed eight-hour session is acceptable for the foundation; production rollout should add central session revocation and SSO.
- Document permission semantics are deny-overrides-allow, with user/role/department principals. Final SQL policies will be implemented with ingestion/retrieval.
- UTC timestamps are stored; greetings intentionally use the browser/server local time supplied at render.
- The application currently uses safe placeholders rather than simulated AI answers.

## Dependency direction

UI → application policy → domain rules/interfaces → infrastructure adapter. Provider-specific SDK types must not cross an application contract. RAG must receive an already-authorized `RetrievalScope`; an LLM never chooses authorization.

## Phase 3 implementation (database verified)

The new RAG path uses one shared SQL authorization predicate equivalent to the existing
deny-overrides-allow/classification policy. A materialized eligible relation applies document,
version, AI, date and ACL conditions before lexical or vector candidate generation. Retrieval
does not call one document lookup per candidate. Candidate counts and context characters are
bounded in `aiConfig`. Exact cosine search within the eligible relation preserves correctness
for the small corpus; HNSW is provisioned for future measured scaling, but is not used to
approximate away eligible results.

Embeddings are generated by a separate explicit backfill/admin operation, not a paid side effect
of upload. Newly ingested chunks default to PENDING. Backfill requires Active, current,
AI-allowed, INDEX_READY records and, for external adapters, external-processing consent.
A SHA-256 fingerprint includes content/provider/model/dimension/redaction version. Database
claims prevent simultaneous jobs, expire after five minutes, and cap attempts at three per
fingerprint. Content/model changes reset eligibility. Reprocessing creates fresh chunks. Citation
chunk foreign keys become nullable on deletion so reprocessing does not fail; history withdraws
answers when the original chunk cannot be revalidated.

Hybrid ranking uses reciprocal-rank fusion with k=60. Document priority and version break ties,
rather than overriding relevance. A deterministic reranker implements the Reranker interface.
Lightweight query analysis provides intent/type hints; it never changes user scope.

Conversations belong to one authenticated user. Routes check ownership on every operation.
The memory budget is four recent user inputs, at most 1000 characters each. Previous assistant
responses are excluded from model memory. Persisted assistant messages have status, provider,
model, structured response, prompt version and grounding state. Citation rows carry immutable
document/version/chunk references plus page/sheet/section/effective-date/ranking metadata.
History revalidates source access before returning answers.

Attachment uploads reuse signature checks, quarantine/scanning and storage. They are stored
as conversation evidence and never inserted into the approved corpus. Native extracted text
is bounded and redacted. Images remain retained when vision is unavailable and are never sent
to external models; an explicitly approved internal compatible provider may describe PNG/JPEG/WEBP
evidence as a non-authoritative observation. Usage rows record known provider tokens, embedding usage, retrieval
counts, model/provider, latency and message/conversation/user identifiers. Missing token
counts remain zero for chat and null for embedding usage; they are not cost estimates.

The compatible chat adapter can consume provider SSE with bounded response size, TLS/localhost
endpoint validation, timeout and cancellation. Token text remains server-side until structured
response and citation validation completes. Database-backed tests verify migration objects,
backfill idempotency, lexical/vector/hybrid scope enforcement, permission revocation, attachment
lifecycle, persistence, provider failure, and cancellation against PostgreSQL 17.

## Phase 4 source, case, and search architecture

`knowledge/application/source-viewer.ts` is the single exact-source boundary for both citations and
direct search results. Citation requests first prove that the caller owns the originating conversation
or can access a linked case, then validate the persisted document/version/chunk relationship and
snapshotted provenance before applying the current document ACL. Search results use the same viewer
by chunk/version reference. Source context is bounded to the exact chunk and immediate neighbors;
missing, stale, tampered, or unauthorized requests collapse to one not-found response.

Case authorization is independent of document authorization. Creators/assignees and permitted
department members can view; manager/admin scope controls management operations. Conversation,
message, attachment, and citation links are references rather than duplicated histories. A case may
therefore remain visible while one of its sources becomes unavailable. `case_events` is append-only
through application services and a PostgreSQL trigger rejects direct update/delete attempts while
still allowing parent-case cascade cleanup. Escalation and resolution are state transitions, not
external notification or knowledge approval workflows.

Case files use the existing object-storage and file-safety abstractions but live under temporary case
evidence storage. Validation → quarantine → scan → checksum → promotion occurs before the database
link is exposed. Every read/remove operation rechecks case access, and evidence is never inserted into
documents or chunks.

Knowledge search materializes the same authorization predicate used by RAG before lexical or vector
candidates are generated. Filters apply inside that scoped relation. Default search only returns
current, effective, unexpired, AI-allowed, `INDEX_READY` records. Historical mode is explicit,
Manager/Admin-only, and labels Superseded/Expired versions. Pagination and bounded excerpts prevent
whole-document loading; audit metadata records mode/counts rather than raw queries or source text.

## Phase 4.6 OpenAI provider boundary

`OpenAiLlmProvider` and `OpenAiEmbeddingProvider` implement the existing provider contracts without
letting provider types cross the application boundary. OpenAI mode is selected explicitly with
`AI_PROVIDER=openai` and `EMBEDDING_PROVIDER=openai` and is additionally blocked unless
`LIVE_AI_ENABLED=true`. The chat adapter calls the Responses API with `store: false`, medium reasoning,
a strict JSON schema, bounded output, cancellation, and typed stream-event parsing. It buffers model
text server-side and returns only a schema-validated final object to the established citation validator.
The image path accepts only already-validated synthetic PNG/JPEG/WEBP evidence and returns a bounded,
non-authoritative observation.

The embedding adapter requests `text-embedding-3-small` with 1536 dimensions and rejects wrong batch
shape, ordering, or vector length. Live backfill is an explicit command, never an upload side effect;
the smoke harness further requires `metadata.synthetic=true` and caps one run at 20 chunks. Existing
fingerprints make reruns model/provider/content-aware and idempotent.

Short follow-up retrieval may include at most two prior user inputs (500 characters each). Unsafe
history and all prior assistant output are excluded. Retrieved source injection is never sent to a
provider: a primary adversarial result causes abstention, while a lower-ranked adversarial candidate
is removed so it cannot poison otherwise relevant approved evidence. All authorization, lifecycle,
external-processing, PII, context-size, citation, persistence, and usage boundaries remain upstream
or downstream of the provider and therefore apply equally to fake, compatible, and OpenAI adapters.

## Phase 4.7.3 Gemini adaptive provider boundary

`GeminiLlmProvider` maps the existing vendor-neutral contract to `generateContent` and
`streamGenerateContent`. System instructions remain separate from user/model contents, thought parts
are discarded, and Gemini JSON Schema output is still parsed by the local Zod/citation validator
before persistence. The deterministic router selects DEFAULT (`gemini-3.5-flash-lite`, MEDIUM) for
ordinary grounded work and PREMIUM (`gemini-3.8-flash`, HIGH) only for a material conflict, complex
synthesis across at least four distinct approved documents, or a trusted internal reason code. Query
length and user requests for deeper analysis are not routing authority.

PREMIUM makes one provider request and has no retry or fallback, protecting both quota and model-tier
integrity. DEFAULT retains the bounded same-model transport retry and may then use
`gemini-3.1-flash-lite` only for safe rate/timeout/network/unavailable classes. Malformed JSON,
authentication, safety, authorization, citation, and policy errors never change models.

`GeminiEmbeddingProvider` requests `gemini-embedding-2` at 1536 dimensions and validates every float
vector without padding or truncation. Document and query prefixes are distinct. Gemini fingerprints
also bind the document title and prefix profile; vector SQL requires the exact provider and model,
so changing embedding spaces triggers controlled re-embedding rather than mixed-space retrieval.
Usage rows and assistant safety metadata persist requested and actual tier/model, configured thinking
level, fallback use, deterministic routing reason, latency, timestamp, and numeric tokens. API keys
remain inside the server-only transport and are sent in `x-goog-api-key`, never URLs. Gemini vector
retrieval additionally uses a calibrated 0.70 similarity floor so unrelated vector-only candidates
fail closed; lexical and hybrid authorization/governance constraints are unchanged.

## Adaptive conversation orchestration

`routeConversationIntent` runs before retrieval using only typed application signals, bounded phrase
matching, attachment state, authorized case linkage, and the preceding persisted response mode. It
never invokes an LLM. Social turns and product help are deterministic; product answers are generated
from a typed server-only capability manifest. General work, attachment assistance, and non-policy case
discussion call the existing DEFAULT provider without Knowledge retrieval. Internal policy/document
requests and substantive internal follow-ups retain the strict RAG pipeline.

The persisted response is a discriminated `CHAT` or `GROUNDED` contract. `CHAT` responses have natural
text, an optional non-policy notice, null grounding, and no citations. `GROUNDED` responses wrap the
existing validated answer and select compact or detailed presentation without changing citation
validation. Legacy persisted grounded responses are normalized on read. Authorized case metadata and
user attachments are untrusted context and are never inserted into the approved corpus.
