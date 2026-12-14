import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/modules/database/client";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { authorizedScope } from "./scope";
import { analyzeQuery, type Source } from "./answer";
import { providers, validateVector } from "@/modules/ai/infrastructure/providers";
import { aiConfig } from "@/modules/ai/application/config";
import { piiRedactor } from "@/modules/security/application/pii";
import type { EmbeddingProvider } from "./contracts";
import { embeddingFingerprint } from "./embeddings";
import { expandQuery } from "./glossary";
import {
  authorizeCandidates,
  type AuthorizeCandidatesOptions
} from "@/modules/authorization/application/compatibility-adapter";
import type { RerankerAdapter } from "../infrastructure/bge-reranker";
import { getRerankerAdapter } from "../infrastructure/bge-reranker";

const PRIORITY = [
  "REGULATION",
  "INTERNAL_POLICY",
  "SOP",
  "MANUAL",
  "CHECKLIST",
  "TRAINING_MATERIAL",
  "FAQ",
  "APPROVED_HISTORICAL_CASE"
];
export interface Reranker {
  rank(sources: Source[]): Source[];
}
export class DeterministicReranker implements Reranker {
  rank(sources: Source[]) {
    return sources.sort(
      (a, b) =>
        b.score - a.score ||
        (PRIORITY.indexOf(a.documentType) < 0 ? 99 : PRIORITY.indexOf(a.documentType)) -
          (PRIORITY.indexOf(b.documentType) < 0 ? 99 : PRIORITY.indexOf(b.documentType)) ||
        b.version - a.version ||
        a.id.localeCompare(b.id)
    );
  }
}
export function minimumVectorSimilarity(providerName: string) {
  if (providerName === "fake") return 0.12;
  if (providerName === "gemini") return 0.7;
  // multilingual-e5 cosine scores are compressed into roughly 0.7-0.9.
  if (providerName === "local") return 0.8;
  return 0.35;
}
export function fuse(lexical: Source[], vector: Source[], k = 60): Source[] {
  const map = new Map<string, Source>();
  for (const list of [lexical, vector])
    list.forEach((source, rank) => {
      const existing = map.get(source.id);
      map.set(source.id, { ...source, score: (existing?.score ?? 0) + 1 / (k + rank + 1) });
    });
  return new DeterministicReranker().rank([...map.values()]);
}
export function scopedChunks(user: AuthenticatedUser, external: boolean) {
  return sql`select c.id,c.document_id as "documentId",c.document_version_id as "documentVersionId",
    d.title,v.version,c.content,d.classification,d.type as "documentType",
    d.status,v.status as "versionStatus",v.processing_status as "processingStatus",
    d.owner_id as "ownerId",d.owner_department_id as "departmentId",dep.name as department,
    d.effective_at as "effectiveAt",
    c.page_number as "pageNumber",c.sheet_name as "sheetName",c.section,c.heading,
    d.tags,d.external_ai_processing_allowed as "externalAllowed",
    c.embedding,c.embedding_status,c.embedding_model,c.embedding_provider,c.embedding_hash,
    c.search_vector as "searchVector",d.title_vector as "titleVector"
    from documents d join document_versions v on v.document_id=d.id
    join document_chunks c on c.document_version_id=v.id and c.document_id=d.id
    left join departments dep on dep.id=d.owner_department_id
    where ${authorizedScope(user)} and c.document_status='ACTIVE'
      and (${!external} or d.external_ai_processing_allowed)`;
}
export async function retrieve(
  user: AuthenticatedUser,
  query: string,
  options: {
    external?: boolean;
    provider?: EmbeddingProvider;
    signal?: AbortSignal;
    mode?: "lexical" | "vector" | "hybrid";
    reranker?: RerankerAdapter;
    candidates?: Source[];
    authorizationOptions?: AuthorizeCandidatesOptions;
  } = {}
) {
  const config = aiConfig();
  const hints = analyzeQuery(query);
  if (hints.unsafe || !hints.terms.length)
    return {
      sources: [] as Source[],
      vectorFailed: false,
      embeddingTokens: undefined as number | undefined
    };
  const safe = (await piiRedactor.redact(query)).text;
  // Search both forms of banking abbreviations (KHDN <-> khach hang doanh nghiep).
  const expanded = expandQuery(safe);
  const words = analyzeQuery(expanded).terms;
  if (!words.length)
    return {
      sources: [] as Source[],
      vectorFailed: false,
      embeddingTokens: undefined as number | undefined
    };
  const queryText = words.join(" | ");
  // Adjacent query words ("phi <-> thuong", "thuong <-> nien") score chunks that contain the actual phrase
  // above chunks that merely repeat single words, e.g. a document title on every chunk.
  const phraseText =
    words
      .slice(1)
      .map((word, index) => `${words[index]} <-> ${word}`)
      .join(" | ") || queryText;

  let lexical: Source[] = [];
  let vector: Source[] = [];
  let vectorFailed = false;
  let embeddingTokens: number | undefined;

  if (options.candidates) {
    lexical = options.candidates;
  } else {
    const base = scopedChunks(user, Boolean(options.external));
    lexical =
      options.mode === "vector"
        ? []
        : await getDb().execute<Source & Record<string, unknown>>(sql`
      with eligible as materialized (${base})
      select *,ts_rank_cd(setweight("searchVector",'A') || setweight("titleVector",'D'),to_tsquery('simple',vab_fold(${queryText})),1)
        + 2 * ts_rank_cd(setweight("searchVector",'A'),to_tsquery('simple',vab_fold(${phraseText})),1) as score
      from eligible where ("searchVector" || "titleVector") @@ to_tsquery('simple',vab_fold(${queryText}))
      order by score desc,id limit ${config.candidates}`);

    if (options.mode !== "lexical")
      try {
        const provider: EmbeddingProvider = options.provider ?? providers().embedding;
        const result = await provider.embed([expanded], options.signal, { purpose: "query" });
        embeddingTokens = result.tokens;
        const values = validateVector(result.vectors[0]);
        const providerName = provider.name ?? "custom";
        const rows = await getDb().execute<Source & { embedding_hash: string }>(sql`
        with eligible as materialized (${base})
        select *,1-(embedding <=> ${JSON.stringify(values)}::vector) as score from eligible
        where embedding_status='READY' and embedding_model=${result.model} and embedding_provider=${providerName}
        and 1-(embedding <=> ${JSON.stringify(values)}::vector) >= ${minimumVectorSimilarity(providerName)}
        order by embedding <=> ${JSON.stringify(values)}::vector,id limit ${config.candidates}`);
        vector = rows.filter(
          (row) =>
            row.embedding_hash ===
            embeddingFingerprint(row.content, providerName, result.model, row.title)
        );
      } catch {
        vectorFailed = true;
      }
  }

  // ─── Phase 5A: Compatibility Authorization Filtering Gate ──────────────────
  // Deduplicate discovered candidate chunks across lexical and vector discovery
  const discoveredMap = new Map<string, Source>();
  for (const c of [...lexical, ...vector]) {
    discoveredMap.set(c.id, c);
  }
  const discovered = Array.from(discoveredMap.values());

  // Apply compatibility adapter:
  // - Legacy V1 documents -> evaluated with V1 canUserViewDocument
  // - Phase 5 V2 documents -> evaluated with AuthorizationEngineV2
  // - Invalid/corrupt V2 policy -> fail-closed (DENY)
  // Unauthorized chunks are REMOVED here before any reranker sees them.
  const { authorized } = await authorizeCandidates(discovered, user, options.authorizationOptions);
  const authorizedIds = new Set(authorized.map((s) => s.id));
  const authorizedMap = new Map(authorized.map((s) => [s.id, s]));

  const authorizedLexical = lexical
    .filter((s) => authorizedIds.has(s.id))
    .map((s) => ({ ...s, authorizationEngine: authorizedMap.get(s.id)?.authorizationEngine }));
  const authorizedVector = vector
    .filter((s) => authorizedIds.has(s.id))
    .map((s) => ({ ...s, authorizationEngine: authorizedMap.get(s.id)?.authorizationEngine }));

  // ─── Reranking Boundary ───────────────────────────────────────────────────
  let ranked: Source[];
  const rerankerAdapter =
    options.reranker ?? (process.env.RERANKER === "bge" ? getRerankerAdapter("bge") : undefined);

  if (rerankerAdapter) {
    // SECURITY GUARANTEE: Reranker adapter receives ONLY authorized chunks
    const rerankOutput = await rerankerAdapter.rerank(safe, authorized, {
      topK: config.contextChunks
    });
    ranked = rerankOutput.rankedSources;
  } else if (options.candidates) {
    ranked = new DeterministicReranker().rank(authorized);
  } else {
    ranked = fuse(authorizedLexical, authorizedVector);
  }

  const lexicalIds = new Set(authorizedLexical.map((source) => source.id));
  const vectorIds = new Set(authorizedVector.map((source) => source.id));
  const hasCrossChannelEvidence = ranked.some(
    (source) => lexicalIds.has(source.id) && vectorIds.has(source.id)
  );
  const contextRanked = hasCrossChannelEvidence
    ? // Keep clearly weaker results out, but not every single-channel hit: an RRF score from one channel is
      // about half of a two-channel score, so a 0.75 cut-off used to leave only one or two sources.
      ranked.filter((source) => source.score >= ranked[0].score * 0.4)
    : ranked;
  let remaining = config.contextCharacters;
  const sources: Source[] = [];
  for (const source of contextRanked.slice(0, config.contextChunks)) {
    if (remaining < 100) break;
    const content = source.content.slice(0, Math.min(2000, remaining));
    remaining -= content.length;
    // Explicit projection prevents embeddings/internal fields entering prompts or API responses.
    sources.push({
      id: source.id,
      documentId: source.documentId,
      documentVersionId: source.documentVersionId,
      title: source.title,
      version: source.version,
      content,
      classification: source.classification,
      documentType: source.documentType,
      effectiveAt: source.effectiveAt,
      pageNumber: source.pageNumber,
      sheetName: source.sheetName,
      section: source.section,
      heading: source.heading,
      externalAllowed: source.externalAllowed,
      score: source.score,
      label: `${source.title} v${source.version}${source.section ? " §" + source.section : ""}`,
      authorizationEngine: source.authorizationEngine ?? "v1"
    });
  }
  return { sources, vectorFailed, embeddingTokens };
}

