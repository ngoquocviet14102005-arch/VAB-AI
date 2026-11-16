import { z } from "zod";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { listConversations, createConversation } from "@/modules/conversations/application/service";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

export async function GET() {
  const auth = await authorizeApi("workspace:access");
  if (auth.response) return auth.response;
  return Response.json(await listConversations(auth.user), {
    headers: { "Cache-Control": "no-store" }
  });
}

export async function POST(request: Request) {
  const originCheck = verifyRequestOrigin(request);
  if (!originCheck.valid) {
    return Response.json(
      { error: "FORBIDDEN_ORIGIN", message: "Yêu cầu bị từ chối do nguồn gốc không hợp lệ." },
      { status: 403 }
    );
  }

  const auth = await authorizeApi("workspace:access");
  if (auth.response) return auth.response;
  const data = z
    .object({ title: z.string().trim().min(1).max(120).optional() })
    .safeParse(await request.json().catch(() => null));
  if (!data.success) return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
  return Response.json(await createConversation(auth.user, data.data.title), { status: 201 });
}
