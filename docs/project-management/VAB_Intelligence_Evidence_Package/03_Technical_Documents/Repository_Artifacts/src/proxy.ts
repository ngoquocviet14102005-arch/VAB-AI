import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const cookieName = process.env.AUTH_COOKIE_NAME ?? "vab_session";
  if (!request.cookies.has(cookieName)) {
    const login = new URL("/login", request.url);
    login.searchParams.set("from", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/app/:path*", "/admin/:path*", "/audit/:path*"] };
