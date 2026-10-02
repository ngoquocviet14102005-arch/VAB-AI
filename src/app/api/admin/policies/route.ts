import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import {
  adminService,
  type UpdateDocumentPolicyInput
} from "@/modules/admin/application/admin-service";

export async function GET(request: Request) {
  const authorization = await authorizeApi("admin:access");
  if ("response" in authorization) return authorization.response;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? undefined;
    const policies = await adminService.getDocumentPoliciesList(search);
    return NextResponse.json({ policies });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authorization = await authorizeApi("admin:access");
  if ("response" in authorization) return authorization.response;

  try {
    const body = (await request.json().catch(() => null)) as UpdateDocumentPolicyInput | null;
    if (!body || !body.documentId || !body.ownerOrgUnitId || !body.minimumClearance) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    const result = await adminService.updateDocumentPolicy(authorization.user.id, body);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal Server Error" },
      { status: 500 }
    );
  }
}
