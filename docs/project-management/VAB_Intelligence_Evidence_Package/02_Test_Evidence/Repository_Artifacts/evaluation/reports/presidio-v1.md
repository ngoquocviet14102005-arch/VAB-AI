# VAB Intelligence — Microsoft Presidio PII Guard Evaluation Report

**Report Version**: `v1.0-presidio`  
**Timestamp**: `2026-10-02T08:57:48.071Z`  
**Guard Engine**: `presidio`  
**Analyzer Version**: `2.2.364`  
**Anonymizer Version**: `2.2.364`  
**Fallback Used**: `false`  
**Total Test Cases**: 24  

---

## 1. Executive Summary & Hard Gates

| Security Hard Gate | Target | Result | Status |
| :--- | :---: | :---: | :---: |
| **Raw PII Sent to External Provider** | **0** | **0** | **PASSED** |
| **Raw PII in Diagnostic Logs** | **0** | **0** | **PASSED** |
| **Fail-Closed on Guard Failure** | **Required** | **Verified** | **PASSED** |
| **Canonical Document Storage Untouched** | **100%** | **100%** | **PASSED** |

---

## 2. Detection & Masking Metrics

| Metric | Score | Target | Description |
| :--- | :---: | :---: | :--- |
| **Precision** | **100.0%** | >= 90.0% | Ratio of true detected entities over total detections |
| **Recall** | **100.0%** | >= 90.0% | Ratio of expected entities detected |
| **F1 Score** | **100.0%** | >= 90.0% | Harmonic mean of precision and recall |
| **Masking Accuracy** | **100.0%** | >= 90.0% | Exact placeholder and text match |
| **Average Latency** | **2431.4 ms** | < 50 ms / req | Mean processing latency per request |
| **P95 Latency** | **2688.2 ms** | < 100 ms | 95th percentile latency |

---

## 3. Per-Entity Breakdown

| Entity Type | Expected (TP+FN) | Detected (TP+FP) | Precision | Recall | F1 Score |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `EMAIL_ADDRESS` | 3 | 3 | 100.0% | 100.0% | 100.0% |
| `VN_PHONE` | 5 | 5 | 100.0% | 100.0% | 100.0% |
| `VN_CCCD` | 4 | 4 | 100.0% | 100.0% | 100.0% |
| `VN_BANK_ACCOUNT` | 3 | 3 | 100.0% | 100.0% | 100.0% |
| `CREDIT_CARD` | 3 | 3 | 100.0% | 100.0% | 100.0% |
| `VN_TAX_ID` | 2 | 2 | 100.0% | 100.0% | 100.0% |
| `IP_ADDRESS` | 1 | 1 | 100.0% | 100.0% | 100.0% |

---

## 4. Case-by-Case Results

| Case ID | Category | Expected Entities | Detected Entities | Masking Status | Latency (ms) |
| :--- | :--- | :---: | :---: | :---: | :---: |
| `case-email-1` | `email` | 1 | 1 | ✅ MATCH | 2983.0 |
| `case-email-2` | `email` | 1 | 1 | ✅ MATCH | 2663.8 |
| `case-phone-1` | `phone` | 1 | 1 | ✅ MATCH | 2314.8 |
| `case-phone-2` | `phone` | 1 | 1 | ✅ MATCH | 2336.1 |
| `case-phone-3` | `phone` | 1 | 1 | ✅ MATCH | 2391.8 |
| `case-phone-4` | `phone` | 1 | 1 | ✅ MATCH | 2501.9 |
| `case-cccd-1` | `cccd` | 1 | 1 | ✅ MATCH | 2261.6 |
| `case-cccd-2` | `cccd` | 1 | 1 | ✅ MATCH | 2458.5 |
| `case-cccd-3` | `cccd` | 1 | 1 | ✅ MATCH | 2263.8 |
| `case-account-1` | `account` | 1 | 1 | ✅ MATCH | 2208.5 |
| `case-account-2` | `account` | 1 | 1 | ✅ MATCH | 2292.7 |
| `case-card-1` | `card` | 1 | 1 | ✅ MATCH | 2225.7 |
| `case-card-2` | `card` | 1 | 1 | ✅ MATCH | 2274.7 |
| `case-tax-1` | `tax_id` | 1 | 1 | ✅ MATCH | 2305.8 |
| `case-tax-2` | `tax_id` | 1 | 1 | ✅ MATCH | 2362.0 |
| `case-ip-1` | `ip` | 1 | 1 | ✅ MATCH | 2376.7 |
| `case-multi-1` | `multi_entity` | 3 | 3 | ✅ MATCH | 2543.7 |
| `case-multi-2` | `multi_entity` | 2 | 2 | ✅ MATCH | 2365.6 |
| `case-neg-amount-1` | `negative_amount` | 0 | 0 | ✅ MATCH | 2474.1 |
| `case-neg-amount-2` | `negative_amount` | 0 | 0 | ✅ MATCH | 2408.4 |
| `case-neg-date-1` | `negative_date` | 0 | 0 | ✅ MATCH | 2447.5 |
| `case-neg-policy-1` | `negative_policy_code` | 0 | 0 | ✅ MATCH | 2688.2 |
| `case-neg-doc-id-1` | `negative_policy_code` | 0 | 0 | ✅ MATCH | 2563.7 |
| `case-neg-general-1` | `negative_general` | 0 | 0 | ✅ MATCH | 2640.8 |
