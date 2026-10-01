export interface EmbeddingProvider {
  readonly external?: boolean;
  readonly name?: string;
  embed(
    texts: string[],
    signal?: AbortSignal,
    options?: { purpose?: "query" | "document"; title?: string }
  ): Promise<{ vectors: number[][]; model: string; tokens?: number }>;
}
export interface RetrievalCandidate {
  chunkId: string;
  documentVersionId: string;
  score: number;
  content: string;
}
export interface PermissionAwareRetriever {
  retrieve(
    query: string,
    scope: import("@/modules/documents/application/retrieval-policy").RetrievalScope
  ): Promise<RetrievalCandidate[]>;
}
