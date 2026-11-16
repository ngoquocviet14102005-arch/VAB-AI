# VAB Intelligence

VAB Intelligence is a secure internal AI workspace. Phases 1–4 are implemented and verified against the configured PostgreSQL development database. Phase 3 provides grounded, permission-aware RAG and chat; Phase 4 adds reauthorized exact-source viewing, auditable case workflows and evidence files, and direct lexical/vector/hybrid knowledge search.

Development defaults to deterministic fake AI/embedding providers. Phase 4.6 adds a gated OpenAI
Responses API adapter and a 1536-dimensional `text-embedding-3-small` adapter while preserving the
compatible HTTP adapters. The OpenAI integration is offline-contract and database-corpus verified;
live quality is intentionally unverified until an explicit paid smoke is run with local credentials.
Phase 4.7 adds an independently selectable Gemini adapter. Phase 4.7.3 routes ordinary requests to
`gemini-3.5-flash-lite` with MEDIUM thinking, reserves `gemini-3.8-flash` with HIGH thinking for
deterministically identified premium work, and limits `gemini-3.1-flash-lite` to safe DEFAULT-tier
transport fallback. `gemini-embedding-2` remains fixed at exactly 1536 dimensions. Fake, compatible,
and OpenAI modes remain available.
Conversation orchestration is adaptive: greetings and product help are handled locally, general work
and attachment tasks use normal assistant responses without Knowledge retrieval, and only internal
policy/document requests enter the strict permission-aware RAG path. Linked case context remains
authorized, untrusted context and never becomes approved knowledge automatically.
Production refuses fake providers. The checked-in OCR and malware-scanning adapters retain their
Phase 2 deployment limitations.

The visual language is VietABank-inspired; the colors in this repository are a project palette and are not claimed as official brand guidelines.

## Local setup

Requirements: Node.js 22 LTS (recommended), Docker Desktop, and npm.

```bash
docker compose up -d postgres
copy .env.example .env.local
# Set DATABASE_URL to the PostgreSQL role/database you actually provisioned.
# Replace AUTH_SECRET and STORAGE_SIGNING_SECRET with random values of at least 32 characters.
npm install
npm run db:check
npm run db:migrate
npm run db:seed
npm run db:seed
npm run db:seed:phase5b
npm run test:db
npm run dev
```

Database, seed, Vitest, and Playwright scripts load `.env` followed by `.env.local`; an existing
process environment value still takes precedence. `db:migrate` and `db:seed` now fail closed when
`DATABASE_URL` is absent instead of trying undocumented fallback credentials. Use a connection URL
of the form `postgresql://<user>:<password>@<host>:<port>/<database>?sslmode=<required-mode>` with
credentials supplied by your database administrator. The role must be allowed to create the
`vector` extension, or the extension must be installed by a database administrator before running
the migrations.

Running `db:seed` twice is part of local verification. Synthetic users, memberships, permissions,
documents, versions, chunks, and processing jobs are inserted idempotently.
- `npm run db:seed`: Seeds foundational RBAC roles, departments, demo users, documents, and chunks.
- `npm run db:seed:phase5b`: Seeds Phase 5B enterprise organizational structure, functional roles, positions, restricted groups, and sample V2 access policies.
- `npm run db:seed:all`: Convenience runner executing both seed stages sequentially.

Local originals are written below `.data/storage` in separate `quarantine`, `approved/originals`, `processed`, and `temporary` areas. Override the root with `OBJECT_STORAGE_LOCAL_ROOT`. When running in Docker, a named volume `vab_storage` is mounted to `/app/.data/storage` ensuring persistence across container restarts. Production must replace the local storage and development scanner adapters with approved S3-compatible storage and malware scanning services (e.g., ClamAV daemon).

Open `http://localhost:3000`. For a full container build, run `docker compose --profile full up --build` after creating `.env.local`.

## Synthetic demo accounts

All demo accounts use the non-production password `DemoOnly!2026`:

- `employee@demo.local` — Employee, Operations
- `manager@demo.local` — Manager, Operations
- `admin@demo.local` — Admin, IT
- `credit.employee@demo.local` — Employee, Credit

These credentials are intentionally synthetic. Never enable `ENABLE_DEMO_AUTH` in production; the seed accounts use bcrypt hashes and normal database authentication.

