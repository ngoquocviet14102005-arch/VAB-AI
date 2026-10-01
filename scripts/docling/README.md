# VAB Intelligence — Isolated Docling Document Parser Adapter

This directory provides the **isolated process adapter** for the [IBM Docling](https://github.com/DS4SD/docling) document parsing engine.

---

## 1. Architectural Role & Isolation

- **Production Next.js Runtime**: Does **not** import Python or Docling. Ingestion calls this adapter via child process or falls back immediately to the TypeScript `LEGACY` parser (`pdf-parse`, `mammoth`, `exceljs`).
- **Config Switch**: Ingestion parser mode is configured via:
  ```bash
  DOCUMENT_PARSER=legacy   # (default) Uses standard Node.js parsers
  DOCUMENT_PARSER=docling  # Enables Docling for PDF/DOCX with automatic legacy fallback
  ```
- **Safe Fallback**: If Docling is not installed or errors, the ingestion pipeline falls back to `LEGACY` without failing uploads, corrupting database state, or fabricating output.

---

## 2. Python Environment Setup

Install Docling in a dedicated virtual environment (do **not** install globally):

```bash
# 1. Create a dedicated virtual environment
python -m venv .venv-docling

# 2. Activate virtual environment
# Windows (PowerShell):
.venv-docling\Scripts\Activate.ps1
# Windows (cmd):
.venv-docling\Scripts\activate.bat
# Linux/macOS:
source .venv-docling/bin/activate

# 3. Install requirements
pip install -r scripts/docling/requirements.txt
```

---

## 3. CLI Usage

### Check Availability

```bash
python scripts/docling/parse_document.py --check
```

### Parse Document

```bash
python scripts/docling/parse_document.py path/to/document.pdf --output output.json
```

---

## 4. Output Contract

The adapter outputs JSON complying with the `ParsedDocument` interface:

```json
{
  "success": true,
  "parser": "docling",
  "version": "2.15.0",
  "plainText": "... full markdown ...",
  "blocks": [
    {
      "kind": "heading",
      "text": "1. QUY ĐỊNH HẠN MỨC",
      "order": 0,
      "page": 1,
      "heading": "1. QUY ĐỊNH HẠN MỨC",
      "section": "1. QUY ĐỊNH HẠN MỨC"
    },
    {
      "kind": "table",
      "text": "| Gói | Hạn mức |\n| --- | --- |\n| Chuẩn | 100M |",
      "order": 1,
      "page": 2,
      "heading": "1. QUY ĐỊNH HẠN MỨC",
      "metadata": { "tableIndex": 0 }
    }
  ]
}
```
