import { z } from "zod";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { uploadCaseFile } from "@/modules/cases/application/files";
import { rejectOversizedUpload } from "@/modules/files/application/request-size";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export async function POST(request: Request, context: Context) {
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
  const oversized = rejectOversizedUpload(request);
  if (oversized) return oversized;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "INVALID_FILE" }, { status: 400 });
  try {
    return Response.json(await uploadCaseFile(auth.user, id, file), { status: 201 });
  } catch {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
}