## Quality commands

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:db
npm run test:phase3
npm run test:phase4
npm run eval:rag
npx playwright install chromium
npm run test:e2e
npm run build
```

Useful database commands: `npm run db:check`, `npm run db:generate`, `npm run db:migrate`, and
`npm run db:seed`. `db:check` reports only non-secret connectivity and schema capability booleans; it
does not print the connection URL.
`npm run db:generate` includes a narrow Windows/Node 24 `os.userInfo` fallback used only by the
Drizzle CLI. Node 22 LTS remains the recommended runtime.

### Current database verification status

Phase 2 was verified against PostgreSQL 17 on 2026-09-29. The idempotent migration confirmed the
pgvector extension, the `vector(1536)` chunk column, and the partial unique index that permits only
one Active version per logical document. The synthetic seed completed twice without duplication;
all 6 database integration tests and all 7 Playwright tests executed and passed with no skips.
Verification covered seed topology, server-side authorization and duplicate non-disclosure,
retrieval-scope filtering, transactional version supersession, and the synthetic upload pipeline
through scanning, parsing, chunking, `INDEX_READY`, processing-job completion, and audit logging.

## Security boundary

Frontend visibility is only a convenience. Every document API authenticates and authorizes server-side, validates mutation payloads with Zod, and evaluates document ACLs before returning metadata, previews, duplicate references, or downloads. Uploaded binaries are represented by object-storage keys, never PostgreSQL blobs. See [docs/SECURITY.md](docs/SECURITY.md).

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Security](docs/SECURITY.md)
- [Product specification](docs/PRODUCT_SPEC.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Future RAG architecture](docs/FUTURE_RAG_ARCHITECTURE.md)

## Phase 3 setup and verification

Apply the additive migrations before opening the new chat UI:

```bash
npm run db:migrate
npm run db:seed
npm run embed:backfill
npm run embed:backfill
npm run test:phase3
npm run eval:rag
npm run test:e2e
npm test
npm run build
```

Keep provider credentials only in server environment variables. Set `AI_PROVIDER=compatible`,
`AI_MODEL`, `AI_BASE_URL`, `AI_API_KEY`, `EMBEDDING_PROVIDER=compatible`,
`EMBEDDING_MODEL`, `EMBEDDING_BASE_URL`, and `EMBEDDING_API_KEY` for the compatible JSON API
adapter. Base URLs include the API version prefix; endpoints appended are `/chat/completions`
and `/embeddings`. The embedding endpoint must support 1536 dimensions. Vectors are never
truncated or padded. `npm run ai:smoke` sends only synthetic public data and reports a
configuration requirement when variables are missing.

Fake providers are deterministic local test adapters, not a semantic-quality claim. The fake LLM
returns excerpts and labels them as demonstration output. Compatible providers are conservatively
classified as external; no environment toggle silently converts them to trusted internal providers.
Seeded documents prohibit external processing by default.

The compatible adapter consumes provider SSE when `AI_STREAMING=true`, but model tokens remain
server-side until the structured answer and citations pass validation. The browser receives real
processing states and then the validated final result; partial or unvalidated citations are never
presented as trusted output. `AI_PROVIDER=compatible-internal` is available only with the explicit
`AI_INTERNAL_APPROVED=true` deployment gate. It can analyze PNG/JPEG/WEBP evidence when
`AI_VISION_ENABLED=true`; compatible external providers never receive raw images. Native text
extraction uses the Phase 2 parsers, while scanned documents still require an approved OCR adapter.

Verification on 2026-09-29: additive migrations applied and reapplied safely; PostgreSQL 17,
pgvector, `vector(1536)`, HNSW/GIN indexes, embedding constraints, and the one-Active-version index
were checked in the real database. Two final deterministic backfill passes each reported 0 ready,
7 unchanged skipped, and 0 failed. The Phase 3 suite passed 52/52, the complete Vitest suite passed
91/91, the Phase 2 database regression passed 6/6, the synthetic RAG evaluation passed 23/23, and
Playwright passed 8/8 including login → grounded answer → citation → feedback → persisted history.
Formatting, lint, typecheck, and the production build also pass. Live-provider smoke was not run
because the required provider configuration is absent; no live-provider quality claim is made.

The offline evaluation checks policy/ranking/citation behavior with synthetic fixtures; it is not
a PostgreSQL retrieval benchmark. Run the separate database suite to verify SQL parity. Evaluation
threshold is 100% of expected sources/forbidden-source exclusions, grounding, conflict and escalation
assertions. The dataset is in `src/modules/rag/evaluation/queries.json`.

## Phase 4 source, case, and search verification

Apply the additive Phase 4 migration, then run the focused database and browser gates:

```bash
npm run db:migrate
npm run test:phase4
npm run test:e2e
```

Citation and search-result source requests resolve the exact persisted document version and chunk.
Every open and download rechecks the current session, ACL, department/role scope, classification,
version relationship, and citation relationship. Revoked, guessed, or tampered resources return the
same non-disclosing not-found response. Current results require effective, unexpired, AI-allowed,
`INDEX_READY` content. Manager/Admin historical review is explicit and labels Superseded/Expired
content as non-current guidance.

Cases can reference a conversation, selected persisted messages, attachments, and citations without
copying the full chat. Owner/department/manager/admin policy is enforced independently of document
authorization, so case access never grants source access. Status, priority, escalation, resolution,
attachment, citation, and conversation-link events are append-only; PostgreSQL rejects ordinary
event updates/deletes. Case evidence reuses validation, quarantine, scanning, checksum, storage,
authorization, and audit controls and never enters the approved knowledge corpus automatically.

Verified locally on 2026-09-29 against PostgreSQL 17: migration 0004 applied and reapplied safely;
the focused Phase 4 suite passed 21/21, the complete Vitest suite 106/106, and the complete
Playwright suite 9/9 without skips. The E2E
flow covers exact citation opening, immediate revocation, conversation-to-case creation, evidence
upload, escalation/resolution, knowledge search/source opening, and cross-department denial. See the
implementation plan for the complete regression-gate results and remaining production limitations.

## Phase 4.5 product experience

Phase 4.5 refines the existing Phase 1–4 product without changing its security or data contracts. The
application now uses a consistent VietABank-inspired shell, surface and action hierarchy, time-aware
Vietnamese welcome, abstract V/A ribbon AI state, structured grounded-answer layout, exact-source
drawer, operational case workspace, authorized knowledge search, and dense document administration
view. Loading, empty, unavailable, revoked, and reduced-motion states share the same interaction rules.

The responsive baseline is desktop plus a 390px mobile viewport. Navigation and session context become
drawers, filters and cards stack, and wide operational tables scroll inside their own container instead
of widening the page. Keyboard focus remains visible, statuses include text rather than relying on color,
and the shell includes a skip link. The canonical tokens and component conventions are documented in
`docs/DESIGN_SYSTEM.md`.

Run the presentation regression gates with the same configured synthetic database used by Phase 4:

```bash
npm run format
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

