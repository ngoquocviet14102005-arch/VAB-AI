# VAB Intelligence — Authoritative Project Context & Technical Reference

**Document Version**: 1.2.1  
**Current Branch**: `phase-5d-delegation`  
**Current Checkpoint**: `bfa884b5ad3f9d6aef82b7b8630302f8a957c5b1` (canonical timeline freeze, 2026-10-03)  
**Final Phase 5 Audit Checkpoint**: `210e82b27eddd134ad83aba2f81ba65b509912e8` (PASS; Phase 5 FROZEN, 2026-10-03)  
**Classification**: Internal Technical Reference & Reporting Context  
**Target Audience**: Academic Evaluators, Technical Auditors, AI Reporting Models (specifically Claude)  

---

## Executive Summary & System Verification State

VAB Intelligence is a secure, permission-aware internal AI workspace and enterprise Retrieval-Augmented Generation (RAG) platform designed for banking operations. The project was conceived and developed as an independent engineering initiative motivated by operational knowledge management challenges observed during an internship in a commercial banking environment. The system is engineered to eliminate generative hallucinations, enforce multi-tier organizational data boundaries, preserve exact document provenance, and maintain a defense-in-depth security perimeter.

> [!IMPORTANT]
> **Institutional Scope Notice**: This is an independent local/student software prototype. VietABank has not formally commissioned, approved, reviewed, deployed, or adopted this project. All references to VietABank governance bodies, divisions, and operational documents describe project data modeling baselines and synthetic evaluation fixtures rather than production deployment assertions.

### Current Subsystem Frozen State

| Subsystem / Milestone | Git Commit Reference | Implementation Status | Detailed Verification State |
| :--- | :--- | :--- | :--- |
| **VAB Product UI v1** | `896d5da` | `FROZEN` | `TESTED` (historical Playwright E2E 9/9, Responsive Desktop/390px baseline verified; preserved through AI Core freeze `3e33e2c`) |
| **VAB Interaction Layer v1** | `896d5da` | `FROZEN` | `TESTED` (7-mode deterministic adaptive routing, structured stream consumption; preserved through AI Core freeze `3e33e2c`) |
| **VAB Intelligence AI Core v1** | `3e33e2c` | `FROZEN` | Component-level status: <br>• **Docling Parser**: `REAL-RUNTIME-VALIDATED` (v2.132.0, Python 3.13)<br>• **BGE Reranker**: `REAL-RUNTIME-VALIDATED` (v2-m3, PyTorch)<br>• **Presidio PII Guard**: `REAL-RUNTIME-VALIDATED` (v2.2.364)<br>• **ClamAV Gateway**: `IMPLEMENTED`, `TESTED` (harness verified; `NOT-LIVE-VALIDATED` on host)<br>• **Langfuse Tracing**: `IMPLEMENTED`, `TESTED` (SDK verified; `NOT-LIVE-VALIDATED` against live cloud)<br>• **Official Ragas Judge**: `NOT-LIVE-VALIDATED` (live judge opt-in not run in baseline) |
| **Phase 5 Master Specification** | `a7aa22e` | `FROZEN` | Specification complete (`docs/architecture/phase-5-enterprise-authorization.md`) |
| **Phase 5A Foundation Implementation** | `dd06ceb`, `7188f17` | `FROZEN` | Drizzle additive schema (14 tables, 4 enums), `AuthorizationEngineV2`, historical 50/50 unit tests and local runtime validation |
| **Phase 5A Runtime Validation** | `7188f17` | `FROZEN` | `LOCAL-DB-VALIDATED`, `TESTED` (runtime boundary gate, 34/34 golden RAG cases) |
| **Phase 5B VAB Org Skeleton & KHDN Pilot** | `bac1f4c` | `FROZEN` | `LOCAL-DB-VALIDATED`, `TESTED` (18/18 scenarios, 34/34 golden RAG, 0 leaks to BGE/provider) |
| **Phase 5C Admin Workspace & Permission Simulator** | `358aacf` (implementation `6ee34e7`) | `FROZEN` | `LOCAL-DB-VALIDATED`, `TESTED`; protected `/app/admin` workspace and simulator share the retrieval authorization path; assignment defect subsequently fixed in Final Audit |
| **Phase 5D Secure Temporary Delegation** | `2f9b052fc8148c38ddfc36219f3ca5b7a60c98e6` | `FROZEN` | `LOCAL-DB-VALIDATED`, `TESTED`; time-bound lifecycle, dynamically bounded delegation authority, runtime use and audit events |
| **Final Phase 5 Audit** | `210e82b27eddd134ad83aba2f81ba65b509912e8` | `PASS` | Targeted security/admin 112/112; RAG regression 34/34; lint/typecheck passed; post-fix Playwright mutation 1/1; local fixture integrity verified |
| **Phase 5 Overall** | `210e82b27eddd134ad83aba2f81ba65b509912e8` | `FROZEN` | Implemented enterprise authorization scope verified locally; broader Enterprise Operations and production/staging gates remain pending |
| **Canonical Project Timeline** | `bfa884b5ad3f9d6aef82b7b8630302f8a957c5b1` | `FROZEN` (planning document) | `docs/project-management/Timeline_v2_Canonical.md`; reviewed Phase 6–7 plan remains 62 PL tasks / 150.5h; no Phase 6–7 execution or implementation freeze |
| **Phase 6 — Security Hardening & Production Readiness** | No implementation checkpoint | `NOT STARTED / PLANNED` | Next work; readiness review does not imply staging/production validation or delivery of deferred infrastructure |
| **Phase 7 — Visual Polish & Demo Readiness** | No implementation checkpoint | `NOT STARTED / PLANNED` | Future work; no completion or freeze evidence |

> [!IMPORTANT]
> **Production Status Boundary**: The core platform, authorization engine, RAG pipeline, and local database integrations are fully implemented and verified against PostgreSQL 17 on the local development environment. However, the system as a whole is **NOT declared production-ready**. Specific infrastructure components (such as live ClamAV daemon execution on host, dedicated GPU worker provisioning for the BGE reranker, containerized Docling workers, enterprise Microsoft Entra ID integration, and live Langfuse backend connectivity) are explicitly marked as `PRODUCTION/STAGING-PENDING`.

---

## 1. Project Background and Problem

Commercial banking institutions operate under an extensive and continually evolving corpus of legal statutes, State Bank of Vietnam (SBV) circulars, internal governance policies, standard operating procedures (SOPs), credit manuals, and product terms. Within VietABank, operational knowledge is distributed across specialized departments and regional branch networks.

### The Operational Problem

1. **Fragmented Institutional Knowledge**: Operational guidelines are dispersed across varied document formats (PDF circulars, Microsoft Word SOPs, Excel fee schedules), leading to high search latencies for frontline and back-office staff.
2. **Version Staleness and Regulatory Risk**: Operating under superseded or expired policies poses severe regulatory compliance and credit risks. When procedures are updated, staff may inadvertently reference legacy terms.
3. **Flaws of Generic Conversational AI**: Standard commercial large language models (LLMs) cannot be deployed directly within a banking environment because they:
   - Produce ungrounded, fabricated responses (hallucinations) without deterministic citations.
   - Lack awareness of organizational access boundaries, risking unauthorized disclosure of confidential management reports, HR compensation records, or credit committee discussions.
   - Lack enterprise malware defenses and fail-closed data privacy safeguards.

---

## 2. Motivation and Observed Operational Need

VAB Intelligence was conceived and designed based on operational knowledge management challenges observed firsthand during an internship in commercial banking operations. Frontline staff frequently encounter high cognitive load and search friction when reconciling conflicting operational circulars, identifying applicable transaction limits across customer tiers, and verifying required documentation for credit facilities.

The project was structured as an engineering initiative to demonstrate how a modern enterprise RAG architecture can operate safely within a regulated banking framework. The foundational principle of the system is that **the AI model is an advisory assistant, never an authoritative decision-maker**. Every assertion made by the system regarding internal banking procedures must be directly grounded in active, approved, and unexpired institutional records.

### Observed Operational Needs

- **Frontline Support**: Relationship managers (RMs) and tellers require rapid, definitive answers regarding daily transaction limits, required customer onboarding paperwork, and fee exceptions.
- **Credit Operations**: Underwriters and credit analysts require precise navigation through credit assessment guides, collateral valuation criteria, and approval delegation thresholds.
- **Auditable Case Work**: Operational exceptions and customer inquiries require a formal case structure linking relevant chat messages, supporting evidence files, and verified citations into an immutable audit history.
- **Strict Tenant & Cross-Department Isolation**: A relationship manager in Retail Banking must never discover or retrieve documents belonging to Corporate Banking or Human Resources unless an explicit cross-departmental policy exists.

---

## 3. Project Objectives

1. **Strictly Grounded Retrieval**: Deliver a RAG pipeline that achieves 100% citation grounding against verified document chunks in controlled evaluation fixtures, with a measured 0.00% false answer rate on insufficient knowledge.
2. **Zero-Leak Enterprise Authorization**: Enforce coarse SQL candidate filtering at retrieval discovery, followed by full multi-dimensional `AuthorizationEngineV2` evaluation *prior* to reranker scoring or prompt context construction, ensuring `unauthorized chunks reaching BGE = 0` and `unauthorized content reaching provider context = 0` in validated runtime boundary tests.
3. **Data Privacy and Regulatory Compliance**: Automatically redact Personally Identifiable Information (PII) before transmission to external providers, conforming to Decree 13/2023/ND-CP and SBV confidentiality standards.
4. **Resilient Ingestion & Parsing**: Extract nested document hierarchies and multi-attribute financial tables into structured Markdown to ensure exact row-and-column grounding.
5. **Multi-Model Flexibility with Vendor Neutrality**: Provide a modular provider architecture supporting local deterministic execution (development default), OpenAI Responses API, and Google Gemini with adaptive tier-based routing.
6. **Dual-Read Evolutionary Architecture**: Transition seamlessly from legacy role/department RBAC (Phase 4) to an enterprise multi-dimensional authorization model (Phase 5) without breaking existing access or corrupting regression baselines.

---

## 4. Target Users

| Persona | Primary Needs & Responsibilities | Exemplary System Scenarios |
| :--- | :--- | :--- |
| **Relationship Manager (RM)** | Customer onboarding, product terms, transactional limit queries, loan application document checklists. | Querying digital banking transaction limits (SMS OTP vs Smart OTP); checking corporate onboarding checklists. |
| **Credit Analyst** | Financial statement assessment, collateral evaluation criteria, credit risk policy interpretation. | Reviewing SME credit policy requirements, working capital loan terms, and approval authorization limits. |
| **Department / Division Head** | Managerial review, case escalation oversight, privileged historical policy consultation. | Reviewing escalated customer disputes, inspecting superseded versions of SOPs during operational audits. |
| **Compliance & Audit Officers** | Regulatory adherence tracking, internal audit investigation, inspection of restricted governance files. | Querying internal audit reports, legal compliance warnings, and SBV inspection preparations under restricted access. |
| **System Administrator** | Platform configuration, user provisioning, integration health monitoring, database maintenance. | Managing system settings and monitoring telemetry. **Invariant**: System Admin holds NO implicit access to business content. |

---

## 5. Scope

