import { NextResponse } from "next/server";
import { credentialsProvider } from "@/modules/auth/infrastructure/credentials-provider";
import { createSessionToken, sessionCookieName } from "@/modules/auth/application/session";
import { loginSchema } from "@/modules/auth/application/login-schema";
import { loginRateLimiter } from "@/modules/security/application/contracts";
import { auditService } from "@/modules/audit/application/audit-service";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";
import { sanitizeReturnTo } from "@/modules/auth/application/return-to";
import { clientIp } from "@/modules/security/application/client-ip";

function loginAttemptLimit() {
  const requested = Number(process.env.E2E_LOGIN_RATE_LIMIT);
  return process.env.NODE_ENV !== "production" &&
    process.env.ENABLE_DEMO_AUTH === "true" &&
    Number.isInteger(requested) &&
    requested >= 8 &&
    requested <= 100
    ? requested
    : 8;
}

/**
 * Resolves the authoritative public/canonical base URL for HTTP 303 redirects.
 *
 * Guarantees:
 * 1. Prioritizes configured canonical APP_URL (e.g. http://127.0.0.1:13000) so internal
 *    Node request.url bindings (e.g. http://localhost:13000) do NOT produce a cross-origin
 *    Location header that triggers CSP form-action 'self' browser blocks.
 * 2. Uses verified same-origin (pre-validated against trusted allowlist) if APP_URL is absent.
 * 3. Never blindly echoes untrusted client Host, X-Forwarded-Host, or foreign Origin headers.
 */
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

function formRedirect(path: string, request: Request, verifiedOrigin?: string): NextResponse {
  const base = resolveRedirectBase(request, verifiedOrigin);
  const destination = new URL(path, base);
  return NextResponse.redirect(destination, 303);
}

export async function POST(request: Request) {
  const originResult = verifyRequestOrigin(request);
  if (!originResult.valid) {
    return NextResponse.json({ error: "Forbidden: Invalid request origin." }, { status: 403 });
  }

  const contentType = request.headers.get("content-type") ?? "";
  const isFormSubmit =
    contentType.includes("application/x-www-form-urlencoded") ||
    contentType.includes("multipart/form-data");

  const limit = await loginRateLimiter.consume(
    `login:${clientIp(request)}`,
    loginAttemptLimit(),
    60_000
  );
  if (!limit.allowed) {
    if (isFormSubmit) {
      return formRedirect("/login?error=rate_limited", request, originResult.origin);
    }
    return NextResponse.json(
      { error: "Too many attempts. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds ?? 60) } }
    );
  }

  let rawEmail = "";
  let rawPassword = "";
  let rawReturnTo = "/app";

  if (isFormSubmit) {
    try {
      const formData = await request.formData();
      rawEmail = formData.get("email")?.toString() ?? "";
      rawPassword = formData.get("password")?.toString() ?? "";
      rawReturnTo = formData.get("returnTo")?.toString() ?? "/app";
    } catch {
      return formRedirect("/login?error=invalid_request", request, originResult.origin);
    }
  } else {
    try {
      const body = (await request.json()) as { email?: string; password?: string };
      rawEmail = body?.email ?? "";
      rawPassword = body?.password ?? "";
    } catch {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
  }

  const parsed = loginSchema.safeParse({ email: rawEmail, password: rawPassword });
  if (!parsed.success) {
    if (isFormSubmit) {
      return formRedirect("/login?error=invalid_input", request, originResult.origin);
    }
    return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });
  }

  // Per-account limit as well: unlike the IP it cannot be rotated, so it caps password guessing on one account
  // even from many addresses. 20 attempts / 15 minutes leaves room for typos.
  const accountLimit = await loginRateLimiter.consume(
    `login-account:${parsed.data.email.trim().toLowerCase()}`,
    // The e2e suite logs in as the same few accounts many times; it already raises the IP limit above 8.
    loginAttemptLimit() > 8 ? 1000 : 20,
    15 * 60_000
  );
  if (!accountLimit.allowed) {
    if (isFormSubmit) {
      return formRedirect("/login?error=rate_limited", request, originResult.origin);
    }
    return NextResponse.json(
      { error: "Too many attempts. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(accountLimit.retryAfterSeconds ?? 900) } }
    );
  }

  try {
    const user = await credentialsProvider.verify(parsed.data.email, parsed.data.password);
    if (!user) {
      await auditService.record({
        action: "FAILED_LOGIN",
        resourceType: "authentication",
        outcome: "DENIED",
        metadata: { emailDomain: parsed.data.email.split("@")[1] ?? "unknown" }
      });
      if (isFormSubmit) {
        return formRedirect("/login?error=invalid_credentials", request, originResult.origin);
      }
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    const token = await createSessionToken(user);

    const safeReturnTo = sanitizeReturnTo(rawReturnTo);

    const response = isFormSubmit
      ? formRedirect(safeReturnTo, request, originResult.origin)
      : NextResponse.json({ ok: true });

    response.cookies.set(sessionCookieName(), token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: Number(process.env.AUTH_SESSION_HOURS ?? 8) * 3600
    });
    await auditService.record({
      actorId: user.id,
      action: "LOGIN",
      resourceType: "authentication",
      outcome: "SUCCESS"
    });
    return response;
  } catch (error) {
    console.error(
      "Authentication service unavailable",
      error instanceof Error ? error.message : "unknown"
    );
    if (isFormSubmit) {
      return formRedirect("/login?error=service_unavailable", request, originResult.origin);
    }
    return NextResponse.json(
      { error: "Authentication is temporarily unavailable." },
      { status: 503 }
    );
  }
}
