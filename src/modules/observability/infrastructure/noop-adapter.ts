/**
 * VAB Intelligence — No-Op Observability Adapter (Phase 4.8F)
 *
 * Active when OBSERVABILITY=off (the default mode).
 * Executes with zero overhead and zero network calls.
 */
import type {
  ObservabilityAdapter,
  ObservabilityTraceContext,
  TraceStartInput
} from "../domain/types";

class NoopTraceContext implements ObservabilityTraceContext {
  readonly traceId: string;

  constructor(traceId: string) {
    this.traceId = traceId;
  }

  recordRetrieval(): void {}
  recordAuthorization(): void {}
  recordReranking(): void {}
  recordPiiGuard(): void {}
  recordProviderCall(): void {}
  recordGrounding(): void {}
  async complete(): Promise<void> {}
  async fail(): Promise<void> {}
}

export class NoopObservabilityAdapter implements ObservabilityAdapter {
  readonly name = "off";

  startTrace(input: TraceStartInput): ObservabilityTraceContext {
    return new NoopTraceContext(input.messageId || "noop-trace");
  }

  async flush(): Promise<void> {}
  async shutdown(): Promise<void> {}
}
