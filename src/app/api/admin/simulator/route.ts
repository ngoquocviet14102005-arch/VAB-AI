import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { adminService } from "@/modules/admin/application/admin-service";

export async function POST(request: Request) {
  const authorization = await authorizeApi("admin:access");
  if ("response" in authorization) return authorization.response;

  try {
    const body = (await request.json().catch(() => null)) as {
      userId: string;
      documentId: string;
    } | null;

    if (!body || !body.userId || !body.documentId) {
      return NextResponse.json(
        { error: "Missing required userId or documentId." },
        { status: 400 }
      );
    }

    const result = await adminService.simulateAccess({
      userId: body.userId,
      documentId: body.documentId
    });

    return NextResponse.json({ result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal Server Error" },
      { status: 500 }
    );
  }
}
