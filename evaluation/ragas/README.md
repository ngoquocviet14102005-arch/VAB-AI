# Official Ragas Evaluation Adapter (Phase 4.8A.1)

This directory contains the **isolated, evaluation-only adapter** for the official Python `ragas` library.

---

## 1. Architectural Isolation

- **Production Runtime Isolation**: The production Next.js application (`src/`) does **not** depend on Python or Ragas.
- **Zero-Quota Default**: Default evaluation (`npm run eval:rag`) runs fully offline in Node.js using deterministic VAB metrics and offline proxy heuristics (`offline_proxy_*`). It never calls external APIs.
- **Opt-in Live Judge**: Official Ragas evaluation (`npm run eval:rag:ragas`) is strictly opt-in and requires `EVAL_LIVE_JUDGE=true`.
- **Metric Family Separation**: Official Ragas scores and offline proxy scores belong to different metric families. The comparison utility (`evaluation/compare.ts`) prohibits cross-comparing them.

---

## 2. Environment Setup

To run official Ragas evaluation, install dependencies in a dedicated virtual environment (do **not** install globally):

```bash
# 1. Create a dedicated virtual environment
python -m venv .venv-ragas

# 2. Activate the virtual environment
# Windows (PowerShell):
.venv-ragas\Scripts\Activate.ps1
# Windows (cmd):
.venv-ragas\Scripts\activate.bat
# Linux/macOS:
source .venv-ragas/bin/activate

# 3. Install requirements
pip install -r evaluation/ragas/requirements.txt
```

---

## 3. Usage

### Step 1: Export Latest Evaluation Samples

Run the VAB baseline harness to generate `evaluation/reports/evaluation-samples.json`:

```bash
npm run eval:rag
```

### Step 2: Configure Evaluator LLM Credentials

Official Ragas uses an LLM judge (such as GPT-4o or Gemini). Set your evaluator API key:

```bash
# PowerShell
$env:OPENAI_API_KEY="sk-..."
# or $env:GOOGLE_API_KEY="..."

# Bash
export OPENAI_API_KEY="sk-..."
```

### Step 3: Run Official Ragas

```bash
# PowerShell
$env:EVAL_LIVE_JUDGE="true"; npm run eval:rag:ragas

# Bash
EVAL_LIVE_JUDGE=true npm run eval:rag:ragas
```

Output report will be written to:
`evaluation/reports/official-ragas-v1.json`

---

## 4. Official Ragas Metrics Evaluated

| Metric                | Type           | Description                                                                   |
| :-------------------- | :------------- | :---------------------------------------------------------------------------- |
| **faithfulness**      | Official Ragas | Measures factual consistency of generated answer against retrieved context.   |
| **answer_relevancy**  | Official Ragas | Measures how pertinent the generated answer is to the user query.             |
| **context_precision** | Official Ragas | Measures whether ground-truth relevant chunks are ranked higher in retrieval. |
| **context_recall**    | Official Ragas | Measures whether all reference facts are captured in retrieved context.       |

> [!WARNING]
> Do NOT compare these official Ragas scores directly against `offline_proxy_*` scores from `baseline-v1.json` or `baseline-v1.1.json`. Only compare official Ragas reports against other official Ragas reports.
