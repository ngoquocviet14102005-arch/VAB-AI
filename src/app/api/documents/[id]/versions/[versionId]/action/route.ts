import { NextResponse } from "next/server";
import { DocumentManagementDeniedError } from "@/modules/documents/domain/access-policy";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { lifecycleActionSchema } from "@/modules/documents/application/schemas";
import {
  activateDocumentVersion,
  archiveDocumentVersion,
  queueDocumentReprocess
} from "@/modules/documents/application/document-service";
import { processDocumentVersion } from "@/modules/documents/application/ingestion-service";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; versionId: string }> }
) {
  const originResult = verifyRequestOrigin(request);
  if (!originResult.valid) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin.", code: "FORBIDDEN_ORIGIN" },
      { status: 403 }
    );
  }

  const authorization = await authorizeApi("documents:manage");
  if ("response" in authorization) return authorization.response;
  const parsed = lifecycleActionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid lifecycle action." }, { status: 400 });
  const { versionId } = await context.params;
  try {
    if (parsed.data.action === "ACTIVATE")
      await activateDocumentVersion(authorization.user, versionId);
    if (parsed.data.action === "ARCHIVE")
      await archiveDocumentVersion(authorization.user, versionId);
    if (parsed.data.action === "REPROCESS") {
      await queueDocumentReprocess(authorization.user, versionId);
      await processDocumentVersion(authorization.user, versionId);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof DocumentManagementDeniedError)
      return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "The lifecycle action failed." },
      { status: 409 }
    );
  }
}
