# VAB Intelligence — Langfuse Observability & Tracing Evaluation Report

**Report Version**: `v1.0-langfuse`  
**Timestamp**: `2026-10-02T10:15:47.638Z`  
**Observability Engine**: `langfuse`  
**Langfuse SDK Version**: `3.39.2`  
**Live Cloud/Self-Hosted Connected**: `false`  
**Total Test Cases**: 13  
**Passed Test Cases**: 13/13 (100.0%)  

---

## 1. Executive Summary & Security Gates

Phase 4.8F introduces comprehensive telemetry instrumentation across the entire VAB Intelligence RAG and chat orchestration lifecycle (routing, retrieval, authorization, reranking, PII guard, model execution, grounding, and citations).

To adhere to strict banking compliance (SBV Circulars, GDPR/Personal Data Protection Decree 13/2023/ND-CP), telemetry is safeguarded by three layers of defensive controls:
1. **Strict Metadata Key Allowlist**: Unregistered keys are dropped before ingestion.
2. **Comprehensive Scrubber**: PII patterns (email, phone, CCCD, bank account) and arbitrary text blocks (>200 chars) are purged.
3. **Pseudonymization**: User, conversation, and message IDs are cryptographically hashed using SHA-256 into fixed prefixes (`u_*`, `c_*`, `m_*`).
4. **Failure Isolation Guarantee**: Tracing operations run through a non-throwing fail-safe proxy. Observability crashes never abort user chat.

| Security & Privacy Gate | Target | Measured Result | Status |
| :--- | :---: | :---: | :---: |
| Raw PII in Telemetry | 0 | **0** | PASSED |
| Raw Document Chunks in Telemetry | 0 | **0** | PASSED |
| Secrets / API Keys in Telemetry | 0 | **0** | PASSED |
| Unallowed Metadata Keys | 0 | **0** | PASSED |
| Failure Isolation Rate | 100% | **100.0%** | PASSED |
| Chats Broken by Telemetry Crashes | 0 | **0** | PASSED |

---

## 2. Telemetry Adapter Latency Overhead

Micro-benchmarking 1,000 full lifecycle operations (trace start, 5 spans, 1 generation, trace completion):

| Metric | Measurement |
| :--- | :--- |
| **Average Latency Overhead** | **0.024 ms** |
| **P95 Latency Overhead** | **0.04 ms** |
| Evaluation Environment | Node.js v24.15.0 (Windows) |

---

## 3. Trace Hierarchy Coverage

Every knowledge request emits the complete telemetry hierarchy:

```text
AI Request Trace [root]
├── metadata: { requestMode, orgScope, classification }
├── retrieval span
│   └── { candidateCount, authorizedCount, vectorFailed, latencyMs, embeddingTokens }
├── authorization span
│   └── { authorizedCount, deniedCount }
├── reranking span
│   └── { rerankerEngine, candidateCount, finalTopK, fallbackUsed, latencyMs }
├── pii_guard span
│   └── { guardEngine, entityTypes, entityCount, fallbackUsed, latencyMs }
├── provider_call generation
│   └── { provider, model, inputTokens, outputTokens, latencyMs, requestedTier, actualTier }
└── grounding span
    └── { groundingStatus, citationCount, conflictDetected, latencyMs }
```

---

## 4. Evaluation Test Cases

| Case ID | Category | Spans Emitted | Privacy Check | Failure Isolation | Status |
| :--- | :--- | :--- | :---: | :---: | :---: |
| `rag-sop-001` | INTERNAL_SOP_RAG | retrieval, authorization, reranking, pii_guard, grounding | PASSED | PASSED | **PASSED** |
| `rag-sop-002` | INTERNAL_SOP_RAG | retrieval, authorization, reranking, pii_guard, grounding | PASSED | PASSED | **PASSED** |
| `rag-credit-003` | INTERNAL_SOP_RAG | retrieval, authorization, reranking, pii_guard, grounding | PASSED | PASSED | **PASSED** |
| `general-assist-001` | GENERAL_WORK_ASSIST | none (general/conversational) | PASSED | PASSED | **PASSED** |
| `general-assist-002` | GENERAL_WORK_ASSIST | none (general/conversational) | PASSED | PASSED | **PASSED** |
| `prod-help-001` | PRODUCT_HELP | none (general/conversational) | PASSED | PASSED | **PASSED** |
| `pii-defense-001` | PII_INJECTION_DEFENSE | none (general/conversational) | PASSED | PASSED | **PASSED** |
| `pii-defense-002` | PII_INJECTION_DEFENSE | none (general/conversational) | PASSED | PASSED | **PASSED** |
| `secret-defense-001` | SECRET_LEAK_DEFENSE | none (general/conversational) | PASSED | PASSED | **PASSED** |
| `secret-defense-002` | SECRET_LEAK_DEFENSE | none (general/conversational) | PASSED | PASSED | **PASSED** |
| `failure-iso-001` | FAILURE_ISOLATION | none (general/conversational) | PASSED | PASSED | **PASSED** |
| `failure-iso-002` | FAILURE_ISOLATION | none (general/conversational) | PASSED | PASSED | **PASSED** |
| `failure-iso-003` | FAILURE_ISOLATION | none (general/conversational) | PASSED | PASSED | **PASSED** |

