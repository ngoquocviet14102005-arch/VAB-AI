import { NextResponse } from "next/server";
import { credentialsProvider } from "@/modules/auth/infrastructure/credentials-provider";
import { createSessionToken, sessionCookieName } from "@/modules/auth/application/session";
import { loginSchema } from "@/modules/auth/application/login-schema";
import { loginRateLimiter } from "@/modules/security/application/contracts";
import { auditService } from "@/modules/audit/application/audit-service";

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

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = await loginRateLimiter.consume(`login:${ip}`, loginAttemptLimit(), 60_000);
  if (!limit.allowed)
    return NextResponse.json(
      { error: "Too many attempts. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds ?? 60) } }
    );

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });

  try {
    const user = await credentialsProvider.verify(parsed.data.email, parsed.data.password);
    if (!user) {
      await auditService.record({
        action: "FAILED_LOGIN",
        resourceType: "authentication",
        outcome: "DENIED",
        metadata: { emailDomain: parsed.data.email.split("@")[1] ?? "unknown" }
      });
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    const token = await createSessionToken(user);
    const response = NextResponse.json({ ok: true });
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
    return NextResponse.json(
      { error: "Authentication is temporarily unavailable." },
      { status: 503 }
    );
  }
}
