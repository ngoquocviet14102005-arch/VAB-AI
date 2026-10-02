import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import {
  adminService,
  type UpdateUserAssignmentInput
} from "@/modules/admin/application/admin-service";

export async function GET(request: Request) {
  const authorization = await authorizeApi("admin:access");
  if ("response" in authorization) return authorization.response;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? undefined;
    const users = await adminService.getUsersAndAssignments(search);
    return NextResponse.json({ users });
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
    const body = (await request.json().catch(() => null)) as UpdateUserAssignmentInput | null;
    if (!body || !body.userId || !body.orgUnitId || !body.clearance || !body.accessScope) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    const result = await adminService.updateUserAssignment(authorization.user.id, body);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal Server Error" },
      { status: 500 }
    );
  }
}
