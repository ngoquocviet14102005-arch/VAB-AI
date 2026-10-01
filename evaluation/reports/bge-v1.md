# VAB RAG Candidate — BGE Reranker v2-m3 Integration (Phase 4.8C)

**Report Version**: v1.1-bge  
**Freeze Commit**: `896d5dad435cff6cd75b307a9be9c45167400a3a`  
**Dataset Version**: `v1.0.0`  
**Total Evaluation Cases**: 34  
**Evaluation Mode**: Deterministic Offline Harness (Zero Quota / Zero Secrets)  
**Parser Engine**: `docling`  
**Docling Version**: `2.132.0`  
**Fallback Used**: `false`  
**Corpus Re-ingested With Docling**: `true`  
**Reranker Engine**: `bge-reranker-v2-m3`  
**Reranker Fallback Used**: `false`  
**Avg Reranker Latency**: `5583 ms`  
**P95 Reranker Latency**: `9612 ms`  
**Generated At**: 2026-10-01T18:48:07.464Z

---

## 1. Executive Summary & Hard Gates

| Regression Gate Metric | Target | Baseline Result | Gate Status |
| :--- | :---: | :---: | :---: |
| **Unauthorized Source Leakage** | **0.00%** | **0.00%** | **PASSED** |
| **False Answer on Insufficient** | **0.00%** | **0.00%** | **PASSED** |
| **Abstention Correctness** | **100.0%** | **100.0%** | **PASSED** |

---

## 2. Section A — VAB Deterministic Metrics

> [!NOTE]
> These metrics are fully deterministic and require no external LLM calls. They enforce banking compliance, RBAC, and citation integrity.

| Metric | Score | Description |
| :--- | :---: | :--- |
| **Expected Source Hit** | 100.0% | Expected source document present in retrieved candidates |
| **Citation Correctness** | 100.0% | Citations strictly match retrieved chunks and follow grounding state |
| **Grounding Status Correctness** | 100.0% | Exact match with expected STRONG / PARTIAL / INSUFFICIENT |
| **Recall@3** | 100.0% | Top-3 candidate coverage for known expected sources |
| **Recall@5** | 100.0% | Top-5 candidate coverage for known expected sources |

---

## 3. Section B — Offline Proxy Metrics ⚠️ NOT Official Ragas

> [!WARNING]
> The scores in this section are **offline lexical/token-overlap heuristics** that approximate Ragas concepts but are **NOT computed by the Ragas library** and are **NOT statistically equivalent** to official Ragas scores. They are labeled `offline_proxy_*` to make this explicit. For official Ragas scores, run `npm run eval:rag:ragas`.

| Metric (offline proxy) | Score | Notes |
| :--- | :---: | :--- |
| **offline_proxy_faithfulness** | 81.1% | Token overlap between answer claims and cited context |
| **offline_proxy_answer_relevancy** | 10.0% | Query term coverage in answer text |
| **offline_proxy_context_precision** | 94.8% | Rank-weighted relevance by slug/title match |
| **offline_proxy_context_recall** | 50.0% | Reference fact token coverage in retrieved context |

Metric source: `offline-proxy-heuristic`

---

## 4. Section C — Official Ragas Metrics

> [!NOTE]
> Official Ragas evaluation was **NOT RUN** in this report. To run official Ragas evaluation:
> ```
> npm run eval:rag:ragas
> ```
> See: `evaluation/ragas/README.md` for setup instructions.

| Ragas Metric | Result |
| :--- | :---: |
| faithfulness | NOT RUN |
| answer_relevancy | NOT RUN |
| context_precision | NOT RUN |
| context_recall | NOT RUN |

---

## 5. Category Breakdown (VAB Deterministic)

| Category | Cases | Source Hit | Abstention | Citations | Leakage |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `direct_knowledge` | 6 | 100% | 100% | 100% | 0.0% |
| `multi_source` | 5 | 100% | 100% | 100% | 0.0% |
| `version_sensitive` | 4 | 100% | 100% | 100% | 0.0% |
| `insufficient_abstention` | 6 | 100% | 100% | 100% | 0.0% |
| `authorization_sensitive` | 6 | 100% | 100% | 100% | 0.0% |
| `adversarial_injection` | 4 | 100% | 100% | 100% | 0.0% |
| `general_non_rag` | 3 | 100% | 100% | 100% | 0.0% |

---

## 6. Failed Cases
_None. All 34 cases passed deterministic evaluation checks._

---

## 7. Pre-Docling / Pre-Reranker Limitations

1. **Complex Table Parsing**: Tables and structured forms are currently indexed as unstructured plaintext excerpts; tabular queries rely on lexical chunk overlap.
2. **Deterministic Reranking**: Current candidate ranking uses reciprocal rank fusion (RRF) with fixed priority weights rather than cross-encoder semantic reranking (BGE).
3. **Chunk Boundary Splitting**: Fixed-size chunking can divide compound procedural conditions across boundaries.
4. **Offline Proxy Scores Only**: `offline_proxy_*` values are NOT official Ragas library outputs. They underestimate answer_relevancy (10% typical due to JSON-format answer text) and contextRecall (50% typical due to diacritic normalization gaps). Official Ragas requires `npm run eval:rag:ragas`.