export async function revalidateSources(
  user: AuthenticatedUser,
  sources: Source[],
  external: boolean
) {
  if (!sources.length) return true;
  if (sources.some((source) => !source.id)) return false;
  const rows = await getDb().execute<{
    id: string;
    documentId: string;
    content: string;
    documentVersionId: string;
    title: string;
    version: number;
    classification: string;
    documentType: string;
    status: string;
    versionStatus: string;
    processingStatus: string;
    ownerId: string | null;
    departmentId: string | null;
    effectiveAt: string | null;
    pageNumber: number | null;
    sheetName: string | null;
    section: string | null;
    heading: string | null;
    externalAllowed: boolean;
  }>(sql`
    with eligible as materialized (${scopedChunks(user, external)})
    select id, "documentId", content, "documentVersionId", title, version, classification, "documentType",
      status, "versionStatus", "processingStatus", "ownerId", "departmentId",
      "effectiveAt", "pageNumber", "sheetName", section, heading, "externalAllowed"
    from eligible where id in (${sql.join(
      sources.map((s) => sql`${s.id}::uuid`),
      sql`,`
    )})`);

  if (!rows.length) return false;

  const candidateSources: Source[] = rows.map((r) => ({
    id: r.id,
    documentId: r.documentId,
    documentVersionId: r.documentVersionId,
    title: r.title,
    version: r.version,
    content: r.content,
    classification: r.classification as Source["classification"],
    documentType: r.documentType,
    status: r.status,
    versionStatus: r.versionStatus,
    processingStatus: r.processingStatus,
    ownerId: r.ownerId,
    departmentId: r.departmentId,
    effectiveAt: r.effectiveAt,
    pageNumber: r.pageNumber,
    sheetName: r.sheetName,
    section: r.section,
    heading: r.heading,
    externalAllowed: r.externalAllowed,
    score: 1,
    label: r.title
  }));

  const { authorized } = await authorizeCandidates(candidateSources, user);
  const authorizedIds = new Set(authorized.map((a) => a.id));

  return sources.every(
    (s) =>
      authorizedIds.has(s.id) &&
      rows.some(
        (row) =>
          row.id === s.id &&
          row.documentId === s.documentId &&
          row.documentVersionId === s.documentVersionId &&
          row.title === s.title &&
          row.version === s.version &&
          row.classification === s.classification &&
          row.documentType === s.documentType &&
          new Date(row.effectiveAt ?? 0).getTime() === new Date(s.effectiveAt ?? 0).getTime() &&
          row.pageNumber === s.pageNumber &&
          row.sheetName === s.sheetName &&
          row.section === s.section &&
          row.heading === s.heading &&
          row.externalAllowed === s.externalAllowed &&
          row.content.startsWith(s.content)
      )
  );
}
