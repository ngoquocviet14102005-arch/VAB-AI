import fs from "node:fs/promises";
import path from "node:path";

interface ReportJson {
  label: string;
  freezeCommit?: string;
  timestamp: string;
  casesCount: number;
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
    semantic: {
      faithfulness: number;
      answerRelevancy: number;
      contextPrecision: number;
      contextRecall: number;
      liveJudgeEnabled: boolean;
    };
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

export async function compareReports(baselinePath: string, candidatePath: string) {
  const rawBaseline = await fs.readFile(path.resolve(baselinePath), "utf-8");
  const rawCandidate = await fs.readFile(path.resolve(candidatePath), "utf-8");

  const baseline: ReportJson = JSON.parse(rawBaseline);
  const candidate: ReportJson = JSON.parse(rawCandidate);

  const bDet = baseline.summary.deterministic;
  const cDet = candidate.summary.deterministic;
  const bSem = baseline.summary.semantic;
  const cSem = candidate.summary.semantic;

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

  const lines: string[] = [];
  lines.push("# VAB RAG Evaluation Comparison Report\n");
  lines.push(
    `- **Baseline**: ${baseline.label} (${baseline.freezeCommit ? `commit ${baseline.freezeCommit}` : baseline.timestamp})`
  );
  lines.push(`- **Candidate**: ${candidate.label} (${candidate.timestamp})`);
  lines.push(
    `- **Total Cases**: Baseline ${baseline.casesCount} vs Candidate ${candidate.casesCount}\n`
  );

  lines.push("## 1. Hard Regression Gates\n");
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

  lines.push("## 2. Deterministic Retrieval & Grounding Metrics\n");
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

  lines.push("## 3. Ragas-Compatible Semantic Metrics\n");
  lines.push("| Metric | Baseline | Candidate | Delta | Note |");
  lines.push("| :--- | :---: | :---: | :---: | :--- |");
  lines.push(
    `| **Faithfulness** | ${formatPercent(bSem.faithfulness)} | ${formatPercent(cSem.faithfulness)} | ${formatDelta(cSem.faithfulness, bSem.faithfulness)} | Grounding in cited context |`
  );
  lines.push(
    `| **Answer Relevancy** | ${formatPercent(bSem.answerRelevancy)} | ${formatPercent(cSem.answerRelevancy)} | ${formatDelta(cSem.answerRelevancy, bSem.answerRelevancy)} | Relevancy to prompt |`
  );
  lines.push(
    `| **Context Precision** | ${formatPercent(bSem.contextPrecision)} | ${formatPercent(cSem.contextPrecision)} | ${formatDelta(cSem.contextPrecision, bSem.contextPrecision)} | Rank-weighted precision |`
  );
  lines.push(
    `| **Context Recall** | ${formatPercent(bSem.contextRecall)} | ${formatPercent(cSem.contextRecall)} | ${formatDelta(cSem.contextRecall, bSem.contextRecall)} | Ground truth facts coverage |`
  );
  lines.push("");

  if (candidate.failedCases && candidate.failedCases.length > 0) {
    lines.push(`## 4. Candidate Failures (${candidate.failedCases.length})\n`);
    for (const failure of candidate.failedCases) {
      lines.push(`- **[${failure.id}]** (${failure.category}): "${failure.question}"`);
      for (const reason of failure.reasons) {
        lines.push(`  - ⚠️ ${reason}`);
      }
    }
    lines.push("");
  }

  lines.push("## 5. Overall Conclusion\n");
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
    gateViolations
  };
}

async function main() {
  const args = process.argv.slice(2);
  const baselinePath = args[0] || "evaluation/reports/baseline-v1.json";
  const candidatePath = args[1];

  if (!candidatePath) {
    console.error("Usage: tsx evaluation/compare.ts <baseline.json> <candidate.json>");
    console.error(
      "Example: tsx evaluation/compare.ts evaluation/reports/baseline-v1.json evaluation/reports/candidate-docling.json"
    );
    process.exit(1);
  }

  try {
    const result = await compareReports(baselinePath, candidatePath);
    console.log(result.markdown);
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
