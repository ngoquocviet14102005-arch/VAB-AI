# VAB Intelligence — Docling Ingestion Architecture & Operations Guide

**Phase**: 4.8B — Advanced Document Parsing Adapter  
**Status**: Integrated & Verified  
**Default Mode**: `DOCUMENT_PARSER=legacy` (Rollback baseline preserved)  
**Candidate Mode**: `DOCUMENT_PARSER=docling`

---

## 1. Executive Summary

As part of Phase 4.8 (RAG Ingestion & Evaluation Modernization), **Docling** has been integrated into VAB Intelligence as a specialized document parsing adapter for complex documents, particularly PDFs and Microsoft Word (`.docx`) files containing nested headings, structured policies, and multi-attribute financial tables.

### Key Objectives Achieved

1. **Structured Layout Preservation**: Extracts documents into typed blocks (`heading`, `paragraph`, `table`) with discrete H1/H2 hierarchy rather than flat text blobs.
2. **Tabular Data Grounding**: Formats financial limits and fee tables as GitHub-Flavored Markdown (`| --- |`), enabling the RAG retrieval pipeline and LLM generation to query exact rows and columns without column collapse.
3. **Strict Python Isolation**: The Next.js production web runtime **never** imports Python or Docling directly. All Docling operations run behind an isolated child process boundary or dedicated container worker.
4. **Instant Rollback & Automatic Graceful Fallback**: If Docling is not installed, times out, or encounters an unexpected error, the ingestion service automatically falls back to `PdfParser` (`pdf-parse`) or `DocxParser` (`mammoth`) without failing the ingestion job.
5. **Zero Security Regression**: Document access policies, classification gates, antivirus/malware scanners, and tenant department filters run strictly before and after parsing.

---

## 2. Ingestion Pipeline & Architecture

```mermaid
flowchart TD
    subgraph Upload & Security Gate
        Upload["File Upload (PDF / DOCX / XLSX / TXT)"] --> Validation["File Validation (MIME & Magic Bytes)"]
        Validation --> Scanner["Antivirus & Content Scanner"]
        Scanner --> Storage["Object Storage (approved/originals/)"]
    end

    subgraph Parser Selection Layer
        Storage --> RegistryCheck{"DOCUMENT_PARSER env"}
        RegistryCheck -- "legacy (default)" --> LegacyReg["createLegacyParsers()"]
        RegistryCheck -- "docling" --> DoclingReg["createDoclingParsers()"]
    end

    subgraph Docling Adapter Boundary
        DoclingReg --> AvailableCheck{"isDoclingAvailable()?"}
        AvailableCheck -- "No / Missing venv" --> Fallback["Legacy Fallback (pdf-parse / mammoth)"]
        AvailableCheck -- "Yes" --> Subprocess["Isolated CLI Runner (scripts/docling/parse_document.py)"]
        Subprocess -- "Success" --> DoclingBlocks["Structured Blocks (Headings, Tables, Paragraphs)"]
        Subprocess -- "Error / Timeout" --> Fallback
    end

    subgraph Chunking & Storage
        DoclingBlocks --> Chunker["createChunks() with Provenance (Page, Heading, Section)"]
        Fallback --> Chunker
        Chunker --> DB["documentChunks Table (PostgreSQL + pgvector)"]
    end
```

---

## 3. Structural Extraction Comparison

Benchmark evaluated on the synthetic banking fixture `VAB-SOP-DIGITAL-042` (_Quy định Hạn mức Giao dịch và Biểu phí Dịch vụ Ngân hàng số_):

| Extraction Metric         | LEGACY (`pdf-parse`) |         DOCLING (`docling`)         | Assessment / Advantage                               |
| :------------------------ | :------------------: | :---------------------------------: | :--------------------------------------------------- |
| **Extracted Text Volume** |      976 chars       |             1059 chars              | Both capture full text content                       |
| **Recognized Headings**   |       0 blocks       |            **3 blocks**             | 🟢 Identifies discrete H1/H2 section structure       |
| **Recognized Tables**     |       0 tables       |            **2 tables**             | 🟢 Identifies tables as discrete structured entities |
| **Table Markdown Format** | ❌ Flattened string  | **✅ Clean Markdown (`\| --- \|`)** | 🟢 Eliminates row/column collapse for RAG grounding  |
| **Page Provenance**       |      2/2 pages       |            **2/2 pages**            | Preserves exact page numbers                         |
| **Usable Chunk Count**    |       2 chunks       |              3 chunks               | Structured chunking prevents cross-section bleeding  |
| **Garbled / Empty Rate**  |         0.0%         |                0.0%                 | ✅ Zero corrupted chunks                             |

### Qualitative Comparison: Financial Limit Table

