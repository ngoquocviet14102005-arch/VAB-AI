import "server-only";
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import path from "node:path";
import { createInterface } from "node:readline";
import { resolveDefaultPython } from "@/modules/knowledge/infrastructure/docling-parser";

/**
 * Long-lived Python worker (scripts/embed/embed_worker.py) that embeds text on this machine with a multilingual
 * e5 model, so no document text leaves the server. One worker per Node process; it is restarted on demand.
 */
interface Pending {
  resolve: (vectors: number[][]) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
}

let worker: { child: ChildProcessWithoutNullStreams; ready: Promise<void> } | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();

function failAll(error: Error) {
  for (const [id, item] of pending) {
    clearTimeout(item.timer);
    item.reject(error);
    pending.delete(id);
  }
}

function startWorker(model: string) {
  const python = process.env.EMBEDDING_PYTHON_PATH || resolveDefaultPython();
  const script =
    process.env.EMBEDDING_WORKER_SCRIPT ||
    path.resolve(process.cwd(), "scripts/embed/embed_worker.py");
  const child = spawn(
    python,
    [script, "--model", model, "--threads", process.env.EMBEDDING_THREADS ?? "4"],
    { stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, PYTHONUTF8: "1" } }
  );
  child.stderr.resume();
  const ready = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("LOCAL_EMBEDDING_START_TIMEOUT")), 180_000);
    createInterface({ input: child.stdout }).on("line", (line) => {
      let message: { ready?: boolean; id?: number; vectors?: number[][]; error?: string };
      try {
        message = JSON.parse(line);
      } catch {
        return;
      }
      if (message.ready) {
        clearTimeout(timer);
        resolve();
        return;
      }
      const item = message.id === undefined ? undefined : pending.get(message.id);
      if (!item) return;
      pending.delete(message.id as number);
      clearTimeout(item.timer);
      if (message.vectors) item.resolve(message.vectors);
      else item.reject(new Error("LOCAL_EMBEDDING_FAILED"));
    });
    child.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.once("exit", () => {
      clearTimeout(timer);
      reject(new Error("LOCAL_EMBEDDING_EXITED"));
    });
  });
  ready.catch(() => {});
  child.once("exit", () => {
    worker = null;
    failAll(new Error("LOCAL_EMBEDDING_EXITED"));
  });
  worker = { child, ready };
  return worker;
}

/** Embeds already-prefixed texts; returns 1536-dim zero-padded unit vectors. */
export async function embedLocally(model: string, texts: string[]): Promise<number[][]> {
  const current = worker ?? startWorker(model);
  await current.ready;
  const id = nextId++;
  return new Promise<number[][]>((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error("LOCAL_EMBEDDING_TIMEOUT"));
    }, 120_000);
    pending.set(id, { resolve, reject, timer });
    current.child.stdin.write(JSON.stringify({ id, texts }) + "\n");
  });
}

/**
 * Starts the worker and loads the model in the background so the first chat question does not pay the
 * ~20-40 s model load (which, added to a slow LLM call, used to exceed the request budget).
 */
export function warmLocalEmbedding(model: string) {
  if (worker) return;
  void startWorker(model).ready.catch(() => {
    // A failed warm-up is retried lazily by the first real request.
  });
}
