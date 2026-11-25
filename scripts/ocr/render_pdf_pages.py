#!/usr/bin/env python3
"""
VAB Intelligence - render PDF pages to JPEG for OCR.

Isolated process boundary used by the Gemini OCR provider (Node.js). Uses pypdfium2 (installed with Docling
in .venv-docling) so no new dependency is needed.

Usage:
    python scripts/ocr/render_pdf_pages.py <input.pdf> <output_dir> [--dpi 150] [--max-pages 300]

Prints one JSON object to stdout: {"pages": [{"page": 1, "path": "..."}], "pageCount": N, "truncated": bool}
"""

import argparse
import json
import sys
from pathlib import Path


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("input")
    parser.add_argument("output_dir")
    parser.add_argument("--dpi", type=int, default=150)
    parser.add_argument("--max-pages", type=int, default=300)
    args = parser.parse_args()

    import pypdfium2 as pdfium

    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    pdf = pdfium.PdfDocument(args.input)
    try:
        page_count = len(pdf)
        limit = min(page_count, max(1, args.max_pages))
        scale = max(72, min(args.dpi, 300)) / 72
        pages = []
        for index in range(limit):
            page = pdf[index]
            try:
                image = page.render(scale=scale).to_pil().convert("RGB")
                target = out_dir / f"page-{index + 1:04d}.jpg"
                image.save(target, "JPEG", quality=85)
                pages.append({"page": index + 1, "path": str(target)})
            finally:
                page.close()
        json.dump(
            {"pages": pages, "pageCount": page_count, "truncated": page_count > limit},
            sys.stdout,
        )
        return 0
    finally:
        pdf.close()


if __name__ == "__main__":
    sys.exit(main())
