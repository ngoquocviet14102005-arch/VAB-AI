# Product specification

VAB Intelligence is a premium, secure internal AI workspace for bank employees. It supports operational questions, governed document discovery, source-cited guidance, screenshots/files, and case work. It is not a generic chatbot. Approved internal documents are the source of truth; AI is an advisor and must communicate uncertainty.

## Product principles

1. Authorization precedes retrieval and generation.
2. Every material answer should be traceable to an approved, current source.
3. Document ownership, version, effective/expiry dates, classification, status, and AI-processing consent are first-class data.
4. Users may belong to multiple departments. Roles begin with Employee, Manager, and Admin.
5. Sensitive processing is minimal, auditable, redacted where practical, and never delegated to an LLM.
6. The interface balances roughly 50% VietABank-inspired identity, 30% enterprise workspace, and 20% restrained futuristic AI.
7. Long-reading and review screens remain calm; motion clarifies state rather than decorating it.

## Core experiences

- Ask AI: operational questions, attachments, sources, and citations.
- Knowledge/Documents: permission-aware discovery and governed ingestion/versioning.
- Cases: structured work, files, assignments, and immutable event history.
- Administration: users, roles, departments, settings, document governance, and AI controls.
- Audit/feedback/analytics: accountable access and measurable answer quality.

## Phase 1 acceptance boundary

Phase 1 delivers the architecture, schema, authentication/RBAC, design system, app shell, placeholder experiences, service contracts, tests, containers, and documentation. It deliberately excludes live model calls, OCR, embeddings, ingestion, semantic retrieval, real file upload, and production analytics.