No Phase 5 admin CRUD, audit explorer, feedback analytics, or system-management behavior is included
in this pass.

Verified locally on 2026-09-30: formatting, lint, strict typecheck, the complete Vitest suite 106/106,
the complete Playwright suite 9/9, and the Next.js production build passed. Desktop and 390px visual
checks covered home/chat, authorized knowledge search, loaded source context, case detail, and document
administration with no page-level horizontal overflow. Formal multi-browser and assistive-technology
certification remains rollout work rather than a claim of this pass.

## Phase 4.6 optional live OpenAI verification

The default remains deterministic and makes no paid calls. To opt into the bounded, synthetic-only
OpenAI smoke, configure these server-only values in `.env.local`:

```dotenv
LIVE_AI_ENABLED=true
AI_PROVIDER=openai
AI_MODEL=gpt-6-sol
AI_REASONING_EFFORT=medium
AI_STREAMING=true
AI_VISION_ENABLED=true
EMBEDDING_PROVIDER=openai
EMBEDDING_MODEL=text-embedding-3-small
OPENAI_API_KEY=<locally-provisioned-key>
```

Then run:

```bash
npm run db:seed
npm run test:live-ai
```

`test:live-ai` refuses to run without both the key and `LIVE_AI_ENABLED=true`. It probes the exact
1536-dimensional embedding contract, backfills at most 20 eligible synthetic chunks, and runs ten
bounded categories: single-source, multi-source, current-versus-superseded, insufficient evidence,
conflict, unauthorized department, PII redaction, source prompt injection, synthetic image input,
and same-conversation follow-up. Its report contains category outcomes, source/version identifiers,
grounding, citation/structure checks, latency, and provider token usage—not prompts, source bodies,
attachments, credentials, or environment values.

Only Active, effective, unexpired, AI-enabled, externally permitted, `INDEX_READY` synthetic rows
are eligible for live backfill or outbound context. Authorization-first retrieval, PII masking,
exact citation revalidation, usage persistence, and final-answer validation are unchanged. Typed
stream events are consumed server-side; the browser receives progress plus the validated final
answer. Synthetic PNG/JPEG/WEBP observations are labeled as user evidence, never policy authority.

As of 2026-09-30, the OpenAI adapter request/response, Structured Outputs, typed streaming, image,
failure mapping, live gate, and dimension contracts pass mocked offline tests. The seven-document,
eight-version synthetic live corpus passes real-PostgreSQL idempotency, authorization, lifecycle,
prompt-injection, and follow-up checks. No live call or live embedding backfill was executed because
the local key/gate were absent, so no semantic-quality, live latency, or live token-usage claim is made.
Final Phase 4.6 offline gates: PostgreSQL 17 capability/migration check passed; the corrected seed
passed twice; complete Vitest passed 123/123; Phase 2 database passed 6/6; Phase 3 passed 69/69;
Phase 4 passed 21/21; RAG evaluation passed 23/23; Playwright passed 9/9; formatting, lint, strict
typecheck, and the production build passed.

