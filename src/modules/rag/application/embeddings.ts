import "server-only";
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "@/modules/database/client";
import { aiUsage } from "@/modules/database/schema";
import { providers, validateVector } from "@/modules/ai/infrastructure/providers";
import { aiConfig } from "@/modules/ai/application/config";
import { piiRedactor } from "@/modules/security/application/pii";
import { loginRateLimiter } from "@/modules/security/application/contracts";
import type { EmbeddingProvider } from "./contracts";

export function embeddingFingerprint(
  content: string,
  provider: string,
  model: string,
  title?: string
) {
  return createHash("sha256")
    .update(
      JSON.stringify([
        content,
        provider,
        model,
        1536,
        "pii-v1",
        provider === "gemini" ? title || "none" : undefined,
        provider === "gemini" ? "gemini-embedding-2-search-prefix-v1" : undefined
      ])
    )
    .digest("hex");
}
export async function embedEligibleChunks(
  options: {
    provider?: EmbeddingProvider;
    limit?: number;
    signal?: AbortSignal;
    syntheticOnly?: boolean;
  } = {}
) {
  const provider: EmbeddingProvider = options.provider ?? providers().embedding;
  const model = provider.name === "fake" ? "deterministic-hash-v1" : aiConfig().embeddingModel;
  const name = provider.name ?? "custom";
  const rows = await getDb().execute<{
    id: string;
    content: string;
    title: string;
    embedding_hash: string | null;
    embedding_status: string;
  }>(sql`
    select c.id,c.content,d.title,c.embedding_hash,c.embedding_status from document_chunks c
    join document_versions v on v.id=c.document_version_id join documents d on d.id=c.document_id
    where d.ai_processing_allowed and v.processing_status='INDEX_READY'
      and v.status='ACTIVE' and d.status='ACTIVE' and c.document_status='ACTIVE'
      and (d.effective_at is null or d.effective_at <= now())
      and (d.expires_at is null or d.expires_at > now())
      and (${provider.external === false} or d.external_ai_processing_allowed)
      and (${options.syntheticOnly !== true} or c.metadata->>'synthetic'='true')
    order by c.embedding_updated_at nulls first,c.id limit ${Math.min(options.limit ?? 100, 1000)}`);
  const counts = { ready: 0, skipped: 0, failed: 0 };
  for (const row of rows) {
    options.signal?.throwIfAborted();
    const hash = embeddingFingerprint(row.content, name, model, row.title);
    if (row.embedding_hash === hash && row.embedding_status === "READY") {
      counts.skipped++;
      continue;
    }
    const rate = await loginRateLimiter.consume(
      "embedding:global",
      aiConfig().embeddingRate,
      60_000
    );
    if (!rate.allowed) {
      counts.failed++;
      break;
    }
    const claimed = await getDb()
      .execute(sql`update document_chunks set embedding_status='EMBEDDING',embedding_updated_at=now(),
      embedding_attempts=case when embedding_hash is distinct from ${hash} then 1 else embedding_attempts+1 end,
      embedding_hash=${hash},embedding_error=null
      where id=${row.id}::uuid and (embedding_attempts < 3 or embedding_hash is distinct from ${hash})
      and (embedding_status <> 'EMBEDDING' or embedding_updated_at < now()-interval '5 minutes')
      returning id`);
    if (!claimed.length) {
      counts.skipped++;
      continue;
    }
    try {
      const text = (await piiRedactor.redact(row.content)).text;
      const started = Date.now();
      const result = await provider.embed([text], options.signal, {
        purpose: "document",
        title: (await piiRedactor.redact(row.title)).text
      });
      if (result.model !== model || result.vectors.length !== 1)
        throw new Error("EMBEDDING_MODEL_MISMATCH");
      const vector = validateVector(result.vectors[0]);
      await getDb()
        .execute(sql`update document_chunks c set embedding=${JSON.stringify(vector)}::vector,embedding_status='READY',
        embedding_model=${model},embedding_provider=${name},embedding_dimensions=1536,embedding_updated_at=now()
        from document_versions v, documents d where c.id=${row.id}::uuid and c.content=${row.content}
        and c.embedding_hash=${hash} and v.id=c.document_version_id and d.id=c.document_id
        and d.ai_processing_allowed and v.processing_status='INDEX_READY'
        and (${provider.external === false} or d.external_ai_processing_allowed)`);
      await getDb()
        .insert(aiUsage)
        .values({
          provider: name,
          model,
          kind: "EMBEDDING",
          embeddingTokens: result.tokens,
          latencyMs: Date.now() - started
        });
      counts.ready++;
    } catch {
      await getDb().execute(
        sql`update document_chunks set embedding_status='FAILED',embedding_error='EMBEDDING_FAILED',embedding_updated_at=now() where id=${row.id}::uuid and embedding_hash=${hash}`
      );
      counts.failed++;
    }
  }
  return counts;
}