- **Monolithic Next.js Architecture**: Single deployable Node.js web application utilizing React 19, Server Components, Route Handlers, and Server Actions.
- **Relational & Vector Data Store**: PostgreSQL 17 managing application state, metadata, and 1536-dimensional chunk embeddings via `pgvector`.
- **Governed Document Ingestion**: Multi-format ingestion (PDF, DOCX, XLSX, TXT) with quarantine storage, antivirus scanning abstraction, Docling structural parsing, and deterministic chunking.
- **Hybrid Retrieval & Reranking**: Candidate discovery via SQL full-text search (`tsvector`) and vector search (`pgvector`), fused via RRF ($k=60$) default or reranked via opt-in `BAAI/bge-reranker-v2-m3`.
- **Defensive Safeguards**: Presidio outbound PII redaction, ClamAV malware filtering abstraction, and fail-closed citation verification.
- **Adaptive Conversation Orchestration**: Deterministic pre-retrieval routing across the 7 authoritative conversation modes.
- **Operational Case Workspace**: Structured case lifecycle management, evidence file attachment, and append-only event logging.
- **Enterprise Authorization**: 10-step precedence engine evaluating organizational hierarchy, positions, functional roles, security clearances, access scopes, and restricted groups.
- **Phase 5C Administration**: Protected admin workspace for organization inspection, user assignments, document policies, restricted groups and a Permission Simulator using the same compatibility/policy-loading path as retrieval.
- **Phase 5D Temporary Delegation**: Creation, approval, rejection, revocation, expiry detection, runtime authorization and lifecycle audit within the local prototype.

---

## 6. Out-of-Scope

- **VietABank Commission or Production Deployment**: The project is an independent engineering implementation; VietABank has not commissioned, approved, reviewed, or deployed the platform.
- **Core Banking Ledger Execution**: The platform does not execute financial transactions, modify customer account balances, or interface with core banking settlement rails (e.g., SWIFT, NAPAS).
- **Automated Credit Decisioning**: The system provides advisory policy reference only; formal loan approvals require authorized human credit officers.
- **Production Public Identity Integration**: The local environment utilizes bcrypt database authentication; integration with enterprise Microsoft Entra ID (OIDC/SAML) with MFA is an enterprise rollout gate.
- **Live Antivirus Daemon on Local Host**: ClamAV TCP daemon (`clamd`) is verified via deterministic simulation harnesses; live host daemon testing is deferred to staging.
- **Live External Langfuse Backend**: Langfuse tracing is validated via in-memory SDK harnesses; live backend delivery is deferred to staging.
- **OCR Ingestion**: Scanned documents requiring Optical Character Recognition currently fail safely into a reviewable state; live OCR worker deployment is pending.
- **Non-KHDN Sub-Department Modeling**: Only Khối KHDN has internal pilot sub-units seeded; sub-departments for other divisions are intentionally omitted.
- **Broader Enterprise Operations**: Access-review workflow, dedicated authorization-audit UI/export, denial analytics and policy-expiry notifications from the original 5D roadmap are not implemented in the frozen temporary-delegation scope.
- **Production Operations & Full-Bank Rollout**: Official deployment/adoption, HA, production expiry scheduling, production RLS/retention review and staging validation remain unimplemented or unvalidated rollout work. An `OFFICIAL_SKELETON` data model is not evidence of bank-wide deployment.

---

## 7. Main Use Cases

1. **Internal Policy & SOP Inquiry**: Frontline staff query banking procedures in natural Vietnamese and receive concise, structured answers citing exact document versions, pages, and sections.
2. **Tabular Financial Limit Verification**: Users query transactional limits and fee structures; the system retrieves Markdown-formatted tables and cites specific rows without column collapse.
3. **Exact-Source Provenance Verification**: Users click citation pills to open an authorized drawer displaying the exact chunk excerpt and its immediate neighboring context, with options for secure download.
4. **Operational Case Creation & Escalation**: When policy ambiguity or operational exceptions occur, users convert chat threads into formal cases, attach scanned evidence, and escalate to management without exposing restricted document sources.
5. **Privileged Historical Review**: Department heads or compliance officers explicitly query superseded or expired versions of bank policies to resolve historical audit inquiries.
6. **Cross-Departmental Access Boundary Enforcement**: Unauthorized staff attempting to query restricted management files, HR records, or audit observations receive clean non-disclosing refusals (`INSUFFICIENT` grounding, zero candidate disclosure).

---

## 8. Functional Requirements

- **FR-01: Identity & Authentication**: Authenticate users via database-verified bcrypt credentials; issue signed, HttpOnly, SameSite=Strict session cookies.
- **FR-02: Document Ingestion Pipeline**: Accept PDF, DOCX, XLSX, TXT uploads; validate magic bytes; store in quarantine; scan for malware; parse into structured blocks; chunk with page/heading provenance; persist in PostgreSQL.
- **FR-03: Single Active Version Rule**: Ensure strictly one `ACTIVE` version per logical document via transactional supersession and database partial unique indexes.
- **FR-04: Multi-Provider AI Support**:
  - **Fake Provider (Development Default)**: `AI_MODEL=deterministic-grounded-v1`, `EMBEDDING_MODEL=deterministic-hash-v1` (1536 dimensions).
  - **Gemini Tiered Provider (Opt-In)**:
    - Default Model: `gemini-3.5-flash-lite` (thinking level: `medium`).
    - Premium Model: `gemini-3.8-flash` (thinking level: `high`).
    - Fallback Model: `gemini-3.1-flash-lite` (safe transport fallback only).
    - Embedding Model: `gemini-embedding-2` (fixed at 1536 dimensions).
  - **OpenAI Provider (Opt-In Paid Smoke Contract)**: `AI_MODEL=gpt-6-sol` via Responses API (`store: false`, `reasoning_effort: medium`), `EMBEDDING_MODEL=text-embedding-3-small` (1536 dimensions). No other OpenAI models (such as `gpt-4o` or `gpt-4o-mini`) are configured or supported.
  - **Compatible HTTP Provider**: Standard vendor-neutral endpoints (`/chat/completions`, `/embeddings` at 1536 dimensions).
- **FR-05: Strict Citation Entailment**: Return structured answers via Zod validation containing assessment, ordered actions, warnings, missing information, and citation references mapping to persisted chunks.
- **FR-06: Pre-Retrieval Intent Classification**: Deterministically route incoming turns across the 7 authoritative modes without calling expensive LLMs.
- **FR-07: Exact Source Drawer**: Display chunk content, section, page, document title, and version in an interactive side drawer, re-authorizing access on every view or download request.
- **FR-08: Case Lifecycle & Evidence Storage**: Enable creation, assignment, escalation, and resolution of operational cases with append-only event timelines.
- **FR-09: Enterprise Authorization Evaluation**: Coarse candidate filtering via SQL scoping followed by full 10-step `AuthorizationEngineV2` evaluation after search and strictly before reranking or generation.

---

## 9. Non-Functional Requirements

- **NFR-01: Grounding & Accuracy**: 100% citation correctness on retrieved internal knowledge in controlled evaluation fixtures; zero hallucinated citations permitted.
- **NFR-02: Zero Source Leakage**: Zero unauthorized chunks may cross the reranking or prompt generation boundary under any circumstance.
- **NFR-03: Fail-Closed Robustness**: Scanner outages, PII guard failures, or corrupted authorization policies must fail closed (rejecting uploads or denying access).
- **NFR-04: Performance & Latency Target vs. Measured Reality**:
  - *Target*: Sub-50ms latency for local conversational/product-help routes; sub-3s latency for end-to-end RAG on dedicated GPU/microservice infrastructure.
  - *Measured Result*: Local conversational routes achieve sub-50ms. However, on standard CPU hardware, the BGE reranker alone averages **5583 ms - 7912 ms** (P95 **8299 ms - 9612 ms**), meaning end-to-end RAG on CPU currently exceeds the 3-second target. Sub-3s RAG remains a production gate requiring GPU acceleration.
- **NFR-05: Observability Isolation**: Observability tracing failures must be swallowed silently; telemetry errors must never abort user chat.
- **NFR-06: Responsive Interface Baseline**: Fluid desktop layout and fully functional 390px mobile baseline without page-level horizontal overflow.

---

## 10. Security Requirements

- **SR-01: Server-Side Enforcement**: Client-side UI visibility is strictly a convenience; every API route and server action cryptographically validates session tokens and re-evaluates ACLs.
- **SR-02: Password & Token Security**: Passwords hashed with bcrypt (cost factor 12); sessions signed with HMAC-SHA256 using secrets $\ge 32$ characters.
- **SR-03: Non-Disclosing Responses**: Unauthorized, non-existent, or revoked documents return identical 404 responses to prevent enumeration.
- **SR-04: Outbound PII Masking**: Real PII (CCCD, phone numbers, bank accounts, emails) must be masked with typed placeholders before exiting the server perimeter.
- **SR-05: Antivirus & Quarantine**: Uploaded binaries written to quarantine storage; promotion to approved storage requires an explicit `CLEAN` scan status.
- **SR-06: Immutable Audit Trails**: Sensitive operations (login, logout, access denial, policy changes, document downloads, case events) emit immutable audit rows.
- **SR-07: Segregation of Duties**: System administrators hold technical configuration privileges only; they hold no automatic clearance to view restricted business documents.

---

## 11. Technology Stack

```
+-------------------------------------------------------------------------------+
|                             VAB INTELLIGENCE STACK                            |
+-------------------------------------------------------------------------------+
| Web & Application Tier | Next.js 16.3.6 (App Router), React 19, TypeScript    |
| Styling & Motion       | Tailwind CSS v4, Lucide React, Framer Motion         |
| Database & ORM         | PostgreSQL 17, pgvector (vector 1536), Drizzle ORM   |
| Object Storage Abstr.  | LocalObjectStorage (quarantine, approved, processed) |
| Document Parsers       | Docling v2.132.0 (Python 3.13), pdf-parse, mammoth   |
| Default Reranker       | Reciprocal Rank Fusion (RRF k=60) + Deterministic    |
| Semantic Reranker (Opt)| BAAI/bge-reranker-v2-m3 via FlagEmbedding & PyTorch |
| PII Anonymization      | Microsoft Presidio (analyzer & anonymizer v2.2.364)  |
| Malware Security       | ClamAvFileScanner (TCP socket daemon / CLI adapter)   |
| Telemetry & Tracing    | Langfuse SDK v3.39.2 (asynchronous, scrubbed)        |
| AI Model Adapters      | Deterministic Fake (default), Compatible, OpenAI,    |
|                        | Google Gemini (adaptive tiered routing)              |
| Quality & Verification | Vitest, Playwright (Chromium), ESLint, Prettier      |
+-------------------------------------------------------------------------------+
```

---

## 12. High-Level System Architecture

VAB Intelligence is structured as a **modular monolith** adhering to domain-driven design principles. Application domains are partitioned under `src/modules/<domain>` across three primary layers:
1. **Domain Layer**: Pure entities, immutable enums, types, and policy functions without framework or database dependencies.
2. **Application Layer**: Use cases, workflow orchestrators, retrieval scope builders, and compatibility adapters.
3. **Infrastructure Layer**: PostgreSQL schemas, Drizzle queries, external AI provider adapters, filesystem/object storage drivers, and subprocess runners.

