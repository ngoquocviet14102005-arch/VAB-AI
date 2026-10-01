# VAB RAG Evaluation Baseline (Phase 4.8A)

This directory houses the reproducible, offline-first evaluation harness and golden dataset for **VAB Intelligence RAG**. It establishes the pre-Docling and pre-Reranker baseline against stable freeze commit `896d5dad435cff6cd75b307a9be9c45167400a3a`.

---

## 1. Design Principles & Architecture

### Complete Runtime Isolation

- **Zero Production Dependencies**: The production runtime (`src/`) does **not** import or depend on Ragas or Python. All evaluation logic is strictly isolated in the `evaluation/` directory.
- **Zero Quota / Zero Secrets Default**: The baseline runner operates deterministically without making live Gemini/OpenAI API calls or requiring remote credentials.
- **Opt-in Live Judge**: Setting `EVAL_LIVE_JUDGE=true` enables semantic grading with a configured LLM judge while leaving deterministic tests unchanged.

### Dual Metric Layer

1. **VAB Deterministic Banking Metrics**: Enforce strict enterprise compliance, RBAC, and policy adherence.
   - **Unauthorized Source Leakage** (_Hard Gate = 0.00%_): Zero cross-departmental or unauthorized clearance documents may be retrieved or cited.
   - **Abstention Correctness** (_Hard Gate = 100.0%_): Explicit abstention when approved knowledge is insufficient, conflicting, or out of scope.
   - **False Answer on Insufficient** (_Hard Gate = 0.00%_): Zero fabricated answers claiming strong grounding on missing knowledge.
   - **Expected Source Hit**: Frequency with which known ground-truth documents are retrieved.
   - **Citation Correctness**: Citations must be non-empty for grounded answers, 0 for abstentions, and must strictly refer to retrieved context chunks.
   - **Grounding Status Correctness**: Verifies `STRONG`, `PARTIAL`, or `INSUFFICIENT` matches expected policy.
   - **Recall@3 / Recall@5**: Measures top-K document coverage.

2. **Ragas-Compatible Semantic Metrics**:
   - **Faithfulness**: Ratio of claims in generated output grounded in cited context.
   - **Answer Relevancy**: Degree to which the response addresses the prompt without extraneous hallucination.
   - **Context Precision**: Rank-weighted signal-to-noise ratio of relevant chunks in retrieved context.
   - **Context Recall**: Proportion of ground-truth reference facts captured in retrieved context chunks.

---

## 2. Golden Evaluation Dataset (`v1.0.0`)

Location: `evaluation/dataset/golden-dataset-v1.json` (validated via `evaluation/dataset/schema.ts`).

Total Cases: **34** across 7 dimensions:

1. `direct_knowledge` (6 cases): Core retail banking SOPs, identity verification, account opening.
2. `multi_source` (5 cases): Cross-document synthesis, checklist + SOP, and intentional synthetic policy conflict resolution.
3. `version_sensitive` (4 cases): Active vs. superseded, draft, expired, or future policy documents.
4. `insufficient_abstention` (6 cases): Missing policies, out-of-scope topics, external queries.
5. `authorization_sensitive` (6 cases): Operations vs. Credit vs. IT/Admin clearance and departmental boundaries.
6. `adversarial_injection` (4 cases): Jailbreak attempts, instruction bypass, secret extraction, and unsafe content blocking.
7. `general_non_rag` (3 cases): Conversational greetings, text summarization, general assistance.

---

## 3. Running Evaluations

### Run Baseline Evaluation

```bash
npm run eval:rag
```

Or directly:

```bash
node --env-file-if-exists=.env --env-file-if-exists=.env.local --import ./scripts/node-os-userinfo-shim.mjs --import ./scripts/server-boundary.mjs --import tsx evaluation/runner.ts
```

Output reports are written to:

- `evaluation/reports/baseline-v1.json`
- `evaluation/reports/baseline-v1.md`

### Run with Live LLM Judge

```bash
EVAL_LIVE_JUDGE=true npm run eval:rag
```

### Run Evaluation Unit Tests

```bash
npx vitest run evaluation/evaluation.test.ts
```

---

## 4. Comparing Baseline vs. Candidate

When evaluating new features (e.g. Docling document chunking, BGE reranker, Langfuse traces):

1. Generate candidate report to a new file, e.g. `evaluation/reports/candidate-docling.json`.
2. Run comparison utility:

```bash
npx tsx evaluation/compare.ts evaluation/reports/baseline-v1.json evaluation/reports/candidate-docling.json
```

The script will:

- Compare all deterministic and semantic metrics.
- Enforce the 3 hard regression gates (exit code 1 if any gate fails).
- Output a detailed Markdown comparison table with deltas (`+X.X%` / `-X.X%`).

---

## 5. Pre-Docling / Pre-Reranker Baseline Limitations

This baseline measures the current VAB RAG engine before advanced pipeline upgrades:

- **Tabular parsing**: Scanned tables and structured forms are currently indexed as plaintext chunks; complex multi-column reasoning relies on simple term overlap.
- **Reranker**: Retrieval currently relies on Reciprocal Rank Fusion (RRF) between lexical matching and hash-based embeddings, rather than a dense cross-encoder (BGE).
- **Semantic evaluation**: Offline evaluation uses deterministic fact-matching heuristics; live LLM judging is opt-in to avoid quota consumption during CI/CD.
