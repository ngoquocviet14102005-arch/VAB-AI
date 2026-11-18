import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const isCspEnforce = process.env.CSP_ENFORCE === "true";

// Canonical T237: Prototype starts with Report-Only; can enforce when UI stability is verified.
const cspHeaderKey = isCspEnforce
  ? "Content-Security-Policy"
  : "Content-Security-Policy-Report-Only";

const cspDirectives = [
  "default-src 'self'",
  `script-src 'self'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Browsers ignore (and warn about) this directive in a Report-Only policy, and over plain http it breaks
  // redirects; only send it when enforcing and the public URL is https (same rule as src/proxy.ts).
  ...(isCspEnforce && /^https:\/\//i.test(process.env.APP_URL ?? "") ? ["upgrade-insecure-requests"] : [])
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: ["127.0.0.1"],
  poweredByHeader: false,
  // `path.resolve(process.cwd())` in the reranker/Presidio adapters makes the tracer pull the whole project into
  // `.next/standalone` (docs, local storage in `.data`, run artifacts in `work`, sources, e2e). Keep those out.
  // The Python adapter scripts under `scripts/` are still traced because they are needed at runtime.
  outputFileTracingExcludes: {
    "/*": [
      "./work/**/*",
      "./docs/**/*",
      "./.data/**/*",
      "./scratch/**/*",
      "./tmp/**/*",
      "./Prompt/**/*",
      "./project-management/**/*",
      "./e2e/**/*",
      "./evaluation/**/*",
      "./.claude/**/*",
      "./.vitest/**/*",
      "./.artifact-runtime/**/*",
      "./test-results/**/*",
      "./playwright-report/**/*",
      "./.venv-*/**/*"
    ]
  },
  experimental: {
    cpus: 4,
    optimizePackageImports: ["lucide-react", "framer-motion"]
  },
  headers: async () => [
    {
      source: "/api/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: cspHeaderKey, value: cspDirectives }
      ]
    },
    {
      source: "/((?!api).*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }
      ]
    }
  ]
};

export default nextConfig;
