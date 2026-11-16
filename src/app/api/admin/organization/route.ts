import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { adminService } from "@/modules/admin/application/admin-service";
import { handleAdminApiError } from "@/modules/admin/application/api-errors";

export async function GET() {
  const authorization = await authorizeApi("admin:access");
  if ("response" in authorization) return authorization.response;

  try {
    const tree = await adminService.getOrgUnitsTree();
    return NextResponse.json({ tree });
  } catch (error) {
    return handleAdminApiError(error, "organization:get");
  }
}
