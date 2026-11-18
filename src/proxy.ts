import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  // Generate a fresh, unpredictable cryptographic nonce per request.
  // Never accept or reflect arbitrary nonces from client requests.
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  const isCspEnforce = process.env.CSP_ENFORCE === "true";
  // `upgrade-insecure-requests` rewrites http redirects/subrequests to https. Send it only when enforcing
  // AND the public URL is https; over plain http it breaks redirects (e.g. logout -> ERR_SSL_PROTOCOL_ERROR).
  const upgradeInsecure = isCspEnforce && /^https:\/\//i.test(process.env.APP_URL ?? "");
  const cspHeaderKey = isCspEnforce
    ? "Content-Security-Policy"
    : "Content-Security-Policy-Report-Only";

  // Strict CSP with nonce for Next.js 16 dynamic hydration & inline bootstrap scripts
  const cspHeader = `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""};
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data:;
    font-src 'self' data:;
    connect-src 'self';
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';${upgradeInsecure ? "\n    upgrade-insecure-requests;" : ""}
  `
    .replace(/\s{2,}/g, " ")
    .trim();

  // Strip any untrusted client-supplied nonce and inject verified server nonce + CSP
  // into request headers so Next.js SSR extracts it via getScriptNonceFromHeader.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete("x-nonce");
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", cspHeader);
  requestHeaders.set("content-security-policy-report-only", cspHeader);

  // Authentication check for protected enterprise routes
  const cookieName = process.env.AUTH_COOKIE_NAME ?? "vab_session";
  const pathname = request.nextUrl.pathname;
  if (
    (pathname.startsWith("/app") ||
      pathname.startsWith("/admin") ||
      pathname.startsWith("/audit")) &&
    !request.cookies.has(cookieName)
  ) {
    let redirectBase: URL | string = request.url;
    if (process.env.APP_URL) {
      try {
        const canonical = new URL(process.env.APP_URL);
        if (canonical.origin && canonical.origin !== "null") {
          redirectBase = canonical;
        }
      } catch {
        // Fall through
      }
    }
    const login = new URL("/login", redirectBase);
    login.searchParams.set("from", pathname);
    const redirectResponse = NextResponse.redirect(login);
    redirectResponse.headers.set(cspHeaderKey, cspHeader);
    return redirectResponse;
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders
    }
  });

  response.headers.set(cspHeaderKey, cspHeader);
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all page and document request paths except:
     * - api (handled by dedicated route handler security policies)
     * - _next/static (static client bundles)
     * - _next/image (image optimization)
     * - favicon.ico, brand images
     */
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|brand).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" }
      ]
    }
  ]
};
