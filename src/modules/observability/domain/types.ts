/**
 * VAB Intelligence — Observability & Tracing Types (Phase 4.8F)
 *
 * Defines the vendor-neutral observability domain model for tracing AI chat requests
 * across routing, retrieval, authorization, reranking, PII masking, provider execution,
 * grounding, and citations.
 *
 * STRICT SECURITY INVARIANT:
 * Telemetry schemas strictly prohibit raw prompts, raw document chunks, raw attachments,
 * raw PII values, API keys, and sensitive tokens. Telemetry carries metadata only.
 */

export type ObservabilityMode = "off" | "langfuse" | "memory";

export interface TraceStartInput {
  conversationId: string;
  userId: string;
  messageId: string;
  mode: string;
  orgScope?: string;
  classification?: string;
}

export interface RetrievalTelemetry {
  candidateCount: number;
  authorizedCount: number;
  vectorFailed?: boolean;
  latencyMs: number;
  embeddingTokens?: number;
}

export interface AuthorizationTelemetry {
  authorizedCount: number;
  deniedCount: number;
  latencyMs?: number;
}

export interface RerankingTelemetry {
  rerankerEngine: "bge-reranker-v2-m3" | "legacy" | string;
  modelName?: string;
  candidateCount: number;
  finalTopK: number;
  fallbackUsed: boolean;
  latencyMs: number;
}

export interface PiiGuardTelemetry {
  guardEngine: "presidio" | "off" | string;
  entityTypes: string[]; // ENTITY TYPES ONLY (e.g. ["EMAIL_ADDRESS", "VN_PHONE"]) - NEVER RAW VALUES
  entityCount: number;
  fallbackUsed: boolean;
  latencyMs: number;
}

export interface ProviderCallTelemetry {
  provider: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs: number;
  success: boolean;
  errorClass?: string;
  thinkingLevel?: "low" | "medium" | "high";
  requestedTier?: string;
  actualTier?: string;
  routingReason?: string;
  fallbackUsed?: boolean;
}

export interface GroundingTelemetry {
  groundingStatus: "GROUNDED" | "PARTIAL" | "NOT_APPLICABLE" | "INSUFFICIENT" | string;
  citationCount: number;
  conflictDetected?: boolean;
  validationResult?: "VALID" | "INVALID" | string;
  latencyMs?: number;
}

export interface TraceCompleteInput {
  status: "COMPLETE" | "FAILED" | "CANCELLED";
  totalLatencyMs: number;
  errorClass?: string;
  errorCode?: string;
}

export interface TraceSpan {
  name: string;
  startTime: number;
  endTime: number;
  metadata: Record<string, unknown>;
}

export interface EmittedTrace {
  traceId: string;
  name: string;
  conversationPseudonym: string;
  userPseudonym: string;
  messagePseudonym: string;
  metadata: Record<string, unknown>;
  spans: TraceSpan[];
  generations: TraceSpan[];
  status: "COMPLETE" | "FAILED" | "CANCELLED";
  startTime: number;
  endTime?: number;
  totalLatencyMs?: number;
}

/**
 * Handle for a single in-flight AI request trace.
 * All methods are fail-safe: failures are swallowed and never throw to caller.
 */
export interface ObservabilityTraceContext {
  readonly traceId: string;
  recordRetrieval(telemetry: RetrievalTelemetry): void;
  recordAuthorization(telemetry: AuthorizationTelemetry): void;
  recordReranking(telemetry: RerankingTelemetry): void;
  recordPiiGuard(telemetry: PiiGuardTelemetry): void;
  recordProviderCall(telemetry: ProviderCallTelemetry): void;
  recordGrounding(telemetry: GroundingTelemetry): void;
  complete(input: TraceCompleteInput): Promise<void>;
  fail(error: unknown, totalLatencyMs?: number): Promise<void>;
}

/**
 * Main adapter interface for observability backends.
 */
export interface ObservabilityAdapter {
  readonly name: string;
  startTrace(input: TraceStartInput): ObservabilityTraceContext;
  flush(): Promise<void>;
  shutdown?(): Promise<void>;
}
