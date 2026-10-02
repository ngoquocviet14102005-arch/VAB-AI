# Langfuse Observability & Tracing Architecture (Phase 4.8F)

## 1. Overview

The Langfuse observability module in VAB Intelligence provides enterprise-grade tracing, telemetry, latency monitoring, and auditability across all AI chat and RAG requests. It is designed from the ground up to comply with strict banking privacy standards (State Bank of Vietnam circulars, Personal Data Protection Decree 13/2023/ND-CP, and GDPR principles).

Key capabilities:

- **Comprehensive request lifecycle tracing**: captures intent classification, vector retrieval, RBAC authorization, BGE reranking, Presidio PII guard, model execution (tokens & latency), and citation grounding.
- **Defensive Privacy Layer**: Telemetry **NEVER** contains raw user queries, raw document chunks, attachments, raw PII values, or API keys.
- **Fail-Safe Isolation**: Observability is strictly non-blocking and non-security-critical. Any observability outage (network drop, timeout, SDK crash) is safely swallowed, ensuring user conversations are never interrupted.
- **Cryptographic Pseudonymization**: User, conversation, and message IDs are mapped to deterministic one-way SHA-256 hashes (`u_*`, `c_*`, `m_*`).

---

## 2. Trace Hierarchy

Every AI request trace adheres to the following structured span hierarchy:

```text
AI Request Trace [root]
├── metadata:
│   ├── requestMode: "INTERNAL_KNOWLEDGE" | "GENERAL_WORK_ASSIST" | "ATTACHMENT_ASSIST" | ...
│   ├── orgScope: "OPERATIONS" | "CREDIT" | "RISK" | ...
│   └── classification: "EMPLOYEE" | "MANAGER" | "ADMIN"
├── retrieval span
│   ├── candidateCount: number
│   ├── authorizedCount: number
│   ├── vectorFailed: boolean
│   ├── latencyMs: number
│   └── embeddingTokens: number
├── authorization span
│   ├── authorizedCount: number
│   └── deniedCount: number
├── reranking span
│   ├── rerankerEngine: "bge-reranker-v2-m3" | "legacy"
│   ├── candidateCount: number
│   ├── finalTopK: number
│   ├── fallbackUsed: boolean
│   └── latencyMs: number
├── pii_guard span
│   ├── guardEngine: "presidio" | "off"
│   ├── entityTypes: string[] (e.g. ["VN_PHONE", "EMAIL_ADDRESS"])
│   ├── entityCount: number
│   ├── fallbackUsed: boolean
│   └── latencyMs: number
├── provider_call generation
│   ├── provider: "fake" | "gemini" | "local"
│   ├── model: string
│   ├── inputTokens: number
│   ├── outputTokens: number
│   ├── latencyMs: number
│   ├── requestedTier: "DEFAULT" | "PREMIUM"
│   ├── actualTier: "DEFAULT" | "PREMIUM"
│   ├── routingReason: string
│   └── fallbackUsed: boolean
└── grounding span
    ├── groundingStatus: "STRONG" | "PARTIAL" | "INSUFFICIENT"
    ├── citationCount: number
    ├── conflictDetected: boolean
    └── latencyMs: number
```

---

## 3. Privacy Controls & Sanitization

Telemetry boundaries enforce three layers of data protection before data leaves the server:

### A. Strict Metadata Key Allowlist (`ALLOWED_TELEMETRY_KEYS`)

Only approved operational metadata keys are permitted:

```typescript
ALLOWED_TELEMETRY_KEYS = new Set([
  "requestMode",
  "orgScope",
  "classification",
  "candidateCount",
  "authorizedCount",
  "deniedCount",
  "vectorFailed",
  "embeddingTokens",
  "rerankerEngine",
  "finalTopK",
  "fallbackUsed",
  "guardEngine",
  "entityTypes",
  "entityCount",
  "provider",
  "model",
  "inputTokens",
  "outputTokens",
  "thinkingLevel",
  "requestedTier",
  "actualTier",
  "routingReason",
  "groundingStatus",
  "citationCount",
  "conflictDetected",
  "latencyMs",
  "success",
  "errorName",
  "status",
  "totalLatencyMs"
]);
```

Any unknown or unapproved keys in telemetry payloads are stripped automatically.

### B. Value Scrubber & Guard

All telemetry values pass through `sanitizeTelemetryMetadata`:

- Strings exceeding 200 characters are dropped (prevents document excerpts or prompts from leaking into metadata).
- Strings matching PII patterns (email addresses, phone numbers, CCCD 12-digit IDs, bank account numbers, API keys `sk-...` / `AIza...`) are scrubbed and replaced with `"[REDACTED_SENSITIVE_DATA]"`.

### C. Cryptographic Pseudonymization

To maintain trace correlation without storing real customer or employee IDs in external telemetry:

```typescript
pseudonymizeId(id: string, prefix: "u" | "c" | "m"): string
// e.g. "00000000-0000-4000-8000-000000000001" -> "u_4a91f82c3d5e"
```

---

## 4. Configuration & Environment Variables

| Variable                    | Description                                 | Default                      | Allowed Values              |
| :-------------------------- | :------------------------------------------ | :--------------------------- | :-------------------------- |
| `OBSERVABILITY`             | Primary observability mode selector         | `off`                        | `off`, `langfuse`, `memory` |
| `LANGFUSE_PUBLIC_KEY`       | Langfuse Project Public API Key             | -                            | `pk-lf-...`                 |
| `LANGFUSE_SECRET_KEY`       | Langfuse Project Secret API Key             | -                            | `sk-lf-...`                 |
| `LANGFUSE_BASE_URL`         | Langfuse Host (Cloud or Self-Hosted)        | `https://cloud.langfuse.com` | URL string                  |
| `LANGFUSE_FLUSH_TIMEOUT_MS` | Max wait time for background trace flushing | `2000`                       | integer (ms)                |

When `OBSERVABILITY=off` (the default), `NoopObservabilityAdapter` is active, resulting in zero overhead and zero network requests.

---

## 5. Verification & Benchmarking

Run the automated evaluation benchmark:

```bash
npm run eval:langfuse
```

Run boundary and security test suites:

```bash
npx vitest run src/modules/observability/application/observability.test.ts
npx vitest run src/modules/conversations/application/observability-boundary.test.ts
```

Benchmark output is written to:

- `evaluation/reports/langfuse-v1.json`
- `evaluation/reports/langfuse-v1.md`