```mermaid
flowchart TD
    subgraph Client Tier
        UI["React 19 Next.js Shell (Desktop / Mobile 390px)"]
    end

    subgraph Security & Presentation Gate
        Proxy["proxy.ts & Authenticated Layout"]
        Router["Adaptive Intent Router (7 Modes)"]
    end

    subgraph Application & Domain Services
        CandidateDiscovery["Coarse SQL Scoping (candidateAuthorizationScope)"]
        AuthEngine["Compatibility Gate (authorizeCandidates -> EngineV2)"]
        RAG["RAG Retrieval Orchestrator (retrieve)"]
        DocService["Document Ingestion & Lifecycle Service"]
        CaseService["Case Management & Audit Service"]
    end

    subgraph Ingestion & Processing Subsystems
        ClamAV["ClamAV Scanner (Fail-Closed Abstraction)"]
        Docling["Docling Parser Subprocess (Python 3.13)"]
        Chunker["Structure-Aware Chunker"]
    end

    subgraph Retrieval & AI Subsystems
        DB[(PostgreSQL 17 + pgvector)]
        RRF["Default RRF Fusion (k=60)"]
        BGE["BGE Reranker (Opt-in: RERANKER=bge)"]
        Presidio["Presidio PII Guard (Outbound Redactor)"]
        LLM["AI Provider Gateway (Gemini / OpenAI / Fake)"]
        Langfuse["Langfuse Telemetry Gateway (Isolated SDK)"]
    end

    UI --> Proxy
    Proxy --> Router
    Router -- "INTERNAL_KNOWLEDGE" --> CandidateDiscovery
    CandidateDiscovery --> DB
    DB --> AuthEngine
    AuthEngine --> RAG
    RAG --> RRF
    RAG -. "if RERANKER=bge" .-> BGE
    RAG --> Presidio
    Presidio --> LLM
    LLM --> Langfuse
    DocService --> ClamAV
    ClamAV --> Docling
    Docling --> Chunker
    Chunker --> DB
```

---

## 13. Document Ingestion Pipeline

The document ingestion pipeline processes binary uploads through a strictly ordered, defense-in-depth pipeline:

```
[Upload Received]
       │
       ▼
[Validation Gate] ────────► Checks file extension, size limit, and MIME magic bytes.
       │
       ▼
[Quarantine Storage] ────► Writes file to .data/storage/quarantine/<key>.
       │
       ▼
[Malware Scanning] ──────► Dispatches buffer to ClamAV adapter.
       │                    ├── If INFECTED: Permanently quarantined; audit logged; aborted.
       │                    ├── If SCANNER ERROR / OFFLINE: Fail-closed (HTTP 503); aborted.
       │                    └── If CLEAN: Promoted to approved/originals/<key>.
       │
       ▼
[Database Transaction] ──► Creates document, document_versions (DRAFT), document_processing_jobs (QUEUED).
       │
       ▼
[Parser Selection] ──────► Dispatches to Docling (if enabled) or Legacy parser.
       │
       ▼
[Chunking Engine] ───────► Groups blocks within page/sheet/heading boundaries.
       │
       ▼
[PostgreSQL Ingestion] ──► Inserts chunks; sets version processing_status = 'INDEX_READY'.
```

### Ingestion Pipeline States

```
Governance Lifecycle:   DRAFT ────────► ACTIVE ────────► SUPERSEDED ────────► EXPIRED ────────► ARCHIVED
Processing Lifecycle:   UPLOADED ────► QUARANTINED ────► SCANNING ──────────► PARSED ─────────► CHUNKED ──► INDEX_READY (or FAILED)
```

---

## 14. Parsing and Chunking

### Parser Comparison: Legacy vs. Docling

The system maintains two distinct parsing engines, configured via `DOCUMENT_PARSER`:

| Extraction Metric | Legacy Parsers (`pdf-parse`, `mammoth`) | Docling Adapter (`docling` v2.132.0) | Operational Advantage |
| :--- | :--- | :--- | :--- |
| **Heading Recognition** | 0 blocks (treated as paragraph text) | **3 discrete blocks (H1, H2)** | Structured outline navigation; precise section metadata |
| **Table Extraction** | 0 tables (flattened into space-separated text) | **2 discrete structured tables** | Formats tables as GitHub-Flavored Markdown (`\| --- \|`) |
| **Row/Column Alignment** | ❌ Lost; numbers run together | **✅ Preserved in clean Markdown** | Eliminates multi-attribute financial query confusion |
| **Page Provenance** | Preserved (page number tags) | **Preserved (page number tags)** | Exact citation linking |
| **Runtime Boundary** | Native Node.js execution | **Isolated Python 3.13 subprocess** | Zero Python pollution in Next.js web runtime |
| **Fallback Safety** | Baseline fallback | **Automatic fallback to Legacy** | Uncaught Docling errors fall back without job failure |

### Structure-Aware Chunking Strategy

Chunks are created from parsed blocks under strict boundary constraints:
1. **Contextual Containment**: Chunks never cross major section headers or page boundaries.
2. **Tabular Integrity**: A Markdown table is retained within a single chunk whenever possible to prevent splitting rows from header definitions.
3. **Chunk Snapshots**: Every chunk row snapshots document classification, owning department, status, effective date, and hierarchical heading path.

---

## 15. Retrieval and RAG Pipeline

The RAG retrieval pipeline enforces an immutable execution sequence that guarantees **authorization occurs before unauthorized chunks reach BGE or LLM providers**:

```
User Query Received
       │
       ▼
[1. Safe Analysis] ──────────► PII masking + query term extraction (analyzeQuery).
       │
       ▼
[2. Coarse Candidate Scope] ─► candidateAuthorizationScope(user) executes in PostgreSQL.
       │                       ├── Legacy V1 docs: Filtered by user department & role ACLs.
       │                       └── V2 docs: Discovered if user not in explicitUserDenies overrides.
       │
       ▼
[3. Dual-Channel Search] ────► Executes in parallel against the coarsely scoped relation:
       │                       ├── Lexical Search: PostgreSQL tsvector with ts_rank_cd.
       │                       └── Vector Search: pgvector cosine distance (<=>) with similarity floor.
       │
       ▼
[4. Candidate Deduplication] ─► Merges discovered lexical and vector chunks into unique candidates.
       │
       ▼
[5. Authorization Gate] ─────► authorizeCandidates() evaluates all discovered candidates:
       │                       ├── Legacy docs -> canUserViewDocument() (Phase 4 engine).
       │                       ├── V2 docs -> AuthorizationEngineV2 (10-step chain).
       │                       └── Corrupt/Invalid V2 policy -> FAIL-CLOSED (DENY).
       │
       ▼
[6. Authorized Chunks Only] ──► Non-authorized candidates are discarded immediately.
       │
       ▼
[7. Reranker Boundary] ──────► Default: Reciprocal Rank Fusion (k=60) + DeterministicReranker.
       │                       Opt-in: BAAI/bge-reranker-v2-m3 (if RERANKER=bge).
       │                       [Hard Gate: Unauthorized chunks reaching BGE = 0]
       │
       ▼
[8. Context Projection] ─────► Character budget clipping; embeddings and metadata stripped.
       │
       ▼
[9. Outbound PII Redaction] ─► Presidio masks query, history, and chunks with typed tokens.
       │
       ▼
[10. Provider Execution] ────► Structured generation via Gemini / OpenAI / Fake.
       │                       [Hard Gate: Unauthorized content reaching LLM = 0]
       │
       ▼
[11. Grounding & Citations] ─► Zod validation; citation ID re-verification; audit logging.
```

---

## 16. Adaptive Chat Modes

Incoming user prompts are routed deterministically by `routeConversationIntent` prior to retrieval. The routing engine relies on bounded keyword matching, attachment presence, and conversation state, avoiding expensive model classification calls across the **7 authoritative modes**:

| Mode | Trigger Condition | Retrieval Behavior | System Response Characteristics |
| :--- | :--- | :--- | :--- |
| `CONVERSATIONAL` | Social greetings ("Xin chào"), pleasantries | **No Retrieval** | Polite Vietnamese greeting; explains assistant capabilities; no source cards. |
| `PRODUCT_HELP` | Workspace inquiries ("Làm sao tải file?") | **No Retrieval** | Generated from a typed server-only capability manifest; zero secret disclosure. |
| `GENERAL_WORK_ASSIST` | General banking concepts, text rephrasing | **No Retrieval** | DEFAULT model generation; labeled as general guidance; no internal citations. |
| `ATTACHMENT_ASSIST` | Questions referencing uploaded user files | **Attachment Only** | Analyzes user-provided evidence; explicitly disclaims policy authority. |
| `INTERNAL_KNOWLEDGE` | Specific policy, SOP, or regulation terms | **Full RAG Pipeline** | Strict authorization-first retrieval, reranking, PII redaction, structured citations. |
| `CASE_CONTEXT` | Inquiries linked to an active case | **Case + Optional RAG** | Ingests case metadata as untrusted evidence; queries internal knowledge if required. |
| `OUT_OF_SCOPE` | Adversarial injection, credential theft | **No Retrieval** | Immediate local refusal; security audit event emitted; zero provider call. |

---

## 17. Citation and Grounding Behavior

The system outputs a discriminated union of `CHAT` or `GROUNDED` responses. Grounded responses must satisfy strict structural schemas enforced by Zod:

```typescript
interface GroundedAnswerPayload {
  groundingStatus: "STRONG" | "PARTIAL" | "INSUFFICIENT";
  answer: string;
  orderedActions: string[];
  warnings: string[];
  missingInformation: string[];
  escalationPath?: string;
  citations: CitationReference[];
}

interface CitationReference {
  citationId: string;       // e.g. "cit-1"
  chunkId: string;          // UUID of exact persisted chunk
  documentId: string;       // UUID of parent document
  versionId: string;        // UUID of specific document version
  documentTitle: string;
  versionNumber: number;
  pageNumber?: number;
  sheetName?: string;
  section?: string;
}
```

### Grounding Invariants

1. **Fail-Closed Citations**: If an LLM response cites a `citationId` not present in the retrieved authorized context, the citation validator strips the citation and demotes grounding status.
2. **Conflict Detection**: If two retrieved active sources present contradictory operational instructions, the engine flags `groundingStatus: "PARTIAL"`, outlines the conflicting clauses, and provides a formal escalation path.
3. **Re-Authorization at View Time**: When a user clicks a citation chip in the UI to open the source drawer, the server re-validates the user's current session and access policy against that exact chunk before returning text.

---

## 18. Document Lifecycle

Document governance is managed independently from ingestion processing:

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Initial Upload
    DRAFT --> ACTIVE: Administrative Activation
    ACTIVE --> SUPERSEDED: Transactional Supersession (New Version Activated)
    ACTIVE --> EXPIRED: Effective Date Expiry
    SUPERSEDED --> ARCHIVED: Administrative Cleanup
    EXPIRED --> ARCHIVED: Administrative Cleanup
    ARCHIVED --> [*]
