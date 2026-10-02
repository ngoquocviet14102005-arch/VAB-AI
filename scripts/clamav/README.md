# VAB Intelligence — ClamAV Malware Scanning Architecture

Phase 4.8E introduces ClamAV malware scanning into the document and attachment upload pipeline, ensuring that untrusted files are quarantined and verified clean before any parsing (Docling/OCR), chunking, vector embedding, or LLM context access can occur.

---

## 1. Security Ordering & Pipeline Positioning

The upload security boundary operates strictly in the following order:

```text
Upload Received
  │
  ▼
1. Validate File Metadata, MIME Type & Byte Size
  │
  ▼
2. Store in Quarantine (`quarantine/...`)
  │
  ▼
3. Anti-Malware Scan (ClamAV daemon / Dev scanner)
  │
  ├──► CLEAN ──► Move to `approved/originals/...` ──► Enqueue Ingestion Job ──► Docling/Parser ──► Chunking ──► Vector Index
  │
  ├──► INFECTED ──► Quarantine Permanently ──► Mark FAILED ──► Audit Log (DENIED) ──► Rejection Error
  │
  └──► UNAVAILABLE / TIMEOUT ──► FAIL CLOSED ──► Remain in Quarantine ──► Audit Log (FAILURE) ──► Error
```

### Strict Security Invariants:

1. **No Unscanned Processing**: No uploaded file may reach Docling, text extraction, chunking, embedding, vector indexing, or chat attachment context without a verified `CLEAN` scan status.
2. **Immutable Quarantine on Threat**: Files flagged as `INFECTED` remain blocked in quarantine with status `FAILED`. They are never moved to `approved/originals/`.
3. **Fail-Closed on Scanner Failure**: If `FILE_SCANNER=clamav` and the ClamAV daemon is unreachable, times out, or encounters an internal error, the file remains quarantined and ingestion is blocked. Unscanned files are **never** released.
4. **Data Sanitization**: Diagnostic logs and exception messages record scanner engine, scan status, latency, and signature names (e.g. `Win.Test.EICAR_HDB-1`). They **never** contain raw file contents, uploaded bytes, or confidential document text.

---

## 2. Integration Modes & Configuration

Configuration is managed via standard environment variables:

| Variable               |      Values       |      Default      | Description                                |
| :--------------------- | :---------------: | :---------------: | :----------------------------------------- |
| `FILE_SCANNER`         | `dev` \| `clamav` |       `dev`       | Active scanner adapter engine              |
| `CLAMAV_HOST`          |  IPv4 / Hostname  |    `127.0.0.1`    | ClamAV `clamd` daemon host address         |
| `CLAMAV_PORT`          |    Port number    |      `3310`       | ClamAV `clamd` daemon TCP port             |
| `CLAMAV_TIMEOUT_MS`    |   Milliseconds    |      `15000`      | Socket connect and streaming timeout       |
| `CLAMAV_MAX_FILE_SIZE` |       Bytes       | `26214400` (25MB) | Maximum file size accepted for scanning    |
| `CLAMAV_BINARY_PATH`   |     File path     |       `""`        | Optional fallback to `clamscan` CLI binary |

### Engine Modes:

- **`FILE_SCANNER=dev`** (Default for local development):
  - Inspects binary content for standard test markers (EICAR test string, office macro signatures `vbaProject.bin`).
  - Instant execution without requiring external background daemons.
  - Refused in production unless explicitly permitted.
- **`FILE_SCANNER=clamav`**:
  - Connects to `clamd` daemon using the standard ClamAV `zINSTREAM\0` streaming protocol over TCP.
  - Streams chunks directly from object storage memory; no temporary files created with user-supplied filenames.
  - Fails closed if the daemon is unavailable or times out.

---

## 3. clamd Daemon INSTREAM Protocol

`ClamAvFileScanner` connects directly to the `clamd` network daemon over TCP:

1. Client connects to `CLAMAV_HOST:CLAMAV_PORT` and sends command: `zINSTREAM\0`.
2. Client streams data in 8KB chunks, each preceded by a 4-byte Big-Endian chunk length header.
3. Client terminates stream by sending a 4-byte null terminator: `0x00000000`.
4. `clamd` responds:
   - `stream: OK\0` -> File is **CLEAN**.
   - `stream: <Signature> FOUND\0` -> File is **INFECTED** with identified virus signature.
   - `stream: <Reason> ERROR\0` -> Daemon encountered an error (fails closed).

---

## 4. Environment Setup

### A. Local Development (Docker)

To run a lightweight ClamAV daemon locally using Docker:

```bash
docker run -d \
  --name vab-clamav \
  -p 3310:3310 \
  -e CLAMAV_NO_FRESHCLAM=false \
  clamav/clamav:latest
```

Wait ~1-2 minutes for the initial signature database download (`freshclam`). Verify connection:

```bash
nc -zv 127.0.0.1 3310
# Or using curl/telnet to send PING:
# printf "PING" | nc 127.0.0.1 3310 -> responds "PONG"
```

Configure environment:

```env
FILE_SCANNER=clamav
CLAMAV_HOST=127.0.0.1
CLAMAV_PORT=3310
```

### B. Production Deployment (Kubernetes / Sidecar)

In Kubernetes, deploy `clamav/clamav` as an internal service or pod sidecar:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: vab-intelligence
spec:
  template:
    spec:
      containers:
        - name: app
          image: vab-intelligence:production
          env:
            - name: FILE_SCANNER
              value: "clamav"
            - name: CLAMAV_HOST
              value: "127.0.0.1"
            - name: CLAMAV_PORT
              value: "3310"
        - name: clamav-sidecar
          image: clamav/clamav:latest
          ports:
            - containerPort: 3310
          resources:
            requests:
              memory: "1.5Gi"
              cpu: "500m"
            limits:
              memory: "3Gi"
              cpu: "2000m"
```

---

## 5. Test Fixtures & EICAR Safety

- **Never commit real malware**: All malware validation uses the standard, non-malicious EICAR test string (`X5O!P%@AP[4\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*`).
- **Dynamic Generation**: EICAR test buffers are generated dynamically in memory during test execution to prevent local host antivirus software from quarantining workspace source code files.
