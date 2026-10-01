# Security foundation

## Implemented controls

- Passwords are bcrypt-hashed with cost 12 in the seed and compared server-side.
- Sessions are signed with HS256 using an environment secret of at least 32 characters and stored in `HttpOnly`, `SameSite=Strict`, production-`Secure` cookies.
- Protected routes are redirected early by `proxy.ts`; the authenticated layout then validates the token cryptographically. Privileged pages call `requirePermission` server-side.
- Zod validates login payloads; responses use generic errors and never return stack traces.
- Login has an in-memory rate-limit adapter. Replace it with a shared Redis/database implementation before multi-instance production deployment.
- Audit events cover login, failed login, logout, admin access, and permission denial without passwords or raw sensitive request payloads.
- Security headers disable framing, MIME sniffing, camera, microphone, and geolocation.
- Files are modeled as object-storage references and have scanner status fields. No binary content is stored in PostgreSQL.
- RAG contracts require permission scope before retrieval. External AI use is independently governed per document.
- Uploads are size-limited, filename-sanitized, extension-checked, MIME-sniffed from bytes, SHA-256 hashed, and written to quarantine before scanning. Office macro packages are rejected by the development scanner and are never executed.
- The development scanner is fail-closed in production. Scanner failures and malicious results remain quarantined, stop parsing, and create audit events.
- Document list, detail, duplicate warning, preview, and download all apply the centralized document access policy. Unauthorized resources return a non-disclosing not-found response.
- Download responses are authenticated, permission-checked, `no-store`, and never expose a filesystem or object-storage key. The local adapter's optional signed tokens are encrypted and capped at five minutes.
- Version activation and permission replacement are transactional. A database partial unique index is a second line of defense for the one-active-version rule.
- Audit coverage includes upload, scan/processing failure, reprocess, metadata and permission changes, version creation/activation/supersession/archive, download, and permission denial. Full extracted text is excluded from audit metadata.

## Threat model notes

The primary risks are broken object-level authorization, prompt-based data exfiltration, stale/superseded policy use, malicious file uploads, excessive audit data, and compromised credentials. Hidden navigation is never a control. Retrieval results must be filtered by user, role, department, document lifecycle, classification, and AI-processing flags before semantic ranking.

## Production hardening backlog

- Corporate Entra ID/OIDC with MFA and conditional access.
- Central revocable sessions, key rotation, CSRF tokens for sensitive mutations, and distributed rate limits.
- CSP with nonces, trusted proxy/IP handling, dependency scanning, secret manager integration, and structured redacted security logging.
- Production ClamAV/equivalent scanning, content disarm/reconstruction, and an approved S3-compatible adapter. The current scanner and local filesystem adapter are development-only.
- Database least-privilege roles, encrypted backups, RLS evaluation, retention policies, and restore drills.
- Formal authorization matrix, adversarial prompt tests, audit export/alerting, and penetration testing.

`ENABLE_DEMO_AUTH` is refused when `NODE_ENV=production`. Demo credentials are synthetic and must never be reused.

## Phase 2 known limitations

- No production OCR service is configured; image/scanned uploads fail into a reviewable processing state until an approved provider is wired.
- Processing is synchronous in the upload request. Job records and retry rules are durable, but a worker/queue lease model is still required for multi-instance production.
- MIME sniffing and macro signature checks are defense-in-depth, not substitutes for enterprise malware scanning or content disarm.
- Classification clearance is currently role-derived. Production rollout needs an approved user-clearance source and access matrix.

## Phase 3 controls and verification boundary

Server-only provider adapters keep credentials outside browser bundles and use bounded
requests with cancellation and timeouts. Compatible adapters are external by default. The
`compatible-internal` adapter requires the explicit `AI_INTERNAL_APPROVED=true` deployment gate.
The SQL source relation excludes externally prohibited documents before external LLM context
selection. Embedding backfill applies the same outbound policy. Queries, extracted attachment
text and source text are masked by the PII service before outbound processing. Heuristics cover
email, customer IDs and long phone/card/account/national-ID-like numbers. This is a conservative
masker, not certified DLP; raw images are never sent externally because image PII redaction is
not implemented. An approved internal compatible provider may analyze supported images, and its
output is labeled user-provided observation rather than policy authority.

The versioned system prompt treats source text, attachments and history as untrusted data.
Obvious permission-exfiltration/system-prompt requests abstain. Obvious injected instructions
in retrieved source content also abstain. These pattern checks supplement, rather than replace,
the authorization boundary. No model has tools to expand scope or access documents.

Zod validates structured answers. Unknown citation IDs, ungrounded recommended actions and
invalid conflict references fail closed. A second database check validates current authorization,
version/content and citation metadata before persistence. Persisted history is rechecked when
read. Citation-ID validation does not prove semantic entailment; live-model adversarial and
citation-entailment evaluations remain required before deployment.

NDJSON emits stage updates and only the validated final answer. Cancellation/provider errors
persist FAILED/CANCELLED states where database access remains available. Rate limits use the
existing in-memory abstraction for chat, attachment uploads and embedding generation. Production
multi-instance deployment still requires a distributed limiter, durable workers and approved
antivirus/OCR/storage adapters.

Phase 3 audit events contain identifiers, counts/status and prompt version, never full source
content or raw prompts. Audit failure logs omit database error details. Migrations and real-database
tests have executed: source filtering, external-processing denial, permission revocation, attachment
handling, citation validation, cancellation, and chat E2E all passed. Live-provider adversarial,
semantic-quality, DLP and citation-entailment review remain mandatory production rollout gates.

