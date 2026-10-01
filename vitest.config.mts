import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    globals: true,
    // Database suites temporarily mutate shared seeded ACL fixtures; run files serially so
    // an intentional revocation in one suite cannot leak into another suite's assertion.
    fileParallelism: false,
    exclude: ["e2e/**", "node_modules/**"]
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "server-only": path.resolve(import.meta.dirname, "./src/test/server-only.ts")
    }
  }
});
