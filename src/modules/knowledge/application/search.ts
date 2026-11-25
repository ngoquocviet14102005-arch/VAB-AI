import "server-only";
import { sql } from "drizzle-orm";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { getDb } from "@/modules/database/client";
import { aiConfig } from "@/modules/ai/application/config";
import { providers, validateVector } from "@/modules/ai/infrastructure/providers";
import { analyzeQuery, type Source } from "@/modules/rag/application/answer";
import { DeterministicReranker, fuse, scopedChunks } from "@/modules/rag/application/retrieval";
import { candidateAuthorizationScope } from "@/modules/rag/application/scope";
import { embeddingFingerprint } from "@/modules/rag/application/embeddings";
import { piiRedactor } from "@/modules/security/application/pii";
import { auditService } from "@/modules/audit/application/audit-service";
import { authorizeCandidates } from "@/modules/authorization/application/compatibility-adapter";

type SearchMode = "lexical" | "vector" | "hybrid";
type SearchFilters = {
  departmentId?: string;
  documentType?: string;
  classification?: string;
  status?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  tag?: string;
  historical?: boolean;
};
type Row = Source & {
  departmentId: string | null;
  department: string | null;
  tags: string[];
  embedding_hash?: string;
};

function historicalScope(user: AuthenticatedUser) {
  return sql`select c.id,c.document_id as "documentId",c.document_version_id as "documentVersionId",
    d.title,v.version,c.content,d.classification,d.type as "documentType",d.status,v.status as "versionStatus",
    v.processing_status as "processingStatus",d.owner_id as "ownerId",d.effective_at as "effectiveAt",
    c.page_number as "pageNumber",c.sheet_name as "sheetName",c.section,c.heading,
    d.owner_department_id as "departmentId",dep.name as department,d.tags,
    d.external_ai_processing_allowed as "externalAllowed",c.embedding,c.embedding_status,c.embedding_model,c.embedding_provider,c.embedding_hash,
    c.search_vector as "searchVector",d.title_vector as "titleVector"
    from documents d join document_versions v on v.document_id=d.id
    join document_chunks c on c.document_version_id=v.id and c.document_id=d.id
    left join departments dep on dep.id=d.owner_department_id
    where ${candidateAuthorizationScope(user)} and d.ai_processing_allowed=true
      and v.status in ('SUPERSEDED','EXPIRED') and v.processing_status='INDEX_READY'`;
}

function filtered(base: ReturnType<typeof sql>, filters: SearchFilters) {
  const clauses = [];
  if (filters.departmentId) clauses.push(sql`"departmentId"=${filters.departmentId}::uuid`);
  if (filters.documentType) clauses.push(sql`"documentType"=${filters.documentType}`);
  if (filters.classification) clauses.push(sql`classification=${filters.classification}`);
  if (filters.status)
    clauses.push(
      sql`("status"::text=${filters.status} or "versionStatus"::text=${filters.status})`
    );
  if (filters.effectiveFrom)
    clauses.push(sql`"effectiveAt">=${filters.effectiveFrom}::timestamptz`);
  if (filters.effectiveTo) clauses.push(sql`"effectiveAt"<=${filters.effectiveTo}::timestamptz`);
  if (filters.tag) clauses.push(sql`${filters.tag}=any(tags)`);
  return sql`select * from (${base}) scoped ${clauses.length ? sql`where ${sql.join(clauses, sql` and `)}` : sql``}`;
}

