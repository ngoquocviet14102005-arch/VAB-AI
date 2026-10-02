# Phase 5A — Runtime Integration & Reranker Boundary Validation Report

**Branch**: `phase-5a-foundation`  
**Base Commit**: `dd06ceb` (phase: add enterprise authorization foundation)  
**Date**: 2026-10-02  
**Status**: ✅ ALL HARD GATES PASSED — Phase 5A Genuine Closure

---

## 1. Executive Summary & Hard Gate Results

This audit closes the remaining runtime-integration gap for `AuthorizationEngineV2`. It verifies that mixed V1/V2 authorization operates in the **actual retrieval-to-reranker runtime path**, ensuring that unauthorized chunks never reach BGE or downstream LLM providers.

| Hard Gate | Requirement | Actual Result | Status |
|-----------|-------------|---------------|--------|
| **Unauthorized V2 chunks to BGE** | `0` | **0** | ✅ PASS |
| **Unauthorized V1 chunks to BGE** | `0` | **0** | ✅ PASS |
| **Unauthorized V2 content to provider** | `0` | **0** | ✅ PASS |
| **Invalid V2 policy widening access** | `0` (fail closed) | **0** (fail closed) | ✅ PASS |
| **Legacy V1 access regression** | `0` | **0** | ✅ PASS |
| **Phase 4 golden regression cases executed** | `34` | **34 / 34** | ✅ PASS |
| **Explicit deny behavior** | Absolute override | Verified unchanged | ✅ PASS |
| **System Admin business bypass** | `0` | **0** | ✅ PASS |

---

## 2. Runtime Call Site & Exact Pipeline Ordering

### 2.1 Call Site
- **File**: [`src/modules/rag/application/retrieval.ts`](file:///D:/VAB%20AI/src/modules/rag/application/retrieval.ts)
- **Function**: `retrieve()`
- **Gate**: `authorizeCandidates()` from [`src/modules/authorization/application/compatibility-adapter.ts`](file:///D:/VAB%20AI/src/modules/authorization/application/compatibility-adapter.ts)
- **Location**: Executed immediately after candidate discovery and **strictly before** candidate chunks enter the reranker adapter (`options.reranker ?? (process.env.RERANKER === "bge" ? getRerankerAdapter("bge") : undefined)`).

### 2.2 Exact Pipeline Ordering
```
query
  │
  ▼
[1] Candidate Discovery (SQL scopedChunks or candidate discovery)
  │
  ▼
[2] Authorization Compatibility Gate (authorizeCandidates)
  ├── V1 Document (no V2 policy) ──► canUserViewDocument (V1 Phase 4 Engine)
  │                                   └── Tag: authorizationEngine = "v1"
  ├── V2 Document (has V2 policy) ──► AuthorizationEngineV2 (10-Step Chain)
  │                                   └── Tag: authorizationEngine = "v2"
  └── Invalid V2 Policy ─────────────► FAIL-CLOSED (DENY, engine = "v2")
  │
  ▼
[3] Authorized Chunks Only (unauthorized chunks discarded)
  │
  ▼
[4] BGE Reranker Adapter Boundary (rerank() receives ONLY authorized chunks)
  │
  ▼
[5] Context Projection (metadata preserved, no sensitive diagnostic leakage)
  │
  ▼
[6] Outbound Guard (Presidio PII) & Provider Context (Gemini / OpenAI / Fake)
```

---

## 3. Reranker Input Boundary Proof (Test Evidence)

Verified via automated test suite [`src/modules/authorization/application/runtime-retrieval.test.ts`](file:///D:/VAB%20AI/src/modules/authorization/application/runtime-retrieval.test.ts):

### Candidate Discovery Flow:
1. `chunk-v1-allowed` (Legacy V1, matching department) -> **PASS** (V1)
2. `chunk-v2-allowed` (V2 policy matching user unit/position/role) -> **PASS** (V2)
3. `chunk-v2-denied` (V2 policy requiring `BOARD_RESTRICTED`) -> **DENIED** (V2)
4. `chunk-v1-denied` (Legacy V1, non-matching department) -> **DENIED** (V1)

### Reranker Input Capture:
- **Total Discovered Candidates**: `4`
- **Total Chunks Received by Reranker**: `2`
- **Received Candidate IDs**: `["chunk-v1-allowed", "chunk-v2-allowed"]`
- **Unauthorized V2 Chunks in Reranker Input**: **`0`**
- **Unauthorized V1 Chunks in Reranker Input**: **`0`**

### Provider Leakage Proof:
- The secret token `CONFIDENTIAL_BOARD_SECRET_RESTRICTED_DATA_88776655` inside `chunk-v2-denied` was verified to be completely absent from any returned sources or provider context.
- **Provider Leakage Count**: **`0`**

---

## 4. Diagnostics & Fail-Closed Safety

1. **Engine Routing Diagnostics**:
   - `chunk-v1-allowed` carries `authorizationEngine: "v1"`
   - `chunk-v2-allowed` carries `authorizationEngine: "v2"`
   - User-facing labels and citations remain clean without internal reason codes or ACL leaks.

2. **Invalid V2 Policy Safety (Fail-Closed)**:
   - When a document is marked for V2 or has an unparseable/corrupted policy (`"INVALID"`), `resolveAndEvaluate` explicitly denies access (`allowed: false`, `authorizationEngine: "v2"`).
   - It **never** silently falls back to V1.
   - Access widening count: **`0`**.

---

## 5. Database Migration Validation Status

- **Database**: Local PostgreSQL (v17) with pgvector.
- **Migration**: `drizzle/0007_phase_5a_enterprise_authorization.sql` was applied successfully via `npm run db:migrate`.
- **Validation**: Verified with real table queries and live test suite [`src/modules/authorization/application/policy-loader.test.ts`](file:///D:/VAB%20AI/src/modules/authorization/application/policy-loader.test.ts).
- **Scope Note**: This was validated on the local development/test database only; **not** claimed as a production migration.
- `dbMigrationValidated`: **`true`**

---

## 6. Regression Coverage Audit (34 Golden Cases)

### Explanation of Test Count:
- In the initial Phase 5A run, the command manually invoked was `vitest run src/modules/rag/evaluation/rag-evaluation.test.ts`, which contains 23 tests.
- The official script defined in `package.json` (`npm run eval:rag:test`) executes:
  - `src/modules/rag/evaluation/rag-evaluation.test.ts` (23 tests)
  - `evaluation/evaluation.test.ts` (11 tests)
  - **Total**: **34 golden tests**.
- Running `npm run eval:rag:test` confirms all **34 / 34** golden regression cases execute and pass without modification.
- `goldenCasesExecuted`: **`34`**

---

## 7. Confirmation of Scope Boundaries

- ✅ No UI changes made
- ✅ No Phase 5B work begun
- ✅ No KHDN seed structure created
- ✅ No delegation workflows implemented
- ✅ No destructive migrations
- ✅ Frozen Phase 4 evaluation reports untouched
- ✅ AI Core v1 behavior fully preserved for legacy documents

---

## 8. Verdict

Phase 5A runtime integration is **complete, verified, and ready to freeze**.  
Phase 5B (KHDN Pilot) is cleared to proceed.
