import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { adminService } from "@/modules/admin/application/admin-service";
import { handleAdminApiError } from "@/modules/admin/application/api-errors";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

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
      userId: string;
      documentId: string;
    } | null;

    if (!body || !body.userId || !body.documentId) {
      return NextResponse.json(
        {
          error: "Vui lòng chọn người dùng và tài liệu để mô phỏng.",
          code: "MISSING_SIMULATION_TARGET",
          message: "Vui lòng chọn người dùng và tài liệu để mô phỏng."
        },
        { status: 400 }
      );
    }

    const result = await adminService.simulateAccess({
      userId: body.userId,
      documentId: body.documentId
    });

    return NextResponse.json({ result });
  } catch (error) {
    return handleAdminApiError(error, "simulator:simulate");
  }
}
