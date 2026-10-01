import fs from 'node:fs';
import path from 'node:path';
import { rerankerBenchmarkDataset } from './benchmark-dataset';
import { getRerankerAdapter, isBgeAvailable } from '../../src/modules/rag/infrastructure/bge-reranker';
import type { Source } from '../../src/modules/rag/application/answer';

function mockSourceFromCandidate(candidate: any): Source {
  // Give a simple score based on array position to simulate initial retrieval ranking
  // We'll just assign a generic score for the initial mock retrieval
  return {
    id: candidate.id,
    content: candidate.content,
    score: 0.5, // Dummy score
    documentId: 'doc', documentVersionId: 'v1', version: 1, classification: 'internal', status: 'published', metadata: {
      type: candidate.documentType,
      classification: 'internal',
    },
    title: `Doc ${candidate.id}`,
  };
}

function calculateMRR(rankedIds: string[], relevantIds: string[]): number {
  for (let i = 0; i < rankedIds.length; i++) {
    if (relevantIds.includes(rankedIds[i])) {
      return 1 / (i + 1);
    }
  }
  return 0;
}

function calculateHitAtK(rankedIds: string[], relevantIds: string[], k: number): number {
  const topK = rankedIds.slice(0, k);
  return topK.some(id => relevantIds.includes(id)) ? 1 : 0;
}

function calculateNDCGAtK(rankedIds: string[], relevantIds: string[], k: number): number {
  let dcg = 0;
  for (let i = 0; i < Math.min(k, rankedIds.length); i++) {
    if (relevantIds.includes(rankedIds[i])) {
      dcg += 1 / Math.log2(i + 2); // i is 0-indexed, so i+2 gives log2(2) for rank 1
    }
  }
  
  // Ideal DCG (all relevant items at the top)
  let idcg = 0;
  const numRelevant = Math.min(k, relevantIds.length);
  for (let i = 0; i < numRelevant; i++) {
    idcg += 1 / Math.log2(i + 2);
  }
  
  return idcg > 0 ? dcg / idcg : 0;
}

