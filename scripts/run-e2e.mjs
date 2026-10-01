import { fork, spawn } from "node:child_process";
import { once } from "node:events";
import { cleanSyntheticTestData } from "./clean-test-data.mjs";

const server = fork("./scripts/playwright-server.mjs", [], {
  env: {
    ...process.env,
    ENABLE_DEMO_AUTH: "true",
    AI_PROVIDER: "fake",
    AI_MODEL: "deterministic-grounded-v1",
    EMBEDDING_PROVIDER: "fake",
    EMBEDDING_MODEL: "deterministic-hash-v1",
    E2E_LOGIN_RATE_LIMIT: "100",
    AUTH_SECRET: process.env.AUTH_SECRET ?? "e2e-only-secret-that-is-at-least-32-characters"
  },
  stdio: ["inherit", "inherit", "inherit", "ipc"]
});

await new Promise((resolve, reject) => {
  const onMessage = (message) => {
    if (message && typeof message === "object" && message.type === "ready") {
      server.off("error", reject);
      resolve();
    }
  };
  server.once("error", reject);
  server.once("exit", (code) => reject(new Error(`E2E server exited before readiness (${code})`)));
  server.on("message", onMessage);
});

let exitCode = 1;
try {
  const playwright = spawn(
    process.execPath,
    ["./node_modules/@playwright/test/cli.js", "test", ...process.argv.slice(2)],
    { env: process.env, stdio: "inherit" }
  );
  const [code] = await once(playwright, "exit");
  exitCode = typeof code === "number" ? code : 1;
} finally {
  server.send({ type: "shutdown" });
  const cleanupTimeout = setTimeout(() => {
    console.error("The E2E server did not acknowledge shutdown within 15 seconds.");
    server.kill();
  }, 15_000);
  await once(server, "exit");
  clearTimeout(cleanupTimeout);

  // Clean up any synthetic test records generated during this E2E run
  await cleanSyntheticTestData({ verbose: false });
}

process.exitCode = exitCode;
