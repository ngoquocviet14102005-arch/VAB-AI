import { z } from "zod";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import {
  history,
  changeConversation,
  deleteConversation
} from "@/modules/conversations/application/service";
type Context = { params: Promise<{ id: string }> };
export async function GET(_request: Request, context: Context) {
  const auth = await authorizeApi("workspace:access");
  if (auth.response) return auth.response;
  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success)
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  try {
    return Response.json(await history(auth.user, id), {
      headers: { "Cache-Control": "no-store" }
    });
  } catch {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
}
export async function PATCH(request: Request, context: Context) {
  const auth = await authorizeApi("workspace:access");
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const data = z
    .object({
      title: z.string().trim().min(1).max(120).optional(),
      status: z.enum(["ACTIVE", "ARCHIVED"]).optional()
    })
    .safeParse(await request.json().catch(() => null));
  if (!data.success || !z.uuid().safeParse(id).success)
    return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
  try {
    await changeConversation(auth.user, id, data.data);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
}
export async function DELETE(_request: Request, context: Context) {
  const auth = await authorizeApi("workspace:access");
  if (auth.response) return auth.response;
  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success)
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  try {
    await deleteConversation(auth.user, id);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
}
