import { z } from "zod";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { getCitationSource } from "@/modules/knowledge/application/source-viewer";

export const dynamic = "force-dynamic";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi("documents:read");
  if (auth.response) return auth.response;
  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success)
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  try {
    return Response.json(await getCitationSource(auth.user, id), {
      headers: { "Cache-Control": "private, no-store" }
    });
  } catch {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
}
