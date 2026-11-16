// @vitest-environment node
/**
 * VAB Intelligence — Full Suite Runner Lifecycle & Stream Completion Tests
 *
 * Grounded in actual scripts/run-full-suite.mjs via VM sandbox execution.
 * Tests exit code contract, asynchronous stream flushing, stream failure handling,
 * signal termination, spawn failures, environment isolation, and batch file routing.
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { EventEmitter } from "node:events";
import { fileURLToPath, pathToFileURL } from "node:url";

describe("Runner Stream Completion & Lifecycle Faults (Real Source)", () => {
  const runnerFilePath = path.resolve(process.cwd(), "scripts/run-full-suite.mjs");
  const rawSource = fs.readFileSync(runnerFilePath, "utf8");
  // Strip top-level imports and replace import.meta.url for vm execution
  const preparedSource = rawSource
    .replace(/^import .*;\r?\n/gm, "")
    .replaceAll("import.meta.url", JSON.stringify(pathToFileURL(runnerFilePath).href));

  interface ProbeResult {
    name: string;
    actualExit: number;
    waitedForStream: boolean;
    directNode: boolean;
    shell: boolean;
    sanitized: boolean;
    batchIsolated: boolean;
  }

  function runRunnerProbe(options: {
    name: string;
    code: number | null;
    signal: string | null;
    streamEvent: "finish" | "error" | "timeout";
    batchName?: string;
  }): ProbeResult {
    const { name, code, signal, streamEvent, batchName = "batch03-test" } = options;
    const handlers: Record<string, (...args: unknown[]) => void> = {};
    const exits: number[] = [];
    const timerCallbacks: Array<() => void> = [];
    let spawnOptions: { command: string; args: string[]; env: Record<string, string>; shell: boolean } | undefined;
    let rawPath = "";
    let ended = false;

    const stream = new EventEmitter() as EventEmitter & {
      write: (data: unknown) => boolean;
      end: (cb?: () => void) => void;
    };
    stream.write = () => true;
    stream.end = (cb?: () => void) => {
      ended = true;
      if (cb) setTimeout(cb, 0);
    };

    const sandbox = {
      spawn(command: string, args: string[], opts: { env: Record<string, string>; shell: boolean }) {
        spawnOptions = { command, args, ...opts };
        return {
          stdout: { on() {} },
          stderr: { on() {} },
          on(event: string, fn: (...args: unknown[]) => void) {
            handlers[event] = fn;
          }
        };
      },
      createWriteStream(p: string) {
        rawPath = p;
        return stream;
      },
      mkdirSync() {},
      existsSync() {
        return true;
      },
      resolve: path.resolve,
      dirname: path.dirname,
      fileURLToPath,
      setTimeout(fn: () => void) {
        timerCallbacks.push(fn);
        return { unref() {} };
      },
      clearTimeout() {},
      console: { log() {}, error() {}, warn() {} },
      process: {
        execPath: "synthetic-node.exe",
        version: "v24.15.0-synthetic",
        platform: "win32",
        arch: "x64",
        argv: ["node", "runner", `--batch=${batchName}`],
        env: {
          DATABASE_URL: "postgresql://postgres:secret@synthetic-db.local:5432/vab",
          NODE_OPTIONS: "--require /synthetic/preload.js",
          DOTENV_CONFIG_PATH: ".env.production.local",
          LANGFUSE_SECRET_KEY: "sk-live-synthetic-telemetry",
          LIVE_AI_ENABLED: "true",
          OBSERVABILITY: "langfuse"
        },
        stdout: { write() {} },
        stderr: { write() {} },
        exit(c: number) {
          exits.push(c);
        }
      }
    };

    vm.runInNewContext(preparedSource, sandbox, {
      filename: "actual-run-full-suite-under-test.mjs"
    });

    if (name === "spawn_error") {
      handlers.error(new Error("synthetic spawn failure"));
    } else {
      handlers.close(code, signal);
    }

    const waitedForStream = ended && exits.length === 0;

    if (streamEvent === "finish") {
      stream.emit("finish");
    } else if (streamEvent === "error") {
      stream.emit("error", new Error("synthetic disk full failure"));
    } else if (streamEvent === "timeout") {
      if (timerCallbacks.length > 0) {
        timerCallbacks[0]();
      }
    }

    if (!spawnOptions) {
      throw new Error("spawn was not called in runner");
    }

    const env = spawnOptions.env;
    const sanitized =
      !env.DATABASE_URL &&
      !env.NODE_OPTIONS &&
      !env.DOTENV_CONFIG_PATH &&
      !env.LANGFUSE_SECRET_KEY &&
      env.OBSERVABILITY === "off" &&
      env.LIVE_AI_ENABLED === "false";

    const batchIsolated =
      rawPath.endsWith(`${batchName}-raw.log`) &&
      spawnOptions.args.includes(`--outputFile=docs/reviews/evidence/${batchName}-test-results.json`);

    return {
      name,
      actualExit: exits[0],
      waitedForStream,
      directNode: spawnOptions.command === "synthetic-node.exe",
      shell: spawnOptions.shell,
      sanitized,
      batchIsolated
    };
  }

  it("exits with 0 when Vitest process succeeds and log stream completes normally", () => {
    const res = runRunnerProbe({
      name: "success",
      code: 0,
      signal: null,
      streamEvent: "finish"
    });
    expect(res.actualExit).toBe(0);
    expect(res.waitedForStream).toBe(true);
    expect(res.directNode).toBe(true);
    expect(res.shell).toBe(false);
  });

  it("preserves non-zero exit code 7 on test failure when stream finishes normally", () => {
    const res = runRunnerProbe({
      name: "test_failure",
      code: 7,
      signal: null,
      streamEvent: "finish"
    });
    expect(res.actualExit).toBe(7);
    expect(res.waitedForStream).toBe(true);
  });

  it("exits with code 128 when process is terminated by OS signal (SIGTERM)", () => {
    const res = runRunnerProbe({
      name: "signal",
      code: null,
      signal: "SIGTERM",
      streamEvent: "finish"
    });
    expect(res.actualExit).toBe(128);
  });

  it("exits with code 1 when process closes with null exit code and no signal", () => {
    const res = runRunnerProbe({
      name: "null_exit",
      code: null,
      signal: null,
      streamEvent: "finish"
    });
    expect(res.actualExit).toBe(1);
  });

  it("exits with code 1 immediately on spawn failure", () => {
    const res = runRunnerProbe({
      name: "spawn_error",
      code: null,
      signal: null,
      streamEvent: "finish"
    });
    expect(res.actualExit).toBe(1);
  });

  it("converts child exit 0 to code 1 when log stream emits error (B03-01 real fault)", () => {
    const res = runRunnerProbe({
      name: "flush_error_after_success",
      code: 0,
      signal: null,
      streamEvent: "error"
    });
    expect(res.actualExit).toBe(1);
  });

  it("converts child exit 0 to code 1 when log stream hangs and safety timer fires (B03-01 real fault)", () => {
    const res = runRunnerProbe({
      name: "flush_timeout_after_success",
      code: 0,
      signal: null,
      streamEvent: "timeout"
    });
    expect(res.actualExit).toBe(1);
  });

  it("preserves child non-zero exit code 7 even if log stream subsequently errors", () => {
    const res = runRunnerProbe({
      name: "flush_error_after_failure",
      code: 7,
      signal: null,
      streamEvent: "error"
    });
    expect(res.actualExit).toBe(7);
  });

  it("enforces complete environment variable sanitization before spawning Vitest", () => {
    const res = runRunnerProbe({
      name: "env_sanitization",
      code: 0,
      signal: null,
      streamEvent: "finish"
    });
    expect(res.sanitized).toBe(true);
  });

  it("isolates log output and json result paths when --batch argument is provided", () => {
    const res = runRunnerProbe({
      name: "batch_isolation",
      code: 0,
      signal: null,
      streamEvent: "finish",
      batchName: "independent03"
    });
    expect(res.batchIsolated).toBe(true);
  });
});
