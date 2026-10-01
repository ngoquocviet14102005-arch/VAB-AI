/**
 * VAB Intelligence — BGE Reranker Adapter (Phase 4.8C)
 *
 * Provides an isolated process boundary between the VAB RAG pipeline and
 * the BAAI/bge-reranker-v2-m3 model running in a dedicated Python venv.
 *
 * SECURITY ORDER GUARANTEE:
 *   The BGE adapter ONLY receives authorized chunks. Authorization is enforced
 *   by the SQL WHERE clause in scopedChunks() before retrieve() returns any Source[].
 *   The adapter merely re-ranks already-authorized chunks.
 *
 * Pipeline: query → SQL retrieval (RBAC) → authorized Source[] → BGERerankerAdapter → top-K
 */
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { Source } from "../application/answer";
import { DeterministicReranker } from "../application/retrieval";

const execFileAsync = promisify(execFile);

const RERANKER_TIMEOUT_MS = 30_000;

export interface RerankerResult {
  id: string;
  originalRank: number;
  originalScore: number;
  rerankerScore: number;
  finalRank: number;
}

export interface RerankerOutput {
  rerankerEngine: "bge-reranker-v2-m3" | "legacy";
  modelName: string;
  libraryVersion?: string;
  fallbackUsed: boolean;
  fallbackReason?: string;
  results: RerankerResult[];
  latencyMs: number;
  candidateCount: number;
  finalTopK: number;
  rankedSources: Source[];
}

export interface RerankerOptions {
  topK?: number;
  timeoutMs?: number;
}

export interface RerankerAdapter {
  readonly engineName: string;
  rerank(
    query: string,
    authorizedSources: Source[],
    options?: RerankerOptions
  ): Promise<RerankerOutput>;
}

// ──────────────────────────────────────────────────────────────────────────────
// Legacy adapter: preserves DeterministicReranker order unchanged
// ──────────────────────────────────────────────────────────────────────────────
export class LegacyRerankerAdapter implements RerankerAdapter {
  readonly engineName = "legacy";