export async function searchKnowledge(
  user: AuthenticatedUser,
  query: string,
  input: {
    mode: SearchMode;
    page: number;
    pageSize: number;
    filters: SearchFilters;
  }
) {
  const analysis = analyzeQuery(query);
  const historicalAllowed = user.roles.some((role) => role === "MANAGER" || role === "ADMIN");
  if (
    analysis.unsafe ||
    !analysis.terms.length ||
    (input.filters.historical && !historicalAllowed)
  ) {
    await auditService.record({
      actorId: user.id,
      action: "KNOWLEDGE_SEARCH",
      resourceType: "knowledge",
      outcome: analysis.unsafe ? "DENIED" : "SUCCESS",
      metadata: { resultCount: 0, historical: Boolean(input.filters.historical) }
    });
    return { items: [], total: 0, page: input.page, pageSize: input.pageSize };
  }
  const safe = (await piiRedactor.redact(query)).text;
  const terms = analyzeQuery(safe).terms;
  const queryText = terms.join(" | ");
  const current = scopedChunks(user, false);
  const base = filtered(input.filters.historical ? historicalScope(user) : current, input.filters);
  const config = aiConfig();
  const lexical =
    input.mode === "vector"
      ? []
      : await getDb().execute<Row>(sql`with eligible as materialized (${base})
        select *,ts_rank_cd("searchVector" || "titleVector",to_tsquery('simple',vab_fold(${queryText}))) as score
        from eligible where ("searchVector" || "titleVector") @@ to_tsquery('simple',vab_fold(${queryText}))
        order by score desc,id limit ${Math.max(config.candidates, input.page * input.pageSize)}`);
  let vector: Row[] = [];
  if (input.mode !== "lexical") {
    try {
      const provider = providers().embedding;
      const result = await provider.embed([safe], undefined, { purpose: "query" });
      const values = validateVector(result.vectors[0]);
      const rows = await getDb().execute<Row>(sql`with eligible as materialized (${base})
        select *,1-(embedding <=> ${JSON.stringify(values)}::vector) as score from eligible
        where embedding_status='READY' and embedding_model=${result.model}
          and embedding_provider=${provider.name ?? "custom"}
        order by embedding <=> ${JSON.stringify(values)}::vector,id
        limit ${Math.max(config.candidates, input.page * input.pageSize)}`);
      vector = rows.filter(
        (row) =>
          row.embedding_hash ===
          embeddingFingerprint(row.content, provider.name ?? "custom", result.model, row.title)
      );
    } catch {
      vector = [];
    }
  }
  // Deduplicate discovered candidates across lexical and vector discovery
  const discoveredMap = new Map<string, Row>();
  for (const c of [...lexical, ...vector]) {
    discoveredMap.set(c.id, c);
  }
  const discovered = Array.from(discoveredMap.values());

  // Apply authorization gate before ranking, pagination, or exposing any excerpts
  const isHistorical = Boolean(input.filters.historical);
  const { authorized } = await authorizeCandidates(discovered, user, {
    mode: isHistorical ? "HISTORICAL_REVIEW" : "RETRIEVAL"
  });
  const authorizedIds = new Set(authorized.map((s) => s.id));

  const authorizedLexical = lexical.filter((s) => authorizedIds.has(s.id));
  const authorizedVector = vector.filter((s) => authorizedIds.has(s.id));

  const ranked =
    input.mode === "hybrid"
      ? fuse(authorizedLexical, authorizedVector)
      : new DeterministicReranker().rank(
          input.mode === "lexical" ? authorizedLexical : authorizedVector
        );
  const start = (input.page - 1) * input.pageSize;
  const page = ranked.slice(start, start + input.pageSize) as Row[];
  await auditService.record({
    actorId: user.id,
    action: "KNOWLEDGE_SEARCH",
    resourceType: "knowledge",
    outcome: "SUCCESS",
    metadata: {
      resultCount: page.length,
      mode: input.mode,
      historical: Boolean(input.filters.historical)
    }
  });
  return {
    total: ranked.length,
    page: input.page,
    pageSize: input.pageSize,
    items: page.map((row, index) => ({
      sourceId: row.id,
      documentId: row.documentId,
      documentVersionId: row.documentVersionId,
      title: row.title,
      version: row.version,
      documentType: row.documentType,
      classification: row.classification,
      department: row.department,
      departmentId: row.departmentId,
      effectiveAt: row.effectiveAt,
      pageNumber: row.pageNumber,
      sheetName: row.sheetName,
      section: row.section,
      heading: row.heading,
      excerpt: row.content.slice(0, 360),
      relevance: start + index === 0 ? "BEST_MATCH" : "RELEVANT",
      historical: Boolean(input.filters.historical)
    }))
  };
}