## Phase 4.7.3 adaptive Gemini routing

Gemini remains opt-in. Put the key only in the server environment and configure `.env.local` without
committing it:

```dotenv
LIVE_AI_ENABLED=true
AI_PROVIDER=gemini
AI_DEFAULT_MODEL=gemini-3.5-flash-lite
AI_DEFAULT_THINKING_LEVEL=medium
AI_PREMIUM_MODEL=gemini-3.8-flash
AI_PREMIUM_THINKING_LEVEL=high
AI_FALLBACK_MODEL=gemini-3.1-flash-lite
AI_STREAMING=true
AI_VISION_ENABLED=true
EMBEDDING_PROVIDER=gemini
EMBEDDING_MODEL=gemini-embedding-2
EMBEDDING_DIMENSION=1536
GEMINI_API_KEY=<locally-provisioned-key>
```

The tiered variables take precedence when present. Existing deployments that only define `AI_MODEL`,
`AI_THINKING_LEVEL`, and `AI_FALLBACK_MODEL` keep the previous single-primary behavior. Run
`npm run db:migrate`, `npm run db:seed`, then `npm run test:live-gemini`. The Phase 4.7.3 command is a
bounded DEFAULT-tier verification: it checks structured generation with MEDIUM thinking, an exact
1536-dimensional embedding, idempotent synthetic backfill, a Vietnamese grounded question, a
same-conversation follow-up, and an insufficient-evidence abstention. It never spends PREMIUM quota.

Gemini document embeddings use a title/text retrieval prefix, while queries use a query-specific
prefix. Fingerprints include provider, model, dimension, redaction version, title, and prefix profile;
retrieval additionally requires an exact provider/model/fingerprint match. Consequently OpenAI, fake,
compatible, and Gemini vectors cannot be mixed. Backfill is limited to eligible synthetic rows and
its immediate rerun must be idempotent.

Routing is deterministic and occurs only after authorization, governance filtering, injection
filtering, and source revalidation. Material conflicts, synthesis across at least four distinct
approved documents, or a trusted application-supplied complex-reason code select PREMIUM. Prompt
length and user wording such as “analyze carefully” never do. PREMIUM receives one request with no
retry or fallback. DEFAULT may use `gemini-3.1-flash-lite` only for rate limiting, timeout, safe network
failure, or confirmed provider unavailability. Authentication, malformed structured output, provider
safety blocks, authorization/citation failures, PII controls, and external-processing denial fail
closed. Usage records persist requested/actual tier and model, thinking level, fallback flag, routing
reason, latency, timestamp, and numeric token counts; no prompt, response, chain-of-thought, or secret
is added to usage metadata.

Live DEFAULT verification on 2026-09-30 passed with the actual `gemini-3.5-flash-lite` model, MEDIUM
thinking, no fallback, and `gemini-embedding-2` at 1536 dimensions. Synthetic backfill was already
current and two immediate passes skipped all seven eligible chunks without failure. The Vietnamese
grounded and follow-up cases cited only the current OTP SOP v2; the unrelated synthetic case returned
no sources and `INSUFFICIENT`. Authorization-leak, fabricated-citation, Superseded-as-current,
prompt-injection, and external-processing counters were all zero. PREMIUM live execution was
intentionally skipped to preserve quota, so no live claim is made for `gemini-3.8-flash` in this phase.

Final Phase 4.7.3 gates: migration apply/reapply and PostgreSQL 17/pgvector/index/column checks passed;
complete Vitest passed 148/148; Phase 2 database passed 6/6; Phase 3 passed 94/94; Phase 4 passed 21/21;
RAG evaluation passed 23/23; Playwright passed 9/9; formatting, lint, strict typecheck, and the Next.js
production build passed.

## Adaptive conversation modes

The server routes each turn deterministically before retrieval. Supported modes are
`CONVERSATIONAL`, `PRODUCT_HELP`, `GENERAL_WORK_ASSIST`, `ATTACHMENT_ASSIST`, `INTERNAL_KNOWLEDGE`,
`CASE_CONTEXT`, and `OUT_OF_SCOPE`. Routing uses bounded phrases, attachment/case state, and the prior
assistant mode; it does not make a classification model call and does not promote long prompts to
internal retrieval or PREMIUM Gemini.

Product help comes from a typed server-only manifest of implemented features. General and attachment
assistance uses the DEFAULT provider and labels general banking knowledge or user/case evidence as
non-policy. Edit-only follow-ups such as “Ngắn hơn” reuse the previous answer without retrieval.
Substantive internal follow-ups continue through authorization-first retrieval. Internal Knowledge
responses retain grounding and fail-closed citations, while normal chat responses omit operational
cards, grounding badges, and empty source sections.
