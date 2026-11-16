import { NextResponse } from "next/server";
import {
  getCurrentUser,
  revokeUserSessions,
  sessionCookieName
} from "@/modules/auth/application/session";
import { auditService } from "@/modules/audit/application/audit-service";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

function resolveRedirectBase(request: Request, verifiedOrigin?: string): URL {
  if (process.env.APP_URL) {
    try {
      const canonical = new URL(process.env.APP_URL);
      if (canonical.origin && canonical.origin !== "null") {
        return canonical;
      }
    } catch {
      // Fall through if malformed APP_URL
    }
  }

  if (verifiedOrigin) {
    try {
      const originUrl = new URL(verifiedOrigin);
      if (originUrl.origin && originUrl.origin !== "null") {
        return originUrl;
      }
    } catch {
      // Fall through
    }
  }

  return new URL(request.url);
}

export async function POST(request: Request) {
  const originResult = verifyRequestOrigin(request);
  if (!originResult.valid) {
    return NextResponse.json({ error: "Forbidden: Invalid request origin." }, { status: 403 });
  }

  let user = null;
  try {
    user = await getCurrentUser();
  } catch (error) {
    console.error(
      "[Auth] Logout session lookup error:",
      error instanceof Error ? error.message : "unknown"
    );
    return NextResponse.json(
      { error: "Lỗi hệ thống khi tra cứu phiên đăng xuất.", code: "SESSION_LOOKUP_FAILED" },
      { status: 500 }
    );
  }

  if (user) {
    try {
      await revokeUserSessions(user.id);
      await auditService.record({
        actorId: user.id,
        action: "LOGOUT",
        resourceType: "authentication",
        outcome: "SUCCESS"
      });
    } catch (error) {
      console.error(
        "[Auth] Logout revocation error:",
        error instanceof Error ? error.message : "unknown"
      );
      return NextResponse.json(
        { error: "Lỗi hệ thống khi thu hồi phiên đăng nhập.", code: "REVOCATION_FAILED" },
        { status: 500 }
      );
    }
  }
  const redirectBase = resolveRedirectBase(request, originResult.origin);
  const response = NextResponse.redirect(new URL("/login", redirectBase), 303);
  response.cookies.set(sessionCookieName(), "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0
  });
  return response;
}
