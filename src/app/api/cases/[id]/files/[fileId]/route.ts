import { z } from "zod";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { getCaseFile, removeCaseFile } from "@/modules/cases/application/files";
import { objectStorage } from "@/modules/files/infrastructure/local-object-storage";
import { auditService } from "@/modules/audit/application/audit-service";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string; fileId: string }> };
export async function GET(_request: Request, context: Context) {
  const auth = await authorizeApi("workspace:access");
  if (auth.response) return auth.response;
  const { id, fileId } = await context.params;
  if (!z.uuid().safeParse(id).success || !z.uuid().safeParse(fileId).success)
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  try {
    const file = await getCaseFile(auth.user, id, fileId);
    const bytes = await objectStorage.read(file.storageKey);
    await auditService.record({
      actorId: auth.user.id,
      action: "CASE_FILE_DOWNLOADED",
      resourceType: "case_file",
      resourceId: fileId,
      outcome: "SUCCESS"
    });
    return new Response(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
      {
        headers: {
          "Content-Type": file.mimeType,
          "Content-Length": String(bytes.byteLength),
          "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff"
        }
      }
    );
  } catch {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
}

export async function DELETE(request: Request, context: Context) {
  const originCheck = verifyRequestOrigin(request);
  if (!originCheck.valid) {
    return Response.json(
      { error: "FORBIDDEN_ORIGIN", message: "Yêu cầu bị từ chối do nguồn gốc không hợp lệ." },
      { status: 403 }
    );
  }

  const auth = await authorizeApi("workspace:access");
  if (auth.response) return auth.response;
  const { id, fileId } = await context.params;
  if (!z.uuid().safeParse(id).success || !z.uuid().safeParse(fileId).success)
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  try {
    await removeCaseFile(auth.user, id, fileId);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
}
