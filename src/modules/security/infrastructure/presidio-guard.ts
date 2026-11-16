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
import * as childProcess from "node:child_process";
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

/**
 * Strict allowlists for all error taxonomy identifiers.
 * Any identifier outside these sets is mapped to a safe generic constant.
 * This guarantees zero echo of raw input, sentinels, or unvalidated worker identifiers.
 */
export const ALLOWED_WORKER_ERROR_TYPES = new Set<string>([
  "MemoryAllocationFailure",
  "MemoryError",
  "ValueError",
  "TypeError",
  "KeyError",
  "RuntimeError",
  "ImportError",
  "ModuleNotFoundError",
  "AttributeError",
  "IndexError",
  "FileNotFoundError",
  "TimeoutError",
  "GuardReturnedError",
  "JSONDecodeError",
  "SystemExit",
  "KeyboardInterrupt",
  "Exception"
]);

export const ALLOWED_SPAWN_CODES = new Set<string>([
  "ENOENT",
  "EACCES",
  "EPERM",
  "EINVAL",
  "EPIPE",
  "ETIMEDOUT",
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "EBADF",
  "EMFILE",
  "ENFILE",
  "ESRCH",
  "ECHILD",
  "SPAWN_ERROR"
]);

export const ALLOWED_ERROR_NAMES = new Set<string>([
  "Error",
  "TypeError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "URIError",
  "EvalError",
  "AbortError",
  "TimeoutError",
  "PythonProcessError",
  "PiiGuardError"
]);

/**
 * Validates an exit code to integer or null.
 */
export function sanitizeExitCode(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isInteger(raw)) {
    return raw;
  }
  return null;
}

/**
 * Validates a worker errorType identifier against the strict allowlist.
 * If not recognized, maps to a safe generic constant.
 */
export function sanitizeWorkerErrorType(raw: unknown): string {
  if (typeof raw === "string" && ALLOWED_WORKER_ERROR_TYPES.has(raw)) {
    return raw;
  }
  return "PROCESS_ERROR";
}

/**
 * Validates a spawn error code against the strict allowlist.
 * If not recognized, maps to "SPAWN_ERROR".
 */
export function sanitizeSpawnErrorCode(raw: unknown): string {
  if (typeof raw === "string" && ALLOWED_SPAWN_CODES.has(raw)) {
    return raw;
  }
  return "SPAWN_ERROR";
}

/**
 * Validates an Error.name against the strict allowlist.
 * If not recognized, maps to "UNKNOWN_ERROR".
 */
export function sanitizeErrorName(raw: unknown): string {
  if (typeof raw === "string" && ALLOWED_ERROR_NAMES.has(raw)) {
    return raw;
  }
  return "UNKNOWN_ERROR";
}

/**
 * General taxonomy sanitizer for public error reasons.
 * Accepts only known allowlisted types, valid spawn codes, valid error names,
 * or safe integer exit code descriptors (e.g. "EXIT_1").
 * Any unknown string maps to "PROCESS_ERROR" or "EXIT_<code?".
 */
export function sanitizeReasonTaxonomy(raw: unknown, exitCode?: number | null): string {
  if (typeof raw === "string") {
    if (ALLOWED_WORKER_ERROR_TYPES.has(raw)) return raw;
    if (ALLOWED_SPAWN_CODES.has(raw)) return raw;
    if (ALLOWED_ERROR_NAMES.has(raw)) return raw;
    if (raw === "PROCESS_ERROR" || raw === "BATCH_PROCESS_ERROR" || raw === "UNKNOWN_ERROR" || raw === "UNAVAILABLE") {
      return raw;
    }
    const exitMatch = raw.match(/^EXIT_(-?\d{1,10})$/);
    if (exitMatch) {
      return raw;
    }
  }
  if (exitCode !== undefined && exitCode !== null) {
    return `EXIT_${exitCode}`;
  }
  return "PROCESS_ERROR";
}

export class PythonProcessError extends Error {
  code: number | null;
  errorType: string;
  isMemError: boolean;
  attempts: number;

