import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { adminService } from "@/modules/admin/application/admin-service";

export async function GET() {
  const authorization = await authorizeApi("admin:access");
  if ("response" in authorization) return authorization.response;

  try {
    const groups = await adminService.getRestrictedGroupsList();
    return NextResponse.json({ groups });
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
    const body = (await request.json().catch(() => null)) as {
      groupId: string;
      userId: string;
      action: "ADD" | "REMOVE";
    } | null;

    if (!body || !body.groupId || !body.userId || !body.action) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    const result = await adminService.updateRestrictedGroupMembership(authorization.user.id, body);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal Server Error" },
      { status: 500 }
    );
  }
}
