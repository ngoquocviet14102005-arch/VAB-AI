export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.EMBEDDING_PROVIDER === "local" && process.env.NODE_ENV === "production") {
    const { warmLocalEmbedding } = await import("@/modules/ai/infrastructure/local-embedding");
    warmLocalEmbedding(process.env.EMBEDDING_MODEL ?? "intfloat/multilingual-e5-small");
  }
}
