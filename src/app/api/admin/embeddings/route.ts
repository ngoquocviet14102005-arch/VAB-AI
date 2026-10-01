import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { embedEligibleChunks } from "@/modules/rag/application/embeddings";
import { getDb } from "@/modules/database/client";
import { sql } from "drizzle-orm";
export async function GET() {
  const auth = await authorizeApi("admin:access");
  if (auth.response) return auth.response;
  return Response.json(
    await getDb().execute(
      sql`select embedding_status as status,count(*)::int as count from document_chunks group by embedding_status`
    )
  );
}
export async function POST(request: Request) {
  const auth = await authorizeApi("admin:access");
  if (auth.response) return auth.response;
  try {
    return Response.json(await embedEligibleChunks({ limit: 50, signal: request.signal }));
  } catch {
    return Response.json({ error: "EMBEDDING_FAILED" }, { status: 503 });
  }
}