  constructor(code?: number | null, errorType?: string, isMemError?: boolean, attempts = 1) {
    const safeCode = sanitizeExitCode(code);
    const safeType = sanitizeReasonTaxonomy(errorType, safeCode);
    super(`Presidio process terminated with exit code ${safeCode ?? "unknown"} [${safeType}]`);
    this.name = "PythonProcessError";
    this.code = safeCode;
    this.errorType = safeType;
    this.isMemError = Boolean(isMemError);
    this.attempts = typeof attempts === "number" && Number.isInteger(attempts) && attempts > 0 ? attempts : 1;
  }
}

const DEFAULT_TIMEOUT_MS = 30_000;

/**
 * Invokes the Presidio Python script safely with JSON over stdin/stdout.
 *
 * Operational & Retry Contract:
 * - Subprocess timeout is enforced per attempt (default 30,000ms).
 * - Timeouts and non-memory process failures fail-closed immediately without retry.
 * - Transient memory failures (isMemError) are retried up to 2 times (3 attempts max).
 * - Backoff budget: 1200ms after attempt 1, 2400ms after attempt 2 (max backoff 3600ms).
 * - Privacy guarantee: Raw stderr, stdout, or process memory dumps are NEVER exposed
 *   in error messages, details, or telemetry.
 */
