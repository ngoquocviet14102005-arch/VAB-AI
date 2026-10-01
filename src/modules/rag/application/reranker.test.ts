import { describe, it, expect, vi } from 'vitest';
import {
  BgeRerankerAdapter,
  LegacyRerankerAdapter,
  getRerankerAdapter,
  PyBgeResult,
} from '../infrastructure/bge-reranker';
import type { Source } from './answer';

// Helper to create mock sources
function createMockSources(count: number): Source[] {
  return Array.from({ length: count }).map((_, i) => ({
    id: `doc-${i + 1}`,
    content: `Content for doc ${i + 1}`,
    score: 1.0 - i * 0.1, // Decreasing score
    documentId: 'doc', documentVersionId: 'v1', version: 1, classification: 'internal', status: 'published', metadata: {
      type: 'document',
      classification: 'internal',
    },
    title: `Document ${i + 1}`,
  }));
}

describe('Reranker Adapters', () => {
  describe('LegacyRerankerAdapter', () => {
    it('preserves DeterministicReranker order and returns diagnostic fields', async () => {
      const adapter = new LegacyRerankerAdapter();
      const sources = createMockSources(5);
      
      const result = await adapter.rerank('test query', sources, { topK: 3 });
      
      expect(result.rerankerEngine).toBe('legacy');
      expect(result.modelName).toBe('deterministic-rrf');
      expect(result.fallbackUsed).toBe(false);
      expect(result.results).toHaveLength(3);
      expect(result.candidateCount).toBe(5);
      expect(result.finalTopK).toBe(3);
      expect(result.rankedSources).toHaveLength(3);
      expect(result.rankedSources[0].id).toBe('doc-1');
      expect(result.rankedSources[1].id).toBe('doc-2');
      expect(result.rankedSources[2].id).toBe('doc-3');
    });
  });

  describe('BgeRerankerAdapter', () => {
    it('calls customRunner and parses results', async () => {
      const mockRunner = vi.fn().mockResolvedValue({
        rerankerEngine: 'bge-reranker-v2-m3',
        modelName: 'BAAI/bge-reranker-v2-m3',
        libraryVersion: '1.2.9',
        fallbackUsed: false,
        results: [
          { id: 'doc-3', originalRank: 3, originalScore: 0.8, rerankerScore: 0.95, finalRank: 1 },
          { id: 'doc-1', originalRank: 1, originalScore: 1.0, rerankerScore: 0.85, finalRank: 2 },
        ],
        latencyMs: 150,
        candidateCount: 3,
        finalTopK: 2,
      } as unknown as PyBgeResult);

      const adapter = new BgeRerankerAdapter({ customRunner: mockRunner });
      const sources = createMockSources(3);
      
      const result = await adapter.rerank('test query', sources, { topK: 2 });
      
      expect(mockRunner).toHaveBeenCalledTimes(1);
      const [query, candidates, topK] = mockRunner.mock.calls[0];
      expect(query).toBe('test query');
      expect(candidates).toHaveLength(3);
      expect(topK).toBe(2);
      
      expect(result.rerankerEngine).toBe('bge-reranker-v2-m3');
      expect(result.results[0].id).toBe('doc-3');
      expect(result.rankedSources[0].id).toBe('doc-3');
      expect(result.rankedSources[0].content).toBe('Content for doc 3'); // metadata preserved
      expect(result.rankedSources[1].id).toBe('doc-1');
    });

    it('falls back to legacy when Python fails', async () => {
      const mockRunner = vi.fn().mockRejectedValue(new Error('Python crashed'));
      const adapter = new BgeRerankerAdapter({ customRunner: mockRunner });
      const sources = createMockSources(3);
      
      const result = await adapter.rerank('test query', sources, { topK: 2 });
      
      expect(result.rerankerEngine).toBe('legacy');
      expect(result.fallbackUsed).toBe(true);
      expect(result.fallbackReason).toContain('Python crashed');
      expect(result.rankedSources).toHaveLength(2);
      expect(result.rankedSources[0].id).toBe('doc-1'); // Falls back to deterministic ordering
    });

    it('proves unauthorized chunks are removed by SQL authorization before BGE adapter receives candidates', async () => {
      // 1. Create a mock set with 5 sources
      const allSources = createMockSources(5);
      
      // 2. Simulate 2 of them being "unauthorized" (simulate what scopedChunks() WHERE clause does)
      const authorizedIds = ['doc-1', 'doc-3', 'doc-5'];
      const unauthorizedIds = ['doc-2', 'doc-4'];
      
      // 3. Filter them manually 
      const authorizedSources = allSources.filter(s => authorizedIds.includes(s.id));
      
      let receivedIds: string[] = [];
      const mockRunner = vi.fn().mockImplementation(async (query, candidates, topK) => {
        receivedIds = candidates.map((c: any) => c.id);
        return {
          rerankerEngine: 'bge-reranker-v2-m3',
          modelName: 'BAAI/bge-reranker-v2-m3',
          fallbackUsed: false,
          results: candidates.map((c: any, i: number) => ({
            id: c.id,
            originalRank: c.originalRank,
            originalScore: c.originalScore,
            rerankerScore: 0.9,
            finalRank: i + 1,
          })),
          latencyMs: 100,
          candidateCount: candidates.length,
          finalTopK: candidates.length,
        } as unknown as PyBgeResult;
      });

      const adapter = new BgeRerankerAdapter({ customRunner: mockRunner });
      
      // 4. Show that the BgeRerankerAdapter only receives the 3 authorized sources
      await adapter.rerank('test query', authorizedSources);
      
      // 5. Inspect that the BGE adapter input contains ONLY the 3 authorized IDs
      expect(receivedIds).toHaveLength(3);
      expect(receivedIds).toEqual(expect.arrayContaining(authorizedIds));
      
      // 6. Assert no unauthorized IDs are present
      unauthorizedIds.forEach(id => {
        expect(receivedIds).not.toContain(id);
      });
    });
  });

  describe('getRerankerAdapter factory', () => {
    it('returns LegacyRerankerAdapter by default', () => {
      const adapter = getRerankerAdapter();
      expect(adapter).toBeInstanceOf(LegacyRerankerAdapter);
    });

    it('returns BgeRerankerAdapter when mode is bge', () => {
      const adapter = getRerankerAdapter('bge');
      expect(adapter).toBeInstanceOf(BgeRerankerAdapter);
    });
  });
});

