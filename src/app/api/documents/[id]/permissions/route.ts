import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { permissionUpdateSchema } from "@/modules/documents/application/schemas";
import { replaceDocumentPermissions } from "@/modules/documents/application/document-service";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const authorization = await authorizeApi("admin:access");
  if ("response" in authorization) return authorization.response;
  const parsed = permissionUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid permission rules." }, { status: 400 });
  try {
    const { id } = await context.params;
    await replaceDocumentPermissions(authorization.user, id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
}
