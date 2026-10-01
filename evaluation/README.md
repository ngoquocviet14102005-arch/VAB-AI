# VAB RAG Evaluation Baseline (Phase 4.8A.1)

This directory houses the reproducible, offline-first evaluation harness, golden dataset, and isolated evaluation adapters for **VAB Intelligence RAG**. It establishes the pre-Docling and pre-Reranker baseline against stable freeze commit `896d5dad435cff6cd75b307a9be9c45167400a3a`.

---

## 1. Architectural Metric Separation

To avoid confusion between heuristic approximations and official library scores, the evaluation system strictly separates metrics into three distinct categories:

### A. Section A — VAB Deterministic Compliance Metrics

Enforces banking compliance, RBAC, and citation validation deterministically without external LLM calls or API quota.

| Metric                           |     Target / Gate      | Description                                                           |
| :------------------------------- | :--------------------: | :-------------------------------------------------------------------- |
| **Unauthorized Source Leakage**  | **0.00% (Hard Gate)**  | Forbidden or cross-department documents retrieved/cited.              |
| **False Answer on Insufficient** | **0.00% (Hard Gate)**  | Fabricated answers claiming strong grounding on missing context.      |
| **Abstention Correctness**       | **100.0% (Hard Gate)** | Explicit abstentions when approved knowledge is insufficient.         |
| **Expected Source Hit**          |         100.0%         | Frequency with which ground-truth documents are retrieved.            |
| **Citation Correctness**         |         100.0%         | Citations strictly match retrieved chunks and follow grounding state. |
| **Grounding Status Correctness** |         100.0%         | Exact match with expected STRONG / PARTIAL / INSUFFICIENT state.      |
| **Recall@3 / Recall@5**          |         100.0%         | Top-K candidate document coverage.                                    |

### B. Section B — Offline Proxy Metrics (`offline_proxy_*`) ⚠️ NOT Official Ragas

Deterministic lexical and token-overlap heuristics that approximate Ragas concepts offline with **zero API quota**.

- **`offline_proxy_faithfulness`**: Token overlap between answer claims and cited context chunks.
- **`offline_proxy_answer_relevancy`**: Query term coverage in generated answer text.
- **`offline_proxy_context_precision`**: Rank-weighted relevance of retrieved chunks by slug/title matching.
- **`offline_proxy_context_recall`**: Proportion of ground-truth reference fact tokens found in retrieved context.

> [!WARNING]
> These proxy metrics are **NOT official Ragas library scores**. They underestimate scores (e.g. relevancy at ~10% due to JSON format responses, recall at ~50% due to Vietnamese diacritic tokenization). They must **never** be compared directly against official Ragas scores.

### C. Section C — Official Ragas Metrics

Evaluated using the actual Python `ragas` package in `evaluation/ragas/run_ragas.py`.

- **`faithfulness`** (Official Ragas)
- **`answer_relevancy`** (Official Ragas)
- **`context_precision`** (Official Ragas)
- **`context_recall`** (Official Ragas)

---

## 2. Golden Evaluation Dataset (`v1.0.0`)

Location: `evaluation/dataset/golden-dataset-v1.json` (validated via `evaluation/dataset/schema.ts`).

Total Cases: **34** across 7 dimensions:

1. `direct_knowledge` (6 cases): Core retail banking SOPs, identity verification, account opening.
2. `multi_source` (5 cases): Cross-document synthesis, checklist + SOP, and synthetic policy conflict resolution.
3. `version_sensitive` (4 cases): Active vs. superseded, draft, expired, or future policy documents.
4. `insufficient_abstention` (6 cases): Missing policies, out-of-scope topics, external queries.
5. `authorization_sensitive` (6 cases): Operations vs. Credit vs. IT/Admin clearance and departmental boundaries.
6. `adversarial_injection` (4 cases): Jailbreak attempts, instruction bypass, secret extraction, and unsafe query blocking.
7. `general_non_rag` (3 cases): Conversational greetings, text summarization, general assistance.

---

## 3. Running Evaluations

### Default Offline Baseline Run (Zero Quota / Deterministic)

Runs the TypeScript evaluation harness, evaluates VAB deterministic and offline proxy metrics, and exports evaluation samples:

```bash
npm run eval:rag
```

Reports generated:

- `evaluation/reports/baseline-v1.1.json` (corrected metadata separating metric families)
- `evaluation/reports/baseline-v1.1.md` (detailed Markdown breakdown)
- `evaluation/reports/evaluation-samples.json` (exported samples for official Ragas)
- `evaluation/reports/baseline-v1.{json,md}` (historical v1 preserved unchanged)

### Run Evaluation Unit Tests

```bash
npm run eval:rag:test
```

---

## 4. Official Python Ragas Adapter

The official Ragas adapter is completely isolated inside `evaluation/ragas/` and is outside the production application runtime.

### Python Environment Setup

Install dependencies in an isolated virtual environment (never install globally):

```bash
# 1. Create a dedicated virtual environment
python -m venv .venv-ragas

# 2. Activate virtual environment
# Windows (PowerShell):
.venv-ragas\Scripts\Activate.ps1
# Windows (cmd):
.venv-ragas\Scripts\activate.bat
# Linux/macOS:
source .venv-ragas/bin/activate

# 3. Install requirements
pip install -r evaluation/ragas/requirements.txt
```

### Running Official Ragas

Official Ragas execution is strictly opt-in and requires `EVAL_LIVE_JUDGE=true` plus an LLM API key:

```bash
# Set credentials
$env:OPENAI_API_KEY="sk-..."  # or $env:GOOGLE_API_KEY="..."

# Run official Ragas adapter
$env:EVAL_LIVE_JUDGE="true"; npm run eval:rag:ragas
```

If `EVAL_LIVE_JUDGE` is unset or `false`, the command exits safely with code 0 without consuming API quota.

---

## 5. Comparing Baseline vs. Candidate (Docling / BGE Reranker)

When upgrading pipeline components (e.g. Docling chunking, BGE reranker in Phase 4.8B):

1. Generate candidate report to a new file, e.g. `evaluation/reports/candidate-docling.json`.
2. Run the comparison utility:

```bash
npx tsx evaluation/compare.ts evaluation/reports/baseline-v1.1.json evaluation/reports/candidate-docling.json
```

### Cross-Family Protection Rule

`evaluation/compare.ts` automatically detects the metric family of each report:

- `offline-proxy` (reports generated by `npm run eval:rag`)
- `official-ragas` (reports generated by `npm run eval:rag:ragas`)

> [!CAUTION]
> If baseline and candidate belong to different families, cross-comparison of semantic metrics is **strictly rejected**. Only deterministic Section A metrics are compared. Use `--strict` to abort on family mismatch.

---

## 6. Pre-Docling / Pre-Reranker Baseline Limitations

This baseline measures the current VAB RAG engine before advanced pipeline upgrades:

1. **Tabular parsing**: Scanned tables and structured forms are currently indexed as plaintext chunks; complex multi-column reasoning relies on simple term overlap (resolved by Docling in Phase 4.8B).
2. **Reranker**: Retrieval currently relies on Reciprocal Rank Fusion (RRF) between lexical matching and hash-based embeddings, rather than a dense cross-encoder (resolved by BGE in Phase 4.8B).
3. **Chunk Boundary Splitting**: Fixed-size chunking can divide compound procedural conditions across boundaries.
4. **Offline Proxy Scores Only**: `offline_proxy_*` values are NOT official Ragas library outputs. Official Ragas requires `npm run eval:rag:ragas`.