async function runPythonScript(
  pythonExecutable: string,
  args: string[],
  stdinData?: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  spawnProcess: SpawnProcessFn = childProcess.spawn
): Promise<string> {
  const executeOnce = (attemptIndex: number): Promise<string> =>
    new Promise((resolve, reject) => {
      const child = spawnProcess(pythonExecutable, args, {
        stdio: ["pipe", "pipe", "pipe"],
        windowsHide: true,
        env: {
          ...process.env,
          PYTHONIOENCODING: "utf-8",
          PYTHONUTF8: "1",
          OPENBLAS_NUM_THREADS: "1",
          MKL_NUM_THREADS: "1",
          OMP_NUM_THREADS: "1",
          BLIS_NUM_THREADS: "1"
        }
      });

      const chunks: Buffer[] = [];
      const errChunks: Buffer[] = [];
      let totalStdoutLen = 0;
      let totalStderrLen = 0;
      const MAX_BUFFER = 10 * 1024 * 1024; // 10MB safety cap

      if (child.stdout) {
        child.stdout.on("data", (chunk: Buffer) => {
          totalStdoutLen += chunk.length;
          if (totalStdoutLen <= MAX_BUFFER) {
            chunks.push(chunk);
          }
        });
      }

      if (child.stderr) {
        child.stderr.on("data", (chunk: Buffer) => {
          totalStderrLen += chunk.length;
          if (totalStderrLen <= MAX_BUFFER) {
            errChunks.push(chunk);
          }
        });
      }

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
          const safeCode = sanitizeExitCode(code);
          let errorType: string | undefined;
          let isMemError = safeCode === 3221226505; // STATUS_FATAL_APP_EXIT / heap failure
          let hasStructuredEnvelope = false;

          // 1. Structured JSON inspection on stdout
          if (stdoutStr.trim().length > 0) {
            try {
              const parsedErr = JSON.parse(stdoutStr.trim());
              if (parsedErr && typeof parsedErr === "object") {
                hasStructuredEnvelope = true;
                if (parsedErr.isMemoryError === true) {
                  isMemError = true;
                  errorType = "MemoryAllocationFailure";
                } else {
                  isMemError = false;
                  if (typeof parsedErr.errorType === "string") {
                    errorType = sanitizeWorkerErrorType(parsedErr.errorType);
                  }
                }
              }
            } catch {
              // Ignore non-JSON stdout
            }
          }

          // 2. Unstructured / legacy fallback: Only evaluate if no valid structured envelope was present
          if (!hasStructuredEnvelope) {
            if (
              /MemoryError|bli_malloc|OpenBLAS|allocate|alloc\(\)|thinc|numpy/i.test(errText) ||
              /MemoryError|bli_malloc|OpenBLAS|allocate/i.test(stdoutStr)
            ) {
              isMemError = true;
              errorType = "MemoryAllocationFailure";
            }
          }

          if (!errorType) {
            errorType = safeCode !== null ? `EXIT_${safeCode}` : "PROCESS_ERROR";
          }

          // Strict privacy guarantee: NEVER concatenate errText or stdoutStr into message or details
          const err = new PythonProcessError(safeCode, errorType, isMemError, attemptIndex + 1);
          reject(err);
        }
      });

      child.on("error", (err) => {
        clearTimeout(timer);
        if (timedOut) return;
        const safeErrorType = sanitizeSpawnErrorCode((err as { code?: unknown })?.code);
        reject(new PythonProcessError(null, safeErrorType, false, attemptIndex + 1));
      });

      if (child.stdin) {
        if (stdinData !== undefined) {
          child.stdin.on("error", () => {
            // Ignore EPIPE if child exited early
          });
          child.stdin.write(stdinData, "utf-8", () => {
            child.stdin?.end();
          });
        } else {
          child.stdin.end();
        }
      }
    });

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await executeOnce(attempt);
    } catch (err) {
      if (attempt < 2 && err instanceof PythonProcessError && err.isMemError) {
        await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw new Error("Presidio execution loop terminated unexpectedly");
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

export type SpawnProcessFn = (
  command: string,
  args: ReadonlyArray<string>,
  options: childProcess.SpawnOptions
) => childProcess.ChildProcess;

export interface PresidioAdapterOptions {
  pythonExecutable?: string;
  scriptPath?: string;
  timeoutMs?: number;
  customRunner?: (text: string, options?: PiiGuardOptions) => Promise<PiiGuardResult>;
  spawnProcess?: SpawnProcessFn;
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
  private readonly spawnProcess: SpawnProcessFn;

  constructor(opts: PresidioAdapterOptions = {}) {
    this.pythonExecutable = opts.pythonExecutable ?? resolveDefaultPython();
    this.scriptPath = opts.scriptPath ?? PRESIDIO_SCRIPT;
    this.timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.customRunner = opts.customRunner;
    this.spawnProcess = opts.spawnProcess ?? childProcess.spawn;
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
        timeoutMs,
        this.spawnProcess
      );

      const parsed = JSON.parse(stdout.trim()) as PyPresidioSingleResult;
      if (parsed.error) {
        throw new PythonProcessError(0, "GuardReturnedError", false);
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

      let safeReason = "PROCESS_ERROR";
      let exitCode: number | null = null;
      let attempts = 1;

      if (err instanceof PythonProcessError) {
        exitCode = sanitizeExitCode(err.code);
        attempts = typeof err.attempts === "number" && Number.isInteger(err.attempts) ? err.attempts : 1;
        safeReason = sanitizeReasonTaxonomy(err.errorType, exitCode);
      } else if (err instanceof Error) {
        safeReason = sanitizeErrorName(err.name);
      }

      const safeDetails = JSON.stringify({
        phase: "execution",
        reason: safeReason,
        exitCode,
        attempts
      });

      throw new PiiGuardError(
        `PII Guard execution failed (${safeReason}). Outbound transmission blocked.`,
        "PREVENTED_PII_LEAK_ON_GUARD_FAILURE",
        safeDetails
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
        timeoutMs,
        this.spawnProcess
      );

      const parsed = JSON.parse(stdout.trim()) as PyPresidioBatchResult;
      if (parsed.error) {
        throw new PythonProcessError(0, "GuardReturnedError", false);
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

      let safeReason = "BATCH_PROCESS_ERROR";
      let exitCode: number | null = null;
      let attempts = 1;

      if (err instanceof PythonProcessError) {
        exitCode = sanitizeExitCode(err.code);
        attempts = typeof err.attempts === "number" && Number.isInteger(err.attempts) ? err.attempts : 1;
        safeReason = sanitizeReasonTaxonomy(err.errorType, exitCode);
      } else if (err instanceof Error) {
        safeReason = sanitizeErrorName(err.name);
      }

      const safeDetails = JSON.stringify({
        phase: "batch_execution",
        reason: safeReason,
        exitCode,
        attempts
      });

      throw new PiiGuardError(
        `PII Guard batch execution failed (${safeReason}). Outbound transmission blocked.`,
        "PREVENTED_PII_LEAK_ON_GUARD_FAILURE",
        safeDetails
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
    let safeReason = "UNAVAILABLE";
    if (err instanceof PythonProcessError) {
      safeReason = sanitizeReasonTaxonomy(err.errorType, sanitizeExitCode(err.code));
    } else if (err instanceof Error) {
      safeReason = sanitizeErrorName(err.name);
    }
    return {
      available: false,
      reason: safeReason
    };
  }
}
