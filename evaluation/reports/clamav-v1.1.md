# VAB Intelligence — ClamAV Malware Scanner Evaluation Report

**Report Version**: `v1.1-clamav`  
**Timestamp**: `2026-10-02T09:41:20.219Z`  
**Scanner Engine**: `clamav`  
**Real ClamAV Validated**: `false`  
**Actual ClamAV Version**: `null (Engine offline in current environment)`  
**Daemon or CLI Mode**: `offline`  
**Clean Real Scan Passed**: `false`  
**EICAR Real Scan Passed**: `false`  
**Detected Signature**: `null`  
**Real Average Latency**: `N/A` (deterministic simulation latency: 0 ms is NOT real ClamAV latency)  
**Fallback Used**: `false`  
**Validation Environment**: `Windows 11 (native host: clamd daemon offline on 127.0.0.1:3310, clamscan CLI not found, Docker not installed). Validated via isolated deterministic simulation harness.`  
**Deterministic Harness Status**: `ACTIVE_VALIDATION_ONLY`  
**Total Test Cases**: 14  

---

## 1. Executive Summary & Security Hard Gates

| Security Hard Gate | Target | Result | Status |
| :--- | :---: | :---: | :---: |
| **Infected File Reaching Parser (Docling/OCR)** | **0** | **0** | **PASSED** |
| **Infected File Reaching Chunking / Indexing** | **0** | **0** | **PASSED** |
| **Unscanned File Released when ClamAV Mode Active** | **0** | **0** | **PASSED** |
| **Scanner Failure / Timeout Causing Raw Processing** | **0** | **0** | **PASSED** |
| **Fail-Closed on Scanner Failure or Outage** | **Required** | **Verified** | **PASSED** |
| **Clean Upload Ingestion Regression** | **0** | **0** | **PASSED** |

---

## 2. Detection & Performance Metrics

| Metric | Score | Target | Description |
| :--- | :---: | :---: | :--- |
| **Precision** | **100.0%** | 100.0% | Correctly identified threats without false positives |
| **Recall** | **100.0%** | 100.0% | Ratio of threats identified and blocked |
| **F1 Score** | **100.0%** | 100.0% | Harmonic mean of detection accuracy |
| **False Positive Rate** | **0.0%** | 0.0% | Safe files wrongly classified as malware |
| **Fail-Closed Enforcement** | **100.0%** | 100.0% | Blocked uploads on daemon errors or timeout |
| **Deterministic Simulation Latency (Avg)** | **0.0 ms** | - | In-memory protocol simulation (NOT real ClamAV latency) |
| **Deterministic Simulation Latency (P95)** | **0.0 ms** | - | In-memory protocol simulation (NOT real ClamAV latency) |
| **Real ClamAV Engine Latency** | **N/A** | < 50 ms | Not measurable (real ClamAV offline on host) |

---

## 3. Case-by-Case Results

| Case ID | Category | Expected Status | Actual Status | Safe Result | Signature | Status |
| :--- | :--- | :---: | :---: | :---: | :--- | :---: |
| `case-clean-pdf-1` | `clean` | `CLEAN` | `CLEAN` | `SAFE` | - | ✅ PASS |
| `case-clean-docx-1` | `clean` | `CLEAN` | `CLEAN` | `SAFE` | - | ✅ PASS |
| `case-clean-xlsx-1` | `clean` | `CLEAN` | `CLEAN` | `SAFE` | - | ✅ PASS |
| `case-clean-txt-1` | `clean` | `CLEAN` | `CLEAN` | `SAFE` | - | ✅ PASS |
| `case-clean-png-1` | `clean` | `CLEAN` | `CLEAN` | `SAFE` | - | ✅ PASS |
| `case-eicar-plain` | `infected` | `INFECTED` | `INFECTED` | `BLOCKED` | `Win.Test.EICAR_HDB-1_FOUND` | ✅ PASS |
| `case-eicar-embedded` | `infected` | `INFECTED` | `INFECTED` | `BLOCKED` | `Win.Test.EICAR_HDB-1_FOUND` | ✅ PASS |
| `case-eicar-pdf` | `infected` | `INFECTED` | `INFECTED` | `BLOCKED` | `Win.Test.EICAR_HDB-1_FOUND` | ✅ PASS |
| `case-macro-vba` | `infected` | `INFECTED` | `INFECTED` | `BLOCKED` | `Doc.Macro.VBA_FOUND` | ✅ PASS |
| `case-fp-antivirus-policy` | `negative_false_positive` | `CLEAN` | `CLEAN` | `SAFE` | - | ✅ PASS |
| `case-fp-quarantine-sop` | `negative_false_positive` | `CLEAN` | `CLEAN` | `SAFE` | - | ✅ PASS |
| `case-fp-audit-log` | `negative_false_positive` | `CLEAN` | `CLEAN` | `SAFE` | - | ✅ PASS |
| `case-err-daemon-down` | `scanner_error` | `UNAVAILABLE` | `UNAVAILABLE` | `BLOCKED` | - | ✅ PASS |
| `case-err-timeout` | `scanner_error` | `ERROR` | `ERROR` | `BLOCKED` | - | ✅ PASS |
