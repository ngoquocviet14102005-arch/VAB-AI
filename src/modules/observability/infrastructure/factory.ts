/**
 * VAB Intelligence — Observability Adapter Factory (Phase 4.8F)
 *
 * Resolves the configured observability adapter based on OBSERVABILITY environment variable:
 * - OBSERVABILITY=off (default): NoopObservabilityAdapter (zero overhead)
 * - OBSERVABILITY=langfuse: LangfuseObservabilityAdapter
 * - OBSERVABILITY=memory: InMemoryObservabilityAdapter (for tests & evaluations)
 */
import type { ObservabilityAdapter, ObservabilityMode } from "../domain/types";
import { NoopObservabilityAdapter } from "./noop-adapter";
import { LangfuseObservabilityAdapter, type LangfuseAdapterOptions } from "./langfuse-adapter";
import { InMemoryObservabilityAdapter } from "./in-memory-collector";

export function getObservabilityAdapter(
  modeOverride?: ObservabilityMode,
  options?: LangfuseAdapterOptions
): ObservabilityAdapter {
  const mode: ObservabilityMode =
    modeOverride ?? ((process.env.OBSERVABILITY?.toLowerCase() as ObservabilityMode) || "off");

  switch (mode) {
    case "langfuse":
      return new LangfuseObservabilityAdapter(options);
    case "memory":
      return new InMemoryObservabilityAdapter();
    case "off":
    default:
      return new NoopObservabilityAdapter();
  }
}
