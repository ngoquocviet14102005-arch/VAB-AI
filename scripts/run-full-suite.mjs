#!/usr/bin/env node
/**
 * VAB Intelligence — Permanent Sanitized Offline Test Suite Runner
 *
 * Enforces strict banking security invariants:
 * 1. Sanitizes environment: drops DATABASE_URL, connection strings, secrets, Langfuse keys,
 *    and inherited Node options / dotenv preload.
 * 2. Sets LIVE_AI_ENABLED = "false" and OBSERVABILITY = "off".
 * 3. Runs the full offline test suite deterministically via direct Node execution of Vitest.
 * 4. Captures spawn errors and process signals, ensuring any abnormal termination exits non-zero.
 * 5. Fully flushes raw log stream to docs/reviews/evidence/batch02-raw.log before exit.
 * 6. Persists structured JSON results to docs/reviews/evidence/batch02-test-results.json.
 */

import { spawn } from "node:child_process";
import { createWriteStream, mkdirSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const evidenceDir = resolve(rootDir, "docs", "reviews", "evidence");

if (!existsSync(evidenceDir)) {
  mkdirSync(evidenceDir, { recursive: true });
}

const batchName =
  process.env.BATCH_NAME ||
  (Array.isArray(process.argv) ? process.argv.find((a) => a.startsWith("--batch="))?.split("=")[1] : undefined) ||
  "batch03";

const rawLogPath = resolve(evidenceDir, `${batchName}-raw.log`);
const jsonResultRelative = `docs/reviews/evidence/${batchName}-test-results.json`;
const jsonResultPath = resolve(rootDir, jsonResultRelative);

console.log("================================================================================");
console.log(` VAB Intelligence — Offline Test Suite Runner (${batchName})`);
console.log("================================================================================");
console.log(`Root Directory: ${rootDir}`);
console.log(`Node Version:   ${process.version}`);
console.log(`Timestamp:      ${new Date().toISOString()}`);
console.log(`Raw Log Dest:   ${rawLogPath}`);
console.log(`JSON Log Dest:  ${jsonResultPath}`);

// ── Environment Sanitization Guard ───────────────────────────────────────────
const cleanEnv = { ...process.env };

// Strip database connection strings and cloud credentials
delete cleanEnv.DATABASE_URL;
delete cleanEnv.POSTGRES_URL;
delete cleanEnv.SUPABASE_URL;
delete cleanEnv.SUPABASE_ANON_KEY;
delete cleanEnv.SUPABASE_SERVICE_ROLE_KEY;
delete cleanEnv.AUTH_SECRET;
delete cleanEnv.OPENAI_API_KEY;
delete cleanEnv.GEMINI_API_KEY;
delete cleanEnv.CLOUDFLARE_API_TOKEN;
delete cleanEnv.AWS_ACCESS_KEY_ID;
delete cleanEnv.AWS_SECRET_ACCESS_KEY;

// Strip Langfuse & observability export credentials
delete cleanEnv.LANGFUSE_SECRET_KEY;
delete cleanEnv.LANGFUSE_PUBLIC_KEY;
delete cleanEnv.LANGFUSE_BASEURL;
delete cleanEnv.LANGFUSE_HOST;

// Strip Node options and dotenv injection
delete cleanEnv.NODE_OPTIONS;
for (const key of Object.keys(cleanEnv)) {
  if (key.startsWith("DOTENV_")) {
    delete cleanEnv[key];
  }
}

// Enforce offline, mock-only, deterministic execution
cleanEnv.NODE_ENV = "test";
cleanEnv.VITEST = "true";
cleanEnv.LIVE_AI_ENABLED = "false";
cleanEnv.OBSERVABILITY = "off";

console.log("Security Policy: Preload, DATABASE_URL & Cloud API Credentials completely unmapped.");
console.log("Starting Vitest execution...\n");

const logStream = createWriteStream(rawLogPath, { flags: "w" });

const runnerHeader = [
  "================================================================================",
  " VAB Intelligence — Full Offline Test Suite Execution Log",
  ` Timestamp:   ${new Date().toISOString()}`,
  ` Node:        ${process.version}`,
  ` Platform:    ${process.platform} (${process.arch})`,
  " Security:    DATABASE_URL unmapped, zero cloud credentials inherited",
  "================================================================================\n"
].join("\n");

logStream.write(runnerHeader);

// Execute local Vitest entry directly via node without shell wrapping
const vitestEntry = resolve(rootDir, "node_modules", "vitest", "vitest.mjs");
const vitestArgs = [
  vitestEntry,
  "run",
  "--reporter=verbose",
  "--reporter=json",
  `--outputFile=${jsonResultRelative}`
];

const vitestProc = spawn(process.execPath, vitestArgs, {
  cwd: rootDir,
  env: cleanEnv,
  shell: false,
  stdio: ["ignore", "pipe", "pipe"]
});

vitestProc.stdout.on("data", (data) => {
  process.stdout.write(data);
  logStream.write(data);
});

vitestProc.stderr.on("data", (data) => {
  process.stderr.write(data);
  logStream.write(data);
});

let isExited = false;
function finishAndExit(initialExitCode) {
  if (isExited) return;
  isExited = true;

  let didExit = false;
  let safetyTimer = null;

  const doExit = (finalCode, reason) => {
    if (didExit) return;
    didExit = true;
    if (safetyTimer) {
      try {
        if (typeof clearTimeout === "function") {
          clearTimeout(safetyTimer);
        } else if (typeof globalThis !== "undefined" && typeof globalThis.clearTimeout === "function") {
          globalThis.clearTimeout(safetyTimer);
        }
      } catch {
        // ignore
      }
      safetyTimer = null;
    }
    if (logStream && typeof logStream.removeListener === "function") {
      try {
        logStream.removeListener("finish", onFinish);
        logStream.removeListener("error", onError);
      } catch {
        // ignore
      }
    }
    if (reason && finalCode !== 0) {
      try {
        (console.error || console.log)(`\n[Runner] Stream notice (${reason}), exiting with code ${finalCode}\n`);
      } catch {}
    }
    process.exit(finalCode);
  };

  const onFinish = () => {
    doExit(initialExitCode, "finish");
  };

  const onError = () => {
    const streamErrorCode = initialExitCode !== 0 ? initialExitCode : 1;
    doExit(streamErrorCode, "stream_error");
  };

  const onTimeout = () => {
    const timeoutCode = initialExitCode !== 0 ? initialExitCode : 1;
    doExit(timeoutCode, "flush_timeout");
  };

  try {
    if (logStream && typeof logStream.end === "function") {
      if (typeof logStream.once === "function") {
        logStream.once("finish", onFinish);
        logStream.once("error", onError);
        // Safety timeout to ensure process terminates even if stream hangs
        safetyTimer = setTimeout(onTimeout, 1500);
        safetyTimer.unref?.();
        logStream.end();
      } else if (logStream.end.length > 0) {
        logStream.end(() => {
          doExit(initialExitCode, "end_callback");
        });
      } else {
        logStream.end();
        doExit(initialExitCode, "end_sync");
      }
    } else {
      doExit(initialExitCode, "no_stream");
    }
  } catch {
    const catchCode = initialExitCode !== 0 ? initialExitCode : 1;
    doExit(catchCode, "exception");
  }
}

vitestProc.on("error", (err) => {
  const errMsg = `\n[Runner] Failed to spawn Vitest process: ${err.message}\n`;
  (console.error || console.log)(errMsg);
  logStream.write(errMsg);
  finishAndExit(1);
});

vitestProc.on("close", (code, signal) => {
  let exitCode = 1;
  if (signal) {
    const sigMsg = `\n[Runner] Vitest process terminated by signal: ${signal}\n`;
    (console.error || console.log)(sigMsg);
    logStream.write(sigMsg);
    exitCode = 128;
  } else if (typeof code === "number") {
    exitCode = code;
  }
  const exitMsg = `\n[Runner] Vitest process completed with exit code: ${exitCode}\n`;
  console.log(exitMsg);
  logStream.write(exitMsg);
  finishAndExit(exitCode);
});
