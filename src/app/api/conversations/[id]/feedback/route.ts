import { z } from "zod";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { submitFeedback } from "@/modules/conversations/application/service";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const originCheck = verifyRequestOrigin(request);
  if (!originCheck.valid) {
    return Response.json(
      { error: "FORBIDDEN_ORIGIN", message: "Yêu cầu bị từ chối do nguồn gốc không hợp lệ." },
      { status: 403 }
    );
  }

  const auth = await authorizeApi("workspace:access");
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const data = z
    .object({
      messageId: z.uuid(),
      category: z.enum(["HELPFUL", "WRONG_SOURCE", "OUTDATED", "INCOMPLETE", "REPORT_ISSUE"]),
      comment: z.string().max(1000).optional()
    })
    .safeParse(await request.json().catch(() => null));
  if (!data.success || !z.uuid().safeParse(id).success)
    return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
  try {
    await submitFeedback(auth.user, id, data.data.messageId, data.data.category, data.data.comment);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
}
