/**
 * Retrieval (and optional answer) evaluation on real VAB documents.
 *
 *   npm run eval:rag                      # retrieval only: hit@1 / hit@5 per question, no AI cost
 *   npm run eval:rag -- --answer          # also asks the assistant (uses the configured LLM, costs credit)
 *   EVAL_USER=manager@demo.local npm run eval:rag
 *
 * A question passes retrieval when one of its expected document titles (substring match) is among the
 * top sources; with --answer it also needs every expected answer fragment in the reply text.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { getDb } from "../../src/modules/database/client";
import { users } from "../../src/modules/database/schema";
import { loadUserGrants } from "../../src/modules/auth/application/user-grants";
import type { AuthenticatedUser } from "../../src/modules/auth/domain/types";
import { retrieve } from "../../src/modules/rag/application/retrieval";
import { ask, createConversation } from "../../src/modules/conversations/application/service";

interface Question {
  id: string;
  q: string;
  docs: string[];
  answer?: string[];
}

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase();

async function main() {
  const withAnswer = process.argv.includes("--answer");
  const questions: Question[] = JSON.parse(
    readFileSync(path.resolve("scripts/eval/questions.json"), "utf8")
  );
  const db = getDb();
  const email = process.env.EVAL_USER ?? "employee@demo.local";
  const [row] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!row) throw new Error(`${email} not found`);
  const user: AuthenticatedUser = {
    id: row.id,
    email: row.email,
    firstName: row.firstName,
    lastName: row.lastName,
    sessionVersion: row.sessionVersion ?? 1,
    ...(await loadUserGrants(db, row.id))
  };

  const results = [];
  for (const question of questions) {
    const started = Date.now();
    const { sources, vectorFailed } = await retrieve(user, question.q, { external: true });
    const titles = sources.map((source) => source.title);
    const rank = titles.findIndex((title) =>
      question.docs.some((doc) => fold(title).includes(fold(doc)))
    );
    const result: Record<string, unknown> = {
      id: question.id,
      hit1: rank === 0,
      hit5: rank >= 0 && rank < 5,
      // Every returned source is sent to the model, so this is what bounds answer quality.
      inContext: rank >= 0,
      rank: rank < 0 ? null : rank + 1,
      vectorFailed,
      retrievalMs: Date.now() - started,
      top: titles.slice(0, 3).map((title) => title.slice(0, 60))
    };
    if (withAnswer) {
      const conversation = await createConversation(user);
      const reply = await ask(user, conversation.id, question.q, { emit: () => {} });
      const text = JSON.stringify(reply?.response ?? reply ?? "");
      result.answerOk = (question.answer ?? []).every((fragment) =>
        fold(text).includes(fold(fragment))
      );
    }
    results.push(result);
    console.log(
      `${result.hit5 ? "OK  " : "MISS"} rank=${String(result.rank ?? "-").padEnd(2)} ${question.id}` +
        (withAnswer ? ` answer=${result.answerOk ? "ok" : "no"}` : "")
    );
  }
  const total = results.length;
  const summary = {
    total,
    hit1: results.filter((r) => r.hit1).length / total,
    hit5: results.filter((r) => r.hit5).length / total,
    inContext: results.filter((r) => r.inContext).length / total,
    ...(withAnswer ? { answer: results.filter((r) => r.answerOk).length / total } : {})
  };
  console.log(JSON.stringify(summary));
  const out = process.env.EVAL_OUT;
  if (out) writeFileSync(out, JSON.stringify({ summary, results }, null, 2));
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