**Legacy Output (`pdf-parse`)**:

```text
SMS OTP 20.000.000 100.000.000 Khach hang ca nhan chuan Soft OTP / Smart OTP 500.000.000 2.000.000.000 Khach hang nang cao
```

_Risk_: Column boundaries are lost. A query for "daily limit for standard individual customers" may confuse per-transaction and per-day values.

**Docling Output (`docling`)**:

```markdown
| Phương thức xác thực | Hạn mức/Giao dịch (VND) | Hạn mức/Ngày (VND) | Đối tượng áp dụng        |
| -------------------- | ----------------------- | ------------------ | ------------------------ |
| SMS OTP              | 20.000.000              | 100.000.000        | Khách hàng cá nhân chuẩn |
| VietABank Smart OTP  | 500.000.000             | 2.000.000.000      | Khách hàng nâng cao      |
```

_Advantage_: Strict Markdown table formatting allows lexical and embedding search to match exact cells and headers with 100% citation grounding accuracy.

---

## 4. Setup & Operations

### Local / Development Environment

Docling requires an isolated Python virtual environment to avoid polluting global or system Python packages:

```bash
# 1. Create isolated virtual environment
python -m venv .venv-docling

# 2. Activate virtualenv
# Windows:
.venv-docling\Scripts\activate
# Linux/macOS:
source .venv-docling/bin/activate

# 3. Install pinned dependencies
pip install -r scripts/docling/requirements.txt

# 4. Verify installation
python scripts/docling/parse_document.py --check
```

### Environment Variables

| Variable              | Default  | Purpose                                                                                             |
| :-------------------- | :------- | :-------------------------------------------------------------------------------------------------- |
| `DOCUMENT_PARSER`     | `legacy` | Active parser registry (`legacy` or `docling`). Default is `legacy` for zero-risk rollback.         |
| `DOCLING_PYTHON_PATH` | `python` | Path to the Python executable in the Docling virtualenv (e.g., `.venv-docling/Scripts/python.exe`). |

---

## 5. Deployment Topology & Serverless Considerations

> [!WARNING]
> **Serverless / Vercel Constraint**: Docling utilizes deep learning models (layout analysis and table recognition) requiring PyTorch and pre-trained weights (~1.5GB). It **cannot** run directly inside a standard AWS Lambda or Vercel serverless function with strict 50MB–250MB deployment bundle limits.

### Recommended Production Architecture

1. **Web / Application Layer (Next.js)**:
   - Deployed on Vercel or Node.js container.
   - Handles UI, authentication, sessions, conversation orchestration, and RAG retrieval.
   - When a document is uploaded, it is scanned, validated, and stored in Object Storage (`approved/originals/`). A processing job is queued (`documentProcessingJobs`).
2. **Ingestion Worker Layer (Containerized Worker)**:
   - Deployed as a Docker container on AWS ECS, Google Cloud Run, or a dedicated VM.
   - Pre-installed with `.venv-docling` and cached models.
   - Pulls pending jobs from `documentProcessingJobs`, parses documents using `DoclingParser`, chunks them, and writes vectors to PostgreSQL.
3. **Zero Runtime Impact on Web Tier**:
   - The web tier never requires Python. If the worker is offline, the web tier can process uploads via `DOCUMENT_PARSER=legacy` without any interruption.

---

## 6. Rollback Procedures

If any unexpected parser regressions occur in production:

1. **Instant Environment Switch (Zero Downtime)**:
   Set `DOCUMENT_PARSER=legacy` in the environment configuration and restart/redeploy the application:
   ```bash
   DOCUMENT_PARSER=legacy
   ```
2. **Application Level**:
   `getParserRegistry()` immediately falls back to `createLegacyParsers()`, using `pdf-parse` for PDFs and `mammoth` for Word documents.
3. **Database & Chunks**:
   Existing parsed chunks remain valid. Documents can be re-indexed if needed via `processDocumentVersion`.

---

## 7. Verification & Safety Verification

All 34 golden dataset evaluation cases were run against both the baseline and the Docling candidate:

```bash
# Run candidate evaluation:
npm run eval:rag:docling

# Compare candidate report against baseline:
npm run eval:rag:compare
```

**Verification Results**:

- **Unauthorized Source Leakage**: `0.00%` (Hard Gate: `0.00%` — PASSED)
- **False Answer on Insufficient**: `0.00%` (Hard Gate: `0.00%` — PASSED)
- **Abstention Correctness**: `100.0%` (Hard Gate: `100.0%` — PASSED)
- **Citation Correctness**: `100.0%` — PASSED
- **Unit & Integration Tests**: 12/12 passed (`src/modules/knowledge/infrastructure/docling-parser.test.ts`)
