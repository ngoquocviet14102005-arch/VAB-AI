import { embedEligibleChunks } from "../src/modules/rag/application/embeddings";
import { FakeEmbeddingProvider } from "../src/modules/ai/infrastructure/providers";
async function main() {
  try {
    const result = await embedEligibleChunks({
      limit: 1000,
      provider: process.argv.includes("--fake") ? new FakeEmbeddingProvider() : undefined
    });
    console.log(JSON.stringify(result));
    process.exitCode = result.failed ? 1 : 0;
  } catch {
    console.error(
      "Embedding backfill failed. Check database migration and provider configuration."
    );
    process.exitCode = 1;
  }
  process.exit(process.exitCode ?? 0);
}
void main();