```

- **One Active Version Invariant**: PostgreSQL enforces a partial unique index on `document_versions(document_id) WHERE status = 'ACTIVE'`.
- **Transactional Activation**: Promoting a draft version to `ACTIVE` automatically sets the currently active version to `SUPERSEDED` and updates all chunk records within a single database transaction.

---

## 19. Classification Levels

The bank enforces four hierarchical security classification levels:

| Classification | Meaning & Scope | Access Clearance Requirement |
| :--- | :--- | :--- |
| `PUBLIC` | General public information, published interest rates, marketing flyers. | Anyone (authenticated or public). |
| `INTERNAL` | Standard internal procedures, department SOPs, staff directories. | Requires `INTERNAL`, `CONFIDENTIAL`, or `RESTRICTED` clearance. |
| `CONFIDENTIAL` | Detailed credit appraisal criteria, management reports, pricing strategies. | Requires `CONFIDENTIAL` or `RESTRICTED` clearance. |
| `RESTRICTED` | Board resolutions, executive HR compensation, internal audit findings, M&A. | Requires `RESTRICTED` clearance PLUS matching Restricted Group membership. |

---

## 20. Phase 4 AI Core

The AI Core represents the core intelligence engine developed through Phases 4.8A–4.8F and formally frozen at commit `3e33e2c`:

| Subsystem | Primary Component | Implementation Status | Validation Mode | Report Reference |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 4.8A** | RAG Baseline Evaluation | `FROZEN` | Controlled Evaluation Fixture (Deterministic) | `evaluation/reports/baseline-v1.1.md` |
| **Phase 4.8B** | Advanced Document Parsing | `FROZEN` | `REAL-RUNTIME-VALIDATED` (Docling v2.132.0) | `evaluation/reports/docling-v1.1.md` |
| **Phase 4.8C** | Semantic Cross-Encoder Reranker | `FROZEN` | `REAL-RUNTIME-VALIDATED` (BAAI/bge-reranker-v2-m3) | `evaluation/reports/bge-v1.md` |
| **Phase 4.8D** | PII Masking & Privacy Guard | `FROZEN` | `REAL-RUNTIME-VALIDATED` (Presidio v2.2.364) | `evaluation/reports/presidio-v1.md` |
| **Phase 4.8E** | Malware Security Gateway | `FROZEN` | `IMPLEMENTED` / `TESTED` (Deterministic Simulation Harness) | `evaluation/reports/clamav-v1.1.md` |
| **Phase 4.8F** | Observability & Tracing | `FROZEN` | `IMPLEMENTED` / `TESTED` (In-Memory SDK Harness) | `evaluation/reports/langfuse-v1.md` |

---

## 21. Ragas Evaluation

The repository maintains an evaluation architecture that separates deterministic offline metrics from official LLM-judged Ragas metrics:

### Metric Family Separation

1. **VAB Deterministic Metrics (Controlled Evaluation Fixtures, Zero Quota)**:
   - Evaluated over 34 controlled golden test cases (`evaluation/reports/baseline-v1.1.md`).
   - Expected Source Hit Rate: **100.0%**
   - Citation Correctness: **100.0%**
   - Grounding Status Correctness: **100.0%**
   - Unauthorized Source Leakage: **0.00%**
   - Abstention Correctness: **100.0%**
2. **Offline Proxy Heuristics (`offline_proxy_*` — NOT Official Ragas)**:
   - `offline_proxy_faithfulness`: **81.1%** (token overlap heuristic between claims and cited context)
   - `offline_proxy_context_precision`: **94.8% - 98.5%** (rank-weighted relevance by slug/title match)
   - `offline_proxy_answer_relevancy`: **10.0%** (offline token-overlap artifact caused by JSON-formatted answer strings)
   - `offline_proxy_context_recall`: **50.0%** (offline token-overlap artifact caused by diacritic normalization differences)
   - *Note*: These scores are offline heuristics and must never be cited as official Ragas library scores.
3. **Official Ragas Metrics**:
   - Official Ragas evaluation requires a live evaluator LLM judge (`EVAL_LIVE_JUDGE=true`) via the dedicated Python virtual environment `.venv-ragas`.
   - Metrics defined: `faithfulness`, `answer_relevancy`, `context_precision`, `context_recall`.
   - **Status**: The official Ragas adapter is implemented in `evaluation/ragas/run_ragas.py`, but official live judge runs are **`NOT-LIVE-VALIDATED`** in the frozen offline baseline.

---

## 22. Docling Integration

- **Status**: `REAL-RUNTIME-VALIDATED` (Docling v2.132.0 running under Python 3.13.3 in `.venv-docling`).
- **Architecture**: Isolated CLI runner (`scripts/docling/parse_document.py`) invoked via Node.js `child_process.spawn`.
- **Benchmark Findings** (on fixture `VAB-SOP-DIGITAL-042`):
  - Extracted Text: 1059 characters (Docling) vs 976 characters (Legacy).
  - Headings Recognized: 3 discrete H1/H2 blocks (Docling) vs 0 blocks (Legacy).
  - Tables Recognized: 2 structured Markdown tables (Docling) vs 0 tables (Legacy).
- **Graceful Fallback**: If `.venv-docling` is absent or the subprocess times out, the ingestion service automatically falls back to `pdf-parse` or `mammoth`.

---

## 23. BGE Reranker

- **Status**: `REAL-RUNTIME-VALIDATED` (`BAAI/bge-reranker-v2-m3` via `FlagEmbedding 1.4.2` and PyTorch 2.14.1 in `.venv-reranker`).
- **Activation Mode**: Opt-in via `RERANKER=bge`. The default system reranker remains Reciprocal Rank Fusion ($k=60$) combined with `DeterministicReranker`.
- **Benchmark Comparison** (13 focused test cases):
  - **MRR (Mean Reciprocal Rank)**: Improved from **0.442** (Legacy Deterministic) to **0.859** (BGE v2-m3), a gain of **+0.417**.
  - **Hit@1**: Improved from **0.077** to **0.769** (**+0.692**).
  - **Hit@3**: Reached **1.000** (100% top-3 coverage).
  - **nDCG@3**: Improved from **0.555** to **0.895** (**+0.340**).
- **Latency Profile**: Average CPU inference latency is **5583 ms - 7912 ms** (P95 **8299 ms - 9612 ms**). GPU acceleration is a required production gate.

---

## 24. Presidio PII Guard

- **Status**: `REAL-RUNTIME-VALIDATED` (Microsoft Presidio Analyzer & Anonymizer v2.2.364 in `.venv-presidio`).
- **Supported Entity Recognizers**:
  - `EMAIL_ADDRESS`, `IP_ADDRESS`
  - Vietnamese Phone Numbers (`VN_PHONE`)
  - 12-Digit Citizen Identification Cards (`VN_CCCD` / `CCCD`)
  - Vietnamese Bank Account Numbers (`VN_BANK_ACCOUNT`)
  - Credit Cards (`CREDIT_CARD`), Vietnamese Tax Codes (`VN_TAX_ID`)
- **Benchmark Performance** (24 test cases): Precision: **100.0%**, Recall: **100.0%**, F1 Score: **100.0%**, Masking Accuracy: **100.0%**.
- **Security Boundary**: Raw PII sent to external providers: **0**. Presidio failures fail closed (HTTP 503 `PII_GUARD_BLOCKED`).

---

## 25. ClamAV Integration

- **Status**: `IMPLEMENTED`, `TESTED` (via deterministic simulation harness); `NOT-LIVE-VALIDATED` / `PRODUCTION/STAGING-PENDING` on real host daemon.
- **Protocol Support**: Native Node.js TCP socket client supporting `nINSTREAM`, `PING`, and `VERSION` commands, plus CLI fallback (`clamscan`).
- **Verification Distinction**: The 14 test cases in `evaluation/reports/clamav-v1.1.md` (including clean file passes and EICAR signature rejection) were executed against an isolated deterministic in-memory simulation harness. No live `clamd` daemon was running on the local host.
- **Security Invariant**: Any upload failure, daemon network error, or timeout fails closed (`ScannerSecurityError`), completely aborting ingestion. Zero unscanned or infected files ever reach Docling or PostgreSQL.

---

## 26. Langfuse Observability

- **Status**: `IMPLEMENTED`, `TESTED` (via in-memory SDK harness); `NOT-LIVE-VALIDATED` / `PRODUCTION/STAGING-PENDING` against live external backend.
- **SDK Version**: `langfuse` v3.39.2.
- **Privacy Controls**:
  - Whitelist of permitted metadata keys (`ALLOWED_TELEMETRY_KEYS`).
  - Automatic scrubbing of text values $>200$ characters and PII patterns.
  - Cryptographic pseudonymization of user/conversation IDs via SHA-256 (`u_*`, `c_*`).
- **Failure Isolation**: Tracing operations execute behind a non-throwing safe proxy. Telemetry connection drops introduce zero impact on user conversations (measured latency overhead: **0.024 ms**).

---

## 27. UI/UX Architecture and Frozen Design State

The user interface follows a VietABank-inspired design system documented in `docs/DESIGN_SYSTEM.md`:

```
Primary Palette:
- Deep Navy:     #102D5C (Navigation Rail, Primary Shell)
- Brand Blue:    #1756A9 (Interactive Surfaces)
- Digital Blue:  #2588E8 (Active States & Accents)
- AI Cyan:       #38C6F4 (Grounded AI Signature & Highlights)
- Accent Red:    #EC2938 (Brand Identity Accent; NOT generic error color)
```

- **Surface Hierarchy**: `surface-card` (elevated task containers) and `surface-panel` (supporting controls).
- **Responsive Layout**: Three-zone desktop layout (Navigation rail, Workspace, Context rail). Mobile 390px baseline transforms navigation and context into accessible drawers with zero document-level horizontal scroll.
- **Motion & Accessibility**: Strictly timed motion tokens (200ms micro, 380ms panel, 700ms entry). Respects `prefers-reduced-motion` by disabling decorative transitions and shimmer animations.
- **Frozen State**: Both **VAB Product UI v1** and **VAB Interaction Layer v1** are officially `FROZEN`.

---

## 28. Phase 5 Authorization Architecture

Phase 5 introduces an enterprise multi-dimensional authorization model that supersedes simple department-based RBAC while preserving backwards compatibility.

Phase 5 is **FROZEN** at `210e82b27eddd134ad83aba2f81ba65b509912e8` after the Final Audit passed within the implemented local scope. This includes Phase 5C and Secure Temporary Delegation in Phase 5D; it does not mark every Enterprise Operations item in the original roadmap as implemented.

### Guiding Principles

1. **Bank-Wide Architecture + KHDN-First Implementation**: The data model and authorization engine are architected to support the entire bank structure, while seed data and test scenarios are piloted specifically within Khối KHDN.
2. **Coarse SQL Scoping + Full Pre-Reranker Gate**: Coarse SQL scoping eliminates unauthorized V1 documents and explicit V2 user denies during search candidate discovery; full `AuthorizationEngineV2` evaluation executes immediately after search and strictly before BGE reranking or prompt construction.
3. **Dual-Read Compatibility**: Legacy documents lacking V2 policies continue to authorize seamlessly via Phase 4 logic.

### Phase 5C Admin Workspace & Permission Simulator

The protected workspace provides `/app/admin`, `/app/admin/organization`, `/app/admin/users`, `/app/admin/policies`, `/app/admin/restricted-groups` and `/app/admin/simulator`. Server-side `admin:access` guards protect the workspace and API; hiding navigation links is not the authorization boundary. The organization view preserves the 26 `OFFICIAL_SKELETON` versus 6 `PILOT_DEMO` distinction.

`adminService.simulateAccess` loads the principal/policy and calls `resolveAndEvaluate` through the same V1/V2 compatibility path used by retrieval. It returns decision metadata and trace without document chunks or embeddings. Checkpoint `358aacf` aligns simulator and application authorization; Final Audit subsequently fixes assignment synchronization (Section 38). Equivalence is evidenced for tested local cases, not all possible production inputs.

### Phase 5D Secure Temporary Delegation

`/app/admin/delegations` and `/api/admin/delegations` expose the time-bound lifecycle. Active delegations are dynamically bounded by the delegator's current permanent authority and evaluated through the existing compatibility/authorization engine. Invalid scope, expired/revoked/rejected delegations and later loss of delegator authority fail closed. Restricted-group membership is non-delegatable; explicit denies, clearance requirements and System Admin segregation remain enforced.

Creation, approval, rejection, revocation, detected expiry and delegated use record audit events without document content or customer data. Expiry denies access at authorization time; persistence/audit synchronization occurs when the administration list is synchronized. No background expiry scheduler or production expiry operations were added. Phase 5D uses existing `ADMIN_ACCESS` audit events with typed lifecycle metadata; broader Enterprise Operations remain pending.

---

## 29. Org Unit / Position / Functional Role / Clearance / Access Scope Model

Effective user authorization is computed as the strict intersection of five discrete dimensions:

```
Effective Authorization = OrgUnit ∩ Position ∩ FunctionalRoles ∩ Clearance ∩ AccessScope
```

```mermaid
classDiagram
    class UserAccessPrincipalV2 {
        +UUID userId
        +OrgAssignment[] orgAssignments
        +String[] functionalRoleCodes
        +String[] restrictedGroupCodes
        +ClearanceLevel effectiveClearance
    }

    class OrgAssignment {
        +UUID orgUnitId
        +String positionCode
        +ClearanceLevel clearance
        +AccessScope accessScope
        +Boolean isPrimary
    }

    class DocumentAccessPolicyV2 {
        +UUID policyId
        +UUID documentId
        +UUID ownerOrgUnitId
        +ClearanceLevel minimumClearance
        +Boolean includeDescendants
        +UUID[] allowedOrgUnitIds
        +UUID[] deniedOrgUnitIds
        +String[] allowedPositionCodes
        +String[] allowedFunctionalRoleCodes
        +String[] requiredRestrictedGroupCodes
        +UUID[] explicitUserGrants
        +UUID[] explicitUserDenies
    }

    UserAccessPrincipalV2 --> OrgAssignment
