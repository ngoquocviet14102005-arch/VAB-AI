import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { getAuthorizedDocument } from "@/modules/documents/application/document-repository";
import { metadataUpdateSchema } from "@/modules/documents/application/schemas";
import { updateDocumentMetadata } from "@/modules/documents/application/document-service";
import { hasPermission } from "@/modules/roles/domain/permissions";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const authorization = await authorizeApi("documents:read");
  if ("response" in authorization) return authorization.response;
  const { id } = await context.params;
  const value = await getAuthorizedDocument(authorization.user, id);
  if (!value) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  const canManage = hasPermission(authorization.user.roles, "admin:access");
  return NextResponse.json({
    document: value.document,
    permissions: canManage ? value.permissions : [],
    versions: value.versions.map((version) => {
      const safe: Partial<typeof version> = { ...version };
      delete safe.storageKey;
      delete safe.quarantineStorageKey;
      if (!canManage) {
        delete safe.scannerResult;
        delete safe.ocrProvenance;
        delete safe.processingError;
        safe.jobs = [];
      }
      return safe;
    })
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const originResult = verifyRequestOrigin(request);
  if (!originResult.valid) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin.", code: "FORBIDDEN_ORIGIN" },
      { status: 403 }
    );
  }

  const authorization = await authorizeApi("admin:access");
  if ("response" in authorization) return authorization.response;
  const parsed = metadataUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid metadata." }, { status: 400 });
  try {
    const { id } = await context.params;
    await updateDocumentMetadata(authorization.user, id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
}
