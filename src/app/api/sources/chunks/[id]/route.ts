import { z } from "zod";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { getChunkSource } from "@/modules/knowledge/application/source-viewer";

export const dynamic = "force-dynamic";
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi("documents:read");
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const versionId = new URL(request.url).searchParams.get("versionId") ?? undefined;
  if (!z.uuid().safeParse(id).success || (versionId && !z.uuid().safeParse(versionId).success))
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  try {
    return Response.json(await getChunkSource(auth.user, id, versionId), {
      headers: { "Cache-Control": "private, no-store" }
    });
  } catch {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
}