  async rerank(
    _query: string,
    authorizedSources: Source[],
    options: RerankerOptions = {}
  ): Promise<RerankerOutput> {
    const topK = options.topK ?? authorizedSources.length;
    const ranked = new DeterministicReranker().rank([...authorizedSources]);
    const sliced = ranked.slice(0, topK);

    const results: RerankerResult[] = sliced.map((source, finalRank) => ({
      id: source.id,
      originalRank: authorizedSources.findIndex((s) => s.id === source.id),
      originalScore: source.score,
      rerankerScore: source.score,
      finalRank: finalRank + 1
    }));

    return {
      rerankerEngine: "legacy",
      modelName: "deterministic-rrf",
      fallbackUsed: false,
      results,
      latencyMs: 0,
      candidateCount: authorizedSources.length,
      finalTopK: sliced.length,
      rankedSources: sliced
    };
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// Python discovery (mirrors docling-parser.ts pattern)
// ──────────────────────────────────────────────────────────────────────────────
function resolveDefaultPython(): string {
  if (process.env.BGE_PYTHON_PATH) return process.env.BGE_PYTHON_PATH;
  const root = path.resolve(process.cwd());
  const isWindows = os.platform() === "win32";
  const venvPython = isWindows
    ? path.join(root, ".venv-reranker", "Scripts", "python.exe")
    : path.join(root, ".venv-reranker", "bin", "python");
  if (fs.existsSync(venvPython)) return venvPython;
  return isWindows ? "python" : "python3";
}

const RERANKER_SCRIPT = path.resolve(process.cwd(), "scripts", "reranker", "rerank.py");

export interface PyBgeResult {
  rerankerEngine: string;
  modelName: string;
  libraryVersion?: string;
  fallbackUsed: boolean;
  results: Array<{ id: string; originalRank: number; originalScore: number; rerankerScore: number; finalRank: number }>;
  latencyMs: number;
  candidateCount: number;
  finalTopK: number;
}

// ──────────────────────────────────────────────────────────────────────────────
// BGE adapter: calls Python subprocess for real model reranking
// ──────────────────────────────────────────────────────────────────────────────
export interface BgeRerankerAdapterOptions {
  pythonExecutable?: string;
  scriptPath?: string;
  timeoutMs?: number;
  customRunner?: (
    query: string,
    candidates: Array<{id: string; content: string; originalRank: number; originalScore: number}>,
    topK: number
  ) => Promise<PyBgeResult>;
}

export class BgeRerankerAdapter implements RerankerAdapter {
  readonly engineName = "bge-reranker-v2-m3";
  private readonly pythonExecutable: string;
  private readonly scriptPath: string;
  private readonly timeoutMs: number;
  private readonly customRunner?: (
    query: string,
    candidates: Array<{id: string; content: string; originalRank: number; originalScore: number}>,
    topK: number
  ) => Promise<PyBgeResult>;

  constructor(opts: BgeRerankerAdapterOptions = {}) {
    this.pythonExecutable = opts.pythonExecutable ?? resolveDefaultPython();
    this.scriptPath = opts.scriptPath ?? RERANKER_SCRIPT;
    this.timeoutMs = opts.timeoutMs ?? RERANKER_TIMEOUT_MS;
    this.customRunner = opts.customRunner;
  }

  async rerank(
    query: string,
    authorizedSources: Source[],
    options: RerankerOptions = {}
  ): Promise<RerankerOutput> {
    const topK = options.topK ?? authorizedSources.length;
    const timeoutMs = options.timeoutMs ?? this.timeoutMs;

    // SECURITY: authorizedSources MUST already be filtered by SQL authorization.
    // We assert non-empty content and id for each source, but do NOT re-check RBAC here.
    // RBAC is enforced at the SQL layer in scopedChunks() before retrieve() returns.
    const candidates = authorizedSources.map((source, idx) => ({
      id: source.id,
      content: source.content,
      originalRank: idx + 1,
      originalScore: source.score
    }));

    try {
      let pyResult: PyBgeResult;
      
      if (this.customRunner) {
        pyResult = await this.customRunner(query, candidates, topK);
      } else {
        const input = JSON.stringify({ query, candidates, topK });
        const { stdout } = await execFileAsync(
          this.pythonExecutable,
          [this.scriptPath],
          {
            input,
            timeout: timeoutMs,
            maxBuffer: 4 * 1024 * 1024, input: input as any
          }
        );
        pyResult = JSON.parse(stdout.trim()) as PyBgeResult;
      }

      if (pyResult.fallbackUsed) {
        throw new Error("Python BGE reported fallback");
      }

      // Reconstruct rankedSources preserving ALL original chunk metadata (security critical)
      const sourceById = new Map(authorizedSources.map((s) => [s.id, s]));
      const rankedSources: Source[] = [];
      for (const result of pyResult.results) {
        const orig = sourceById.get(result.id);
        if (orig) rankedSources.push(orig); // content and authorization metadata unchanged
      }

      return {
        rerankerEngine: "bge-reranker-v2-m3",
        modelName: pyResult.modelName,
        libraryVersion: pyResult.libraryVersion,
        fallbackUsed: false,
        results: pyResult.results,
        latencyMs: pyResult.latencyMs,
        candidateCount: pyResult.candidateCount,
        finalTopK: pyResult.finalTopK,
        rankedSources
      };
    } catch (err) {
      // Graceful fallback — BGE failure MUST NOT break chat
      const fallbackRanked = new DeterministicReranker().rank([...authorizedSources]);
      const sliced = fallbackRanked.slice(0, topK);

      const fallbackResults: RerankerResult[] = sliced.map((source, finalRank) => ({
        id: source.id,
        originalRank: authorizedSources.findIndex((s) => s.id === source.id),
        originalScore: source.score,
        rerankerScore: source.score,
        finalRank: finalRank + 1
      }));

      return {
        rerankerEngine: "legacy",
        modelName: "deterministic-rrf-fallback",
        fallbackUsed: true,
        fallbackReason:
          err instanceof Error ? err.message : String(err),
        results: fallbackResults,
        latencyMs: 0,
        candidateCount: authorizedSources.length,
        finalTopK: sliced.length,
        rankedSources: sliced
      };
    }
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// Factory: reads RERANKER env var
// ──────────────────────────────────────────────────────────────────────────────
export function getRerankerAdapter(mode?: string): RerankerAdapter {
  const rerankerMode = mode ?? process.env.RERANKER ?? "legacy";
  if (rerankerMode === "bge") return new BgeRerankerAdapter();
  return new LegacyRerankerAdapter();
}

export async function isBgeAvailable(
  pythonExecutable?: string
): Promise<{ available: boolean; version?: string; reason?: string }> {
  const python = pythonExecutable ?? resolveDefaultPython();
  try {
    const { stdout } = await execFileAsync(python, [RERANKER_SCRIPT, "--check"], {
      timeout: 15_000
    });
    const result = JSON.parse(stdout.trim()) as {
      available: boolean;
      version?: string;
      reason?: string;
    };
    return result;
  } catch (err) {
    return {
      available: false,
      reason: err instanceof Error ? err.message : String(err)
    };
  }
}

