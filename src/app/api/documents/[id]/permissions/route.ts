import { NextResponse } from "next/server";
import { DocumentManagementDeniedError } from "@/modules/documents/domain/access-policy";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { permissionUpdateSchema } from "@/modules/documents/application/schemas";
import { replaceDocumentPermissions } from "@/modules/documents/application/document-service";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const originResult = verifyRequestOrigin(request);
  if (!originResult.valid) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin.", code: "FORBIDDEN_ORIGIN" },
      { status: 403 }
    );
  }

  const authorization = await authorizeApi("documents:manage");
  if ("response" in authorization) return authorization.response;
  const parsed = permissionUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid permission rules." }, { status: 400 });
  try {
    const { id } = await context.params;
    await replaceDocumentPermissions(authorization.user, id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof DocumentManagementDeniedError)
      return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
}
