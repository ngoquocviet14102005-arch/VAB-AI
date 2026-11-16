import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import {
  adminService,
  updateDocumentPolicySchema
} from "@/modules/admin/application/admin-service";
import { handleAdminApiError } from "@/modules/admin/application/api-errors";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

export async function GET(request: Request) {
  const authorization = await authorizeApi("admin:access");
  if ("response" in authorization) return authorization.response;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? undefined;
    const policies = await adminService.getDocumentPoliciesList(search);
    return NextResponse.json({ policies });
  } catch (error) {
    return handleAdminApiError(error, "policies:get");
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
    const rawBody = await request.json().catch(() => null);
    const parsed = updateDocumentPolicySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Dữ liệu chính sách tài liệu không hợp lệ.",
          code: "INVALID_POLICY_DATA",
          message: "Dữ liệu chính sách tài liệu không hợp lệ.",
          details: parsed.error.format()
        },
        { status: 400 }
      );
    }

    const result = await adminService.updateDocumentPolicy(authorization.user.id, parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    return handleAdminApiError(error, "policies:update_policy");
  }
}
