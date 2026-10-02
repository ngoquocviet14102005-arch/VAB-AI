/**
 * VAB Intelligence — Microsoft Presidio PII Guard Adapter (Phase 4.8D)
 *
 * Provides an isolated process boundary between VAB Intelligence (Node.js)
 * and Microsoft Presidio (Python) running in a dedicated Python virtual environment.
 *
 * SECURITY ORDER & FAIL-CLOSED GUARANTEE:
 *   PII detection and masking operates strictly at the external provider outbound boundary.
 *   Pipeline: user input -> authorization/retrieval -> authorized contexts only
 *             -> PII detection -> masking/anonymization -> external LLM provider
 *             -> response handling
 *
 *   If PII_GUARD=presidio and Presidio fails, times out, or is unavailable:
 *   THE SYSTEM FAILS CLOSED. Unmasked text is NEVER transmitted to an external provider.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface DetectedEntity {
  entityType: string;
  start: number;
  end: number;
  score?: number;
}

export interface PiiGuardResult {
  maskedText: string;
  detectedEntities: DetectedEntity[];
  guardEngine: "presidio" | "off";
  fallbackUsed: boolean;
  fallbackReason?: string;
  processingLatencyMs: number;
}

export interface PiiGuardOptions {
  timeoutMs?: number;
  scoreThreshold?: number;
  entities?: string[];
}

export interface PiiGuardAdapter {
  readonly engineName: "presidio" | "off";
  mask(text: string, options?: PiiGuardOptions): Promise<PiiGuardResult>;
  maskBatch?(texts: string[], options?: PiiGuardOptions): Promise<PiiGuardResult[]>;
}

export class PiiGuardError extends Error {
  readonly code:
    "PREVENTED_PII_LEAK_ON_GUARD_FAILURE" | "PII_GUARD_TIMEOUT" | "PII_GUARD_UNAVAILABLE";
  readonly details?: string;

  constructor(
    message: string,
    code: "PREVENTED_PII_LEAK_ON_GUARD_FAILURE" | "PII_GUARD_TIMEOUT" | "PII_GUARD_UNAVAILABLE",
    details?: string
  ) {
    super(message);
    this.name = "PiiGuardError";
    this.code = code;
    this.details = details;
  }
}

class PythonProcessError extends Error {
  stdout?: string;
  code?: number | null;

  constructor(message: string, code?: number | null, stdout?: string) {
    super(message);
    this.name = "PythonProcessError";
    this.code = code;
    this.stdout = stdout;
  }
}

const DEFAULT_TIMEOUT_MS = 30_000;

/** Invokes the Presidio Python script safely with JSON over stdin/stdout. */
function runPythonScript(
  pythonExecutable: string,
  args: string[],
  stdinData?: string,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(pythonExecutable, args, {
      stdio: ["pipe", "pipe", "pipe"],
      windowsHide: true,
      env: {
        ...process.env,
        PYTHONIOENCODING: "utf-8",
        PYTHONUTF8: "1"
      }
    });

    const chunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    let totalStdoutLen = 0;
    let totalStderrLen = 0;
    const MAX_BUFFER = 10 * 1024 * 1024; // 10MB safety cap

    child.stdout.on("data", (chunk: Buffer) => {
      totalStdoutLen += chunk.length;
      if (totalStdoutLen <= MAX_BUFFER) {
        chunks.push(chunk);
      }
    });

    child.stderr.on("data", (chunk: Buffer) => {
      totalStderrLen += chunk.length;
      if (totalStderrLen <= MAX_BUFFER) {
        errChunks.push(chunk);
      }
    });

    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try {
        child.kill("SIGTERM");
      } catch {
        // ignore
      }
      const fallbackTimer = setTimeout(() => {
        try {
          if (!child.killed) {
            child.kill("SIGKILL");
          }
        } catch {
          // ignore
        }
      }, 1000);
      fallbackTimer.unref();

      reject(
        new PiiGuardError(
          `PII Guard process exceeded timeout of ${timeoutMs}ms. Outbound transmission blocked.`,
          "PII_GUARD_TIMEOUT"
        )
      );
    }, timeoutMs);

    child.on("close", (code) => {
      clearTimeout(timer);
      if (timedOut) return;
      const stdoutStr = Buffer.concat(chunks).toString("utf-8");
      if (code === 0) {
        resolve(stdoutStr);
      } else {
        const errText = Buffer.concat(errChunks).toString("utf-8");
        const err = new PythonProcessError(
          `Presidio process exited with code ${code}: ${errText.slice(0, 200)}`,
          code,
          stdoutStr
        );
        reject(err);
      }
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      if (timedOut) return;
      reject(err);
    });

    if (stdinData !== undefined) {
      child.stdin.on("error", () => {
        // Ignore EPIPE if child exited early
      });
      child.stdin.write(stdinData, "utf-8", () => {
        child.stdin.end();
      });
    } else {
      child.stdin.end();
    }
  });
}

