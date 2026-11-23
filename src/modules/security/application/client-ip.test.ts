// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import { clientIp } from "./client-ip";

const req = (headers: Record<string, string>) => new Request("http://localhost/api", { headers });

describe("clientIp", () => {
  afterEach(() => {
    delete process.env.TRUSTED_PROXY_HOPS;
  });

  it("ignores client-forged leftmost X-Forwarded-For entries", () => {
    // The client sent "6.6.6.6"; our single proxy appended the real address it saw.
    expect(clientIp(req({ "x-forwarded-for": "6.6.6.6, 203.0.113.9" }))).toBe("203.0.113.9");
  });

  it("returns the same key however the forged part is rotated", () => {
    const a = clientIp(req({ "x-forwarded-for": "1.1.1.1, 203.0.113.9" }));
    const b = clientIp(req({ "x-forwarded-for": "2.2.2.2, 203.0.113.9" }));
    expect(a).toBe(b);
  });

  it("honours TRUSTED_PROXY_HOPS for chains of proxies", () => {
    process.env.TRUSTED_PROXY_HOPS = "2";
    expect(clientIp(req({ "x-forwarded-for": "6.6.6.6, 203.0.113.9, 10.0.0.2" }))).toBe(
      "203.0.113.9"
    );
  });

  it("falls back to x-real-ip, then to a shared bucket", () => {
    expect(clientIp(req({ "x-real-ip": "198.51.100.4" }))).toBe("198.51.100.4");
    expect(clientIp(req({}))).toBe("unknown");
  });
});
