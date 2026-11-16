import { NextResponse } from "next/server";
import { getCurrentUser, sessionCookieName } from "@/modules/auth/application/session";
import { auditService } from "@/modules/audit/application/audit-service";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (user)
    await auditService.record({
      actorId: user.id,
      action: "LOGOUT",
      resourceType: "authentication",
      outcome: "SUCCESS"
    });
  const response = NextResponse.redirect(new URL("/login", request.url), 303);
  response.cookies.set(sessionCookieName(), "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0
  });
  return response;
}