```

### Component Definitions

1. **Org Unit (`OrgUnit`)**: Generic hierarchical tree node (arbitrary depth) representing governance bodies, divisions, centers, departments, or teams.
2. **Position (`Position`)**: Data-driven organizational rank or title (`CEO`, `DIVISION_HEAD`, `DEPARTMENT_HEAD`, `SPECIALIST`, `EMPLOYEE`). **Seniority does NOT grant automatic access**.
3. **Functional Role (`FunctionalRole`)**: Generic business responsibility codes (`RELATIONSHIP_MANAGER`, `CREDIT_ANALYST`, `CREDIT_APPROVER`, `AUDITOR`, `SYSTEM_ADMIN`); assignments may be scoped to an org unit. Admin saves must preserve that binding rather than silently converting a scoped assignment to an unscoped one (Final Audit fix, Section 38).
4. **Clearance (`ClearanceLevel`)**: User security clearance ceiling (`PUBLIC`, `INTERNAL`, `CONFIDENTIAL`, `RESTRICTED`).
5. **Access Scope (`AccessScope`)**: Spatial reach of an org unit assignment (`SELF`, `ORG_UNIT`, `SELF_AND_DESCENDANTS`, `EXPLICIT`, `BANK_WIDE`).
6. **Restricted Groups (`RestrictedGroup`)**: Orthogonal containment boundaries (`INTERNAL_AUDIT`, `HR_SENSITIVE`, `LEGAL_COMPLIANCE`, `BOARD_RESTRICTED`) requiring explicit membership regardless of seniority.

---

## 30. Authorization Precedence

The Phase 5 Authorization Engine (`AuthorizationEngineV2`) executes a 10-step deterministic precedence chain. The first terminal result immediately halts evaluation:

```
Step 1. Authentication Check
        └── Is user session valid and unexpired? ──► NO ──► DENY (AUTH_REQUIRED)

Step 2. Document Lifecycle Check
        └── Status = ACTIVE, INDEX_READY, within effective dates? ──► NO ──► DENY (DOCUMENT_NOT_ACTIVE)

Step 3. Explicit User Deny (ABSOLUTE)
        └── Is user listed in explicitUserDenies? ──► YES ──► DENY (EXPLICIT_DENY)
        [CRITICAL: Explicit Deny overrides all inherited ALLOWs]

Step 4. Restricted Group Requirements (AND Logic)
        └── Does policy require restricted groups?
            └── User missing ANY required group? ──► YES ──► DENY (RESTRICTED_GROUP_REQUIRED)

Step 5. Security Clearance Check
        └── User effectiveClearance >= document minimumClearance? ──► NO ──► DENY (CLEARANCE_INSUFFICIENT)

Step 6. Organizational Scope Check
        └── User org unit in allowedOrgUnits (or valid descendant if includeDescendants=true)?
            └── User accessScope covers target unit? ──► NO ──► DENY (ORG_SCOPE_DENIED)

Step 7. Position Policy Check
        └── Policy specifies allowedPositions?
            └── User position in allowed list? ──► NO ──► DENY (POSITION_DENIED)

Step 8. Functional Role Policy Check
        └── Policy specifies allowedFunctionalRoles?
            └── User holds at least one role? ──► NO ──► DENY (FUNCTIONAL_ROLE_DENIED)

Step 9. Explicit User Grant
        └── User listed in explicitUserGrants? ──► YES ──► ALLOW (EXPLICIT_GRANT)

Step 10. Final Policy Decision
        └── User in ownerOrgUnit (with descendant coverage if configured)? ──► YES ──► ALLOW (POLICY_ALLOW)
        └── Otherwise ──► DENY (ORG_SCOPE_DENIED)
```

---

## 31. V1/V2 Compatibility Model

To guarantee zero regression for existing documents during the Phase 5 rollout, the system employs a dual-read routing adapter:

```typescript
// candidateAuthorizationScope in src/modules/rag/application/scope.ts
export function candidateAuthorizationScope(user: AuthenticatedUser) {
  const v1Scope = documentAuthorizationScope(user);
  return sql`(
    (${v1Scope} and not exists (
      select 1 from document_access_policies dap where dap.document_id = d.id
    ))
    or
    (exists (
      select 1 from document_access_policies dap
      where dap.document_id = d.id
        and not exists (
          select 1 from document_policy_user_overrides dpuo
          where dpuo.policy_id = dap.id
            and dpuo.user_id = ${user.id}::uuid
            and dpuo.effect = 'DENY'
        )
    ))
  )`;
}
```

- **V1 Document Path**: Evaluated against Phase 4 `canUserViewDocument` based on legacy `departments` and `document_permissions`.
- **V2 Document Path**: Discovered via coarse SQL criteria, then evaluated against `AuthorizationEngineV2`.
- **Fail-Closed Guarantee**: An invalid or corrupted V2 policy automatically fails closed (`DENY`). Absence of a V2 policy never broadens access.

---

## 32. Official VietABank Organization Skeleton

The official bank skeleton comprises **26 verified governance and divisional nodes** across 3 hierarchical levels, tagged with `provenance: "OFFICIAL_SKELETON"`:

```
VIETABANK [type: BANK, level: 0] (Ngân hàng TMCP Việt Á)
├── DHDCD [type: GENERAL_ASSEMBLY, level: 1] (Đại hội đồng cổ đông)
├── HDQT [type: BOARD, level: 1] (Hội đồng quản trị)
│   ├── UB_QLRR [type: COMMITTEE, level: 2] (Ủy ban Quản lý rủi ro)
│   ├── UB_NS [type: COMMITTEE, level: 2] (Ủy ban Nhân sự)
│   └── VP_HDQT [type: OFFICE, level: 2] (Văn phòng HĐQT)
├── BKS [type: CONTROL_BODY, level: 1] (Ban Kiểm soát)
│   └── KTNB [type: DEPARTMENT, level: 2] (Kiểm toán nội bộ)
└── TGD [type: OFFICE, level: 1] (Tổng Giám đốc / CEO Office)
    ├── HD_ALCO [type: COUNCIL, level: 2] (Hội đồng ALCO)
    ├── HD_RR [type: COUNCIL, level: 2] (Hội đồng Rủi ro)
    ├── HD_QLV [type: COUNCIL, level: 2] (Hội đồng Quản lý vốn)
    ├── BAN_DA_CL [type: OFFICE, level: 2] (Ban Dự án Chiến lược & Quản trị tổng hợp)
    ├── PHONG_PC_GSTT [type: DEPARTMENT, level: 2] (Phòng Pháp chế & Giám sát tuân thủ)
    ├── TT_DVBNS [type: CENTER, level: 2] (Trung tâm Dịch vụ Ngân hàng số)
    ├── TT_TD_PDTD [type: CENTER, level: 2] (Trung tâm Thẩm định & Phê duyệt tín dụng)
    ├── PHONG_TT_PTTH [type: DEPARTMENT, level: 2] (Phòng Truyền thông & Phát triển thương hiệu)
    ├── KHOI_KHDN [type: DIVISION, level: 2] (Khối Khách hàng Doanh nghiệp)
    ├── KHOI_KHCN [type: DIVISION, level: 2] (Khối Khách hàng Cá nhân)
    ├── KHOI_NV [type: DIVISION, level: 2] (Khối Nguồn vốn)
    ├── KHOI_NHDT [type: DIVISION, level: 2] (Khối Ngân hàng Đầu tư)
    ├── KHOI_TC [type: DIVISION, level: 2] (Khối Tài chính)
    ├── KHOI_QTRR [type: DIVISION, level: 2] (Khối Quản trị Rủi ro)
    ├── KHOI_QTNNL [type: DIVISION, level: 2] (Khối Quản trị Nguồn nhân lực)
    ├── KHOI_CNNH [type: DIVISION, level: 2] (Khối Công nghệ Ngân hàng)
    └── KHOI_HT_VH [type: DIVISION, level: 2] (Khối Hỗ trợ & Vận hành)
