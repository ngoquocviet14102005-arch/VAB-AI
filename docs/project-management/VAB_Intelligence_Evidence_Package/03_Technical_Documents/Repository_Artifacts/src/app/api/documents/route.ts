import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { listAuthorizedDocuments } from "@/modules/documents/application/document-repository";
import { listQuerySchema } from "@/modules/documents/application/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authorization = await authorizeApi("documents:read");
  if ("response" in authorization) return authorization.response;
  const url = new URL(request.url);
  const parsed = listQuerySchema.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid document filters." }, { status: 400 });
  try {
    return NextResponse.json(await listAuthorizedDocuments(authorization.user, parsed.data));
  } catch (error) {
    console.error("Document list unavailable", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Documents are temporarily unavailable." }, { status: 503 });
  }
}
