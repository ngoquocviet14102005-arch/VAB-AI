/**
 * VAB Intelligence — Official Langfuse Observability Adapter (Phase 4.8F)
 *
 * Integrates with Langfuse TypeScript SDK (v3.x) to emit nested traces, spans,
 * and model generations for AI request orchestration.
 *
 * CRITICAL FAILURE ISOLATION INVARIANT:
 * Observability is NON-SECURITY-CRITICAL. Any error (network failure, timeout,
 * bad credentials, SDK exception) is safely caught and swallowed. Observability
 * failures will NEVER break the user's chat response or alter retrieval/RBAC behavior.
 */
import { Langfuse } from "langfuse";
import type {
  AuthorizationTelemetry,
  GroundingTelemetry,
  ObservabilityAdapter,
  ObservabilityTraceContext,
  PiiGuardTelemetry,
  ProviderCallTelemetry,
  RerankingTelemetry,
  RetrievalTelemetry,
  TraceCompleteInput,
  TraceStartInput
} from "../domain/types";
import { pseudonymizeId, sanitizeTelemetryMetadata } from "./sanitizer";

export interface LangfuseAdapterOptions {
  publicKey?: string;
  secretKey?: string;
  baseUrl?: string;
  enabled?: boolean;
  requestTimeout?: number;
  flushAt?: number;
  flushInterval?: number;
}

class LangfuseTraceContext implements ObservabilityTraceContext {
  readonly traceId: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private traceClient?: any;
  private readonly conversationPseudonym: string;
  private readonly userPseudonym: string;
  private readonly messagePseudonym: string;
  private readonly startTime: number;

  constructor(
    input: TraceStartInput,
    langfuse: Langfuse,
    initialMetadata: Record<string, unknown>
  ) {
    this.traceId = input.messageId || `tr_${Date.now()}`;
    this.conversationPseudonym = pseudonymizeId(input.conversationId, "c");
    this.userPseudonym = pseudonymizeId(input.userId, "u");
    this.messagePseudonym = pseudonymizeId(input.messageId, "m");
    this.startTime = Date.now();

    try {
      const { sanitized } = sanitizeTelemetryMetadata({
        ...initialMetadata,
        requestMode: input.mode,
        orgScope: input.orgScope,
        classification: input.classification
      });

      this.traceClient = langfuse.trace({
        id: this.traceId,
        name: "vab_ai_chat_request",
        sessionId: this.conversationPseudonym,
        userId: this.userPseudonym,
        metadata: sanitized,
        tags: ["vab-intelligence", "ai-chat"]
      });
    } catch (err: unknown) {
      this.safeLogWarning("startTrace", err);
    }
  }

  recordRetrieval(telemetry: RetrievalTelemetry): void {
    if (!this.traceClient) return;
    try {
      const { sanitized } = sanitizeTelemetryMetadata({
        candidateCount: telemetry.candidateCount,
        authorizedCandidateCount: telemetry.authorizedCount,
        vectorFailed: telemetry.vectorFailed,
        retrievalLatencyMs: telemetry.latencyMs,
        embeddingTokens: telemetry.embeddingTokens
      });

      const span = this.traceClient.span({
        name: "retrieval",
        startTime: new Date(Date.now() - telemetry.latencyMs),
        endTime: new Date(),
        metadata: sanitized
      });
      span.end?.();
    } catch (err: unknown) {
      this.safeLogWarning("recordRetrieval", err);
    }
  }

  recordAuthorization(telemetry: AuthorizationTelemetry): void {
    if (!this.traceClient) return;
    try {
      const { sanitized } = sanitizeTelemetryMetadata({
        authorizedCandidateCount: telemetry.authorizedCount
      });

      const span = this.traceClient.span({
        name: "authorization",
        startTime: new Date(Date.now() - (telemetry.latencyMs || 0)),
        endTime: new Date(),
        metadata: sanitized
      });
      span.end?.();
    } catch (err: unknown) {
      this.safeLogWarning("recordAuthorization", err);
    }
  }

  recordReranking(telemetry: RerankingTelemetry): void {
    if (!this.traceClient) return;
    try {
      const { sanitized } = sanitizeTelemetryMetadata({
        rerankerEngine: telemetry.rerankerEngine,
        rerankerModel: telemetry.modelName,
        rerankerCandidateCount: telemetry.candidateCount,
        rerankerTopK: telemetry.finalTopK,
        rerankerFallbackUsed: telemetry.fallbackUsed,
        rerankerLatencyMs: telemetry.latencyMs
      });

      const span = this.traceClient.span({
        name: "reranking",
        startTime: new Date(Date.now() - telemetry.latencyMs),
        endTime: new Date(),
        metadata: sanitized
      });
      span.end?.();
    } catch (err: unknown) {
      this.safeLogWarning("recordReranking", err);
    }
  }