## Phase 4 source, case, and search controls

Source-viewer endpoints do not trust citation, version, document, or chunk identifiers from the
browser. Each request reauthenticates and verifies ownership or authorized case linkage, exact
persisted relationships and provenance, and the current document ACL/classification/governance state.
Denied, revoked, malformed, and nonexistent resources return an equivalent not-found response. The
download endpoint repeats document/version authorization and records both attempts and denials without
exposing storage keys or permanent URLs.

Cases have a separate authorization predicate covering creator/assignee, department, manager, and
admin scope. Access to a case does not confer access to its citations. Event writes are generated by
trusted case transitions; event payloads contain safe metadata, escalation text is PII-redacted, and
a database trigger makes history immutable to normal update/delete operations. Case file requests
repeat case authorization and use the upload validation, quarantine, fail-closed scanner, checksum,
and object-storage boundary. Evidence remains outside approved document retrieval.

Direct search applies authorization and lifecycle filters before candidate generation, counts, and
pagination. Restricted titles and content cannot enter results, counts, facets, or source URLs.
Historical review is opt-in and role-restricted, and its source viewer carries an explicit non-current
warning. Audit rows cover source view/download/denial, search counts/mode, case lifecycle, and case
file transfer without recording full queries, excerpts, or storage paths.

Remaining production gates are unchanged: approved enterprise storage/scanning, central sessions,
distributed limits, formal permission matrix/RLS decision, retention rules, and a broader timing and
traffic-analysis review. Phase 4 does not claim external escalation notifications or automatic
promotion of resolved cases to approved knowledge.

## Phase 4.6 live-provider controls

OpenAI mode is deny-by-default. A server-only key is insufficient by itself: both provider selectors
and `LIVE_AI_ENABLED=true` must be present, fake providers remain the development default, and no key
or URL is printed by checks or reports. Requests use bounded timeouts and cancellation, classify
authentication/rate-limit/timeout/unavailable failures without echoing response bodies, and set
Responses API storage off. Provider failures produce the existing non-grounded failure state rather
than partial output or fallback invention.

Outbound context is selected only after the SQL ACL/classification/current/effective/unexpired/
AI-processing/`INDEX_READY` predicate. External adapters add the per-document external-processing
flag; live smoke backfill additionally requires synthetic chunk metadata. Queries, text evidence,
source text, and titles pass through the existing PII masker. Raw image bytes are permitted only in
the explicit gated OpenAI vision path for synthetic test evidence; this is not approval for customer
images or a claim of certified image DLP.

Responses use strict Structured Outputs and still pass local Zod, citation-ID, grounding, conflict,
and second database authorization checks. Typed SSE deltas remain server-side. Only progress states
and the validated final answer cross the browser boundary. The bounded smoke fails if it observes any
authorization leak, fabricated citation, Superseded source, followed source injection, or external-
processing violation. Live provider quality, latency, token usage, Vietnamese entailment, and vision
behavior remain unverified whenever the paid smoke has not actually executed.

## Phase 4.7.3 Gemini adaptive-routing controls

Gemini uses the same deny-by-default live gate, authorization-first retrieval, external-processing
consent, PII masking, source-injection filtering, citation revalidation, and synthetic-image-only
exception as the OpenAI adapter. The server transport supplies `GEMINI_API_KEY` only through the
provider header and never logs response bodies, request bodies, URLs containing credentials, or keys.

Routing cannot widen data scope: it runs after authorization, lifecycle and external-processing
filters, PII masking, injection filtering, and source revalidation. Only deterministic evidence state
or a trusted server-side reason code can select PREMIUM; user wording and query length cannot. PREMIUM
uses one request with no fallback or retry. DEFAULT fallback is permitted only for sanitized
rate-limit, timeout, network, and unavailable transport errors. Authentication, provider safety,
malformed structured output, permission/citation validation, PII checks, and external-processing
denial fail closed. Thought parts never enter application output.

Persisted observability is limited to provider, requested/actual tier and model, thinking-level label,
fallback boolean, deterministic reason code, numeric tokens, timestamp, counts, and latency. It does
not persist prompts, responses, secrets, chain-of-thought, or provider payloads.

Embedding fingerprints and vector queries bind provider/model/dimension/redaction profile; Gemini also
binds the title and query/document prefix profile. This prevents a previous fake, compatible, or
OpenAI vector from being treated as a Gemini vector. Live re-embedding remains a deliberate bounded
operation over synthetic eligible rows and is not an upload side effect.

Gemini vector candidates must also meet the provider-specific 0.70 similarity floor. This confidence
gate was calibrated against synthetic relevant and unrelated queries and prevents semantically generic
vector-only matches from creating false grounding. Citation validation and the second authorization
check remain mandatory after retrieval.

## Adaptive conversation security boundary

Intent routing cannot grant access and runs before retrieval. Only `INTERNAL_KNOWLEDGE` and a
knowledge-seeking `CASE_CONTEXT` execute the existing authorization-first RAG path. Other modes receive
no Knowledge chunks. Unsafe disclosure/injection requests and unsafe attachment text route to a local
`OUT_OF_SCOPE` response without model or retrieval calls.

General assistance receives only PII-redacted user text, bounded safe history, scanned/extracted
attachment text, and authorized case metadata. Its system contract forbids representing model
knowledge, attachment evidence, or case evidence as internal policy. General responses cannot persist
citations. Product help is served from a typed manifest and never reads environment variables, prompts,
credentials, or hidden configuration. Source reauthorization and fail-closed citation handling remain
unchanged for grounded responses.
