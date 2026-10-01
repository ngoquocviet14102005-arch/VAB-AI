# VAB Intelligence — BGE Reranker (Phase 4.8C)

## Architecture

The BGE reranker runs as an **isolated Python subprocess**, similar to the Docling adapter
(Phase 4.8B). The Node.js RAG pipeline communicates via stdin/stdout JSON. This keeps all
ML/CUDA dependencies out of the Next.js production runtime.

## Authorization-Before-Reranking

The BGE adapter **only ever receives authorized chunks**. The pipeline order is:

```
query
  → SQL retrieval with RBAC WHERE clause (scopedChunks in retrieval.ts)
  → DeterministicReranker / RRF fusion (TypeScript, no model call)
  → authorized Source[] returned to RAG orchestrator
  → BGERerankerAdapter.rerank(query, authorizedSources)   ← ONLY authorized chunks here
  → top-K grounded contexts
  → answer / citations
```

Unauthorized chunks are filtered by the SQL `WHERE` clause before they ever reach TypeScript
code. The BGE Python subprocess cannot receive unauthorized chunks.

## Feature Flag

```bash
RERANKER=bge   # Enable BGE reranking
RERANKER=legacy  # Default: preserve current DeterministicReranker order
```

Set in `.env.local`. Default is `legacy`.

## Setup

```bash
python -m venv .venv-reranker
.venv-reranker\Scripts\activate    # Windows
pip install -r scripts/reranker/requirements.txt
python scripts/reranker/rerank.py --check
```

## Model Provisioning

The model (`BAAI/bge-reranker-v2-m3`, ~560MB) is downloaded from Hugging Face Hub on first
inference. It is cached at `~/.cache/huggingface/hub/` and not re-downloaded on subsequent runs.

Internet access is required for the first download. To pre-provision:

```bash
python scripts/reranker/rerank.py --check
```

This loads the model and warms the cache without processing any documents.

## Deployment Limitations

> **IMPORTANT**: The BGE model (~560MB) cannot run on Vercel Serverless or standard Edge runtimes
> due to memory and execution time constraints. For production deployment, a **dedicated containerized
> inference worker** (e.g., Docker container with Python + FlagEmbedding) is required, with the
> Node.js RAG pipeline calling it via HTTP or a message queue.
>
> The current implementation uses a subprocess invocation suitable for local evaluation and
> self-hosted deployments only. For cloud production, a separate inference service is required.

## CPU/GPU Considerations

- **CPU**: `use_fp16=False` — slower (~2–10s per batch), suitable for local evaluation
- **GPU (CUDA)**: `use_fp16=True` — faster (<200ms per batch), requires CUDA-capable device
- For production, GPU inference is strongly recommended for interactive latency

## Fallback Behavior

If the BGE runtime or model is unavailable:

1. The adapter catches the error
2. Falls back to the existing `DeterministicReranker` ordering
3. Records `fallbackUsed: true` and `fallbackReason` in metadata
4. Chat continues uninterrupted — no error is exposed to the user

## Rollback

To instantly disable BGE and restore legacy ranking:

```bash
# In .env.local:
RERANKER=legacy  # or remove RERANKER entirely
```

No code changes required. Default is legacy.
