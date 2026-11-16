#!/usr/bin/env python3
"""
VAB Intelligence — Isolated Docling Document Parser CLI
Phase 4.8B

This script provides an isolated process boundary between VAB Intelligence (Node.js)
and the Python `docling` library. It extracts structured text blocks (headings, paragraphs,
tables, page numbers, and provenance) from documents (PDF, DOCX).

Usage:
    python scripts/docling/parse_document.py --check
    python scripts/docling/parse_document.py <input_path> [--output <output_path>]
"""

import argparse
import json
import os
import sys
from pathlib import Path


def check_availability() -> dict:
    """Checks whether the official docling package is installed and importable."""
    try:
        import docling
        from docling.document_converter import DocumentConverter
        return {
            "available": True,
            "version": getattr(docling, "__version__", "unknown"),
            "provider": "docling-official"
        }
    except ImportError as err:
        return {
            "available": False,
            "reason": str(err),
            "instructions": (
                "Docling is not installed in the current Python environment.\n"
                "Install inside an isolated venv:\n"
                "    python -m venv .venv-docling\n"
                "    .venv-docling\\Scripts\\activate  (Windows)\n"
                "    pip install -r scripts/docling/requirements.txt"
            )
        }


def parse_with_docling(input_path: Path) -> dict:
    """Parses a document using Docling and extracts structured blocks with provenance."""
    from docling.document_converter import DocumentConverter
    import docling

    converter = DocumentConverter()
    conv_result = converter.convert(str(input_path))
    doc = conv_result.document

    plain_markdown = doc.export_to_markdown()

    blocks = []
    current_heading = None
    current_section = None
    order = 0

    # If the docling document has structured items or tables:
    # We iterate over the body elements to extract tables and text blocks
    # Docling provides export_to_dict() and rich element iteration
    doc_dict = {}
    try:
        doc_dict = doc.export_to_dict()
    except Exception:
        pass

    # Extract elements from docling document
    # In docling 2.x, doc contains texts, tables, and pages
    if hasattr(doc, "tables") and doc.tables:
        for idx, table in enumerate(doc.tables):
            table_md = ""
            if hasattr(table, "export_to_markdown"):
                table_md = table.export_to_markdown()
            elif hasattr(table, "text"):
                table_md = table.text
            
            page_no = 1
            if hasattr(table, "page_no") and table.page_no is not None:
                page_no = table.page_no
            elif hasattr(table, "prov") and table.prov:
                # Provenance in docling item
                try:
                    page_no = table.prov[0].page_no
                except Exception:
                    page_no = 1

            blocks.append({
                "kind": "table",
                "text": table_md.strip(),
                "order": order,
                "page": page_no,
                "heading": current_heading or f"Table {idx + 1}",
                "section": current_section,
                "metadata": {
                    "tableIndex": idx,
                    "doclingItem": True
                }
            })
            order += 1

    # Extract text items
    if hasattr(doc, "texts") and doc.texts:
        import re
        for text_item in doc.texts:
            t = getattr(text_item, "text", "").strip()
            if not t:
                continue
            
            label = str(getattr(text_item, "label", "paragraph")).lower()
            
            # Intelligent heading detection based on docling label, numbered sections, or uppercase title
            is_heading = (
                any(h in label for h in ("heading", "title", "header"))
                or bool(re.match(r"^(QUY ĐỊNH|BIỂU PHÍ|HẠN MỨC|\d+(\.\d+)*\s+[A-ZÀ-Ỹa-zà-ỹ])", t, re.IGNORECASE))
                or (label == "list_item" and (t.isupper() or (len(t) < 80 and not t.endswith("."))))
            )
            
            # Intelligent table detection (text items containing pipe separators | )
            is_table = "table" in label or ("|" in t and ("---" in t or t.count("|") >= 2))
            
            if is_heading:
                current_heading = t
                current_section = t
            
            page_no = 1
            if hasattr(text_item, "page_no") and text_item.page_no is not None:
                page_no = text_item.page_no
            elif hasattr(text_item, "prov") and text_item.prov:
                try:
                    page_no = text_item.prov[0].page_no
                except Exception:
                    page_no = 1

            # Format pipe-delimited text blocks as valid Markdown tables
            if is_table and "---" not in t:
                lines = [line.strip() for line in t.split("\n") if line.strip()]
                if lines:
                    header = [c.strip() for c in lines[0].split("|")]
                    divider = ["---"] * len(header)
                    table_rows = [
                        "| " + " | ".join(header) + " |",
                        "| " + " | ".join(divider) + " |"
                    ]
                    for r in lines[1:]:
                        cols = [c.strip() for c in r.split("|")]
                        if len(cols) < len(header):
                            cols.extend([""] * (len(header) - len(cols)))
                        table_rows.append("| " + " | ".join(cols[:len(header)]) + " |")
                    t = "\n".join(table_rows)

            kind = "table" if is_table else ("heading" if is_heading else "paragraph")

            blocks.append({
                "kind": kind,
                "text": t,
                "order": order,
                "page": page_no,
                "heading": current_heading,
                "section": current_section,
                "metadata": {
                    "label": label
                }
            })
            order += 1

    # Fallback to paragraph parsing from export_to_markdown if items were empty
    if not blocks:
        lines = plain_markdown.split("\n\n")
        for part in lines:
            val = part.strip()
            if not val:
                continue
            is_h = val.startswith("#") or (len(val) < 100 and not val.endswith("."))
            if is_h:
                current_heading = val.lstrip("#").strip()
            is_tbl = "|" in val and "---" in val
            blocks.append({
                "kind": "table" if is_tbl else ("heading" if is_h else "paragraph"),
                "text": val,
                "order": order,
                "page": 1,
                "heading": current_heading,
                "section": current_section,
                "metadata": {"fallbackMarkdown": True}
            })
            order += 1

    return {
        "success": True,
        "parser": "docling",
        "version": getattr(docling, "__version__", "unknown"),
        "plainText": plain_markdown,
        "blocks": blocks
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="VAB Intelligence Docling Adapter")
    parser.add_argument("--check", action="store_true", help="Check if Docling is installed and available")
    parser.add_argument("input_path", nargs="?", help="Path to the document to parse")
    parser.add_argument("--output", help="Optional path to write output JSON")

    args = parser.parse_args()

    if args.check:
        result = check_availability()
        print(json.dumps(result, indent=2))
        return 0 if result["available"] else 1

    if not args.input_path:
        print(json.dumps({"success": False, "error": "Missing input document path."}))
        return 1

    input_path = Path(args.input_path)
    if not input_path.is_file():
        print(json.dumps({"success": False, "error": f"Input file not found: {input_path}"}))
        return 1

    status = check_availability()
    if not status["available"]:
        print(json.dumps({
            "success": False,
            "error": "Docling is not available.",
            "details": status
        }))
        return 2

    try:
        parsed = parse_with_docling(input_path)
        output_json = json.dumps(parsed, indent=2, ensure_ascii=False)
        if args.output:
            with open(args.output, "w", encoding="utf-8") as f:
                f.write(output_json)
        else:
            print(output_json)
        return 0
    except Exception as err:
        err_response = {
            "success": False,
            "error": f"Docling parsing failed: {err}"
        }
        if args.output:
            with open(args.output, "w", encoding="utf-8") as f:
                json.dump(err_response, f, indent=2)
        print(json.dumps(err_response))
        return 1


if __name__ == "__main__":
    sys.exit(main())
