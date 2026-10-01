# VAB Ingestion Parser Comparison: LEGACY vs. DOCLING

**Evaluated Fixture**: `VAB-SOP-DIGITAL-042` (Quy định Hạn mức Giao dịch và Biểu phí Dịch vụ Ngân hàng số)  
**Pages**: 2 | **Expected Tables**: 2 | **Expected Headings**: 3  
**Execution Mode**: Real Python Process (`.venv-docling`) | **Parser Engine**: `docling` | **Docling Version**: `v2.132.0` | **Fallback Used**: `false`

## 1. Feature & Extraction Comparison Matrix

| Extraction Metric | LEGACY (`pdf-parse`) | DOCLING (`docling`) | Advantage / Assessment |
| :--- | :---: | :---: | :--- |
| **Extracted Text Volume** | 976 chars | 989 chars | Both capture full text content |
| **Recognized Headings** | 0 blocks | **3 blocks** | 🟢 Docling identifies discrete H1/H2 hierarchy |
| **Recognized Tables** | 0 tables | **2 tables** | 🟢 Docling preserves tables as structured objects |
| **Markdown Table Format** | ❌ No (Flattened) | **✅ Yes (`| --- |`)** | 🟢 Preserves rows and columns for model grounding |
| **Page Provenance** | 2/2 pages | **2/2 pages** | Both preserve source page metadata |
| **Usable Chunk Count** | 2 chunks | 3 chunks | Structured chunking prevents cross-section blending |
| **Empty / Garbled Chunks** | 0 (0.0%) | 0 (0.0%) | ✅ Zero empty or corrupted chunks |

## 2. Key Qualitative Differences

1. **Table Structure Preservation**:
   - **LEGACY**: Linear text streams collapse table cells into space-separated strings. For example: `SMS OTP 20.000.000 100.000.000 Khach hang ca nhan chuan`. Column alignments are lost, making multi-attribute financial lookups error-prone.
   - **DOCLING**: Output formats tables as clean GitHub-Flavored Markdown tables with explicit column headers and cell separators, allowing RAG retrieval to match exact rows.
2. **Section Hierarchy & Citation Granularity**:
   - **LEGACY**: Treats the entire page as a single blob; headings are only identified if they happen to start a paragraph.
   - **DOCLING**: Tracks `heading` and `section` metadata across all nested blocks, allowing assistant citations to cite specific sub-clauses (`1.1`) rather than entire pages.
3. **Fallback Safety**:
   - If the Python Docling service is unavailable or encounters an error, the ingestion service automatically falls back to `LEGACY` without failing the upload job.