async function runBenchmark() {
  console.log("Starting Reranker Benchmark...");
  
  const bgeStatus = await isBgeAvailable();
  console.log(`BGE Model Available: ${bgeStatus.available}`);
  if (!bgeStatus.available) {
    console.log(`Reason: ${bgeStatus.reason}`);
  }

  const legacyAdapter = getRerankerAdapter('legacy');
  const bgeAdapter = getRerankerAdapter(bgeStatus.available ? 'bge' : 'legacy');
  
  const results = [];
  
  for (const testCase of rerankerBenchmarkDataset) {
    console.log(`Processing case: ${testCase.id}`);
    
    // Simulate initial retrieval by just using the candidates as sources
    // We reverse the candidates or shuffle them slightly to give a bad initial rank
    // Actually, just pass them in order, the legacy adapter uses DeterministicReranker
    // which just sorts by score. Let's make the first candidate have the lowest score
    // to simulate a bad initial ranking.
    const sources = testCase.candidates.map((c, i) => {
      const source = mockSourceFromCandidate(c);
      // Give relevant items LOWER initial scores to test if reranker can fix it
      source.score = c.relevant ? 0.1 : 0.9 - (i * 0.1); 
      return source;
    });

    const legacyResult = await legacyAdapter.rerank(testCase.query, sources);
    const legacyRankedIds = legacyResult.rankedSources.map(s => s.id);
    
    const bgeResult = await bgeAdapter.rerank(testCase.query, sources);
    const bgeRankedIds = bgeResult.rankedSources.map(s => s.id);

    const legacyMRR = calculateMRR(legacyRankedIds, testCase.expectedRelevantIds);
    const bgeMRR = calculateMRR(bgeRankedIds, testCase.expectedRelevantIds);
    
    const legacyRankBefore = legacyRankedIds.findIndex(id => testCase.expectedRelevantIds.includes(id)) + 1;
    const bgeRankAfter = bgeRankedIds.findIndex(id => testCase.expectedRelevantIds.includes(id)) + 1;

    results.push({
      id: testCase.id,
      query: testCase.query,
      legacy: {
        mrr: legacyMRR,
        hit1: calculateHitAtK(legacyRankedIds, testCase.expectedRelevantIds, 1),
        hit3: calculateHitAtK(legacyRankedIds, testCase.expectedRelevantIds, 3),
        ndcg3: calculateNDCGAtK(legacyRankedIds, testCase.expectedRelevantIds, 3),
        latency: legacyResult.latencyMs,
        firstRelevantRank: legacyRankBefore > 0 ? legacyRankBefore : -1
      },
      bge: {
        mrr: bgeMRR,
        hit1: calculateHitAtK(bgeRankedIds, testCase.expectedRelevantIds, 1),
        hit3: calculateHitAtK(bgeRankedIds, testCase.expectedRelevantIds, 3),
        ndcg3: calculateNDCGAtK(bgeRankedIds, testCase.expectedRelevantIds, 3),
        latency: bgeResult.latencyMs,
        firstRelevantRank: bgeRankAfter > 0 ? bgeRankAfter : -1
      }
    });
  }

  // Calculate averages
  const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
  
  const summary = {
    mode: bgeStatus.available ? "Real BGE Model" : "Offline / Legacy Fallback",
    totalCases: results.length,
    legacyAvg: {
      mrr: avg(results.map(r => r.legacy.mrr)),
      hit1: avg(results.map(r => r.legacy.hit1)),
      hit3: avg(results.map(r => r.legacy.hit3)),
      ndcg3: avg(results.map(r => r.legacy.ndcg3)),
    },
    bgeAvg: {
      mrr: avg(results.map(r => r.bge.mrr)),
      hit1: avg(results.map(r => r.bge.hit1)),
      hit3: avg(results.map(r => r.bge.hit3)),
      ndcg3: avg(results.map(r => r.bge.ndcg3)),
      latency: avg(results.map(r => r.bge.latency)),
    }
  };

  // Generate Markdown report
  let md = `# Reranker Benchmark Comparison\n\n`;
  md += `**Execution Mode**: ${summary.mode}\n`;
  md += `**Total Cases**: ${summary.totalCases}\n\n`;
  
  md += `## Summary Metrics\n\n`;
  md += `| Metric | Legacy (Deterministic) | BGE (v2-m3) |\n`;
  md += `|---|---|---|\n`;
  md += `| MRR | ${summary.legacyAvg.mrr.toFixed(3)} | ${summary.bgeAvg.mrr.toFixed(3)} |\n`;
  md += `| Hit@1 | ${summary.legacyAvg.hit1.toFixed(3)} | ${summary.bgeAvg.hit1.toFixed(3)} |\n`;
  md += `| Hit@3 | ${summary.legacyAvg.hit3.toFixed(3)} | ${summary.bgeAvg.hit3.toFixed(3)} |\n`;
  md += `| nDCG@3 | ${summary.legacyAvg.ndcg3.toFixed(3)} | ${summary.bgeAvg.ndcg3.toFixed(3)} |\n`;
  if (bgeStatus.available) {
    md += `| Avg Latency | - | ${summary.bgeAvg.latency.toFixed(1)} ms |\n`;
  }
  md += `\n## Case Details\n\n`;
  md += `| Case ID | Legacy Rank | BGE Rank | BGE Hit@1 |\n`;
  md += `|---|---|---|---|\n`;
  
  for (const r of results) {
    const legacyRankStr = r.legacy.firstRelevantRank > 0 ? r.legacy.firstRelevantRank.toString() : 'None';
    const bgeRankStr = r.bge.firstRelevantRank > 0 ? r.bge.firstRelevantRank.toString() : 'None';
    md += `| ${r.id} | ${legacyRankStr} | ${bgeRankStr} | ${r.bge.hit1 === 1 ? '✅' : '❌'} |\n`;
  }

  const reportsDir = path.resolve(process.cwd(), 'evaluation/reports');
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }
  
  const reportPath = path.join(reportsDir, 'reranker-comparison.md');
  fs.writeFileSync(reportPath, md);
  
  console.log(`\nBenchmark complete. Report written to ${reportPath}`);
  console.log(`BGE MRR: ${summary.bgeAvg.mrr.toFixed(3)}`);
}

runBenchmark().catch(console.error);