```

---

## 33. KHDN Pilot Structure

To pilot multi-tier hierarchy and team-level access within Khối KHDN (`KHOI_KHDN`), **6 pilot organizational units** are seeded with `provenance: "PILOT_DEMO"`:

```
Khối Khách hàng Doanh nghiệp (KHOI_KHDN) [DIVISION, level: 2]
├── Phòng KHDN SME (KHDN_PHONG_SME) [DEPARTMENT, level: 3]
│   ├── Nhóm Quan hệ khách hàng SME (KHDN_NHOM_QHKH) [TEAM, level: 4]
│   └── Nhóm Phân tích tín dụng SME (KHDN_NHOM_PTTD) [TEAM, level: 4]
├── Phòng Quan hệ Khách hàng Doanh nghiệp (KHDN_PHONG_QHKH) [DEPARTMENT, level: 3]
├── Phòng Thẩm định Tín dụng KHDN (KHDN_PHONG_TDTD) [DEPARTMENT, level: 3]
└── Phòng Hỗ trợ Kinh doanh KHDN (KHDN_PHONG_HTKD) [DEPARTMENT, level: 3]
```

---

## 34. Clear Distinction Between OFFICIAL_SKELETON and PILOT_DEMO

To maintain architectural integrity, the system strictly separates official institutional hierarchy from pilot testing data:

| Attribute | `OFFICIAL_SKELETON` | `PILOT_DEMO` |
| :--- | :--- | :--- |
| **Node Count** | 26 nodes | 6 nodes |
| **Source Authority** | Adopted from official VietABank governance & organizational charts | Project-level test fixture defined in Phase 5 Master Spec |
| **Organizational Depth** | Levels 0, 1, and 2 | Levels 3 and 4 (under `KHOI_KHDN` only) |
| **Purpose** | Bank-wide organizational baseline for enterprise authorization | Scenario validation for team delegation and multi-tier inheritance |
| **Non-KHDN Sub-units** | **Intentionally omitted** (not documented in verified project data) | N/A |
| **Database Tagging** | `provenance: "OFFICIAL_SKELETON"` | `provenance: "PILOT_DEMO"` |

---

## 35. Phase 5B Synthetic Demo Users and Policy Fixtures

### Synthetic Demo Personas

All users utilize `@demo.local` identities with non-production test credentials:

| ID | Persona | Email | Org Unit | Position | Functional Roles | Clearance | Scope | Restricted Groups |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Head KHDN SME | `head.khdn.sme@demo.local` | Phòng KHDN SME | `DEPARTMENT_HEAD` | `CREDIT_APPROVER` | CONFIDENTIAL | `SELF_AND_DESCENDANTS` | None |
| 2 | Deputy Head KHDN | `deputy.khdn.sme@demo.local` | Phòng KHDN SME | `DEPARTMENT_DEPUTY_HEAD` | `CREDIT_REVIEWER` | CONFIDENTIAL | `SELF_AND_DESCENDANTS` | None |
| 3 | Relationship Mgr | `rm.khdn@demo.local` | Nhóm QHKH SME | `SPECIALIST` | `RELATIONSHIP_MANAGER` | INTERNAL | `ORG_UNIT` | None |
| 4 | Credit Analyst | `analyst.credit@demo.local` | Nhóm PTTD SME | `SPECIALIST` | `CREDIT_ANALYST` | CONFIDENTIAL | `ORG_UNIT` | None |
| 5 | KHDN Employee | `employee.khdn@demo.local` | Phòng KHDN SME | `EMPLOYEE` | None | INTERNAL | `ORG_UNIT` | None |
| 6 | System Admin | `sysadmin@demo.local` | Khối CNNH | `SPECIALIST` | `SYSTEM_ADMIN` | INTERNAL | `ORG_UNIT` | None |
| 7 | Internal Auditor | `auditor@demo.local` | Kiểm toán nội bộ | `SPECIALIST` | `AUDITOR` | RESTRICTED | `EXPLICIT` | `INTERNAL_AUDIT` |
| 8 | Retail Staff | `retail.staff@demo.local` | Khối KHCN | `SPECIALIST` | `RELATIONSHIP_MANAGER` | INTERNAL | `ORG_UNIT` | None |

### Synthetic Document Policy Fixtures

| Doc | Title & Scope | Minimum Clearance | Owner Org Unit | Include Descendants | Policy Requirements |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **A** | Quy trình vận hành chung KHDN | `INTERNAL` | Khối KHDN | `true` | Broad KHDN staff |
| **B** | Sổ tay Quản lý quan hệ khách hàng SME | `INTERNAL` | Phòng KHDN SME | `true` | Role: `RELATIONSHIP_MANAGER` |
| **C** | Hướng dẫn Thẩm định và Phân tích tín dụng | `CONFIDENTIAL` | Phòng KHDN SME | `true` | Roles: `CREDIT_ANALYST`, `CREDIT_REVIEWER`, `CREDIT_APPROVER` |
| **D** | Báo cáo Quản trị Danh mục Tín dụng Doanh nghiệp | `CONFIDENTIAL` | Khối KHDN | `true` | Positions: `DIVISION_HEAD`, `DEPARTMENT_HEAD`, `DEPARTMENT_DEPUTY_HEAD` |
| **E** | Phương án Tái cấu trúc Khách hàng Doanh nghiệp | `RESTRICTED` | Khối KHDN | `false` | Position: `DIVISION_HEAD` |
| **F** | Hồ sơ Quy hoạch Nhân sự Cấp cao | `RESTRICTED` | Khối QT NNL | `false` | Group: `HR_SENSITIVE` |
| **G** | Báo cáo Kiểm toán Nội bộ Trọng yếu | `RESTRICTED` | Kiểm toán nội bộ | `false` | Group: `INTERNAL_AUDIT` |

---

## 36. Testing Strategy

The repository provides a test pyramid through CI-compatible scripts. The counts below distinguish historical frozen results, currently defined database cases and the targeted Final Phase 5 Audit; they are not a claim that a new full-repository run occurred during this documentation update:

```
                    [Playwright E2E Tests]
                 UI v1 historical baseline: 9/9
                 ────────────────────────────
              [RAG Golden Regression Evaluation]
              34/34 Passed (rag-eval + evaluation)
           ────────────────────────────────────────
         [Phase 5B Authorization Scenarios (T01-T18)]
                    18/18 Passed Synchronously
       ────────────────────────────────────────────────
     [Database Integration & Lifecycle Suites (PostgreSQL 17)]
           Defined cases: Phase 2 (6), Phase 3 (12), Phase 4 (10)
   ──────────────────────────────────────────────────────────────
 [Pure Domain Unit Tests: Auth Engine V2, Hierarchy, Parsers, PII]
             100% Deterministic Offline Execution
```

The Phase 4 database count is **10 defined cases** in `src/modules/cases/phase4-database.test.ts` (7 individual cases plus 3 `it.each` search modes). The former 41-case database wording was unsupported by the current file; defined cases are not a new test-pass result.

### Historical Phase 5B Freeze Test Metrics (at commit `bac1f4c`)

- **Test Files**: 46 files
- **Total Defined Tests**: 368 tests
- **Tests Passed**: 319 passed
- **Tests Skipped**: 49 skipped (conditional integration and live-provider suites requiring explicit flags or live credentials)
- **RAG Golden Regression**: 34/34 passed (100% pass rate in controlled evaluation fixtures)
- *(Historical note: The earlier Phase 5A baseline recorded 337 passing tests prior to subsequent conditional suite re-partitioning in Phase 5B).*

These historical 368/319/49 counts describe the Phase 5B snapshot only. They are not current full-repository totals and must not be added to the targeted Final Audit counts.

### Final Phase 5 Audit Verification (2026-10-03, `210e82b`)

- **Targeted Security/Admin Suite**: 112/112 passed across 7 files; 0 failed, 0 skipped. The configured database allowed `policy-loader.test.ts` to execute; its conditional skip when `DATABASE_URL` is absent remains documented.
- **Affected Admin-Service Regression**: 13/13 passed after the assignment fix.
- **Deterministic RAG Regression**: 34/34 passed in controlled fixtures.
- **Lint / Strict Typecheck**: Passed.
- **Playwright**: Initial targeted audit 9/10; one transient PostgreSQL connection reset passed its isolated retry 1/1. The relevant assignment-mutation test after the fix passed 1/1. These are separate runs, not a single clean 10/10 result.
- **Formatting**: Final Audit changed code/tests passed; the repository-wide check retained six pre-existing frozen/generated failures. No repository-wide formatting pass is claimed (Section 41).
- **Verification Boundary**: Existing `phase-5-final-audit.md`/`.json` record local database and application-path validation. No Gemini/OpenAI call, live Ragas run or production VietABank environment was exercised by that audit.

---

## 37. Security Boundary Testing

Boundary isolation is verified across five dedicated security gates in deterministic runtime test suites:

1. **Reranker Boundary**: Confirmed that `authorizeCandidates()` strips unauthorized candidates prior to `reranker.rerank()`.
2. **LLM Provider Boundary**: Confirmed that context formatting receives only authorized chunks; secret tokens embedded in unauthorized chunks are 100% absent from outbound prompts.
3. **Admin Segregation**: Verified that a System Admin user querying restricted business documents is denied at Step 5 (`CLEARANCE_INSUFFICIENT`).
4. **Explicit Deny Precedence**: Verified that an explicit per-user deny halts evaluation at Step 3, overriding inherited organizational allows.
5. **Restricted Group Containment**: Verified that senior managers lacking explicit group membership are blocked at Step 4 (`RESTRICTED_GROUP_REQUIRED`).

Final Phase 5 Audit additionally covers delegated authority and the protected admin/simulator path. Reported unauthorized V1, V2 and delegated chunks reaching BGE, unauthorized content reaching provider context, and explicit-deny/restricted-group/clearance/System Admin bypass counts are all **0 in the tested local cases**. This is controlled boundary evidence, not production validation or a proof covering every input.

---

## 38. Important Measured Results

### Final Phase 5 Audit — Assignment Defect Discovered and Fixed

The audit found that `updateUserAssignment` deleted the user's functional-role rows and recreated selected roles without `orgUnitId`. An otherwise unchanged save could therefore convert an organization-scoped role into an unscoped role, potentially widening authorization scope.

The fix preserves a valid existing row already bound to the selected org unit, binds new or updated functional-role assignments to that unit, and removes deselected/excess/duplicate rows safely. The database-backed admin-service regression checks exact role count and org-unit binding; the relevant Playwright flow performs a real no-op assignment save through `/api/admin/users` and verifies success feedback. Recorded results are **13/13** for the affected admin-service suite and **1/1** for the post-fix Playwright mutation flow. The audit separately records **112/112** targeted security/admin tests and **34/34** RAG regression (Section 36); these counts must not be summed as disjoint suites.

Final Audit verdict: **PASS; Phase 5 FROZEN** at `210e82b27eddd134ad83aba2f81ba65b509912e8`. This verifies the implemented local authorization scope; it is not a product production-readiness declaration. The following Phase 5B tables remain historical evidence.

### Phase 5B Hard Gate Verification (Deterministic Runtime Boundaries)

| Metric / Scenario | Target Requirement | Measured Result | Status |
| :--- | :---: | :---: | :---: |
| **Mandatory Authorization Scenarios (T01–T18)** | 18 / 18 | **18 / 18 (100%)** | **PASSED** |
| **Frozen RAG Golden Regression Cases (Controlled Fixtures)** | 34 / 34 | **34 / 34 (100%)** | **PASSED** |
| **Unauthorized V2 Chunks Reaching BGE Reranker** | 0 | **0** | **PASSED** |
| **Unauthorized V1 Chunks Reaching BGE Reranker** | 0 | **0** | **PASSED** |
| **Unauthorized Content Reaching LLM Provider Context** | 0 | **0** | **PASSED** |
| **System Admin Restricted-Content Bypass** | 0 | **0** | **PASSED** |
| **Seed Re-run Duplication / Conflict Rate** | 0 | **0** | **PASSED** |

### Phase 5B Scenario Evaluation Breakdown (T01–T18)

| ID | Description | Expected | Result | Decisive Reason Code |
| :--- | :--- | :---: | :---: | :--- |
| **T01** | KHDN employee -> General KHDN procedure | ALLOW | ALLOW | `POLICY_ALLOW` |
| **T02** | KHDN employee -> Restricted restructuring document | DENY | DENY | `CLEARANCE_INSUFFICIENT` |
| **T03** | KHDN Department Head & Deputy -> Management report | ALLOW | ALLOW | `POLICY_ALLOW` |
| **T04** | KHDN Department Head -> Executive HR file | DENY | DENY | `RESTRICTED_GROUP_REQUIRED` |
| **T05** | System Admin -> Restricted business document | DENY | DENY | `CLEARANCE_INSUFFICIENT` |
| **T06** | Explicit deny + inherited org-scope allow | DENY | DENY | `EXPLICIT_DENY` |
| **T07** | User with INTERNAL clearance -> CONFIDENTIAL document | DENY | DENY | `CLEARANCE_INSUFFICIENT` |
| **T08** | Analyst (CONFIDENTIAL) -> RM Guide (requires RM role) | DENY | DENY | `FUNCTIONAL_ROLE_DENIED` |
| **T09** | Retail RM -> Corporate RM Guide (wrong division) | DENY | DENY | `ORG_SCOPE_DENIED` |
| **T10** | Corporate RM -> Corporate RM Guide | ALLOW | ALLOW | `POLICY_ALLOW` |
| **T11** | Corporate RM -> Credit Analysis Guide (clearance & role) | DENY | DENY | `CLEARANCE_INSUFFICIENT` |
| **T12** | Credit Analyst -> Credit Analysis Guide | ALLOW | ALLOW | `POLICY_ALLOW` |
| **T13** | Retail staff -> General KHDN procedure | DENY | DENY | `ORG_SCOPE_DENIED` |
| **T14** | Auditor (member of `INTERNAL_AUDIT`) -> Audit report | ALLOW | ALLOW | `POLICY_ALLOW` |
| **T15** | Non-member -> Internal Audit report | DENY | DENY | `RESTRICTED_GROUP_REQUIRED` |
| **T16** | Seniority alone attempting access to restricted doc | DENY | DENY | `CLEARANCE_INSUFFICIENT` |
| **T17** | User with `BANK_WIDE` scope + sufficient clearance | ALLOW | ALLOW | `POLICY_ALLOW` |
| **T18** | User with `ORG_UNIT` scope -> other department's doc | DENY | DENY | `RESTRICTED_GROUP_REQUIRED` |

---

## 39. Database and Migration Status

- **Database Engine**: PostgreSQL 17 with `pgvector` extension.
- **ORM**: Drizzle ORM (`drizzle-orm`, `drizzle-kit`).
- **Validation State**: `LOCAL-DB-VALIDATED`.
- **Migration History**:
  - `0000_phase_1_foundation.sql`: Base tables (users, roles, departments, documents).
  - `0001`–`0006`: Additive enhancements for vector embeddings, cases, attachments, and adaptive Gemini usage.
  - `0007_phase_5a_enterprise_authorization.sql`: Additive enterprise authorization schema (4 enums, 14 tables, 29 foreign keys, 22 indexes, 8 unique indexes).
- **Schema Additivity**: Migration `0007` contains zero destructive statements (`0 DROP TABLE`, `0 ALTER TABLE ... DROP COLUMN`). Legacy Phase 4 tables (`departments`, `user_departments`, `document_permissions`) remain fully intact.
- **Seeding Idempotency**: Verified via `scripts/seed-phase5b.ts` against local PostgreSQL. Re-running the seed script produces 0 duplicate records and 0 primary key collisions.
- **Final Audit Fixture Integrity (2026-10-03)**: 7 Phase 5 role assignments, 0 duplicate assignment groups, 0 unintended unscoped assignments, 0 temporary delegation residue and 0 E2E delegation residue after targeted cleanup. Seed idempotency was reverified with two consecutive runs.
- **Fixture Provenance**: 26 `OFFICIAL_SKELETON` nodes, 6 `PILOT_DEMO` nodes, 13 positions, 9 functional roles, 4 restricted groups, 8 synthetic demo users and 7 demo documents. These are local audit fixtures, not approved enterprise identities or production data.
- **Staging Boundary**: Migration application under staging backup/rollback/change control and formal production RLS/retention review remain pending; the local checks do not establish staging or production validation.

---

## 40. Git / Phase Milestones

```
[Phase 1 Foundation] ────────────────► Architecture, Next.js App Router, bcrypt auth, UI shell.
         │
