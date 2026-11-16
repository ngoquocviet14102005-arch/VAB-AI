import { createServer } from "node:http";
import next from "next";

const hostname = "127.0.0.1";
const port = Number(process.env.PORT ?? 3000);
const app = next({ dev: true, hostname, port });
const handle = app.getRequestHandler();

process.on("uncaughtException", (err) => {
  console.error("[SERVER FATAL] uncaughtException:", err);
});
process.on("unhandledRejection", (reason) => {
  console.error("[SERVER FATAL] unhandledRejection:", reason);
});

await app.prepare();
const server = createServer((request, response) => handle(request, response));
await new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(port, hostname, resolve);
});
console.log(`Playwright Next.js server ready at http://${hostname}:${port}`);
process.send?.({ type: "ready" });

let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  server.closeIdleConnections?.();
  server.closeAllConnections?.();
  await new Promise((resolve) => server.close(resolve));
  await app.close();
  process.exit(0);
}

process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());
process.on("message", (message) => {
  if (message && typeof message === "object" && message.type === "shutdown") {
    void shutdown();
  }
});
