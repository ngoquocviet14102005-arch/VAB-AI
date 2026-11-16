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
  // Browsers ignore (and warn about) this directive in a Report-Only policy; only send it when enforcing.
  ...(isCspEnforce ? ["upgrade-insecure-requests"] : [])
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: ["127.0.0.1"],
  poweredByHeader: false,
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
