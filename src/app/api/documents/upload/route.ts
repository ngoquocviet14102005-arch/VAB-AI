import { NextResponse } from "next/server";
import { DocumentManagementDeniedError } from "@/modules/documents/domain/access-policy";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { uploadMetadataSchema } from "@/modules/files/domain/allowed-files";
import {
  DuplicateDocumentError,
  IngestionSecurityError,
  ingestDocument,
  processDocumentVersion
} from "@/modules/documents/application/ingestion-service";
import { FileValidationError } from "@/modules/files/application/file-validation";
import { rejectOversizedUpload } from "@/modules/files/application/request-size";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const originResult = verifyRequestOrigin(request);
  if (!originResult.valid) {
    return NextResponse.json({ error: "Forbidden: Invalid request origin." }, { status: 403 });
  }

  const authorization = await authorizeApi("documents:manage");
  if ("response" in authorization) return authorization.response;
  const oversized = rejectOversizedUpload(request);
  if (oversized) return oversized;
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File))
      return NextResponse.json({ error: "Select a file to upload." }, { status: 400 });
    let metadataInput: unknown;
    try {
      metadataInput = JSON.parse(String(form.get("metadata") ?? "{}"));
    } catch {
      return NextResponse.json({ error: "Invalid upload metadata." }, { status: 400 });
    }
    const metadata = uploadMetadataSchema.safeParse(metadataInput);
    if (!metadata.success) {
      return NextResponse.json(
        { error: "Review the document metadata.", fields: metadata.error.flatten().fieldErrors },
        { status: 400 }
      );
    }
    const result = await ingestDocument(
      authorization.user,
      {
        bytes: new Uint8Array(await file.arrayBuffer()),
        fileName: file.name,
        claimedMimeType: file.type || undefined
      },
      metadata.data
    );
    let processing;
    try {
      processing = await processDocumentVersion(authorization.user, result.version.id);
    } catch {
      processing = { failed: true };
    }
    return NextResponse.json(
      { documentId: result.documentId, versionId: result.version.id, processing },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof DocumentManagementDeniedError)
      return NextResponse.json({ error: error.message }, { status: 403 });
    if (error instanceof FileValidationError)
      return NextResponse.json({ error: error.message, code: error.code }, { status: 415 });
    if (error instanceof DuplicateDocumentError)
      return NextResponse.json(
        { error: error.message, duplicate: error.duplicate },
        { status: 409 }
      );
    if (error instanceof IngestionSecurityError)
      return NextResponse.json({ error: error.message }, { status: 422 });
    console.error("Document upload failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "The upload could not be completed safely." },
      { status: 500 }
    );
  }
}
