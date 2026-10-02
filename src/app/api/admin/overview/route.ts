import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { adminService } from "@/modules/admin/application/admin-service";

export async function GET() {
  const authorization = await authorizeApi("admin:access");
  if ("response" in authorization) return authorization.response;

  try {
    const stats = await adminService.getOverviewStats();
    return NextResponse.json(stats);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal Server Error" },
      { status: 500 }
    );
  }
}
