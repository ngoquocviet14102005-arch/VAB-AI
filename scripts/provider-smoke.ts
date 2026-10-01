import { providers, validateVector } from "../src/modules/ai/infrastructure/providers";
import { SYSTEM_PROMPT, validateAnswer } from "../src/modules/rag/application/answer";
async function main() {
  const configured = Boolean(
    process.env.AI_API_KEY &&
    process.env.AI_BASE_URL &&
    process.env.EMBEDDING_API_KEY &&
    process.env.EMBEDDING_BASE_URL &&
    process.env.AI_MODEL &&
    process.env.EMBEDDING_MODEL
  );
  if (!configured) {
    console.log(
      "Live provider smoke not run: configure AI_PROVIDER, AI_MODEL, AI_BASE_URL, AI_API_KEY, EMBEDDING_PROVIDER, EMBEDDING_MODEL, EMBEDDING_BASE_URL, EMBEDDING_API_KEY."
    );
    process.exit(2);
  }
  try {
    process.env.AI_PROVIDER = "compatible";
    process.env.EMBEDDING_PROVIDER = "compatible";
    const { llm, embedding } = providers();
    const result = await embedding.embed(["Synthetic public test: apples are fruit."]);
    validateVector(result.vectors[0]);
    const response = await llm.complete({
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: JSON.stringify({
            query: "What is the internal procedure? No approved sources provided.",
            sources: []
          })
        }
      ]
    });
    validateAnswer(JSON.parse(response.text), []);
    console.log(
      "Synthetic live-provider smoke passed: vector dimensions and structured abstention."
    );
  } catch {
    console.error("Live-provider smoke failed (no provider payload or credentials logged).");
    process.exitCode = 1;
  }
}
void main();
