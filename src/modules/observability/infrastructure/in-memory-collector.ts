/**
 * VAB Intelligence — In-Memory Observability Collector (Phase 4.8F)
 *
 * Captures sanitized traces and spans in memory for verification, security tests,
 * and benchmark report generation without requiring live external cloud endpoints.
 */
import type {
  AuthorizationTelemetry,
  EmittedTrace,
  GroundingTelemetry,
  ObservabilityAdapter,
  ObservabilityTraceContext,
  PiiGuardTelemetry,
  ProviderCallTelemetry,
  RerankingTelemetry,
  RetrievalTelemetry,
  TraceCompleteInput,
  TraceSpan,
  TraceStartInput
} from "../domain/types";
import { pseudonymizeId, sanitizeTelemetryMetadata } from "./sanitizer";

class InMemoryTraceContext implements ObservabilityTraceContext {
  readonly traceId: string;
  private readonly conversationPseudonym: string;
  private readonly userPseudonym: string;
  private readonly messagePseudonym: string;
  private readonly startTime: number;
  private readonly spans: TraceSpan[] = [];
  private readonly generations: TraceSpan[] = [];
  private readonly initialMetadata: Record<string, unknown>;
  private readonly onComplete: (trace: EmittedTrace) => void;
  private completed = false;

  constructor(input: TraceStartInput, onComplete: (trace: EmittedTrace) => void) {
    this.traceId = input.messageId || `tr_${Date.now()}`;
    this.conversationPseudonym = pseudonymizeId(input.conversationId, "c");
    this.userPseudonym = pseudonymizeId(input.userId, "u");
    this.messagePseudonym = pseudonymizeId(input.messageId, "m");
    this.startTime = Date.now();
    this.initialMetadata = {
      requestMode: input.mode,
      orgScope: input.orgScope,
      classification: input.classification
    };
    this.onComplete = onComplete;
  }

  recordRetrieval(telemetry: RetrievalTelemetry): void {
    const { sanitized } = sanitizeTelemetryMetadata({
      candidateCount: telemetry.candidateCount,
      authorizedCandidateCount: telemetry.authorizedCount,
      vectorFailed: telemetry.vectorFailed,
      retrievalLatencyMs: telemetry.latencyMs,
      embeddingTokens: telemetry.embeddingTokens
    });
    this.spans.push({
      name: "retrieval",
      startTime: Date.now() - telemetry.latencyMs,
      endTime: Date.now(),
      metadata: sanitized
    });
  }

  recordAuthorization(telemetry: AuthorizationTelemetry): void {
    const { sanitized } = sanitizeTelemetryMetadata({
      authorizedCandidateCount: telemetry.authorizedCount
    });
    this.spans.push({
      name: "authorization",
      startTime: Date.now() - (telemetry.latencyMs || 0),
      endTime: Date.now(),
      metadata: sanitized
    });
  }

  recordReranking(telemetry: RerankingTelemetry): void {
    const { sanitized } = sanitizeTelemetryMetadata({
      rerankerEngine: telemetry.rerankerEngine,
      rerankerModel: telemetry.modelName,
      rerankerCandidateCount: telemetry.candidateCount,
      rerankerTopK: telemetry.finalTopK,
      rerankerFallbackUsed: telemetry.fallbackUsed,
      rerankerLatencyMs: telemetry.latencyMs
    });
    this.spans.push({
      name: "reranking",
      startTime: Date.now() - telemetry.latencyMs,
      endTime: Date.now(),
      metadata: sanitized
    });
  }

  recordPiiGuard(telemetry: PiiGuardTelemetry): void {
    const { sanitized } = sanitizeTelemetryMetadata({
      piiGuardEngine: telemetry.guardEngine,
      piiEntityTypes: telemetry.entityTypes, // Types only
      piiEntityCount: telemetry.entityCount,
      piiFallbackUsed: telemetry.fallbackUsed,
      piiLatencyMs: telemetry.latencyMs
    });
    this.spans.push({
      name: "pii_guard",
      startTime: Date.now() - telemetry.latencyMs,
      endTime: Date.now(),
      metadata: sanitized
    });
  }

  recordProviderCall(telemetry: ProviderCallTelemetry): void {
    const { sanitized } = sanitizeTelemetryMetadata({
      provider: telemetry.provider,
      model: telemetry.model,
      inputTokens: telemetry.inputTokens,
      outputTokens: telemetry.outputTokens,
      totalTokens: (telemetry.inputTokens || 0) + (telemetry.outputTokens || 0),
      providerLatencyMs: telemetry.latencyMs,
      thinkingLevel: telemetry.thinkingLevel,
      requestedTier: telemetry.requestedTier,
      actualTier: telemetry.actualTier,
      routingReason: telemetry.routingReason,
      providerFallbackUsed: telemetry.fallbackUsed,
      success: telemetry.success,
      errorClass: telemetry.errorClass
    });
    this.generations.push({
      name: "provider_call",
      startTime: Date.now() - telemetry.latencyMs,
      endTime: Date.now(),
      metadata: sanitized
    });
  }

  recordGrounding(telemetry: GroundingTelemetry): void {
    const { sanitized } = sanitizeTelemetryMetadata({
      groundingStatus: telemetry.groundingStatus,
      citationCount: telemetry.citationCount,
      conflictDetected: telemetry.conflictDetected,
      validationResult: telemetry.validationResult
    });
    this.spans.push({
      name: "grounding",
      startTime: Date.now() - (telemetry.latencyMs || 0),
      endTime: Date.now(),
      metadata: sanitized
    });
  }

  async complete(input: TraceCompleteInput): Promise<void> {
    if (this.completed) return;
    this.completed = true;
    const { sanitized } = sanitizeTelemetryMetadata({
      ...this.initialMetadata,
      status: input.status,
      totalLatencyMs: input.totalLatencyMs,
      errorClass: input.errorClass,
      errorCode: input.errorCode
    });

    const emitted: EmittedTrace = {
      traceId: this.traceId,
      name: "vab_ai_chat_request",
      conversationPseudonym: this.conversationPseudonym,
      userPseudonym: this.userPseudonym,
      messagePseudonym: this.messagePseudonym,
      metadata: sanitized,
      spans: this.spans,
      generations: this.generations,
      status: input.status,
      startTime: this.startTime,
      endTime: Date.now(),
      totalLatencyMs: input.totalLatencyMs
    };
    this.onComplete(emitted);
  }

  async fail(error: unknown, totalLatencyMs?: number): Promise<void> {
    const errClass = error instanceof Error ? error.name : "UnknownError";
    const errCode = (error as { code?: string })?.code;
    await this.complete({
      status: "FAILED",
      totalLatencyMs: totalLatencyMs || Date.now() - this.startTime,
      errorClass: errClass,
      errorCode: errCode
    });
  }
}

export class InMemoryObservabilityAdapter implements ObservabilityAdapter {
  readonly name = "memory";
  private readonly traces: EmittedTrace[] = [];

  startTrace(input: TraceStartInput): ObservabilityTraceContext {
    return new InMemoryTraceContext(input, (trace) => {
      this.traces.push(trace);
    });
  }

  getTraces(): EmittedTrace[] {
    return [...this.traces];
  }

  clear(): void {
    this.traces.length = 0;
  }

  async flush(): Promise<void> {}
  async shutdown(): Promise<void> {}
}
