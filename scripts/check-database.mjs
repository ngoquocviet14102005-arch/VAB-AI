import postgres from "postgres";

const url = process.env.DATABASE_URL;

if (!url) {
  console.error("DATABASE_URL is not configured.");
  process.exit(2);
}

const sql = postgres(url, { max: 1, connect_timeout: 10 });

try {
  const [result] = await sql`
    select
      current_setting('server_version_num')::integer as server_version,
      exists (
        select 1 from pg_available_extensions where name = 'vector'
      ) as vector_available,
      exists (
        select 1 from pg_extension where extname = 'vector'
      ) as vector_installed,
      to_regclass('public.document_chunks') is not null as chunks_table_exists,
      to_regclass('public.document_versions') is not null as versions_table_exists
  `;

  let vectorColumnValid = false;
  let activeVersionIndexExists = false;
  let phase47UsageColumnsExist = false;
  let phase473RoutingColumnsExist = false;
  let syntheticReadyVectorSpaces = [];

  if (result.chunks_table_exists) {
    const [column] = await sql`
      select exists (
        select 1
        from pg_attribute
        where attrelid = 'public.document_chunks'::regclass
          and attname = 'embedding'
          and not attisdropped
          and format_type(atttypid, atttypmod) = 'vector(1536)'
      ) as valid
    `;
    vectorColumnValid = column.valid;
  }

  if (result.versions_table_exists) {
    const [index] = await sql`
      select exists (
        select 1
        from pg_indexes
        where schemaname = 'public'
          and tablename = 'document_versions'
          and indexname = 'document_versions_one_active_uq'
          and indexdef ilike '%unique%'
          and indexdef ilike '%where%status%active%'
      ) as valid
    `;
    activeVersionIndexExists = index.valid;
  }

  const [usageColumns] = await sql`
    select count(*)::integer = 2 as valid
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'ai_usage'
      and column_name in ('thinking_level', 'fallback_used')
  `;
  phase47UsageColumnsExist = usageColumns.valid;

  const [routingColumns] = await sql`
    select count(*)::integer = 4 as valid
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'ai_usage'
      and column_name in ('requested_tier', 'actual_tier', 'requested_model', 'routing_reason')
  `;
  phase473RoutingColumnsExist = routingColumns.valid;

  if (result.chunks_table_exists)
    syntheticReadyVectorSpaces = await sql`
      select coalesce(embedding_provider, 'none') as provider,
        coalesce(embedding_model, 'none') as model,
        count(*)::integer as total
      from document_chunks
      where embedding_status = 'READY' and metadata->>'synthetic' = 'true'
      group by 1, 2 order by 1, 2
    `;

  console.log(
    JSON.stringify({
      connected: true,
      serverMajor: Math.floor(result.server_version / 10000),
      vectorAvailable: result.vector_available,
      vectorInstalled: result.vector_installed,
      vectorColumnValid,
      activeVersionIndexExists,
      phase47UsageColumnsExist,
      phase473RoutingColumnsExist,
      syntheticReadyVectorSpaces
    })
  );
} catch (error) {
  const code =
    typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
      ? error.code
      : "unknown";
  console.error(`Database check failed (${code}).`);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
