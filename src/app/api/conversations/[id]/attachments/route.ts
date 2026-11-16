import { z } from "zod";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { attach } from "@/modules/conversations/application/attachments";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

export const runtime = "nodejs";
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
  if (!z.uuid().safeParse(id).success)
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  if (Number(request.headers.get("content-length") ?? 0) > 11 * 1024 * 1024)
    return Response.json({ error: "FILE_TOO_LARGE" }, { status: 413 });
  try {
    const data = await request.formData();
    const file = data.get("file");
    if (!(file instanceof File)) return Response.json({ error: "INVALID_FILE" }, { status: 400 });
    return Response.json(await attach(auth.user, id, file), { status: 201 });
  } catch {
    return Response.json({ error: "ATTACHMENT_FAILED" }, { status: 400 });
  }
}
