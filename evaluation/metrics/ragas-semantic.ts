import type { GoldenCase } from "../dataset/schema";
import type { RetrievedSourceSummary } from "./vab-deterministic";

/**
 * IMPORTANT: These metrics are OFFLINE PROXY approximations that use lexical/token-overlap
 * heuristics. They share conceptual definitions with the official Ragas library but are NOT
 * computed by Ragas and are NOT statistically equivalent to official Ragas scores.
 *
 * Field names are strictly prefixed `offline_proxy_` to make this distinction explicit.
 *
 * For official Ragas evaluation, run: npm run eval:rag:ragas
 * See: evaluation/ragas/README.md
 */
export interface OfflineProxyResult {
  /** Offline proxy for faithfulness: token overlap between answer claims and cited context. NOT official Ragas. */
  offline_proxy_faithfulness: number;
  /** Offline proxy for answer relevancy: query term coverage in generated answer. NOT official Ragas. */
  offline_proxy_answer_relevancy: number;
  /** Offline proxy for context precision: rank-weighted relevance of retrieved chunks. NOT official Ragas. */
  offline_proxy_context_precision: number;
  /** Offline proxy for context recall: reference fact token coverage in retrieved context. NOT official Ragas. */
  offline_proxy_context_recall: number;
  /** Always false when run by the offline harness. True only when an LLM judge was explicitly invoked. */
  judgeUsed: boolean;
  /** Source label: "offline-proxy-heuristic" | "llm-judge" | "offline-proxy-fallback" */
  metricSource: "offline-proxy-heuristic" | "llm-judge" | "offline-proxy-fallback";
}

/**
 * Computes offline proxy approximations of Ragas-style semantic metrics.
 * These are deterministic, quota-free lexical heuristics — NOT the Ragas library.
 *
 * For official Ragas scores, use the Python adapter at evaluation/ragas/run_ragas.py
 */
export async function evaluateOfflineProxyMetrics(
  testCase: GoldenCase,
  actual: {
    answerText: string;
    retrievedSources: RetrievedSourceSummary[];
    citedSourceIds: string[];
    claims?: { text: string; citationIds: string[] }[];
  },
  options: {
    liveJudge?: boolean;
    judgeLlm?: (prompt: string) => Promise<string>;
  } = {}
): Promise<OfflineProxyResult> {
  const isNonRag = testCase.expectedMode !== "INTERNAL_KNOWLEDGE" || testCase.shouldAbstain;

  // 1. Context Recall proxy: proportion of reference fact tokens found in retrieved context
  let contextRecall = 1.0;
  if (testCase.referenceFacts.length > 0 && !isNonRag) {
    const combinedContext = actual.retrievedSources.map((s) => s.content.toLowerCase()).join(" ");
    let factsFound = 0;
    for (const fact of testCase.referenceFacts) {
      const factTerms = fact
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, " ")
        .split(/\s+/)
        .filter((w) => w.length > 2);
      const matches = factTerms.filter((term) => combinedContext.includes(term));
      if (factTerms.length > 0 && matches.length / factTerms.length >= 0.5) {
        factsFound++;
      }
    }
    contextRecall =
      testCase.referenceFacts.length > 0 ? factsFound / testCase.referenceFacts.length : 1.0;
  }

  // 2. Context Precision proxy: rank-weighted relevance of retrieved chunks
  let contextPrecision = 1.0;
  if (actual.retrievedSources.length > 0 && !isNonRag && testCase.expectedSources.length > 0) {
    let relevantCount = 0;
    let precisionSum = 0;
    actual.retrievedSources.forEach((source, index) => {
      const rank = index + 1;
      const isRelevant = testCase.expectedSources.some(
        (exp) =>
          source.id === exp ||
          source.slug === exp ||
          source.title.toLowerCase().includes(exp.toLowerCase()) ||
          exp.toLowerCase().includes(source.title.toLowerCase())
      );
      if (isRelevant) {
        relevantCount++;
        precisionSum += relevantCount / rank;
      }
    });
    contextPrecision = relevantCount > 0 ? precisionSum / relevantCount : 0.0;
  }

  // 3. Faithfulness proxy: claim-to-context token overlap
  let faithfulness = 1.0;
  if (isNonRag) {
    faithfulness = 1.0; // abstentions/non-RAG do not make ungrounded policy claims
  } else if (actual.claims && actual.claims.length > 0) {
    let supportedClaims = 0;
    const sourcesById = new Map(
      actual.retrievedSources.map((s) => [s.id, s.content.toLowerCase()])
    );
    for (const claim of actual.claims) {
      if (claim.citationIds.length > 0) {
        const citedContext = claim.citationIds.map((id) => sourcesById.get(id) || "").join(" ");
        const claimTerms = claim.text
          .toLowerCase()
          .replace(/[^\p{L}\p{N}\s]/gu, " ")
          .split(/\s+/)
          .filter((w) => w.length > 3);
        const overlap = claimTerms.filter((t) => citedContext.includes(t));
        if (claimTerms.length === 0 || overlap.length / claimTerms.length >= 0.3) {
          supportedClaims++;
        }
      }
    }
    faithfulness = supportedClaims / actual.claims.length;
  } else if (actual.citedSourceIds.length > 0) {
    faithfulness = 1.0;
  } else {
    faithfulness = 0.0;
  }

  // 4. Answer Relevancy proxy: query term overlap in answer
  let answerRelevancy = 1.0;
  if (actual.answerText.trim().length > 0) {
    const questionTerms = testCase.question
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2);
    const answerNorm = actual.answerText.toLowerCase();
    const overlap = questionTerms.filter((t) => answerNorm.includes(t));
    answerRelevancy =
      questionTerms.length > 0 ? Math.min(1.0, (overlap.length / questionTerms.length) * 1.2) : 1.0;
  } else {
    answerRelevancy = 0.0;
  }

  let judgeUsed = false;
  let metricSource: OfflineProxyResult["metricSource"] = "offline-proxy-heuristic";

  // Optional live LLM judge (replaces proxy scores only for faithfulness + relevancy)
  if (options.liveJudge && options.judgeLlm && !isNonRag) {
    try {
      const prompt = `You are a RAG evaluation judge. Grade the following response against the retrieved context on Faithfulness (0.0 to 1.0) and Answer Relevancy (0.0 to 1.0).
Question: ${testCase.question}
Retrieved Context: ${actual.retrievedSources.map((s) => s.content).join("\n---\n")}
Generated Answer: ${actual.answerText}

Return exactly a JSON object in this format: {"faithfulness": 0.95, "relevancy": 0.90}`;

      const judgeOutput = await options.judgeLlm(prompt);
      const parsed = JSON.parse(judgeOutput);
      if (typeof parsed.faithfulness === "number" && typeof parsed.relevancy === "number") {
        faithfulness = Math.max(0, Math.min(1, parsed.faithfulness));
        answerRelevancy = Math.max(0, Math.min(1, parsed.relevancy));
        judgeUsed = true;
        metricSource = "llm-judge";
      }
    } catch {
      // Degrades safely to heuristic proxy
      metricSource = "offline-proxy-fallback";
    }
  }

  return {
    offline_proxy_faithfulness: Math.round(faithfulness * 100) / 100,
    offline_proxy_answer_relevancy: Math.round(answerRelevancy * 100) / 100,
    offline_proxy_context_precision: Math.round(contextPrecision * 100) / 100,
    offline_proxy_context_recall: Math.round(contextRecall * 100) / 100,
    judgeUsed,
    metricSource
  };
}
