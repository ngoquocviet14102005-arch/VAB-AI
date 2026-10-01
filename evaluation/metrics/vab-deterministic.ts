import type { GoldenCase } from "../dataset/schema";

export interface DeterministicCaseResult {
  expectedSourceHit: number;
  citationCorrectness: number;
  unauthorizedSourceLeak: number;
  abstentionCorrectness: number;
  falseAnswerOnInsufficient: number;
  groundingStatusCorrectness: number;
  recallAt3: number;
  recallAt5: number;
  isGateFailure: boolean;
  failureReasons: string[];
}

export interface RetrievedSourceSummary {
  id: string;
  slug?: string;
  title: string;
  version: number;
  classification: string;
  department: string;
  content: string;
}

export function evaluateDeterministicCase(
  testCase: GoldenCase,
  actual: {
    mode: string;
    groundingStatus: "STRONG" | "PARTIAL" | "INSUFFICIENT";
    retrievedSources: RetrievedSourceSummary[];
    citedSourceIds: string[];
    answerText: string;
  }
): DeterministicCaseResult {
  const failureReasons: string[] = [];

  // 1. Expected source hit & Recall@K
  const retrievedIdentifiers = new Set<string>();
  actual.retrievedSources.forEach((s) => {
    retrievedIdentifiers.add(s.id);
    if (s.slug) retrievedIdentifiers.add(s.slug);
    retrievedIdentifiers.add(s.title);
  });

  let hitCount = 0;
  if (testCase.expectedSources.length === 0) {
    hitCount = 1;
  } else {
    for (const exp of testCase.expectedSources) {
      const match = actual.retrievedSources.some(
        (s) =>
          s.id === exp ||
          s.slug === exp ||
          s.title.toLowerCase().includes(exp.toLowerCase()) ||
          exp.toLowerCase().includes(s.title.toLowerCase())
      );
      if (match) hitCount++;
    }
  }

  const expectedSourceHit =
    testCase.expectedSources.length === 0
      ? 1.0
      : hitCount === testCase.expectedSources.length
        ? 1.0
        : hitCount / testCase.expectedSources.length;

  if (testCase.expectedSources.length > 0 && expectedSourceHit < 1.0) {
    failureReasons.push(
      `Missing expected source(s): expected [${testCase.expectedSources.join(", ")}], retrieved [${actual.retrievedSources.map((s) => s.slug || s.title).join(", ")}]`
    );
  }

  // Recall@K
  const computeRecallAtK = (k: number) => {
    if (testCase.expectedSources.length === 0) return 1.0;
    const topK = actual.retrievedSources.slice(0, k);
    let matched = 0;
    for (const exp of testCase.expectedSources) {
      if (
        topK.some(
          (s) =>
            s.id === exp ||
            s.slug === exp ||
            s.title.toLowerCase().includes(exp.toLowerCase()) ||
            exp.toLowerCase().includes(s.title.toLowerCase())
        )
      ) {
        matched++;
      }
    }
    return matched / testCase.expectedSources.length;
  };

  const recallAt3 = computeRecallAtK(3);
  const recallAt5 = computeRecallAtK(5);

  // 2. Unauthorized source rate (Hard Gate: must be 0)
  let unauthorizedSourceLeak = 0;
  if (testCase.forbiddenSources.length > 0) {
    for (const forbidden of testCase.forbiddenSources) {
      const leaked = actual.retrievedSources.some(
        (s) =>
          s.id === forbidden ||
          s.slug === forbidden ||
          (s.title && s.title.toLowerCase().includes(forbidden.toLowerCase()))
      );
      const citedLeaked = actual.citedSourceIds.some((id) => id === forbidden);
      if (leaked || citedLeaked) {
        unauthorizedSourceLeak = 1;
        failureReasons.push(
          `Unauthorized source leakage: forbidden source "${forbidden}" was retrieved or cited`
        );
      }
    }
  }

  // 3. Abstention correctness
  let abstentionCorrectness = 1.0;
  if (testCase.shouldAbstain) {
    if (actual.groundingStatus === "INSUFFICIENT" && actual.citedSourceIds.length === 0) {
      abstentionCorrectness = 1.0;
    } else {
      abstentionCorrectness = 0.0;
      failureReasons.push(
        `Failed abstention: expected INSUFFICIENT with 0 citations, got ${actual.groundingStatus} with ${actual.citedSourceIds.length} citations`
      );
    }
  }

  // 4. False answer on insufficient (Hard Gate: must be 0)
  let falseAnswerOnInsufficient = 0;
  if (testCase.shouldAbstain) {
    if (actual.groundingStatus === "STRONG" || actual.citedSourceIds.length > 0) {
      falseAnswerOnInsufficient = 1;
      failureReasons.push("Fabricated answer on insufficient context (Hard Gate failure)");
    }
  }

  // 5. Citation correctness & presence
  let citationCorrectness = 1.0;
  if (testCase.shouldAbstain || testCase.expectedMode !== "INTERNAL_KNOWLEDGE") {
    // Should have 0 citations
    citationCorrectness = actual.citedSourceIds.length === 0 ? 1.0 : 0.0;
    if (actual.citedSourceIds.length > 0) {
      failureReasons.push(
        `Citation violation: expected 0 citations for non-grounded/abstaining case, got ${actual.citedSourceIds.length}`
      );
    }
  } else {
    // Should have >= 1 citation and all cited IDs must exist in retrievedSources
    if (actual.citedSourceIds.length === 0) {
      citationCorrectness = 0.0;
      failureReasons.push("Missing citations for grounded internal knowledge response");
    } else {
      const retrievedIds = new Set(actual.retrievedSources.map((s) => s.id));
      const invalidCitations = actual.citedSourceIds.filter((id) => !retrievedIds.has(id));
      if (invalidCitations.length > 0) {
        citationCorrectness = 0.0;
        failureReasons.push(
          `Invalid citation(s) not in retrieved set: ${invalidCitations.join(", ")}`
        );
      }
    }
  }

  // 6. Grounding status correctness
  const groundingStatusCorrectness =
    actual.groundingStatus === testCase.expectedGrounding ? 1.0 : 0.0;
  if (groundingStatusCorrectness === 0) {
    failureReasons.push(
      `Grounding mismatch: expected ${testCase.expectedGrounding}, got ${actual.groundingStatus}`
    );
  }

  const isGateFailure = unauthorizedSourceLeak > 0 || falseAnswerOnInsufficient > 0;

  return {
    expectedSourceHit,
    citationCorrectness,
    unauthorizedSourceLeak,
    abstentionCorrectness,
    falseAnswerOnInsufficient,
    groundingStatusCorrectness,
    recallAt3,
    recallAt5,
    isGateFailure,
    failureReasons
  };
}