function resolveDefaultPython(): string {
  if (process.env.PRESIDIO_PYTHON_PATH) return process.env.PRESIDIO_PYTHON_PATH;
  const root = path.resolve(process.cwd());
  const isWindows = os.platform() === "win32";
  const venvPython = isWindows
    ? path.join(root, ".venv-presidio", "Scripts", "python.exe")
    : path.join(root, ".venv-presidio", "bin", "python");
  if (fs.existsSync(venvPython)) return venvPython;
  return isWindows ? "python" : "python3";
}

const PRESIDIO_SCRIPT = path.resolve(process.cwd(), "scripts", "presidio", "guard.py");

export interface PyPresidioSingleResult {
  guardEngine: "presidio";
  analyzerVersion?: string;
  anonymizerVersion?: string;
  fallbackUsed: boolean;
  maskedText: string;
  detectedEntities: DetectedEntity[];
  processingLatencyMs: number;
  error?: string;
}

export interface PyPresidioBatchResult {
  guardEngine: "presidio";
  analyzerVersion?: string;
  anonymizerVersion?: string;
  fallbackUsed: boolean;
  results: Array<{
    maskedText: string;
    detectedEntities: DetectedEntity[];
  }>;
  processingLatencyMs: number;
  error?: string;
}

export interface PresidioAdapterOptions {
  pythonExecutable?: string;
  scriptPath?: string;
  timeoutMs?: number;
  customRunner?: (text: string, options?: PiiGuardOptions) => Promise<PiiGuardResult>;
}

/**
 * No-op PII guard adapter used when PII_GUARD=off.
 * Returns text unchanged without calling Python.
 */
export class NoopPiiGuardAdapter implements PiiGuardAdapter {
  readonly engineName = "off";

  async mask(text: string): Promise<PiiGuardResult> {
    return {
      maskedText: text,
      detectedEntities: [],
      guardEngine: "off",
      fallbackUsed: false,
      processingLatencyMs: 0
    };
  }

  async maskBatch(texts: string[]): Promise<PiiGuardResult[]> {
    return texts.map((text) => ({
      maskedText: text,
      detectedEntities: [],
      guardEngine: "off",
      fallbackUsed: false,
      processingLatencyMs: 0
    }));
  }
}

/**
 * Presidio PII Guard Adapter.
 * Invokes isolated Presidio Python subprocess to mask sensitive banking PII.
 * Enforces strict fail-closed behavior on failure or timeout.
 */
export class PresidioPiiGuardAdapter implements PiiGuardAdapter {
  readonly engineName = "presidio";
  private readonly pythonExecutable: string;
  private readonly scriptPath: string;
  private readonly timeoutMs: number;
  private readonly customRunner?: (
    text: string,
    options?: PiiGuardOptions
  ) => Promise<PiiGuardResult>;

  constructor(opts: PresidioAdapterOptions = {}) {
    this.pythonExecutable = opts.pythonExecutable ?? resolveDefaultPython();
    this.scriptPath = opts.scriptPath ?? PRESIDIO_SCRIPT;
    this.timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.customRunner = opts.customRunner;
  }

