export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds?: number;
}
export interface RateLimiter {
  consume(key: string, limit: number, windowMs: number): Promise<RateLimitResult>;
}
export interface PiiRedactionService {
  redact(input: string): Promise<{ text: string; redactionCount: number }>;
}
export interface FileScanner {
  scan(input: { storageKey: string; mimeType: string; fileName: string }): Promise<{
    safe: boolean;
    provider: string;
    signature?: string;
    reason?: string;
    scannedAt: Date;
    productionReady: boolean;
  }>;
}

class MemoryRateLimiter implements RateLimiter {
  private readonly buckets = new Map<string, { count: number; resetsAt: number }>();
  private lastSweep = 0;
  async consume(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    const now = Date.now();
    // Drop expired buckets periodically so many distinct keys cannot grow the map without bound.
    if (now - this.lastSweep > 60_000) {
      this.lastSweep = now;
      for (const [k, b] of this.buckets) if (b.resetsAt <= now) this.buckets.delete(k);
    }
    const bucket = this.buckets.get(key);
    if (!bucket || bucket.resetsAt <= now) {
      this.buckets.set(key, { count: 1, resetsAt: now + windowMs });
      return { allowed: true };
    }
    bucket.count += 1;
    return bucket.count <= limit
      ? { allowed: true }
      : { allowed: false, retryAfterSeconds: Math.ceil((bucket.resetsAt - now) / 1000) };
  }
}

export const loginRateLimiter: RateLimiter = new MemoryRateLimiter();