  recordPiiGuard(telemetry: PiiGuardTelemetry): void {
    if (!this.traceClient) return;
    try {
      const { sanitized } = sanitizeTelemetryMetadata({
        piiGuardEngine: telemetry.guardEngine,
        piiEntityTypes: telemetry.entityTypes, // ENTITY TYPES ONLY
        piiEntityCount: telemetry.entityCount,
        piiFallbackUsed: telemetry.fallbackUsed,
        piiLatencyMs: telemetry.latencyMs
      });

      const span = this.traceClient.span({
        name: "pii_guard",
        startTime: new Date(Date.now() - telemetry.latencyMs),
        endTime: new Date(),
        metadata: sanitized
      });
      span.end?.();
    } catch (err: unknown) {
      this.safeLogWarning("recordPiiGuard", err);
    }
  }

  recordProviderCall(telemetry: ProviderCallTelemetry): void {
    if (!this.traceClient) return;
    try {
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

      const gen = this.traceClient.generation({
        name: "provider_call",
        model: telemetry.model,
        usage: {
          promptTokens: telemetry.inputTokens,
          completionTokens: telemetry.outputTokens,
          totalTokens: (telemetry.inputTokens || 0) + (telemetry.outputTokens || 0)
        },
        startTime: new Date(Date.now() - telemetry.latencyMs),
        endTime: new Date(),
        metadata: sanitized
      });
      gen.end?.();
    } catch (err: unknown) {
      this.safeLogWarning("recordProviderCall", err);
    }
  }

  recordGrounding(telemetry: GroundingTelemetry): void {
    if (!this.traceClient) return;
    try {
      const { sanitized } = sanitizeTelemetryMetadata({
        groundingStatus: telemetry.groundingStatus,
        citationCount: telemetry.citationCount,
        conflictDetected: telemetry.conflictDetected,
        validationResult: telemetry.validationResult
      });

      const span = this.traceClient.span({
        name: "grounding",
        startTime: new Date(Date.now() - (telemetry.latencyMs || 0)),
        endTime: new Date(),
        metadata: sanitized
      });
      span.end?.();
    } catch (err: unknown) {
      this.safeLogWarning("recordGrounding", err);
    }
  }

  async complete(input: TraceCompleteInput): Promise<void> {
    if (!this.traceClient) return;
    try {
      const { sanitized } = sanitizeTelemetryMetadata({
        status: input.status,
        totalLatencyMs: input.totalLatencyMs,
        errorClass: input.errorClass,
        errorCode: input.errorCode
      });

      this.traceClient.update?.({
        output: sanitized
      });
    } catch (err: unknown) {
      this.safeLogWarning("complete", err);
    }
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

  private safeLogWarning(action: string, error: unknown): void {
    // Sanitized diagnostic message only: never includes raw payloads or secrets
    const msg = error instanceof Error ? error.message : String(error);
    if (process.env.DEBUG_OBSERVABILITY === "true") {
      console.warn(`[Observability] Langfuse warning (${action}): ${msg.slice(0, 150)}`);
    }
  }
}

export class LangfuseObservabilityAdapter implements ObservabilityAdapter {
  readonly name = "langfuse";
  private readonly langfuse: Langfuse;

  constructor(options: LangfuseAdapterOptions = {}) {
    const publicKey = options.publicKey || process.env.LANGFUSE_PUBLIC_KEY || "pk_vab_placeholder";
    const secretKey = options.secretKey || process.env.LANGFUSE_SECRET_KEY || "sk_vab_placeholder";
    const baseUrl =
      options.baseUrl || process.env.LANGFUSE_BASE_URL || "https://cloud.langfuse.com";

    const hasRealKeys =
      Boolean(options.publicKey || process.env.LANGFUSE_PUBLIC_KEY) &&
      Boolean(options.secretKey || process.env.LANGFUSE_SECRET_KEY);

    const isEnabled = options.enabled ?? (hasRealKeys && process.env.OBSERVABILITY === "langfuse");

    this.langfuse = new Langfuse({
      publicKey,
      secretKey,
      baseUrl,
      enabled: isEnabled,
      requestTimeout: options.requestTimeout ?? 5000,
      flushAt: options.flushAt ?? 10,
      flushInterval: options.flushInterval ?? 2000
    });
  }

  startTrace(input: TraceStartInput): ObservabilityTraceContext {
    return new LangfuseTraceContext(input, this.langfuse, {});
  }

  async flush(): Promise<void> {
    try {
      await this.langfuse.flushAsync();
    } catch {
      // Swallowed safely
    }
  }

  async shutdown(): Promise<void> {
    try {
      await this.langfuse.shutdownAsync();
    } catch {
      // Swallowed safely
    }
  }
}
