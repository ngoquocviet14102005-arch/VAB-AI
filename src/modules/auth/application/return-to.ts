/**
 * VAB Intelligence — Shared Internal Route & ReturnTo Boundary Sanitizer (Phase 6 / T239)
 *
 * Guarantees that authentication redirection paths strictly stay within the authoritative
 * `/app` application route subtree, whether evaluated server-side during HTTP 303 form POST redirects
 * or client-side during React SPA route transitions (`router.replace`).
 *
 * Security Invariants:
 * 1. Normalized Path Validation: Pathname after WHATWG URL normalization must be strictly equal
 *    to `/app` or start with `/app/`.
 * 2. Origin & Authority Containment: Base origin is strictly locked to prevent protocol-relative (`//`),
 *    backslash (`/\\`), or authority open redirects to external hosts.
 * 3. Traversal Resistance: Path traversal sequences (`/app/../application`, `/app/%2e%2e/application`,
 *    `/app/..%2fapplication`, `/app/..`, etc.) that escape the `/app` subtree fallback safely to `/app`.
 * 4. Sibling Route Resistance: Sibling prefixes (e.g. `/application`, `/app-admin`, `/app_settings`)
 *    fallback safely to `/app`.
 * 5. Positive Routing Preservation: Legitimate nested sub-paths (`/app/cases/123`) and valid query
 *    strings (`/app/knowledge?tab=regulations`) within `/app` are preserved.
 */

export function sanitizeReturnTo(rawReturnTo: unknown): string {
  if (typeof rawReturnTo !== "string") return "/app";
  const trimmed = rawReturnTo.trim();
  if (!trimmed.startsWith("/app") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return "/app";
  }
  try {
    const resolved = new URL(trimmed, "http://127.0.0.1");
    if (resolved.origin !== "http://127.0.0.1") {
      return "/app";
    }
    const pathname = resolved.pathname;
    if (pathname !== "/app" && !pathname.startsWith("/app/")) {
      return "/app";
    }
    try {
      const decoded = decodeURI(pathname);
      if (decoded !== "/app" && !decoded.startsWith("/app/")) {
        return "/app";
      }
      if (decoded.includes("/..") || decoded.includes("../")) {
        return "/app";
      }
    } catch {
      return "/app";
    }
    return pathname + resolved.search;
  } catch {
    return "/app";
  }
}
