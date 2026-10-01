#!/usr/bin/env python3
"""
VAB Intelligence — Isolated Official Ragas Evaluation Adapter
Phase 4.8A.1

This adapter executes the official `ragas` Python library against exported VAB evaluation samples.
It is isolated in evaluation/ and is NEVER part of the production application runtime.

Official Ragas Metrics Evaluated:
- faithfulness
- answer_relevancy
- context_precision
- context_recall

SAFETY & QUOTA INVARIANTS:
1. Requires opt-in: EVAL_LIVE_JUDGE=true. If false or unset, exits safely with code 0 (zero quota).
2. If ragas is not installed: exits safely with setup instructions (no automatic pip install).
3. If judge credentials are not provided: exits safely without fabricating scores.
4. Never prints secret API keys or .env contents.
"""

import json
import os
import sys
from pathlib import Path


def load_env_file_safely(filepath: Path) -> None:
    """Loads key=value pairs into os.environ if not already set, without printing values."""
    if not filepath.is_file():
        return
    try:
        with open(filepath, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, val = line.split("=", 1)
                key = key.strip()
                val = val.strip().strip('"').strip("'")
                if key and key not in os.environ:
                    os.environ[key] = val
    except Exception:
        pass


def check_live_judge_enabled() -> bool:
    """Checks if EVAL_LIVE_JUDGE is explicitly set to true."""
    val = os.getenv("EVAL_LIVE_JUDGE", "false").strip().lower()
    return val in ("true", "1", "yes")


def check_judge_credentials() -> tuple[bool, str]:
    """Verifies that an LLM provider key is available in the environment."""
    if os.getenv("OPENAI_API_KEY"):
        return True, "openai"
    if os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY"):
        return True, "google"
    return False, ""


def main() -> int:
    print("=" * 60)
    print("VAB Intelligence — Official Ragas Evaluation Adapter (Phase 4.8A.1)")
    print("=" * 60)

    # Load local env files if present (no secrets printed)
    root_dir = Path(__file__).resolve().parent.parent.parent
    load_env_file_safely(root_dir / ".env")
    load_env_file_safely(root_dir / ".env.local")

    # Gate 1: Check opt-in flag
    if not check_live_judge_enabled():
        print("\n[VAB-RAGAS] Live evaluation is DISABLED by default (EVAL_LIVE_JUDGE is not 'true').")
        print("[VAB-RAGAS] Official Ragas evaluation requires an opt-in live LLM judge.")
        print("[VAB-RAGAS] Zero API quota was consumed.")
        print("\nTo run official Ragas evaluation with an LLM judge:")
        print("  $env:EVAL_LIVE_JUDGE=\"true\"; npm run eval:rag:ragas    # PowerShell")
        print("  EVAL_LIVE_JUDGE=true npm run eval:rag:ragas            # Bash")
        print("\nExiting safely with code 0.")
        return 0

    print("[VAB-RAGAS] EVAL_LIVE_JUDGE=true detected. Checking Ragas installation...")

    # Gate 2: Check ragas import (do NOT auto-install)
    try:
        import ragas  # type: ignore
        from datasets import Dataset  # type: ignore
        from ragas import evaluate  # type: ignore
        from ragas.metrics import (  # type: ignore
            faithfulness,
            answer_relevancy,
            context_precision,
            context_recall,
        )
    except ImportError as err:
        print(f"\n[VAB-RAGAS] Error: Official 'ragas' package is not installed ({err}).")
        print("[VAB-RAGAS] Automatic global installation is disabled to protect the environment.")
        print("\nPlease install Ragas in a dedicated virtual environment:")
        print("    python -m venv .venv-ragas")
        print("    .venv-ragas\\Scripts\\activate            # on Windows")
        print("    pip install -r evaluation/ragas/requirements.txt")
        print("\nExiting safely with code 0.")
        return 0

    print(f"[VAB-RAGAS] Found official Ragas version: {getattr(ragas, '__version__', 'unknown')}")

    # Gate 3: Check judge credentials (do NOT fabricate scores)
    has_creds, provider = check_judge_credentials()
    if not has_creds:
        print("\n[VAB-RAGAS] Error: Missing LLM judge credentials.")
        print("[VAB-RAGAS] Official Ragas requires an evaluator LLM API key.")
        print("[VAB-RAGAS] Please configure OPENAI_API_KEY or GOOGLE_API_KEY in your environment or .env.local.")
        print("[VAB-RAGAS] Exiting safely without fabricating scores.")
        return 0

    print(f"[VAB-RAGAS] Found judge credentials for provider: {provider}")

    # Locate exported samples
    samples_path = root_dir / "evaluation" / "reports" / "evaluation-samples.json"
    if not samples_path.is_file():
        print(f"\n[VAB-RAGAS] Samples file not found at: {samples_path}")
        print("[VAB-RAGAS] Running baseline harness first to export samples...")
        print("[VAB-RAGAS] Please run 'npm run eval:rag' to generate evaluation-samples.json.")
        return 1

    with open(samples_path, "r", encoding="utf-8") as f:
        samples = json.load(f)

    # Filter to internal knowledge samples with context
    eval_samples = [
        s for s in samples
        if s.get("expected_mode") == "INTERNAL_KNOWLEDGE" and s.get("contexts")
    ]

    if not eval_samples:
        print("[VAB-RAGAS] No grounded samples available for evaluation.")
        return 0

    print(f"[VAB-RAGAS] Preparing {len(eval_samples)} grounded samples for official Ragas evaluation...")

    ragas_dataset_dict = {
        "question": [s["question"] for s in eval_samples],
        "answer": [s["answer"] for s in eval_samples],
        "contexts": [s["contexts"] for s in eval_samples],
        "ground_truth": [s.get("ground_truth", "") for s in eval_samples],
    }

    dataset = Dataset.from_dict(ragas_dataset_dict)

    print("[VAB-RAGAS] Executing official Ragas evaluate()...")
    results = evaluate(
        dataset=dataset,
        metrics=[
            faithfulness,
            answer_relevancy,
            context_precision,
            context_recall,
        ],
    )

    print("\n[VAB-RAGAS] Official Ragas Evaluation Complete!")
    print(results)

    output_path = root_dir / "evaluation" / "reports" / "official-ragas-v1.json"
    report_data = {
        "label": "VAB RAG Official Ragas Report v1",
        "metricFamily": "official-ragas",
        "ragasVersion": getattr(ragas, "__version__", "unknown"),
        "sampleCount": len(eval_samples),
        "officialRagas": {
            "status": "RUN",
            "faithfulness": float(results.get("faithfulness", 0.0)),
            "answer_relevancy": float(results.get("answer_relevancy", 0.0)),
            "context_precision": float(results.get("context_precision", 0.0)),
            "context_recall": float(results.get("context_recall", 0.0)),
        },
    }

    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(report_data, f, indent=2)

    print(f"[VAB-RAGAS] Results written to: {output_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
