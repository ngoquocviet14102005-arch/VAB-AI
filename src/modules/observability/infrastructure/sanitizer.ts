/**
 * VAB Intelligence — Centralized Telemetry Sanitizer & Allowlist Guard (Phase 4.8F)
 *
 * Enforces strict banking data protection on all outgoing telemetry:
 * 1. Strict metadata key allowlist: unknown fields are dropped automatically.
 * 2. Value sanitization: strips potential PII patterns, raw chunks, and secrets.
 * 3. Pseudonymization: IDs are transformed using cryptographic one-way hashing.
 */
import { createHash } from "node:crypto";

/** Strict allowlist of permitted metadata keys for telemetry export */
export const ALLOWED_TELEMETRY_KEYS = new Set([
  "traceId",
  "conversationPseudonym",
  "userPseudonym",
  "messagePseudonym",
  "requestMode",
  "orgScope",
  "classification",
  "candidateCount",
  "authorizedCandidateCount",
  "retrievalLatencyMs",
  "vectorFailed",
  "rerankerEngine",
  "rerankerModel",
  "rerankerCandidateCount",
  "rerankerTopK",
  "rerankerFallbackUsed",
  "rerankerLatencyMs",
  "piiGuardEngine",
  "piiEntityTypes",
  "piiEntityCount",
  "piiFallbackUsed",
  "piiLatencyMs",
  "provider",
  "model",
  "inputTokens",
  "outputTokens",
  "embeddingTokens",
  "totalTokens",
  "providerLatencyMs",
  "thinkingLevel",
  "requestedTier",
  "actualTier",
  "routingReason",
  "providerFallbackUsed",
  "success",
  "errorClass",
  "errorCode",
  "groundingStatus",
  "citationCount",
  "conflictDetected",
  "validationResult",
  "totalLatencyMs",
  "status"
]);

/** Sensitive patterns that must never appear in telemetry values */
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/i;
const PHONE_REGEX = /(\+84|0)(3|5|7|8|9)[0-9]{8}\b/;
const CCCD_REGEX = /\b(0[0-9]{11}|[0-9]{9})\b/;
const ACCOUNT_REGEX = /\b[0-9]{10,16}\b/;
const SECRET_PREFIX_REGEX =
  /(sk-[A-Za-z0-9_-]{10,}|pk-[A-Za-z0-9_-]{10,}|Bearer\s+[A-Za-z0-9_.-]{10,})/i;

/**
 * Deterministically creates a pseudonymous identifier from an internal UUID.
 * Prevents exposing internal user IDs or conversation IDs to external telemetry services.
 */
export function pseudonymizeId(id: string, prefix = "id"): string {
  if (!id) return `${prefix}_anonymous`;
  const hash = createHash("sha256").update(id).digest("hex").slice(0, 12);
  return `${prefix}_${hash}`;
}

/**
 * Checks whether a given string value contains sensitive or confidential patterns.
 */
export function containsSensitiveData(value: string): boolean {
  if (!value || typeof value !== "string") return false;
  return (
    EMAIL_REGEX.test(value) ||
    PHONE_REGEX.test(value) ||
    CCCD_REGEX.test(value) ||
    ACCOUNT_REGEX.test(value) ||
    SECRET_PREFIX_REGEX.test(value)
  );
}

/**
 * Sanitizes metadata against the strict allowlist and data scrubber.
 */
export function sanitizeTelemetryMetadata(raw: Record<string, unknown>): {
  sanitized: Record<string, unknown>;
  droppedCount: number;
  sensitiveScrubbedCount: number;
} {
  const sanitized: Record<string, unknown> = {};
  let droppedCount = 0;
  let sensitiveScrubbedCount = 0;

  for (const [key, value] of Object.entries(raw)) {
    // 1. Check metadata allowlist: unknown keys dropped immediately
    if (!ALLOWED_TELEMETRY_KEYS.has(key)) {
      droppedCount++;
      continue;
    }

    if (value === null || value === undefined) {
      sanitized[key] = null;
      continue;
    }

    // 2. Safe primitives: numbers and booleans
    if (typeof value === "number" || typeof value === "boolean") {
      sanitized[key] = value;
      continue;
    }

    // 3. String arrays (e.g. piiEntityTypes)
    if (Array.isArray(value)) {
      if (key === "piiEntityTypes") {
        // Only allow safe alphanumeric entity type names (e.g. "EMAIL_ADDRESS")
        const safeTypes = value.filter((t) => typeof t === "string" && /^[A-Z0-9_]{1,40}$/.test(t));
        sanitized[key] = safeTypes;
      } else {
        // Unknown or raw text arrays dropped
        droppedCount++;
      }
      continue;
    }

    // 4. Strings: inspect for length, secrets, and raw PII
    if (typeof value === "string") {
      // Reject raw document chunks or long text
      if (value.length > 200) {
        droppedCount++;
        sensitiveScrubbedCount++;
        continue;
      }

      // Check for sensitive patterns
      if (containsSensitiveData(value)) {
        sensitiveScrubbedCount++;
        sanitized[key] = "[SCRUBBED_SENSITIVE]";
        continue;
      }

      sanitized[key] = value;
      continue;
    }

    // Drop unknown complex objects
    droppedCount++;
  }

  return {
    sanitized,
    droppedCount,
    sensitiveScrubbedCount
  };
}
