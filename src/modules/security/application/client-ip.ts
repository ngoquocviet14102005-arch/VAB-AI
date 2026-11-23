import "server-only";

/**
 * Best-effort client IP for rate limiting.
 *
 * The leftmost X-Forwarded-For entry is whatever the client sent and must never be trusted: an attacker can
 * rotate it on every request to dodge per-IP limits. Each proxy appends the address it saw, so the entry
 * TRUSTED_PROXY_HOPS positions from the right (default 1 = the address our nearest proxy saw) is the first
 * value the client cannot forge. Set TRUSTED_PROXY_HOPS to the number of proxies in front of the app.
 */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const entries = forwarded
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
    const configured = Number(process.env.TRUSTED_PROXY_HOPS ?? 1);
    const hops = Number.isInteger(configured) && configured >= 1 ? configured : 1;
    const entry = entries[Math.max(0, entries.length - hops)];
    if (entry) return entry;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
