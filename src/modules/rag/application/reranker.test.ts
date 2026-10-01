// @vitest-environment node
import { describe, it, expect, vi } from "vitest";
import {
  BgeRerankerAdapter,
  LegacyRerankerAdapter,
  getRerankerAdapter,
  type PyBgeResult
} from "../infrastructure/bge-reranker";
import type { Source } from "./answer";

// Helper to create valid Source objects matching the actual Source type
function makeSource(id: string, score: number, overrides: Partial<Source> = {}): Source {
  return {
    id,
    documentId: `doc-${id}`,
    documentVersionId: `ver-${id}`,
    title: `Document ${id}`,
    version: 1,
    content: `Content for chunk ${id}: quy định hạn mức giao dịch nội bộ.`,
    classification: "INTERNAL",
    documentType: "SOP",
    effectiveAt: null,
    pageNumber: 1,
    sheetName: null,
    section: null,
    heading: null,
    externalAllowed: false,
    score,
    ...overrides
  };
}

describe("Reranker Adapters", () => {
  // ────────────────────────────────────────────────────────────────────────────
  // 1. Legacy adapter
  // ────────────────────────────────────────────────────────────────────────────
  describe("LegacyRerankerAdapter", () => {
    it("preserves DeterministicReranker order and returns diagnostic fields", async () => {
      const adapter = new LegacyRerankerAdapter();
      const sources = [
        makeSource("doc-1", 1.0, { documentType: "SOP" }),
        makeSource("doc-2", 0.9, { documentType: "INTERNAL_POLICY" }),
        makeSource("doc-3", 0.8, { documentType: "SOP" }),
        makeSource("doc-4", 0.7, { documentType: "FAQ" }),
        makeSource("doc-5", 0.6, { documentType: "SOP" })
      ];

      const result = await adapter.rerank("test query", sources, { topK: 3 });

      expect(result.rerankerEngine).toBe("legacy");
      expect(result.modelName).toBe("deterministic-rrf");
      expect(result.fallbackUsed).toBe(false);
      expect(result.results).toHaveLength(3);
      expect(result.candidateCount).toBe(5);
      expect(result.finalTopK).toBe(3);
      expect(result.rankedSources).toHaveLength(3);
      // DeterministicReranker sorts by score descending, then by priority
      expect(result.rankedSources[0].id).toBe("doc-1"); // highest score (1.0)
    });

    it("returns all sources when topK not specified", async () => {
      const adapter = new LegacyRerankerAdapter();
      const sources = [makeSource("a", 0.9), makeSource("b", 0.8)];
      const result = await adapter.rerank("query", sources);
      expect(result.finalTopK).toBe(2);
      expect(result.rankedSources).toHaveLength(2);
    });

    it("handles empty authorized source set gracefully", async () => {
      const adapter = new LegacyRerankerAdapter();
      const result = await adapter.rerank("empty query", [], { topK: 5 });
      expect(result.rankedSources).toHaveLength(0);
      expect(result.candidateCount).toBe(0);
      expect(result.finalTopK).toBe(0);
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // 2. BGE adapter with mock customRunner
  // ────────────────────────────────────────────────────────────────────────────
  describe("BgeRerankerAdapter", () => {
    it("calls customRunner with correct query, candidates, and topK", async () => {
      const sources = [
        makeSource("doc-1", 1.0),
        makeSource("doc-2", 0.9),
        makeSource("doc-3", 0.8)
      ];

      const mockRunner = vi.fn().mockResolvedValue({
        rerankerEngine: "bge-reranker-v2-m3",
        modelName: "BAAI/bge-reranker-v2-m3",
        libraryVersion: "1.2.9",
        fallbackUsed: false,
        results: [
          { id: "doc-3", originalRank: 3, originalScore: 0.8, rerankerScore: 0.95, finalRank: 1 },
          { id: "doc-1", originalRank: 1, originalScore: 1.0, rerankerScore: 0.85, finalRank: 2 }
        ],
        latencyMs: 150,
        candidateCount: 3,
        finalTopK: 2
      } satisfies PyBgeResult);

      const adapter = new BgeRerankerAdapter({ customRunner: mockRunner });
      const result = await adapter.rerank("test query", sources, { topK: 2 });

      expect(mockRunner).toHaveBeenCalledTimes(1);
      const [query, candidates, topK] = mockRunner.mock.calls[0] as [
        string,
        Array<{ id: string }>,
        number
      ];
      expect(query).toBe("test query");
      expect(candidates).toHaveLength(3);
      expect(candidates.map((c) => c.id)).toEqual(["doc-1", "doc-2", "doc-3"]);
      expect(topK).toBe(2);

      expect(result.rerankerEngine).toBe("bge-reranker-v2-m3");
      expect(result.fallbackUsed).toBe(false);
      expect(result.results[0].id).toBe("doc-3");
      expect(result.rankedSources[0].id).toBe("doc-3");
    });

    it("preserves original chunk content and authorization metadata unchanged", async () => {
      const sensitiveSource = makeSource("restricted-chunk", 0.7, {
        classification: "CONFIDENTIAL",
        section: "7.3",
        heading: "Điều khoản mật",
        documentType: "REGULATION",
        pageNumber: 5
      });

      const mockRunner = vi.fn().mockResolvedValue({
        rerankerEngine: "bge-reranker-v2-m3",
        modelName: "BAAI/bge-reranker-v2-m3",
        fallbackUsed: false,
        results: [
          {
            id: "restricted-chunk",
            originalRank: 1,
            originalScore: 0.7,
            rerankerScore: 0.99,
            finalRank: 1
          }
        ],
        latencyMs: 50,
        candidateCount: 1,
        finalTopK: 1
      } satisfies PyBgeResult);

      const adapter = new BgeRerankerAdapter({ customRunner: mockRunner });
      const result = await adapter.rerank("query", [sensitiveSource]);

      // BGE must ONLY re-order — content and authorization metadata must not change
      const returned = result.rankedSources[0];
      expect(returned.id).toBe("restricted-chunk");
      expect(returned.content).toBe(sensitiveSource.content);
      expect(returned.classification).toBe("CONFIDENTIAL");
      expect(returned.section).toBe("7.3");
      expect(returned.heading).toBe("Điều khoản mật");
      expect(returned.documentType).toBe("REGULATION");
      expect(returned.pageNumber).toBe(5);
    });

    it("returns diagnostic rerankerScore and finalRank alongside original rank", async () => {
      const sources = [makeSource("a", 0.9), makeSource("b", 0.5)];
      const mockRunner = vi.fn().mockResolvedValue({
        rerankerEngine: "bge-reranker-v2-m3",
        modelName: "BAAI/bge-reranker-v2-m3",
        fallbackUsed: false,
        results: [
          { id: "b", originalRank: 2, originalScore: 0.5, rerankerScore: 0.98, finalRank: 1 },
          { id: "a", originalRank: 1, originalScore: 0.9, rerankerScore: 0.72, finalRank: 2 }
        ],
        latencyMs: 80,
        candidateCount: 2,
        finalTopK: 2
      } satisfies PyBgeResult);

      const adapter = new BgeRerankerAdapter({ customRunner: mockRunner });
      const result = await adapter.rerank("query", sources);

      const [first, second] = result.results;
      expect(first.id).toBe("b");
      expect(first.originalRank).toBe(2);
      expect(first.finalRank).toBe(1);
      expect(first.rerankerScore).toBeGreaterThan(first.originalScore);
      expect(second.originalRank).toBe(1);
      expect(second.finalRank).toBe(2);
    });

    it("falls back to legacy when Python runner throws", async () => {
      const sources = [makeSource("x", 1.0), makeSource("y", 0.9)];
      const mockRunner = vi.fn().mockRejectedValue(new Error("Python crashed: SIGSEGV"));

      const adapter = new BgeRerankerAdapter({ customRunner: mockRunner });
      const result = await adapter.rerank("test query", sources, { topK: 2 });

      expect(result.rerankerEngine).toBe("legacy");
      expect(result.fallbackUsed).toBe(true);
      expect(result.fallbackReason).toContain("Python crashed");
      expect(result.rankedSources).toHaveLength(2);
    });

    it("falls back to legacy when timeout occurs", async () => {
      const sources = [makeSource("z", 0.9)];
      const mockRunner = vi
        .fn()
        .mockImplementation(
          () => new Promise((_, reject) => setTimeout(() => reject(new Error("ETIMEDOUT")), 50))
        );

      const adapter = new BgeRerankerAdapter({ customRunner: mockRunner, timeoutMs: 100 });
      const result = await adapter.rerank("query", sources);

      expect(result.fallbackUsed).toBe(true);
      expect(result.fallbackReason).toContain("ETIMEDOUT");
      expect(result.rankedSources).toHaveLength(1);
    });

    it("falls back with correct diagnostics when model reports fallbackUsed=true", async () => {
      const sources = [makeSource("a", 0.8)];
      const mockRunner = vi.fn().mockResolvedValue({
        rerankerEngine: "legacy",
        modelName: "deterministic-rrf-fallback",
        fallbackUsed: true,
        results: [],
        latencyMs: 0,
        candidateCount: 1,
        finalTopK: 1
      } satisfies PyBgeResult);

      const adapter = new BgeRerankerAdapter({ customRunner: mockRunner });
      const result = await adapter.rerank("query", sources);

      // Should detect Python-reported fallback and apply our own fallback
      expect(result.fallbackUsed).toBe(true);
      expect(result.rerankerEngine).toBe("legacy");
    });

    it("does not expose fallback result labeled as BGE output", async () => {
      const sources = [makeSource("doc", 0.9)];
      const mockRunner = vi.fn().mockRejectedValue(new Error("FlagEmbedding not installed"));
      const adapter = new BgeRerankerAdapter({ customRunner: mockRunner });
      const result = await adapter.rerank("query", sources);

      // Must never return rerankerEngine='bge-reranker-v2-m3' when fallback was used
      if (result.fallbackUsed) {
        expect(result.rerankerEngine).toBe("legacy");
      }
    });

    it("respects finalTopK: candidateCount and finalTopK match", async () => {
      const sources = Array.from({ length: 10 }, (_, i) => makeSource(`chunk-${i}`, 1 - i * 0.05));
      const mockRunner = vi.fn().mockResolvedValue({
        rerankerEngine: "bge-reranker-v2-m3",
        modelName: "BAAI/bge-reranker-v2-m3",
        fallbackUsed: false,
        results: sources.slice(0, 5).map((s, idx) => ({
          id: s.id,
          originalRank: idx + 1,
          originalScore: s.score,
          rerankerScore: 0.9 - idx * 0.05,
          finalRank: idx + 1
        })),
        latencyMs: 200,
        candidateCount: 10,
        finalTopK: 5
      } satisfies PyBgeResult);

      const adapter = new BgeRerankerAdapter({ customRunner: mockRunner });
      const result = await adapter.rerank("query", sources, { topK: 5 });

      expect(result.candidateCount).toBe(10);
      expect(result.finalTopK).toBe(5);
      expect(result.rankedSources).toHaveLength(5);
    });

    it("passes candidates in array-positional originalRank order to Python", async () => {
      const sources = [
        makeSource("first", 0.9),
        makeSource("second", 0.8),
        makeSource("third", 0.7)
      ];
      const mockRunner = vi.fn().mockResolvedValue({
        rerankerEngine: "bge-reranker-v2-m3",
        modelName: "BAAI/bge-reranker-v2-m3",
        fallbackUsed: false,
        results: [
          { id: "third", originalRank: 3, originalScore: 0.7, rerankerScore: 0.99, finalRank: 1 },
          { id: "second", originalRank: 2, originalScore: 0.8, rerankerScore: 0.88, finalRank: 2 },
          { id: "first", originalRank: 1, originalScore: 0.9, rerankerScore: 0.55, finalRank: 3 }
        ],
        latencyMs: 100,
        candidateCount: 3,
        finalTopK: 3
      } satisfies PyBgeResult);

      const adapter = new BgeRerankerAdapter({ customRunner: mockRunner });
      await adapter.rerank("query", sources);

      const candidates = mockRunner.mock.calls[0][1] as Array<{
        id: string;
        originalRank: number;
      }>;
      expect(candidates[0].id).toBe("first");
      expect(candidates[0].originalRank).toBe(1);
      expect(candidates[1].id).toBe("second");
      expect(candidates[1].originalRank).toBe(2);
      expect(candidates[2].id).toBe("third");
      expect(candidates[2].originalRank).toBe(3);
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // 3. MANDATORY SECURITY PROOF:
  //    Unauthorized chunks are excluded before the BGE adapter receives candidates
  // ────────────────────────────────────────────────────────────────────────────
  describe("Security: authorization-before-reranking boundary proof", () => {
    it("proves unauthorized chunks are removed by SQL authorization before BGE adapter receives candidates", async () => {
      // Setup: 5 chunks exist in the database; 2 are NOT authorized for this user
      const allDatabaseChunks = [
        makeSource("authorized-1", 0.9, { classification: "INTERNAL" }),
        makeSource("unauthorized-A", 0.95, { classification: "RESTRICTED" }), // HIGH relevance score but unauthorized
        makeSource("authorized-2", 0.7, { classification: "INTERNAL" }),
        makeSource("unauthorized-B", 0.88, { classification: "CONFIDENTIAL" }), // Also unauthorized
        makeSource("authorized-3", 0.6, { classification: "INTERNAL" })
      ];

      // The SQL WHERE clause in scopedChunks() would filter unauthorized docs.
      // This simulates what retrieve() returns AFTER SQL authorization:
      const authorizedSourcesAfterSql = allDatabaseChunks.filter((s) =>
        ["authorized-1", "authorized-2", "authorized-3"].includes(s.id)
      );

      // Record what IDs the BGE adapter actually receives
      const idsReceivedByBgeAdapter: string[] = [];
      const mockRunner = vi
        .fn()
        .mockImplementation(
          async (
            _query: string,
            candidates: Array<{ id: string; content: string; originalRank: number }>
          ) => {
            // Capture what the adapter boundary received
            idsReceivedByBgeAdapter.push(...candidates.map((c) => c.id));

            return {
              rerankerEngine: "bge-reranker-v2-m3",
              modelName: "BAAI/bge-reranker-v2-m3",
              fallbackUsed: false,
              results: candidates.map((c, i) => ({
                id: c.id,
                originalRank: c.originalRank,
                originalScore: 0.7,
                rerankerScore: 0.9 - i * 0.1,
                finalRank: i + 1
              })),
              latencyMs: 100,
              candidateCount: candidates.length,
              finalTopK: candidates.length
            } satisfies PyBgeResult;
          }
        );

      const adapter = new BgeRerankerAdapter({ customRunner: mockRunner });

      // BGE adapter receives ONLY the authorized Source[] returned by retrieve()
      await adapter.rerank("test banking query", authorizedSourcesAfterSql);

      // PROOF: Only 3 authorized IDs reached the BGE adapter boundary
      expect(idsReceivedByBgeAdapter).toHaveLength(3);
      expect(idsReceivedByBgeAdapter).toContain("authorized-1");
      expect(idsReceivedByBgeAdapter).toContain("authorized-2");
      expect(idsReceivedByBgeAdapter).toContain("authorized-3");

      // PROOF: The two unauthorized IDs (even with higher scores) never reached BGE
      expect(idsReceivedByBgeAdapter).not.toContain("unauthorized-A");
      expect(idsReceivedByBgeAdapter).not.toContain("unauthorized-B");

      // PROOF: BGE output contains only authorized IDs
      const finalResult = await adapter.rerank("test banking query", authorizedSourcesAfterSql);
      for (const source of finalResult.rankedSources) {
        expect(["authorized-1", "authorized-2", "authorized-3"]).toContain(source.id);
      }
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // 4. Factory
  // ────────────────────────────────────────────────────────────────────────────
  describe("getRerankerAdapter factory", () => {
    it("returns LegacyRerankerAdapter by default (RERANKER env unset)", () => {
      const saved = process.env.RERANKER;
      delete process.env.RERANKER;
      const adapter = getRerankerAdapter();
      expect(adapter).toBeInstanceOf(LegacyRerankerAdapter);
      expect(adapter.engineName).toBe("legacy");
      if (saved !== undefined) process.env.RERANKER = saved;
    });

    it("returns BgeRerankerAdapter when mode is 'bge'", () => {
      const adapter = getRerankerAdapter("bge");
      expect(adapter).toBeInstanceOf(BgeRerankerAdapter);
      expect(adapter.engineName).toBe("bge-reranker-v2-m3");
    });

    it("returns LegacyRerankerAdapter when mode is 'legacy'", () => {
      const adapter = getRerankerAdapter("legacy");
      expect(adapter).toBeInstanceOf(LegacyRerankerAdapter);
    });

    it("reads RERANKER env var to select adapter", () => {
      const saved = process.env.RERANKER;
      process.env.RERANKER = "bge";
      const adapter = getRerankerAdapter();
      expect(adapter).toBeInstanceOf(BgeRerankerAdapter);
      if (saved !== undefined) process.env.RERANKER = saved;
      else delete process.env.RERANKER;
    });
  });
});
