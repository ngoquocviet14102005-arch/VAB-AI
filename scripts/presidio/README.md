# Microsoft Presidio PII Guard Integration (Phase 4.8D)

Provides isolated, deterministic PII detection and masking for VAB Intelligence using Microsoft Presidio (`presidio-analyzer` and `presidio-anonymizer`) in a dedicated Python virtual environment.

---

## 1. Security Architecture & Pipeline Ordering

PII detection and masking operates strictly at the **external provider outbound boundary**, after SQL RBAC authorization and retrieval.

```
User Input
  │
  ▼
SQL RBAC Retrieval (scopedChunks) ──► Authorized Chunks Only
  │
  ▼
BGE Reranker (Top-K) ────────────────► Reordered Authorized Chunks
  │
  ▼
[PII GUARD BOUNDARY] (PII_GUARD=presidio)
  ├── Mask User Query ───────────────► query with <PII_...> placeholders
  └── Mask Outbound Sources ─────────► source content/titles with <PII_...> placeholders
  │
  ▼
External LLM Provider (Gemini / OpenAI / Compatible)
  │
  ▼
Grounding & Citations ───────────────► Uses original unmasked canonical Source[]
  │
  ▼
Final Validated Response
```

### Key Security Guarantees:

1. **Never Authorization**: Presidio is **never** used as an authorization mechanism. Authorization is strictly enforced by SQL WHERE clauses (`scopedChunks`) before any chunk is selected.
2. **Storage Immutability**: Canonical document chunks, embeddings, versions, and citations in Postgres/Drizzle remain untouched and unmodified.
3. **Outbound Boundary Only**: Only texts crossing the network to external LLM providers are masked.
4. **Citations & Provenance Preserved**: Chunk IDs, document IDs, section numbers, and citation metadata remain unmasked so that source viewers and citations function accurately.
5. **No Raw PII in Logs/Diagnostics**: The Python boundary returns only `{ entityType, start, end, score }`. Raw PII values are never included in logs, diagnostics, reports, or error messages.

---

## 2. Configuration & Modes

Controlled via the `PII_GUARD` environment variable:

| Mode              | Value                | Description                                                                     |
| ----------------- | -------------------- | ------------------------------------------------------------------------------- |
| **Off** (Default) | `PII_GUARD=off`      | No-op pass-through. Preserves existing system behavior.                         |
| **Presidio**      | `PII_GUARD=presidio` | Routes all outbound LLM prompts through the isolated Presidio process boundary. |

---

## 3. Fail-Closed Error Policy

Unlike the BGE Reranker (which gracefully falls back to legacy deterministic sorting upon error), the PII Guard **MUST FAIL CLOSED**:

- If `PII_GUARD=presidio` is enabled and:
  - The Presidio Python subprocess crashes or fails,
  - The execution exceeds timeout (default 30,000 ms),
  - The subprocess exits with a non-zero exit code,
  - Python or dependencies are missing or unavailable:
- **The system REJECTS outbound transmission** and throws `PiiGuardError("PREVENTED_PII_LEAK_ON_GUARD_FAILURE")`.
- Unmasked data is **NEVER** transmitted to an external provider under any error condition.
- Sanitized diagnostics record the failure reason without logging raw user text.

---

## 4. Supported Entity Types & Stable Placeholders

| Entity Type                 | Description                                                                      | Stable Placeholder |
| --------------------------- | -------------------------------------------------------------------------------- | ------------------ |
| `EMAIL_ADDRESS`             | Email addresses                                                                  | `<PII_EMAIL>`      |
| `PHONE_NUMBER` / `VN_PHONE` | Vietnamese mobile (03x, 05x, 07x, 08x, 09x, +84) and international phone numbers | `<PII_PHONE>`      |
| `VN_CCCD`                   | Vietnamese Căn cước công dân (12 digits) & CMND (9 digits with context)          | `<PII_CCCD>`       |
| `VN_BANK_ACCOUNT`           | Bank accounts (8-16 digits with explicit STK/tài khoản context)                  | `<PII_ACCOUNT>`    |
| `CREDIT_CARD`               | Napas (9704), Visa (4xxx), Mastercard (5xxx), and 16-digit payment cards         | `<PII_CARD>`       |
| `VN_TAX_ID`                 | Vietnamese Mã số thuế (10 digits for enterprise, 13 digits for branch)           | `<PII_TAX_ID>`     |
| `IP_ADDRESS`                | IPv4 and IPv6 network addresses                                                  | `<PII_IP>`         |

### False Positive Prevention:

The custom recognizers in `scripts/presidio/recognizers.py` require context for ambiguous numbers (e.g. 8-16 digit bank accounts and 10-digit tax IDs), preventing false positives on:

- Monetary amounts (e.g. `500,000,000 VND`)
- Dates (e.g. `17/04/2023`, `2026-01-01`)
- Policy/Regulation numbers (e.g. `QD-1234/NHNN`)
- Administrative document numbers (e.g. `45678912`)

---

## 5. Local Setup & Virtual Environment

Presidio runs in an isolated Python virtual environment (`.venv-presidio`) to prevent dependency contamination of the Next.js runtime.

```bash
# 1. Create dedicated virtual environment
python -m venv .venv-presidio

# 2. Activate (Windows)
.venv-presidio\Scripts\activate

# 3. Install dependencies
pip install -r scripts/presidio/requirements.txt

# 4. Verify installation
python scripts/presidio/guard.py --check
```

---

## 6. Deployment Considerations

- **Serverless / Vercel Limitation**: Vercel Serverless Functions have tight disk and package size limits (<250MB uncompressed). Presidio with `en-core-web-lg` (~400MB) cannot run inside a standard Vercel serverless function directly.
- **Production Deployment**: In production, deploy Presidio as a dedicated containerized sidecar service (Docker / Cloud Run / Kubernetes) or worker container communicating via HTTP/gRPC or local subprocess on VM instances.
- **Rollback / Safe Off**: Set `PII_GUARD=off` in environment variables to immediately disable Presidio without code changes or downtime.