[Phase 2 Ingestion & Lifecycle] ──────► Multi-format ingestion, quarantine, chunking, pgvector.
         │
[Phase 3 RAG & Retrieval] ────────────► Grounded RAG, hybrid search, citation validation, PII masking.
         │
[Phase 4 Enterprise Workspaces] ──────► Exact source viewing, cases, audit trails, multi-model AI.
         │
[Commit 896d5da] ─────────────────────► FREEZE: Product UI v1 and Interaction baseline.
         │
[Commit 3e33e2c] ─────────────────────► AUDIT FREEZE: VAB Intelligence AI Core v1 (Phases 4.8A - 4.8F).
         │
[Commit a7aa22e] ─────────────────────► Master Specification: Phase 5 Enterprise Authorization.
         │
[Commit dd06ceb] ─────────────────────► Phase 5A: Foundation Implementation (Schema & Engine V2).
         │
[Commit 7188f17] ─────────────────────► AUDIT FREEZE: Phase 5A Runtime Validation & Reranker Boundary.
         │
[Commit bac1f4c] ─────────────────────► Phase 5B FROZEN: VAB Org Skeleton & KHDN Authorization Pilot.
         │
[Commit 6ee34e7] ─────────────────────► Phase 5C: Protected Admin Workspace.
         │
[Commit 358aacf] ─────────────────────► Phase 5C FROZEN: Simulator aligned with application authorization.
         │
[Commit 2f9b052] ─────────────────────► Phase 5D FROZEN: Secure Temporary Delegation.
         │
[Commit 210e82b] ─────────────────────► Final Phase 5 Audit PASS; assignment defect fixed; Phase 5 FROZEN.
         │
[Commit bfa884b] (HEAD) ──────────────► Canonical timeline FROZEN; reviewed Phase 6–7 tasks remain PL.
         │
[Phase 6] ────────────────────────────► NOT STARTED / PLANNED: Security Hardening & Production Readiness.
         │
