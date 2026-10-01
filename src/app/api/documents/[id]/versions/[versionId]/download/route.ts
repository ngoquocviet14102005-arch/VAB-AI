import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { getAuthorizedDocument } from "@/modules/documents/application/document-repository";
import { objectStorage } from "@/modules/files/infrastructure/local-object-storage";
import { auditService } from "@/modules/audit/application/audit-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string; versionId: string }> }
) {
  const authorization = await authorizeApi("documents:read");
  if ("response" in authorization) return authorization.response;
  const { id, versionId } = await context.params;
  const resource = await getAuthorizedDocument(authorization.user, id);
  const version = resource?.versions.find((item) => item.id === versionId);
  if (!resource || !version || version.scannerStatus !== "CLEAN") {
    await auditService.record({
      actorId: authorization.user.id,
      action: "SOURCE_DOWNLOAD_ATTEMPT",
      resourceType: "document_version",
      resourceId: versionId,
      outcome: "DENIED"
    });
    await auditService.record({
      actorId: authorization.user.id,
      action: "SOURCE_ACCESS_DENIED",
      resourceType: "document_version",
      resourceId: versionId,
      outcome: "DENIED"
    });
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  try {
    const bytes = await objectStorage.read(version.storageKey);
    await auditService.record({
      actorId: authorization.user.id,
      action: "DOCUMENT_DOWNLOAD",
      resourceType: "document_version",
      resourceId: versionId,
      outcome: "SUCCESS"
    });
    await auditService.record({
      actorId: authorization.user.id,
      action: "SOURCE_DOWNLOAD_ATTEMPT",
      resourceType: "document_version",
      resourceId: versionId,
      outcome: "SUCCESS"
    });
    const body = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    ) as ArrayBuffer;
    return new Response(body, {
      headers: {
        "Content-Type": version.mimeType,
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(version.sourceFileName)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch {
    return NextResponse.json({ error: "The file is unavailable." }, { status: 404 });
  }
}
