#!/usr/bin/env python3
"""
VAB Intelligence — Isolated BGE Reranker CLI
Phase 4.8C

Provides an isolated process boundary between VAB Intelligence (Node.js)
and the BAAI/bge-reranker-v2-m3 model via the FlagEmbedding library.

Input (stdin): JSON with keys:
  query: str
  candidates: list of {id: str, content: str, originalRank: int, originalScore: float}
  topK: int (optional, default all)

Output (stdout): JSON with keys:
  rerankerEngine: str
  modelName: str  
  libraryVersion: str
  fallbackUsed: bool
  results: list of {id, originalRank, originalScore, rerankerScore, finalRank}
  latencyMs: float
  candidateCount: int
  finalTopK: int

Usage:
  python scripts/reranker/rerank.py --check
  echo '{...}' | python scripts/reranker/rerank.py
"""

import argparse
import json
import sys
import time

if hasattr(sys.stdin, "reconfigure"):
    sys.stdin.reconfigure(encoding="utf-8")
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

def get_flag_embedding_version() -> str:
    try:
        import importlib.metadata
        return importlib.metadata.version("FlagEmbedding")
    except Exception:
        try:
            import FlagEmbedding
            return getattr(FlagEmbedding, "__version__", "unknown")
        except Exception:
            return "unknown"

def check_availability() -> dict:
    try:
        from FlagEmbedding import FlagReranker
        import FlagEmbedding
        return {
            "available": True,
            "version": get_flag_embedding_version(),
            "provider": "FlagEmbedding-official",
            "model": "BAAI/bge-reranker-v2-m3"
        }
    except ImportError as err:
        return {
            "available": False,
            "reason": str(err),
            "instructions": (
                "FlagEmbedding is not installed.\n"
                "Install inside an isolated venv:\n"
                "    python -m venv .venv-reranker\n"
                "    .venv-reranker\\Scripts\\activate  (Windows)\n"
                "    pip install -r scripts/reranker/requirements.txt"
            )
        }

def run_reranking(data: dict) -> dict:
    start = time.monotonic()
    query = data.get("query", "")
    candidates = data.get("candidates", [])
    top_k = data.get("topK", len(candidates))
    
    if not query or not candidates:
        return {
            "rerankerEngine": "bge-reranker-v2-m3",
            "modelName": "BAAI/bge-reranker-v2-m3",
            "fallbackUsed": False,
            "results": [],
            "latencyMs": 0.0,
            "candidateCount": 0,
            "finalTopK": 0
        }
    
    from FlagEmbedding import FlagReranker
    import FlagEmbedding
    
    # Load model - single batch call for all query-document pairs
    reranker = FlagReranker('BAAI/bge-reranker-v2-m3', use_fp16=False)
    
    pairs = [[query, c["content"]] for c in candidates]
    scores = reranker.compute_score(pairs, normalize=True)
    
    # Normalize: compute_score may return a single float or list
    if isinstance(scores, float):
        scores = [scores]
    
    # Pair with metadata and sort descending by reranker score
    ranked = sorted(
        zip(candidates, scores),
        key=lambda x: x[1],
        reverse=True
    )
    
    results = []
    for final_rank, (candidate, score) in enumerate(ranked[:top_k], start=1):
        results.append({
            "id": candidate["id"],
            "originalRank": candidate["originalRank"],
            "originalScore": candidate["originalScore"],
            "rerankerScore": float(score),
            "finalRank": final_rank
        })
    
    latency_ms = (time.monotonic() - start) * 1000.0
    library_version = get_flag_embedding_version()
    
    return {
        "rerankerEngine": "bge-reranker-v2-m3",
        "modelName": "BAAI/bge-reranker-v2-m3",
        "libraryVersion": library_version,
        "fallbackUsed": False,
        "results": results,
        "latencyMs": round(latency_ms, 2),
        "candidateCount": len(candidates),
        "finalTopK": min(top_k, len(candidates))
    }

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    
    if args.check:
        result = check_availability()
        print(json.dumps(result))
        sys.exit(0 if result.get("available") else 1)
    
    raw = sys.stdin.read()
    if not raw.strip():
        print(json.dumps({"error": "No input provided"}))
        sys.exit(1)
    
    data = json.loads(raw)
    result = run_reranking(data)
    print(json.dumps(result))

if __name__ == "__main__":
    main()
