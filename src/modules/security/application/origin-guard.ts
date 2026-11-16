import "server-only";

/**
 * VAB Intelligence — Origin & CSRF Verification Helper (Phase 6 / T239)
 *
 * Provides origin verification for state-changing mutation requests (POST, PUT, PATCH, DELETE)
 * across Next.js Route Handlers.
 *
 * Security Guarantees:
 * 1. Strict Target Matching: Compares scheme, hostname, and effective port against trusted origin.
 * 2. Header Injection Defense: Does NOT blindly trust client-supplied X-Forwarded-Host or
 *    X-Forwarded-Proto unless explicit ingress proxy trust is configured via TRUSTED_PROXY=true.
 * 3. Fail-Closed on Unproven Mutations: State-changing requests lacking Origin AND Referer
 *    are rejected for browser mutations (cannot be presumed internal without explicit provenance).
 * 4. Safe Methods: GET, HEAD, OPTIONS without Origin/Referer are permitted by default.
 */

export interface OriginGuardOptions {
  /** Explicit trusted origins allowlist (e.g. ['https://vab.bank.vn']) */
  trustedOrigins?: string[];
  /** Whether to trust X-Forwarded-Host/Proto headers (requires verified ingress) */
  trustForwardedHeaders?: boolean;
  /** Allow missing Origin/Referer for safe idempotent read methods (GET, HEAD, OPTIONS) */
  allowMissingForSafeMethods?: boolean;
  /** Allow missing Origin for server-to-server calls with authenticated machine provenance */
  allowMissingProvenance?: boolean;
}

export interface OriginCheckResult {
  valid: boolean;
  reason:
    | "SAME_ORIGIN"
    | "CROSS_ORIGIN_DENIED"
    | "MALFORMED_ORIGIN"
    | "SAFE_METHOD_NO_ORIGIN"
    | "INTERNAL_PROVENANCE";
  origin?: string;
  expectedOrigin?: string;
}

/**
 * Determines the authoritative expected target origin for the incoming request.
 */
function resolveExpectedOrigin(request: Request, trustForwarded: boolean): string {
  // If behind a trusted ingress proxy and explicit trust is active
  if (trustForwarded && process.env.TRUSTED_PROXY === "true") {
    const fHost = request.headers.get("x-forwarded-host");
    const fProto = request.headers.get("x-forwarded-proto") || "https";
    if (fHost) {
      return `${fProto}://${fHost}`.toLowerCase();
    }
  }

  // Authoritative target origin from the request URL itself
  try {
    const url = new URL(request.url);
    return url.origin.toLowerCase();
  } catch {
    return "";
  }
}

/**
 * Verifies whether an incoming request's Origin or Referer matches the authoritative target origin.
 *
 * @param request Standard web Request or NextRequest
 * @param options Configuration options for origin validation
 * @returns OriginCheckResult with validation verdict and reason
 */
export function verifyRequestOrigin(
  request: Request,
  options?: OriginGuardOptions
): OriginCheckResult {
  const trustForwarded = options?.trustForwardedHeaders ?? false;
  const expectedOrigin = resolveExpectedOrigin(request, trustForwarded);

  if (!expectedOrigin) {
    return { valid: false, reason: "CROSS_ORIGIN_DENIED" };
  }

  const allowlist = new Set<string>([expectedOrigin]);
  if (options?.trustedOrigins) {
    for (const o of options.trustedOrigins) {
      allowlist.add(o.toLowerCase());
    }
  }
  if (process.env.APP_URL) {
    try {
      allowlist.add(new URL(process.env.APP_URL).origin.toLowerCase());
    } catch {
      // Ignore invalid APP_URL
    }
  }

  const originHeader = request.headers.get("origin");

  // 1. Check Origin Header (Standard for CORS and browser POST/fetch mutations)
  if (originHeader !== null) {
    if (originHeader === "null") {
      return { valid: false, reason: "CROSS_ORIGIN_DENIED", origin: "null", expectedOrigin };
    }
    try {
      const parsedOrigin = new URL(originHeader);
      const normalizedOrigin = parsedOrigin.origin.toLowerCase();

      if (allowlist.has(normalizedOrigin)) {
        return {
          valid: true,
          reason: "SAME_ORIGIN",
          origin: normalizedOrigin,
          expectedOrigin
        };
      }

      return {
        valid: false,
        reason: "CROSS_ORIGIN_DENIED",
        origin: normalizedOrigin,
        expectedOrigin
      };
    } catch {
      return { valid: false, reason: "MALFORMED_ORIGIN", origin: originHeader };
    }
  }

  // 2. Fallback to Referer header if Origin is omitted
  const refererHeader = request.headers.get("referer");
  if (refererHeader) {
    try {
      const parsedReferer = new URL(refererHeader);
      const normalizedRefererOrigin = parsedReferer.origin.toLowerCase();

      if (allowlist.has(normalizedRefererOrigin)) {
        return {
          valid: true,
          reason: "SAME_ORIGIN",
          origin: normalizedRefererOrigin,
          expectedOrigin
        };
      }

      return {
        valid: false,
        reason: "CROSS_ORIGIN_DENIED",
        origin: normalizedRefererOrigin,
        expectedOrigin
      };
    } catch {
      return { valid: false, reason: "MALFORMED_ORIGIN" };
    }
  }

  // 3. Neither Origin nor Referer is present: evaluate method & policy
  const method = (request.method || "GET").toUpperCase();
  const isSafeMethod = ["GET", "HEAD", "OPTIONS"].includes(method);

  if (isSafeMethod) {
    if (options?.allowMissingForSafeMethods !== false) {
      return { valid: true, reason: "SAFE_METHOD_NO_ORIGIN", expectedOrigin };
    }
  }

  // Server-to-server or internal API with explicit provenance option
  if (options?.allowMissingProvenance) {
    return { valid: true, reason: "INTERNAL_PROVENANCE", expectedOrigin };
  }

  // Fail closed: Browser mutations without Origin or Referer cannot be proven same-origin
  return { valid: false, reason: "CROSS_ORIGIN_DENIED", expectedOrigin };
}

/**
 * Route handler boundary enforcement helper.
 * Returns a 403 Response if origin validation fails, or null if valid.
 */
export function enforceRequestOrigin(
  request: Request,
  options?: OriginGuardOptions
): Response | null {
  const result = verifyRequestOrigin(request, options);
  if (!result.valid) {
    return Response.json(
      {
        error: "FORBIDDEN_ORIGIN",
        message: "Yêu cầu bị từ chối do nguồn gốc không hợp lệ (Origin mismatch)."
      },
      { status: 403 }
    );
  }
  return null;
}
