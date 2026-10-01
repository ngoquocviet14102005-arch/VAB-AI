export interface OCRProvider {
  readonly name: string;
  extract(input: {
    storageKey: string;
    mimeType: string;
    languages: readonly ("vi" | "en")[];
  }): Promise<{
    text: string;
    pages: Array<{ page: number; text: string; confidence?: number }>;
    confidence?: number;
    requiresReview: boolean;
  }>;
}
