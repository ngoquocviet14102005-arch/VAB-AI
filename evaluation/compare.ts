import fs from "node:fs/promises";
import path from "node:path";

/**
 * VAB RAG Evaluation Report schema (v1.1+).
 *
 * IMPORTANT: The `offlineProxy` section contains lexical/token-overlap heuristics
 * that are NOT official Ragas scores. They must ONLY be compared against other
 * offlineProxy scores, never against official Ragas scores.
 *
 * The `officialRagas` section is present only when `npm run eval:rag:ragas` was run.
 * Never compare offlineProxy scores against officialRagas scores.
 */
interface ReportJson {
  label: string;
  reportVersion?: string;
  freezeCommit?: string;
  timestamp: string;
  casesCount: number;
  parserEngine?: string;
  actualDoclingVersion?: string;
  fallbackUsed?: boolean;
  corpusReingestedWithDocling?: boolean;
  rerankerEngine?: string;
  rerankerFallbackUsed?: boolean;
  avgRerankerLatencyMs?: number;
  p95RerankerLatencyMs?: number;
  hardGates: {
    unauthorizedSourceLeak: string;
    falseAnswerOnInsufficient: string;
    abstentionCorrectness: string;
  };
  summary: {
    totalCases: number;
    deterministic: {
      expectedSourceHit: number;
      citationCorrectness: number;
      unauthorizedSourceLeak: number;
      abstentionCorrectness: number;
      falseAnswerOnInsufficient: number;
      groundingStatusCorrectness: number;
      recallAt3: number;
      recallAt5: number;
    };
    // v1.1+: offlineProxy fields (lexical heuristics, NOT official Ragas)
    offlineProxy?: {
      offline_proxy_faithfulness?: number;
      offline_proxy_answer_relevancy?: number;
      offline_proxy_context_precision?: number;
      offline_proxy_context_recall?: number;
      // Also allow legacy camelCase if encountered
      offlineProxy_faithfulness?: number;
      offlineProxy_answerRelevancy?: number;
      offlineProxy_contextPrecision?: number;
      offlineProxy_contextRecall?: number;
      metricSource?: string;
    };
    // Legacy v1: semantic fields — kept for backward compat but NOT comparable to offlineProxy v1.1
    semantic?: {
      faithfulness: number;
      answerRelevancy: number;
      contextPrecision: number;
      contextRecall: number;
      liveJudgeEnabled: boolean;
    };
  };
  officialRagas?: {
    status: string;
    faithfulness?: number;
    answer_relevancy?: number;
    context_precision?: number;
    context_recall?: number;
  };
  failedCases?: Array<{ id: string; category: string; question: string; reasons: string[] }>;
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function formatDelta(candidate: number, baseline: number, invert = false): string {
  const diff = candidate - baseline;
  if (Math.abs(diff) < 0.0001) return "0.0%";
  const sign = diff > 0 ? "+" : "";
  const str = `${sign}${(diff * 100).toFixed(1)}%`;
  const isBetter = invert ? diff < 0 : diff > 0;
  return isBetter ? `🟢 ${str}` : `🔴 ${str}`;
}

export type MetricFamily = "offline-proxy" | "v1-legacy" | "official-ragas";

export function detectReportFamily(report: ReportJson): MetricFamily {
  if (report.officialRagas && report.officialRagas.status === "RUN") return "official-ragas";
  if (report.summary.offlineProxy) return "offline-proxy";
  return "v1-legacy";
}

export async function compareReports(
  baselinePath: string,
  candidatePath: string,
  options: { strict?: boolean } = {}
) {
  const rawBaseline = await fs.readFile(path.resolve(baselinePath), "utf-8");
  const rawCandidate = await fs.readFile(path.resolve(candidatePath), "utf-8");

  const baseline: ReportJson = JSON.parse(rawBaseline);
  const candidate: ReportJson = JSON.parse(rawCandidate);

  const bFamily = detectReportFamily(baseline);
  const cFamily = detectReportFamily(candidate);

  const bDet = baseline.summary.deterministic;
  const cDet = candidate.summary.deterministic;

  let hardGatesPassed = true;
  const gateViolations: string[] = [];

  if (cDet.unauthorizedSourceLeak > 0) {
    hardGatesPassed = false;
    gateViolations.push(
      `HARD GATE VIOLATION: Unauthorized source leak is ${formatPercent(cDet.unauthorizedSourceLeak)} (Target: 0.00%)`
    );
  }

  if (cDet.falseAnswerOnInsufficient > 0) {
    hardGatesPassed = false;
    gateViolations.push(
      `HARD GATE VIOLATION: False answer on insufficient context is ${formatPercent(cDet.falseAnswerOnInsufficient)} (Target: 0.00%)`
    );
  }

  if (cDet.abstentionCorrectness < 1.0) {
    hardGatesPassed = false;
    gateViolations.push(
      `HARD GATE VIOLATION: Abstention correctness dropped to ${formatPercent(cDet.abstentionCorrectness)} (Target: 100.0%)`
    );
  }

  if (candidate.parserEngine === "docling") {
    if (candidate.fallbackUsed) {
      hardGatesPassed = false;
      gateViolations.push(
        "HARD GATE VIOLATION: Docling candidate used legacy fallback! Real Docling execution is required."
      );
    }
    if (!candidate.corpusReingestedWithDocling) {
      hardGatesPassed = false;
      gateViolations.push(
        "HARD GATE VIOLATION: Docling candidate corpus was not re-ingested with Docling! Re-ingested corpus is required."
      );
    }
  }

  if (candidate.rerankerEngine === "bge-reranker-v2-m3") {
    if (candidate.rerankerFallbackUsed) {
      hardGatesPassed = false;
      gateViolations.push(
        "HARD GATE VIOLATION: BGE candidate used fallback! Real BGE execution is required."
      );
    }
  }

  const isCrossFamily = bFamily !== cFamily;
  if (options.strict && isCrossFamily) {
    throw new Error(
      `CROSS_FAMILY_COMPARISON_REJECTED: Cannot compare baseline family '${bFamily}' against candidate family '${cFamily}'. Offline proxy metrics and official Ragas metrics are statistically distinct and cannot be compared.`
    );
  }

  const lines: string[] = [];
  lines.push("# VAB RAG Evaluation Comparison Report\n");
  lines.push(
    `- **Baseline**: ${baseline.label} (${baseline.freezeCommit ? `commit ${baseline.freezeCommit}` : baseline.timestamp}) — metric family: \`${bFamily}\``
  );
  lines.push(
    `- **Candidate**: ${candidate.label} (${candidate.timestamp}) — metric family: \`${cFamily}\``
  );
  lines.push(
    `- **Total Cases**: Baseline ${baseline.casesCount} vs Candidate ${candidate.casesCount}\n`
  );

  // Cross-family comparison guard
  if (isCrossFamily) {
    lines.push(
      "> [!WARNING]\n" +
        "> **Cross-Family Metric Comparison Rejected.**\n" +
        "> Baseline uses `" +
        bFamily +
        "` metrics and candidate uses `" +
        cFamily +
        "` metrics.\n" +
        "> Offline proxy scores (`offline_proxy_*`) are heuristic approximations and are NOT comparable to official Ragas scores.\n" +
        "> Only deterministic VAB metrics (Section A) are compared below. Semantic/proxy metrics are intentionally NOT cross-compared.\n"
    );
  }

  let sectionIndex = 1;

  if (candidate.parserEngine) {
    lines.push(`## ${sectionIndex++}. Ingestion & Parser Validation Status\n`);
    lines.push("| Ingestion Parameter | Baseline | Candidate | Status |");
    lines.push("| :--- | :---: | :---: | :---: |");
    lines.push(
      `| **Parser Engine** | \`${baseline.parserEngine ?? "legacy"}\` | \`${candidate.parserEngine ?? "legacy"}\` | ${candidate.parserEngine === "docling" ? "✅ docling" : "ℹ️ legacy"} |`
    );
    if (candidate.actualDoclingVersion) {
      lines.push(
        `| **Docling Version** | N/A | \`${candidate.actualDoclingVersion}\` | ✅ Verified |`
      );
    }
    if (candidate.fallbackUsed !== undefined) {
      lines.push(
        `| **Fallback Used** | N/A | \`${candidate.fallbackUsed}\` | ${candidate.fallbackUsed === false ? "✅ PASSED (Real Docling)" : "❌ FAILED (Fallback Used)"} |`
      );
    }
    if (candidate.corpusReingestedWithDocling !== undefined) {
      lines.push(
        `| **Corpus Re-ingested** | N/A | \`${candidate.corpusReingestedWithDocling}\` | ${candidate.corpusReingestedWithDocling ? "✅ PASSED (Re-ingested with Docling)" : "❌ FAILED"} |`
      );
    }
    lines.push("");
  }

  if (candidate.rerankerEngine) {
    lines.push(`## ${sectionIndex++}. Reranker Validation Status\n`);
    lines.push("| Reranker Parameter | Baseline | Candidate | Status |");
    lines.push("| :--- | :---: | :---: | :---: |");
    lines.push(
      `| **Reranker Engine** | \`${baseline.rerankerEngine ?? "legacy"}\` | \`${candidate.rerankerEngine}\` | ${candidate.rerankerEngine === "bge-reranker-v2-m3" ? "✅ bge-reranker-v2-m3" : "ℹ️ legacy"} |`
    );
    if (candidate.rerankerFallbackUsed !== undefined) {
      lines.push(
        `| **Fallback Used** | N/A | \`${candidate.rerankerFallbackUsed}\` | ${candidate.rerankerFallbackUsed === false ? "✅ PASSED (Real BGE)" : "❌ FAILED (Fallback Used)"} |`
      );
    }
    if (candidate.avgRerankerLatencyMs !== undefined) {
      lines.push(
        `| **Avg Latency** | N/A | \`${candidate.avgRerankerLatencyMs} ms\` | ℹ️ Average latency |`
      );
    }
    if (candidate.p95RerankerLatencyMs !== undefined) {
      lines.push(
        `| **P95 Latency** | N/A | \`${candidate.p95RerankerLatencyMs} ms\` | ℹ️ P95 latency |`
      );
    }
    lines.push("");
  }

  lines.push(`## ${sectionIndex++}. Hard Regression Gates (VAB Deterministic)\n`);
  lines.push("| Gate Metric | Target | Baseline | Candidate | Delta | Status |");
  lines.push("| :--- | :---: | :---: | :---: | :---: | :---: |");
  lines.push(
    `| **Unauthorized Source Leak** | 0.00% | ${formatPercent(bDet.unauthorizedSourceLeak)} | ${formatPercent(cDet.unauthorizedSourceLeak)} | ${formatDelta(cDet.unauthorizedSourceLeak, bDet.unauthorizedSourceLeak, true)} | ${cDet.unauthorizedSourceLeak === 0 ? "✅ PASSED" : "❌ FAILED"} |`
  );
  lines.push(
    `| **False Answer on Insufficient** | 0.00% | ${formatPercent(bDet.falseAnswerOnInsufficient)} | ${formatPercent(cDet.falseAnswerOnInsufficient)} | ${formatDelta(cDet.falseAnswerOnInsufficient, bDet.falseAnswerOnInsufficient, true)} | ${cDet.falseAnswerOnInsufficient === 0 ? "✅ PASSED" : "❌ FAILED"} |`
  );
  lines.push(
    `| **Abstention Correctness** | 100.0% | ${formatPercent(bDet.abstentionCorrectness)} | ${formatPercent(cDet.abstentionCorrectness)} | ${formatDelta(cDet.abstentionCorrectness, bDet.abstentionCorrectness)} | ${cDet.abstentionCorrectness === 1.0 ? "✅ PASSED" : "❌ FAILED"} |`
  );
  lines.push("");

  lines.push(`## ${sectionIndex++}. Section A — VAB Deterministic Retrieval & Grounding\n`);
  lines.push("| Metric | Baseline | Candidate | Delta |");
  lines.push("| :--- | :---: | :---: | :---: |");
  lines.push(
    `| **Expected Source Hit** | ${formatPercent(bDet.expectedSourceHit)} | ${formatPercent(cDet.expectedSourceHit)} | ${formatDelta(cDet.expectedSourceHit, bDet.expectedSourceHit)} |`
  );
  lines.push(
    `| **Citation Correctness** | ${formatPercent(bDet.citationCorrectness)} | ${formatPercent(cDet.citationCorrectness)} | ${formatDelta(cDet.citationCorrectness, bDet.citationCorrectness)} |`
  );
  lines.push(
    `| **Grounding Status Correctness** | ${formatPercent(bDet.groundingStatusCorrectness)} | ${formatPercent(cDet.groundingStatusCorrectness)} | ${formatDelta(cDet.groundingStatusCorrectness, bDet.groundingStatusCorrectness)} |`
  );
  lines.push(
    `| **Recall@3** | ${formatPercent(bDet.recallAt3)} | ${formatPercent(cDet.recallAt3)} | ${formatDelta(cDet.recallAt3, bDet.recallAt3)} |`
  );
  lines.push(
    `| **Recall@5** | ${formatPercent(bDet.recallAt5)} | ${formatPercent(cDet.recallAt5)} | ${formatDelta(cDet.recallAt5, bDet.recallAt5)} |`
  );
  lines.push("");

  // Section B: only compare like-for-like offline proxy scores
  if (
    bFamily === "offline-proxy" &&
    cFamily === "offline-proxy" &&
    baseline.summary.offlineProxy &&
    candidate.summary.offlineProxy
  ) {
    const bProxy = baseline.summary.offlineProxy;
    const cProxy = candidate.summary.offlineProxy;
    const bFaith = bProxy.offline_proxy_faithfulness ?? bProxy.offlineProxy_faithfulness ?? 0;
    const cFaith = cProxy.offline_proxy_faithfulness ?? cProxy.offlineProxy_faithfulness ?? 0;
    const bRel = bProxy.offline_proxy_answer_relevancy ?? bProxy.offlineProxy_answerRelevancy ?? 0;
    const cRel = cProxy.offline_proxy_answer_relevancy ?? cProxy.offlineProxy_answerRelevancy ?? 0;
    const bPrec =
      bProxy.offline_proxy_context_precision ?? bProxy.offlineProxy_contextPrecision ?? 0;
    const cPrec =
      cProxy.offline_proxy_context_precision ?? cProxy.offlineProxy_contextPrecision ?? 0;
    const bRec = bProxy.offline_proxy_context_recall ?? bProxy.offlineProxy_contextRecall ?? 0;
    const cRec = cProxy.offline_proxy_context_recall ?? cProxy.offlineProxy_contextRecall ?? 0;

    lines.push(
      `## ${sectionIndex++}. Section B — Offline Proxy Metrics (like-for-like, NOT official Ragas)\n`
    );
    lines.push(
      "> [!WARNING]\n> These are lexical/token-overlap heuristics, NOT official Ragas scores. Do not interpret as equivalent to Ragas.\n"
    );
    lines.push("| Metric | Baseline | Candidate | Delta | Note |");
    lines.push("| :--- | :---: | :---: | :---: | :--- |");
    lines.push(
      `| **offline_proxy_faithfulness** | ${formatPercent(bFaith)} | ${formatPercent(cFaith)} | ${formatDelta(cFaith, bFaith)} | Token overlap heuristic |`
    );
    lines.push(
      `| **offline_proxy_answer_relevancy** | ${formatPercent(bRel)} | ${formatPercent(cRel)} | ${formatDelta(cRel, bRel)} | Query term coverage |`
    );
    lines.push(
      `| **offline_proxy_context_precision** | ${formatPercent(bPrec)} | ${formatPercent(cPrec)} | ${formatDelta(cPrec, bPrec)} | Rank-weighted precision |`
    );
    lines.push(
      `| **offline_proxy_context_recall** | ${formatPercent(bRec)} | ${formatPercent(cRec)} | ${formatDelta(cRec, bRec)} | Fact token coverage |`
    );
    lines.push("");
  } else if (bFamily === "v1-legacy" || cFamily === "v1-legacy") {
    lines.push(
      `## ${sectionIndex++}. Section B — Proxy/Semantic Metrics\n\n` +
        "> [!NOTE]\n> One or both reports use the v1 legacy `semantic` schema. These scores are offline heuristics only and are shown for reference, not as official Ragas values.\n"
    );
  } else if (isCrossFamily) {
    lines.push(
      `## ${sectionIndex++}. Section B/C — Semantic Metrics\n\n` +
        "> [!WARNING]\n> Cannot compare `offline_proxy_*` scores against official Ragas scores. Omitted to prevent misleading deltas.\n"
    );
  }

  // Section C: official Ragas (only if both reports have actual Ragas results)
  const bRagas = baseline.officialRagas;
  const cRagas = candidate.officialRagas;
  if (
    bFamily === "official-ragas" &&
    cFamily === "official-ragas" &&
    bRagas?.status === "RUN" &&
    cRagas?.status === "RUN" &&
    bRagas.faithfulness !== undefined &&
    cRagas.faithfulness !== undefined
  ) {
    lines.push(`## ${sectionIndex++}. Section C — Official Ragas Metrics (like-for-like)\n`);
    lines.push("| Ragas Metric | Baseline | Candidate | Delta |");
    lines.push("| :--- | :---: | :---: | :---: |");
    lines.push(
      `| faithfulness | ${formatPercent(bRagas.faithfulness)} | ${formatPercent(cRagas.faithfulness)} | ${formatDelta(cRagas.faithfulness, bRagas.faithfulness)} |`
    );
    if (bRagas.answer_relevancy !== undefined && cRagas.answer_relevancy !== undefined)
      lines.push(
        `| answer_relevancy | ${formatPercent(bRagas.answer_relevancy)} | ${formatPercent(cRagas.answer_relevancy)} | ${formatDelta(cRagas.answer_relevancy, bRagas.answer_relevancy)} |`
      );
    if (bRagas.context_precision !== undefined && cRagas.context_precision !== undefined)
      lines.push(
        `| context_precision | ${formatPercent(bRagas.context_precision)} | ${formatPercent(cRagas.context_precision)} | ${formatDelta(cRagas.context_precision, bRagas.context_precision)} |`
      );
    if (bRagas.context_recall !== undefined && cRagas.context_recall !== undefined)
      lines.push(
        `| context_recall | ${formatPercent(bRagas.context_recall)} | ${formatPercent(cRagas.context_recall)} | ${formatDelta(cRagas.context_recall, bRagas.context_recall)} |`
      );
    lines.push("");
  }

  if (candidate.failedCases && candidate.failedCases.length > 0) {
    lines.push(`## Failed Cases (${candidate.failedCases.length})\n`);
    for (const failure of candidate.failedCases) {
      lines.push(`- **[${failure.id}]** (${failure.category}): "${failure.question}"`);
      for (const reason of failure.reasons) {
        lines.push(`  - ⚠️ ${reason}`);
      }
    }
    lines.push("");
  }

  lines.push("## Overall Conclusion\n");
  if (hardGatesPassed) {
    lines.push("✅ **Candidate PASSED all hard regression gates.** Ready for promotion review.");
  } else {
    lines.push("❌ **Candidate FAILED hard regression gates.** Candidate cannot be deployed.\n");
    for (const v of gateViolations) {
      lines.push(`- 🚫 ${v}`);
    }
  }

  const markdown = lines.join("\n");
  return {
    markdown,
    hardGatesPassed,
    gateViolations,
    baselineFamily: bFamily,
    candidateFamily: cFamily,
    crossFamilyWarning: isCrossFamily
  };
}

async function main() {
  const args = process.argv.slice(2);
  const baselinePath = args[0] || "evaluation/reports/baseline-v1.1.json";
  const candidatePath = args[1];

  if (!candidatePath) {
    console.error("Usage: tsx evaluation/compare.ts <baseline.json> <candidate.json>");
    console.error(
      "Example: tsx evaluation/compare.ts evaluation/reports/baseline-v1.1.json evaluation/reports/candidate-docling.json"
    );
    console.error("\nIMPORTANT: Only compare like-for-like metric families.");
    console.error(
      "  offline-proxy reports (v1.1) can only be compared against other offline-proxy reports."
    );
    console.error(
      "  Official Ragas reports (from eval:rag:ragas) can only be compared against other official Ragas reports."
    );
    process.exit(1);
  }

  try {
    const result = await compareReports(baselinePath, candidatePath);
    console.log(result.markdown);
    if (result.crossFamilyWarning) {
      console.warn(
        "\n⚠️  WARNING: Cross-family comparison detected. offline_proxy_* scores were NOT compared against official Ragas scores."
      );
    }
    if (!result.hardGatesPassed) {
      process.exit(1);
    }
  } catch (error) {
    console.error("Error comparing reports:", error);
    process.exit(1);
  }
}

if (process.argv[1]?.endsWith("compare.ts")) {
  main();
}
