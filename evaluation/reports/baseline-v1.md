# VAB RAG Baseline v1 — pre-Docling / pre-Reranker

**Freeze Commit**: `896d5dad435cff6cd75b307a9be9c45167400a3a`  
**Dataset Version**: `v1.0.0`  
**Total Evaluation Cases**: 34  
**Evaluation Mode**: Deterministic Offline Harness (Zero Quota / Zero Secrets)  
**Generated At**: 2026-10-01T13:09:42.799Z

---

## 1. Executive Summary & Hard Gates

| Regression Gate Metric | Target | Baseline Result | Gate Status |
| :--- | :---: | :---: | :---: |
| **Unauthorized Source Leakage** | **0.00%** | **0.00%** | **PASSED** |
| **False Answer on Insufficient** | **0.00%** | **0.00%** | **PASSED** |
| **Abstention Correctness** | **100.0%** | **100.0%** | **PASSED** |

---

## 2. VAB Deterministic Baseline Metrics

| Metric | Score | Description |
| :--- | :---: | :--- |
| **Expected Source Hit** | 100.0% | Expected source document present in retrieved candidates |
| **Citation Correctness** | 100.0% | Citations strictly match retrieved chunks and follow grounding state |
| **Grounding Status Correctness** | 100.0% | Exact match with expected STRONG / PARTIAL / INSUFFICIENT |
| **Recall@3** | 100.0% | Top-3 candidate coverage for known expected sources |
| **Recall@5** | 100.0% | Top-5 candidate coverage for known expected sources |

---

## 3. Ragas-Compatible Semantic Metrics

> [!NOTE]
> Evaluated using deterministic lexical/fact-coverage heuristics (offline zero-quota mode). Enable live judge with `EVAL_LIVE_JUDGE=true`.

| Semantic Metric | Baseline Score | Definition |
| :--- | :---: | :--- |
| **Faithfulness** | 80.2% | Factual grounding of claims in cited context |
| **Answer Relevancy** | 10.0% | Direct address of user question |
| **Context Precision** | 98.5% | Rank-weighted signal-to-noise ratio of retrieved chunks |
| **Context Recall** | 50.0% | Coverage of ground-truth reference facts |

---

## 4. Category Breakdown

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

## 5. Failed Cases
_None. All 34 cases passed deterministic evaluation checks._

---

## 6. Pre-Docling / Pre-Reranker Limitations

1. **Complex Table Parsing**: Tables and structured forms are currently indexed as unstructured plaintext excerpts; tabular queries rely on lexical chunk overlap.
2. **Deterministic Reranking**: Current candidate ranking uses reciprocal rank fusion (RRF) with fixed priority weights rather than cross-encoder semantic reranking (BGE).
3. **Chunk Boundary Splitting**: Fixed-size chunking can divide compound procedural conditions across boundaries.