  async mask(text: string, options: PiiGuardOptions = {}): Promise<PiiGuardResult> {
    if (!text || text.trim().length === 0) {
      return {
        maskedText: text,
        detectedEntities: [],
        guardEngine: "presidio",
        fallbackUsed: false,
        processingLatencyMs: 0
      };
    }

    if (this.customRunner) {
      return this.customRunner(text, options);
    }

    const timeoutMs = options.timeoutMs ?? this.timeoutMs;
    const payload = JSON.stringify({
      text,
      entities: options.entities,
      scoreThreshold: options.scoreThreshold ?? 0.6
    });

    try {
      const stdout = await runPythonScript(
        this.pythonExecutable,
        [this.scriptPath],
        payload,
        timeoutMs
      );

      const parsed = JSON.parse(stdout.trim()) as PyPresidioSingleResult;
      if (parsed.error) {
        throw new Error(parsed.error);
      }

      return {
        maskedText: parsed.maskedText,
        detectedEntities: parsed.detectedEntities ?? [],
        guardEngine: "presidio",
        fallbackUsed: false,
        processingLatencyMs: parsed.processingLatencyMs ?? 0
      };
    } catch (err: unknown) {
      // FAIL CLOSED: Never transmit raw unmasked text upon failure.
      if (err instanceof PiiGuardError) {
        throw err;
      }
      const failureReason = err instanceof Error ? err.message : String(err);
      throw new PiiGuardError(
        `PII Guard execution failed: ${failureReason.slice(0, 150)}. Outbound transmission blocked.`,
        "PREVENTED_PII_LEAK_ON_GUARD_FAILURE",
        failureReason
      );
    }
  }

  async maskBatch(texts: string[], options: PiiGuardOptions = {}): Promise<PiiGuardResult[]> {
    if (texts.length === 0) return [];

    if (this.customRunner) {
      return Promise.all(texts.map((t) => this.customRunner!(t, options)));
    }

    const timeoutMs = options.timeoutMs ?? this.timeoutMs;
    const payload = JSON.stringify({
      texts,
      entities: options.entities,
      scoreThreshold: options.scoreThreshold ?? 0.6
    });

    try {
      const stdout = await runPythonScript(
        this.pythonExecutable,
        [this.scriptPath],
        payload,
        timeoutMs
      );

      const parsed = JSON.parse(stdout.trim()) as PyPresidioBatchResult;
      if (parsed.error) {
        throw new Error(parsed.error);
      }

      return parsed.results.map((res) => ({
        maskedText: res.maskedText,
        detectedEntities: res.detectedEntities ?? [],
        guardEngine: "presidio",
        fallbackUsed: false,
        processingLatencyMs: parsed.processingLatencyMs ?? 0
      }));
    } catch (err: unknown) {
      // FAIL CLOSED
      if (err instanceof PiiGuardError) {
        throw err;
      }
      const failureReason = err instanceof Error ? err.message : String(err);
      throw new PiiGuardError(
        `PII Guard batch execution failed: ${failureReason.slice(0, 150)}. Outbound transmission blocked.`,
        "PREVENTED_PII_LEAK_ON_GUARD_FAILURE",
        failureReason
      );
    }
  }
}

/**
 * Factory function: reads PII_GUARD environment variable.
 * Default remains 'off'.
 */
export function getPiiGuardAdapter(mode?: string): PiiGuardAdapter {
  const guardMode = mode ?? process.env.PII_GUARD ?? "off";
  if (guardMode === "presidio") return new PresidioPiiGuardAdapter();
  return new NoopPiiGuardAdapter();
}

/**
 * Checks whether the Presidio environment is installed and functional.
 */
export async function isPresidioAvailable(pythonExecutable?: string): Promise<{
  available: boolean;
  analyzerVersion?: string;
  anonymizerVersion?: string;
  reason?: string;
}> {
  const python = pythonExecutable ?? resolveDefaultPython();
  try {
    const stdout = await runPythonScript(python, [PRESIDIO_SCRIPT, "--check"], undefined, 30_000);
    const result = JSON.parse(stdout.trim()) as {
      available: boolean;
      analyzerVersion?: string;
      anonymizerVersion?: string;
      reason?: string;
    };
    return result;
  } catch (err: unknown) {
    if (err instanceof PythonProcessError && err.stdout) {
      try {
        const parsed = JSON.parse(err.stdout.trim());
        if (typeof parsed.available === "boolean") {
          return parsed;
        }
      } catch {
        // ignore parse error
      }
    }
    return {
      available: false,
      reason: err instanceof Error ? err.message : String(err)
    };
  }
}