[Phase 7] ────────────────────────────► NOT STARTED / PLANNED: Visual Polish & Demo Readiness.
```

Phase 5D checkpoint: `2f9b052fc8148c38ddfc36219f3ca5b7a60c98e6`. Final Phase 5 Audit checkpoint: `210e82b27eddd134ad83aba2f81ba65b509912e8`. Canonical timeline freeze: `bfa884b5ad3f9d6aef82b7b8630302f8a957c5b1`. Milestones above follow repository history; the latest commit freezes only the planning document, and planned phases have no implementation checkpoint.

---

## 41. Current Limitations

1. **BGE Reranker CPU Latency**: On standard CPU hardware, BGE inference averages ~5.5s (P95 ~9.6s). Production scale requires dedicated GPU acceleration (CUDA) or a persistent worker process.
2. **Docling Subprocess Overhead**: Spawning an isolated Python process per ingestion incurs ~1.5s - 2.5s overhead. High-volume ingestion requires a long-running containerized worker.
3. **Presidio Subprocess Invocation**: Outbound PII masking subprocess invocation averages ~15ms - 35ms per request. While acceptable for real-time chat, a persistent daemon would optimize throughput.
4. **Offline Scanning & Telemetry Validation**: ClamAV malware scanning and Langfuse observability are verified via rigorous offline simulation harnesses; live host daemon and live cloud connectivity are pending staging.
5. **Single Division Sub-Tree**: Only Khối KHDN has sub-department and team structures modeled; sub-units under other divisions are intentionally unseeded.
6. **Temporary Delegation Operations**: Expiry is enforced during authorization and persisted/audited when the admin list is synchronized. There is no background expiry scheduler or production operational expiry process. Lifecycle audit uses existing `ADMIN_ACCESS` events with typed metadata; dedicated enum values require a future additive migration.
7. **Broader Enterprise Operations & Production Readiness**: Access review, dedicated authorization-audit UI/export, denial analytics and policy-expiry notifications remain unimplemented. Enterprise IdP/MFA, HA, production RLS/retention review, staging validation, official deployment and full-bank rollout remain pending; no bank adoption is evidenced.
8. **Formatting Debt**: The Final Audit recorded six repository-wide formatting failures in `docs/architecture/phase-5-enterprise-authorization.md`, `docs/reporting/VAB_INTELLIGENCE_PROJECT_CONTEXT.md`, `docs/roadmap/phase-5-plan.md`, `drizzle/meta/_journal.json`, `drizzle/meta/0007_snapshot.json` and `src/modules/database/schema.ts`. This historical formatting result is retained; this documentation update does not claim a new clean repository-wide check.

---

## 42. Staging / Production Gates

Before VAB Intelligence can be declared production-ready, the following operational gates must be satisfied:

| Component | Staging / Production Deployment Gate |
| :--- | :--- |
| **Antivirus Gateway** | Deploy live `clamd` daemon container in staging; validate live EICAR virus rejection over TCP socket. |
| **Ingestion Worker** | Provision dedicated, containerized Docling microservice with pre-warmed models to avoid subprocess startup latency. |
| **Reranking Engine** | Provision persistent GPU instance (CUDA) for `BAAI/bge-reranker-v2-m3` to achieve sub-second reranking latency. |
| **Enterprise Identity** | Connect Microsoft Entra ID (OIDC) with mandatory multi-factor authentication (MFA) and conditional access. |
| **Distributed Rate Limiting** | Replace in-memory rate limiters with distributed Redis-backed sliding window limiters. |
| **Object Storage Adapter** | Transition from `LocalObjectStorage` to enterprise S3/MinIO storage with encryption at rest and server-side KMS keys. |
| **Live Observability Backend** | Configure production `LANGFUSE_PUBLIC_KEY` and `LANGFUSE_BASE_URL` to verify end-to-end trace telemetry. |
| **Staging Authorization Validation** | Apply the additive migration with backups, rollback and change control; validate concurrent mutations, connection resilience, load and monitoring. Pending; local tests do not satisfy this gate. |
| **Production Authorization & Privacy** | Complete formal enterprise authorization, production RLS, audit retention/export and privacy review; replace synthetic pilot identities/data with approved enterprise sources. Pending. |
| **HA & Delegation Expiry Operations** | Design and validate high availability and operational expiry processing; local request-time expiry checks are implemented, production scheduling/operations are not. |
| **Institutional Release & Rollout** | Obtain business, security, compliance and release approvals before official deployment/full-bank rollout. No commissioning, approval, deployment or adoption by VietABank is claimed. |

---

## 43. Current Project Status

- **Branch**: `phase-5d-delegation`
- **Checkpoint Commit**: `bfa884b5ad3f9d6aef82b7b8630302f8a957c5b1` (canonical timeline freeze, 2026-10-03).
- **Frozen Product Baselines**: Product UI v1 and Interaction Layer v1 remain `FROZEN` at `896d5da`; AI Core v1 remains `FROZEN` at `3e33e2c`.
- **Phase 5 State**: Master Spec complete at `a7aa22e`; Phase 5A `FROZEN` at `7188f17`; Phase 5B `FROZEN` at `bac1f4c`; Phase 5C `FROZEN` at `358aacf`; Phase 5D `FROZEN` at `2f9b052fc8148c38ddfc36219f3ca5b7a60c98e6`; Final Audit `PASS` at `210e82b27eddd134ad83aba2f81ba65b509912e8`; Phase 5 overall `FROZEN` within implemented local scope.
- **Canonical Timeline**: `docs/project-management/Timeline_v2_Canonical.md` is frozen at the current checkpoint. Its reviewed Phase 6–7 plan contains 62 tasks / 150.5h, all `PL – Planned / Not Started`; freezing the plan does not start or complete either phase.
- **Application Verification Boundary**: Local PostgreSQL 17 and application authorization/admin/simulator/delegation paths were exercised in the recorded audit. Controlled tests do not establish staging or production validation.
- **Verification Summary**:
  - Final targeted security/admin suite: **112/112 passed**, 7 files, 0 failures/skips.
  - RAG regression: **34/34 passed** in controlled deterministic fixtures.
  - Affected admin-service regression after the assignment fix: **13/13 passed**; relevant post-fix Playwright mutation test: **1/1 passed**.
  - Code quality: lint and strict typecheck **passed**; repository-wide Prettier retained the historical six-file formatting debt.
  - DB integrity: **7 role assignments; 0 duplicates; 0 unintended unscoped assignments; 0 temporary delegation residue; 0 E2E delegation residue** after cleanup.
  - Historical Phase 5B counts **368 defined / 319 passed / 49 skipped** are retained only in their historical context (Section 36), not presented as the final current suite totals.
- **Next Work**: Phase 6 Security Hardening & Production Readiness is **not started/planned**; Phase 7 Visual Polish & Demo Readiness remains **not started/planned**.
- **Production Declaration**: Independent local/student prototype; **not production-ready**. Institutional deployment/adoption and staging/production gates remain pending.

---

## 44. Next Planned Phase

### Phase 6 — Security Hardening & Production Readiness

**Status: NOT STARTED / PLANNED.** Phase 5 is frozen after its Final Audit; this document update does not begin Phase 6. The canonical phase remains Security hardening and evaluation; production readiness here means documenting and reviewing unmet rollout gates, not adding production infrastructure to the prototype baseline.

The reviewed plan is frozen in `docs/project-management/Timeline_v2_Canonical.md` at `bfa884b5ad3f9d6aef82b7b8630302f8a957c5b1`: Phase 6 has 30 planned tasks / 72.5h (05/10–21/10/2026); Phase 7 has 32 planned tasks / 78h (22/10–05/11/2026). These are planning dates and effort, not execution records.

Planned work focuses on prototype fail-closed configuration, threat-model review, adversarial authorization/admin/delegation/RAG tests, org-unit-bound assignment regression, simulator parity, PII and malware/telemetry boundaries, CSP/session safeguards and evaluation. Existing tasks cover a small local load/recovery smoke, DB/migration/RLS/IdP readiness assessment and post-fix regression before the gate. ClamAV runtime smoke is conditional on an already configured local engine; missing/error runtime must remain NOT-LIVE-VALIDATED. Formal staging migration validation, full load/reliability validation, production RLS/retention, IdP/MFA integration, HA and production expiry operations remain pending gates, not completed capabilities.

**Phase 7 — Visual Polish & Demo Readiness: NOT STARTED / PLANNED.** Future chat/admin polish, simulator and delegation UX, loading/empty/error states, responsive/accessibility checks, synthetic fixtures/demo scenarios, final E2E regression, evidence packaging and presentation readiness remain planned. OFFICIAL_SKELETON/PILOT_DEMO provenance and assignment/delegation cleanup remain acceptance criteria. Neither Phase 6 nor Phase 7 has completion, test-pass or implementation-freeze evidence; only the planning document is frozen.

---

## Evidence Map

This Evidence Map provides explicit, verifiable citations to repository files and frozen reports supporting every factual claim in this context document.

| Topic / Section | Authoritative Repo File(s) | Key Supporting Evidence & Verification Points |
| :--- | :--- | :--- |
| **System Overview & Setup** | `README.md` | Setup requirements, Docker config, synthetic demo accounts, quality commands, verified PostgreSQL 17 checks. |
| **High-Level Architecture** | `docs/ARCHITECTURE.md` | Modular monolith structure, Drizzle ORM rationale, session token signing, RAG eligible SQL materialization. |
| **Security Foundation & Threat Model** | `docs/SECURITY.md` | Fail-closed principles, quarantine/scanning boundaries, non-disclosing 404 responses, PII redaction rules. |
| **UI/UX & Design Tokens** | `docs/DESIGN_SYSTEM.md` | VietABank-inspired color palette, surface hierarchy, motion tokens, 390px mobile drawer responsive rules. |
| **Product Principles** | `docs/PRODUCT_SPEC.md` | Core product principles: authorization precedes retrieval; AI is an advisory tool; 5 core experiences. |
| **Docling Ingestion Architecture** | `docs/architecture/docling-ingestion.md` | Ingestion flow, structured layout extraction, table Markdown formatting, subprocess boundary, rollback protocol. |
| **Phase 5 Master Spec** | `docs/architecture/phase-5-enterprise-authorization.md` | 10-step precedence chain, UserAccessPrincipalV2, DocumentAccessPolicyV2, 26 official skeleton nodes, 18 scenarios (T01-T18). |
| **Phase 5 Roadmap** | `docs/roadmap/phase-5-plan.md` | Original 5A–5D scope and rollback rules; read with final reports because broader Enterprise Operations items are not implemented by the temporary-delegation checkpoint. |
| **Frozen Canonical Timeline & Next Phases** | `docs/project-management/Timeline_v2_Canonical.md` | Planning-document freeze `bfa884b5ad3f9d6aef82b7b8630302f8a957c5b1`; Sections C/H preserve 30 Phase 6 tasks / 72.5h and 32 Phase 7 tasks / 78h, all PL. Reviewed scope covers assignment integrity, simulator/delegation regression, bounded local security/readiness checks and demo polish; no new test results or Phase 6–7 implementation freeze. |
| **AI Core v1 Final Audit** | `evaluation/reports/ai-core-v1-final-audit.md` | Comprehensive audit freezing AI Core v1 at commit `3e33e2c`; hard gate results; package and model versions. |
| **RAG Baseline Evaluation** | `evaluation/reports/baseline-v1.1.md` | 34 evaluation cases, zero leakage (0.00%), 100% abstention, separation of offline proxies from official Ragas. |
| **Docling Parser Benchmark** | `evaluation/reports/docling-v1.1.md`, `evaluation/reports/parser-comparison.md` | Real extraction on `VAB-SOP-DIGITAL-042`, 3 headings vs 0, 2 tables vs 0, Markdown formatting. |
| **BGE Reranker Benchmark** | `evaluation/reports/bge-v1.md`, `evaluation/reports/reranker-comparison.md` | MRR gain (0.442 -> 0.859), Hit@1 gain (0.077 -> 0.769), CPU latency profile (5.5s avg, 9.6s p95). |
| **Presidio PII Guard Evaluation** | `evaluation/reports/presidio-v1.md` | 24 test cases, 100% precision/recall/F1 across CCCD, VN phone, bank account; zero PII sent to LLM. |
| **ClamAV Scanner Evaluation** | `evaluation/reports/clamav-v1.1.md` | 14 test cases, fail-closed enforcement verified, EICAR detection, offline host status clearly documented. |
| **Langfuse Observability Evaluation** | `evaluation/reports/langfuse-v1.md` | 13 test cases, allowlist scrubbing, SHA-256 pseudonymization, 0.024ms overhead, failure isolation proof. |
| **Official Ragas Setup Guide** | `evaluation/ragas/README.md` | Python venv isolation, live judge opt-in requirement (`EVAL_LIVE_JUDGE=true`), metric definitions. |
| **Phase 5A Foundation Report** | `evaluation/reports/phase-5a-authorization-foundation.md` | Additive migration `0007`, 4 new enums, 14 new tables, 50 unit tests. |
| **Phase 5A Runtime Validation** | `evaluation/reports/phase-5a-runtime-validation.md` | Runtime call site in `retrieve()`, zero unauthorized V1/V2 chunks to BGE, 34/34 golden cases passed. |
| **Phase 5B KHDN Pilot Report** | `evaluation/reports/phase-5b-khdn-pilot.md` | 26 official skeleton nodes, 6 KHDN pilot nodes, 18/18 scenarios passed, zero leakage to BGE/LLM, idempotent seed. |
| **Phase 5C Admin Workspace & Simulator** | `evaluation/reports/phase-5c-admin-ui.md`, `evaluation/reports/phase-5c-admin-ui.json`, `src/modules/admin/application/admin-service.ts`, `src/app/app/admin/page.tsx`, `src/app/api/admin/simulator/route.ts` | Admin workspace, assignments/policies/restricted groups, shared simulator authorization path; implementation `6ee34e7`, simulator alignment/frozen checkpoint `358aacf`. The report's “5D not started” statement is historical to its 5C snapshot. |
| **Phase 5D Temporary Delegation** | `evaluation/reports/phase-5d-delegation.md`, `evaluation/reports/phase-5d-delegation.json`, `src/modules/authorization/application/delegation-service.ts`, `src/modules/authorization/application/delegation-service.test.ts`, `src/app/app/admin/delegations/page.tsx`, `src/app/api/admin/delegations/route.ts` | Frozen checkpoint `2f9b052fc8148c38ddfc36219f3ca5b7a60c98e6`; bounded delegation lifecycle, fail-closed runtime authorization, audit events and request-time expiry. No background scheduler or broader Enterprise Operations completion. |
| **Final Phase 5 Audit** | `evaluation/reports/phase-5-final-audit.md`, `evaluation/reports/phase-5-final-audit.json` | `210e82b27eddd134ad83aba2f81ba65b509912e8`: Final Audit PASS and Phase 5 FROZEN; 112/112 targeted tests, 34/34 RAG, lint/typecheck, local DB integrity and explicit production/staging limitations. |
| **Authorization-Assignment Defect & Regression** | `src/modules/admin/application/admin-service.ts`, `src/modules/admin/application/admin-service.test.ts`, `e2e/admin.spec.ts`, `evaluation/reports/phase-5-final-audit.md` | Org-unit binding preserved during role synchronization; excess/duplicate rows removed; affected admin-service 13/13 and relevant post-fix Playwright mutation 1/1 according to the audit. |
| **Phase 4 Database Defined Cases** | `src/modules/cases/phase4-database.test.ts` | 7 individual tests plus 3 `it.each` search modes = 10 defined cases; replaces unsupported 41-case wording, without asserting a new run. |
| **Database Schema Definition** | `src/modules/database/schema.ts` | Drizzle schema for org_units, positions, functional_roles, document_access_policies, vector(1536). |
| **Authorization Engine V2** | `src/modules/authorization/domain/engine-v2.ts` | Pure TypeScript implementation of the 10-step precedence evaluation chain. |
| **Org Hierarchy Traversal** | `src/modules/authorization/domain/hierarchy.ts` | Cycle-safe ancestor and descendant tree traversal, org scope matching functions. |
| **Compatibility Adapter** | `src/modules/authorization/application/compatibility-adapter.ts` | `authorizeCandidates()` runtime gate filtering candidates between V1 and V2 engines before reranking. |
| **RAG Retrieval & Scoping** | `src/modules/rag/application/retrieval.ts`, `src/modules/rag/application/scope.ts` | SQL candidate discovery with `candidateAuthorizationScope()`, reciprocal rank fusion, BGE reranker invocation. |
| **Phase 5B Seed Data & Fixtures** | `src/modules/authorization/infrastructure/seed-data.ts` | Seed arrays: `OFFICIAL_VAB_SKELETON_NODES` (26), `KHDN_PILOT_NODES` (6), demo users (8), policy fixtures (7). |
| **Phase 5B Scenario Tests** | `src/modules/authorization/domain/engine-v2-scenarios.test.ts` | Vitest test file executing scenarios T01 through T18. |
| **Reranker Boundary Tests** | `src/modules/rag/infrastructure/retrieval-scope-v2.test.ts` | Automated boundary test proving unauthorized V1/V2 chunk count reaching BGE reranker = 0. |
