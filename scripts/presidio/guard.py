#!/usr/bin/env python3
"""
VAB Intelligence — Presidio PII Guard CLI
Phase 4.8D

Provides an isolated process boundary between VAB Intelligence (Node.js)
and Microsoft Presidio (Python) for detecting and masking sensitive PII.

Input (stdin): JSON with keys:
  text: str (or texts: list[str])
  entities: list[str] (optional target entities filter)
  scoreThreshold: float (optional, default 0.6)

Output (stdout): JSON with keys:
  guardEngine: "presidio"
  analyzerVersion: str
  anonymizerVersion: str
  fallbackUsed: bool
  maskedText: str
  detectedEntities: list of {entityType, start, end, score}
  processingLatencyMs: float

Usage:
  python scripts/presidio/guard.py --check
  echo '{"text": "..."}' | python scripts/presidio/guard.py
"""

import argparse
import gc
import importlib.metadata
import json
import os
import sys
import time

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("MKL_NUM_THREADS", "1")
os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("BLIS_NUM_THREADS", "1")

if hasattr(sys.stdin, "reconfigure"):
    sys.stdin.reconfigure(encoding="utf-8")
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")


def get_version(package_name: str) -> str:
    try:
        return importlib.metadata.version(package_name)
    except Exception:
        return "unknown"


def check_availability() -> dict:
    try:
        from presidio_analyzer import AnalyzerEngine
        from presidio_anonymizer import AnonymizerEngine
        from recognizers import build_analyzer_engine, SUPPORTED_ENTITIES

        analyzer_ver = get_version("presidio-analyzer")
        anonymizer_ver = get_version("presidio-anonymizer")

        # Quick initialization check
        analyzer = build_analyzer_engine()
        anonymizer = AnonymizerEngine()

        return {
            "available": True,
            "analyzerVersion": analyzer_ver,
            "anonymizerVersion": anonymizer_ver,
            "engine": "presidio",
            "supportedEntities": SUPPORTED_ENTITIES,
        }
    except Exception as err:
        return {
            "available": False,
            "reason": type(err).__name__,
            "instructions": (
                "Presidio environment error.\n"
                "Verify isolated venv installation:\n"
                "    python -m venv .venv-presidio\n"
                "    .venv-presidio\\Scripts\\activate\n"
                "    pip install -r scripts/presidio/requirements.txt"
            ),
        }


def mask_single_text(text: str, analyzer, anonymizer, operators, target_entities, score_threshold):
    if not text:
        return "", []

    results = analyzer.analyze(
        text=text,
        entities=target_entities,
        language="en",
        score_threshold=score_threshold,
    )

    anonymized = anonymizer.anonymize(
        text=text,
        analyzer_results=results,
        operators=operators,
    )

    # NEVER return raw values - only entityType, start, end, score
    detected_entities = [
        {
            "entityType": r.entity_type,
            "start": r.start,
            "end": r.end,
            "score": round(float(r.score), 3),
        }
        for r in results
    ]

    return anonymized.text, detected_entities


def run_guard(data: dict) -> dict:
    start_time = time.monotonic()

    from presidio_anonymizer import AnonymizerEngine
    from recognizers import (
        build_analyzer_engine,
        get_operator_configs,
        SUPPORTED_ENTITIES,
    )

    analyzer = build_analyzer_engine()
    anonymizer = AnonymizerEngine()
    operators = get_operator_configs()

    user_entities = data.get("entities")
    target_entities = user_entities if user_entities else SUPPORTED_ENTITIES
    score_threshold = float(data.get("scoreThreshold", 0.6))

    analyzer_ver = get_version("presidio-analyzer")
    anonymizer_ver = get_version("presidio-anonymizer")

    if "texts" in data and isinstance(data["texts"], list):
        # Batch mode
        batch_results = []
        for idx, t in enumerate(data["texts"]):
            masked, detected = mask_single_text(
                t, analyzer, anonymizer, operators, target_entities, score_threshold
            )
            batch_results.append({
                "maskedText": masked,
                "detectedEntities": detected,
            })
            if (idx + 1) % 4 == 0:
                gc.collect()
        latency_ms = (time.monotonic() - start_time) * 1000.0
        return {
            "guardEngine": "presidio",
            "analyzerVersion": analyzer_ver,
            "anonymizerVersion": anonymizer_ver,
            "fallbackUsed": False,
            "results": batch_results,
            "processingLatencyMs": round(latency_ms, 2),
        }

    # Single text mode
    text = data.get("text", "")
    masked_text, detected_entities = mask_single_text(
        text, analyzer, anonymizer, operators, target_entities, score_threshold
    )

    latency_ms = (time.monotonic() - start_time) * 1000.0

    return {
        "guardEngine": "presidio",
        "analyzerVersion": analyzer_ver,
        "anonymizerVersion": anonymizer_ver,
        "fallbackUsed": False,
        "maskedText": masked_text,
        "detectedEntities": detected_entities,
        "processingLatencyMs": round(latency_ms, 2),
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
        print(json.dumps({"error": "No input provided", "errorType": "EmptyInputError"}))
        sys.exit(1)

    try:
        data = json.loads(raw)
        result = run_guard(data)
        print(json.dumps(result))
    except Exception as exc:
        exc_type = type(exc).__name__
        is_mem = (
            exc_type in ("MemoryError", "OutOfMemoryError", "ArrayMemoryError")
            or "malloc" in exc_type.lower()
            or "memory" in exc_type.lower()
        )
        # Safe structured schema: NEVER echo str(exc), traceback, or raw input
        print(
            json.dumps({
                "error": "Guard execution failed",
                "errorType": exc_type,
                "isMemoryError": is_mem,
            })
        )
        sys.exit(1)


if __name__ == "__main__":
    main()
