# Reranker Benchmark Comparison

**Execution Mode**: Real BGE Model (BAAI/bge-reranker-v2-m3)  
**Model**: `BAAI/bge-reranker-v2-m3`  
**Library**: `FlagEmbedding 1.4.2`  
**Total Test Cases**: 13  
**Fallback Used**: `false`  

## 1. Summary Metrics

| Metric | Legacy (Deterministic) | BGE (v2-m3) | Delta |
| :--- | :---: | :---: | :---: |
| **MRR** | 0.442 | **0.859** | +0.417 |
| **Hit@1** | 0.077 | **0.769** | +0.692 |
| **Hit@3** | 0.923 | **1.000** | +0.077 |
| **nDCG@3** | 0.555 | **0.895** | +0.340 |
| **Avg Latency** | - | 7912.1 ms | - |
| **P95 Latency** | - | 8299.9 ms | - |

## 2. Case-by-Case Details

| Case ID | Relevant Rank Before (Legacy) | Relevant Rank After (BGE) | Hit@1 (BGE) | Hit@3 (BGE) | Latency (ms) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `case-lexical-1` | #3 | **#1** | ✅ | ✅ | 8176.6 |
| `case-stale-1` | #3 | **#3** | ❌ | ✅ | 7979.6 |
| `case-wrong-dept-1` | #3 | **#1** | ✅ | ✅ | 8097.8 |
| `case-ambiguous-1` | #3 | **#1** | ✅ | ✅ | 8026.1 |
| `case-multi-1` | #2 | **#1** | ✅ | ✅ | 7979.1 |
| `case-lexical-2` | #3 | **#1** | ✅ | ✅ | 8299.9 |
| `case-stale-2` | #2 | **#2** | ❌ | ✅ | 7802.9 |
| `case-wrong-dept-2` | #2 | **#1** | ✅ | ✅ | 7743.3 |
| `case-ambiguous-2` | #3 | **#3** | ❌ | ✅ | 7706.3 |
| `case-multi-2` | #1 | **#1** | ✅ | ✅ | 7783.3 |
| `case-similar-procedures-1` | #2 | **#1** | ✅ | ✅ | 7690.4 |
| `case-similar-procedures-2` | #2 | **#1** | ✅ | ✅ | 7627.0 |
| `case-noise-1` | #4 | **#1** | ✅ | ✅ | 7945.6 |
