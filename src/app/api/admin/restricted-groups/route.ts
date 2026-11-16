import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { adminService } from "@/modules/admin/application/admin-service";
import { handleAdminApiError } from "@/modules/admin/application/api-errors";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

export async function GET() {
  const authorization = await authorizeApi("admin:access");
  if ("response" in authorization) return authorization.response;

  try {
    const groups = await adminService.getRestrictedGroupsList();
    return NextResponse.json({ groups });
  } catch (error) {
    return handleAdminApiError(error, "restricted_groups:get");
  }
}

export async function POST(request: Request) {
  const originResult = verifyRequestOrigin(request);
  if (!originResult.valid) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin.", code: "FORBIDDEN_ORIGIN", message: "Nguồn gốc yêu cầu không hợp lệ." },
      { status: 403 }
    );
  }

  const authorization = await authorizeApi("admin:access");
  if ("response" in authorization) return authorization.response;

  try {
    const body = (await request.json().catch(() => null)) as {
      groupId: string;
      userId: string;
      action: "ADD" | "REMOVE";
    } | null;

    if (!body || !body.groupId || !body.userId || !body.action) {
      return NextResponse.json(
        {
          error: "Vui lòng cung cấp đầy đủ thông tin bắt buộc.",
          code: "MISSING_REQUIRED_FIELDS",
          message: "Vui lòng cung cấp đầy đủ thông tin bắt buộc."
        },
        { status: 400 }
      );
    }

    const result = await adminService.updateRestrictedGroupMembership(authorization.user.id, body);
    return NextResponse.json(result);
  } catch (error) {
    return handleAdminApiError(error, "restricted_groups:update_membership");
  }
}
